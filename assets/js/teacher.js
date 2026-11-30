/* Is a teacher signed in on this device? Loaded in the <head> of each teacher tool (Standards AI;
   the worksheet generator keeps its own copy so it works offline) before the page is drawn, so the
   page shows either the tool or the sign-in prompt, never a flash of the wrong one.
   The sign-in page (/sign-in/) saves {token, name, exp} under "wra-teacher"; signing out removes it.
   Plain older JavaScript, so it also runs on old iPads. */
(function () {
  var t = null;
  try { t = JSON.parse(localStorage.getItem('wra-teacher')); } catch (e) { /* storage blocked: signed out */ }
  var ok = !!(t && t.token && t.exp > new Date().getTime());
  document.documentElement.className += ok ? ' teacher-in' : ' teacher-out';
  window.wraTeacher = ok ? t : null;
}());
