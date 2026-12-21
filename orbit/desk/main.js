// The desk: what the desktop app does outside its window (newspapers, podcasts, the online library, films, search inside
// the books), for the page of the BookOrbit edition. It only listens inside the container; serve.py asks who is there
// and passes their calls on:
//   POST /call/<channel>   [arguments] → lines of JSON: { event, payload } while it runs, then { result } or { error }
//   GET  /media/<scheme>/… what the desktop loads as img://… or media://… (pictures, films, subtitles)
'use strict';
require('./guard');
const Module = require('module');
const http = require('http');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

const find = Module._resolveFilename;
Module._resolveFilename = function (name, ...rest) { return name === 'electron' ? require.resolve('./electron') : find.call(this, name, ...rest); };
const users = require('./users');
const search = require('./search');

const web = (text) => text.replaceAll('img://cache/', '/api/orbit/media/img/').replaceAll('media://', '/api/orbit/media/');

async function call(user, ch, req, res) {
  const parts = [];
  for await (const d of req) parts.push(d);
  const args = JSON.parse(Buffer.concat(parts).toString() || '[]');
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
  const line = (o) => { if (!res.writableEnded) res.write(web(JSON.stringify(o)) + '\n'); };
  const stop = user.listen((event, payload) => line({ event, payload }));
  const alive = setInterval(() => line({}), 15000);                      // a tunnel gives up on a silent answer
  try { line({ result: (await user.call(ch, req.headers.cookie || '', Array.isArray(args) ? args : [])) ?? null }); }
  catch (e) { line({ error: String(e?.message || e).slice(0, 500) }); }
  finally { stop(); clearInterval(alive); res.end(); }
}

async function media(user, scheme, rest, req, res) {
  const img = scheme === 'img', fn = user.schemes[img ? 'img' : 'media'];
  const answer = await fn(new Request(img ? 'img://cache/' + rest : `media://${scheme}/${rest}`, { method: req.method, headers: req.headers.range ? { Range: req.headers.range } : {} }));
  const head = Object.fromEntries([...answer.headers].filter(([k]) => !k.startsWith('access-control-')));
  // it stands under the page's own address: nothing in it may run there
  Object.assign(head, { 'content-security-policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'" });
  if (/mpegurl/i.test(head['content-type'] || '')) {
    const text = Buffer.from(web(await answer.text()));
    res.writeHead(answer.status, { ...head, 'content-length': text.length });
    return res.end(text);
  }
  res.writeHead(answer.status, head);
  if (!answer.body || req.method === 'HEAD') { await answer.body?.cancel().catch(() => {}); return res.end(); }
  return pipeline(Readable.fromWeb(answer.body), res).catch(() => {});   // the player went away
}

const server = http.createServer((req, res) => {
  const [, what, name, ...rest] = new URL(req.url, 'http://desk').pathname.split('/');
  const id = String(req.headers['x-user'] || '');
  (async () => {
    if (!/^\d+$/.test(id)) { res.writeHead(403); return res.end(); }
    const user = users.get(id);
    if (what === 'call' && req.method === 'POST') return call(user, decodeURIComponent(name), req, res);
    if (what === 'media' && /^(img|proxy|subs|thumb|image|live)$/.test(name)) return media(user, name, rest.join('/'), req, res);
    res.writeHead(404); return res.end();
  })().catch((e) => { console.error('[desk]', what, e.message); if (!res.headersSent) res.writeHead(502); res.end(); });
});
server.listen(+(process.env.DESK_PORT || 8097), '127.0.0.1', () => { require('jsdom'); console.log('[desk] ready'); });      // jsdom takes a moment: not at the first article
process.on('unhandledRejection', (e) => console.error('[desk]', e?.message || e));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { users.flushAll(); search.close(); process.exit(0); });
setInterval(users.tidy, 864e5).unref();
users.tidy();
