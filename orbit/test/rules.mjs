// Checks the shelf and place rules of the page: node orbit/test/rules.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const load = async (name) => {
  const src = fileURLToPath(new URL('../../app/src/bookorbit/' + name, import.meta.url));
  const out = await esbuild.build({ entryPoints: [src], bundle: true, write: false, format: 'esm' });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64'));
};
const { sectionOf, placeOf, fileOf, readMarks } = await load('shelves.js');
const { turned, read, ready, newer, pageOf, pageCfi } = await load('places.js');

// shelves
assert.equal(sectionOf({ title: 'A', genres: ['science fiction', 'Fantasy'] }), 'Fantasy');
assert.equal(sectionOf({ title: 'A', genres: ['History', 'Nonfiction'] }), 'History');
assert.equal(sectionOf({ title: 'A', genres: ['Fantasy'], tags: ['Horror'] }), 'Horror', 'tags come first');
assert.equal(sectionOf({ title: 'A', genres: ['Lgbtq+'] }, { tags: [['Lgbtq+', 'Nonfiction']] }), 'Nonfiction', 'a plus at the end is part of the name');
assert.equal(sectionOf({ title: 'The Quiet Sea, Vol. 2', genres: ['Fantasy'] }, { titles: { Sea: ['the quiet sea'] } }), 'Sea', 'your own rules come first');
assert.equal(sectionOf({ title: 'A', seriesName: 'Gull', genres: [] }, { series: { Birds: ['Gull'] } }), 'Birds');
assert.equal(sectionOf({ title: 'A', genres: ['Young Adult', 'Romance'] }), 'Romance');
assert.equal(sectionOf({ title: 'A', genres: ['Young Adult'] }), 'Young Adult');
assert.equal(sectionOf({ title: 'A', genres: ['Juvenile Fiction', 'Young Adult'] }), "Children's");
assert.equal(sectionOf({ title: 'A', tags: ['Teen'] }, { titles: { "Children's & Young Adult": ['A'] } }), 'Young Adult', 'a rule from before the two sections');
assert.equal(sectionOf({ title: 'A', genres: ['Fantasy'] }, {}, 'RPG Books'), 'Gaming', 'a library of games');
assert.equal(sectionOf({ title: 'A', genres: ['Fantasy'] }, {}, 'Books'), 'Fantasy');
assert.equal(sectionOf({ title: 'A' }, { libraries: { Gaming: ['Attic'] } }, 'Attic'), 'Gaming');
assert.deepEqual(placeOf({ title: "The Player's Handbook", readStatus: { status: 'reading' } }, { library: 'Tabletop' }), { section: 'Gaming', shelf: 'Dungeons & Dragons' }, 'a rule book stays with its game');
assert.deepEqual(placeOf({ title: 'A', tags: ['Warhammer'] }, { library: 'Gaming' }), { section: 'Gaming', shelf: 'Warhammer' });
assert.deepEqual(placeOf({ title: 'A' }, { library: 'Gaming' }), { section: 'Gaming', shelf: 'Other Games' });
// in a library of games a book's tag is its game system, and its shelf
assert.deepEqual(placeOf({ title: 'Monster Manual', tags: ['D&D 3.5'] }, { library: 'RPG & Tabletop' }), { section: 'Gaming', shelf: 'D&D 3.5' });
assert.deepEqual(placeOf({ title: 'Core Rulebook', tags: ['Pathfinder 1e'] }, { library: 'Tabletop' }), { section: 'Gaming', shelf: 'Pathfinder 1e' });
// a game book in another library still goes by its title, not by any tag it has
assert.deepEqual(placeOf({ title: "The Player's Handbook", tags: ['Fantasy'] }, { rules: { tags: [['Fantasy', 'Gaming']] } }), { section: 'Gaming', shelf: 'Dungeons & Dragons' });
assert.equal(sectionOf({ title: 'A' }), 'General');
assert.deepEqual(placeOf({ title: 'A', genres: ['Horror'], readStatus: { status: 'rereading' } }), { section: 'Currently Reading', shelf: null });
assert.deepEqual(placeOf({ title: 'A', genres: ['Horror'], readStatus: null }), { section: 'Horror', shelf: 'Unread' });
assert.deepEqual(placeOf({ title: 'A', readStatus: { status: 'want_to_read' } }, { collection: 'Beach' }), { section: 'Beach', shelf: 'Want to Read' });
const f = (id, format, role = 'content') => ({ id, format, role, sizeBytes: 5 });
assert.equal(fileOf({ files: [f(1, 'm4b', 'primary'), f(2, 'pdf'), f(3, 'EPUB'), f(4, 'opf', 'metadata')] }).id, 3);
assert.equal(fileOf({ files: [f(1, 'epub'), f(2, 'pdf', 'primary')] }).id, 2, 'the main file wins');
assert.equal(fileOf({ files: [f(1, 'm4b'), f(2, 'epub', 'supplement')] }), null);
assert.deepEqual(fileOf({ files: [f(1, 'cbr')] }), { id: 1, kind: 'cbr', format: 'cbz', size: 5 });
assert.equal(readMarks({ readStatus: { status: 'read', finishedAt: '2026-01-02' } }).finishedAt, new Date(2026, 0, 2, 12).getTime());
assert.equal(readMarks({ readStatus: { status: 'rereading' } }).readMark, false);

