// A page that starts again goes back to where the reader was (app/src/bookorbit/where.js, main.js resumeWhere), on a
// phone and on the desktop; an old place or another building starts at the menu. On the throwaway BookOrbit (orbit/dev):
// node orbit/test/resume.mjs [phone|desktop]
import { chromium } from 'playwright';

const ONLY = process.argv[2];
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? (ok++, console.log('  ok', what)) : (bad++, console.log('FAILED:', what, JSON.stringify(saw)?.slice(0, 400))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const DEVICES = {
  phone: { locale: 'en-US', viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  desktop: { locale: 'en-US', viewport: { width: 1280, height: 760 } },
};

for (const [name, device] of Object.entries(DEVICES)) {
  if (ONLY && ONLY !== name) continue;
  const context = await browser.newContext(device), page = await context.newPage(), problems = [];
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)));
  const started = () => window.__app?.world?.books && window.__app.pad;                    // (set just before the start goes back)
  const ready = () => page.waitForFunction(started, null, { timeout: 60000 }).then(() => wait(1500));
  const now = () => page.evaluate(() => { const a = window.__app, p = a.world.player; return { entered: !!a.state.entered, x: p.position.x, z: p.position.z, yaw: p.yaw, ground: p.ground, seat: p.seated ? a.world.actions.seatedId : null }; });
  const shown = () => { const b = document.querySelector('.menu-btn.primary'); return !!b && b.getBoundingClientRect().width > 0; };
  const menuOpen = () => page.evaluate(shown);

  await page.goto('http://127.0.0.1:3998/?quality=low&building=carnegie');
  await page.waitForSelector('.bo-in form');
  await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
  await ready();
  check(`${name}: the first start is at the menu`, await menuOpen());
  await page.getByText('Enter the library').click();
  await wait(800);
  // upstairs at the young adult room, standing
  await page.evaluate(() => { const p = window.__app.world.player; p.setPose(-3.2, -1.4, 1.1, -0.05, 5.55); });
  await wait(4600);
  const before = await now();
  await page.reload(); await ready();
  const back = await now();
  check(`${name}: back where they stood, without the menu`, !(await menuOpen()) && back.entered && Math.hypot(back.x - before.x, back.z - before.z) < 0.05 && Math.abs(back.yaw - before.yaw) < 0.01 && Math.abs(back.ground - 5.55) < 0.05, { before, back });

  // seated in the reading room
  await page.evaluate(() => { const w = window.__app.world; w.player.setPose(0, 0.5, 0, 0, 0); w.actions.standBy?.('fireplace'); w.actions.sit('fireplace'); });
  await wait(4600);
  await page.reload(); await ready(); await wait(1300);
  const seated = await now();
  check(`${name}: seated where they sat`, seated.seat === 'fireplace' && !(await menuOpen()), seated);

  // a place from yesterday, or from the lake house: the menu
  await page.evaluate(() => { window.__app.state.entered = false; const s = JSON.parse(localStorage.getItem('cozy-orbit.where'));   // (else the page keeps its place as it closes)
    s.at -= 13 * 3600e3; localStorage.setItem('cozy-orbit.where', JSON.stringify(s)); });
  await page.close();
  const fresh = await context.newPage(); fresh.on('pageerror', (e) => problems.push(String(e).slice(0, 300)));
  await fresh.goto('http://127.0.0.1:3998/?quality=low&building=carnegie');
  await fresh.waitForFunction(started, null, { timeout: 60000 }); await wait(1500);
  check(`${name}: an old place starts at the menu`, await fresh.evaluate(`(${shown})() && !window.__app.state.entered`));
  await fresh.evaluate(() => { const s = JSON.parse(localStorage.getItem('cozy-orbit.where') || '{}'); s.at = Date.now(); s.building = 'house'; localStorage.setItem('cozy-orbit.where', JSON.stringify(s)); });
  await fresh.reload(); await fresh.waitForFunction(started, null, { timeout: 60000 }); await wait(1500);
  check(`${name}: a place in the other building starts at the menu`, await fresh.evaluate(`(${shown})() && !window.__app.state.entered`));
  check(`${name}: no errors`, !problems.length, problems);
  await context.close();
}
await browser.close();
console.log(`${ok} ok, ${bad} failed`);
process.exit(bad ? 1 : 0);
