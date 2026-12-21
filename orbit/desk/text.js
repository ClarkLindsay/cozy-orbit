// The text of an EPUB or a PDF, in the pieces the search index stores, and the place of a piece in the book.
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const JSZip = require('jszip');
const { cleanText, indexTerms, letterCount } = require('../../electron/search/textnorm');

const PIECE = 2000;                                                       // characters
const VENDOR = path.join(__dirname, '../../vendor-src/foliate-js');
const NAMES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', shy: '' };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, d, x, n) => {
  const c = d ? +d : x ? parseInt(x, 16) : 0;
  return c ? (c <= 0x10ffff ? String.fromCodePoint(c) : '') : NAMES[n] ?? all;
});
const attr = (tag, name) => { const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag); return m ? decode(m[2] ?? m[3]) : null; };
const plain = (html) => cleanText(decode(html.replace(/<!--[\s\S]*?-->|<(script|style|head|svg|math)\b[\s\S]*?<\/\1\s*>/gi, ' ')
  .replace(/<\/?(p|div|br|h[1-6]|li|tr|td|th|blockquote|section|article|hr|dt|dd|figcaption)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ''))
  .split('\n').map((s) => s.trim()).filter(Boolean).map((str) => ({ str, eol: true }))).text;

async function openEpub(data) {
  const zip = await JSZip.loadAsync(data);
  const read = (name) => { const f = zip.file(name) || zip.file(new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'))[0]; return f ? f.async('string') : ''; };
  const opfPath = attr((/<rootfile\b[^>]*>/i.exec(await read('META-INF/container.xml')) || [''])[0], 'full-path');
  const opf = opfPath ? await read(opfPath) : '';
  if (!opf) throw new Error('not an EPUB');
  const at = (href) => { try { return decodeURIComponent(new URL(href, 'http://x/' + opfPath.split('/').map(encodeURIComponent).join('/')).pathname.slice(1)); } catch { return ''; } };
  const files = new Map((opf.match(/<(?:\w+:)?item\b[^>]*>/gi) || []).map((t) => [attr(t, 'id'), at(attr(t, 'href') || '')]));
  const spine = (opf.match(/<(?:\w+:)?itemref\b[^>]*>/gi) || []).map((t) => files.get(attr(t, 'idref')) || null);
  return { read, spine };
}

/** Pieces of about PIECE characters that end with a sentence or a word. */
function cut(text) {
  const out = [];
  for (let from = 0; from < text.length;) {
    let to = Math.min(text.length, from + PIECE);
    if (to < text.length) { const part = text.slice(from, to), end = Math.max(part.lastIndexOf('. '), part.lastIndexOf('\n')); to = from + (end > PIECE / 2 ? end + 1 : Math.max(part.lastIndexOf(' '), PIECE / 2)); }
    out.push({ o: from, len: to - from, text: text.slice(from, to).trim() });
    from = to;
  }
  return out;
}

// pdf.js is made for a browser; reading only the text needs none of its drawing
// (and Node 22 lacks a few newer words of the language it uses)
Uint8Array.prototype.toHex ||= function () { return Buffer.from(this).toString('hex'); };
Uint8Array.prototype.toBase64 ||= function () { return Buffer.from(this).toString('base64'); };
Math.sumPrecise ||= (list) => { let sum = 0; for (const n of list) sum += n; return sum; };
for (const M of [Map, WeakMap]) M.prototype.getOrInsertComputed ||= function (k, make) { if (!this.has(k)) this.set(k, make(k)); return this.get(k); };
Promise.try ||= function (fn, ...a) { return new this((ok) => ok(fn(...a))); };
for (const k of ['DOMMatrix', 'Path2D', 'ImageData']) globalThis[k] ||= class {};
let pdfjs = null;
async function* pieces(kind, data) {
  let u = 0;
  if (kind === 'pdf') {
    pdfjs ||= await import(pathToFileURL(path.join(VENDOR, 'vendor/pdfjs/pdf.mjs')).href);
    pdfjs.GlobalWorkerOptions.workerSrc ||= pathToFileURL(path.join(VENDOR, 'vendor/pdfjs/pdf.worker.mjs')).href;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(data), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0 }).promise;
    try {
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n), tc = await page.getTextContent();
        const { text } = cleanText(tc.items.map((it) => ({ str: it.str || '', eol: !!it.hasEOL })));
        page.cleanup();
        yield { u: u++, text: letterCount(text) ? text : '', terms: indexTerms(text) };
      }
    } finally { await doc.destroy(); }
    return;
  }
  const book = await openEpub(data);
  for (const [s, name] of book.spine.entries()) {
    if (!name) continue;
    const html = await book.read(name), text = html.length < 8e6 ? plain(html) : '';
    const chapter = plain((/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(html) || [])[1] || '').slice(0, 80) || null;
    for (const p of cut(text)) if (letterCount(p.text)) yield { u: u++, ...p, terms: indexTerms(p.text), s, chapter };
  }
}

/** The CFI (EPUB's way to name a place) where the words stand in spine item s, near offset o. */
async function cfiOf(data, { s, o = 0 }, words) {
  const book = await openEpub(data), start = `epubcfi(/6/${(s + 1) * 2}!/4)`;
  try {
    const { JSDOM } = require('jsdom');
    const { window } = new JSDOM(await book.read(book.spine[s]), { contentType: 'application/xhtml+xml' });
    globalThis.NodeFilter ||= window.NodeFilter;
    const { fromRange, joinIndir } = await import(pathToFileURL(path.join(VENDOR, 'epubcfi.js')).href);
    const walk = window.document.createTreeWalker(window.document.body, 4), want = words.map((w) => w.toLowerCase()).filter(Boolean);
    let seen = 0, best = null;
    for (let n; (n = walk.nextNode());) {
      const t = n.data.toLowerCase();
      for (const w of want) for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) {
        const off = Math.abs(seen + i - o) + (seen + i < o - 200 ? 1e6 : 0);
        if (!best || off < best.off) best = { off, n, i };
      }
      seen += n.data.replace(/\s+/g, ' ').length;
    }
    if (!best) return start;
    const range = window.document.createRange();
    range.setStart(best.n, best.i); range.collapse(true);
    return joinIndir(`epubcfi(/6/${(s + 1) * 2})`, fromRange(range));
  } catch (e) { console.warn('[search] no exact place:', e.message); return start; }
}
module.exports = { pieces, cfiOf };
