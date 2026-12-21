// The audiobooks of BookOrbit for the shelf in the hall, the panel and the player (ui/audiobooks), in place of the
// desktop's folders. Places and bookmarks are BookOrbit's, so its own player and app go on where this one stopped.
import { WebStore } from '../web/idb.js';

const AUDIO = new Set(['m4b', 'm4a', 'mp3', 'aac', 'ogg', 'oga', 'opus', 'flac', 'wav']);
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const s = [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20)].join('-'); };
const audioFiles = (card) => (card.files || []).filter((f) => ['primary', 'content'].includes(f.role) && AUDIO.has(String(f.format).toLowerCase()));

export class Listen {
  constructor(lib) { Object.assign(this, { lib, orbit: lib.orbit, emit: lib.emit, books: new Map(), open: new Map(), waiting: new Map() }); }
  async start(account) {
    this.store = new WebStore('orbit-audio-' + account, { books: {} });
    await this.store.load();
    const now = () => { for (const id of this.waiting.keys()) this.send(id, true); };
    window.addEventListener('pagehide', now);
    document.addEventListener('visibilitychange', () => { if (document.hidden) now(); });
  }
  get known() { return this.store.get('books'); }

  /** The cards of all books, whenever they were fetched. */
  update(cards) {
    const next = new Map();
    for (const c of cards) {
      const files = audioFiles(c), id = 'ab' + c.id;
      if (!files.length || c.status === 'missing') continue;
      const size = files.reduce((a, f) => a + (Number(f.sizeBytes) || 0), 0), had = this.known[id] || {}, nr = c.seriesIndex == null ? NaN : +c.seriesIndex, v = c.coverVersion || 1;
      const info = had.size === size ? had : { size, rate: had.rate, progress: had.progress };
      this.known[id] = info;
      next.set(id, {
        id, book: c.id, kind: files.length > 1 ? 'folder' : 'file', title: c.title || 'Untitled', author: (c.authors || []).join(', ') || null, narrator: info.narrator || null, series: c.seriesName || null,
        seriesIndex: Number.isFinite(nr) ? nr : null, year: c.publishedYear || null, genre: (c.genres || [])[0] || null, description: info.description || null, duration: info.duration || 0,
        trackCount: info.tracks || files.length, chapterCount: info.chapters || 0, formats: [...new Set(files.map((f) => String(f.format).toLowerCase()))], size, mtime: Date.parse(c.updatedAt || c.addedAt) || 0,
        added: Date.parse(c.addedAt) || null, bookmarks: this.books.get(id)?.bookmarks || [], path: '', folder: 'BookOrbit',
        cover: c.hasCover ? { thumb: `api/v1/books/${c.id}/thumbnail?v=${v}`, large: `api/v1/books/${c.id}/cover?v=${v}`, color: null } : null, progress: info.progress || null,
        listening: ['reading', 'rereading'].includes(c.readStatus?.status),
      });
    }
    this.books = next;
    this.store.save();
    this.tell();
    this.lookInto();
  }
  state() { return { folders: [{ path: 'BookOrbit' }], books: [...this.books.values()].map((b) => ({ ...b })), scan: { active: false, phase: 'idle', done: 0, total: 0, unavailable: [], files: this.books.size } }; }
  tell() { this.emit('audiobooks:update', this.state()); }

