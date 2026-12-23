// A long run in WebKit (Safari's engine) as an iPhone 15 on the throwaway BookOrbit (orbit/dev): every place, every
// seat, the walk over all three floors, light and weather, the connection lost and back, the phone turned; watching for
// crashes, reloads and errors. Needs Playwright's WebKit (npx playwright install webkit).
//   node orbit/test/safari.mjs [minutes] [folder for pictures]
import fs from 'node:fs';
import { webkit, devices } from 'playwright';

const MIN = +(process.argv[2] || 11), PICS = process.argv[3];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now(), log = (...a) => console.log(`${((Date.now() - t0) / 60000).toFixed(1).padStart(5)} min`, ...a);
const browser = await webkit.launch();
const context = await browser.newContext({ ...devices['iPhone 15 landscape'], locale: 'en-US' });
const page = await context.newPage();
const errors = [], navs = [], crashes = [], popups = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e).slice(0, 400)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|socket\.io|WebSocket|Viewport argument key "interactive-widget"/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
page.on('crash', () => { crashes.push(Date.now()); log('CRASH'); });
page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs.push([((Date.now() - t0) / 1000).toFixed(0) + ' s', f.url()]); });
page.on('popup', (p) => { popups.push(p.url()); p.close().catch(() => {}); });

await page.goto('http://127.0.0.1:3998/?building=carnegie');
await page.waitForSelector('.bo-in form', { timeout: 90000 });
await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
await page.waitForFunction(() => window.__app?.world?.layout?.departmentRuns?.length && window.__app.world.seats?.size > 10, null, { timeout: 120000 });
const gl = await page.evaluate(() => { const r = window.__app.world.renderer, g = r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return { webgl2: r.capabilities.isWebGL2, gpu: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER), ua: navigator.userAgent.slice(0, 120) }; });
log('loaded', JSON.stringify(gl));
const settle = navs.length;
await page.evaluate(() => window.api.settings.set({ timeMode: 'fixed', fixedHour: 14, season: 'summer', weather: 'clear', floor: 'library' }));
await page.getByText('Enter the library').click();
await wait(2500);

const src = fs.readFileSync(new URL('./storeys.mjs', import.meta.url), 'utf8'), F = -3.4, U = 5.55;
const way = eval(src.match(/const way = flip\.all\((\[[\s\S]*?\]\])\);/)[1]).map(([x, ...rest]) => [-x, ...rest]);   // (as there: the stairs on -x)
const places = await page.evaluate(() => window.__app.world.places.map((p) => p.id));
const seats = await page.evaluate(() => [...window.__app.world.seats.keys()]);
log(`${places.length} places, ${seats.length} seats, a walk of ${way.length} points`);
const S = { rounds: 0, teleports: 0, placeBad: new Set(), sits: 0, sitBad: new Set(), walks: 0, walkBad: [], skies: 0, offline: 0, turns: 0, mem: [] };
const until = t0 + MIN * 60000, live = () => Date.now() < until && !crashes.length;
const skies = [[14, 'summer', 'clear'], [21.5, 'winter', 'snow'], [7, 'autumn', 'rain'], [18.5, 'spring', 'clear'], [12, 'summer', 'storm']];

const walk = async () => {
  await page.keyboard.down('KeyW');
  const r = await page.evaluate(async (pts) => {
    const w = window.__app.world, p = w.player; p.setPose(0.3, -5.0, 0, 0, 0); const stuck = [], on = new Set();
    for (const [x, z, y] of pts) {
      const t = performance.now();
      while (Math.hypot(p.position.x - x, p.position.z - z) > 0.22) { if (performance.now() - t > 12000) { stuck.push([x, z, +p.position.x.toFixed(2), +p.position.z.toFixed(2), +p.ground.toFixed(2)]); break; } p.yaw = Math.atan2(-(x - p.position.x), -(z - p.position.z)); await new Promise((q) => setTimeout(q, 16)); on.add(w.storeys.at); }
      if (!stuck.length && y != null && Math.abs(p.ground - y) > 0.02) stuck.push(['height', x, z, y, +p.ground.toFixed(2)]);
      if (stuck.length) break;
    }
    return { stuck, on: [...on].sort().join() };
  }, way).catch((e) => ({ stuck: [String(e).slice(0, 200)] }));
  await page.keyboard.up('KeyW');
  S.walks++; if (r.stuck.length || r.on !== 'lower,main,upper') S.walkBad.push(r);
};

