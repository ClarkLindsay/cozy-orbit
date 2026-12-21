// The desktop's modules, once for every person: their own feeds, podcasts and favourites in a folder of their own.
'use strict';
const fs = require('fs');
const path = require('path');
const electron = require('./electron');
const orbit = require('./bookorbit');
const search = require('./search');

const DATA = process.env.DESK_DATA || '/data';
const MODULES = ['feeds/feeds', 'feeds/podcasts', 'catalog/index', 'mediathek/index'].map((m) => require('../../electron/' + m));
// files and folders of a desktop: not for a server
const NOT_HERE = /^podcasts:(import|export)Opml$|^mediathek:(download|downloads|downloadOptions|pause|resume|remove|playable|reveal|folder|pickFolder|resetFolder|sizes|stats)$/;
const SOON = { then: (fn) => { fn(); return { catch() {} }; } };       // app.whenReady(): it is
const users = new Map();

function make(id) {
  const dir = path.join(DATA, 'users', id), inbox = path.join(dir, 'inbox');
  fs.rmSync(inbox, { recursive: true, force: true });
  fs.mkdirSync(inbox, { recursive: true });
  const handlers = new Map(), schemes = {}, listeners = new Set(), flush = [], shelved = new Set();
  const settings = { folders: [{ path: inbox, mode: 'auto' }] };
  const user = { id, seen: 0, schemes, flush, listen: (fn) => { listeners.add(fn); return () => listeners.delete(fn); } };
  const send = (ch, p) => { for (const fn of listeners) fn(ch, p); };
  const ctx = {
    ipcMain: { handle: (ch, fn) => { if (!NOT_HERE.test(ch)) handlers.set(ch, fn); }, on() {} },
    app: { getPath: (n) => (n === 'userData' ? dir : path.join(dir, n)), getVersion: () => '0', whenReady: () => SOON, on() {} },
    settings: { get: (k) => settings[k], set: (k, v) => { settings[k] = v; } },
    // a downloaded book is only there once BookOrbit has it
    broadcast: (ch, p) => { if (ch === 'catalog:progress' && p.done && !p.error) shelved.add(p.id); else send(ch, p); },
    protocol: electron.protocol, allowedRoots: new Set(), isInside: () => false, lfileUrl: () => '', getMainWindow: () => null, dialog: {},
    onShutdown: (name, fn) => flush.push(fn),
  };
  electron.now.schemes = schemes;
  for (const m of MODULES) m.register(ctx);
  electron.now.schemes = null;

  for (const ch of ['catalog:download', 'catalog:toEpub']) {
    const fetchBook = handlers.get(ch);
    handlers.set(ch, async (e, item, ...rest) => {
      const progress = (p) => send('catalog:progress', { id: item?.id, received: 1, total: 1, ...p });
      const got = await fetchBook(e, item, ...rest);
      try {
        const bookId = 'bo' + await orbit.upload(e.cookie, path.basename(got.path), await fs.promises.readFile(got.path));
        progress({ done: true, bookId, path: 'BookOrbit', built: !!got.built });
        return { path: 'BookOrbit', bookId, built: !!got.built };
      } catch (err) { progress({ done: true, error: err.message }); throw err; } finally { fs.rmSync(got.path, { force: true }); }
    });
  }
  handlers.set('catalog:sources', async () => (await require('../../electron/catalog/sources').describe()).filter((s) => s.config !== 'opds'));      // its password would have to be kept here
  handlers.set('podcasts:import', async (e, xml) => {
    const have = new Set((await handlers.get('podcasts:subscriptions')(e)).map((s) => s.feedUrl));
    const list = require('../../electron/feeds/podcasts').parseOpml(String(xml)).slice(0, 300);
    for (const s of list) if (!have.has(s.feedUrl)) await handlers.get('podcasts:subscribe')(e, s.feedUrl, { title: s.title, homepage: s.homepage }).catch(() => {});
    return { total: list.length, added: list.filter((s) => !have.has(s.feedUrl)).length };
  });
  for (const [ch, fn] of Object.entries(search.channels)) handlers.set(ch, (e, ...a) => fn({ user: id, cookie: e.cookie, send }, ...a));

  user.call = (ch, cookie, args) => {
    const fn = handlers.get(ch);
    if (!fn) throw new Error('unknown: ' + ch);
    return fn({ cookie }, ...args);
  };
  return user;
}

function get(id) {
  let u = users.get(id);
  if (!u) users.set(id, u = make(id));
  u.seen = Date.now();
  return u;
}
const flushAll = () => { for (const u of users.values()) for (const fn of u.flush) { try { fn(); } catch (e) { console.error(e.message); } } };

/** Pictures and articles nobody has looked at for two weeks go. */
function tidy() {
  const old = Date.now() - 14 * 864e5;
  for (const u of fs.existsSync(path.join(DATA, 'users')) ? fs.readdirSync(path.join(DATA, 'users')) : []) {
    for (const sub of ['feeds-cache/img', 'feeds-cache/articles', 'feeds-cache/catalog', 'mediathek/thumbs']) {
      const dir = path.join(DATA, 'users', u, sub);
      for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) { const p = path.join(dir, f); try { const s = fs.statSync(p); if (s.isFile() && s.mtimeMs < old) fs.unlinkSync(p); } catch {} }
    }
  }
}
module.exports = { get, flushAll, tidy };
