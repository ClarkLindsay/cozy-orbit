// A page left open on a phone outlives a new version of the site: it keeps the old code, and the parts it has not
// loaded yet (a panel, a game) are no longer on the server. Such a page goes over to the new version where the reader
// was (bookorbit/where.js keeps the place when the page goes): when a part of it fails to load, and when the reader comes
// back to it after a while away and there is a newer version. Never while the page is in use. Only the browser build
// has a build stamp (build/web.js COZYSHELVES_BUILT); elsewhere nothing here does anything.
/* global COZYSHELVES_BUILT */
const BUILT = typeof COZYSHELVES_BUILT === 'string' ? COZYSHELVES_BUILT : null;
const KEY = 'cozy-orbit.updated', AWAY = 30e3;

/** A part of the page that could not be loaded (in Safari, Chrome and Firefox words). */
export function isMissingPart(e) {
  return /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Loading chunk .* failed/i.test(String(e?.message || e));
}
/** Is there a newer version than this page's on the server? */
async function newer() {
  if (!BUILT) return false;
  try { const r = await fetch('./build-info.json', { cache: 'no-store' }); if (!r.ok) return false; const i = await r.json(); return !!i.builtAt && i.builtAt !== BUILT; } catch { return false; }
}
function recently() { try { return Date.now() - +(sessionStorage.getItem(KEY) || 0) < 60e3; } catch { return true; } }
function restart() { try { sessionStorage.setItem(KEY, String(Date.now())); } catch { /* no second chance: none needed */ } location.reload(); }

/** After an error: the new version, if this was a part of an old one. True when the page starts again. */
export async function updateAfter(e) {
  if (!BUILT || !isMissingPart(e) || recently() || !(await newer())) return false;
  restart(); return true;
}

/** Has this phone the files of the version on the server? They are there once the cache named in the server's sw.js
 *  holds them and no worker is still installing. */
async function newFilesHere(reg) {
  try {
    if (reg.installing || reg.waiting) return false;
    const r = await fetch('./sw.js', { cache: 'no-store' }); if (!r.ok) return false;
    const name = /const CACHE = "([^"]+)"/.exec(await r.text())?.[1];
    // the cache is made when the worker starts installing, its files go in together at the end
    return !!name && (await caches.has(name)) && !!(await (await caches.open(name)).match('./index.html'));
  } catch { return false; }
}

/** Opened (from the home screen, too) while the server has a newer version: the service worker shows the version it
 *  has cached first and fetches the new one meanwhile. Once the new one is on the phone, the page starts again with it,
 *  but only on the start screen: `inUse()` (the library entered) leaves it for the next time the page comes back after
 *  a while away (watchForUpdates). `note(text)` says that the new version is on its way. */
export function updateOnStart({ inUse = () => false, note = null } = {}) {
  if (!BUILT || !('serviceWorker' in navigator)) return;
  (async () => {
    if (recently() || !(await newer())) return;
    // a page without a worker came from the server itself: starting it again would bring the same
    const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
    if (!reg || !navigator.serviceWorker.controller) return;
    reg.update().catch(() => { /* the browser looks itself */ });
    let told = false;
    for (const t0 = Date.now(); Date.now() - t0 < 5 * 60e3;) {
      if (inUse()) return;
      if (await newFilesHere(reg)) { if (!inUse()) restart(); return; }
      if (!told) { told = true; note?.({ de: 'Die neue Version wird geladen …', en: 'Loading the new version …' }); }
      await new Promise((r) => setTimeout(r, 1500));
    }
  })();
}

/** From the start of the page on: back after a while away, or an old part that does not load. */
export function watchForUpdates() {
  if (!BUILT) return;
  let away = 0;
  const back = async () => { if (Date.now() - away >= AWAY && !recently() && !document.hidden && (await newer())) restart(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away) back(); });
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) { away = away || 1; back(); } });
  window.addEventListener('unhandledrejection', (ev) => { if (isMissingPart(ev.reason)) updateAfter(ev.reason); });
}
