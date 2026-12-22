// The library of the BookOrbit edition, in place of web/web-library.js (build/web.js swaps them, COZY_BACKEND=bookorbit):
// the same calls and events, but the books, their shelves, covers, files and reading places are BookOrbit's. What was
// there last is kept in IndexedDB for each account, so that the shelves stand at once at the next start.
import { colorFromString, computeDepartments, localDay, publicBook, searchBooks, setFolderDepartment, UPDATE_FIELDS } from '../../../electron/library/shelving.js';
import { booksReadIn, isFinished, noteProgress, readingGoal, streakOf } from '../../../electron/library/reading-log.js';
import { findDuplicates } from '../../../electron/library/duplicates.js';
import { normalizeLanguage } from '../../../electron/library/language.js';
import { averageColor } from '../core/cover-art.js';
import { i18n } from '../core/i18n.js';
import { idb, WebStore } from '../web/idb.js';
import { Orbit, SignedOut } from './client.js';
import { askSignIn } from './sign-in.js';
import { fileOf, LEFT_OVER, placeOf, READING, readMarks } from './shelves.js';
import { newer, read, ready, turned } from './places.js';
import { GUIDE } from './words.js';
import { Desk } from './desk.js';
import { Listen } from './listen.js';
import { forgetWhere } from './where.js';
import './page.js';

const LAST = 'cozy-orbit.account', FOLDERS = [{ id: 'bookorbit', path: 'BookOrbit', mode: 'structured', kind: 'bookorbit' }];
const EVERY = 5 * 60000, RENEW = 10 * 60000;
const phone = () => matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 900;

export class WebLibrary {
  constructor({ settings, emit }) {
    Object.assign(this, { settings, emit, books: {}, coverUrls: new Map(), fileUrls: new Map(), orbit: new Orbit(), rules: {}, dups: null });
    // what BookOrbit decides, or what comes later: the panels leave these out (core/platform.js has())
    this.features = { shelving: false, readMark: false, folders: false, audiobooks: true, audiobookFolders: false, musicFolder: true, paintingsFolder: true };
    this.listen = new Listen(this);
    this.guide = GUIDE;
    this.scanState = { active: false, done: 0, total: 0, phase: 'idle', unavailable: [] };
    this.ready = this.init();
  }

