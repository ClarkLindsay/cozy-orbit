// Which shelf a BookOrbit book stands on. A book you're reading stands under Currently Reading; the others in a section
// (by genre, or by collection), on the shelf of their reading status. No browser APIs: orbit/test calls this directly.
export const READING = 'Currently Reading', LEFT_OVER = 'General', GAMING = 'Gaming';
export const STATUS_SHELF = { want_to_read: 'Want to Read', read: 'Read', skimmed: 'Read', on_hold: 'Paused', abandoned: 'Did Not Finish' };
const NOW = new Set(['reading', 'rereading']);

/** First match wins, top to bottom. "A+B" needs both. A book's tags are looked at first, then its genres. */
export const GENRES = [
  ['Comics Graphic Novels & Manga', 'Comics & Manga'], ['Comics & Graphic Novels', 'Comics & Manga'], ['Graphic Novels', 'Comics & Manga'],
  ['Comics', 'Comics & Manga'], ['Manga', 'Comics & Manga'], ['Superheroes', 'Comics & Manga'],
  ['Role Playing & Fantasy', GAMING], ['Role Playing Games', GAMING], ['Roleplaying Games', GAMING], ['RPG', GAMING], ['TTRPG', GAMING], ['Tabletop Games', GAMING], ['Board Games', GAMING],
  ['Childrens', "Children's & Young Adult"], ["Children's", "Children's & Young Adult"], ['Juvenile Fiction', "Children's & Young Adult"],
  ['Nonfiction+War', 'History'], ['Nonfiction+History', 'History'], ['Nonfiction', 'Nonfiction'], ['Non-fiction', 'Nonfiction'],
  ['Biography', 'Nonfiction'], ['Memoir', 'Nonfiction'], ['Popular Science', 'Nonfiction'], ['Horror', 'Horror'], ['Classics', 'Classics'],
  ['Fantasy', 'Fantasy'], ['Epic Fantasy', 'Fantasy'], ['High Fantasy', 'Fantasy'], ['Urban Fantasy', 'Fantasy'],
  ['Science Fiction', 'Science Fiction'], ['Sci-Fi', 'Science Fiction'], ['Science Fiction & Fantasy', 'Fantasy'], ['Science Fiction Fantasy', 'Fantasy'],
  ['Sci-Fi & Fantasy', 'Fantasy'], ['Mystery', 'Mystery & Thriller'], ['Thrillers', 'Mystery & Thriller'], ['Thriller', 'Mystery & Thriller'],
  ['Crime', 'Mystery & Thriller'], ['Suspense', 'Mystery & Thriller'], ['Romance', 'Romance'], ['Young Adult', "Children's & Young Adult"],
  ['Historical Fiction', 'Historical Fiction'], ['Poetry', 'Poetry'], ['History', 'History'], ['War', 'History'],
];

const low = (s) => String(s || '').trim().toLowerCase();
const starts = (table, text) => Object.keys(table || {}).find((section) => (table[section] || []).some((t) => low(text).startsWith(low(t))));

/** A library of BookOrbit for role-playing and board games: all its books stand together. */
const GAMES = /\bgam(es?|ing)\b|role.?play|\bt?t?rpgs?\b|tabletop|warhammer|dungeons|\bd ?& ?d\b/i;
/** The shelves of that section are the games, not the reading status: rule books are looked things up in. */
const SYSTEMS = [
  [/warhammer|age of sigmar|\b40k\b/i, 'Warhammer'], [/pathfinder/i, 'Pathfinder'], [/starfinder/i, 'Starfinder'], [/call of cthulhu/i, 'Call of Cthulhu'], [/shadowrun/i, 'Shadowrun'], [/cyberpunk/i, 'Cyberpunk'],
  [/vampire: the|werewolf: the|world of darkness/i, 'World of Darkness'], [/\bgurps\b/i, 'GURPS'],
  [/dungeons ?(&|and) ?dragons|\bd ?& ?d\b|player.s handbook|monster manual|dungeon master/i, 'Dungeons & Dragons'], [/board ?games?/i, 'Board Games'],
];
/** The game a book is for: in a library of games, the book's tag (its game system: "D&D 3.5", "Pathfinder 1e"), else
 *  the game its series, title or tags name. */
