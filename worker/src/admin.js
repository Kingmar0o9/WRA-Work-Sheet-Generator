// The admin page (wrastem.com/admin/): Mark's list of who may sign in to the teacher tools.
// Only for an admin's pass (auth.js, "admin_token"), never a teacher's session.
//
// POST /admin/list   {"cursor": "..."}                       -> {"teachers": [...], "cursor", "overrides"}
// POST /admin/add    {"email", "school", "note"}             -> {"ok", "teacher"}
// POST /admin/remove {"email"}                               -> {"ok", "still"}
// POST /admin/schools {}                                     -> {"schools": [...]}  (school codes, in full)
// POST /admin/school-add {"name", "note", "code"?}           -> {"ok", "school"}    (no code: one is made up)
// POST /admin/school-remove {"code"}                         -> {"ok"}
//
// The list is the "teacher:<email>" keys in the AUTH KV store. A removed teacher is signed out the
// next time a tool checks in (/auth/session asks the list again), unless an override still lets
// them in; "still" says which one.
//
// School codes are "school:<CODE>" keys in the same store (see schoolCode in auth.js). Removing one
// signs out everyone who used it on their next visit, the same way. Codes in the older
// SCHOOL_CODES secret are listed too, marked "secret": they can only be changed there.

import { EMAIL, KIT, adminOf, override, domains, list, schools, plain, SCHOOL_KEY, SCHOOL_FLAG } from './auth.js';

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const PAGE = 1000; // KV hands back at most 1000 keys at a time

// One saved teacher, as the page shows it. Teachers added before the admin page came from a kit
// request ({date, kit, school, sets}); the admin page adds {date, kit, school, note, by}.
const view = (email, t) => ({
  email,
  school: t.school || '',
  date: t.date || '',
  note: t.note || '',
  sets: t.sets || null,
  how: t.by ? 'added' : 'kit_request',
  by: t.by || '',
});

// ---- School codes
// A made-up code: a word from the school's name, a dash and 4 digits, like HUDSON-4821. Digits 2-9
// only (no 0 or 1, which look like O and I), and only the letters A-Z, so it reads out clearly.
const SKIP = new Set(['THE', 'OF', 'AND', 'ST', 'SAINT', 'SCHOOL', 'ACADEMY', 'MIDDLE', 'ELEMENTARY', 'HIGH', 'JUNIOR', 'PUBLIC', 'CHARTER', 'COUNTY', 'CITY']);
function wordOf(name) {
  const words = String(name).normalize('NFKD').toUpperCase().replace(/[^A-Z\s-]/g, '').split(/[\s-]+/).filter((w) => w.length >= 3);
  const w = words.find((x) => !SKIP.has(x)) || words[0] || 'SCHOOL';
  return w.slice(0, 8);
}
const digits = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => 2 + (b % 8)).join('');
export const makeCode = (name) => `${wordOf(name)}-${digits()}`;
// in use already, in the store or in the secret
const taken = async (env, code) => schools(env).some((s) => s.code === code) || (await env.AUTH.get(SCHOOL_KEY + code)) !== null;
const schoolView = (k, s, from) => ({ code: s.code || k, key: k, name: s.name || '', created: s.created || '', by: s.by || '', note: s.note || '', from });

async function schoolRequest(path, body, env, me) {
  if (path === '/admin/schools') {
    const found = [];
    let cursor;
    do {
      const page = await env.AUTH.list({ prefix: SCHOOL_KEY, ...(cursor ? { cursor } : {}) });
      for (const k of page.keys) {
        let s = k.metadata;
        if (!s) { try { s = (await env.AUTH.get(k.name, { type: 'json' })) || {}; } catch { s = {}; } }
        found.push(schoolView(k.name.slice(SCHOOL_KEY.length), s, 'admin'));
      }
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
    // keep the sign-in page's "is there any school code" flag right (it can drift if a remove raced a list)
    const flag = (await env.AUTH.get(SCHOOL_FLAG)) !== null;
    if (found.length && !flag) await env.AUTH.put(SCHOOL_FLAG, '1');
    if (!found.length && flag) await env.AUTH.delete(SCHOOL_FLAG);
    const inKv = new Set(found.map((s) => s.key));
    for (const s of schools(env)) if (!inKv.has(s.code)) found.push(schoolView(s.code, { code: s.shown, name: s.name }, 'secret'));
    return [{ schools: found }, 200];
  }

  if (path === '/admin/school-add') {
    const name = clean(body.name, 120), note = clean(body.note, 300);
    if (!name) return [{ error: 'invalid', fields: ['name'] }, 400];
    let shown;
    if (body.code !== undefined && body.code !== null && String(body.code).trim() !== '') {
      // a code of Mark's own: letters, numbers and single dashes, as it will be read out
      shown = String(body.code).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
      if (plain(shown).length < 6) return [{ error: 'invalid', fields: ['code'] }, 400];
      if (await taken(env, plain(shown))) return [{ error: 'taken', fields: ['code'] }, 409];
    } else {
      for (let i = 0; i < 20 && !shown; i++) { const c = makeCode(name); if (!(await taken(env, plain(c)))) shown = c; }
      if (!shown) return [{ error: 'taken', fields: ['code'] }, 409];
    }
    const code = plain(shown);
    const s = { code: shown, name, created: new Date().toISOString().slice(0, 10), by: me.who, note };
    await env.AUTH.put(SCHOOL_KEY + code, JSON.stringify(s), { metadata: s });
    await env.AUTH.put(SCHOOL_FLAG, '1');
    // the code itself stays out of the logs: it is a key, and the logs are kept a week
    console.log(JSON.stringify({ admin: 'school_add', by: me.who, school: name }));
    return [{ ok: true, school: schoolView(code, s, 'admin') }, 200];
  }

  if (path === '/admin/school-remove') {
    const code = plain(body.code);
    if (code.length < 6) return [{ error: 'invalid', fields: ['code'] }, 400];
    const had = await env.AUTH.get(SCHOOL_KEY + code, { type: 'json' });
    if (!had && schools(env).some((s) => s.code === code)) return [{ error: 'secret' }, 409];
    await env.AUTH.delete(SCHOOL_KEY + code);
    // the last one gone: the sign-in page stops offering "Have a school code?"
    const left = await env.AUTH.list({ prefix: SCHOOL_KEY, limit: 1 });
    if (!left.keys.length) await env.AUTH.delete(SCHOOL_FLAG);
    console.log(JSON.stringify({ admin: 'school_remove', by: me.who, school: had ? had.name : '(no such code)' }));
    return [{ ok: true }, 200];
  }
  return [{ error: 'not_found' }, 404];
}

// One admin request: returns [reply, status].
export async function adminRequest(path, body, request, env, visitor) {
  if (!env.SESSION_SECRET || !env.AUTH) return [{ error: 'not_set_up' }, 503];
  const limiter = env.ADMIN_LIMITER || env.AUTH_LIMITER;
  if (limiter && !(await limiter.limit({ key: 'admin:' + visitor })).success) return [{ error: 'slow_down' }, 429];
  const me = await adminOf(request, env);
  if (!me) return [{ error: 'signed_out' }, 401];
  if (!me.still) return [{ error: 'not_admin' }, 403];
  if (path === '/admin/schools' || path.startsWith('/admin/school-')) return schoolRequest(path, body, env, me);

  if (path === '/admin/list') {
    const cursor = typeof body.cursor === 'string' && body.cursor.length < 2000 ? body.cursor : undefined;
    const page = await env.AUTH.list({ prefix: 'teacher:', limit: PAGE, ...(cursor ? { cursor } : {}) });
    const teachers = await Promise.all(page.keys.map(async (k) => {
      const email = k.name.slice('teacher:'.length);
      // new entries carry their details as metadata, so listing costs no extra reads
      let t = k.metadata;
      if (!t) { try { t = (await env.AUTH.get(k.name, { type: 'json' })) || {}; } catch { t = {}; } }
      return view(email, t);
    }));
    const reply = { teachers, cursor: page.list_complete ? null : page.cursor };
    // who else may sign in without being on the list (read-only; set as secrets and in wrangler.jsonc).
    // School codes: names only, never the codes.
    if (!cursor) reply.overrides = { domains: domains(env), emails: list(env.TEACHER_EMAILS), schools: schools(env).map((s) => s.name), admins: list(env.ADMIN_EMAILS) };
    return [reply, 200];
  }

  const email = String(body.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return [{ error: 'invalid', fields: ['email'] }, 400];

  if (path === '/admin/add') {
    const t = { date: new Date().toISOString().slice(0, 10), kit: KIT, school: clean(body.school, 120), note: clean(body.note, 300), by: me.who };
    await env.AUTH.put('teacher:' + email, JSON.stringify(t), { metadata: t });
    console.log(JSON.stringify({ admin: 'add', by: me.who, email }));
    return [{ ok: true, teacher: view(email, t) }, 200];
  }

  if (path === '/admin/remove') {
    await env.AUTH.delete('teacher:' + email);
    console.log(JSON.stringify({ admin: 'remove', by: me.who, email }));
    return [{ ok: true, still: override(env, email) || null }, 200];
  }
  return [{ error: 'not_found' }, 404];
}
