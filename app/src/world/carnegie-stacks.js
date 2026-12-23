// Where the books stand in the Carnegie library: as there, adult fiction and nonfiction in free rows of double shelves on
// the main floor (in the west half of the reading room of 1916, and in the wing when there are more), children's books in the Children's Department on the lower floor, young adult books and comics on the
// second floor. Photographs show the rows and their arched walnut ends; which section stands in which row is not known,
// so they follow each other as in most libraries: fiction first, then poetry, nonfiction and history.
import { LOWER, SIDE, UPPER } from './carnegie-lot.js';

export const PITCH = 1.26, HALF = 0.18;          // from case to case along a row; from the middle of a row to a case's middle
/** The low rows on the other floors: their boards are those of a tall case (furniture.js SHELF_LEVELS), this much lower. */
export const LOW = { dy: -0.88, top: 1.125, rows: [0.10, 0.46, 0.82] };
/** The activity room on the lower floor: tall cases along its wall and on both sides of the screen, for the games. */
export const GAME_CASES = [...[-2.05, -3.31, -4.57, -5.83].map((z) => ({ x: -0.14, z, rot: Math.PI / 2 })), { x: 3.98, z: -7.87, rot: 0 }, { x: 6.62, z: -7.87, rot: 0 }]
  .map((c, i) => ({ key: 'games' + i, wall: 'games', floor: LOWER.y, dy: 0, stack: true, row: 'games', ends: [false, false], ...c }));
export const KIT_ROWS = {
  lower: [{ x: -7.4, z: -21.6, n: 3 }, { x: 7.0, z: -21.6, n: 3 }, { x: -7.4, z: -24.6, n: 3 }],
  upper: [{ x: -3.1, z: -13.45, n: 2 }, { x: -6.3, z: -13.45, n: 2 }],
};

/** The cases of one row, both sides, each side from left to right as you face it. */
export function rowSlots(key, x, z, n, wall, y = 0, dy = 0) {
  const at = (i) => +(x + (i - (n - 1) / 2) * PITCH).toFixed(4), all = [...Array(n).keys()], base = { wall, floor: y, dy, stack: true, row: key };
  return [
    { id: key + 'a', wall, slots: all.map((i) => ({ ...base, key: `${key}a${i}`, x: at(i), z: z + HALF, rot: 0, ends: [i === 0, i === n - 1] })) },
    { id: key + 'b', wall, slots: [...all].reverse().map((i) => ({ ...base, key: `${key}b${i}`, x: at(i), z: z - HALF, rot: Math.PI, ends: [false, false] })) },
  ];
}
const laidOut = (floor) => floor === 'games' ? [{ id: 'gamesa', wall: 'games', slots: GAME_CASES.slice(0, 4) }, { id: 'gamesb', wall: 'games', slots: GAME_CASES.slice(4, 5) }, { id: 'gamesc', wall: 'games', slots: GAME_CASES.slice(5) }] : KIT_ROWS[floor].flatMap((r, i) => rowSlots(floor + i, r.x, r.z, r.n, floor, floor === 'lower' ? LOWER.y : UPPER.y, LOW.dy));
/** The cases of the other floors where they stand: those floors are mirrored with the stairs (carnegie-lot.js SIDE). Each
 *  side of a row is still read from left to right as you face it, each case keeps its ends on the same sides. */
export const kitSlots = (floor) => SIDE > 0 ? laidOut(floor) : laidOut(floor).map((w) => ({ ...w, slots: w.slots.map((sl) => ({ ...sl, x: -sl.x, rot: -sl.rot, ends: sl.ends && [sl.ends[1], sl.ends[0]] })).reverse() }));
/** The tall rows in the west half of the reading room, from the windows of the west wall towards the fireplace at the
 *  other end (as in a walk through the room): always there. Those on the lines of the columns end just short of them. */
export const HALL_ROWS = [-3.84, -1.28, 1.28, 3.84].flatMap((z, i) => rowSlots('hall' + i, -6.0, -1.275 + z, 4, 'west'));
const HALL_TWO = HALL_ROWS.filter((w) => /^hall[12]/.test(w.id));      // (for few books: the middle two)
/** The rows of the main floor: those of the reading room, and in the wing as many more on both sides of its middle aisle
 *  as the books need. The wing's come first: the order of the sections starts with fiction, and fiction is out there. */
export const MAIN_ROWS = [HALL_TWO, HALL_ROWS, ...[[1, 3, 3], [2, 2, 2], [2, 3, 2], [2, 3, 3], [2, 4, 3], [2, 4, 4], [3, 4, 3], [3, 4, 4], [3, 5, 5]].map(([rows, left, right]) => {
  const zs = rows === 1 ? [-23.9] : rows === 2 ? [-22.4, -26.0] : [-21.4, -24.4, -27.4];
  return [...[[-1, left], [1, right]].flatMap(([s, n]) => zs.flatMap((z, i) => rowSlots((s < 0 ? 'west' : 'east') + i, s * ((n === 5 ? 3.0 : 3.6) + n * PITCH / 2), z, n, s < 0 ? 'west' : 'east'))), ...HALL_ROWS];
})];
/** Cases that would stay empty go to the sections with the fullest shelves. `plan(section, cases)` plans one again. */
export function spread(plans, room, plan) {
  const out = [...plans], done = new Set(), books = (p) => p.rows.reduce((a, r) => a + r.ids.length, 0);
  for (let spare = room - plans.reduce((a, p) => a + p.cases, 0); spare > 0;) {
    const i = out.map((p, k) => [done.has(k) ? 0 : books(p) / p.rows.length, k]).sort((a, b) => b[0] - a[0])[0];
    if (!i || i[0] < 9) break;
    const next = plan(out[i[1]].dep, out[i[1]].cases + 1);
    if (next.cases === out[i[1]].cases + 1) { out[i[1]] = next; spare--; } else done.add(i[1]);
  }
  return out;
}
/** From one side of a row to the other costs little, to the next row more. */
export const crossing = (a, b) => (a.slice(0, -1) === b.slice(0, -1) ? 0.6 : 1.5);

/** 'lower', 'upper', 'games' (the activity room) or 'main': where a section belongs. */
export function areaOf(name) {
  if (/\bgam(es?|ing)\b|role.?play|\bt?t?rpgs?\b|tabletop|warhammer|dungeons|spiele|\bd ?& ?d\b/i.test(name)) return 'games';
  if (/child|kids|juvenile|picture book|kinder/i.test(name)) return 'lower';
  if (/young adult|teen|jugend|comic|manga|graphic novel/i.test(name)) return 'upper';
  return 'main';
}
const place = (name) => (/^currently/i.test(name) ? 0 : /historical fiction|science fiction/i.test(name) ? 1 : /poetry|poems|drama/i.test(name) ? 2
  : /non-?fiction|biograph|memoir|history|science|religion|philosophy|travel|cook|reference|true crime|politic|sachb/i.test(name) ? 3 : 1);
export const inOrder = (deps) => deps.map((d, i) => [place(d.name), i, d]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