while (live()) {
  S.rounds++;
  for (const id of places) {
    if (!live()) break;
    const r = await page.evaluate(async (i) => { const w = window.__app.world; w.actions.teleport(i); await new Promise((q) => setTimeout(q, 300)); const p = w.player; return p.isFree(p.position.x, p.position.z, -0.03); }, id).catch(() => null);
    S.teleports++; if (!r) S.placeBad.add(id);
  }
  for (const id of seats.filter((_, i) => i % 3 === S.rounds % 3)) {
    if (!live()) break;
    const s = await page.evaluate(async (i) => { const w = window.__app.world, seat = w.seats.get(i); w.actions.standBy(i); w.actions.sit(i); for (let t = 0; t < 30 && (t < 11 || Math.abs(w.player.position.y - seat.eye.y) >= 0.03); t++) await new Promise((q) => setTimeout(q, 100)); const y = w.player.position.y, sits = !!w.player.seated; w.actions.stand(); await new Promise((q) => setTimeout(q, 900)); return sits && Math.abs(y - seat.eye.y) < 0.03 && w.player.isFree(w.player.position.x, w.player.position.z, -0.03); }, id).catch(() => null);
    S.sits++; if (!s) S.sitBad.add(id);
  }
  if (live()) await walk();
  if (live()) { const [h, season, weather] = skies[S.rounds % skies.length]; await page.evaluate((o) => window.api.settings.set(o), { timeMode: 'fixed', fixedHour: h, season, weather }); S.skies++; await page.evaluate(() => window.__app.world.actions.teleport('frontdoor')); await wait(1500); await page.evaluate(() => window.__app.world.player.setPose(15.5, -7.35, 1.5708, 0.1, -1.05)); await wait(2500); }
  if (live()) { await context.setOffline(true); await wait(20000); await context.setOffline(false); await wait(6000); S.offline++; }
  if (live()) { const portrait = S.turns % 2 === 0; await page.setViewportSize(portrait ? { width: 393, height: 659 } : { width: 659, height: 393 }); S.turns++; await wait(1500); }
  const m = await page.evaluate(() => { const w = window.__app.world, i = w.renderer.info; return { geo: i.memory.geometries, tex: i.memory.textures, programs: i.programs.length, at: w.storeys.at, entered: !!window.__app.state.entered }; }).catch((e) => ({ dead: String(e).slice(0, 120) }));
  S.mem.push(m);
  log(`round ${S.rounds}: ${S.teleports} teleports, ${S.sits} sits, ${S.walks} walks, ${S.offline} times offline; ${JSON.stringify(m)}; navigations ${navs.length - settle}, errors ${errors.length}`);
}
if (PICS) { fs.mkdirSync(PICS, { recursive: true }); await page.setViewportSize({ width: 659, height: 393 }); await page.evaluate(() => window.__app.world.actions.teleport('stairs')); await wait(1500); await page.screenshot({ path: `${PICS}/wk-stairs.png` }).catch(() => {}); }
const res = { minutes: +((Date.now() - t0) / 60000).toFixed(1), crashes: crashes.length, reloads: navs.slice(settle), popups, errors: [...new Set(errors)].slice(0, 12), errorCount: errors.length, placeBad: [...S.placeBad], sitBad: [...S.sitBad], walkBad: S.walkBad.slice(0, 3), counts: { rounds: S.rounds, teleports: S.teleports, sits: S.sits, walks: S.walks, skies: S.skies, offline: S.offline, turns: S.turns }, memFirst: S.mem[0], memLast: S.mem.at(-1) };
console.log('RESULT', JSON.stringify(res, null, 1));
await browser.close();
process.exit(res.crashes || res.reloads.length || res.errorCount || res.placeBad.length || res.sitBad.length || res.walkBad.length ? 1 : 0);
