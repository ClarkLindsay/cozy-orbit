// The shelves of the Carnegie library (app/src/world/carnegie-stacks.js): every section on its floor, the rows in the
// room, every book of theirs within reach. With a library of any size made up from the few books of the test.
//   node orbit/test/stacks.mjs <folder for pictures> [quality] [day | night] [books] [views]
import fs from 'node:fs';
import { chromium } from 'playwright';

const [, , PICTURES, QUALITY = 'high', LIGHT = 'day', BOOKS = '460', VIEWS] = process.argv;
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? ok++ : (bad++, console.log('FAILED:', what, JSON.stringify(saw).slice(0, 900))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ locale: 'en-US', viewport: QUALITY === 'mobile' ? { width: 800, height: 370 } : { width: 1280, height: 720 } })).newPage(), problems = [];
page.on('pageerror', (e) => problems.push(String(e.stack || e).slice(0, 500)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|socket\.io/.test(m.text())) problems.push(m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:3998/?quality=${QUALITY}&building=carnegie`);
await page.waitForSelector('.bo-in form');
await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
await page.waitForFunction(() => window.__app?.world?.layout?.departmentRuns?.length && window.__app.world.seats?.size > 10, null, { timeout: 45000 });
await page.evaluate((h) => window.api.settings.set({ timeMode: 'fixed', fixedHour: h, season: 'summer', weather: 'clear', floor: 'library' }), LIGHT === 'night' ? 21.5 : 14);
await page.getByText('Enter the library').click();
await wait(2000);
const saw = await page.evaluate((total) => {
  const w = window.__app.world, own = Object.values(w.booksById), share = { 'Currently Reading': 1, 'Comics & Manga': 6, "Children's": 5, 'Young Adult': 5, History: 7, Nonfiction: 6, Horror: 6, Classics: 6, Fantasy: 26, 'Science Fiction': 14, 'Mystery & Thriller': 6, Romance: 3, 'Historical Fiction': 4, Poetry: 1, General: 4, Gaming: 8 };
  const books = [], departments = [], all = Object.values(share).reduce((a, b) => a + b), colours = ['#6e2f2a', '#2f4a5e', '#49583a', '#7b6a45', '#2c2c30', '#8a5a34', '#5b4666', '#a33c30', '#3f7073'];
  for (const [name, part] of Object.entries(share)) {
    const n = Math.max(1, Math.round(part / all * total)), shelves = ['Unread', 'Read'].map((s) => ({ name: s, bookIds: [] }));
    for (let i = 0; i < n; i++) { const b = { ...own[books.length % own.length], id: 'made' + books.length, title: `${name} ${i + 1}`, color: colours[books.length % 9], pageCount: 180 + (books.length * 137) % 520, department: name }; books.push(b); shelves[i % 3 === 0 ? 1 : 0].bookIds.push(b.id); }
    departments.push({ id: name, name, count: n, shelves });
  }
  w.build({ ...w.library, books, departments }, { department: null, recent: [] });
  return { made: books.length };
}, +BOOKS);
await wait(3500);
const found = await page.evaluate(() => {
  const w = window.__app.world, L = w.layout, runs = {}, far = [], lost = [], blocked = [];
  for (const r of L.departmentRuns) runs[r.name] = [r.first.y, r.cases.length, r.walls.join('+')];
  const shown = L.bookcases.flatMap((b) => b.rows.flatMap((r) => r.items.map((i) => i.id)));
  for (const id of Object.keys(w.booksById)) { const e = w.books.entry(id); if (!e) { lost.push(id); continue; } if (Math.abs(e.pos.y - (e.bookcase.y || 0) - 1) > 1.1) far.push([id, e.pos.y, e.bookcase.y]); }
  // in front of every case there is room to stand
  for (const b of L.bookcases) { const x = b.x + Math.sin(b.rot) * 0.95, z = b.z + Math.cos(b.rot) * 0.95; if (!w.player.isFree(x, z, 0, b.y || 0)) blocked.push([b.id, +x.toFixed(2), +z.toFixed(2)]); }
  return { all: L.allDepartments, runs, far, lost, blocked, twice: shown.length - new Set(shown).size, cases: L.bookcases.length };
});
console.log(JSON.stringify(found.runs), found.cases, 'cases');
const floorOf = (n) => found.runs[n]?.[0];
if (+BOOKS <= 500) {
  check('every section has its place at once', found.all && !found.lost.length, found.lost.length);
  check("children's books on the lower floor", floorOf("Children's") === -3.4, floorOf("Children's"));
  check('young adult books and comics on the second floor', floorOf('Young Adult') === 5.55 && floorOf('Comics & Manga') === 5.55, found.runs);
  check('games in the activity room', floorOf('Gaming') === -3.4 && found.runs.Gaming[2] === 'games', found.runs.Gaming);
  check('fiction, nonfiction and history on the main floor', ['Fantasy', 'History', 'Nonfiction', 'Horror'].every((n) => floorOf(n) === 0), found.runs);
}
check('no book twice, all at the height of their floor', !found.twice && !found.far.length, [found.twice, found.far]);
check('room to stand in front of every case', !found.blocked.length, found.blocked);
if (PICTURES === 'x') {
// to a section, and to a book, from anywhere
const went = await page.evaluate(async () => {
  const w = window.__app.world, p = w.player, out = [];
  for (const r of w.layout.departmentRuns) {
    p.setPose(0, 0, 0, 0, 0); w.showDepartment(r.name); await new Promise((d) => setTimeout(d, 900));
    const at = [+p.position.x.toFixed(2), +p.position.z.toFixed(2), p.ground];
    if (Math.abs(p.ground - r.first.y) > 0.05 || Math.hypot(at[0] - r.first.x, at[1] - r.first.z) > 2.6 || !p.isFree(p.position.x, p.position.z, 0, p.ground)) out.push([r.name, at, r.first]);
  }
  return out;
});
check('a section is shown where it stands', !went.length, went);
const books = await page.evaluate(async () => {
  const w = window.__app.world, out = [], ids = Object.keys(w.booksById), acts = w.actions || window.__app.actions;
  for (let i = 0; i < ids.length; i += 7) { const e = w.books.entry(ids[i]); if (!e || !acts?.goToBook) continue; acts.goToBook(ids[i]); for (let n = 0; n < 40 && acts.target?.book?.id !== ids[i]; n++) await new Promise((d) => requestAnimationFrame(d));
    const at = acts.target?.book?.id; if (!w.player.isFree(w.player.position.x, w.player.position.z, 0, w.player.ground) || Math.abs(w.player.ground - (e.bookcase.y || 0)) > 0.05 || at !== ids[i]) out.push([ids[i], e.bookcase.id, +e.pos.y.toFixed(2), w.player.ground, at || acts.target?.type]); }
  return { out, can: !!acts?.goToBook };
});
check('to any book, and it is the one looked at', books.can && !books.out.length, books);
}
if (PICTURES !== 'x') {
  await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas#world { visibility: visible !important }' });
  const L = -3.4, U = 5.55, P = Math.PI;
  const laid = {
    enter: [0, -18.6, 0, -0.04, 0], west: [-1.2, -19.9, 0.6, -0.05, 0], east: [1.2, -19.9, -0.6, -0.05, 0], ends: [0, -23.9, P / 2, -0.03, 0], aisle: [-2.0, -25.2, P / 2 + 0.2, -0.05, 0], back: [0, -30.0, P, -0.05, 0],
    kids: [-4.2, -20.0, 0.6, -0.2, L], kidsrow: [-7.4, -20.7, 0, -0.55, L], teens: [-1.0, -11.9, 0.75, -0.2, U], teenrow: [-3.1, -12.4, 0, -0.5, U], games: [8.0, -0.2, 0.95, -0.12, L], gameshelf: [2.2, -3.9, P / 2, -0.03, L], gametable: [4.0, -1.3, -0.76, -0.5, L], gamedoor: [0.95, -9.6, P, -0.12, L], board: [-0.6, -12.0, -P / 2, 0, 0], case: [-5.2, 1.3, 0, -0.15, 0],
  };
  // (the floors below and above are mirrored with the stairs, carnegie-lot.js SIDE: their views are written as laid out)
  const views = Object.fromEntries(Object.entries(laid).map(([n, [x, z, yaw, pitch, y]]) => [n, y ? [-x, z, -yaw, pitch, y] : [x, z, yaw, pitch, y]]));
  fs.mkdirSync(PICTURES, { recursive: true });
  for (const name of VIEWS?.split(',') || Object.keys(views)) {
    await page.evaluate((v) => window.__app.world.player.setPose(...v), views[name]); await wait(900);
    await page.screenshot({ path: `${PICTURES}/${name}.png` });
  }
}
// a games library too big for the activity room: one game system at a time there, none on the main floor; the board
// by the door lists them, another goes on the cases, and finding a game of another system puts that one there
const games = await page.evaluate(() => {
  const w = window.__app.world, own = Object.values(w.booksById).filter((b) => !String(b.id).startsWith('g:')), books = [...own];
  const departments = w.library.departments.filter((d) => d.name !== 'Gaming').map((d) => ({ ...d }));
  const shelves = [['D&D 5e', 2500], ['Pathfinder 1e', 1800], ['GURPS 4e', 115], ['Mothership', 6]].map(([name, n]) => {
    const ids = []; for (let i = 0; i < n; i++) { const b = { ...own[i % own.length], id: `g:${name}:${i}`, title: `${name} ${i + 1}`, tags: [name] }; books.push(b); ids.push(b.id); }
    return { name, key: name, bookIds: ids };
  });
  departments.push({ id: 'Gaming', name: 'Gaming', count: 4421, shelves });
  w.build({ ...w.library, books, departments }, { department: null, game: null, recent: [] });
  const L = w.layout, on = (c) => (c.dep?.name || c.dep) === 'Gaming', first = { ...L.games, systems: L.games?.systems.map((s) => s.name) };
  const mainGaming = L.bookcases.filter((c) => on(c) && !(c.y < -1)).length, sign = L.signs.find((s) => s.kind === 'department' && s.y < 0 && s.text.en === L.games?.shown)?.text.en;
  const board = w.interactables.some((o) => o.userData?.interact?.kind === 'game-shelves');
  w.setGame('GURPS 4e');
  const gurps = { shown: w.layout.games?.shown, on: w.layout.games?.onShelves, kept: localStorage.getItem('lesesaal.game') };
  const went = w.actions.goToBook('g:Mothership:2');
  return { all: L.allDepartments, first, mainGaming, sign, board, gurps, went, now: w.layout.games?.shown, low: w.player.position.y < -1 };
});
check('a big games library: every other section still on the main floor', games.all, games);
check('a big games library: none of it on the main floor', games.mainGaming === 0, games);
check('a big games library: the biggest system first, all of them listed', games.first.shown === 'D&D 5e' && games.first.systems.join() === 'D&D 5e,Pathfinder 1e,GURPS 4e,Mothership' && games.first.onShelves > 500 && games.first.onShelves < 2500, games.first);
check('a big games library: the sign names the system', games.sign === 'D&D 5e', games);
check('a big games library: the board by the door', games.board, games);
check('a big games library: another system on the cases, and kept', games.gurps.shown === 'GURPS 4e' && games.gurps.on === 115 && games.gurps.kept === 'GURPS 4e', games.gurps);
check('a big games library: finding a game of another system puts it there', games.went && games.now === 'Mothership' && games.low, games);

check('no errors in the page', !problems.length, problems);
console.log(`${ok} ok, ${bad} failed`);
await browser.close();
process.exit(bad ? 1 : 0);
