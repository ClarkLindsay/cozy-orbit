// The desktop's things on a phone: newspapers, podcasts, audiobooks, films, the online library, web pages, search inside the
// books. On the freshly filled throwaway BookOrbit (orbit/dev): node orbit/test/phone.mjs [folder for pictures] [listen | read | watch | find]
import fs from 'node:fs';
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:3998/?quality=low', PICTURES = process.argv[2], SET = process.argv[3];
let ok = 0, bad = 0;
const check = (what, good, saw = '') => { good ? ok++ : (bad++, console.log('FAILED:', what, JSON.stringify(saw)?.slice(0, 400))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ locale: 'en-US', viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await context.newPage(), problems = [];
page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|socket\.io/.test(m.text())) problems.push(m.text().slice(0, 300)); });
const shot = async (name) => { if (PICTURES) { fs.mkdirSync(PICTURES, { recursive: true }); await page.screenshot({ path: `${PICTURES}/${name}.png` }); } };
const both = async (name) => {                                                 // as held, and upright
  await shot(name);
  await page.setViewportSize({ width: 390, height: 844 }); await wait(700); await shot(name + '-upright');
  // nothing cut off at the side: every button and field lies inside, or in a strip that can be swiped
  const over = await page.evaluate(() => [...document.querySelectorAll('.panel button, .panel input, .panel select')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || (r.left >= -1 && r.right <= innerWidth + 1 && (e.type === 'checkbox' || e.matches('button, [type=range]') || r.width > 90))) return false;
    for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1 && r.width > 0 && r.right > innerWidth) return false; return true; }).map((e) => (e.className || e.tagName) + ' ' + e.innerText.slice(0, 20)));
  check(name + ' fits upright', !over.length, over);
  await page.setViewportSize({ width: 844, height: 390 }); await wait(400);
};
const panel = async (name, params = {}) => { await page.evaluate(([n, p]) => { window.__app.closeAllPanels(); window.__app.openPanel(n, p, window.__ctx); }, [name, params]); await wait(1500); };
const text = () => page.evaluate(() => document.body.innerText);
const invoke = (ch, ...a) => page.evaluate(([c, x]) => window.api.invoke(c, ...x), [ch, a]);

await page.goto(URL);
await page.waitForSelector('.bo-in form');
await page.fill('[name=username]', 'ada'); await page.fill('[name=password]', 'Test-only-1'); await page.press('[name=password]', 'Enter');
await page.waitForFunction(() => window.__app?.world?.books && window.__cozyshelvesWeb.library.live().every((b) => !b.cover || b.hasCover), null, { timeout: 45000 });
await wait(2000);
await shot('menu');
check('the menu offers them', await page.evaluate(() => document.querySelectorAll('.menu-apps button').length >= 5));
check('nothing is only for the desktop', await page.evaluate(() => ['podcasts', 'feeds', 'catalog', 'mediathek', 'browser', 'audiobooks', 'fulltext', 'musicFolder', 'paintingsFolder'].every((f) => window.api.features[f] === true)));