  // ---------------------------------------------------------------- start --
  async init() {
    if (!(this.settings.get('folders') || []).length) this.settings.set('language', /^de/i.test(navigator.language) ? 'de' : 'en');    // the first start
    i18n.setLanguage(this.settings.get('language'));
    this.settings.set('folders', FOLDERS);
    let me = null;
    try { me = await this.orbit.me(); } catch (e) {
      // no connection: the shelves as they were, for whoever was signed in here last
      if (!(e instanceof SignedOut)) me = JSON.parse(localStorage.getItem(LAST) || 'null');
      if (!me) { await askSignIn(this.orbit); me = await this.orbit.me(); }
    }
    this.account = { id: me.id, name: me.name || me.username || '' };
    localStorage.setItem(LAST, JSON.stringify(this.account));
    this.db = new WebStore('orbit-' + me.id, { books: {}, history: [], notes: {} });
    this.stats = new WebStore('orbit-stats-' + me.id, { days: {}, sessions: [] });
    await this.db.load(); await this.stats.load();
    this.books = this.db.get('books');
    await this.listen.start(me.id);
    await this.askDesk();
    const mine = me.id + '.';
    for (const [k, blob] of await idb.entries('covers')) if (String(k).startsWith(mine) && blob) this.setCoverUrl(String(k).slice(mine.length), blob);
    this.orbit.onSignedOut = () => this.signInAgain();
    if (Object.keys(this.books).length) setTimeout(() => this.refresh(), 300); else await this.refresh();
    let last = Date.now();
    const again = () => { if (!document.hidden && Date.now() - last > EVERY) { last = Date.now(); this.refresh(); } };
    setInterval(() => { again(); if (!document.hidden && Date.now() - this.orbit.renewed > RENEW) this.orbit.renew().catch(() => {}); }, 60000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.sendPlaces(true); else again(); });
    window.addEventListener('pagehide', () => this.sendPlaces(true));
    window.addEventListener('online', () => { this.sendPlaces(); this.refresh(); });
    this.sendPlaces();
    return this;
  }
  /** Whether this server has the desk (orbit/desk); without a connection, whether it had it the last time. */
  async askDesk() {
    const KEY = 'cozy-orbit.desk';
    try { localStorage.setItem(KEY, (await this.orbit.json('orbit/health')).desk ? '1' : ''); } catch { /* as it was */ }
    if (!localStorage.getItem(KEY)) return;
    Object.assign(this.features, { feeds: true, podcasts: true, catalog: true, mediathek: true, browser: true, fulltext: true, fulltextManage: false, filmDownloads: false });
    this.desk = new Desk(this);
    this.desk.readOn();
  }
  async signInAgain() {
    await askSignIn(this.orbit);
    const me = await this.orbit.me().catch(() => null);
    if (me && me.id !== this.account.id) { location.reload(); return; }          // someone else: their own shelves
    this.refresh(); this.sendPlaces();
  }
  async signOut() {
    await this.sendPlaces();
    await this.orbit.signOut().catch(() => {});
    await this.flush();
    localStorage.removeItem(LAST); forgetWhere();
    location.reload();
  }

  // ---------------------------------------------------------------- books --
  refresh() {
    this.refreshing ||= this.fetchBooks()
      .catch((e) => { if (!(e instanceof SignedOut)) console.warn('[bookorbit] refresh', e?.message || e); })
      .finally(() => { this.refreshing = null; });
    return this.refreshing;
  }
  sections() { return this.settings.get('bookorbit')?.sections === 'collection' ? 'collection' : 'genre'; }
  async fetchBooks() {
    const grouped = this.sections() === 'collection';
    const [cards, libraries, rules, collections] = await Promise.all([this.orbit.books(), this.orbit.libraries().catch(() => this.libraries || {}), this.orbit.json('orbit/sections').catch(() => this.rules), grouped ? this.orbit.collections() : {}]);
    this.rules = rules || {}; this.libraries = libraries;
    const seen = new Set();
    let changed = false;
    for (const card of cards) {
      const file = fileOf(card), id = 'bo' + card.id, old = this.books[id];
      if (!file || card.status === 'missing') continue;
      seen.add(id);
      const next = this.fromCard(card, file, placeOf(card, { rules: this.rules, library: libraries[card.libraryId], collection: grouped ? collections[card.id] || LEFT_OVER : null }), old);
      if (old && JSON.stringify(old) === JSON.stringify(next)) continue;
      this.books[id] = next;
      changed = true;
    }
    for (const b of Object.values(this.books)) if (!seen.has(b.id) && !b.missing) { b.missing = true; changed = true; }
    if (changed) { this.db.save(); this.notify(); }
    this.fetchCovers();
    this.listen.update(cards);
  }
  fromCard(card, file, place, old) {
    const b = { bookmarks: [], annotations: [], positions: [], readingSeconds: 0, timesOpened: 0, lastLocation: null, progress: 0, borrowed: false, hasCover: false, ...old };
    const id = 'bo' + card.id, waiting = this.db.get('notes')[id]?.send;         // read here, not in BookOrbit yet
    const added = Date.parse(card.addedAt) || 0, nr = card.seriesIndex == null ? NaN : +card.seriesIndex;
    if (old && old.file !== file.id) { b.lastLocation = null; delete b.hereProgress; delete b.hereAt; }          // another file, other places
    Object.assign(b, {
      id, book: card.id, file: file.id, kind: file.kind, format: file.format, size: file.size, mtime: Date.parse(card.updatedAt || card.addedAt) || 0,
      title: card.title || 'Untitled', author: (card.authors || []).join(', '), language: normalizeLanguage(card.language) || null, isbn: card.isbn13 || null,
      publisher: card.publisher || null, year: card.publishedYear || null, subjects: [...new Set([...(card.tags || []), ...(card.genres || [])])].slice(0, 30),
      pageCount: card.pageCount || null, series: card.seriesName || null, seriesIndex: Number.isFinite(nr) ? nr : null, addedAt: added, born: added,
      progress: waiting ? b.progress : (Number(card.readingProgress) || 0) / 100, cover: card.hasCover ? String(card.coverVersion || 1) : null,
      folder: 'BookOrbit', folderId: 'bookorbit', folderMode: 'structured', departmentSource: 'folder',
      status: card.readStatus?.status || 'unread', rating: card.ratingExact ?? card.rating ?? null, missing: false, indexed: true, ...readMarks(card),
    });
    setFolderDepartment(b, place.section, place.shelf);
    b.path = b.relPath = `${place.section}/${place.shelf ? place.shelf + '/' : ''}${b.title}.${b.format}`;
    b.coverColor ||= colorFromString(b.title);
    for (const k of ['finishedAt', 'readMark']) if (b[k] === undefined) delete b[k];
    return b;
  }
  /** The covers that are new or changed, a few at a time; each goes on its book as it arrives. */
  async fetchCovers() {
    if (this.covering) return;
    const want = this.live().filter((b) => b.cover && (b.coverHave !== b.cover || !this.coverUrls.has(b.id))).map((b) => b.id);
    if (!want.length) return;
    this.covering = true;
    this.scanState = { active: true, done: 0, total: want.length, phase: 'index', unavailable: [] };
    this.emit('library:scan', this.scanState);
    const one = async () => {
      for (let id; (id = want.shift());) {
        const version = this.books[id].cover;
        try {
          const blob = await (await this.orbit.call(`v1/books/${this.books[id].book}/thumbnail`)).blob();
          const pic = await createImageBitmap(blob), c = document.createElement('canvas');
          c.width = 40; c.height = 60;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(pic, 0, 0, 40, 60);
          pic.close();
          await idb.put('covers', `${this.account.id}.${id}`, blob);
          this.setCoverUrl(id, blob);
          const b = this.books[id];                                               // a refresh may have made a new record
          Object.assign(b, { hasCover: true, coverHave: version, coverSource: 'book', coverVersion: (b.coverVersion || 0) + 1, coverColor: averageColor(ctx, 40, 60) });
          this.notifyBook(id);
        } catch (e) { if (e instanceof SignedOut) want.length = 0; }
        this.scanState.done++;
        this.emit('library:scan', this.scanState);
      }
    };
    await Promise.all([1, 2, 3, 4, 5, 6].map(one));
    this.covering = false;
    this.db.save();
    this.scanState = { ...this.scanState, active: false, phase: 'idle' };
    this.emit('library:scan', this.scanState);
    this.notify();
  }
  setCoverUrl(id, blob) {
    const old = this.coverUrls.get(id);
    this.coverUrls.set(id, URL.createObjectURL(blob));
    if (old) setTimeout(() => URL.revokeObjectURL(old), 10000);
  }
  live() { return Object.values(this.books).filter((b) => !b.missing); }
  /** As the panels see it. keepsPlace: returned to the desk, it goes back to its own shelf (main.js loadRecent). */
  publicBook(b) { return { ...publicBook(b, this.dups), keepsPlace: b.department === READING }; }
  getState() {
    const live = this.live();
    this.dups = findDuplicates(live.map((b) => ({ id: b.id, title: b.title, author: b.author, year: b.year, isbn: b.isbn, contentHash: null, size: b.size })));
    const books = live.map((b) => this.publicBook(b));
    return { books, departments: computeDepartments(books, (id) => this.books[id]?.title || ''), folders: FOLDERS, scan: this.scanState, web: { attention: [], canPick: false } };
  }
  notify() { clearTimeout(this.notifyTimer); this.notifyTimer = setTimeout(() => this.emit('library:update', this.getState()), 250); }
  notifyBook(id) { const b = this.books[id]; if (b) this.emit('library:book', this.publicBook(b)); }

  // ---------------------------------------------------------------- reading --
  coverUrl(id) { return this.coverUrls.get(id) || ''; }
  /** The book as it is now: read on another device since, it goes on there. */
  async getBook(id) {
    let b = this.books[id];
    if (!b) return null;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 3000);
    const ask = (path) => this.orbit.json(path, { signal: stop.signal }).catch(() => null);
    const [there, more] = await Promise.all([ask(`orbit/places/${b.book}/${b.file}`), b.description === undefined ? ask('v1/books/' + b.book) : null]);
    clearTimeout(timer);
    b = this.books[id];
    if (more) b.description = more.description ? new DOMParser().parseFromString(more.description, 'text/html').body.textContent.trim().slice(0, 2000) : null;
    const to = newer(there, { progress: b.hereProgress, at: b.hereAt }, b.format), notes = this.db.get('notes');
    if (to) {
      Object.assign(b, { progress: there.progress, hereProgress: there.progress, hereAt: there.at, lastLocation: to });
      notes[id] = { sec: 0 };
    }
    this.db.save();
    return this.publicBook(b);
  }
  /** The file for the reader. The next place it reports is where it opened, not something that was read. */
  async bookUrl(id) {
    const b = this.books[id];
    if (!b) return null;
    const r = await this.orbit.call(`orbit/files/${b.file}?format=${encodeURIComponent(b.kind)}${phone() ? '&small=1' : ''}`)
      .catch((e) => { console.warn('[bookorbit] file', e?.message || e); return null; });
    if (!r) return null;
    const blob = await r.blob(), type = { cbz: 'application/vnd.comicbook+zip', fb2: 'application/x-fictionbook+xml' }[b.format] || blob.type;   // how the reader tells them apart
    const url = URL.createObjectURL(blob.slice(0, blob.size, type)), old = this.fileUrls.get(id);
    if (old) URL.revokeObjectURL(old);
    this.fileUrls.delete(id); this.fileUrls.set(id, url);
    while (this.fileUrls.size > (phone() ? 1 : 3)) { const [k, u] = this.fileUrls.entries().next().value; URL.revokeObjectURL(u); this.fileUrls.delete(k); }
    (this.db.get('notes')[id] ||= { sec: 0 }).arrived = true;
    return url;
  }
  async readText() { return null; }
  updateBook(id, patch) {
    const b = this.books[id];
    if (!b) return null;
    const was = Number(b.progress) || 0, first = !b.lastLocation;
    for (const [k, v] of Object.entries(patch || {})) if (UPDATE_FIELDS.includes(k) && !['title', 'author', 'language'].includes(k)) b[k] = v;
    if (typeof patch?.progress === 'number') {
      noteProgress(b, was);
      const n = (this.db.get('notes')[id] ||= { sec: 0 });
      if (turned(n, { was, now: patch.progress, first, location: patch.lastLocation, pages: b.format === 'epub' ? null : b.pageCount })) {
        b.hereAt = Date.now();
        this.sendSoon();
      }
      b.hereProgress = patch.progress;
    }
    this.db.save(); this.notifyBook(id);
    return this.publicBook(b);
  }
  sendSoon() { this.sendTimer ||= setTimeout(() => { this.sendTimer = null; this.sendPlaces(); }, 4000); }
  /** The places read to since the last time. Without an answer from BookOrbit they wait for the next. */
  async sendPlaces(leaving = false) {
    if (!this.db?.loaded || (this.sending && !leaving)) return;
    this.sending = true;
    let moved = false;
    try {
      await Promise.all(Object.entries(this.db.get('notes')).map(async ([id, n]) => {
        const b = this.books[id], body = b && ready(n, b.format), sent = n.send;
        if (!body) return;
        const got = await this.orbit.json(`orbit/places/${b.book}/${b.file}`, { method: 'POST', body, keepalive: leaving }).catch(() => null);
        if (!got || got.result === 'only just opened' || n.send !== sent) return;    // asked again after more reading
        delete n.send;
        if (got.result === 'sent' && b.department !== READING) moved = true;
      }));
    } finally { this.sending = false; this.db.save(); }
    if (moved && !leaving) this.refresh();                                           // it stands under Currently Reading now
  }
  addReadingTime(id, seconds) {
    const b = this.books[id];
    if (!b || !(seconds > 0)) return;
    seconds = Math.min(seconds, 600);
    b.readingSeconds = (b.readingSeconds || 0) + seconds; b.lastRead = Date.now();
    const days = this.stats.get('days'), day = (days[localDay()] ||= { seconds: 0, books: {} });
    day.seconds += seconds; day.books[id] = (day.books[id] || 0) + seconds;
    const n = (this.db.get('notes')[id] ||= { sec: 0 });
    read(n, seconds);
    if (n.send) this.sendSoon();
    this.stats.save(); this.db.save();
  }
  log(entry) { const h = this.db.get('history'); h.unshift({ at: Date.now(), ...entry }); if (h.length > 500) h.length = 500; this.db.save(); }
  openBook(id) {
    const b = this.books[id];
    if (!b) return null;
    b.timesOpened = (b.timesOpened || 0) + 1; b.lastRead = Date.now();
    this.log({ id, type: 'open' });
    return this.publicBook(b);
  }
  borrow(id, flag) {
    const b = this.books[id];
    if (!b) return null;
    b.borrowed = !!flag; b.borrowedAt = flag ? Date.now() : null;
    this.log({ id, type: flag ? 'borrow' : 'return', location: b.lastLocation, progress: b.progress });
    this.notifyBook(id);
    return this.publicBook(b);
  }
  history(limit = 60) {
    return this.db.get('history').slice(0, limit).filter((h) => this.books[h.id] && !this.books[h.id].missing).map((h) => ({ ...h, book: this.publicBook(this.books[h.id]) }));
  }
  getStats() {
    const days = this.stats.get('days'), list = Object.entries(days).sort((a, b) => a[0].localeCompare(b[0])), books = this.live(), totals = {};
    for (const [, v] of list) for (const [id, s] of Object.entries(v.books)) totals[id] = (totals[id] || 0) + s;
    const top = Object.entries(totals).filter(([id]) => this.books[id] && !this.books[id].missing).sort((a, b) => b[1] - a[1]).slice(0, 12)
      .map(([id, seconds]) => ({ book: this.publicBook(this.books[id]), seconds }));
    const { streak, today } = streakOf(days), year = new Date().getFullYear(), done = booksReadIn(books, year, (id) => this.dups?.groupOf.get(id)?.id || null);
    return { days: Object.fromEntries(list.slice(-90)), streak, readToday: today, top, totalSeconds: list.reduce((a, [, v]) => a + v.seconds, 0), totalBooks: books.length,
      started: books.filter((b) => b.progress > 0).length, finished: books.filter(isFinished).length,
      goal: { year, count: done.count, target: readingGoal(this.settings.get('shelves')?.readingGoal), ids: done.ids.slice(0, 60) } };
  }
  search(query, { limit = 100 } = {}) { return searchBooks(this.live(), query, { limit, publicBook: (b) => this.publicBook(b) }); }
  async searchText(q) {
    const r = this.desk && await this.desk.invoke('fulltext:search', { q, limit: 40, hits: 1 }).catch(() => null);
    return (r?.books || []).filter((b) => this.books[b.id]).map((b) => ({ book: this.publicBook(this.books[b.id]), excerpt: (b.items[0]?.snippet?.text || '').trim() }));
  }

  // ---------------------------------------------------------------- what BookOrbit does itself --
  scanAll() { return this.refresh(); }
  reindex() { this.refresh(); }
  reindexAll() { this.refresh(); }
  async addFolder() { this.refresh(); return FOLDERS; }
  async addSource() { return FOLDERS; }
  async setFolders() { return FOLDERS; }
  async reopen() { return false; }
  setDepartment(id) { return this.books[id] ? this.publicBook(this.books[id]) : null; }
  markRead(id) { return this.setDepartment(id); }
  /** iPhones and iPads (which call themselves a Mac) can hand a book to the BookOrbit app. */
  get hasApp() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
  /** What opens a book in this browser: BookOrbit's own reader ('bookorbit'), its app ('app') or the reader of Cozy Shelves ('shelves'). */
  reader() { const r = this.settings.get('bookorbit')?.reader; return r === 'shelves' || (r === 'app' && this.hasApp) ? r : 'bookorbit'; }
  setReader(reader) { this.settings.set('bookorbit', { ...this.settings.get('bookorbit'), reader }); }
  /** Where the words of a search hit stand, for readerUrl. */
  async placeOf(id, hit) { return hit && this.desk ? (await this.desk.invoke('fulltext:place', { id, u: hit.u, q: hit.q }).catch(() => null))?.cfi || null : null; }
  readerUrl(id, at) {
    const b = this.books[id];
    return `read/${b.book}/${b.file}?format=${encodeURIComponent(b.kind)}${b.kind === 'epub' && /^epubcfi\(/.test(at || '') ? '&cfi=' + encodeURIComponent(at) : ''}`;
  }
  own(id) { const b = this.books[id]; return b ? { status: b.status, rating: b.rating ?? null } : null; }
  /** Sets { status } or { rating } in BookOrbit; the book as it is afterwards, on its new shelf. */
  async change(id, what) {
    const [part, data] = 'status' in what ? ['status', { status: what.status }] : ['personal-rating', { rating: what.rating }];
    await this.orbit.call(`v1/books/${this.books[id].book}/${part}`, { method: 'PATCH', body: data });
    await this.refreshing;                                                       // one under way may still bring the old state
    await this.refresh();
    return this.publicBook(this.books[id]);
  }
  /** By 'genre' or by 'collection'. */
  async setSections(sections) {
    this.settings.set('bookorbit', { ...this.settings.get('bookorbit'), sections });
    await this.refreshing;
    return this.refresh();
  }
  flush() { return Promise.all([this.db?.flush(), this.stats?.flush(), this.settings.flush()]); }
}
