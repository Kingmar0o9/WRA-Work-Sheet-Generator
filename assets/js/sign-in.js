/* Teacher sign-in (sign-in/index.html): email a 6-digit code, or use a school code, then go back to
   the tool. The server (ai.wrastem.com/auth/) answers with a signed note and also sets it as an
   HttpOnly cookie; this page keeps a copy under "wra-teacher" (assets/js/teacher.js reads it and
   renews both on each visit). /sign-in/?out=1 signs this browser out.
   What anyone types is only put on the page as plain text (textContent), never as HTML.
   Plain older JavaScript, so it also runs on old iPads and Chromebooks. */
(function () {
  var API = document.querySelector('meta[name="sign-in-endpoint"]').content;
  var KEY = 'wra-teacher', OUT = 'wra-signout';
  // where to go after signing in: only these pages, so the address can't send anyone elsewhere
  var TOOLS = { worksheets: '../cell-kit-generator/', 'standards-ai': '../standards-ai/' };
  var STEPS = ['step-email', 'step-code', 'step-school', 'step-done'];
  var OFFLINE = 'The sign-in server can’t be reached. Check your internet connection, then try again.';
  var NOT_FOUND = 'We couldn’t find that email. Sign-in opens once Mark confirms your kit, for the email you requested it with. Check it for typos, or reply to any email from WRA STEM Kits to ask.';
  var email = '';

  function $(id) { return document.getElementById(id); }
  // (a mangled address, like ?next=%, must not stop the page: it just counts as no answer)
  function param(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
  }
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked: the cookie still works */ } }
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
  // credentials: the server's answer may set or clear the sign-in cookie
  function post(path, body) {
    return fetch(API + path, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  // what any step says for a busy, switched-off or broken server
  function trouble(res) {
    if (res.status === 429) return 'That’s a lot of tries in a row. Wait a few minutes, then try again.';
    if (res.status === 503) return 'Sign-in isn’t switched on yet. Please try again later.';
    return 'Something went wrong on the server. Please try again in a minute.';
  }

  function remember(s) {
    put(OUT, null);
    put(KEY, JSON.stringify({ token: s.token, name: s.name, exp: s.exp }));
    if (next) location.replace(next); else done(s.name, true);
  }
  // Clears the saved copy now, and the cookie as soon as the server can be reached (teacher.js
  // finishes the job on a later visit if this browser is offline now).
  function forget() {
    put(KEY, null);
    put(OUT, '1');
    post('signout', {}).then(function (res) { if (res.status === 200) put(OUT, null); }, function () {});
  }
  function done(name, focus) {
    $('who').textContent = name;
    show('step-done');
    if (focus) $('done-h').focus();
  }

  // One code email per sign-in. Each request for a code sends an email, so:
  // - only one request at a time (`sending`): a second tap, Enter plus a click, or a browser that
  //   still fires submit on a disabled button can't send a second email;
  // - "send a new code" waits WAIT seconds after each code (the email often takes that long);
  // - going back and sending the same address again inside that wait just shows the code step,
  //   since the code already on its way still works.
  // The server (ai.wrastem.com) also answers a repeat for the same email within a few seconds
  // without emailing again, for a reply that got lost on a slow school network.
  var WAIT = 30, sending = false, sentTo = '', sentAt = 0, ticker = null;
  function waitLeft() { return sentTo === email ? Math.ceil(WAIT - (new Date().getTime() - sentAt) / 1000) : 0; }
  // the countdown on "send a new code" (worked out from the clock, so a paused tab can't stretch it)
  function tick() {
    var b = $('resend'), left = waitLeft();
    if (!b.getAttribute('data-label')) b.setAttribute('data-label', b.textContent);
    b.disabled = left > 0 || sending;
    b.textContent = b.getAttribute('data-label') + (left > 0 ? ' in ' + left + ' s' : '');
    if (left <= 0 && ticker) { clearInterval(ticker); ticker = null; }
  }
  function startWait() {
    sentTo = email;
    sentAt = new Date().getTime();
    if (!ticker) ticker = setInterval(tick, 1000);
    tick();
  }

  // Ask for a code for `email`. Resolves to true, or to the message to show.
  function sendCode() {
    sending = true;
    return post('start', { email: email }).then(function (res) {
      sending = false;
      if (res.status === 200) {
        $('code-to').textContent = email;
        // test copies on this computer only (the live server never sends this)
        $('dev-code').hidden = !res.body.dev_code;
        $('dev-code-n').textContent = res.body.dev_code || '';
        startWait();
        return true;
      }
      var e = res.body.error;
      if (e === 'not_registered') return NOT_FOUND;
      if (e === 'invalid') return 'Enter your full email address, like name@school.org.';
      if (e === 'email_failed') return 'The code email couldn’t be sent. Please try again in a minute.';
      return trouble(res);
    }, function () { sending = false; return OFFLINE; });
  }

  $('step-email').addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var form = this;
    email = $('email').value.replace(/\s/g, '').toLowerCase();
    if (!/^[^@]+@[^@]+\.[a-z]{2,}$/i.test(email)) return fail('email', 'Enter your full email address, like name@school.org.');
    $('email-err').textContent = '';
    notice('');
    if (waitLeft() > 0) {
      // a code for this address was sent a moment ago and still works: don't email another
      $('code').value = '';
      show('step-code', 'code');
      tick();
      $('resent').textContent = 'We just sent a code to this address. Check your email.';
      return;
    }
    busy(form, 'Sending… ');
    sendCode().then(function (r) {
      busy(form);
      if (r !== true) return fail('email', r);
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
      if (res.status === 200 && res.body.token) return remember(res.body);
      var er = res.body.error, left = res.body.left;
      fail('code', er === 'wrong_code' ? 'That code isn’t right. Check the email and try again' + (left === 1 ? ' (1 try left).' : left ? ' (' + left + ' tries left).' : '.')
        : er === 'too_many' ? 'Too many wrong tries, so that code has stopped working. Send a new code below.'
        : er === 'expired' ? 'That code has expired. Send a new code below.'
        : trouble(res));
    }, function () { busy(form); fail('code', OFFLINE); });
  });

  $('resend').addEventListener('click', function () {
    if (sending || waitLeft() > 0) return;
    var b = this;
    b.disabled = true;
    $('code-err').textContent = '';
    $('resent').textContent = '';
    sendCode().then(function (r) {
      tick();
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
      if (res.status === 200 && res.body.token) return remember(res.body);
      fail('school-code', res.body.error === 'wrong_code' ? 'That school code doesn’t match. Check it with whoever shared it, or sign in with your email.' : trouble(res));
    }, function () { busy(form); fail('school-code', OFFLINE); });
  });

  $('to-school').addEventListener('click', function () { show('step-school', 'school-code'); });
  $('to-email').addEventListener('click', function () { show('step-email', 'email'); });
  $('change-email').addEventListener('click', function () { show('step-email', 'email'); });
  $('sign-out').addEventListener('click', function () {
    forget();
    notice('You’re signed out on this browser.');
    show('step-email', 'email');
  });

  // "Have a school code?" only when there is one to have. Hidden until the server says so, and
  // left hidden if it can't be asked, so the option never flashes up and then vanishes.
  post('options', {}).then(function (res) {
    if (res.status === 200 && res.body.school_codes === true) $('school-alt').hidden = false;
  }, function () {});

  // Arriving: ?out=1 signs out; a sign-in this browser still has (saved copy or cookie) goes straight on.
  var t = null;
  try { t = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* signed out */ }
  var pending = false;
  try { pending = !!localStorage.getItem(OUT); } catch (e) { /* none */ }
  if (param('out')) {
    forget();
    notice('You’re signed out on this browser.');
    if (history.replaceState) history.replaceState(null, '', location.pathname);
  } else if (t && t.token && t.exp > new Date().getTime()) {
    if (next) location.replace(next); else done(t.name);
  } else if (pending) {
    forget();
  } else {
    post('session', {}).then(function (res) { if (res.status === 200 && res.body.token) remember(res.body); }, function () {});
  }
})();
