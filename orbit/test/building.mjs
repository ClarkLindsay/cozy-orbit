// The Carnegie library (app/src/world/building.js): the choice in the settings, pictures of the building from fixed
// places, and that every seat, place and door of it can be used.
//   node orbit/test/building.mjs <folder for pictures> [house | carnegie] [looks | works] [quality] [day | night]
import fs from 'node:fs';
import { chromium } from 'playwright';

const [, , PICTURES, BUILDING = 'carnegie', PART = 'looks', QUALITY = 'high', LIGHT = 'day'] = process.argv;
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? ok++ : (bad++, console.log('FAILED:', what, JSON.stringify(saw))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const phone = QUALITY === 'mobile';
const context = await browser.newContext({ locale: 'en-US', viewport: phone ? { width: 800, height: 370 } : { width: 1280, height: 720 } });
const page = await context.newPage(), problems = [];
page.on('pageerror', (e) => problems.push(String(e.stack || e).slice(0, 500)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|socket\.io/.test(m.text())) problems.push(m.text().slice(0, 300)); });
const inRoom = async () => { await page.waitForFunction(() => window.__app?.world?.layout?.departmentRuns?.length && window.__app.world.seats?.size > 10 && window.__cozyshelvesWeb.library.live().length > 0, null, { timeout: 45000 }); await wait(1500); };
await page.goto(`http://127.0.0.1:3998/?quality=${QUALITY}${PART === 'looks' ? '&building=' + BUILDING : ''}`);
await page.waitForSelector('.bo-in form');
await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
await inRoom();