  /** Lengths and places of the books that lack them, a few at a time, so that the list can show them. */
  async lookInto() {
    if (this.looking) return;
    this.looking = true;
    const want = [...this.books.values()].filter((b) => !b.duration || b.listening).map((b) => b.id);
    const one = async () => { for (let id; (id = want.shift());) await this.look(id).catch(() => { want.length = 0; }); };
    await Promise.all([one(), one(), one(), one()]);
    this.looking = false;
    this.store.save();
    this.tell();
  }
  async look(id) {
    const b = this.books.get(id);
    if (!b) return null;
    const [m, at] = await Promise.all([this.orbit.json(`v1/audiobooks/${b.book}/manifest`), this.orbit.json(`v1/audiobooks/${b.book}/playback-state`)]);
    const starts = [];
    let sum = 0;
    for (const a of m.assets) { starts.push(sum); sum += (a.durationMs || 0) / 1000; }
    const rec = { m, starts, total: sum || m.totalDurationMs / 1000, at };
    this.open.set(id, rec);
    Object.assign(this.known[id], { duration: rec.total, tracks: m.assets.length, chapters: m.chapters.length, narrator: m.book.narrators.join(', ') || null });
    if (!this.waiting.has(id)) this.known[id].progress = this.place(id, at);
    Object.assign(b, { duration: rec.total, trackCount: m.assets.length, chapterCount: m.chapters.length, narrator: this.known[id].narrator, progress: this.known[id].progress });
    return rec;
  }
  place(id, at) {
    const { m, starts, total } = this.open.get(id), track = at ? m.assets.findIndex((a) => a.assetId === at.assetId) : -1;
    if (track < 0) return null;
    return { track, offset: at.positionMs / 1000, position: starts[track] + at.positionMs / 1000, duration: total, finished: !!at.completed, lastPlayed: Date.parse(at.capturedAt) || null, rate: this.known[id].rate || null };
  }
  /** A place in the whole book (seconds) as a track and the time in it. */
  locate(id, sec) { const { starts } = this.open.get(id); let track = starts.length - 1; while (track > 0 && starts[track] > sec) track--; return { track, offset: Math.max(0, sec - starts[track]) }; }

  async book(id) {
    const b = this.books.get(id);
    if (!b) return null;
    await this.send(id);
    const rec = await this.look(id);
    const [marks, more] = await Promise.all([this.marks(id).catch(() => []), this.known[id].description === undefined ? this.orbit.json('v1/books/' + b.book).catch(() => null) : null]);
    b.bookmarks = marks;
    if (more) b.description = this.known[id].description = more.description ? new DOMParser().parseFromString(more.description, 'text/html').body.textContent.trim().slice(0, 1500) : null;
    this.store.save();
    const { m, starts } = rec, index = new Map(m.assets.map((a, i) => [a.assetId, i]));
    return { ...b,
      tracks: m.assets.map((a, i) => ({ url: `api/v1/audiobooks/${b.book}/assets/${a.assetId}/content`, name: `${i + 1}.${a.format}`, title: `${i + 1}`, duration: (a.durationMs || 0) / 1000, exact: false, start: starts[i] })),
      chapters: m.chapters.map((c) => ({ track: index.get(c.assetId) ?? 0, offset: c.assetOffsetMs / 1000, title: c.title })) };
  }