export function gameOf(card, ofGames = false) {
  const tag = ofGames && (card.tags || []).map((t) => String(t || '').trim()).find(Boolean);
  if (tag) return tag;
  const by = (text) => SYSTEMS.find(([re]) => re.test(text))?.[1];
  return by(`${card.seriesName || ''} | ${card.title || ''}`) || by([...(card.tags || []), ...(card.genres || [])].join(' | ')) || 'Other Games';
}

/** The section by the rules of sections.json ({ titles, series, libraries, tags }), then by GENRES. */
export function sectionOf(card, rules = {}, library = '') {
  const own = starts(rules.titles, card.title) || (card.seriesName && starts(rules.series, card.seriesName));
  if (own) return young(own, card);
  const home = starts(rules.libraries, library) || (GAMES.test(library || '') ? GAMING : null);
  if (home) return home;
  const list = [...(Array.isArray(rules.tags) ? rules.tags : []), ...GENRES];
  const by = (words) => {
    const have = new Set((words || []).map(low));
    return list.find(([tag]) => have.has(low(tag)) || (/.\+./.test(tag) && String(tag).split('+').every((t) => have.has(low(t)))))?.[1];
  };
  return young(by(card.tags) || by(card.genres) || LEFT_OVER, card);
}
/** "Children's & Young Adult" of the rules is two sections: the Carnegie library has a floor for each. */
function young(section, card) {
  if (low(section) !== "children's & young adult") return section;
  const words = [...(card.tags || []), ...(card.genres || [])].map(low), has = (re) => words.some((t) => re.test(t));
  return has(/young adult|teen/) && !has(/^child|juvenile|middle grade|picture book/) ? 'Young Adult' : "Children's";
}

/** { section, shelf }: shelf is null for a book that is being read. */
export function placeOf(card, { rules, collection, library } = {}) {
  const status = card.readStatus?.status || 'unread';
  const section = collection || sectionOf(card, rules, library);
  if (section === GAMING) return { section, shelf: gameOf(card, GAMES.test(library || '')) };
  if (NOW.has(status)) return { section: READING, shelf: null };
  return { section, shelf: STATUS_SHELF[status] || 'Unread' };
}

const FORMATS = { epub: 'epub', kepub: 'epub', pdf: 'pdf', cbz: 'cbz', cbr: 'cbz', cb7: 'cbz', cbx: 'cbz', azw3: 'azw3', mobi: 'mobi', azw: 'mobi', fb2: 'fb2' };
const ORDER = Object.keys(FORMATS);

/** The file to read: the book's main one, else the first that opens here. null for a book that is only an audiobook. */
export function fileOf(card) {
  const can = (card.files || []).map((f) => ({ ...f, format: low(f.format) })).filter((f) => ['primary', 'content'].includes(f.role) && FORMATS[f.format]);
  can.sort((a, b) => (b.role === 'primary') - (a.role === 'primary') || ORDER.indexOf(a.format) - ORDER.indexOf(b.format));
  const f = can[0];
  return f ? { id: f.id, kind: f.format === 'kepub' ? 'epub' : f.format, format: FORMATS[f.format], size: Number(f.sizeBytes) || 0 } : null;
}

/** BookOrbit keeps a day as its midnight in UTC, which is the evening before west of London: noon of that day here. */
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function day(date) {
  const m = /^(\d{4})-(\d\d)-(\d\d)(T00:00:00(\.0+)?Z)?$/.exec(date || '');
  return m ? new Date(+m[1], m[2] - 1, +m[3], 12).getTime() : Date.parse(date);
}

/** Read or not, for the app's own rules (electron/library/reading-log.js): BookOrbit's status decides. */
export function readMarks(card) {
  const s = card.readStatus;
  if (!s || !['read', 'skimmed'].includes(s.status)) return { finishedAt: undefined, readMark: false };
  // (marked read on the day it was finished: the time of marking, so that two books finished the same day keep their order;
  // that day as the clock here has it or as the server's in UTC, which in an evening west of Greenwich is already the next)
  const at = day(s.finishedAt), marked = Date.parse(s.updatedAt);
  const same = at && marked && [ymd(new Date(marked)), new Date(marked).toISOString().slice(0, 10)].includes(ymd(new Date(at)));
  return { finishedAt: same ? marked : at || marked || 1, readMark: undefined };
}
