// BookOrbit's own reader, full screen over the room (settings: "Books open in"). The server hands it through under this
// address (orbit/server/serve.py), so it uses the same sign-in, and it saves places, bookmarks and highlights by itself.
import { h } from '../core/dom.js';
import { i18n } from '../core/i18n.js';

const T = (de, en) => (i18n.lang === 'de' ? de : en);

/** The BookOrbit app on an iPhone or iPad. It has no address for a book, but gives Apple's Shortcuts an action that opens
 *  one: a shortcut with this name, set up once by hand (orbit/README.md), gets the title. */
export const SHORTCUT = 'Open in BookOrbit';
export const appUrl = (title) => `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}&input=text&text=${encodeURIComponent(title)}`;

function mountApp(el, ctx, { id, location }) {
  const { orbit } = ctx.api.library;
  const title = orbit.title(id);
  const go = h('a.btn.primary', { href: appUrl(title) }, T('In der App öffnen', 'Open in the app'));
  el.appendChild(h('div.bo-reader', h('div.bo-wait', h('h2', title), go,
    h('button.btn', { onclick: () => ctx.openPanel('bookorbit', { id, location, here: true }) }, T('Hier lesen', 'Read here instead')),
    h('button.btn.ghost', { onclick: () => ctx.close() }, T('Schließen', 'Close')))));
  // whether the app is there can't be asked: the card stays until the page has been left for it and is back
  let away = false;
  const seen = () => { if (document.hidden) away = true; else if (away) ctx.close(); };
  document.addEventListener('visibilitychange', seen);
  const first = setTimeout(() => go.click(), 150);
  return {
    unmount() {
      clearTimeout(first);
      document.removeEventListener('visibilitychange', seen);
      if (away) { ctx.bus.emit('reader:closed', { id }); orbit.refresh(); }
    },
    onKey(e) { if (e.key !== 'Escape') return false; ctx.close(); return true; },
  };
}

export function mount(el, ctx, params) {
  const { id, location, here, hit } = params, { orbit } = ctx.api.library;
  if (orbit.reader() === 'app' && !here && !hit) return mountApp(el, ctx, params);
  const frame = h('iframe', { title: 'BookOrbit', allow: 'fullscreen; autoplay; clipboard-write; screen-wake-lock', ...(hit ? {} : { src: orbit.readerUrl(id, location) }) });
  if (hit) orbit.placeOf(id, hit).then((at) => { if (!closed) frame.src = orbit.readerUrl(id, at || location); });
  const text = h('p', T('Das Buch wird geöffnet …', 'Opening the book …'));
  const root = h('div.bo-reader', h('div.bo-wait', text, h('button.btn', { onclick: () => ctx.close() }, T('Schließen', 'Close'))), frame);
  el.appendChild(root);
  const inside = () => { try { return frame.contentWindow.location.pathname; } catch { return null; } };
  const reading = (path) => /\/read\/\d+\/\d+\/?$/.test(path || '');
  let closed = false;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  /** The room is back at once, the book stays loaded a little longer, unseen: BookOrbit saves an EPUB's place a moment
   *  after the last page turn and forgets it when left before that; comics and PDFs save when they are left by its router. */
  const settle = async () => {
    await pause(3000);
    const router = frame.contentDocument?.querySelector('#app')?.__vue_app__?.config.globalProperties.$router;
    if (router && reading(inside())) { await Promise.race([router.push('/read/done'), pause(1000)]); await pause(1000); }
    frame.contentWindow.location.replace('about:blank');
  };
  // its way back is the browser's, which would leave the room: here it closes the book
  frame.addEventListener('load', () => {
    if (closed || !reading(inside())) return;
    const win = frame.contentWindow;
    if (!win.document.querySelector('#app')) { frame.style.display = 'none'; text.textContent = T('BookOrbit antwortet gerade nicht.', 'BookOrbit isn’t answering right now.'); return; }
    const go = win.history.go.bind(win.history);
    win.history.back = () => ctx.close();
    win.history.go = (n) => (n < 0 ? ctx.close() : go(n));
    frame.focus();
    win.focus();
    // where its bars hide isn't obvious: said once in each browser
    if (localStorage.getItem('cozy-orbit.bars')) return;
    localStorage.setItem('cozy-orbit.bars', '1');
    const hint = h('div.bo-hint', matchMedia('(pointer: coarse)').matches ? T('Tippe in die Mitte für die Leiste mit dem Zurück-Pfeil', 'Tap the middle for the toolbar and the way back')
      : T('Klicke an den oberen Rand für die Leiste mit dem Zurück-Pfeil', 'Click the top edge for the toolbar and the way back'));
    root.appendChild(hint);
    setTimeout(() => hint.remove(), 7000);
  });
  // any other way out of the book (to its page, to the sign-in) ends here as well
  const watch = setInterval(() => { const path = inside(); if (path && path !== 'blank' && !reading(path)) ctx.close(); }, 250);
  return {
    unmount() {
      if (closed) return undefined;
      closed = true;
      clearInterval(watch);
      ctx.bus.emit('reader:closed', { id });
      window.focus();
      return settle().catch((e) => console.warn('[reader]', e)).then(() => { orbit.refresh(); });
    },
    // a key that lands out here was meant for the book
    onKey(e) {
      const win = !closed && reading(inside()) ? frame.contentWindow : null;
      if (!win) { if (e.key === 'Escape') ctx.close(); return true; }
      if (document.activeElement !== frame) frame.focus();
      win.focus();
      win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: e.key, code: e.code, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, bubbles: true, cancelable: true }));
      return true;
    },
  };
}
