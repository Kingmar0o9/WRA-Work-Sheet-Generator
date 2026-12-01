/* The admin page (admin/index.html): Mark's list of the teachers who may sign in, and the school
   codes (one code lets anyone at a school sign in; the full code is shown here so Mark can read it out).
   An admin signs in with an emailed code, like a teacher, but gets an admin pass instead of a
   session (the server signs it differently, so a teacher's sign-in can never open this page). The
   pass is kept in this browser's storage ("wra-admin") for 7 days and sent as
   "Authorization: Bearer". The server checks every request; this page only shows what it allows.
   ?add=<email>&school=<school> (the link in each kit request email) fills in the Add form.
   Everything typed or listed is put on the page as plain text (textContent), never as HTML.
   Plain older JavaScript, so it also runs on old iPads and Chromebooks. */
(function () {
  var API = document.querySelector('meta[name="admin-endpoint"]').content;
  var KEY = 'wra-admin';
  var teachers = [], schoolList = [], me = null, busy = false, email = '';

  function $(id) { return document.getElementById(id); }
  function param(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    try { return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; } catch (e) { return ''; }
  }
  function get() { try { var p = JSON.parse(localStorage.getItem(KEY)); return p && p.token && p.exp > new Date().getTime() ? p : null; } catch (e) { return null; } }
  function put(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { /* storage blocked: signed in for this visit only */ } }
  function text(id, msg) { $(id).textContent = msg || ''; }

  function post(path, body) {
    var h = { 'Content-Type': 'application/json' };
    if (me) h.Authorization = 'Bearer ' + me.token;
    return fetch(API + path, { method: 'POST', headers: h, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  var OFFLINE = 'The server can’t be reached. Check your internet connection, then try again.';
  function trouble(res) {
    if (res.status === 429) return 'That’s a lot of tries in a row. Wait a minute, then try again.';
    if (res.status === 503) return 'Sign-in isn’t switched on yet on the server.';
    return 'Something went wrong on the server. Please try again in a minute.';
  }
  // the pass ran out, or this email is no longer an admin: back to the sign-in
  function ended(res) {
    if (res.status !== 401 && res.status !== 403) return false;
    signOut(res.status === 403 ? 'That email is no longer an admin, so you’ve been signed out.' : 'Your admin sign-in has ended. Sign in again to carry on.');
    return true;
  }
  function button(form, label) {
    var b = form.querySelector('button[type=submit]');
    if (!b.getAttribute('data-label')) b.setAttribute('data-label', b.textContent);
    b.disabled = !!label;
    b.textContent = label || b.getAttribute('data-label');
  }

  // ---- signing in (one request at a time, so a double tap sends one code)
  function step(id, focus) {
    $('step-email').hidden = id !== 'step-email';
    $('step-code').hidden = id !== 'step-code';
    if (focus) $(focus).focus();
  }
  function fail(id, msg) { text(id + '-err', msg); $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); }
  function notice(msg) { text('notice', msg); $('notice').hidden = !msg; }

  $('step-email').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var form = this;
    email = $('email').value.replace(/\s/g, '').toLowerCase();
    $('email').removeAttribute('aria-invalid');
    if (!/^[^@]+@[^@]+\.[a-z]{2,}$/i.test(email)) return fail('email', 'Enter your full email address.');
    text('email-err');
    busy = true; button(form, 'Sending… ');
    post('auth/start', { email: email, admin: true }).then(function (res) {
      busy = false; button(form);
      if (res.status === 200) { notice(''); text('code-to', email); $('code').value = ''; text('code-err'); step('step-code', 'code'); return; }
      fail('email', res.body.error === 'not_registered' ? 'That email isn’t an admin. Admins are set in the ADMIN_EMAILS secret on the server.'
        : res.body.error === 'email_failed' ? 'The code email couldn’t be sent. Please try again in a minute.' : trouble(res));
    }, function () { busy = false; button(form); fail('email', OFFLINE); });
  });

  $('step-code').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var form = this, code = $('code').value.replace(/\D/g, '');
    $('code').removeAttribute('aria-invalid');
    if (code.length !== 6) return fail('code', 'Type the 6 digits from the email.');
    busy = true; button(form, 'Checking… ');
    post('auth/verify', { email: email, code: code, admin: true }).then(function (res) {
      busy = false; button(form);
      if (res.status === 200 && res.body.admin_token) {
        me = { token: res.body.admin_token, name: res.body.name, exp: res.body.exp };
        put(me);
        return start();
      }
      var er = res.body.error, left = res.body.left;
      fail('code', er === 'wrong_code' ? 'That code isn’t right. Check the email and try again' + (left ? ' (' + left + (left === 1 ? ' try' : ' tries') + ' left).' : '.')
        : er === 'too_many' || er === 'expired' ? 'That code has stopped working. Use a different email or ask for a new code.'
        : er === 'not_admin' ? 'That email isn’t an admin.' : trouble(res));
    }, function () { busy = false; button(form); fail('code', OFFLINE); });
  });
  $('change-email').addEventListener('click', function () { step('step-email', 'email'); });

  function signOut(msg) {
    me = null; put(null); teachers = [];
    $('admin').hidden = true; $('codes').hidden = true; schoolList = []; $('who-line').hidden = true; $('signin').hidden = false;
    notice(msg || '');
    step('step-email', 'email');
  }
  $('sign-out').addEventListener('click', function () { signOut('You’re signed out of the admin page on this browser.'); });

  // ---- the list
  var HOW = { domain: 'their email is at an allowed domain', listed: 'their email is in TEACHER_EMAILS', admin: 'they are an admin' };
  function when(d) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || '');
    if (!m) return '';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[Number(m[2]) - 1] + ' ' + Number(m[3]) + ', ' + m[1];
  }
  function el(tag, cls, words) { var n = document.createElement(tag); if (cls) n.className = cls; if (words) n.textContent = words; return n; }
  function sortList() {
    teachers.sort(function (a, b) { return a.date === b.date ? (a.email < b.email ? -1 : 1) : (a.date < b.date ? 1 : -1); });
  }
  function render() {
    var q = $('search').value.toLowerCase().replace(/^\s+|\s+$/g, '');
    var rows = $('rows'), shown = 0;
    while (rows.firstChild) rows.removeChild(rows.firstChild);
    teachers.forEach(function (t) {
      if (q && (t.email + ' ' + t.school + ' ' + t.note).toLowerCase().indexOf(q) < 0) return;
      shown++;
      var li = el('li');
      li.appendChild(el('span', 'email', t.email));
      var meta = [];
      if (t.school) meta.push(t.school);
      if (t.date) meta.push('added ' + when(t.date));
      meta.push(t.how === 'added' ? 'by ' + t.by : 'from a kit request' + (t.sets ? ' (' + t.sets + (t.sets === 1 ? ' set)' : ' sets)') : ''));
      li.appendChild(el('span', 'meta', meta.join(' · ')));
      if (t.note) li.appendChild(el('span', 'note', t.note));
      var rm = el('button', 'btn btn-ghost rm', 'Remove');
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove ' + t.email);
      rm.addEventListener('click', function () { remove(t, rm); });
      li.appendChild(rm);
      rows.appendChild(li);
    });
    text('count', teachers.length === 1 ? '1 teacher' : teachers.length + ' teachers');
    $('empty').hidden = shown > 0;
    text('empty', teachers.length ? 'Nobody on the list matches “' + q + '”.' : 'Nobody is on the list yet.');
  }
  function overrides(o) {
    var dl = $('also-list');
    while (dl.firstChild) dl.removeChild(dl.firstChild);
    function row(k, v) { var d = el('div'); d.appendChild(el('dt', '', k)); d.appendChild(el('dd', '', v)); dl.appendChild(d); }
    row('Email domains', o.domains.length ? o.domains.join(', ') + ' (and their subdomains)' : 'none');
    row('Single emails', o.emails.length ? o.emails.join(', ') : 'none');
    row('Admins', o.admins.join(', '));
    $('also').hidden = false;
  }
  // every page of the list (the server hands back up to 1000 at a time)
  function load(cursor) {
    if (!cursor) { teachers = []; text('list-err'); text('count', 'Loading…'); }
    return post('admin/list', cursor ? { cursor: cursor } : {}).then(function (res) {
      if (ended(res)) return;
      if (res.status !== 200) { text('count'); return text('list-err', trouble(res)); }
      teachers = teachers.concat(res.body.teachers || []);
      if (res.body.overrides) overrides(res.body.overrides);
      if (res.body.cursor) return load(res.body.cursor);
      sortList(); render();
    }, function () { text('count'); text('list-err', OFFLINE); });
  }
  $('search').addEventListener('input', render);

  $('add').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var form = this, who = $('add-email').value.replace(/\s/g, '').toLowerCase();
    text('add-ok'); text('add-err'); text('add-email-err'); $('add-email').removeAttribute('aria-invalid');
    if (!/^[^@]+@[^@]+\.[a-z]{2,}$/i.test(who)) return fail('add-email', 'Enter their full email address.');
    busy = true; button(form, 'Adding… ');
    post('admin/add', { email: who, school: $('add-school').value, note: $('add-note').value }).then(function (res) {
      busy = false; button(form);
      if (ended(res)) return;
      if (res.status !== 200) return text('add-err', res.status === 400 ? 'That email doesn’t look right. Check it for typos.' : trouble(res));
      var t = res.body.teacher;
      teachers = teachers.filter(function (x) { return x.email !== t.email; });
      teachers.push(t); sortList(); render();
      form.reset();
      text('add-ok', t.email + ' can now sign in.');
      // the address held the email from the kit request; it is done with now
      if (location.search && history.replaceState) history.replaceState(null, '', location.pathname);
    }, function () { busy = false; button(form); text('add-err', OFFLINE); });
  });

  function remove(t, b) {
    if (busy) return;
    if (!window.confirm('Remove ' + t.email + ' from the list? They’ll be signed out the next time they open a tool.')) return;
    busy = true; b.disabled = true; text('list-ok'); text('list-err');
    post('admin/remove', { email: t.email }).then(function (res) {
      busy = false; b.disabled = false;
      if (ended(res)) return;
      if (res.status !== 200) return text('list-err', trouble(res));
      teachers = teachers.filter(function (x) { return x.email !== t.email; });
      render();
      text('list-ok', res.body.still ? t.email + ' is off the list, but can still sign in: ' + HOW[res.body.still] + '.' : t.email + ' is off the list.');
      $('list-h').focus();
    }, function () { busy = false; b.disabled = false; text('list-err', OFFLINE); });
  }

  // ---- school codes
  function renderCodes() {
    var rows = $('sc-rows');
    while (rows.firstChild) rows.removeChild(rows.firstChild);
    schoolList.forEach(function (c) {
      var li = el('li');
      var code = el('span', 'code', c.code);
      code.id = 'code-' + c.key;
      li.appendChild(code);
      var meta = [c.name];
      if (c.created) meta.push('made ' + when(c.created));
      if (c.by) meta.push('by ' + c.by);
      li.appendChild(el('span', 'meta', meta.join(' · ')));
      if (c.note) li.appendChild(el('span', 'note', c.note));
      // Copy: the visible word plus the code in its name, so each button says which code it copies
      var wrap = el('span', 'copy'), cp = el('button', 'btn btn-ghost cp', 'Copy'), tip = el('span', 'tip');
      cp.type = 'button';
      cp.setAttribute('aria-label', 'Copy ' + c.code);
      tip.setAttribute('role', 'status');
      cp.addEventListener('click', function () { copy(c.code, cp, tip); });
      wrap.appendChild(cp); wrap.appendChild(tip);
      li.appendChild(wrap);
      if (c.from === 'secret') {
        li.appendChild(el('span', 'ro', 'In the SCHOOL_CODES secret: change it there'));
      } else {
        var rm = el('button', 'btn btn-ghost rm', 'Remove');
        rm.type = 'button';
        rm.setAttribute('aria-label', 'Remove ' + c.code);
        rm.addEventListener('click', function () { removeCode(c, rm); });
        li.appendChild(rm);
      }
      rows.appendChild(li);
    });
    text('sc-count', schoolList.length === 1 ? '1 code' : schoolList.length + ' codes');
    $('sc-empty').hidden = schoolList.length > 0;
  }
  function sortCodes() {
    schoolList.sort(function (a, b) { return a.created === b.created ? (a.name < b.name ? -1 : 1) : (a.created < b.created ? 1 : -1); });
  }
  function loadCodes() {
    text('sc-list-err'); text('sc-count', 'Loading…');
    return post('admin/schools', {}).then(function (res) {
      if (ended(res)) return;
      if (res.status !== 200) { text('sc-count'); return text('sc-list-err', trouble(res)); }
      schoolList = res.body.schools || [];
      sortCodes(); renderCodes();
    }, function () { text('sc-count'); text('sc-list-err', OFFLINE); });
  }

  // Copying: the clipboard where the browser has it, else the older copy command (old iPads).
  // The word under the button says what happened, and is read out (role="status").
  var lastTip = '';
  function legacyCopy(words) {
    var f = document.createElement('textarea');
    f.value = words; f.setAttribute('readonly', '');
    f.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(f);
    f.select();
    try { f.setSelectionRange(0, words.length); } catch (e) { /* not needed everywhere */ }
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(f);
    return ok;
  }
  function copy(words, b, tip) {
    function report(ok) {
      var msg = ok ? 'Copied' : 'Select the code to copy it';
      if (msg === lastTip) msg += '\u00A0'; // VoiceOver skips a message the same as the last one
      lastTip = msg;
      clearTimeout(b.tipTimer);
      tip.className = ok ? 'tip' : 'tip bad';
      tip.textContent = msg;
      b.tipTimer = setTimeout(function () { tip.textContent = ''; }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(words).then(function () { report(true); }, function () { report(legacyCopy(words)); });
    } else {
      report(legacyCopy(words));
    }
  }

  $('sc-add').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var form = this, name = $('sc-name').value.replace(/^\s+|\s+$/g, ''), own = $('sc-code').value.replace(/^\s+|\s+$/g, '');
    text('sc-ok'); text('sc-err'); text('sc-name-err'); text('sc-code-err');
    $('sc-name').removeAttribute('aria-invalid'); $('sc-code').removeAttribute('aria-invalid');
    if (!name) return fail('sc-name', 'Type the school’s name.');
    if (own && own.replace(/[^A-Za-z0-9]/g, '').length < 6) return fail('sc-code', 'A code needs 6 letters or numbers or more, or leave it empty.');
    busy = true; button(form, 'Making… ');
    post('admin/school-add', { name: name, note: $('sc-note').value, code: own }).then(function (res) {
      busy = false; button(form);
      if (ended(res)) return;
      if (res.status === 409) return fail('sc-code', 'That code is already in use. Try another, or leave it empty.');
      if (res.status === 400) {
        var f = res.body.fields || [];
        return f[0] === 'code' ? fail('sc-code', 'A code needs 6 letters or numbers or more, or leave it empty.') : fail('sc-name', 'Type the school’s name.');
      }
      if (res.status !== 200) return text('sc-err', trouble(res));
      var c = res.body.school;
      schoolList = schoolList.filter(function (x) { return x.key !== c.key; });
      schoolList.push(c); sortCodes(); renderCodes();
      form.reset();
      text('sc-ok', c.code + ' is ready for ' + c.name + '. Teachers there can sign in with it now.');
    }, function () { busy = false; button(form); text('sc-err', OFFLINE); });
  });

  function removeCode(c, b) {
    if (busy) return;
    if (!window.confirm('Remove ' + c.code + ' (' + c.name + ')? Nobody can sign in with it any more, and teachers who used it are signed out the next time they open a tool.')) return;
    busy = true; b.disabled = true; text('sc-list-ok'); text('sc-list-err');
    post('admin/school-remove', { code: c.code }).then(function (res) {
      busy = false; b.disabled = false;
      if (ended(res)) return;
      if (res.status === 409) return text('sc-list-err', c.code + ' is in the SCHOOL_CODES secret, so it can only be removed there.');
      if (res.status !== 200) return text('sc-list-err', trouble(res));
      schoolList = schoolList.filter(function (x) { return x.key !== c.key; });
      renderCodes();
      text('sc-list-ok', c.code + ' is removed.');
      $('sc-h').focus();
    }, function () { busy = false; b.disabled = false; text('sc-list-err', OFFLINE); });
  }

  // ---- arriving
  function start() {
    $('signin').hidden = true; $('admin').hidden = false; $('codes').hidden = false;
    text('who', me.name); $('who-line').hidden = false;
    $('add-email').value = param('add');
    $('add-school').value = param('school');
    if (param('add')) $('add-school').focus();
    load().then(function () { if (me) loadCodes(); });
  }
  me = get();
  if (me) start(); else if (param('add')) notice('Sign in to add ' + param('add') + '.');
})();
