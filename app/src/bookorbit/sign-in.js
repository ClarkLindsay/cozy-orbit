// The sign-in card, over the start screen or over the room when a session ends.
import { i18n } from '../core/i18n.js';

const T = (de, en) => (i18n.lang === 'de' ? de : en);
const PROBLEM = {
  wrong: () => T('Das stimmt nicht. Prüfe beides und versuche es noch einmal.', "That isn't right. Check both and try again."),
  wait: () => T('Zu viele Versuche. Warte eine Minute.', 'Too many tries. Wait a minute.'),
  failed: () => T('BookOrbit antwortet nicht.', "BookOrbit doesn't answer. Is it running?"),
};
const CSS = `.bo-in{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#e9e1d4;color:#3a322a;font:17px/1.45 system-ui,sans-serif}
.bo-in form{width:min(330px,84vw);box-sizing:border-box;background:#f5efe5;padding:26px;border-radius:14px;box-shadow:0 8px 30px #0002}
.bo-in h1{font:600 27px/1.2 'EB Garamond',Georgia,serif;margin:0 0 6px;color:inherit}
.bo-in input,.bo-in button{box-sizing:border-box;width:100%;font:inherit;padding:12px;border-radius:9px;margin-top:12px}
.bo-in input{border:1px solid #bcae9b;background:#fff;color:#222;user-select:text;-webkit-user-select:text}
.bo-in button{border:0;background:#28665f;color:#fff;font-weight:600;cursor:pointer}
.bo-in button:disabled{opacity:.6}.bo-in .e{color:#a3341f;margin-top:10px}.bo-in .e:empty{display:none}`;

let open = null;
/** Resolves once the person is signed in. */
export function askSignIn(orbit) {
  open ||= new Promise((resolve) => {
    const box = document.createElement('div');
    box.className = 'bo-in';
    box.innerHTML = '<style></style><form><h1>Cozy Orbit</h1><div class="h"></div>' +
      '<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="100" required>' +
      '<input name="password" type="password" autocomplete="current-password" maxlength="1024" required><div class="e" role="alert"></div><button></button></form>';
    const $ = (s) => box.querySelector(s), user = $('[name=username]'), pass = $('[name=password]'), error = $('.e');
    $('style').textContent = CSS;
    $('.h').textContent = T('Melde dich mit deinem BookOrbit-Konto an.', 'Sign in with your BookOrbit account.');
    $('button').textContent = T('Anmelden', 'Sign in');
    for (const [el, t] of [[user, T('Benutzername', 'Username')], [pass, T('Passwort', 'Password')]]) { el.placeholder = t; el.setAttribute('aria-label', t); }
    // the room behind listens to the keyboard: typing here is only for this card
    for (const e of ['keydown', 'keyup', 'keypress', 'pointerdown', 'mousedown', 'wheel']) box.addEventListener(e, (x) => x.stopPropagation());
    $('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('button').disabled = true; error.textContent = '';
      const problem = await orbit.signIn(user.value.trim(), pass.value).catch(() => 'failed');
      $('button').disabled = false;
      if (problem) { error.textContent = PROBLEM[problem](); pass.select(); return; }
      pass.value = '';
      box.remove(); open = null; resolve();
    });
    document.exitPointerLock?.();
    document.body.append(box);
    user.focus();
    fetch('/api/v1/auth/login-options').then((r) => r.json()).then((o) => {
      if (o.passwordLoginEnabled === false) error.textContent = T('Die Anmeldung mit Passwort ist in BookOrbit ausgeschaltet; anders geht es hier noch nicht.', 'Password sign-in is turned off in BookOrbit. Other ways to sign in aren\'t supported here yet.');
    }).catch(() => {});
  });
  return open;
}
