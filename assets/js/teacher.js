/* Is a teacher signed in on this browser? Loaded in the <head> of Standards AI (the worksheet
   generator keeps its own copy so it stays one file) before the page is drawn, so the page shows
   the tool or the sign-in prompt, with no flash of the wrong one. It sets one class on <html>:
     teacher-in     signed in: show the tool
     teacher-out    signed out: show the sign-in prompt
     teacher-check  nothing saved on this page's side: ask the server (2.5 seconds at most) whether
                    this browser's sign-in cookie is still good, then switch to in or out.
   Two places remember a sign-in, both for 30 days from the last visit:
   - the HttpOnly cookie the server (ai.wrastem.com) sets, which pages can't read;
   - a copy in this site's local storage ("wra-teacher"), for offline use and for browsers that
     refuse the cookie.
   Each visit while online asks the server to renew both, so a teacher who keeps using the tools
   never signs in again. A page that wants to know when this changes sets window.wraOnTeacher.
   Free tries: visitors who aren't signed in may try the tool a few times first. A page that
   allows that says so on its <html>, as data-free="<storage key> <how many>"; once this browser
   has used them all (the number saved under that key), this adds the class free-done, and the
   page shows the sign-in prompt instead of the tool. On Standards AI the server keeps the real
   count; this copy is only so the page can show it. 
   Plain older JavaScript, so it also runs on old iPads. */
(function () {
  var KEY = 'wra-teacher', OUT = 'wra-signout', API = 'https://ai.wrastem.com/auth/';
  var d = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked: the cookie still works */ } }
  function saved() { var t = null; try { t = JSON.parse(get(KEY)); } catch (e) { /* signed out */ } return t && t.token && t.exp > new Date().getTime() ? t : null; }
  function state(s) {
    d.className = d.className.replace(/ ?teacher-(in|out|check)/g, '') + ' teacher-' + s;
    window.wraTeacher = s === 'in' ? saved() || {} : null;
    if (window.wraOnTeacher) window.wraOnTeacher(s);
  }
  function post(path, token) {
    var h = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(API + path, { method: 'POST', credentials: 'include', headers: h, body: '{}' });
  }

  var free = (d.getAttribute('data-free') || '').split(' ');
  if (free[0] && Number(get(free[0])) >= Number(free[1])) d.className += ' free-done';

  var t = saved();
  var online = !!window.fetch && navigator.onLine !== false;
  state(t ? 'in' : online ? 'check' : 'out');
  if (!online) return;

  // signed out while offline: finish clearing the cookie first, and don't sign back in
  if (get(OUT)) {
    post('signout').then(function (r) { if (r.ok) put(OUT, null); }, function () {});
    if (!t) state('out');
    return;
  }
  var timer = setTimeout(function () { if (!t) state('out'); }, 2500);
  post('session', t && t.token).then(function (r) {
    return r.json().then(function (j) { return { status: r.status, body: j }; });
  }).then(function (res) {
    clearTimeout(timer);
    if (res.status === 200 && res.body.token) {
      put(KEY, JSON.stringify({ token: res.body.token, name: res.body.name, exp: res.body.exp }));
      state('in');
    } else if (res.status === 401) {
      put(KEY, null);
      state('out');
    } else if (!t) state('out');
  }).then(null, function () {
    // offline or the server is down: keep what this browser saved
    clearTimeout(timer);
    if (!t) state('out');
  });
}());
