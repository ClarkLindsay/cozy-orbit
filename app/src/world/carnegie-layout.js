// The reading room of 1916 of the Marion Carnegie Library, as data for world.js (layout.js uses it in place of its own
// hall when that building is chosen), and the furniture of the wing behind it. Taken from photographs (the library's own,
// the tourist board's, the local paper's of March 2026): the entrance in the middle of the long front with three tall
// windows on each side, a fireplace in each end wall with small high windows beside it, walnut beams on square columns,
// bowl lamps, cream walls and a grey-green carpet; the Carnegie Commons with its coffee counter and lettering by one
// fireplace, walnut tables and chairs, navy armchairs, a tall clock and the old card catalogue. A walk through the room
// (2026) shows which end holds what: the fireplace with the Commons on its left and the way to the entrance hall on the
// same side, tall rows of shelves in the other half. The rest of the wing is guessed in the manner of its other floors.
// The rooms have the sizes measured on the map (carnegie-lot.js); the seats, desks and places keep their names, so menus,
// saved places and the cat work in both buildings.
import { CAR, PARKED, SIGN_POST, LOT_GROUND, RAMP, FLAGPOLE, LANDING, ARCH, SIDE } from './carnegie-lot.js';

const NAVY = '#2b3856', MUSTARD = '#c99a3a';
/** Where the beams rest on free columns: four square walnut posts between the middle of the room and its two ends,
 *  as in the photographs of the reading room. */
export const MID = -1.275;                      // (the middle of the reading room along z)
/** The middles of the cross gables on the long sides, of the reading room's and of the wing's, both against the link
 *  (photographs from the air); the fireplaces of the reading room stand in its end walls under them. */
export const GABLES = [-2.4, -23.7], FIRE = GABLES[0];
export const COLUMNS = [[-2.9, MID - 3.84], [2.9, MID - 3.84], [-2.9, MID + 3.84], [2.9, MID + 3.84]];
/** The circulation desk of the main floor and the long table of the public computers in the wing (carnegie-main.js). */
export const DESK = { x0: 4.2, x1: 7.0, z: -19.75 };
export const PCS = { z: -22.15, w: 4.4, d: 0.8, h: 0.76 };

/** The middle of the front: the glazed doors (bays 1 to 3) between side lights, under a transom. */
export const PORTAL = { x0: -1.55, x1: 1.55, y0: 0.45, y1: 3.3, bays: 5, transom: 1.95, door: [1, 3] };
export const FRONT_WINDOWS = { at: [-8.92, -7.18, -5.44, 5.44, 7.18, 8.92], w: 1.2, h: 2.8, y0: 1.3 };
/** The small high windows of the reading room's end walls, two on each side of the fireplace (as in the gabled walls
 *  outside: their round brick heads are drawn there). */
export const END_WINDOWS = { at: [-3.75, -1.95, 1.95, 3.75].map((d) => FIRE + d), w: 1.1, h: 1.5, y0: 2.0 };
/** The windows of the wing's long sides, in their gabled walls as in the reading room's; and those of the link on the side
 *  of the study rooms (the other side has the main door): over the corridor between them and in each room. */
export const WING_WINDOWS = { at: [-3.75, -1.95, 1.95, 3.75].map((d) => GABLES[1] + d), w: 1.1, h: 1.5, y0: 2.0 };
export const LINK_WINDOWS = [-10.25, -13.05, -15.85].map((c) => ({ c, w: 1.1, h: 1.5, y0: 1.1 }));
/** The gabled bay in the middle of the back of the wing, open to it: inner half width, the face of its back wall. */
export const BACK_BAY = { x: 5.1, z0: -33.8 };
/** How far the entrance bay stands in front of the facade, and its half width. */
export const BAY = { half: 3.7, out: 0.6 };
/** The front door of 1916 as in films of it today: frames of the side lights and the transom painted pale gold, the leaves dark. */
export const DOOR_FRAME = '#d6c38e', DOOR_LEAF = '#2f2a25';