if (PART === 'looks') {
  await page.evaluate(async ([light, library]) => {
    await window.api.settings.set({ timeMode: 'fixed', fixedHour: light === 'night' ? 21.5 : 14, season: 'summer', floor: library ? 'library' : 'oak' });
  }, [LIGHT, BUILDING === 'carnegie']);
  await page.getByText('Enter the library').click();
  await wait(1500);
  await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas#world { visibility: visible !important }' });
  await wait(6000);
  // name: [x, z, yaw, pitch, y]
  const views = { front: [0.5, 21, 0, 0.12], corner: [12.5, 17.5, 0.62, 0.12], door: [0, 11.2, 0, 0.2], reading: [6.8, -4.2, 2.35, -0.02], west: [2.6, 0.4, 1.57, 0.06], east: [-3.4, 0.4, -1.57, 0.06], back: [0, 1.2, 0, 0.08], windows: [3.2, -3.4, 3.5, 0.06], wing: [0, -10.2, 0, 0.02], commons: [2.3, 1.4, -0.79, 0.0], counter: [5.4, -0.9, -1.05, -0.06], fire: [-2.0, 0.3, -1.5708, 0.04], stacks: [-7.4, 0, -1.5708, 0.04], aisle: [-1.9, -2.135, 1.5708, 0.02], colonnade: [4.6, 3.0, 0.45, 0.03], desk: [-1.0, -10.0, -1.435, 0.02], wingback: [0, -22.6, 3.14159, 0.03], wing2: [8, -21, 3.7, 0.02], north: [17, -3.5, 1.95, 0.1], entrance: [-16.5, -7.35, -1.5708, 0.16], above: [17, 24, 0.6, -0.28, 13] };
  const pick = process.argv[7]?.split(',') || Object.keys(views);
  fs.mkdirSync(PICTURES, { recursive: true });
  for (const name of pick) {
    const [x, z, yaw, pitch, y] = views[name];
    await page.evaluate(([px, pz, yw, pt, py]) => {
      const w = window.__app.world, p = w.player;
      p.position.x = px; p.position.z = pz; p.yaw = yw; p.pitch = pt; p.velocity?.set?.(0, 0, 0);
      clearInterval(window.__lift); if (py) window.__lift = setInterval(() => { p.position.y = py; }, 1);
    }, [x, z, yaw, pitch, y]);
    await wait(1500);
    await page.screenshot({ path: `${PICTURES}/${name}.png` });
  }
  // how long a frame takes from the last of the places (the middle one of a hundred)
  console.log(BUILDING, QUALITY, await page.evaluate(() => new Promise((done) => { const t = []; const f = (n) => { t.push(n); if (t.length > 101) done(`${t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b)[50].toFixed(1)} ms a frame, ${window.__app.world.renderer.info.memory.textures} textures`); else requestAnimationFrame(f); }; requestAnimationFrame(f); })));
}
if (PART === 'works') {
  const now = () => page.evaluate(() => ({ b: window.__cozyshelvesWeb.settings.get().building, f: window.__cozyshelvesWeb.settings.get().floor, carnegie: !!window.__app.world.scene.getObjectByName('carnegie') }));
  const choose = async (name) => {
    await page.evaluate(() => { if (!document.querySelector('.menu-btn.primary')) window.__app.openPanel('menu', {}); });   // (a reload goes straight back in)
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
    const b = page.getByRole('radio', { name });
    await b.waitFor(); await wait(400);
    if (PICTURES) { fs.mkdirSync(PICTURES, { recursive: true }); await page.screenshot({ path: `${PICTURES}/settings.png` }); }
    await Promise.all([page.waitForNavigation({ timeout: 20000 }), b.click()]);
    await inRoom();
  };
  check('the lake house at first', JSON.stringify(await now()) === JSON.stringify({ b: 'house', f: 'oak', carnegie: false }), await now());
  // everything one goes to can be walked to from the middle of the hall (the doors open), in both buildings; what only
  // the library has (its other floors, the study rooms) is for storeys.mjs
  const reach = () => page.evaluate(() => {
    const w = window.__app.world, L = w.layout, R = 0.26, S = 0.1, X0 = -12, Z0 = -35, NX = 240, NZ = 460;
    const cs = w.colliders.filter((c) => !c.door && !c.doorLeaf && !c.open && c.max[1] > 0.45 && c.min[1] < 1.7);
    const free = new Uint8Array(NX * NZ).fill(1);
    for (const c of cs) for (let i = Math.max(0, Math.ceil((c.min[0] - R - X0) / S)); i < NX && X0 + i * S < c.max[0] + R; i++) for (let j = Math.max(0, Math.ceil((c.min[2] - R - Z0) / S)); j < NZ && Z0 + j * S < c.max[2] + R; j++) free[j * NX + i] = 0;
    const at = (x, z) => Math.round((z - Z0) / S) * NX + Math.round((x - X0) / S), seen = new Uint8Array(NX * NZ), q = [at(0, -2.8 + 3.2)];
    seen[q[0]] = 1;
    while (q.length) { const k = q.pop(), i = k % NX, j = (k - i) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, n = y * NX + x; if (x >= 0 && x < NX && y >= 0 && y < NZ && free[n] && !seen[n]) { seen[n] = 1; q.push(n); } } }
    const near = (x, z, m) => { for (let a = -m; a <= m; a += S) for (let b = -m; b <= m; b += S) if (seen[at(x + a, z + b)]) return true; return false; };
    const inside = (x, z) => x > -11.5 && x < 11.5 && z < 10.5 && z > -34;
    const missed = [];
    for (const p of L.places) if (inside(p.x, p.z) && !near(p.x, p.z, 0.15)) missed.push('place ' + p.id);
    for (const p of L.placements) if (p.meta?.standAt && !near(p.meta.standAt[0], p.meta.standAt[1], 0.25)) missed.push('thing ' + (p.meta.interact || p.kind));
    for (const s of w.seats.values()) if (s.floor == null && inside(s.standPos.x, s.standPos.z) && !near(s.standPos.x, s.standPos.z, 1.1)) missed.push('seat ' + s.id);
    for (const b of L.bookcases) if (!near(b.x + Math.sin(b.rot) * 0.95, b.z + Math.cos(b.rot) * 0.95, 0.25)) missed.push('case ' + b.id);
    if (!near(1.1, 8.7, 0.3)) missed.push('terrace');
    const uses = Object.values(w.storeys?.kits || {}).flatMap((k) => k.uses.map((u) => u.kind));
    return { missed, seats: [...w.seats.values()].filter((s) => s.floor == null).map((s) => s.id).sort(), allSeats: [...w.seats.keys()].sort(), places: L.places.map((p) => p.id).sort(), things: [...new Set([...L.placements.map((p) => p.meta?.interact).filter(Boolean), ...uses])].sort(), warnings: L.warnings || [] };
  });
  const house = await reach();
  check('the lake house: all within reach', !house.missed.length, house.missed);
  await choose('Carnegie Library, Marion');
  check('the Carnegie library after the choice, with its carpet', JSON.stringify(await now()) === JSON.stringify({ b: 'carnegie', f: 'library', carnegie: true }), await now());
  const lib = await reach();
  check('the Carnegie library: all within reach', !lib.missed.length, lib.missed);
  // the library keeps only what the real one has: what the lake house has in its rooms besides (the record player, the radio,
  // the easel, the chess table, the projector …) is a programme on its computers (ui/computer/computer-panel.js APPS)
  // (the fire bowl of the garden has none: the library's grounds have no fire, its fireplace burns in the reading room)
  const ON_COMPUTER = ['records', 'podcasts', 'watercolor', 'wiki', 'worldmap', 'catalog', 'chess', 'browser', 'mediathek'], NOT_THERE = ['firebowl'];
  const lost = house.things.filter((x) => !lib.things.includes(x) && !ON_COMPUTER.includes(x) && !NOT_THERE.includes(x));
  check('every thing of the lake house is in the library or on its computers', !lost.length && lib.things.includes('computer'), [lost, lib.things]);
  check('the library has its own seats and places', ['fireplace', 'fireplace2', 'commons1', 'hightop1'].every((s) => lib.allSeats.includes(s)) && ['entrance', 'hall', 'fireside'].every((p) => lib.places.includes(p)), [lib.allSeats, lib.places]);
  check('none of the lake house\'s props in the library', !['windowseat', 'chess1', 'lounger1'].some((s) => lib.allSeats.includes(s)) && !['cinema', 'worldmap'].some((p) => lib.places.includes(p)), [lib.seats, lib.places]);
  // the books being read lie on the table between the armchairs by the fire; one taken leaves it, returned it is back
  const pile = async () => page.evaluate(() => { const w = window.__app.world; return { table: !!w.readingTable, ids: w.books.pile.filter((m) => m.visible).map((m) => m.userData.displayBook), reading: w.library.books.filter((b) => b.keepsPlace).map((b) => b.id) }; });
  const laid = await pile();
  check('the books being read on the table by the fire', laid.table && laid.ids.length && laid.ids.length === Math.min(10, laid.reading.length), laid);
  await page.evaluate((id) => window.__app.world.actions.takeBook(id, { silent: true }), laid.ids[0]); await wait(1500);
  const taken = await pile();
  await page.evaluate((id) => window.__app.world.actions.returnBook(id, { animate: false }), laid.ids[0]); await wait(800);
  const returned = await pile();
  check('taken from the table and put back', !taken.ids.includes(laid.ids[0]) && returned.ids.includes(laid.ids[0]), [laid.ids, taken.ids, returned.ids]);
  // out through the front door and back in
  await page.getByText('Enter the library').click(); await wait(1200);
  const walk = async (yaw, ms) => { await page.evaluate((y) => { window.__app.world.player.yaw = y; }, yaw); await page.keyboard.down('KeyW'); await wait(ms); await page.keyboard.up('KeyW'); return page.evaluate(() => window.__app.world.player.position.toArray().map((n) => +n.toFixed(2))); };
  await page.evaluate(() => { const p = window.__app.world.player; p.position.x = 0; p.position.z = 3.6; });
  const out = await walk(Math.PI, 2600); check('out through the entrance', out[2] > 6.6 && Math.abs(out[0]) < 0.5, out);
  await wait(1500);
  const back = await walk(0, 3600); check('and in again', back[2] < 5, back);
  const seat = await page.evaluate(async () => { const w = window.__app.world; w.actions.sit('fireplace'); await new Promise((r) => setTimeout(r, 1500)); const s = !!w.player.seated; w.actions.standUp?.(); return s; });
  check('a seat can be taken', seat);
  await page.reload(); await inRoom();
  check('it stays chosen', (await now()).carnegie);
  await choose('Lake house');
  check('back to the lake house and its floor', JSON.stringify(await now()) === JSON.stringify({ b: 'house', f: 'oak', carnegie: false }), await now());
}
check('no errors in the page', !problems.length, problems);
console.log(`${ok} ok, ${bad} failed`);
await browser.close();
process.exit(bad ? 1 : 0);
