// What the desktop's modules (../../electron) take from Electron, for this server: fetch, the app's own address schemes
// and pictures that stay the size they are.
'use strict';
const { EventEmitter } = require('events');
const { Readable } = require('stream');

/** fetch; a body that was unpacked on the way loses the length it had when packed. */
async function plainFetch(url, init = {}) {
  const { bypassCustomProtocolHandlers, ...rest } = init;
  // the desktop calls itself Chrome, which it is; this isn't, and some papers turn away who only claims to be
  const headers0 = new Headers(rest.headers);
  if (/Chrome\//.test(headers0.get('user-agent') || '')) headers0.set('user-agent', 'CozyOrbit/1.0 (a personal reading room)');
  rest.headers = headers0;
  const res = await fetch(url, rest);
  if (!res.headers.get('content-encoding') || !res.body) return res;
  const headers = new Headers(res.headers);
  headers.delete('content-encoding'); headers.delete('content-length');
  const out = new Response(res.body, { status: res.status, headers });
  Object.defineProperty(out, 'url', { value: res.url });
  return out;
}

/** net.request as far as electron/mediathek uses it: GET, redirects followed by hand. */
function request({ url }) {
  const req = new EventEmitter(), headers = {}, stop = new AbortController();
  let follow = false;
  const go = async (at) => {
    const res = await fetch(at, { headers, redirect: 'manual', signal: stop.signal });
    const to = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && to) {
      await res.body?.cancel();
      const next = new URL(to, at).href;
      follow = false;
      req.emit('redirect', res.status, 'GET', next);
      return follow ? go(next) : null;
    }
    const body = res.body ? Readable.fromWeb(res.body) : Readable.from([]);
    body.statusCode = res.status;
    req.emit('response', body);
  };
  return Object.assign(req, {
    setHeader: (k, v) => { headers[k] = v; }, followRedirect: () => { follow = true; }, abort: () => stop.abort(),
    end: () => { go(url).catch((e) => { if (!stop.signal.aborted) req.emit('error', e); }); },
  });
}

// whoever registers right now (users.js) gets the handler of a scheme
const now = { schemes: null };
module.exports = {
  now,
  net: { fetch: plainFetch, request },
  protocol: { handle: (scheme, fn) => { now.schemes[scheme] = fn; } },
  nativeImage: { createFromBuffer: (b) => ({ isEmpty: () => false, getSize: () => ({ width: 0 }), toJPEG: () => null, resize() { return this; } }) },
  shell: {}, safeStorage: null,
};
