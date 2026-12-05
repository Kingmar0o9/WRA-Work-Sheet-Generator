// Teacher sign-in, with no passwords. The worksheet generator and Standards AI are for teachers
// whose kit Mark has confirmed, so a teacher signs in once and stays signed in on that browser.
//
// POST /auth/start   {"email": "name@school.org"}      -> emails a 6-digit code (works 10 minutes)
// POST /auth/verify  {"email": "...", "code": "123456"} -> {"token", "name", "exp"} + cookie
//      with "admin": true (the admin page, start and verify) -> {"admin_token", "name", "exp"}, no cookie
// POST /auth/school  {"code": "HUDSON-4821"}            -> {"token", "name", "exp"} + cookie  (a school code Mark gives out)
// POST /auth/options {}                                  -> {"school_codes": true|false}: is there any school code at all
// POST /auth/session {}                                  -> the same, renewed for 30 more days (or 401)
// POST /auth/signout {}                                  -> clears the cookie
//
// Who may sign in (see README.md, "Teacher sign-in"):
//   - a teacher on the list: "teacher:<email>" in KV. Mark adds a teacher there once their kit is
//     confirmed, on the admin page (wrastem.com/admin/, admin.js). Sending the Request kits form
//     does not add anyone;
//   - an admin (the ADMIN_EMAILS secret), who can also open the admin page;
//   - and, as overrides: an email at a domain in TEACHER_DOMAINS (wrangler.jsonc; wra.net to start)
//     or a subdomain of one; an email in the TEACHER_EMAILS secret;
//   - anyone with a school code: made on the admin page ("school:<CODE>" in KV, see schoolCode
//     below), or, the older way, listed in the SCHOOL_CODES secret ("HUDSON-4821 = Hudson Middle School; ...").
//
// A code is a 6-digit number, not a link: school email often opens on a phone while the tool is on
// a Chromebook, and school mail filters open links on their own, which would use a link up.
// Codes are kept in KV (the AUTH binding) for 10 minutes, as a keyed hash, never as the digits.
// Five wrong tries and the code stops working.
//
// A session is a signed note, not a database row: {who, until when}, signed with the
// SESSION_SECRET secret. It is kept in an HttpOnly, Secure cookie on ai.wrastem.com (the same site
// as wrastem.com, so browsers send it with the page's requests and don't count it as third-party),
// and the page keeps a copy too, sent as "Authorization: Bearer", for browsers that refuse the
// cookie. Each visit renews it for 30 days. Changing SESSION_SECRET signs everyone out at once.

const CODE_MINUTES = 10, MAX_TRIES = 5, SESSION_DAYS = 30;
// A second "send me a code" for the same address this soon after the first is a repeat (a double
// tap, or a reply that got lost on a slow network and the button pressed again): it is answered
// "ok" and no second email goes out, since the code already sent still works. Shorter than the
// sign-in page's 30-second wait before "send a new code", so a code asked for on purpose is sent.
const REPEAT_SECONDS = 20;
// Requests that land on this same copy of the server see each other at once; KV (shared by all
// copies, but eventually consistent) catches most of the rest. Kept per code store, so each
// store (and each test) has its own: store -> (email -> when its code was claimed)
const claims = new WeakMap();
// One visitor may hear "that email isn't registered" this many times a day; after that every
// address gets "slow down", so nobody can use the form to find out who requested a kit.
const MAX_MISSES = 10;
export const KIT = 'Plant Cell Kit';
// __Host-: the browser only accepts it Secure, on Path=/, with no Domain, so no other site can set or widen it
const COOKIE = '__Host-wra_teacher';

// An email address made only of the characters real addresses use. Commas, quotes, brackets,
// spaces and line breaks are refused, so nothing typed here can add extra recipients or headers.
export const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

const enc = new TextEncoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function sign(env, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
// compares two strings in the same time whatever they hold, so timing can't give a code away
const same = (a, b) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

export const list = (v) => String(v || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
export const domains = (env) => list(env.TEACHER_DOMAINS ?? 'wra.net');
export const isAdmin = (env, email) => list(env.ADMIN_EMAILS).includes(email);
// Which override lets this email in without being on the list: 'admin', 'listed' (TEACHER_EMAILS),
// 'domain' (TEACHER_DOMAINS), or '' for none.
export function override(env, email) {
  const domain = email.slice(email.lastIndexOf('@') + 1);
  if (isAdmin(env, email)) return 'admin';
  if (list(env.TEACHER_EMAILS).includes(email)) return 'listed';
  if (domains(env).some((d) => domain === d || domain.endsWith('.' + d))) return 'domain';
  return '';
}
async function allowed(env, email) {
  return override(env, email) !== '' || (await env.AUTH.get('teacher:' + email)) !== null;
}
// "HUDSON-4821 = Hudson Middle School; MAPLE-1193 = Maple Elementary". Capitals, spaces and
// dashes don't matter when a teacher types a code.
export const plain = (code) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 64);
export const schools = (env) => String(env.SCHOOL_CODES || '').split(/[;\n]+/).map((line) => {
  const [code, ...name] = line.split('=');
  return { code: plain(code), shown: String(code).trim().toUpperCase(), name: name.join('=').trim() };
}).filter((s) => s.code.length >= 6 && s.name);

// School codes made on the admin page: "school:<CODE>" in KV (CODE as plain() makes it), holding
// {code (as shown), name, created, by, note}, the same as its metadata. Looked up directly by the
// typed code, never through a shared record, so a new code works at once and a removed one stops.
// "flag:school-codes" is there while at least one exists (the admin page keeps it right), so the
// sign-in page can ask "is there any school code?" with one cached read and no listing.
export const SCHOOL_KEY = 'school:', SCHOOL_FLAG = 'flag:school-codes';
export async function schoolCode(env, code) {
  if (code.length < 6) return null;
  const fromKv = env.AUTH && (await env.AUTH.get(SCHOOL_KEY + code, { type: 'json' }));
  if (fromKv && fromKv.name) return { code, name: fromKv.name };
  // the secret: every code compared in the same time, so timing can't give one away
  const s = schools(env).find((c) => same(c.code, code));
  return s ? { code, name: s.name } : null;
}
async function anySchoolCodes(env) {
  if (schools(env).length) return true;
  // cached at the edge for a minute: a new or removed code shows on the sign-in page within that
  return !!env.AUTH && (await env.AUTH.get(SCHOOL_FLAG, { cacheTtl: 60 })) !== null;
}

// Host-only (no Domain=), so only ai.wrastem.com ever gets it; SameSite=Lax is enough because
// wrastem.com and ai.wrastem.com are the same site.
const cookie = (token, days) => `${COOKIE}=${token}; Max-Age=${Math.round(days * 86400)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
async function session(env, who, name) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const body = b64u(enc.encode(JSON.stringify({ who, name, exp })));
  const token = `${body}.${await sign(env, 'session:' + body)}`;
  return [{ token, name, exp }, 200, cookie(token, SESSION_DAYS)];
}

// An admin's pass for the admin page: a separate signed note ("admin:" instead of "session:"), so a
// teacher's session can never be used as one, and the other way round. It is only ever sent as
// "Authorization: Bearer" (no cookie), and it stops working when the email leaves ADMIN_EMAILS.
const ADMIN_DAYS = 7;
async function adminPass(env, who) {
  const exp = Date.now() + ADMIN_DAYS * 864e5;
  const body = b64u(enc.encode(JSON.stringify({ who, admin: true, exp })));
  return [{ admin_token: `${body}.${await sign(env, 'admin:' + body)}`, name: who, exp }, 200];
}
// The admin a request comes from: null with no good pass, or { who, still } where `still` says
// whether that email is still in ADMIN_EMAILS.
export async function adminOf(request, env) {
  if (!env.SESSION_SECRET) return null;
  const m = /^Bearer ([\w-]+)\.([\w-]+)$/.exec(request.headers.get('Authorization') || '');
  if (!m || !same(await sign(env, 'admin:' + m[1]), m[2])) return null;
  try {
    const s = JSON.parse(new TextDecoder().decode(unb64u(m[1])));
    if (s.admin === true && typeof s.who === 'string' && s.exp > Date.now()) return { who: s.who, still: isAdmin(env, s.who) };
  } catch { /* not a pass */ }
  return null;
}

// The signed-in teacher a request comes from (its cookie, or its "Authorization: Bearer ..."), or null.
export async function sessionOf(request, env) {
  if (!env.SESSION_SECRET) return null;
  const jar = new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+\\.[\\w-]+)`).exec(request.headers.get('Cookie') || '');
  const bearer = /^Bearer ([\w-]+\.[\w-]+)$/.exec(request.headers.get('Authorization') || '');
  for (const m of [jar, bearer]) {
    if (!m) continue;
    const [body, mac] = m[1].split('.');
    if (!same(await sign(env, 'session:' + body), mac)) continue;
    try {
      const s = JSON.parse(new TextDecoder().decode(unb64u(body)));
      if (s.exp > Date.now()) return s;
    } catch { /* not a session */ }
  }
  return null;
}