export function buildCarnegieHall(L, { HALL, PASSAGE, CASING_W, GLASS_DOOR: D, wallX, wallZ, wainscot, place }) {
  const { x0, x1, z0, z1, h, wall: t } = HALL, P = PORTAL;
  L.floors.push({ x: 0, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, mat: 'floor' });
  L.ceilings.push({ x: 0, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y: h, mat: 'ceiling' });

  const sash = (x, z, rot, dir, W, cols, rows) => {
    place(L, 'glazing', x, z, rot, { sash: true, w: W.w, h: W.h, cols, rows, reveal: t }, { y: W.y0 });
    L.openings.push({ kind: 'window', hall: true, x, z, w: W.w, h: W.h, y0: W.y0, rise: 0, dir });
  };
  // --- the front (+Z): entrance and six windows ---------------------------------------------------------
  const F = FRONT_WINDOWS;
  wallX(L, z1 + t / 2, x0 - t, x1 + t, h, t, [
    ...F.at.map((c) => ({ c, w: F.w, h: F.h, y0: F.y0 })),
    { c: (P.x0 + D.x0) / 2, w: D.x0 - P.x0, h: P.y1 - P.y0, y0: P.y0 },
    { c: 0, w: D.x1 - D.x0, h: P.y1, y0: 0 },
    { c: (D.x1 + P.x1) / 2, w: P.x1 - D.x1, h: P.y1 - P.y0, y0: P.y0 },
  ], 'wallpaper');
  for (const x of F.at) sash(x, z1, Math.PI, [0, 0, 1], F, 4, 7);
  place(L, 'glazing', 0, z1, Math.PI, { w: P.x1 - P.x0, h: P.y1 - P.y0, bays: P.bays, transom: P.transom, reveal: t, open: P.door, floor: -P.y0, frame: DOOR_FRAME }, { y: P.y0 });
  L.openings.push({ kind: 'glassfront', x: 0, z: z1, w: P.x1 - P.x0, h: P.y1 - P.y0, y0: P.y0, dir: [0, 0, 1] });
  place(L, 'glassdoor', 0, z1, Math.PI, { w: D.x1 - D.x0, h: D.h, reveal: t, frame: DOOR_LEAF }, { y: 0 });
  L.colliders.push({ min: [D.x0, 0, z1 - 0.06], max: [D.x1, D.h, z1 + t + 0.06], door: true });
  // the entrance bay outside, both sides of the door
  for (const s of [-1, 1]) L.colliders.push({ min: [s < 0 ? -BAY.half : P.x1, 0, z1 + t], max: [s < 0 ? P.x0 : BAY.half, 5, z1 + t + BAY.out + 0.2] });
  L.colliders.push({ min: [SIGN_POST.x - 1.05, LOT_GROUND, SIGN_POST.z - 0.25], max: [SIGN_POST.x + 1.05, 1, SIGN_POST.z + 0.25] });
  // the railings of the landing before the main door beside its steps and along its ends, the rails of the ramp (both
  // sides, the inner one round its foot), the flagpole's plinth and bench
  {
    const A = RAMP, P = LANDING, y = LOT_GROUND, F = FLAGPOLE, rail = (x0, x1, z0, z1, top) => L.colliders.push({ min: [x0, y, z0], max: [x1, top + 1.0, z1] });
    rail(P.x0, P.x0 + 0.1, P.s1, P.z1, P.y); rail(P.x0, P.x1, P.z1 - 0.1, P.z1, P.y); rail(A.x1, P.x1, P.z0, P.z0 + 0.1, P.y); rail(P.x0, P.x0 + 0.1, P.z0, P.s0, P.y);
    for (const x of [A.x0 + 0.04, A.x1 - 0.04]) L.colliders.push({ min: [x - 0.05, y, A.z1], max: [x + 0.05, P.y + 1.1, A.z0 + 0.02] });
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI / 2, x = A.x0 + (A.r - 0.04) * Math.cos(a), z = A.z1 - (A.r - 0.04) * Math.sin(a); L.colliders.push({ min: [x - 0.14, y, z - 0.14], max: [x + 0.14, y + 1.1, z + 0.14] }); }
    L.colliders.push({ min: [F.x - 0.6, y, F.z - 0.6], max: [F.x + 0.6, y + 1.1, F.z + 0.6] }, { min: [F.x - 0.25, y, F.z - 2.6], max: [F.x + 0.25, y + 0.6, F.z - 0.8] });
  }
  // the parked cars (carnegie-lot.js): along x or along z
  for (const [x, z, rot] of PARKED) { const a = Math.abs(Math.sin(rot)) > 0.5, hx = (a ? CAR.l : CAR.w) / 2, hz = (a ? CAR.w : CAR.l) / 2; L.colliders.push({ min: [x - hx, LOT_GROUND, z - hz], max: [x + hx, LOT_GROUND + 1.5, z + hz] }); }

  // --- the back (-Z) with the way to the shelves, the two end walls ----------------------------------------
  wallX(L, z0 - t / 2, x0 - t, x1 + t, h, t, [{ c: PASSAGE.x, w: PASSAGE.w + 2 * t, h: PASSAGE.h, y0: 0 }], 'wallpaper');
  L.openings.push({ kind: 'arch', x: PASSAGE.x, z: z0, w: PASSAGE.w, h: PASSAGE.h, thick: t, dir: 1 });
  const E = END_WINDOWS, ends = E.at.map((c) => ({ c, w: E.w, h: E.h, y0: E.y0 }));
  wallZ(L, x0 - t / 2, z0 - t, z1 + t, h, t, ends, 'wallpaper');
  wallZ(L, x1 + t / 2, z0 - t, z1 + t, h, t, ends, 'wallpaper');
  for (const z of E.at) { sash(x0, z, Math.PI / 2, [-1, 0, 0], E, 4, 4); sash(x1, z, -Math.PI / 2, [1, 0, 0], E, 4, 4); }

  wainscot(L, 'x', z1, -1, x0, x1, h, [{ c: 0, w: P.x1 - P.x0 + 0.44, y0: 0, margin: 0 }]);
  wainscot(L, 'x', z0, 1, x0, x1, h, [{ c: PASSAGE.x, w: PASSAGE.w + 2 * CASING_W, y0: 0, margin: 0 }]);
  wainscot(L, 'z', x0, 1, z0, z1, h, []);
  wainscot(L, 'z', x1, -1, z0, z1, h, []);

  // --- boxed beams on free columns, pilasters, the casing of the entrance, the lettering, six bowl lamps -------------
  for (const z of [MID - 3.84, MID, MID + 3.84]) L.placements.push({ kind: 'beam', x: 0, z, rot: 0, opts: { len: x1 - x0 + t * 2, w: 0.34, h: 0.36 }, meta: { y: h - 0.2 } });
  place(L, 'carnegietrim', 0, 0, 0, { HALL });
  for (const [x, z] of COLUMNS) L.colliders.push({ min: [x - 0.25, 0, z - 0.25], max: [x + 0.25, h, z + 0.25] });
  for (const x of [-6.55, 0, 6.55]) for (const z of [MID - 1.92, MID + 1.92]) place(L, 'pendant', x, z, 0, { r: 0.42, h: 0.28, drop: h - 3.55 - 0.14 }, { y: 3.55 });

  // --- the east end: the fire with the roller screen in front of its mustard chimney breast, a mustard armchair on
  // each side of it, the Carnegie Commons on its left (its counters: carnegie-main.js), the clock between the small
  // windows there; in the middle of the room two pairs of navy leather armchairs face the stacks of the west half. The
  // projector stands between the columns, the record player and the radio on the counters.
  place(L, 'fireplace', x1 - 0.33, FIRE, -Math.PI / 2, { w: 2.5, ceiling: h });
  place(L, 'clock', x1 - 0.05, FIRE - 2.85, -Math.PI / 2, {}, { y: 2.62 });
  place(L, 'screen', x1 - 0.55, FIRE, -Math.PI / 2, {}, { y: 0 });
  place(L, 'armchair', x1 - 2.05, FIRE + 1.5, Math.PI / 2 + 0.5, { color: MUSTARD, material: 'fabric', wood: 'walnut', seed: 5 }, { seat: 'fireplace', label: { de: 'Sessel am Kamin', en: 'Armchair by the fire' }, group: 'hall', cat: true });
  place(L, 'armchair', x1 - 2.05, FIRE - 1.5, Math.PI / 2 - 0.5, { color: MUSTARD, material: 'fabric', wood: 'walnut', seed: 3 }, { seat: 'fireplace2', label: { de: 'Zweiter Kaminsessel', en: 'Second fireside chair' }, group: 'hall' });
  place(L, 'sidetable', x1 - 2.25, FIRE, 0, { r: 0.32, h: 0.5, wood: 'walnut' }, { surface: true, id: 'firetable' });
  for (const [seat, z, seed, de, en] of [['nook0', -2.15, 8, 'Lederessel (Süd)', 'Leather armchair (south)'], ['nook1', -0.85, 9, 'Lederessel (Süd, innen)', 'Leather armchair (south, inner)'],
    ['nook4', 0.85, 10, 'Lederessel (Nord, innen)', 'Leather armchair (north, inner)'], ['nook5', 2.15, 12, 'Lederessel (Nord)', 'Leather armchair (north)']])
    place(L, 'armchair', 5.25, FIRE + z, -Math.PI / 2, { color: NAVY, wood: 'walnut', seed }, { seat, label: { de, en }, group: 'hall', cat: seat === 'nook1' });
  place(L, 'projector', 3.4, FIRE, Math.PI / 2, {}, { interact: 'mediathek', label: { de: 'Beamer (Mediathek)', en: 'Projector (media library)' }, group: 'hall', standAt: [2.25, FIRE + 0.2, 0] });
  place(L, 'radio', 8.78, -5.63, -Math.PI / 2 - 0.15, {}, { y: 1.05, interact: 'podcasts', label: { de: 'Radio (Podcasts)', en: 'Radio (podcasts)' }, group: 'hall', standAt: [7.65, -5.63, 0] });
  place(L, 'recordplayer', 9.95, -7.17, -Math.PI / 2, {}, { y: 0.94, interact: 'records', label: { de: 'Plattenspieler', en: 'Record player' }, group: 'hall', standAt: [7.95, -7.17, 0] });
  // a chess table by the column near the front windows
  const chess = { x: 3.9, z: 3.4 };
  place(L, 'sidetable', chess.x, chess.z, 0, { r: 0.42, h: 0.7, wood: 'walnut' }, { surface: true, id: 'chesstable' });
  place(L, 'chessboardprop', chess.x, chess.z, 0.15, {}, { y: 0.7, interact: 'chess', label: { de: 'Schachtisch', en: 'Chess table' }, group: 'hall', standAt: [chess.x, chess.z - 1.25, 0] });
  place(L, 'chair', chess.x, chess.z + 0.72, Math.PI, { wood: 'walnut', cushion: '#2f3b57' }, { seat: 'chess1', label: { de: 'Schachtisch am Fenster', en: 'Chess table by the window' }, group: 'hall', table: 'chesstable' });
  place(L, 'chair', chess.x, chess.z - 0.72, 0, { wood: 'walnut', cushion: '#2f3b57' }, { seat: 'chess2', label: { de: 'Schachtisch (gegenüber)', en: 'Chess table (opposite)' }, group: 'hall', table: 'chesstable' });
  place(L, 'plant', x1 - 0.55, z1 - 0.55, 0, { kind: 'ficus', seed: 2 });

  // --- the middle: a long walnut table between the columns, an easel for what is on and the e-books by the door ------
  const tz = MID - 1.92;
  place(L, 'table', 0, tz, 0, { w: 2.5, d: 1.15, wood: 'walnut' }, { surface: true, id: 'table1' });
  for (const [dx, dz, rot, s, n] of [[-0.75, 0.85, Math.PI, 'a', 1], [0.75, 0.85, Math.PI, 'b', 2], [-0.75, -0.85, 0, 'c', 3], [0.75, -0.85, 0, 'd', 4]])
    place(L, 'chair', dx, tz + dz, rot, { wood: 'walnut', cushion: '#2f3b57' }, { seat: 'table1' + s, label: { de: 'Lesetisch · Stuhl ' + n, en: 'Reading table · chair ' + n }, group: 'hall', table: 'table1' });
  place(L, 'easel', 1.7, 3.75, 0, {}, { interact: 'watercolor', label: { de: 'Staffelei (Aquarell)', en: 'Easel (watercolour)' }, group: 'entrance', standAt: [1.7, 4.9, 0] });
  place(L, 'ereader', -1.7, 3.8, 0, {}, { interact: 'browser', label: { de: 'Lesegerät (Lesebrowser)', en: 'E-reader (reading browser)' }, group: 'entrance', standAt: [-1.7, 4.9, 0] });
  // benches under the windows on both sides of the door
  const benchZ = z1 - 0.33;
  place(L, 'windowbench', -5.44, benchZ, 0, { w: 1.5, d: 0.6, cushion: '#2f3b57', seed: 3 }, { seat: 'windowseat', label: { de: 'Bank am Fenster (West)', en: 'Bench by the window (west)' }, group: 'hall', cat: true });
  place(L, 'windowbench', 5.44, benchZ, 0, { w: 1.5, d: 0.6, cushion: '#2f3b57', seed: 7 }, { seat: 'windowseat2', label: { de: 'Bank am Fenster (Ost)', en: 'Bench by the window (east)' }, group: 'hall' });

  // --- the west half: the stacks (the rows: carnegie-stacks.js HALL_ROWS); behind them the second fireplace (cold),
  // along the end wall the old card catalogue, the papers and the dictionary; the tall clock: carnegie-main.js --------
  place(L, 'mantel', x0 + 0.33, FIRE, Math.PI / 2, { w: 2.5, ceiling: h, cold: true });
  place(L, 'cardcatalog', x0 + 0.5, 4.3, Math.PI / 2, {}, { interact: 'catalog', label: { de: 'Online-Katalog (Fernleihe)', en: 'Online catalogue' }, group: 'entrance', standAt: [x0 + 1.85, 4.3, 0] });
  place(L, 'newsrack', x0 + 0.45, -6.85, Math.PI / 2, {}, { interact: 'news', label: { de: 'Zeitungsständer', en: 'Newspaper rack' }, group: 'entrance', standAt: [x0 + 1.9, -6.85, 0] });
  place(L, 'lectern', x0 + 0.55, MID - 2.56, Math.PI / 2, {}, { interact: 'wiki', label: { de: 'Lexikon (Wikipedia)', en: 'Encyclopedia (Wikipedia)' }, group: 'entrance', standAt: [x0 + 1.75, MID - 2.56, 0] });

  // --- pictures ---------------------------------------------------------------------------------------------------------
  const gallery = [
    [-6.0, z0 + 0.05, 0, 1.3, 0.95, 2.45, 0],
    [-8.4, z0 + 0.05, 0, 1.0, 0.8, 2.5, 1],
    [x0 + 0.05, FIRE - 2.85, Math.PI / 2, 0.56, 0.72, 2.6, 2],
    [x1 - 0.05, FIRE + 2.85, -Math.PI / 2, 0.56, 0.72, 2.6, 3],
    [x0 + 0.05, FIRE + 2.85, Math.PI / 2, 0.56, 0.72, 2.6, 4],
    [-4.3, z0 + 0.05, 0, 0.9, 0.7, 2.45, 5],
  ];
  for (const [x, z, rot, w, hh, y, slot] of gallery) place(L, 'painting', x, z, rot, { w, h: hh }, { y, slot });

  L.places.push({ id: 'entrance', label: { de: 'Eingang', en: 'Entrance' }, group: 'hall', x: 0, z: z1 - 1.3, yaw: 0.35 });
  L.places.push({ id: 'hall', label: { de: 'Mitte des Lesesaals', en: 'Middle of the reading room' }, group: 'hall', x: 0, z: MID + 1.0, yaw: 0 });
  L.places.push({ id: 'fireside', label: { de: 'Kamin', en: 'Fireplace' }, group: 'hall', x: 7.1, z: FIRE, yaw: -Math.PI / 2 });
  L.places.push({ id: 'cinema', label: { de: 'Heimkino (Leinwand)', en: 'Home cinema (screen)' }, group: 'hall', x: 1.5, z: FIRE + 0.9, yaw: -Math.PI / 2 + 0.08 });
  L.places.push({ id: 'window', label: { de: 'Fenster zur Market Street', en: 'Windows on Market Street' }, group: 'hall', x: 6.3, z: 4.35, yaw: Math.PI });
}

