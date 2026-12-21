// Which shelf a BookOrbit book stands on. A book you're reading stands under Currently Reading; the others in a section
// (by genre, or by collection), on the shelf of their reading status. No browser APIs: orbit/test calls this directly.
export const READING = 'Currently Reading', LEFT_OVER = 'General';
export const STATUS_SHELF = { want_to_read: 'Want to Read', read: 'Read', skimmed: 'Read', on_hold: 'Paused', abandoned: 'Did Not Finish' };
const NOW = new Set(['reading', 'rereading']);

/** First match wins, top to bottom. "A+B" needs both. A book's tags are looked at first, then its genres. */
export const GENRES = [
  ['Comics Graphic Novels & Manga', 'Comics & Manga'], ['Comics & Graphic Novels', 'Comics & Manga'], ['Graphic Novels', 'Comics & Manga'],
  ['Comics', 'Comics & Manga'], ['Manga', 'Comics & Manga'], ['Superheroes', 'Comics & Manga'],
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

/** The section by the rules of sections.json ({ titles, series, tags }), then by GENRES. */
export function sectionOf(card, rules = {}) {
  const own = starts(rules.titles, card.title) || (card.seriesName && starts(rules.series, card.seriesName));
  if (own) return own;
  const list = [...(Array.isArray(rules.tags) ? rules.tags : []), ...GENRES];
  const by = (words) => {
    const have = new Set((words || []).map(low));
    return list.find(([tag]) => have.has(low(tag)) || (/.\+./.test(tag) && String(tag).split('+').every((t) => have.has(low(t)))))?.[1];
  };
  return by(card.tags) || by(card.genres) || LEFT_OVER;
}

/** { section, shelf }: shelf is null for a book that is being read. */
export function placeOf(card, { rules, collection } = {}) {
  const status = card.readStatus?.status || 'unread';
  if (NOW.has(status)) return { section: READING, shelf: null };
  return { section: collection || sectionOf(card, rules), shelf: STATUS_SHELF[status] || 'Unread' };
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
function day(date) {
  const m = /^(\d{4})-(\d\d)-(\d\d)(T00:00:00(\.0+)?Z)?$/.exec(date || '');
  return m ? new Date(+m[1], m[2] - 1, +m[3], 12).getTime() : Date.parse(date);
}

/** Read or not, for the app's own rules (electron/library/reading-log.js): BookOrbit's status decides. */
export function readMarks(card) {
  const s = card.readStatus;
  if (!s || !['read', 'skimmed'].includes(s.status)) return { finishedAt: undefined, readMark: false };
  return { finishedAt: day(s.finishedAt) || Date.parse(s.updatedAt) || 1, readMark: undefined };
}
