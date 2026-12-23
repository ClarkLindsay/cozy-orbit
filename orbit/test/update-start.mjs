// Opened while a newer version is out (app/src/web/update.js updateOnStart): the service worker first shows the
// version it has cached and fetches the new one meanwhile; once the new files are there, the start screen starts
// again with them, once. A library already entered is left alone. With the service worker on, on the throwaway
// BookOrbit (orbit/dev); a newer version is made by changing dist/orbit/sw.js and build-info.json for a while and
// starting the server again, which holds the site in memory (they are put back at the end):   node orbit/test/update-start.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? (ok++, console.log('  ok', what)) : (bad++, console.log('FAILED:', what, JSON.stringify(saw)?.slice(0, 400))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DIST = new URL('../../dist/orbit/', import.meta.url), SW = new URL('sw.js', DIST), INFO = new URL('build-info.json', DIST);
const kept = { sw: fs.readFileSync(SW, 'utf8'), info: fs.readFileSync(INFO, 'utf8') };
/** The server has a newer version: another cache name in sw.js (the worker installs again) and another build stamp. */
const newer = async (n) => {
  fs.writeFileSync(SW, kept.sw.replace(/const CACHE = "([^"]+)"/, `const CACHE = "$1-next${n}"`));
  fs.writeFileSync(INFO, JSON.stringify({ ...JSON.parse(kept.info), builtAt: `2099-01-0${n}T00:00:00.000Z` }));
  await serve();
};
const putBack = async () => { fs.writeFileSync(SW, kept.sw); fs.writeFileSync(INFO, kept.info); await serve(); };
async function serve() {
  execSync('docker compose -f orbit/dev/docker-compose.yml restart -t 1 orbit', { cwd: new URL('../..', import.meta.url), stdio: 'ignore' });
  for (let t = 0; t < 120; t++) { if (await fetch('http://127.0.0.1:3998/build-info.json').then((r) => r.ok, () => false)) return; await wait(500); }
}
const URL0 = 'http://127.0.0.1:3998/?quality=low&building=carnegie';

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1280, height: 720 } });
  let late = 0;   // milliseconds the answer about the server's version is held back
  await context.route('**/build-info.json', async (r) => { if (late) await wait(late); r.continue().catch(() => {}); });
  const page = await context.newPage(), starts = [];
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) starts.push(Date.now()); });
  const ready = () => page.waitForFunction(() => window.__app?.world?.seats?.size > 10 && document.querySelector('.menu-btn.primary'), null, { timeout: 120000 });
  const worker = () => page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated' && !!navigator.serviceWorker.controller, null, { timeout: 180000, polling: 500 });

  await page.goto(URL0);
  await page.waitForSelector('.bo-in form', { timeout: 90000 });
  await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
  await ready(); await worker();
  await page.goto(URL0); await ready();   // now from the worker's cache, like a start from the home screen

  { // a newer version: the start screen goes over to it, once
    await newer(1);
    await page.goto(URL0); const n = starts.length;
    const told = await page.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => /new version/i.test(t.textContent)), null, { timeout: 30000 }).then(() => true, () => false);
    for (let t = 0; t < 120 && starts.length === n; t++) await wait(1000);
    check('a newer version on the server: the start screen starts again', starts.length === n + 1, starts.length - n);
    check('and says that the new version is on its way', told);
    await ready(); await wait(12000);
    check('and only once', starts.length === n + 1, starts.length - n);
    const cache = await page.evaluate(async () => { const r = await fetch('./sw.js', { cache: 'no-store' }); const name = /const CACHE = "([^"]+)"/.exec(await r.text())[1]; return { name, here: await caches.has(name) }; });
    check('with the new files in place', cache.here && /-next1$/.test(cache.name), cache);
  }
  { // a newer version that arrives while the library is open: the page stays
    await newer(2); late = 20000;
    await page.evaluate(() => sessionStorage.removeItem('cozy-orbit.updated'));
    await page.goto(URL0); const n = starts.length;
    await ready(); await page.click('.menu-btn.primary');
    await page.waitForFunction(() => window.__app.state.entered, null, { timeout: 20000 });
    const inside = Date.now();
    await wait(late + 15000);
    check('a newer version while in the library: the page stays', !starts.some((t) => t > inside), starts.length - n);
    check('and is still in the library', await page.evaluate(() => !!window.__app.state.entered));
    late = 0;
  }
  { // the same version: nothing happens
    await putBack(); await page.evaluate(() => sessionStorage.removeItem('cozy-orbit.updated'));
    await page.goto(URL0); const n = starts.length;
    await ready(); await wait(15000);
    check('the version on the phone is the newest: no new start', starts.length === n, starts.length - n);
  }
  await context.close();
} finally {
  await putBack();
  await browser.close();
}
console.log(`${ok} ok, ${bad} failed`);
process.exit(bad ? 1 : 0);