/** The outer walls of the link between the reading room and the wing: the arched main door on the side of the stairs,
 *  windows on the other (LINK_WINDOWS). */
export function carnegieLinkWalls(L, { HALL, PASSAGE, wallZ, place }) {
  const t = HALL.wall, { z0, z1 } = PASSAGE, s = -SIDE;
  for (const side of [-1, 1]) wallZ(L, side * (HALL.x1 + t / 2), z0 + t, z1 - t, HALL.h, t, side === SIDE ? [{ c: ARCH.c, w: 2 * ARCH.r, y0: 0, h: ARCH.y1 + ARCH.r }] : LINK_WINDOWS);
  for (const W of LINK_WINDOWS) {
    place(L, 'glazing', s * HALL.x1, W.c, -s * Math.PI / 2, { sash: true, w: W.w, h: W.h, cols: 4, rows: 5, reveal: t }, { y: W.y0 });
    L.openings.push({ kind: 'window', hall: true, x: s * HALL.x1, z: W.c, w: W.w, h: W.h, y0: W.y0, rise: 0, dir: [s, 0, 0] });
  }
}

/** The back and the long sides of the wing: four windows in each side (WING_WINDOWS), and in the middle of the back the
 *  gabled bay, open to the room, with the wide window in its end wall. */
export function carnegieWingWalls(L, { ROOM, BACK_WIN, wallX, wallZ, addWindow }) {
  const { x0, x1, z0, h } = ROOM, t = 0.35, B = BACK_BAY, W = WING_WINDOWS, out = { back: [{ c: 0, w: 2 * B.x, h, y0: 0 }] };
  wallX(L, z0 - t / 2, x0 - t, x1 + t, h, t, [{ c: 0, w: 2 * B.x, h, y0: 0 }]);
  L.floors.push({ x: 0, z: (z0 + B.z0) / 2, w: 2 * B.x, d: z0 - B.z0, mat: 'floor' });
  L.ceilings.push({ x: 0, z: (z0 + B.z0) / 2, w: 2 * B.x, d: z0 - B.z0, y: h, mat: 'ceiling' });
  const backWin = addWindow(L, { x: 0, z: B.z0, w: BACK_WIN.w, h: BACK_WIN.h, y0: BACK_WIN.y0, rot: 0, dir: [0, 0, -1], bays: 3, transom: 2.1 });
  wallX(L, B.z0 - t / 2, -B.x - t, B.x + t, h, t, [backWin]);
  for (const s of [-1, 1]) {
    wallZ(L, s * (B.x + t / 2), B.z0 - t, z0 - t, h, t);
    const wins = out[s < 0 ? 'left' : 'right'] = W.at.map((z) => addWindow(L, { x: s * x1, z, w: W.w, h: W.h, y0: W.y0, rot: -s * Math.PI / 2, dir: [s, 0, 0] }));
    wallZ(L, s * (x1 + t / 2), z0 - t, ROOM.z1 + t, h, t, wins);
  }
  return out;                             // (the openings, for the panelling)
}

