// BookOrbit, as the person whose sign-in came with the call.
'use strict';
const http = require('http');
const https = require('https');
const { OWN } = require('./guard');

const BASE = new URL(process.env.BOOKORBIT_URL || 'http://bookorbit-app:3000');
const API = BASE.pathname.replace(/\/$/, '') + '/api/v1/';

function ask(cookie, path, { method = 'GET', body, headers = {}, limit = 200e6 } = {}) {
  return new Promise((resolve, reject) => {
    const req = (BASE.protocol === 'https:' ? https : http).request({
      host: BASE.hostname, port: BASE.port || undefined, path: API + path, method, agent: false, timeout: 120000, [OWN]: true,
      headers: { ...headers, Cookie: cookie, ...(body ? { 'Content-Length': body.length } : {}) },
    }, (res) => {
      const parts = [];
      let size = 0;
      res.on('data', (d) => { size += d.length; if (size > limit) req.destroy(new Error('too large')); else parts.push(d); });
      res.on('end', () => {
        const data = Buffer.concat(parts);
        if (res.statusCode < 300) resolve(data);
        else reject(Object.assign(new Error('BookOrbit: HTTP ' + res.statusCode), { status: res.statusCode, said: data.toString().slice(0, 500) }));
      });
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('BookOrbit: timeout')));
    req.on('error', reject);
    req.end(body);
  });
}
const json = async (cookie, path, data) => JSON.parse(await ask(cookie, path, data ? { method: 'POST', body: Buffer.from(JSON.stringify(data)), headers: { 'Content-Type': 'application/json' } } : {}));

/** Every book this person may see, as cards; asked again after a minute. */
const lists = new Map();
function books(user, cookie) {
  const old = lists.get(user);
  if (old && Date.now() - old.at < 60000) return old.list;
  const list = (async () => {
    const out = [];
    for (let page = 0; ; page++) {
      const r = await json(cookie, 'books/query', { sort: [{ field: 'title', dir: 'asc' }], pagination: { page, size: 200 } });
      out.push(...r.items);
      if (!r.items.length || out.length >= r.total) return out;
    }
  })();
  lists.set(user, { at: Date.now(), list });
  list.catch(() => lists.delete(user));
  return list;
}

/** Puts a file into the first library this person may add to. → the book's number */
async function upload(cookie, name, data) {
  const mark = 'orbit' + require('crypto').randomBytes(16).toString('hex');
  const body = Buffer.concat([
    Buffer.from(`--${mark}\r\nContent-Disposition: form-data; name="file"; filename="${name.replace(/["\r\n]/g, '')}"\r\nContent-Type: application/octet-stream\r\n\r\n`),
    data, Buffer.from(`\r\n--${mark}--\r\n`)]);
  let last = new Error('Your BookOrbit account has no library to add books to.');
  for (const lib of await json(cookie, 'libraries')) {
    try {
      const r = JSON.parse(await ask(cookie, `libraries/${lib.id}/upload`, { method: 'POST', body, headers: { 'Content-Type': 'multipart/form-data; boundary=' + mark } }));
      lists.clear();
      return r.bookId;
    } catch (e) {
      last = e.status === 403 ? new Error('Your BookOrbit account may not add books.') : e.status === 409 ? new Error('This book is already in your BookOrbit library.') : e;
      if (e.status === 409 || !e.status) break;
    }
  }
  throw last;
}

module.exports = { ask, json, books, upload };