// places
const at = (progress) => ({ progress, location: `epubcfi(/6/4!/4/${Math.round(progress * 1000)})` });
const turn = (n, was, now, more = {}) => turned(n, { was, now, location: at(now).location, ...more });
let n = { sec: 0, arrived: true };
assert.equal(turn(n, 0.2, 0.204), false, 'opening is no reading');
assert.equal(ready(n, 'epub'), null);
assert.equal(turn(n, 0.204, 0.21), true);
assert.deepEqual(ready(n, 'epub'), { progress: 0.21, cfi: at(0.21).location, page: null, seconds: 0, finish: true });
turn(n, 0.21, 0.6);
assert.equal(ready(n, 'epub'), null, 'a look ahead waits');
turn(n, 0.6, 0.61); turn(n, 0.61, 0.62); read(n, 30);
assert.equal(ready(n, 'epub'), null);
read(n, 40);
assert.equal(ready(n, 'epub').progress, 0.62, 'read on from there: it was meant');
turn(n, 0.62, 0.64); assert.equal(ready(n, 'epub').finish, false, 'too little after a jump to finish a book');
n = {}; turn(n, 0.6, 1); read(n, 600); turn(n, 1, 0.99);
assert.equal(ready(n, 'epub'), null, 'resting on the last page after a skip counts for nothing');
n = {}; turn(n, 0.1, 0.2, { pages: 20 }); assert.ok(ready(n, 'cbz'), 'two pages of a short comic are no jump');
assert.equal(pageOf(pageCfi(7)), 7); assert.equal(pageOf('epubcfi(/6/14!/4/2)'), 7); assert.equal(pageOf(null), null);
assert.equal(newer({ progress: 0.3, at: 5, cfi: 'epubcfi(/6/2)' }, { progress: 0.1, at: 9 }, 'epub'), null, 'read here since');
assert.equal(newer({ progress: 0.3, at: 9, cfi: 'epubcfi(/6/2)' }, { progress: 0.1, at: 5 }, 'epub'), 'epubcfi(/6/2)');
assert.deepEqual(newer({ progress: 0.3, at: 9, cfi: null }, {}, 'epub'), { fraction: 0.3 });
assert.equal(newer({ progress: 0.3, at: 9, page: 5 }, {}, 'pdf'), 'epubcfi(/6/10)');
assert.equal(newer({ progress: 0, at: 9 }, { progress: 0.4 }, 'epub'), null);
for (const at of ['2027-01-01T00:00:00.000Z', '2027-01-01']) { const d = new Date(readMarks({ readStatus: { status: 'read', finishedAt: at } }).finishedAt); assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate()], [2027, 0, 1]); }
{ // marked read on the day it was finished: at the time of marking (two books of one day keep their order); another day: noon
  const marked = new Date(2027, 0, 1, 15, 30).getTime(), later = new Date(2027, 0, 3, 9).getTime();
  assert.equal(readMarks({ readStatus: { status: 'read', finishedAt: '2027-01-01', updatedAt: new Date(marked).toISOString() } }).finishedAt, marked);
  assert.equal(readMarks({ readStatus: { status: 'read', finishedAt: '2027-01-01', updatedAt: new Date(later).toISOString() } }).finishedAt, new Date(2027, 0, 1, 12).getTime());
  // (a server that dates by UTC: marked late in the evening here, or early in the morning, the day there counts too)
  const west = new Date(Date.UTC(2027, 0, 1, 12)).getTimezoneOffset() > 0, utc = new Date(Date.UTC(2027, 0, west ? 2 : 1, west ? 0 : 23, 30)), there = utc.toISOString().slice(0, 10);
  assert.equal(readMarks({ readStatus: { status: 'read', finishedAt: there, updatedAt: utc.toISOString() } }).finishedAt, utc.getTime());
}
console.log('rules ok');
