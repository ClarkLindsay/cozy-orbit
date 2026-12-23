// A page kept open across a new version of the site (app/src/web/update.js, build/web.js): a panel of the old version
// that is gone from the server takes the page over to the new version, back where the reader was; so does coming back
// to the page after a while away. The same version, or a short time away, leaves the page as it is. On the throwaway
// BookOrbit (orbit/dev):   node orbit/test/update.mjs [chromium | webkit]
import { chromium, webkit, devices } from 'playwright';

const ENGINE = process.argv[2] || 'chromium';
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? (ok++, console.log('  ok', what)) : (bad++, console.log('FAILED:', what, JSON.stringify(saw)?.slice(0, 400))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = ENGINE === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const device = ENGINE === 'webkit' ? { ...devices['iPhone 15 landscape'], locale: 'en-US' } : { locale: 'en-US', viewport: { width: 1280, height: 720 } };
const NEWER = '2099-01-01T00:00:00.000Z', SPOT = [0.6, 1.2, 0.4];

/** A page in the library at SPOT; `newer`: the server says there is a newer version; `gone`: the settings panel's file
 *  is no longer there. */
async function open({ newer, gone }) {
  const context = await browser.newContext({ ...device, serviceWorkers: 'block' }), page = await context.newPage(), starts = [];
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) starts.push(Date.now()); });
  if (newer) await page.route('**/build-info.json', (r) => r.fulfill({ json: { version: 'next', builtAt: NEWER } }));
  if (gone) await page.route(/\/dist\/settings-[A-Z0-9]+\.js/, (r) => r.fulfill({ status: 404, body: 'gone' }));
  await page.goto('http://127.0.0.1:3998/?quality=low&building=carnegie');
  await page.waitForSelector('.bo-in form', { timeout: 90000 });
  await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
  await ready(page);
  await page.getByText('Enter the library').click(); await wait(1500);
  await page.evaluate(([x, z, yaw]) => window.__app.world.player.setPose(x, z, yaw, 0, 0), SPOT); await wait(5000);   // (kept every 4 s)
  return { context, page, starts, n: starts.length };
}
const ready = (page) => page.waitForFunction(() => window.__app?.world?.books && window.__app.pad && window.__app.world.seats?.size > 10, null, { timeout: 90000 }).then(() => wait(2500));
const where = (page) => page.evaluate(() => { const a = window.__app, p = a.world.player; return { entered: !!a.state.entered, x: +p.position.x.toFixed(2), z: +p.position.z.toFixed(2) }; });
const near = (w) => w.entered && Math.hypot(w.x - SPOT[0], w.z - SPOT[1]) < 0.3;
const hide = (page, hidden) => page.evaluate((h) => {
  for (const [k, v] of [['hidden', h], ['visibilityState', h ? 'hidden' : 'visible']]) Object.defineProperty(document, k, { configurable: true, get: () => v });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
const errorShown = (page) => page.evaluate(() => !!document.querySelector('.panel-error'));

{ // the settings of an old version that are gone: the new version, back in the library where the reader was
  const s = await open({ newer: true, gone: true });
  await s.page.evaluate(() => window.__app.openPanel('settings', {})).catch(() => {});
  await wait(4000);
  check(`${ENGINE}: an old panel that is gone starts the new version`, s.starts.length > s.n, s.starts.length - s.n);
  await ready(s.page); const w = await where(s.page);
  check(`${ENGINE}: and it is back where the reader was`, near(w), w);
  await s.context.close();
}
{ // gone, but the server has no newer version (a bad connection): the error, no new start
  const s = await open({ newer: false, gone: true });
  await s.page.evaluate(() => window.__app.openPanel('settings', {})).catch(() => {});
  await wait(3000);
  check(`${ENGINE}: the same version: the error is shown and the page stays`, s.starts.length === s.n && (await errorShown(s.page)), { starts: s.starts.length - s.n });
  await s.context.close();
}
{ // away a while, then back, with a newer version: the new version where the reader was; a second short time away: nothing
  const s = await open({ newer: true, gone: false });
  await hide(s.page, true); await wait(31000); await hide(s.page, false); await wait(4000);
  check(`${ENGINE}: back after a while with a newer version: it starts again`, s.starts.length > s.n, s.starts.length - s.n);
  await ready(s.page); const w = await where(s.page);
  check(`${ENGINE}: and it is back where the reader was`, near(w), w);
  await s.context.close();
}
{ // a newer version, but away only briefly: the page stays
  const s = await open({ newer: true, gone: false });
  await hide(s.page, true); await wait(5000); await hide(s.page, false); await wait(4000);
  check(`${ENGINE}: back after a few seconds: the page stays`, s.starts.length === s.n, s.starts.length - s.n);
  await s.context.close();
}
{ // the same version after a while away: the page stays, and the settings open
  const s = await open({ newer: false, gone: false });
  await hide(s.page, true); await wait(31000); await hide(s.page, false); await wait(4000);
  check(`${ENGINE}: the same version after a while away: the page stays`, s.starts.length === s.n, s.starts.length - s.n);
  await s.page.evaluate(() => window.__app.openPanel('settings', {})); await wait(2500);
  check(`${ENGINE}: and the settings open`, !(await errorShown(s.page)) && (await s.page.evaluate(() => !!document.querySelector('.panel-layer[data-panel=settings] .panel'))));
  await s.context.close();
}
console.log(`${ok} ok, ${bad} failed`);
await browser.close();
process.exit(bad ? 1 : 0);
