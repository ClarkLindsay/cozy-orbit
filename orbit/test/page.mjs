// Walks through the edition in an installed Edge or Chrome, on the freshly filled throwaway BookOrbit (orbit/dev):
//   node orbit/test/page.mjs [folder for pictures] [theirs | shelves | app]
// theirs: BookOrbit's own reader; app: the card for the iPhone app; shelves: everything else, with the reader of Cozy Shelves. Each on a fresh start.
import fs from 'node:fs';
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:3998/?quality=low', PICTURES = process.argv[2];
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? ok++ : (bad++, console.log('FAILED:', what, JSON.stringify(saw))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [];

async function start(options) {
  const context = await browser.newContext({ locale: 'en-US', ...options });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|socket\.io/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  page.shot = async (name) => { if (PICTURES) { fs.mkdirSync(PICTURES, { recursive: true }); await page.screenshot({ path: `${PICTURES}/${name}.png` }); } };
  await page.goto(URL);
  await page.waitForSelector('.bo-in form');
  return page;
}
async function signIn(page, password = 'Test-only-1') {
  await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', password); await page.press('[name=password]', 'Enter');
}
const reader = (page, which) => page.evaluate((r) => window.__cozyshelvesWeb.library.setReader(r), which);
const inRoom = (page) => page.waitForFunction(() => window.__app?.world?.books && window.__cozyshelvesWeb.library.live().every((b) => !b.cover || b.hasCover), null, { timeout: 45000 });
const book = (page, title) => page.evaluate((t) => { const b = window.__cozyshelvesWeb.library.live().find((x) => x.title === t); return b && { ...b }; }, title);
const open = async (page, title) => {
  await page.evaluate((t) => { window.__app.closeAllPanels(); window.__app.world.actions.takeBook(window.__cozyshelvesWeb.library.live().find((b) => b.title === t).id, { read: true }); }, title);
  await page.waitForSelector('.rd-root', { timeout: 15000 });
  await wait(3500);
};
const turn = async (page, times) => { for (let i = 0; i < times; i++) { await page.keyboard.press('ArrowRight'); await wait(700); } };
const spot = (page, id) => page.evaluate((i) => { const e = window.__app.world.books.entry(i); return [e.pos.x, e.pos.z].map((n) => n.toFixed(1)).join(' '); }, id);
const place = (page, b) => page.evaluate((x) => window.__cozyshelvesWeb.library.orbit.json(`orbit/places/${x.book}/${x.file}`), b);

async function desktop() {
  const page = await start({ viewport: { width: 1280, height: 800 } });
  await page.shot('sign-in');
  await signIn(page, 'nope');
  await page.waitForFunction(() => document.querySelector('.bo-in .e').textContent);
  check('a wrong password says so', /right/.test(await page.textContent('.bo-in .e')));
  await signIn(page);
  await inRoom(page); await reader(page, 'shelves');
  await wait(3000);
  await page.shot('start');
  const all = await page.evaluate(() => Object.fromEntries(window.__cozyshelvesWeb.library.live().map((b) => [b.title, b.relPath.split('/').slice(0, -1).join(' > ')])));
  check('15 books, the audiobook is with the audiobooks', Object.keys(all).length === 15, all);
  for (const [title, shelf] of Object.entries({ 'The Lantern Sea': 'Currently Reading', 'The Lantern Road': 'Fantasy > Read', 'The Lantern Keep': 'Fantasy > Want to Read', 'The Cellar Door': 'Horror > Did Not Finish',
    'Nine Quiet Moons': 'Science Fiction > Paused', 'Notes Without a Shelf': 'General > Unread', 'A Short History of Bells': 'History > Unread' })) check(title, all[title] === shelf, all[title]);
  check('no folder to choose', await page.evaluate(() => /The books come from BookOrbit/.test(document.body.innerText) && !/Choose a folder|Add folder/i.test(document.body.innerText)));

  // a book under way: read on, put it back, find it on its shelf again, also after a reload
  const sea = await book(page, 'The Lantern Sea'), before = await spot(page, sea.id);
  await open(page, sea.title);
  await turn(page, 6);
  await wait(5000);
  await page.shot('reading');
  const here = await book(page, sea.title), there = await place(page, sea);
  check('reading moves on', here.progress > 0, here.progress);
  check('a few seconds in a new book are kept back', there.progress === 0, there);
  await page.evaluate((id) => window.__cozyshelvesWeb.library.addReadingTime(id, 200), sea.id);
  await turn(page, 14);
  await wait(500);
  await wait(6000);
  const later = await place(page, sea), now = await book(page, sea.title);
  check('read long enough, the place is in BookOrbit', later.progress > 0.02 && Math.abs(later.progress - now.progress) < 0.002 && later.cfi === now.lastLocation, [later, now.progress, now.lastLocation]);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.rd-root', { state: 'detached' });
  await page.evaluate(() => { window.__app.world.actions.returnAll(); });
  await wait(4000);
  check('it goes back to its own shelf', await spot(page, sea.id) === before, [before, await spot(page, sea.id)]);
  await page.reload();
  await inRoom(page); await wait(2500);
  check('still signed in after a reload', !(await page.$('.bo-in')));
  check('and still on its shelf', await spot(page, sea.id) === before, await spot(page, sea.id));
  await open(page, sea.title);
  check('it opens where you were', Math.abs((await book(page, sea.title)).progress - now.progress) < 0.003, [(await book(page, sea.title)).progress, now.progress]);
  check('opening sends nothing', (await place(page, sea)).at === later.at);
  // meanwhile another device reads on
  await page.keyboard.press('Escape');
  await page.evaluate(({ b, d }) => window.__cozyshelvesWeb.library.orbit.json(`orbit/places/${b.book}/${b.file}`, { method: 'POST', body: d }), { b: sea, d: { progress: 0.5, seconds: 900 } });
  await open(page, sea.title);
  check('it follows the other device', Math.abs((await book(page, sea.title)).progress - 0.5) < 0.02, (await book(page, sea.title)).progress);
  await page.keyboard.press('Escape');

  await page.context().close();
}

async function kinds() {
  const page = await start({ viewport: { width: 1280, height: 800 } });
  await signIn(page);
  await inRoom(page); await reader(page, 'shelves'); await wait(2000);
  for (const [title, pages] of [['Captain Gull 1', 3], ['The Printed Sheets', 3], ['The Spoken Forest', 2]]) {
    await open(page, title);
    await turn(page, pages);
    await page.shot(title.replace(/\W+/g, '-').toLowerCase());
    // the reader keeps the place 3 s after the first turn (reader-panel.js queueSave); a comic opened for the first time is late
    await page.waitForFunction((t) => window.__cozyshelvesWeb.library.live().find((x) => x.title === t)?.lastLocation, title, { timeout: 6000 }).catch(() => {});
    const b = await book(page, title);
    check(title + ' opens and turns pages', b.progress > 0 && b.lastLocation, [b.progress, b.lastLocation]);
    await page.keyboard.press('Escape');
    await wait(500);
  }
  // the settings, and signing out
  await page.evaluate(() => window.__app.openPanel('settings', { section: 'library' }));
  await wait(1500);
  await page.shot('settings');
  const text = await page.evaluate(() => { const tab = [...document.querySelectorAll('#panels button, #panels [role=tab]')].find((x) => /librar/i.test(x.textContent)); tab?.click(); return new Promise((r) => setTimeout(() => r(document.querySelector('#panels').innerText), 600)); });
  await page.shot('settings-library');
  check('the settings show the account and no folders', /Signed in as Ada/.test(text) && !/Add folder/.test(text), text.slice(0, 300));
  await Promise.all([page.waitForNavigation(), page.evaluate(() => { window.__cozyshelvesWeb.library.signOut(); })]);
  await page.waitForSelector('.bo-in form');
  check('signing out ends at the sign-in card', true);
  await page.context().close();
}

async function phone() {
  const page = await start({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await signIn(page);
  await inRoom(page); await reader(page, 'shelves'); await wait(2000);
  await page.shot('phone-room');
  await open(page, 'Captain Gull 1');
  await wait(1500);
  await page.shot('phone-comic');
  const buttons = page.locator('.rd-out button');
  check('two buttons stay on a touch screen', await buttons.count() === 2 && await buttons.first().isVisible());
  await buttons.first().tap({ timeout: 5000 });
  check('one brings the bars back', await page.evaluate(() => !document.querySelector('.rd-root').classList.contains('rd-chrome-hidden')));
  await wait(3500);
  await buttons.last().tap({ timeout: 5000 });
  await page.waitForSelector('.rd-root', { state: 'detached', timeout: 5000 }).catch(() => {});
  check('the other closes the book', !(await page.$('.rd-root')));
  await page.context().close();
}

// BookOrbit's own reader in the room: every kind opens, the way back leads into the room, and the last page is kept
async function theirs(options, titles, touch) {
  const page = await start(options), name = touch ? 'phone: ' : '';
  await signIn(page);
  await inRoom(page); await wait(2000);
  check(name + 'BookOrbit’s reader is the first choice', await page.evaluate(() => window.__cozyshelvesWeb.library.reader()) === 'bookorbit');
  const { width, height } = options.viewport;
  for (const title of titles) {
    const b = await book(page, title);
    const saved = () => page.evaluate(async (f) => (await (await fetch(`/api/v1/books/files/${f}/progress`)).json()).percentage, b.file);
    await page.evaluate((id) => { window.__app.closeAllPanels(); window.__app.world.actions.takeBook(id, { read: true }); }, b.id);
    await page.waitForSelector('.bo-reader iframe'); await wait(5000);
    const frame = page.frames().find((f) => /\/read\//.test(f.url())), back = frame.locator('button[aria-label="Go back"], button[aria-label="Back"]').first();
    const before = await saved();
    if (touch) for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowRight'); await wait(400); }
    else for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowRight'); await wait(400); }
    if ((await back.boundingBox()).y < 0) { if (touch) await page.touchscreen.tap(width / 2, height / 2); else await page.mouse.click(width / 2, 30); await wait(900); }
    await page.shot((touch ? 'phone-' : '') + 'theirs-' + title.replace(/\W+/g, '-').toLowerCase());
    await (touch ? back.tap({ timeout: 5000 }) : back.click({ timeout: 5000 }));
    await wait(400);
    check(name + title + ': the way back leads into the room', !(await page.evaluate(() => document.querySelector('.panel-layer:not(.closing)'))) && new globalThis.URL(page.url()).pathname === '/', page.url());
    await page.waitForSelector('.bo-reader', { state: 'detached', timeout: 8000 });
    await wait(1500);
    const after = await saved(), now = await book(page, title);
    check(name + title + ': the last page is kept', after > before, [before, after]);
    check(name + title + ': the shelves know it', Math.abs(now.progress * 100 - after) < 0.1 && /^Currently Reading/.test(now.relPath), [now.progress, after, now.relPath]);
  }
  const status = (method, path) => page.evaluate(async ([m, p]) => (await fetch('/api/v1/' + p, { method: m })).status, [method, path]);
  if (!touch) for (const [m, p] of [['GET', 'users'], ['DELETE', 'books/1'], ['DELETE', 'books/files/1'], ['PATCH', 'books/1/metadata'], ['GET', 'epub/1/%2e%2e/%2e%2e/users'], ['GET', 'api-keys']]) check(`${m} ${p} stays out of reach`, await status(m, p) === 404, await status(m, p));
  await page.context().close();
}

// the app on an iPhone: the card hands the title to the shortcut, closes on return, or opens the book here
async function app() {
  const page = await start({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1' });
  await page.evaluate(() => { window.went = []; document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="shortcuts:"]'); if (a) { e.preventDefault(); window.went.push(a.href); } }, true); });
  await signIn(page);
  await inRoom(page); await wait(2000);
  check('app: not used until chosen', await page.evaluate(() => window.__cozyshelvesWeb.library.reader()) === 'bookorbit');
  // status and stars on a book's card
  const quiet = await book(page, 'Orbit of Glass'), info = page.locator('.rd-bi');
  const there = () => page.evaluate(async (n) => { const b = await (await fetch('/api/v1/books/' + n)).json(); return [b.readStatus?.status, b.ratingExact ?? b.rating]; }, quiet.book);
  await page.evaluate((id) => window.__app.openPanel('bookinfo', { id }), quiet.id);
  await info.locator('.bo-own').waitFor();
  await info.locator('.bo-own select').selectOption('read');
  await info.locator('text=› Read').waitFor({ timeout: 8000 }).catch(() => {});
  for (const want of [4, 3.5, null, 4]) { await info.locator('.bo-stars button').nth(3).tap(); await wait(1500); check('card: stars ' + want, (await there())[1] === want, await there()); }
  const moved = await book(page, quiet.title);
  check('card: read, on the Read shelf', (await there())[0] === 'read' && / ?Read\//.test(moved.relPath) && moved.finishedAt, [await there(), moved.relPath]);
  // the "recently read" shelf: the books BookOrbit has as read, the last finished first; none that is being read (in the
  // house by the lake they stand on its "Read" case)
  await page.waitForFunction((id) => window.__app.state.recent[0] === id, quiet.id, { timeout: 15000 }).catch(() => {});
  const recent = await page.evaluate(() => { const A = window.__app, by = A.world.booksById, rc = A.world.layout.bookcases.find((b) => b.recent); return { ids: A.state.recent, read: A.state.library.books.filter((b) => b.finishedAt).length, reading: A.state.recent.filter((id) => !by[id]?.finishedAt).length, onCase: [...(rc?.rows.flatMap((r) => r.items.map((i) => i.id)) || []), ...(A.world.layout.finished || [])] }; });
  check('card: first on the recently read shelf', recent.ids[0] === quiet.id && recent.ids.length === recent.read && !recent.reading && recent.onCase.includes(quiet.id), recent);
  await page.shot('card');
  await page.evaluate(() => window.__app.closeAllPanels());
  await page.evaluate(() => window.__app.openPanel('settings', { section: 'library' })); await wait(1200);
  const pick = page.locator('select:has(option[value="app"])');
  await pick.selectOption('app');
  check('app: the settings say how to set it up', await page.locator('text=Set up once').isVisible());
  await page.shot('app-settings');
  const b = await book(page, "The Baker's Ledger");
  const tap = async () => { await page.evaluate((id) => { window.__app.closeAllPanels(); window.__app.world.actions.takeBook(id, { read: true }); }, b.id); await page.waitForSelector('.bo-wait a'); await wait(800); };
  await tap();
  await page.shot('app-card');
  check('app: the shortcut gets the title', decodeURIComponent(await page.evaluate(() => window.went.join())) === 'shortcuts://run-shortcut?name=Open in BookOrbit&input=text&text=' + b.title, await page.evaluate(() => window.went));
  await page.evaluate(() => { for (const v of [true, false]) { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); } });
  await wait(800);
  check('app: back from it, the room is there', !(await page.$('.bo-reader')));
  await tap();
  await page.locator('text=Read here instead').tap();
  await page.waitForSelector('.bo-reader iframe', { timeout: 8000 }).catch(() => {});
  check('app: the book opens here instead', !!(await page.$('.bo-reader iframe')));
  await page.context().close();
}

const big = { viewport: { width: 1280, height: 800 } }, small = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const PARTS = { shelves: () => [desktop(), kinds(), phone()], theirs: () => [theirs(big, ['The Lantern Sea', 'The Printed Sheets'], false), theirs(small, ['Letters from Harbor Street', 'Captain Gull 1'], true)], app: () => [app()] };
for (const run of await Promise.allSettled(PARTS[process.argv[3] || 'theirs']())) if (run.status === 'rejected') check('ran to the end', false, String(run.reason).slice(0, 600));
check('no errors on the page', !problems.length, [...new Set(problems)].slice(0, 6));
await browser.close();
console.log(`${ok} ok, ${bad} failed`);
process.exit(bad ? 1 : 0);