if (!SET || SET === 'listen') {
// audiobooks: BookOrbit's own, with their places
await panel('audiobooks');
await page.waitForFunction(() => /The Long Tide/.test(document.body.innerText));
await both('audiobooks');
const tide = await page.evaluate(() => window.__cozyshelvesWeb.library.listen.state().books[0]);
check('an audiobook with its length', tide.title === 'The Long Tide' && Math.abs(tide.duration - 120) < 3 && tide.trackCount === 2, tide);
await panel('audiobooks', { id: tide.id });
await page.evaluate((id) => window.__cozyshelvesAudiobookPlayer.open(id), tide.id);
await page.waitForFunction(() => window.__cozyshelvesAudiobookPlayer.state.playing && window.__cozyshelvesAudiobookPlayer.state.position > 1, null, { timeout: 10000 });
await page.evaluate(() => window.__cozyshelvesAudiobookPlayer.seek(75));
await wait(1500);
await both('audiobook');
await page.evaluate(() => window.__cozyshelvesAudiobookPlayer.addBookmark('the pier'));
await page.evaluate(() => window.__cozyshelvesAudiobookPlayer.stop());
await wait(7500);
const at = await page.evaluate((b) => window.__cozyshelvesWeb.library.orbit.json(`v1/audiobooks/${b}/playback-state`), tide.book);
check('BookOrbit knows where it stopped', at && at.percentage > 60 && at.percentage < 68, at);
check('and the bookmark', (await page.evaluate((b) => window.__cozyshelvesWeb.library.orbit.json(`v1/audiobooks/${b}/bookmarks`), tide.book)).some((m) => m.title === 'the pier' && Math.abs(m.positionMs - 76000) < 4000));
await page.evaluate((id) => window.__cozyshelvesAudiobookPlayer.open(id), tide.id);
await wait(2000);
check('and goes on there', await page.evaluate(() => { const s = window.__cozyshelvesAudiobookPlayer.state; return s.track === 1 && s.position > 70; }), await page.evaluate(() => { const { book, ...s } = window.__cozyshelvesAudiobookPlayer.state; return s; }));
await page.evaluate(() => window.__cozyshelvesAudiobookPlayer.stop());

}
if (!SET || SET === 'read') {
// newspapers
const own = (await invoke('feeds:list')).feeds.find((f) => /site\.test/.test(f.url)) || await invoke('feeds:add', 'http://site.test/feed.xml', 'welt', 'en');
await panel('news'); await wait(4000);
await both('news');
check('the papers are there', /The harbor bell rings|News|Newspaper/i.test(await text()));
const art = await page.evaluate((id) => window.api.feeds.article('http://site.test/story.html?0', id), own.id);
check('an article with a picture', await page.evaluate(async (html) => { const d = document.createElement('div'); d.innerHTML = html; const i = d.querySelector('img'); i.loading = 'eager'; await i.decode(); return i.naturalWidth === 600; }, art.content).catch((e) => String(e)) === true, art.content?.slice(-300));

// podcasts
await invoke('podcasts:subscribe', 'http://site.test/talk.xml', {});
await panel('podcasts'); await wait(1500);
await both('podcasts');
check('podcasts', /Harbor Talk|Podcast/.test(await text()));

}
if (!SET || SET === 'watch') {
// films, the online library, web pages
await panel('mediathek'); await wait(4000);
await both('films');
check('films without a folder to download to', !/Downloads/.test(await text()));
await panel('catalog'); await wait(2500);
await both('library');
check('the online library', /Gutenberg/.test(await text()));
await panel('browser', { url: 'http://site.test/story.html' }); await wait(3500);
await both('web');
check('a web page to read', /quiet again/.test(await text()), (await text()).slice(0, 300));

}
if (!SET || SET === 'find') {
// search inside the books, and the book at that place
await invoke('fulltext:start');
for (let i = 0; i < 40 && (await invoke('fulltext:status')).waiting; i++) await wait(1000);
await panel('search', { q: 'lamp river' });
await page.fill('.fts-input, .panel input', 'lamp river'); await wait(2000);
await both('search');
const hit = page.locator('.fts-hit').first();
check('hits', await hit.count() === 1);
await hit.click();
await page.waitForFunction(() => /\/read\/\d+\/\d+/.test(document.querySelector('.bo-reader iframe')?.src || ''), null, { timeout: 15000 });
check('the book opens there', /cfi=epubcfi/.test(await page.evaluate(() => document.querySelector('.bo-reader iframe').src)));
await wait(5000); await shot('hit');
await page.evaluate(() => window.__app.closeAllPanels()); await wait(5500);

// music and pictures of one's own
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate(() => { window.__picked = window.api.files.pickFolder('Choose music folder'); })]);
await chooser.setFiles(['orbit/dev/site/one.mp3']);
check('own music', await page.evaluate(async () => { const f = await window.__picked, l = await window.api.files.list(f); return l.length === 1 && l[0].name === 'one.mp3' && (await (await fetch(l[0].url)).blob()).size > 100000; }));
await panel('records'); await both('records');
await panel('settings', { section: 'general' }); await shot('settings');

}
check('no errors in the page', !problems.length, problems);
console.log(ok, 'ok,', bad, 'failed');
await browser.close();
process.exit(bad ? 1 : 0);
