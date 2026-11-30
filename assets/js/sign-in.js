/* Teacher sign-in (sign-in/index.html): email a 6-digit code, or use a school code, then go back to
   the tool. The server (ai.wrastem.com/auth/) answers with a signed note, kept on this device under
   "wra-teacher" for 30 days (assets/js/teacher.js reads it). /sign-in/?out=1 signs this device out.
   What anyone types is only put on the page as plain text (textContent), never as HTML.
   Plain older JavaScript, so it also runs on old iPads and Chromebooks. */
(function () {
  var API = document.querySelector('meta[name="sign-in-endpoint"]').content;
  var KEY = 'wra-teacher';
  // where to go after signing in: only these pages, so the address can't send anyone elsewhere
  var TOOLS = { worksheets: '../cell-kit-generator/', 'standards-ai': '../standards-ai/' };
  var STEPS = ['step-email', 'step-code', 'step-school', 'step-done'];
  var OFFLINE = 'The sign-in server can’t be reached. Check your internet connection, then try again.';
  var NO_STORAGE = 'This browser won’t let the site remember you. Turn off private browsing, then try again.';
  var email = '';

  function $(id) { return document.getElementById(id); }
  function param(name) { var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : ''; }
  var next = TOOLS[param('next')] || '';

  function show(id, focus) {
    STEPS.forEach(function (s) { $(s).hidden = s !== id; });
    [].forEach.call(document.querySelectorAll('.err, .ok'), function (e) { e.textContent = ''; });
    [].forEach.call(document.querySelectorAll('input'), function (i) { i.removeAttribute('aria-invalid'); });
    if (focus) $(focus).focus();
  }
  function fail(id, msg) {
    $(id + '-err').textContent = msg;
    $(id).setAttribute('aria-invalid', 'true');
    $(id).focus();
  }
  function notice(msg) {
    var n = $('notice');
    n.textContent = msg;
    n.hidden = !msg;
  }
  function busy(form, label) {
    var b = form.querySelector('button[type=submit]');
    if (!b.getAttribute('data-label')) b.setAttribute('data-label', b.firstChild.textContent);
    b.disabled = !!label;
    b.firstChild.textContent = label || b.getAttribute('data-label');
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  // what any step says for a busy, switched-off or broken server
  function trouble(res) {
    if (res.status === 429) return 'That’s a lot of tries in a row. Wait a minute, then try again.';
    if (res.status === 503) return 'Sign-in isn’t switched on yet. Please try again later.';
    return 'Something went wrong on the server. Please try again in a minute.';
  }

  function remember(s) {
    try { localStorage.setItem(KEY, JSON.stringify({ token: s.token, name: s.name, exp: s.exp })); } catch (e) { return false; }
    if (next) location.replace(next); else done(s.name, true);
    return true;
  }
  function forget() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing kept */ } }
  function done(name, focus) {
    $('who').textContent = name;
    show('step-done');
    if (focus) $('done-h').focus();
  }

  // Ask for a code for `email`. Resolves to true, or to the message to show.
  function sendCode() {
    return post('start', { email: email }).then(function (res) {
      if (res.status === 200) {
        $('code-to').textContent = email;
        // test copies on this computer only (the live server never sends this)
        $('dev-code').hidden = !res.body.dev_code;
        $('dev-code-n').textContent = res.body.dev_code || '';
        return true;
      }
      var e = res.body.error;
      if (e === 'not_allowed') return email.slice(email.indexOf('@') + 1) + ' isn’t on the sign-in list. Use your school email, or a school code if your school has one.';
      if (e === 'invalid') return 'Enter your full school email, like name@wra.net.';
      if (e === 'email_failed') return 'The code email couldn’t be sent. Please try again in a minute.';
      return trouble(res);
    }, function () { return OFFLINE; });
  }

  $('step-email').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = this;
    email = $('email').value.replace(/\s/g, '').toLowerCase();
    if (!/^[^@]+@[^@]+\.[a-z]{2,}$/i.test(email)) return fail('email', 'Enter your full school email, like name@wra.net.');
    $('email-err').textContent = '';
    busy(form, 'Sending… ');
    sendCode().then(function (r) {
      busy(form);
      if (r !== true) return fail('email', r);
      notice('');
      $('code').value = '';
      show('step-code', 'code');
    });
  });

  $('step-code').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = this, code = $('code').value.replace(/\D/g, '');
    if (code.length !== 6) return fail('code', 'Type the 6 digits from the email.');
    $('resent').textContent = '';
    busy(form, 'Checking… ');
    post('verify', { email: email, code: code }).then(function (res) {
      busy(form);
      if (res.status === 200 && res.body.token) { if (!remember(res.body)) fail('code', NO_STORAGE); return; }
      var er = res.body.error, left = res.body.left;
      fail('code', er === 'wrong_code' ? 'That code isn’t right. Check the email and try again' + (left === 1 ? ' (1 try left).' : left ? ' (' + left + ' tries left).' : '.')
        : er === 'too_many' ? 'Too many wrong tries, so that code has stopped working. Send a new code below.'
        : er === 'expired' ? 'That code has expired. Send a new code below.'
        : trouble(res));
    }, function () { busy(form); fail('code', OFFLINE); });
  });

  $('resend').addEventListener('click', function () {
    var b = this;
    b.disabled = true;
    $('code-err').textContent = '';
    $('resent').textContent = '';
    sendCode().then(function (r) {
      b.disabled = false;
      if (r !== true) return fail('code', r);
      $('code').value = '';
      $('code').removeAttribute('aria-invalid');
      $('resent').textContent = 'New code sent. Check your email.';
      $('code').focus();
    });
  });

  $('step-school').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = this, code = $('school-code').value.trim();
    if (!code) return fail('school-code', 'Type the school code you were given.');
    busy(form, 'Checking… ');
    post('school', { code: code }).then(function (res) {
      busy(form);
      if (res.status === 200 && res.body.token) { if (!remember(res.body)) fail('school-code', NO_STORAGE); return; }
      fail('school-code', res.body.error === 'wrong_code' ? 'That school code doesn’t match. Check it with whoever shared it, or sign in with your email.' : trouble(res));
    }, function () { busy(form); fail('school-code', OFFLINE); });
  });

  $('to-school').addEventListener('click', function () { show('step-school', 'school-code'); });
  $('to-email').addEventListener('click', function () { show('step-email', 'email'); });
  $('change-email').addEventListener('click', function () { show('step-email', 'email'); });
  $('sign-out').addEventListener('click', function () {
    forget();
    notice('You’re signed out on this device.');
    show('step-email', 'email');
  });

  // Arriving: ?out=1 signs out; an existing sign-in goes straight on.
  if (param('out')) {
    forget();
    notice('You’re signed out on this device.');
    if (history.replaceState) history.replaceState(null, '', location.pathname);
  } else {
    var t = null;
    try { t = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* signed out */ }
    if (t && t.token && t.exp > new Date().getTime()) {
      if (next) location.replace(next); else done(t.name);
    }
  }
})();
