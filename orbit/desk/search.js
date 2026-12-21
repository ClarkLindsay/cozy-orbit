// Search inside all books: one index for everybody (the desktop's, electron/search/fulltext-db.js), filled from
// BookOrbit with the sign-in of whoever is here; what it finds is cut down to the books that person may see.
'use strict';
const path = require('path');
const { FulltextDB } = require('../../electron/search/fulltext-db');
const { parseQuery, findMatches } = require('../../electron/search/textnorm');
const orbit = require('./bookorbit');
const { pieces, cfiOf } = require('./text');

const KINDS = { epub: 'epub', kepub: 'epub', pdf: 'pdf' }, BIGGEST = 150e6, AGAIN = 7 * 864e5;
let db = null, busy = null, current = null;
const index = () => (db ||= new FulltextDB(path.join(process.env.DESK_DATA || '/data', 'search', 'index.db')).open());

/** The books of this person that have text: id → { title, author, file, key, kind }. */
async function mine(who) {
  const out = new Map();
  for (const c of await orbit.books(who.user, who.cookie)) {
    const files = (c.files || []).filter((f) => ['primary', 'content'].includes(f.role) && KINDS[String(f.format).toLowerCase()]);
    files.sort((a, b) => (b.role === 'primary') - (a.role === 'primary') || KINDS[a.format].localeCompare(KINDS[b.format]));
    const f = files[0];
    if (f) out.set('bo' + c.id, { title: c.title || '', author: (c.authors || []).join(', '), file: f.id, key: `${f.id}.${f.sizeBytes || 0}`, kind: KINDS[f.format.toLowerCase()], size: Number(f.sizeBytes) || 0 });
  }
  return out;
}
const missing = (books) => {
  const rows = new Map(index().list().map((r) => [r.id, r]));
  return [...books].filter(([id, b]) => { const r = rows.get(id); return !r || r.key !== b.key || r.state === 'partial' || (r.state === 'error' && r.tries < 3 && Date.now() - r.at > AGAIN); });
};

/** Reads what the index still lacks, one book after the other. Ends when BookOrbit no longer takes the sign-in. */
function fill(who, books) {
  busy ||= (async () => {
    for (const [id, b] of missing(books)) {
      current = { id, title: b.title, unit: 0, units: 0 };
      index().begin(id, b.key, b.kind === 'epub' ? 'flow' : b.kind);
      try {
        if (b.size > BIGGEST) throw new Error('too large');
        const data = await orbit.ask(who.cookie, `books/files/${b.file}/serve`, { limit: BIGGEST });
        let batch = [], next = 0;
        for await (const p of pieces(b.kind, data)) {
          batch.push(p); next = p.u + 1; current.unit = next;
          if (batch.length >= 24) { index().add(id, batch, next); batch = []; await new Promise((r) => setTimeout(r, 2)); }
        }
        index().add(id, batch, next);
        index().finish(id, { units: next });
      } catch (e) {
        if (e.status === 401 || /^connect|ECONN|timeout/.test(e.message)) { index().remove(id); break; }
        index().finish(id, { state: 'error', error: e.message });
      }
      who.send('fulltext:status', await status(who));
    }
    current = null;
    for (let i = 0; i < 50 && index().merge(200); i++) await new Promise((r) => setTimeout(r, 5));
  })().catch((e) => console.error('[search]', e.message)).finally(() => { busy = null; current = null; });
}

async function status(who) {
  const books = await mine(who), rows = index().list().filter((r) => books.get(r.id)?.key === r.key && r.state !== 'partial');
  return { enabled: true, ready: true, total: books.size, done: rows.length, notext: rows.filter((r) => r.state === 'notext').length, errors: rows.filter((r) => r.state === 'error').length,
    bytes: index().size(), running: !!busy, paused: null, waiting: Math.max(0, books.size - rows.length), current: current && books.has(current.id) ? current : null };
}
const hits = (q, id, kind, offset, count) => {
  const units = index().unitsOf(q, id);
  return { total: units.length, items: index().snippets(q, id, units.slice(offset, offset + count), 260).map((h) => (kind === 'pdf' ? { u: h.u, page: String(h.u + 1), loc: { p: h.u }, snippet: h.snippet }
    : { u: h.u, page: null, pos: null, chapter: h.chapter, loc: { s: h.s, o: h.o, len: h.len }, snippet: h.snippet })) };
};

const channels = {
  'fulltext:start': async (who) => { fill(who, await mine(who)); return status(who); },
  'fulltext:status': status,
  /** `only`: the ids to look in, when the page has narrowed it down (a section, a language). */
  'fulltext:search': async (who, { q = '', only = null, offset = 0, limit = 30, hits: shown = 3 } = {}) => {
    const t0 = Date.now(), parsed = parseQuery(String(q).slice(0, 300)), base = { q: parsed.text, status: await status(who), ok: true, books: [] };
    if (parsed.empty) return { ...base, empty: true };
    if (parsed.common) return { ...base, common: true };
    const books = await mine(who), pick = only && new Set(only), found = index().match(parsed);
    const list = found.books.filter((r) => books.has(r.id) && (!pick || pick.has(r.id)));
    const avg = list.reduce((a, r) => a + r.pages, 0) / (list.length || 1);
    for (const r of list) {
      const b = books.get(r.id), named = new Set(findMatches(`${b.title} ${b.author}`, parsed).map((m) => m.item)).size;
      r.score = (r.hits * 3) / (r.hits + 2 * (0.4 + (0.6 * Math.max(1, r.pages)) / avg)) + (1.5 * named) / (parsed.items.length || 1);
    }
    list.sort((a, b) => b.score - a.score || b.hits - a.hits);
    return { ...base, ms: Date.now() - t0, capped: !!found.capped, offset, totalBooks: list.length, totalHits: list.reduce((a, r) => a + r.hits, 0),
      books: list.slice(offset, offset + Math.min(limit, 100)).map((r) => ({ id: r.id, hits: r.hits, kind: r.kind, score: r.score, items: hits(parsed, r.id, r.kind, 0, Math.min(shown, 50)).items })) };
  },
  'fulltext:more': async (who, { q = '', id, offset = 0, count = 20 } = {}) => {
    const parsed = parseQuery(String(q).slice(0, 300)), book = (await mine(who)).get(id);
    if (!book || parsed.empty || parsed.common) return { id, items: [] };
    return { id, ...hits(parsed, id, book.kind === 'pdf' ? 'pdf' : 'flow', offset, Math.min(count, 100)) };
  },
  /** Where a hit is, for a reader: { cfi } in an EPUB, { page } in a PDF. */
  'fulltext:place': async (who, { q = '', id, u } = {}) => {
    const book = (await mine(who)).get(id);
    if (!book) return null;
    if (book.kind === 'pdf') return { page: u + 1 };
    const parsed = parseQuery(String(q).slice(0, 300)), [unit] = index().snippets(parsed, id, [u], 260);
    if (!unit) return null;
    const text = index().unitText(id, u) || '', words = findMatches(text, parsed).map((m) => text.slice(m.a, m.b));
    return { cfi: await cfiOf(await orbit.ask(who.cookie, `books/files/${book.file}/serve`, { limit: BIGGEST }), { s: unit.s, o: unit.o }, [...new Set(words)]) };
  },
  'fulltext:activity': () => true,
};
module.exports = { channels, close: () => db?.close() };