// Test copies only: with DEV_SHOW_CODE=yes on a server running on this computer, no email is
// sent and the page shows the code instead. On ai.wrastem.com this can never switch on.
const devMode = (request, env) => env.DEV_SHOW_CODE === 'yes' && ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname);

// The code email, through Resend (the same key as the kit request thank-you).
async function sendCode(env, to, code) {
  if (!env.RESEND_API_KEY) { console.log(JSON.stringify({ sign_in_email_error: 'no RESEND_API_KEY' })); return false; }
  const text = `Your WRA STEM Kits sign-in code is ${code}.\n\nType it on the sign-in page. It works for ${CODE_MINUTES} minutes.\n\nIf you didn't ask to sign in, you can ignore this email.`;
  const html = `<p style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#13261C">Your WRA STEM Kits sign-in code is</p>`
    + `<p style="font:800 34px/1 Helvetica,Arial,sans-serif;letter-spacing:6px;color:#13261C">${code}</p>`
    + `<p style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#3E5446">Type it on the sign-in page. It works for ${CODE_MINUTES} minutes.<br>If you didn&rsquo;t ask to sign in, you can ignore this email.</p>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `WRA STEM Kits <${env.FROM_ADDRESS || 'kits@wrastem.com'}>`, to: [to], subject: `${code} is your WRA STEM Kits sign-in code`, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) return true;
    throw new Error(`HTTP ${r.status} ${await r.text().catch(() => '')}`);
  } catch (err) {
    console.log(JSON.stringify({ sign_in_email_error: String(err && (err.message || err)).slice(0, 300) }));
    return false;
  }
}

// One sign-in request: returns [reply, status, Set-Cookie (or nothing)].
// `visitor` is the caller's IP block (for limits).
export async function signIn(path, body, request, env, visitor) {
  if (path === '/auth/signout') return [{ ok: true }, 200, cookie('', 0)];
  // true or false only: no names, no codes, not even how many
  if (path === '/auth/options') return [{ school_codes: await anySchoolCodes(env) }, 200];
  if (!env.SESSION_SECRET || !env.AUTH) {
    console.log(JSON.stringify({ sign_in_error: 'SESSION_SECRET or the AUTH store is missing' }));
    return [{ error: 'not_set_up' }, 503];
  }
  // a few tries a minute per visitor and per email, so nobody can guess codes or flood an inbox
  const under = async (key) => !env.AUTH_LIMITER || (await env.AUTH_LIMITER.limit({ key })).success;

  // a returning visit: renew the session for 30 more days, if this teacher (or school code) is
  // still allowed, so removing someone signs them out on their next visit
  if (path === '/auth/session') {
    const s = await sessionOf(request, env);
    const still = s && (s.who.startsWith('school:') ? (await schoolCode(env, s.who.slice(7))) !== null : await allowed(env, s.who));
    return still ? session(env, s.who, s.name) : [{ error: 'signed_out' }, 401, cookie('', 0)];
  }

  if (path === '/auth/school') {
    if (!(await under('school:' + visitor))) return [{ error: 'slow_down' }, 429];
    const school = await schoolCode(env, plain(body.code));
    if (!school) return [{ error: 'wrong_code' }, 400];
    console.log(JSON.stringify({ sign_in: 'school', school: school.name }));
    return session(env, 'school:' + school.code, school.name);
  }

  const email = String(body.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return [{ error: 'invalid' }, 400];
  const key = 'code:' + email;

  if (path === '/auth/start') {
    if (!(await under('start:' + visitor))) return [{ error: 'slow_down' }, 429];
    const missKey = 'miss:' + visitor, misses = Number(await env.AUTH.get(missKey)) || 0;
    if (misses >= MAX_MISSES) return [{ error: 'slow_down' }, 429];
    // the admin page asks for admins only, and any other email gets the same "not registered"
    const forAdmin = body.admin === true;
    if (forAdmin ? !isAdmin(env, email) : !(await allowed(env, email))) {
      await env.AUTH.put(missKey, String(misses + 1), { expirationTtl: 86400 });
      return [{ error: 'not_registered' }, 403];
    }
    // a repeat (see REPEAT_SECONDS). Test copies show the code instead of emailing it, so they always get a new one.
    const dev = devMode(request, env), sentKey = 'sent:' + email, now = Date.now();
    if (!claims.has(env.AUTH)) claims.set(env.AUTH, new Map());
    const recent = claims.get(env.AUTH);
    if (!dev) {
      for (const [e, at] of recent) if (at < now - REPEAT_SECONDS * 1000) recent.delete(e);
      const repeat = () => { console.log(JSON.stringify({ sign_in: 'repeat_not_resent', domain: email.slice(email.indexOf('@') + 1) })); return [{ ok: true }, 200]; };
      if (recent.has(email)) return repeat();
      recent.set(email, now); // claimed before anything is awaited, so a request arriving alongside sees it
      const last = Number(await env.AUTH.get(sentKey)) || 0;
      if (last > now - REPEAT_SECONDS * 1000) return repeat();
      // KV keeps nothing for under a minute; the time inside says whether it is still a repeat
      await env.AUTH.put(sentKey, String(now), { expirationTtl: 60 });
    }
    // the code email could not go out: let the next try send one
    const unclaim = async () => { recent.delete(email); await env.AUTH.delete(sentKey); };
    if (!(await under('start:' + email))) { if (!dev) await unclaim(); return [{ error: 'slow_down' }, 429]; }
    try {
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
      const exp = Date.now() + CODE_MINUTES * 6e4;
      // Each code gets its own key (named by its keyed hash), so a code that was just emailed always
      // works, even when the teacher asked twice in a row: KV is eventually consistent, and a shared
      // record could still hold the older code when they type the newer one. `key` holds the tries.
      await env.AUTH.put(key, JSON.stringify({ exp, tries: 0 }), { expiration: Math.ceil(exp / 1000) });
      await env.AUTH.put(`${key}:${await sign(env, `code:${email}:${code}`)}`, JSON.stringify({ exp }), { expiration: Math.ceil(exp / 1000) });
      const domain = email.slice(email.indexOf('@') + 1);
      if (dev) {
        console.log(JSON.stringify({ sign_in: 'code_shown_dev', email, code }));
        return [{ ok: true, dev_code: code }, 200];
      }
      if (!(await sendCode(env, email, code))) { await unclaim(); return [{ error: 'email_failed' }, 502]; }
      console.log(JSON.stringify({ sign_in: 'code_sent', domain }));
      return [{ ok: true }, 200];
    } catch (err) {
      if (!dev) await unclaim().catch(() => {});
      throw err;
    }
  }

  if (path === '/auth/verify') {
    if (!(await under('verify:' + email))) return [{ error: 'slow_down' }, 429];
    // checked before the code, so a teacher's code is never used up here
    const forAdmin = body.admin === true;
    if (forAdmin && !isAdmin(env, email)) return [{ error: 'not_admin' }, 403];
    const saved = await env.AUTH.get(key, { type: 'json' });
    if (saved && saved.tries >= MAX_TRIES) return [{ error: 'expired' }, 400];
    const code = String(body.code ?? '').replace(/\D/g, '');
    const codeKey = code.length === 6 ? `${key}:${await sign(env, `code:${email}:${code}`)}` : null;
    const hit = codeKey && (await env.AUTH.get(codeKey, { type: 'json' }));
    if (hit && hit.exp >= Date.now()) {
      // the code is used up, so the next "send me a code" for this email is never taken for a repeat
      if (claims.has(env.AUTH)) claims.get(env.AUTH).delete(email);
      await Promise.all([env.AUTH.delete(codeKey), env.AUTH.delete(key), env.AUTH.delete('sent:' + email)]);
      console.log(JSON.stringify({ sign_in: forAdmin ? 'admin' : 'email', domain: email.slice(email.indexOf('@') + 1) }));
      return forAdmin ? adminPass(env, email) : session(env, email, email);
    }
    if (!saved || saved.exp < Date.now()) return [{ error: 'expired' }, 400];
    const tries = saved.tries + 1;
    // KV can't keep anything for under a minute, so a code in its last minute keeps one more.
    // After the fifth wrong try the record stays (marked used up) so no code for this email works.
    await env.AUTH.put(key, JSON.stringify({ ...saved, tries }), { expiration: Math.max(Math.ceil(saved.exp / 1000), Math.ceil(Date.now() / 1000) + 61) });
    if (tries >= MAX_TRIES) return [{ error: 'too_many' }, 400];
    return [{ error: 'wrong_code', left: MAX_TRIES - tries }, 400];
  }
  return [{ error: 'not_found' }, 404];
}