/** The wing of 1997 on the main floor, around the free rows of books (carnegie-stacks.js): the circulation desk and the
 *  new books by the way in, the public computers on a long table in the middle aisle, a reading table, the magazines and
 *  two armchairs by the big window. Under a lay-in ceiling with flat lights; the desk, the computer table, the ceiling and
 *  the magazine rack are in carnegie-main.js. */
export function dressCarnegieRoom(L, place, ROOM) {
  const { z0 } = ROOM;
  for (const [x, z] of WING_LIGHTS) place(L, 'pendant', x, z, 0, { flat: true, k: 10 }, { y: ROOM.h - 0.015 });
  place(L, 'returncounter', 7.9, DESK.z, Math.PI, {}, { interact: 'return', label: { de: 'Ausleihe (Rückgabe)', en: 'Circulation desk (returns)' }, group: 'entrance', standAt: [7.9, DESK.z - 0.95, 0] });
  place(L, 'displaytable', -5.6, -19.65, 0, { w: 1.8, d: 0.95 }, { surface: true, id: 'displaytable' });
  for (const [x, n] of [[-0.55, 1], [0.55, 2]]) place(L, 'computer', x, PCS.z - 0.05, 0, {}, { y: PCS.h, interact: 'computer', label: { de: 'Computer ' + n, en: 'Computer ' + n }, group: 'entrance', standAt: [x, PCS.z + 1.2, 0] });
  const tz = -26.4;
  place(L, 'table', 0, tz, 0, { w: 2.6, d: 1.2, wood: 'walnut' }, { surface: true, id: 'roomtable' });
  for (const [dx, dz, rot, s, n] of [[-0.78, 0.88, Math.PI, 'a', 1], [0.78, 0.88, Math.PI, 'b', 2], [-0.78, -0.88, 0, 'c', 3], [0.78, -0.88, 0, 'd', 4]])
    place(L, 'chair', dx, tz + dz, rot, { wood: 'walnut', cushion: '#2f3b57' }, { seat: 'room' + s, label: { de: 'Lesetisch im Bücherzimmer · Stuhl ' + n, en: 'Reading table · chair ' + n }, group: 'rooms', table: 'roomtable' });
  // in the bay with the big window: two armchairs and a small table, the sofa facing the window
  place(L, 'armchair', -1.9, -32.5, 0.32, { color: NAVY, material: 'fabric', wood: 'walnut', seed: 11 }, { seat: 'roomchair1', label: { de: 'Sessel am Fenster', en: 'Armchair by the window' }, group: 'rooms', cat: true });
  place(L, 'armchair', 1.9, -32.5, -0.32, { color: NAVY, material: 'fabric', wood: 'walnut', seed: 9 }, { seat: 'roomchair2', label: { de: 'Sessel am Fenster (rechts)', en: 'Armchair by the window (right)' }, group: 'rooms' });
  place(L, 'sidetable', 0, -33.05, 0, { r: 0.3, h: 0.55, wood: 'walnut' }, { surface: true, id: 'roomside' });
  place(L, 'sofa', 0, -30.8, Math.PI, { color: NAVY, seats: 2, seed: 4 }, { seat: 'sofa', label: { de: 'Sofa bei den Zeitschriften', en: 'Sofa by the magazines' }, group: 'rooms', cat: true });
  // two more by the magazines on the back wall beside the bay (the lake house has its reading nooks here; the same seats)
  for (const [n, x, rot, seed] of [[2, 6.55, 0.55, 13], [3, 8.85, -0.55, 15]]) place(L, 'armchair', x, z0 + 1.85, rot, { color: NAVY, material: 'fabric', wood: 'walnut', seed }, { seat: 'nook' + n, label: { de: 'Sessel bei den Zeitschriften', en: 'Armchair by the magazines' }, group: 'rooms' });
  place(L, 'sidetable', 7.7, z0 + 1.45, 0, { r: 0.26, h: 0.5, wood: 'walnut' }, { surface: true, id: 'magside' });
  place(L, 'worldmap', -7.7, z0 + 0.06, 0, { w: 3.6, h: 2.1 }, { y: 1.95, interact: 'worldmap', label: { de: 'Weltkarte', en: 'World map' }, group: 'rooms', standAt: [-7.7, z0 + 2.4, 0], reach: 6 });
  L.places.push({ id: 'worldmap', label: { de: 'Weltkarte', en: 'World map' }, group: 'rooms', x: -7.7, z: z0 + 2.4, yaw: 0 });
  L.places.push({ id: 'books', label: { de: 'Bücherzimmer', en: 'Book room' }, group: 'rooms', x: 0, z: DESK.z, yaw: 0 });
  L.places.push({ id: 'reading', label: { de: 'Lesetisch (Bücherzimmer)', en: 'Reading table (book room)' }, group: 'rooms', x: 0, z: tz + 1.9, yaw: 0 });
}
/** The flat lights of the wing's ceiling that light it (the others only glow: carnegie-main.js), and one in the bay. */
export const WING_LIGHTS = [[0, -19.45], [-5.6, -22.25], [5.6, -22.25], [0, -25.05], [-5.6, -27.85], [5.6, -27.85], [0, -32.35]];
