// Teacher sign-in, with no passwords. The worksheet generator and Standards AI are for teachers,
// so a teacher signs in once and stays signed in on that device for 30 days.
//
// POST /auth/start  {"email": "name@wra.net"}          -> emails a 6-digit code (works 10 minutes)
// POST /auth/verify {"email": "...", "code": "123456"} -> {"token", "name", "exp"}
// POST /auth/school {"code": "HUDSON-4821"}            -> {"token", "name", "exp"}  (a school code Mark gives out)
//
// Who may sign in (see README.md, "Teacher sign-in"):
//   - an email at a domain in TEACHER_DOMAINS (wrangler.jsonc; wra.net to start), or at a
//     subdomain of one;
//   - an email listed in the TEACHER_EMAILS secret (one teacher at a time, any address);
//   - anyone with a code from the SCHOOL_CODES secret ("HUDSON-4821 = Hudson Middle School; ...").
//
// A code is a 6-digit number, not a link: school email often opens on a phone while the tool is on
// a Chromebook, and school mail filters open links on their own, which would use a link up.
// Codes are kept in KV (the AUTH binding) for 10 minutes, as a keyed hash, never as the digits.
// Five wrong tries and the code stops working.
//
// A session is a signed note, not a database row: {who, until when}, signed with the
// SESSION_SECRET secret. The browser keeps it and sends it with each Standards AI question.
// Nothing about sessions is stored on the server, so signing out simply forgets it on the device.
// Changing SESSION_SECRET signs everyone out at once.

const CODE_MINUTES = 10, MAX_TRIES = 5, SESSION_DAYS = 30;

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

const list = (v) => String(v || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
function allowed(env, email) {
  const domain = email.slice(email.lastIndexOf('@') + 1);
  return list(env.TEACHER_EMAILS).includes(email)
    || list(env.TEACHER_DOMAINS ?? 'wra.net').some((d) => domain === d || domain.endsWith('.' + d));
}
// "HUDSON-4821 = Hudson Middle School; MAPLE-1193 = Maple Elementary". Capitals, spaces and
// dashes don't matter when a teacher types a code.
const plain = (code) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 64);
const schools = (env) => String(env.SCHOOL_CODES || '').split(/[;\n]+/).map((line) => {
  const [code, ...name] = line.split('=');
  return { code: plain(code), name: name.join('=').trim() };
}).filter((s) => s.code.length >= 6 && s.name);

async function session(env, who, name) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const body = b64u(enc.encode(JSON.stringify({ who, name, exp })));
  return { token: `${body}.${await sign(env, 'session:' + body)}`, name, exp };
}

// The signed-in teacher a request comes from (its "Authorization: Bearer ..." header), or null.
export async function sessionOf(request, env) {
  const m = /^Bearer ([\w-]+)\.([\w-]+)$/.exec(request.headers.get('Authorization') || '');
  if (!m || !env.SESSION_SECRET || !same(await sign(env, 'session:' + m[1]), m[2])) return null;
  try {
    const s = JSON.parse(new TextDecoder().decode(unb64u(m[1])));
    return s.exp > Date.now() ? s : null;
  } catch { return null; }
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

// One sign-in request: returns [reply, status]. `visitor` is the caller's IP block (for limits).
export async function signIn(path, body, request, env, visitor) {
  if (!env.SESSION_SECRET || !env.AUTH) {
    console.log(JSON.stringify({ sign_in_error: 'SESSION_SECRET or the AUTH store is missing' }));
    return [{ error: 'not_set_up' }, 503];
  }
  // a few tries a minute per visitor and per email, so nobody can guess codes or flood an inbox
  const under = async (key) => !env.AUTH_LIMITER || (await env.AUTH_LIMITER.limit({ key })).success;

  if (path === '/auth/school') {
    if (!(await under('school:' + visitor))) return [{ error: 'slow_down' }, 429];
    const typed = plain(body.code);
    const school = schools(env).find((s) => same(s.code, typed));
    if (!school) return [{ error: 'wrong_code' }, 400];
    console.log(JSON.stringify({ sign_in: 'school', school: school.name }));
    return [await session(env, 'school:' + school.code, school.name), 200];
  }

  const email = String(body.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return [{ error: 'invalid' }, 400];
  const key = 'code:' + email;

  if (path === '/auth/start') {
    if (!(await under('start:' + visitor))) return [{ error: 'slow_down' }, 429];
    if (!allowed(env, email)) return [{ error: 'not_allowed' }, 403];
    if (!(await under('start:' + email))) return [{ error: 'slow_down' }, 429];
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
    const exp = Date.now() + CODE_MINUTES * 6e4;
    // a new code replaces the last one
    await env.AUTH.put(key, JSON.stringify({ h: await sign(env, `code:${email}:${code}`), exp, tries: 0 }), { expiration: Math.ceil(exp / 1000) });
    const domain = email.slice(email.indexOf('@') + 1);
    if (devMode(request, env)) {
      console.log(JSON.stringify({ sign_in: 'code_shown_dev', email, code }));
      return [{ ok: true, dev_code: code }, 200];
    }
    if (!(await sendCode(env, email, code))) return [{ error: 'email_failed' }, 502];
    console.log(JSON.stringify({ sign_in: 'code_sent', domain }));
    return [{ ok: true }, 200];
  }

  if (path === '/auth/verify') {
    if (!(await under('verify:' + email))) return [{ error: 'slow_down' }, 429];
    const saved = await env.AUTH.get(key, { type: 'json' });
    if (!saved || saved.exp < Date.now()) return [{ error: 'expired' }, 400];
    const code = String(body.code ?? '').replace(/\D/g, '');
    if (code.length === 6 && same(saved.h, await sign(env, `code:${email}:${code}`))) {
      await env.AUTH.delete(key);
      console.log(JSON.stringify({ sign_in: 'email', domain: email.slice(email.indexOf('@') + 1) }));
      return [await session(env, email, email), 200];
    }
    const tries = saved.tries + 1;
    if (tries >= MAX_TRIES) { await env.AUTH.delete(key); return [{ error: 'too_many' }, 400]; }
    // KV can't keep anything for under a minute, so a code in its last minute keeps one more
    await env.AUTH.put(key, JSON.stringify({ ...saved, tries }), { expiration: Math.max(Math.ceil(saved.exp / 1000), Math.ceil(Date.now() / 1000) + 61) });
    return [{ error: 'wrong_code', left: MAX_TRIES - tries }, 400];
  }
  return [{ error: 'not_found' }, 404];
}
