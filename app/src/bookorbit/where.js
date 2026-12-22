// Where the reader is in the library, kept on this device, so that a page that started again opens there and not at the
// start menu. Phones end pages they keep in the background (iOS above all: a book opened in the BookOrbit app, a call,
// another app for a while), and the page that comes back is a new start. Kept every few seconds while the page is
// seen and when it goes to the background; a start within some hours goes back (main.js resumeWhere), seated where
// the reader sat. Another building (the settings start the page again for it) starts at the menu.
// (No import of world/building.js: library.js loads this file before the settings are there, and building.js reads
// the building from them once, when it is first loaded. main.js says which building it is.)

const KEY = 'cozy-orbit.where', HOURS = 12;

/** Keep the place from now on (once the library is entered: state.entered). */
export function keepWhere(world, state, building) {
  const save = () => {
    if (!state.entered) return;
    const p = world.player, num = (v) => (Number.isFinite(+v) ? +(+v).toFixed(3) : null);
    const seat = p.seated ? world.actions.seatedId || null : null;
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), building, pose: [p.position.x, p.position.z, p.yaw, p.pitch, p.ground].map(num), seat })); } catch { /* full or off: a start at the menu */ }
  };
  setInterval(() => { if (!document.hidden) save(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  document.addEventListener('freeze', save);
  return save;
}

/** The place kept within the last hours in this building, or null. */
export function lastWhere(building, now = Date.now()) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || s.building !== building || !(now - s.at >= 0 && now - s.at < HOURS * 3600e3)) return null;
    if (!Array.isArray(s.pose) || !s.pose.slice(0, 3).every(Number.isFinite)) return null;
    return s;
  } catch { return null; }
}

/** Signed out: the next start is at the menu. */
export function forgetWhere() { try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } }
