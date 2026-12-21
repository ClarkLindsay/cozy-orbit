// Which places are sent to BookOrbit. A look around in a book is no reading: after a jump, a place only counts once you
// read on from there. The server (orbit/server/places.py) then compares it with BookOrbit's own. No browser APIs here.
const SETTLE = 60, TURNS = 2;

/** Pages of PDFs and comics, as the reader writes them ("epubcfi(/6/2)" is the first), counted from 1 as in BookOrbit. */
export const pageOf = (cfi) => { const m = /^epubcfi\(\/6\/(\d+)\b/.exec(String(cfi || '')); return m ? Math.floor(+m[1] / 2) : null; };
export const pageCfi = (page) => `epubcfi(/6/${page * 2})`;

/** The notes n of one book: sec read here, jump not read on from yet, from where reading went on, send, arrived. */
export function turned(n, { was, now, first, location, pages }) {
  if (n.arrived) { delete n.arrived; return false; }              // opening at a place is no reading
  if (now === was) return false;
  const big = Math.max(0.08, pages ? 2.5 / pages : 0);
  if (Math.abs(now - was) > big && !(first && now < 0.02)) n.jump = { to: now, sec: n.sec || 0, turns: 0 };
  else if (n.jump) { n.jump.turns++; settle(n); }
  n.send = { progress: now, location: typeof location === 'string' ? location : null };
  return true;
}
export function read(n, seconds) { n.sec = (n.sec || 0) + Math.min(seconds, 600); settle(n); }
function settle(n) { if (n.jump && n.jump.turns >= TURNS && n.sec - n.jump.sec >= SETTLE) { n.from = n.jump.to; delete n.jump; } }

/** What to send now, or null. */
export function ready(n, format) {
  if (!n?.send || n.jump) return null;
  const { progress, location } = n.send, text = format === 'epub';
  return { progress, cfi: text ? location : null, page: ['pdf', 'cbz'].includes(format) ? pageOf(location) : null, seconds: Math.round(n.sec || 0), finish: n.from === undefined || progress - n.from >= 0.1 };
}

/** Where to open: BookOrbit's place when it is newer than the one here and somewhere else, else null. */
export function newer(there, here, format) {
  if (!there?.progress || there.at <= (here.at || 0) || Math.abs(there.progress - (here.progress || 0)) < 0.003) return null;
  if (format === 'epub' && String(there.cfi || '').startsWith('epubcfi(')) return there.cfi;
  if (['pdf', 'cbz'].includes(format) && there.page > 0) return pageCfi(there.page);
  return { fraction: there.progress };
}
