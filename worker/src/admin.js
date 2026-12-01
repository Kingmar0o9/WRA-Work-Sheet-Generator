// The admin page (wrastem.com/admin/): Mark's list of who may sign in to the teacher tools.
// Only for an admin's pass (auth.js, "admin_token"), never a teacher's session.
//
// POST /admin/list   {"cursor": "..."}                       -> {"teachers": [...], "cursor", "overrides"}
// POST /admin/add    {"email", "school", "note"}             -> {"ok", "teacher"}
// POST /admin/remove {"email"}                               -> {"ok", "still"}
//
// The list is the "teacher:<email>" keys in the AUTH KV store. A removed teacher is signed out the
// next time a tool checks in (/auth/session asks the list again), unless an override still lets
// them in; "still" says which one.

import { EMAIL, KIT, adminOf, override, domains, list, schools } from './auth.js';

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

// One admin request: returns [reply, status].
export async function adminRequest(path, body, request, env, visitor) {
  if (!env.SESSION_SECRET || !env.AUTH) return [{ error: 'not_set_up' }, 503];
  const limiter = env.ADMIN_LIMITER || env.AUTH_LIMITER;
  if (limiter && !(await limiter.limit({ key: 'admin:' + visitor })).success) return [{ error: 'slow_down' }, 429];
  const me = await adminOf(request, env);
  if (!me) return [{ error: 'signed_out' }, 401];
  if (!me.still) return [{ error: 'not_admin' }, 403];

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
