// The desk of the server (orbit/desk): newspapers, podcasts, the online library, films and the search inside the books,
// asked for by the same names as on the desktop. An answer comes as lines of JSON: what happens meanwhile, then the result.
import { pickFiles } from './own.js';

const HERE = /^(feeds|podcasts|catalog|mediathek|fulltext):/;
export const MEDIA = 'api/orbit/media/';

export class Desk {
  constructor(lib) { Object.assign(this, { lib, orbit: lib.orbit, emit: lib.emit }); }
  handles(ch) { return HERE.test(ch); }

  async invoke(ch, ...args) {
    if (ch === 'fulltext:search') args = [this.narrowed(args[0] || {})];
    const r = await this.orbit.call('orbit/desk/' + ch, { method: 'POST', body: args });
    const reader = r.body.getReader(), dec = new TextDecoder();
    let text = '', out;
    for (;;) {
      const { value, done } = await reader.read();
      text += done ? dec.decode() : dec.decode(value, { stream: true });
      const lines = text.split('\n');
      text = lines.pop();
      for (const l of lines) {
        const m = l && JSON.parse(l);
        if (m.event) this.event(m.event, m.payload);
        else if (m && ('result' in m || m.error)) out = m;
      }
      if (done) break;
    }
    if (!out) throw new Error('The server stopped answering.');
    if (out.error) throw new Error(out.error);
    if (ch === 'catalog:download' || ch === 'catalog:toEpub') { await this.lib.refreshing; await this.lib.refresh(); }
    return out.result;
  }
  event(ch, p) { this.emit(ch, p); }

  /** The sections are this page's own, not BookOrbit's: the search gets the books that stand in one. */
  narrowed({ department, language, ...o }) {
    if (department || language) o.only = this.lib.live().filter((b) => (!department || b.department === department) && (!language || b.language === language)).map((b) => b.id);
    return o;
  }
  /** Lets the server read what the index lacks, as long as this page is open. */
  readOn() {
    const go = () => { if (!document.hidden) this.invoke('fulltext:start').then((st) => this.emit('fulltext:status', st)).catch(() => {}); };
    setTimeout(go, 15000);
    setInterval(go, 6 * 60000);
  }

  async importOpml() {
    const [file] = await pickFiles('.opml,.xml,text/xml,application/xml', false);
    return file ? this.invoke('podcasts:import', await file.text()) : null;
  }
  async exportOpml() {
    const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>Podcasts</title></head><body>\n${(await this.invoke('podcasts:subscriptions'))
      .map((s) => `<outline type="rss" text="${esc(s.title)}" xmlUrl="${esc(s.feedUrl)}" htmlUrl="${esc(s.homepage)}"/>`).join('\n')}\n</body></opml>\n`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xml], { type: 'text/x-opml' })); a.download = 'podcasts.opml';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return a.download;
  }
}

/** Films come straight from the broadcaster where its server lets a page do that, else through ours. */
const through = new Set();
export const direct = {
  async ok(url) {
    const host = new URL(url).host;
    if (!url.startsWith('https:') || through.has(host)) return false;
    try {
      const r = await fetch(url, { headers: /\.m3u8?(\?|$)/i.test(url) ? {} : { Range: 'bytes=0-1' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4000) });
      const ok = r.ok;
      r.body?.cancel();
      if (ok) return true;
    } catch { /* not for pages */ }
    through.add(host);
    return false;
  },
  /** It wouldn't play after all: from now on through our server. true when that is worth another try. */
  failed(url) { const host = new URL(url).host; if (through.has(host)) return false; through.add(host); return true; },
};
