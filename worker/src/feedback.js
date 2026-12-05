// The feedback survey (wrastem.com/feedback/): 10 questions in version 2, 5 in the first version.
// Version 2's questions are listed in SPEC below and must match `Q` in feedback/index.html (and
// the results page). Answers are stored in the FEEDBACK Workers KV store, one entry per
// submission, with no IP address, name or email. The page makes the entry's id itself, so a retry
// after a bad connection overwrites the same entry instead of adding a second one.
// Version 1 (5 questions) is still accepted, and still read back, in case an old copy of the page
// is open on someone's phone.
import { adminOf } from './auth.js';

const SPEC = {
  // one choice
  role: { pick: 1, of: ['teacher', 'student', 'parent', 'other'] },
  kit: { pick: 1, of: ['great', 'ok', 'poor', 'none'] },
  sheet: { pick: 1, of: ['great', 'ok', 'poor', 'none'] },
  price: { pick: 1, of: ['u20', '20_40', '40_80', '80_150', 'o150', 'unsure'] },
  // pick all that apply (`pick` is how many at most)
  tried: { pick: 5, of: ['photos', 'kit', 'sheet', 'ai', 'none'] },
  fix: { pick: 2, of: ['site', 'kit', 'sheet', 'ai', 'howto', 'price', 'none'] },
  // a number from `lo` to `hi`
  clarity: { lo: 1, hi: 5 },
  nps: { lo: 0, hi: 10 },
};
const TEXTS = ['t1', 't2']; // written answers, always optional
const V1 = { q1: ['clear', 'mostly', 'unsure', 'lost'], q2: ['kit', 'worksheets', 'ai', 'none'], q3: ['yes', 'maybe', 'no', 'looking'] };
const TEXT_MAX = 600;
const ID = /^[a-z0-9]{10,24}$/;
const SRC = /^[a-z0-9_-]{1,16}$/;
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);

// Returns the checked answers, or null if anything is off.
function check(spec, v) {
  if (spec.of && spec.pick === 1) return spec.of.includes(v) ? v : null;
  if (spec.of) {
    if (!Array.isArray(v) || v.length < 1 || v.length > spec.pick) return null;
    const set = new Set(v);
    return set.size === v.length && v.every((x) => spec.of.includes(x)) ? spec.of.filter((x) => set.has(x)) : null;
  }
  return Number.isInteger(v) && v >= spec.lo && v <= spec.hi ? v : null;
}

// Returns [reply, status]. `body` is the parsed JSON the page sent.
export async function saveFeedback(env, body) {
  if (!env.FEEDBACK) return [{ error: 'not_set_up' }, 503];
  // a hidden field people never see: if it is filled in, a bot sent the form
  if (clean(body.website, 50)) return [{ ok: true }, 200];
  const id = String(body.id ?? '');
  if (!ID.test(id)) return [{ error: 'invalid', fields: ['id'] }, 400];
  const src = SRC.test(String(body.src ?? '')) ? body.src : '';
  const entry = { t: new Date().toISOString(), src };
  if (body.v === 2) {
    const bad = [];
    entry.v = 2;
    for (const [k, spec] of Object.entries(SPEC)) {
      const ok = check(spec, body[k]);
      if (ok === null) bad.push(k); else entry[k] = ok;
    }
    if (bad.length) return [{ error: 'invalid', fields: bad }, 400];
    for (const k of TEXTS) entry[k] = clean(body[k], TEXT_MAX);
  } else {
    const bad = Object.keys(V1).filter((q) => !V1[q].includes(body[q]));
    if (bad.length) return [{ error: 'invalid', fields: bad }, 400];
    Object.assign(entry, { v: 1, q1: body.q1, q2: body.q2, q3: body.q3, q4: clean(body.q4, TEXT_MAX), q5: clean(body.q5, TEXT_MAX) });
  }
  await env.FEEDBACK.put('fb:' + id, JSON.stringify(entry));
  return [{ ok: true }, 200];
}

const csvCell = (v) => {
  let s = Array.isArray(v) ? v.join('|') : String(v ?? '');
  if (/^[=+\-@\t]/.test(s)) s = "'" + s; // a spreadsheet must not run an answer as a formula
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

// GET /feedback/export  (Authorization: Bearer <FEEDBACK_TOKEN>)  ->  JSON, or ?format=csv
// Each answer set says which `v` (version) it is: 1 has q1..q5, 2 has the names in SPEC plus t1, t2.
export async function exportFeedback(request, env) {
  const given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  // Two ways in: the secret FEEDBACK_TOKEN (from a terminal), or an admin's pass from the admin
  // page (wrastem.com/admin/), as long as that email is still in ADMIN_EMAILS.
  const key = !!env.FEEDBACK_TOKEN && (await same(given, env.FEEDBACK_TOKEN));
  const admin = key ? null : await adminOf(request, env);
  // not set up, or neither way works: the same plain "not found", so nobody can tell which
  if (!env.FEEDBACK || !(key || (admin && admin.still))) return [{ error: 'not_found' }, 404];
  const rows = [];
  let cursor;
  do {
    const page = await env.FEEDBACK.list({ prefix: 'fb:', cursor });
    const got = await Promise.all(page.keys.map((k) => env.FEEDBACK.get(k.name, { type: 'json' })));
    page.keys.forEach((k, i) => got[i] && rows.push({ id: k.name.slice(3), v: 1, ...got[i] }));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && rows.length < 5000);
  rows.sort((a, b) => a.t.localeCompare(b.t));
  if (new URL(request.url).searchParams.get('format') !== 'csv') return [{ count: rows.length, responses: rows }, 200];
  const cols = ['t', 'id', 'v', 'src', ...Object.keys(SPEC), ...TEXTS, 'q1', 'q2', 'q3', 'q4', 'q5'];
  return [[cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n', 200, 'text/csv; charset=utf-8'];
}

// Compares two secrets without leaking, through timing, how much of one was right.
async function same(a, b) {
  const h = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then((d) => new Uint8Array(d));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