  // ---- where the listener is: kept here at once, sent when it stands still for a moment or every 15 seconds
  async progress(id, patch = {}) {
    const b = this.books.get(id), info = this.known[id];
    if (!b) return null;
    if (!this.open.has(id)) await this.look(id);
    const rec = this.open.get(id), p = { ...(b.progress || { track: 0, offset: 0, position: 0 }) };
    if (Number.isFinite(patch.rate)) info.rate = p.rate = patch.rate;
    for (const k of ['track', 'offset', 'position']) if (Number.isFinite(patch[k])) p[k] = patch[k];
    p.duration = rec.total;
    if (patch.finished != null) p.finished = !!patch.finished;
    if (patch.finished) { const track = rec.m.assets.length - 1; Object.assign(p, { track, offset: rec.total - rec.starts[track], position: rec.total }); }
    if (patch.reset) Object.assign(p, { track: 0, offset: 0, position: 0, finished: false });
    if (patch.touch !== false) p.lastPlayed = Date.now();
    b.progress = info.progress = p;
    this.store.save();
    if (patch.reset || Number.isFinite(patch.position) || patch.finished != null) {
      const w = this.waiting.get(id) || { since: Date.now() };
      clearTimeout(w.timer);
      Object.assign(w, { reset: !!patch.reset, place: p, at: new Date().toISOString(), timer: setTimeout(() => this.send(id), patch.finished || patch.reset ? 0 : Math.max(0, Math.min(6000, w.since + 15000 - Date.now()))) });
      this.waiting.set(id, w);
    }
    return { ...p };
  }
  async send(id, leaving = false) {
    const w = this.waiting.get(id), rec = this.open.get(id), b = this.books.get(id);
    if (!w || !rec || !b) return;
    clearTimeout(w.timer);
    this.waiting.delete(id);
    const path = `v1/audiobooks/${b.book}/playback-state`;
    try {
      if (w.reset) { await this.orbit.call(path, { method: 'DELETE', keepalive: leaving }); rec.at = null; return; }
      const asset = rec.m.assets[w.place.track];
      const put = () => this.orbit.json(path, { method: 'PUT', keepalive: leaving, body: { assetId: asset.assetId, positionMs: Math.round(Math.min(w.place.offset * 1000, asset.durationMs || Infinity)),
        capturedAt: w.at, operationId: uuid(), baseRevision: rec.at?.revision || 0, manifestRevision: rec.m.revision } });
      try { rec.at = await put(); } catch (e) {
        if (![409, 412].includes(e.status)) throw e;                               // listened to somewhere else meanwhile: this is the later place
        const { m, at } = { m: await this.orbit.json(`v1/audiobooks/${b.book}/manifest`), at: await this.orbit.json(path) };
        if (Date.parse(at?.capturedAt) > Date.parse(w.at)) { rec.at = at; return; }
        Object.assign(rec, { m, at });
        rec.at = await put();
      }
    } catch (e) {
      if (!e.status && !this.waiting.has(id)) { this.waiting.set(id, w); w.timer = setTimeout(() => this.send(id), 30000); }          // no connection: again later
      else console.warn('[audiobooks] place', e?.message || e);
    }
  }

  // ---- bookmarks
  async marks(id) {
    const list = (await this.orbit.json(`v1/audiobooks/${this.books.get(id).book}/bookmarks`)) || [];
    return list.map((x) => ({ id: x.id, ...this.locate(id, x.positionMs / 1000), position: x.positionMs / 1000, note: x.note || (x.title === 'Bookmark' ? '' : x.title), created: Date.parse(x.createdAt) }))
      .sort((a, b) => a.position - b.position);
  }
  async marked(id, added) {
    const bookmarks = await this.marks(id), b = this.books.get(id);
    b.bookmarks = bookmarks;
    this.emit('audiobooks:bookmarks', { id, bookmarks });
    return { bookmarks, ...(added ? { added: bookmarks.find((m) => m.id === added) } : {}) };
  }
  api() {
    const at = (id, mark = '') => `v1/audiobooks/${this.books.get(id).book}/bookmarks${mark && '/' + mark}`;
    return {
      state: async () => this.state(), book: (id) => this.book(id), progress: (id, patch) => this.progress(id, patch),
      bookmarkAdd: async (id, { position = 0, note = '' } = {}) => {
        const r = await this.orbit.json(at(id), { method: 'POST', body: { clientId: uuid(), positionMs: Math.round(position * 1000), title: note.trim().slice(0, 80) || 'Bookmark' } });
        return this.marked(id, r.id);
      },
      bookmarkRemove: async (id, mark) => { await this.orbit.call(at(id, mark), { method: 'DELETE' }); return this.marked(id); },
      bookmarkNote: async (id, mark, note) => { await this.orbit.call(at(id, mark), { method: 'PATCH', body: { title: String(note || '').trim().slice(0, 80) || 'Bookmark' } }); return this.marked(id); },
      trackDuration: async () => false, rescan: async () => this.lib.refresh(), reveal: async () => false, addFolder: async () => null, removeFolder: async () => null,
    };
  }
}
