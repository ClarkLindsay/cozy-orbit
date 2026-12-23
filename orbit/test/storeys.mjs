// The three floors of the Carnegie library (app/src/world/carnegie-storeys.js): pictures of its rooms, and a walk down
// and up the stairs into every room, and everything one can go to or sit on.
//   node orbit/test/storeys.mjs <folder for pictures> looks [quality] [day | night] [views]
//   node orbit/test/storeys.mjs <folder for pictures> walk | use | cat [quality]
import fs from 'node:fs';
import { chromium } from 'playwright';

const [, , PICTURES, PART = 'looks', QUALITY = 'high', LIGHT = 'day', VIEWS] = process.argv;
// The stairs stand on the left side of the house as you face its front (-x, carnegie-lot.js SIDE); the places here are
// written down as the stairs are laid out (+x) and turned over to that side: a view [x, z, yaw, pitch, floor], a step [x, z, floor].
const flip = ([x, z, yaw, ...rest]) => [-x, z, -yaw, ...rest];
flip.all = (pts) => pts.map(([x, ...rest]) => [-x, ...rest]);
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? ok++ : (bad++, console.log('FAILED:', what, JSON.stringify(saw))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ locale: 'en-US', viewport: QUALITY === 'mobile' ? { width: 800, height: 370 } : { width: 1280, height: 720 } });
const page = await context.newPage(), problems = [];
page.on('pageerror', (e) => problems.push(String(e.stack || e).slice(0, 500)));
page.on('console', (m) => { if ((m.type() === 'error' && !/Failed to load resource|socket\.io/.test(m.text())) || /\[storeys\]/.test(m.text())) problems.push(m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:3998/?quality=${QUALITY}&building=carnegie`);
await page.waitForSelector('.bo-in form');
await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
await page.waitForFunction(() => window.__app?.world?.layout?.departmentRuns?.length && window.__app.world.seats?.size > 10, null, { timeout: 45000 });
await page.evaluate((h) => window.api.settings.set({ timeMode: 'fixed', fixedHour: h, season: 'summer', weather: 'clear', floor: 'library' }), LIGHT === 'night' ? 21.5 : 14);
await page.getByText('Enter the library').click();
await wait(2500);

if (PART === 'looks') {
  await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas#world { visibility: visible !important }' });
  await wait(4000);
  // name: [x, z, yaw, pitch, floor]
  const L = -3.4, U = 5.55, P = Math.PI;
  const laid = {
    passage: [-0.6, -9.0, -0.75, 0, 0], study: [-2.5, -13.05, 1.25, -0.08, 0], commons: [5.2, -3.6, -0.7, -0.05, 0], landing: [2.4, -13.6, -1.35, -0.1, 0], down: [9.6, -13.05, 1.5708, 0.12, -1.95], door: [8.5, -13.05, -1.5708, 0.16, -1.95], balcony: [9.3, -11.0, -1.2, -0.15, 2.775], foot: [2.4, -12.0, 1.35, 0, L], well: [2.4, -14.6, -1.3, -0.35, U], head: [1.75, -14.2, -1.5, -0.3, U], arch: [9.0, -13.05, -1.5708, 0.2, 2.775], up: [2.0, -12.6, -1.45, 0.55, 0],
    lobby: [1.2, -12.0, 1.35, -0.02, L], kids: [0, -19.0, 0.25, -0.06, L], kids2: [3.2, -21.0, 0.7, -0.12, L], egg: [5.6, -24.5, -1.05, -0.14, L], mural: [0, -28.0, 0, 0.05, L], pets: [-3.5, -20.8, P, -0.25, L], kids3: [-9.6, -29.5, P + 0.75, -0.05, L],
    meeting: [-1.0, -7.4, P - 0.75, -0.05, L], stage: [-5.0, 1.4, P * 0.72, -0.02, L], activity: [0.3, -1.5, -0.85, -0.05, L], blue: [0.6, 1.4, P + 0.85, -0.05, L],
    teens: [0.9, -14.0, 2.5, -0.05, U], desk: [0.15, -5.4, P, -0.05, U], cafe: [3.7, 1.0, P + 0.75, -0.05, U], lounge: [-2.4, 1.6, 2.1, -0.08, U], computers: [-4.6, -4.8, 1.95, -0.08, U], stacks: [0.4, -12.6, 1.2, -0.05, U], office: [3.9, -2.4, -0.8, -0.05, U], wall: [0.2, 4.9, 0, -0.05, U],
  };
  // (all but the reading room's own: the stairs, the depth beside them and the floors below and above are mirrored)
  const views = Object.fromEntries(Object.entries(laid).map(([n, v]) => [n, n === 'commons' ? v : flip(v)]));
  fs.mkdirSync(PICTURES, { recursive: true });
  for (const name of VIEWS?.split(',') || Object.keys(views)) {
    const [x, z, yaw, pitch, y] = views[name];
    await page.evaluate(([a, b, c, d, e]) => window.__app.world.player.setPose(a, b, c, d, e), [x, z, yaw, pitch, y]);
    await wait(700);
    await page.screenshot({ path: `${PICTURES}/${name}.png` });
  }
  const cost = (y) => page.evaluate(async (f) => {
    const w = window.__app.world; w.player.setPose(...f); await new Promise((r) => setTimeout(r, 1200));
    const t = []; await new Promise((done) => { const step = (n) => { t.push(n); t.length > 91 ? done() : requestAnimationFrame(step); }; requestAnimationFrame(step); });
    return `${t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b)[45].toFixed(1)} ms, ${w.frameStats()?.work?.toFixed(1)} ms of work`;
  }, y);
  console.log(QUALITY, LIGHT, 'main', await cost([0, 2, 0, 0, 0]), '| below', await cost(flip([0, -19.0, 0, 0, L])), '| above', await cost(flip([0.15, -5.4, P, 0, U])), '| stairs', await cost(flip([2.4, -13.6, -1.35, 0, 0])));
}
if (PART === 'walk') {
  // everything on every floor within reach on foot, and nowhere through a wall or a floor
  const flood = await page.evaluate(() => {
    const w = window.__app.world, p = w.player, S = 0.15, X0 = -12, Z0 = -35, NX = 161, NZ = 275, key = (i, j, y) => `${i},${j},${Math.round(y * 20)}`;
    const seen = new Map(), at = (x, z) => [Math.round((x - X0) / S), Math.round((z - Z0) / S)], q = [[...at(0, -5.0), 0]], out = [], levels = {};
    seen.set(key(...q[0]), 1);
    while (q.length) {
      const [i, j, y] = q.pop(); levels[Math.abs(y) < 0.01 ? 'main' : y < -3.1 ? 'lower' : y > 5.5 ? 'upper' : 'stairs'] = (levels[Math.abs(y) < 0.01 ? 'main' : y < -3.1 ? 'lower' : y > 5.5 ? 'upper' : 'stairs'] || 0) + 1;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + a, jj = j + b, x = X0 + ii * S, z = Z0 + jj * S; if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) { out.push([x, z, y]); continue; }
        const g = p.groundAt(x, z, y + 0.2); if (y - g > 0.2 || seen.has(key(ii, jj, g)) || !p.isFree(x, z, 0, g)) continue;
        seen.set(key(ii, jj, g), 1); q.push([ii, jj, g]); if (w.env.garden.outdoor.outside(x, z)) out.push([x, z, g]);
      }
    }
    const near = (x, z, y, m) => { const [i, j] = at(x, z), n = Math.ceil(m / S); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (seen.has(key(i + a, j + b, y))) return true; return false; };
    const missed = [];
    for (const pl of w.storeys.places) if (!near(pl.x, pl.z, pl.y, 0.2)) missed.push('place ' + pl.id);
    for (const { of, k } of w.storeys.handles) { const d = of.id ? 0.7 : 0, [sx, sz] = of.stand || [Math.sin(of.ry || 0) * d, Math.cos(of.ry || 0) * d]; if (!near(of.x + sx, of.z + sz, of.id ? w.seats.get(of.id).floor : k.y, of.id ? 0.7 : 1.5)) missed.push((of.id || of.kind) + ' ' + k.name); }
    return { missed, out: out.slice(0, 6), n: out.length, levels };
  });
  check('every place, seat and computer on every floor can be reached', !flood.missed.length, flood);
  check('and no way through a wall', !flood.n, flood.out);
  check('all three floors', flood.levels.main > 2000 && flood.levels.lower > 4000 && flood.levels.upper > 1500 && flood.levels.stairs > 100, flood.levels);
  // on foot: hall, stairs down (the middle flight to the lobby, out of the main door and in again, then one along the
  // wall), lobby, children, back up, up to the teens (a flight
  // along the wall, then the middle one) and down again
  const F = -3.4, U = 5.55;
  const way = flip.all([[0.4, -7.4], [0.6, -10.0], [0.9, -12.5], [2.5, -12.5], [3.5, -13.05], [8.8, -13.05, -1.95], [9.5, -13.05], [11.8, -13.05], [9.5, -13.05, -1.95], [9.5, -15.0],
    [4.4, -15.0, F], [0.2, -13.0, F], [0, -19.2, F], [0, -13.0, F], [0.95, -7.4, F], [0.4, -5.0, F], [0.4, -0.1, F], [1.1, 0.1, F], [1.1, 1.6, F], [1.1, 0.1, F], [0.4, -0.1, F], [0.4, -5.0, F], [0.95, -7.4, F], [0.6, -13.0, F],
    [-2.9, -10.0, F], [-2.9, -7.4, F], [-1.4, -1.4, F], [-1.4, 0.9, F], [-2.9, 0.9, F], [-5.6, 2.6, F], [-7.4, 3.4], [-8.8, 2.9], [-8.8, 2.4, F + 0.18], [-5.6, 2.6, F], [-2.9, 0.9, F], [-1.4, 0.9, F], [-1.4, -1.4, F], [-3.0, -6.0, F], [-2.9, -10.0, F],
    [2.5, -11.0, F], [9.4, -11.0, -1.95], [9.4, -13.05], [3.5, -13.05, 0],
    [3.0, -11.0, 0], [9.3, -11.0, 2.775], [9.3, -13.05, 2.775], [4.4, -13.05, U], [2.0, -13.05, U], [0.6, -7.35, U], [-1.9, -4.8, U], [-2.4, -2.3, U], [-4.2, -0.6, U], [-4.0, 1.9, U], [-4.2, -0.6, U], [-2.4, -2.3, U], [-1.9, -4.8, U], [0.6, -7.35, U], [2.0, -13.05, U], [4.4, -13.05, U],
    [9.3, -13.05, 2.775], [9.3, -15.0, 2.775], [3.0, -15.0, 0], [3.0, -12.5, 0], [0.6, -12.5, 0], [0.4, -13.05, 0], [-2.6, -13.05, 0], [-3.4, -13.05, 0], [-3.4, -15.0, 0]]);
  await page.keyboard.down('KeyW');
  const walked = await page.evaluate(async (pts) => {
    const w = window.__app.world, p = w.player; p.setPose(0.3, -5.0, 0, 0, 0);
    const stuck = [], on = new Set(); let was = 0, jump = 0, frames = 0; const tick = () => { frames++; requestAnimationFrame(tick); }; tick();
    for (const [x, z, y] of pts) {
      const t0 = performance.now(); frames = 0;
      while (Math.hypot(p.position.x - x, p.position.z - z) > 0.22) {
        if (performance.now() - t0 > 9000 && frames > 400) { stuck.push([x, z, +p.position.x.toFixed(2), +p.position.z.toFixed(2), +p.ground.toFixed(2), `${frames} frames`, document.hasFocus(), JSON.stringify([...(p.keys || [])]), w.paused, document.activeElement?.className]); break; }
        p.yaw = Math.atan2(-(x - p.position.x), -(z - p.position.z)); await new Promise((r) => setTimeout(r, 16));
        jump = Math.max(jump, Math.abs(p.ground - was)); was = p.ground; on.add(w.storeys.at);
      }
      if (!stuck.length && y != null && Math.abs(p.ground - y) > 0.02) stuck.push(['height', x, z, y, +p.ground.toFixed(2)]);
      if (stuck.length) break;
    }
    return { stuck, jump, on: [...on].sort().join() };
  }, way);
  await page.keyboard.up('KeyW');
  check('down the stairs, through the rooms, up two floors and back on foot', !walked.stuck.length && walked.on === 'lower,main,upper', walked);
  check('no step higher than a stair (two in one slow frame)', walked.jump < 0.4, walked.jump);
  // slowly through the main door (a stick tilted only a little): in from the landing to the lobby and out again, level
  const slow = await page.evaluate(async () => {
    const w = window.__app.world, p = w.player, out = [], walk = async (x, z) => {
      const t0 = performance.now(); let low = 0;
      while (Math.abs(p.position.x - x) > 0.15 && performance.now() - t0 < 8000) {
        const d = Math.sign(x - p.position.x); p.yaw = d > 0 ? -Math.PI / 2 : Math.PI / 2; p.pad = { x: 0, y: 0.3, run: false };
        await new Promise((r) => setTimeout(r, 16)); low = Math.min(low, p.feet - p.ground, p.ground);
      }
      p.pad = null; out.push([x, +p.position.x.toFixed(2), +p.ground.toFixed(2), +low.toFixed(2)]);
    };
    p.setPose(-12.0, -13.05, -Math.PI / 2, 0); await new Promise((r) => setTimeout(r, 400));
    await walk(-9.3, -13.05); await walk(-12.0, -13.05);
    return out;
  });
  check('slowly in through the main door and out again, level all the way', slow.every(([x, at, g, low]) => Math.abs(at - x) < 0.3 && Math.abs(g + 1.95) < 0.01 && low > -1.96), slow);
  // the stair down off the hall inside the front door of 1916: from the reading room down the steps to the doors, along
  // the landing, down it into the meeting room, and back the same way; the hall still drawn from the foot of it
  await page.keyboard.down('KeyW');
  const down = await page.evaluate(async (pts) => {
    const w = window.__app.world, p = w.player; p.setPose(-0.3, 0.4, Math.PI, 0, 0);
    const stuck = [], on = new Set(), seen = []; let was = 0, jump = 0, low = 0;
    for (const [x, z, y, look] of pts) {
      const t0 = performance.now();
      while (Math.hypot(p.position.x - x, p.position.z - z) > 0.22) {
        if (performance.now() - t0 > 9000) { stuck.push([x, z, +p.position.x.toFixed(2), +p.position.z.toFixed(2), +p.ground.toFixed(2)]); break; }
        p.yaw = Math.atan2(-(x - p.position.x), -(z - p.position.z)); await new Promise((r) => setTimeout(r, 16));
        jump = Math.max(jump, Math.abs(p.ground - was)); was = p.ground; low = Math.min(low, p.ground); on.add(w.storeys.at);
      }
      if (!stuck.length && Math.abs(p.ground - y) > 0.02) stuck.push(['height', x, z, y, +p.ground.toFixed(2)]);
      if (stuck.length) break;
      if (look) seen.push([w.storeys.at, w.storeys.groups.vestibule.visible, w.storeys.groups.lower.visible]);   // (as drawn the frame it got there: still walking)
    }
    return { stuck, jump: +jump.toFixed(3), low, on: [...on].sort().join(), seen };
  }, [[0, 1.3, 0], [0, 4.95, -1.28, 1], [1.72, 4.95, -1.28], [1.72, 0.7, -3.4], [1.72, -1.6, -3.4, 1], [1.72, 0.7, -3.4], [1.72, 4.95, -1.28], [0, 4.95, -1.28], [0, 1.3, 0], [-0.3, 0.3, 0, 1]]);
  await page.keyboard.up('KeyW');
  check('down the stair off the hall inside the front door to the meeting room, and up again', !down.stuck.length && down.low === -3.4 && down.on === 'lower,main' && down.jump < 0.4, down);
  check('the hall and the room below both drawn from the landing, the hall from the foot', JSON.stringify(down.seen) === JSON.stringify([['main', true, true], ['lower', true, true], ['main', true, false]]), down.seen);
  // the stair up from that hall to the floor above: from the reading room up through the wall behind the inner doors,
  // along the north wall to the landing at the front, back along the front wall over the doors, and down again
  await page.keyboard.down('KeyW');
  const up = await page.evaluate(async (pts) => {
    const w = window.__app.world, p = w.player; p.setPose(1.72, -0.6, Math.PI, 0, 0);
    const stuck = [], on = new Set(), seen = []; let was = 0, jump = 0, high = 0;
    for (const [x, z, y, look] of pts) {
      const t0 = performance.now();
      while (Math.hypot(p.position.x - x, p.position.z - z) > 0.22) {
        if (performance.now() - t0 > 9000) { stuck.push([x, z, +p.position.x.toFixed(2), +p.position.z.toFixed(2), +p.ground.toFixed(2)]); break; }
        p.yaw = Math.atan2(-(x - p.position.x), -(z - p.position.z)); await new Promise((r) => setTimeout(r, 16));
        jump = Math.max(jump, Math.abs(p.ground - was)); was = p.ground; high = Math.max(high, p.ground); on.add(w.storeys.at);
      }
      if (!stuck.length && Math.abs(p.ground - y) > 0.02) stuck.push(['height', x, z, y, +p.ground.toFixed(2)]);
      if (stuck.length) break;
      if (look) seen.push([w.storeys.at, w.storeys.groups.vestibule.visible, w.storeys.groups.upper.visible]);
    }
    return { stuck, jump: +jump.toFixed(3), high: +high.toFixed(2), on: [...on].sort().join(), seen };
  }, [[1.72, 0.1, 0], [1.72, 4.95, 3.7, 1], [-1.4, 4.95, 5.55], [-2.3, 4.95, 5.55, 1], [-1.4, 4.95, 5.55], [1.72, 4.95, 3.7], [1.72, 0.1, 0, 1]]);
  await page.keyboard.up('KeyW');
  check('up the stair off the hall inside the front door to the floor above, and down again', !up.stuck.length && up.high === 5.55 && up.on === 'main,upper' && up.jump < 0.4, up);
  check('the hall and the floor above both drawn from the landing, from the top and from the foot', JSON.stringify(up.seen) === JSON.stringify([['main', true, true], ['upper', true, true], ['main', true, true]]), up.seen);
}
if (PART === 'use') {
  const F = -3.4, U = 5.55;
  // the menu's ways: a place, a seat and up again, a book in the hall from upstairs
  const go = (id) => page.evaluate(async (i) => { const w = window.__app.world; w.actions.teleport(i); await new Promise((r) => setTimeout(r, 400)); return [w.storeys.at, +w.player.ground.toFixed(2)]; }, id);
  for (const [id, at, y] of [['teendesk', 'upper', U], ['hall', 'main', 0], ['storycorner', 'lower', F], ['window', 'main', 0], ['teencafe', 'upper', U], ['books', 'main', 0], ['study', 'main', 0]]) { const s = await go(id); check('to ' + id, s[0] === at && s[1] === y, s); }
  const crowded = await page.evaluate(async () => { const w = window.__app.world, bad = []; for (const pl of w.places) { w.actions.teleport(pl.id); await new Promise((r) => setTimeout(r, 300)); const p = w.player; if (!p.isFree(p.position.x, p.position.z, -0.03)) bad.push(pl.id); } return bad; });
  check('every place in the menu stands clear of the furniture', !crowded.length, crowded);
  for (const id of await page.evaluate(() => window.__app.world.storeys.handles.filter((h) => h.of.id).map((h) => h.of.id))) {
    const s = await page.evaluate(async (i) => { const w = window.__app.world, seat = w.seats.get(i); w.actions.standBy(i); w.actions.sit(i); for (let t = 0; t < 30 && (t < 12 || Math.abs(w.player.position.y - seat.eye.y) >= 0.03); t++) await new Promise((r) => setTimeout(r, 100)); const y = w.player.position.y, sits = !!w.player.seated; w.actions.stand(); await new Promise((r) => setTimeout(r, 1000)); return { sits, eye: Math.abs(y - seat.eye.y) < 0.03, floor: Math.abs(w.player.ground - seat.floor) < 0.2, free: w.player.isFree(w.player.position.x, w.player.position.z, -0.03) }; }, id);
    check('sit down and stand up: ' + id, s.sits && s.eye && s.floor && s.free, s);
  }
  const lamps = await page.evaluate(async () => { const w = window.__app.world, n = () => { let k = 0; w.scene.traverseVisible((o) => { if (o.isPointLight && o.layers.test(w.camera.layers)) k++; }); return k; }, list = [];
    for (const id of ['hall', 'teendesk', 'children', 'hall']) { w.actions.teleport(id); await new Promise((r) => setTimeout(r, 500)); list.push(n()); } return { list, programs: w.renderer.info.programs.length, rig: w.storeys.rig.children.length }; });
  check('as many lamps everywhere, and all back in their places', new Set(lamps.list).size === 1 && !lamps.rig, lamps);
  const again = await page.evaluate(async () => { const w = window.__app.world; w.actions.teleport('children'); await new Promise((r) => setTimeout(r, 400)); w.build(w.library, {}); await new Promise((r) => setTimeout(r, 800)); return { at: w.storeys.at, ground: w.player.ground, seats: w.seats.has('egg1'), roots: w.scene.children.filter((c) => c.name === 'storeys').length }; });
  check('new books while you are downstairs change nothing there', again.at === 'lower' && again.seats && again.roots === 1, again);
}
if (PART === 'cat') {
  // the cat on every place it sleeps on, one after the other across the floors, its time run fast
  const r = await page.evaluate(async () => {
    const w = window.__app.world, c = w.cat, no = [], hit = [], trips = [0, 0, 0]; let leap = 0, steep = 0, length = 0;
    w.player.setPose(8, 20, 0, 0); w.cat = null;                      // (not moved by the world meanwhile)
    const at = (y) => c.nav.level(y), order = c.spots.map((_, i) => i).sort((a, b) => (a * 37) % 101 - (b * 37) % 101);
    for (const i of order) {
      const s = c.spots[i]; trips[at(s.position.y)]++;
      if (!c.goTo(i)) { no.push([s.id, ...s.position.toArray().map((v) => +v.toFixed(2)), s.landing?.toArray().map((v) => +v.toFixed(2)).join()]); continue; }
      let n = 0;
      while (!(c.onSpot && c.spot === i && (c.state === 'sit' || c.state === 'sleep')) && n++ < 9000) {
        const p = c.group.position.clone(), walking = c.state === 'walk'; c.nextMove = 99; c.update(0.05, null, false);
        if (walking && c.state === 'walk') {
          const q = c.group.position; leap = Math.max(leap, Math.abs(q.y - p.y)); length += q.distanceTo(p); steep = Math.max(steep, Math.abs(c.hopPitch));
          const b = w.colliders.find((k) => q.x > k.min[0] - 0.17 && q.x < k.max[0] + 0.17 && q.z > k.min[2] - 0.17 && q.z < k.max[2] + 0.17 && k.max[1] > q.y + 0.12 && k.min[1] < q.y + 0.4);
          if (b && hit.length < 6) hit.push([s.id, ...q.toArray().map((v) => +v.toFixed(2)), b.min.map((v) => +v.toFixed(2)).join()]);
        }
      }
      if (!c.onSpot || c.spot !== i || c.group.position.distanceTo(s.position) > 0.01) no.push(s.id + ' not there');
      if (n % 7 === 0) await new Promise((r2) => setTimeout(r2));
    }
    w.cat = c;
    // in the middle of the stairs it can turn round, and a rebuild leaves it where it is
    const upper = c.spots.findIndex((s) => at(s.position.y) === 2), lower = c.spots.findIndex((s) => at(s.position.y) === 0);
    c.goTo(upper, true); c.goTo(lower); let turned = false;
    for (let k = 0; k < 9000 && !turned; k++) { c.update(0.05, null, false); if (c.nav.onStairs(c.group.position) && c.group.position.y < 4) turned = c.goTo(upper); }
    const memo = c.memo(); w.build(w.library, {}); const again = w.cat.group.position;
    return { no, hit, trips, leap, steep, length: Math.round(length), turned, kept: Math.hypot(again.x - memo.at.x, again.y - memo.at.y, again.z - memo.at.z) };
  });
  console.log(JSON.stringify(r));
  check('the cat gets to the chairs, benches and rugs of all three floors (but for a few chairs squeezed in behind a table)', r.no.length < 9 && !r.no.some((n) => !Array.isArray(n)) && r.trips.every((n) => n > 8), r);
  check('round the furniture and the walls', !r.hit.length, r.hit);
  check('up and down the stairs without a leap', r.leap < 0.09 && r.steep > 0.3, r);
  check('it turns round on the stairs, and stays there when books arrive', r.turned && r.kept < 0.05, r);
  fs.mkdirSync(PICTURES, { recursive: true });
  await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas#world { visibility: visible !important }' });
  for (const id of ['lower:egg1', 'lower:sea', 'upper:teen1', 'main:chair1', 'lower:storychair', 'stairs']) {
    await page.evaluate((i) => {
      const w = window.__app.world, c = w.cat; let p, yaw;
      if (i === 'stairs') { c.goTo(c.spots.findIndex((s) => s.id === 'upper:teen1'), true); c.goTo(0); for (let k = 0; k < 9000; k++) { c.update(0.05, null, false); if (c.nav.onStairs(c.group.position) && c.group.position.y < 1.8 && c.group.position.y > 1) break; } w.player.setPose(-2.5, -13.05, Math.PI / 2, 0, 0); return; }
      c.goTo(c.spots.findIndex((s) => s.id === i), true); c.nextMove = 99; p = c.group.position;
      const y = Math.round((p.y + 0.3 - [-3.4, 0, 5.55][c.nav.level(p.y)]) * 0) + [-3.4, 0, 5.55][c.nav.level(p.y)];
      for (let a = 0; a < 12; a++) { yaw = a * Math.PI / 6 + c.yaw; const x = p.x + Math.sin(yaw) * 1.5, z = p.z + Math.cos(yaw) * 1.5; if (w.player.isFree(x, z, 0.02, y)) { w.player.setPose(x, z, yaw, -0.62, y); break; } }
    }, id);
    await wait(id === 'stairs' ? 250 : 900);
    await page.screenshot({ path: `${PICTURES}/cat-${id.replace(':', '-')}.png` });
  }
}
check('no errors in the page', !problems.length, problems);
console.log(`${ok} ok, ${bad} failed`);
await browser.close();
process.exit(bad ? 1 : 0);
