// What a page opened from a home server needs besides the library.

// Books with scrambled fonts need SHA-1, which browsers only offer over https: the standard algorithm, for this page.
const sha1 = (data) => {
  const src = new Uint8Array(data.buffer || data, data.byteOffset || 0, data.byteLength);
  const all = new Uint8Array(((src.length + 72) >> 6) << 6), v = new DataView(all.buffer), w = new Int32Array(80);
  all.set(src); all[src.length] = 0x80;
  v.setUint32(all.length - 8, Math.floor(src.length / 0x20000000)); v.setUint32(all.length - 4, src.length << 3);
  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0].map((x) => x | 0), rot = (x, n) => (x << n) | (x >>> (32 - n));
  for (let p = 0; p < all.length; p += 64) {
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) {
      w[i] = i < 16 ? v.getInt32(p + i * 4) : rot(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999] : i < 40 ? [b ^ c ^ d, 0x6ed9eba1]
        : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc] : [b ^ c ^ d, 0xca62c1d6];
      [a, b, c, d, e] = [(rot(a, 5) + f + e + k + w[i]) | 0, a, rot(b, 30), c, d];
    }
    [a, b, c, d, e].forEach((x, i) => { h[i] = (h[i] + x) | 0; });
  }
  const out = new DataView(new ArrayBuffer(20));
  h.forEach((x, i) => out.setInt32(i * 4, x));
  return out.buffer;
};
if (!crypto.subtle) {
  Object.defineProperty(crypto, 'subtle', { value: { digest: async (kind, data) => {
    if (String(kind.name || kind).toUpperCase() !== 'SHA-1') throw new Error('only SHA-1 without https');
    return sha1(data);
  } } });
}

// The app paints its walls, wood and fabrics itself and keeps the pictures for the next start. A phone short of memory
// paints black ones, and they would come back at every start: they're looked for and painted again.
const PICTURES = 'lesesaal-textures';
const isBlack = async (blob) => {
  const pic = await createImageBitmap(blob, { resizeWidth: 16, resizeHeight: 16 });
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;                                        // no memory to look with: says nothing about the picture
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1, 1);
  if (!ctx.getImageData(0, 0, 1, 1).data[0]) return false;
  ctx.clearRect(0, 0, 16, 16); ctx.drawImage(pic, 0, 0, 16, 16);
  pic.close();
  const d = ctx.getImageData(0, 0, 16, 16).data;
  c.width = c.height = 0;
  for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) > 5) return false;
  return true;
};
const checkPictures = async () => {
  if (!(await indexedDB.databases()).some((d) => d.name === PICTURES)) return;
  const db = await new Promise((ok, no) => { const q = indexedDB.open(PICTURES); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  try {
    if (!db.objectStoreNames.contains('images')) return;
    const ask = (mode, f) => new Promise((ok, no) => { const q = f(db.transaction('images', mode).objectStore('images')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    const keys = await ask('readonly', (s) => s.getAllKeys()), bad = [];
    for (const k of keys) {
      const row = await ask('readonly', (s) => s.get(k));
      if (row?.blob && await isBlack(row.blob).catch(() => false)) bad.push(k);
    }
    // a wall is a set of pictures, and the app can't start with half a set: all of it goes, in one step
    const sets = new Set(bad.map((k) => k.split('\u0001')[0]));
    if (sets.size) {
      await new Promise((ok, no) => {
        const t = db.transaction('images', 'readwrite');
        for (const k of keys) if (sets.has(k.split('\u0001')[0])) t.objectStore('images').delete(k);
        t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error);
      });
    }
    if (bad.length) console.warn(`[page] ${bad.length} of ${keys.length} pictures were black`);
    const last = Number(localStorage.getItem('cozy-orbit.repaint')) || 0;
    if (bad.length && Date.now() - last > 600000) {
      localStorage.setItem('cozy-orbit.repaint', String(Date.now()));
      // still at the start: at once; in the library: when the page goes to the background (it comes back where it was)
      if (!window.__app?.state?.entered) location.reload();
      else document.addEventListener('visibilitychange', () => { if (document.hidden) location.reload(); }, { once: true });
    }
  } finally { db.close(); }
};
for (const seconds of [12, 60, 180]) {                            // they're kept little by little after a start
  setTimeout(() => checkPictures().catch((e) => console.warn('[page] pictures', e?.message || e)), seconds * 1000);
}

// An iPhone lets a page start sound only out of a touch, and here the answer of a server lies in between: the first touch
// opens the players of films, podcasts and audiobooks once, and they may start by themselves from then on.
const players = () => [globalThis.__cozyshelvesMediaPlayer?.video, globalThis.__cozyshelvesPodcastPlayer?.audio, globalThis.__cozyshelvesAudiobookPlayer?.audio];
const openPlayers = () => {
  const list = players().filter(Boolean);
  for (const el of list) if (!el.currentSrc && !el.src && !el.srcObject) el.load();
  if (list.length) for (const e of ['touchend', 'click']) window.removeEventListener(e, openPlayers, true);
};
for (const e of ['touchend', 'click']) window.addEventListener(e, openPlayers, true);
