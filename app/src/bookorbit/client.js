// BookOrbit's API as the signed-in person. The session is BookOrbit's own (two cookies the page can't read); the
// short-lived one is renewed here when it runs out.
export class SignedOut extends Error {}

const post = (path, body) => fetch('/api/v1/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export class Orbit {
  constructor() { this.onSignedOut = null; this.renewing = null; this.renewed = 0; }

  async call(path, { method = 'GET', body, keepalive, signal } = {}) {
    const go = () => fetch('/api/' + path, { method, keepalive, signal, cache: 'no-store',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    let r = await go();
    if (r.status === 401) {
      if (!(await this.renew())) { this.onSignedOut?.(); throw new SignedOut('signed out'); }
      r = await go();
    }
    if (!r.ok) throw Object.assign(new Error('BookOrbit: HTTP ' + r.status), { status: r.status });
    return r;
  }
  async json(path, opts) { const t = await (await this.call(path, opts)).text(); return t ? JSON.parse(t) : null; }

  /** true when there is a session again, false when a new sign-in is needed. Throws without a connection. */
  renew() {
    const once = async () => {
      const r = await post('auth/refresh', {});
      if (r.ok) { this.renewed = Date.now(); return true; }
      if (r.status === 401 || r.status === 403) return false;
      throw new Error('BookOrbit: HTTP ' + r.status);
    };
    // two open tabs take turns, so that they don't use up each other's session
    this.renewing ||= (navigator.locks ? navigator.locks.request('cozy-orbit-session', once) : once()).finally(() => { this.renewing = null; });
    return this.renewing;
  }
  me() { return this.json('v1/auth/me'); }
  /** null, or what went wrong: 'wrong', 'wait' or 'failed'. */
  async signIn(username, password) {
    const r = await post('auth/login', { username, password, deviceLabel: 'Cozy Orbit' });
    if (r.ok) { this.renewed = Date.now(); return null; }
    return r.status === 401 ? 'wrong' : r.status === 429 ? 'wait' : 'failed';
  }
  signOut() { return post('auth/logout', {}); }

  /** All pages of a list of books. */
  async all(path, sort) {
    const out = [];
    for (let page = 0; ; page++) {
      const r = await this.json(path, { method: 'POST', body: { sort, pagination: { page, size: 200 } } });
      out.push(...r.items);
      if (!r.items.length || out.length >= r.total) return out;
    }
  }
  /** { id: name } */
  async libraries() { return Object.fromEntries(((await this.json('v1/libraries')) || []).map((l) => [l.id, l.name])); }
  books() { return this.all('v1/books/query', [{ field: 'title', dir: 'asc' }]); }
  /** { book id: collection name }: a book in several stands in the first one. */
  async collections() {
    const out = {};
    for (const c of (await this.json('v1/collections')) || []) for (const b of await this.all(`v1/collections/${c.id}/books/query`, [])) out[b.id] ??= c.name;
    return out;
  }
}
