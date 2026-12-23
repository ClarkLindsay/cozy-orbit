// The grounds round the Carnegie library (app/src/world/carnegie-lot.js, carnegie-grounds.js): pictures from fixed
// places in a weather, a walk all the way round the house, and the weather, sounds and snow prints out there.
//   node orbit/test/grounds.mjs <folder for pictures> looks [weather] [season] [hour] [quality] [views,comma]
//   node orbit/test/grounds.mjs <folder for pictures> walk [quality]
import fs from 'node:fs';
import { chromium } from 'playwright';

const [, , PICTURES, PART = 'looks', ...REST] = process.argv;
const [WEATHER, SEASON, HOUR, QUALITY, VIEWS] = PART === 'walk' ? ['clear', 'summer', '14', REST[0] || 'high'] : [REST[0] || 'clear', REST[1] || 'summer', REST[2] || '14', REST[3] || 'high', REST[4]];
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? ok++ : (bad++, console.log('FAILED:', what, JSON.stringify(saw))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ locale: 'en-US', viewport: QUALITY === 'mobile' ? { width: 800, height: 370 } : { width: 1280, height: 720 } });
const page = await context.newPage(), problems = [];
page.on('pageerror', (e) => problems.push(String(e.stack || e).slice(0, 500)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|socket\.io/.test(m.text())) problems.push(m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:3998/?quality=${QUALITY}&building=carnegie`);
await page.waitForSelector('.bo-in form');
await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
await page.waitForFunction(() => window.__app?.world?.layout?.departmentRuns?.length && window.__app.world.seats?.size > 10, null, { timeout: 45000 });
const sky = (weather, season, hour) => page.evaluate((s) => window.api.settings.set({ timeMode: 'fixed', floor: 'library', ...s }), { weather, season, fixedHour: +hour });
await sky(WEATHER, SEASON, HOUR);
await wait(1200);
await page.getByText('Enter the library').click();
await wait(1500);

if (PART === 'looks') {
  await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas#world { visibility: visible !important }' });
  await wait(5000);
  // name: [x, z, yaw, pitch, y]
  const views = {
    street: [-3.5, 22.8, -0.12, 0.1], walk: [0.6, 14.6, 0, 0.12], steps: [3.6, 11.2, 0.62, -0.04], landing: [1.1, 7, 3.0, -0.1], eastfront: [15.5, 13.5, 0.75, 0.1],
    east: [18.5, -1, 1.45, 0.08], eastwing: [18.8, -24, 1.4, 0.08], back: [12, -38, 3.55, 0.08], west: [-18.5, -9, -1.75, 0.08], westfront: [-15.5, 11, -0.75, 0.1],
    down: [12, 16, 1.6, 0.02], park: [0, 25, 3.3, 0.02], above: [26, 30, 0.72, -0.42, 20], behind: [-22, -36, -2.55, -0.4, 17],
  };
  fs.mkdirSync(PICTURES, { recursive: true });
  for (const name of VIEWS?.split(',') || Object.keys(views)) {
    const [x, z, yaw, pitch, y] = views[name];
    await page.evaluate(([px, pz, yw, pt, py]) => {
      const p = window.__app.world.player; clearInterval(window.__lift);
      p.setPose(px, pz, yw, pt); if (py) window.__lift = setInterval(() => { p.position.y = py; }, 1);
    }, [x, z, yaw, pitch, y]);
    await wait(1300);
    await page.screenshot({ path: `${PICTURES}/${name}.png` });
  }
  console.log(WEATHER, SEASON, HOUR, QUALITY, await page.evaluate(() => new Promise((done) => { const t = []; const f = (n) => { t.push(n); if (t.length > 101) done(`${t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b)[50].toFixed(1)} ms a frame`); else requestAnimationFrame(f); }; requestAnimationFrame(f); })));
}
if (PART === 'walk') {
  // where one can get from the walk, step by step, the doors shut: all round the house and never into it
  const flood = await page.evaluate(() => {
    const w = window.__app.world, p = w.player, S = 0.2, X0 = -24, Z0 = -40, NX = 240, NZ = 360, O = w.env.garden.outdoor, h = new Float32Array(NX * NZ).fill(NaN);
    const at = (x, z) => Math.round((z - Z0) / S) * NX + Math.round((x - X0) / S), q = [at(0.6, 12)], inside = [], seen = new Uint8Array(NX * NZ);
    const doors = w.colliders.filter((c) => c.door).map((c) => [c, c.max[1]]);
    seen[q[0]] = 1; h[q[0]] = p.groundAt(0.6, 12, 0);
    while (q.length) {
      const k = q.pop(), i = k % NX, j = (k - i) / NX;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + a, jj = j + b, n = jj * NX + ii; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ || seen[n]) continue;
        const x = X0 + ii * S, z = Z0 + jj * S, g = p.groundAt(x, z, h[k] + 0.2);
        if (Math.abs(g - h[k]) > 0.33 || !p.isFree(x, z, 0, g)) continue;
        seen[n] = 1; h[n] = g; q.push(n); if (!O.outside(x, z)) inside.push([+x.toFixed(1), +z.toFixed(1)]);
      }
    }
    const reached = (x, z) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (seen[at(x + a * S, z + b * S)]) return true; return false; };
    return { inside: inside.slice(0, 5), n: inside.length, doors: doors.length, around: [[0.9, 7], [14, 0], [14, -16], [8, -33], [-8, -33], [0, -36], [-15.9, -16], [-14, 0], [-6.4, 9.9], [0, 20.5], [-20, 20]].filter(([x, z]) => !reached(x, z)) };
  });
  check('every side of the house can be reached', !flood.around.length, flood.around);
  check('and no way through its walls', !flood.n, flood);
  // a lap on foot: from the reading room down the steps inside the front door, out through the doors, down the steps
  // outside, round the house and in again
  const lap = [[0.9, 4.4], [0.9, 7], [1.1, 10.5], [6.4, 11.0], [10.9, 11.0], [14.6, 4], [14.3, -13], [14.2, -26.6], [14.2, -36.0], [0, -36.0], [-16.2, -35.8], [-16.2, -13], [-16.2, 4], [-10.6, 11.0], [-6.4, 11.0], [-3.8, 10.4], [-1.1, 11.2], [-1.1, 7], [-0.6, 3.6], [-0.3, 0.6]];
  await page.keyboard.down('KeyW');
  const lapped = await page.evaluate(async (way) => {
    const w = window.__app.world, p = w.player, O = w.env.garden.outdoor;
    p.setPose(-0.4, 0.6, Math.PI, 0);
    const heights = [], sound = new Set(), stuck = [];
    let gone = 0;
    for (const [x, z] of way) {
      const t0 = performance.now(); let was = [p.position.x, p.position.z];
      while (Math.hypot(p.position.x - x, p.position.z - z) > 0.45) {
        if (performance.now() - t0 > 14000) { stuck.push([x, z, +p.position.x.toFixed(1), +p.position.z.toFixed(1)]); break; }
        p.yaw = Math.atan2(-(x - p.position.x), -(z - p.position.z));
        await new Promise((r) => setTimeout(r, 30));
        gone += Math.hypot(p.position.x - was[0], p.position.z - was[1]); was = [p.position.x, p.position.z];
        heights.push(p.ground); const s = (w.soundscape || window.__app.soundscape || window.__app.audio)?.acoustics?.surfaceAt?.(p.position.x, p.position.z, {}) ; if (s) sound.add(s.surface);
      }
      if (stuck.length) break;
    }
    return { stuck, gone: Math.round(gone), low: Math.min(...heights), high: Math.max(...heights), jump: Math.max(...heights.slice(1).map((h, i) => Math.abs(h - heights[i]))), end: [p.position.x, p.position.z], in: !O.outside(p.position.x, p.position.z), sound: [...sound] };
  }, lap);
  await page.keyboard.up('KeyW');
  check('a lap round the house on foot, out and in through the doors', !lapped.stuck.length && lapped.in && lapped.gone > 100, lapped);
  check('down the steps to the lawn and up again', Math.abs(lapped.low + 2.43) < 0.02 && Math.abs(lapped.high) < 0.01 && lapped.jump < 0.32, lapped);
  // the weather all round: rain and snow end on the roofs, the walk and the lawn; prints in the snow behind the house
  const wet = await page.evaluate(() => {
    const e = window.__app.world.env, s = (x, z) => +e.weather.surface(x, z).y.toFixed(2);
    return { roof: s(4, 0), wing: s(4, -24), link: s(5, -13), bay: s(0, -33), walk: s(1, 12), road: s(1, 20.5), east: s(15, -5), back: s(8.5, -34.2) };
  });
  check('where the rain ends', wet.roof > 5 && wet.wing > 5 && wet.link > 5 && wet.bay > 5 && Math.abs(wet.walk + 2.40) < 0.03 && Math.abs(wet.road + 2.55) < 0.03 && Math.abs(wet.east + 2.43) < 0.03 && Math.abs(wet.back + 2.43) < 0.03, wet);
  for (const [name, x, z] of [['front', 1.2, 12.5], ['east', 15, -5], ['back', 8.5, -34.2], ['west', -15, -5]]) {
    await sky('storm', 'summer', 14); await page.evaluate(([px, pz]) => window.__app.world.player.setPose(px, pz, 0, 0), [x, z]); await wait(500);
    const r = await page.evaluate(() => { const w = window.__app.world, e = w.env; return { rain: e.rain.visible, ground: e.weather.shared.uGround.value, out: w.fauna.playerOutside(), eye: e.nightEye.call({ day: 0 }, w.camera.position) }; });
    check('rain falls and you are outside: ' + name, r.rain && Math.abs(r.ground - (name === 'front' || name === 'west' ? -2.40 : -2.43)) < 0.03 && r.out && r.eye > 1.6, r);
  }
  await sky('snow', 'winter', 13); await wait(4000);
  const prints = await page.evaluate(async () => {
    const w = window.__app.world, T = w.tracks || w.env.tracks || w.winter?.tracks, out = {};
    if (!T) return 'no tracks';
    for (const [k, x, z] of [['walk', 1, 12], ['east', 15, -5], ['back', 8.5, -34.2], ['west', -15, -14], ['road', 2, 20], ['indoors', 0, 0]]) out[k] = T.stamp('boot', x, z, 0) >= 0;
    return out;
  });
  check('prints in the snow on every side, none indoors', prints.walk && prints.east && prints.back && prints.west && prints.road && !prints.indoors, prints);
  const places = await page.evaluate(() => { const w = window.__app.world, O = w.env.garden.outdoor; return w.layout.places.filter((q) => O.outside(q.x, q.z) && !w.player.isFree(q.x, q.z, -0.1)).map((q) => q.id); });
  check('places outside stand on free ground', !places.length, places);
}
check('no errors in the page', !problems.length, problems);
console.log(`${ok} ok, ${bad} failed`);
await browser.close();
process.exit(bad ? 1 : 0);
