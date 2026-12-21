// Your own music for the record player and your own pictures for the frames: chosen on this device, kept in this browser.
import { idb } from '../web/idb.js';

const KINDS = { music: { name: 'Own music', accept: 'audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav' }, pictures: { name: 'Own pictures', accept: 'image/*' } };
const kindOf = (folder) => Object.keys(KINDS).find((k) => KINDS[k].name === folder);
const urls = new Map();

/** The files somebody picks; none when the choice is cancelled. */
export function pickFiles(accept, multiple = true) {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, multiple });
    input.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    input.onchange = () => { resolve([...input.files]); input.remove(); };
    input.oncancel = () => { resolve([]); input.remove(); };
    document.body.appendChild(input);
    input.click();
  });
}

/** Asked by the settings for a folder: picked files take its place. → its name, or null */
export async function pick(title) {
  const kind = /mus/i.test(title || '') ? 'music' : 'pictures', files = await pickFiles(KINDS[kind].accept);
  if (!files.length) return null;
  for (const [i, f] of files.entries()) if (!(await idb.put('kv', `own.${kind}.new.${i}`, f))) throw new Error('There is not enough room for these files in this browser.');
  const old = (await idb.get('kv', 'own.' + kind)) || [];
  const names = files.map((f, i) => ({ key: `own.${kind}.${Date.now()}.${i}`, name: f.name }));
  await idb.putMany('kv', [...files.flatMap((f, i) => [[names[i].key, f], [`own.${kind}.new.${i}`, undefined]]), ...old.map((o) => [o.key, undefined]), ['own.' + kind, names]]);
  navigator.storage?.persist?.().catch(() => {});
  return KINDS[kind].name;
}
export async function list(folder) {
  const kind = kindOf(folder), out = [];
  for (const { key, name } of (kind && (await idb.get('kv', 'own.' + kind))) || []) {
    if (!urls.has(key)) { const f = await idb.get('kv', key); if (f) urls.set(key, URL.createObjectURL(f)); }
    if (urls.has(key)) out.push({ path: key, name, url: urls.get(key) });
  }
  return out;
}
