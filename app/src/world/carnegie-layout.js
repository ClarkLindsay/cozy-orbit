// The reading room of 1916 of the Marion Carnegie Library, as data for world.js (layout.js uses it in place of its own
// hall when that building is chosen). Taken from photographs: the entrance in the middle of the long front with three
// tall windows on each side, a fireplace in each end wall with small high windows beside it, dark walnut, cream walls.
// The plan keeps the size of the hall it replaces; the seats, desks and places keep their names, so menus, saved
// places and the cat work in both buildings.
import { SIGN_POST, LOT_GROUND } from './carnegie-lot.js';

/** The middle of the front: the glazed doors (bays 1 to 3) between side lights, under a transom. */
export const PORTAL = { x0: -1.55, x1: 1.55, y0: 0.45, y1: 3.3, bays: 5, transom: 1.95, door: [1, 3] };
export const FRONT_WINDOWS = { at: [-7.42, -5.68, -3.94, 3.94, 5.68, 7.42], w: 1.2, h: 2.8, y0: 1.3 };
export const END_WINDOWS = { at: [-4.65, -2.75, 2.75, 4.65], w: 1.0, h: 1.25, y0: 2.0 };
/** How far the entrance bay stands in front of the facade, and its half width. */
export const BAY = { half: 3.0, out: 0.4 };
export const DOOR_RED = '#7d2f27';

export function buildCarnegieHall(L, { HALL, PASSAGE, CASING_W, GLASS_DOOR: D, wallX, wallZ, wainscot, place }) {
  const { x0, x1, z0, z1, h, wall: t } = HALL, P = PORTAL;
  L.floors.push({ x: 0, z: 0, w: x1 - x0, d: z1 - z0, mat: 'floor' });
  L.ceilings.push({ x: 0, z: 0, w: x1 - x0, d: z1 - z0, y: h, mat: 'ceiling' });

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
  place(L, 'glazing', 0, z1, Math.PI, { w: P.x1 - P.x0, h: P.y1 - P.y0, bays: P.bays, transom: P.transom, reveal: t, open: P.door, floor: -P.y0, frame: DOOR_RED }, { y: P.y0 });
  L.openings.push({ kind: 'glassfront', x: 0, z: z1, w: P.x1 - P.x0, h: P.y1 - P.y0, y0: P.y0, dir: [0, 0, 1] });
  place(L, 'glassdoor', 0, z1, Math.PI, { w: D.x1 - D.x0, h: D.h, reveal: t, frame: DOOR_RED }, { y: 0 });
  L.colliders.push({ min: [D.x0, 0, z1 - 0.06], max: [D.x1, D.h, z1 + t + 0.06], door: true });
  // the entrance bay outside, both sides of the door
  for (const s of [-1, 1]) L.colliders.push({ min: [s < 0 ? -BAY.half : P.x1, 0, z1 + t], max: [s < 0 ? P.x0 : BAY.half, 5, z1 + t + BAY.out + 0.2] });
  L.colliders.push({ min: [SIGN_POST.x - 1.05, LOT_GROUND, SIGN_POST.z - 0.1], max: [SIGN_POST.x + 1.05, 1, SIGN_POST.z + 0.1] });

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

  // --- boxed beams, pilasters, the casing of the entrance, the lettering (one piece) and the bowl lamps -----
  for (const z of [-3.2, 0, 3.2]) L.placements.push({ kind: 'beam', x: 0, z, rot: 0, opts: { len: x1 - x0 + t * 2, w: 0.34, h: 0.36 }, meta: { y: h - 0.2 } });
  place(L, 'carnegietrim', 0, 0, 0, { HALL });
  for (const x of [-5.4, 5.4]) place(L, 'pendant', x, 1.6, 0, { r: 0.46, h: 0.3, drop: h - 3.7 - 0.15 }, { y: 3.7 });
  place(L, 'pendant', 1.35, -1.75, 0, { r: 0.42, h: 0.28, drop: h - 3.3 - 0.14 }, { y: 3.3 });

  // --- the fireplace in the west, with the film screen in front of its chimney breast ------------------------
  place(L, 'fireplace', x0 + 0.33, 0, Math.PI / 2, { w: 2.5, ceiling: h });
  place(L, 'clock', x0 + 0.52, 0, Math.PI / 2, {}, { y: 1.85 });      // on the mantel, in front of the mirror
  place(L, 'armchair', x0 + 2.3, 1.45, -Math.PI / 2 - 0.3, { color: '#7a4a30', material: 'leather', wood: 'walnut' }, { seat: 'fireplace', label: { de: 'Sessel am Kamin', en: 'Armchair by the fire' }, group: 'hall', cat: true });
  place(L, 'armchair', x0 + 2.3, -1.45, -Math.PI / 2 + 0.3, { color: '#8d7a52', material: 'fabric', wood: 'walnut', seed: 3 }, { seat: 'fireplace2', label: { de: 'Zweiter Kaminsessel', en: 'Second fireside chair' }, group: 'hall' });
  place(L, 'sidetable', x0 + 2.25, 0, 0, { r: 0.34, h: 0.42, wood: 'walnut' }, { surface: true, id: 'firetable' });
  place(L, 'candle', x0 + 2.25, 0.08, 0, {}, { y: 0.42 });
  place(L, 'sidetable', x0 + 4.6, 1.72, 0, { r: 0.26, h: 0.58, wood: 'walnut' }, { surface: true, id: 'sofatable' });
  place(L, 'tablelamp', x0 + 4.6, 1.72, 0, {}, { y: 0.58 });
  place(L, 'sofa', x0 + 4.6, 0, -Math.PI / 2, { color: '#4d5a45', seats: 3, seed: 4 }, { seat: 'sofa', label: { de: 'Sofa vor dem Kamin', en: 'Sofa facing the fire' }, group: 'hall', cat: true });
  place(L, 'floorlamp', x0 + 0.95, 2.1, 0);
  place(L, 'floorlamp', x0 + 0.95, -2.1, 0);
  place(L, 'plant', x0 + 0.72, 3.7, 0, { kind: 'ficus', seed: 2 });
  place(L, 'plant', x0 + 0.7, z0 + 0.7, 0, { kind: 'fern', seed: 5 });
  place(L, 'screen', x0 + 0.55, 0, Math.PI / 2, {}, { y: 0 });
  place(L, 'projector', x0 + 6.2, 0, -Math.PI / 2, {}, { interact: 'mediathek', label: { de: 'Beamer (Mediathek)', en: 'Projector (media library)' }, group: 'hall', standAt: [x0 + 7.4, 0.2, 0] });

  // --- the back wall: music, radio, encyclopedia, e-reader, easel (the audiobooks: layout.js) -----------------
  const sbZ = z0 + 0.39;
  place(L, 'sideboard', 6.35, sbZ, 0, { w: 2.2, d: 0.46, h: 0.76 }, { surface: true, id: 'musicboard' });
  place(L, 'recordplayer', 5.85, sbZ + 0.02, 0, {}, { y: 0.76, interact: 'records', label: { de: 'Plattenspieler', en: 'Record player' }, group: 'hall', standAt: [5.85, z0 + 1.75, 0] });
  place(L, 'records', 6.95, sbZ, 0, {}, { y: 0.76 });
  place(L, 'candle', 7.3, sbZ + 0.08, 0, {}, { y: 0.76 });
  place(L, 'sidetable', -7.0, z0 + 1.15, 0, { r: 0.28, h: 0.6, wood: 'walnut' }, { surface: true });
  place(L, 'radio', -7.0, z0 + 1.15, 0.45, {}, { y: 0.6, interact: 'podcasts', label: { de: 'Radio (Podcasts)', en: 'Radio (podcasts)' }, group: 'hall', standAt: [-6.3, z0 + 2.2, 0] });
  place(L, 'lectern', -3.25, z0 + 0.75, 0, {}, { interact: 'wiki', label: { de: 'Lexikon (Wikipedia)', en: 'Encyclopedia (Wikipedia)' }, group: 'entrance', standAt: [-3.25, z0 + 2.0, 0] });
  place(L, 'ereader', -5.25, z0 + 0.4, 0, {}, { interact: 'browser', label: { de: 'Lesegerät (Lesebrowser)', en: 'E-reader (reading browser)' }, group: 'entrance', standAt: [-5.25, z0 + 1.75, 0] });
  place(L, 'easel', 3.3, z0 + 0.77, 0.1, {}, { interact: 'watercolor', label: { de: 'Staffelei (Aquarell)', en: 'Easel (watercolour)' }, group: 'entrance', standAt: [3.3, z0 + 2.0, 0] });

  // --- the east end: the second fireplace (it stays cold), the computers and the return desk beside it --------
  place(L, 'mantel', x1 - 0.33, 0, -Math.PI / 2, { w: 2.5, ceiling: h, cold: true });
  place(L, 'cardcatalog', x1 - 0.55, -4.62, -Math.PI / 2, {}, { interact: 'catalog', label: { de: 'Online-Katalog (Fernleihe)', en: 'Online catalogue' }, group: 'entrance', standAt: [x1 - 1.9, -4.4, 0] });
  place(L, 'desk', x1 - 0.85, -2.75, Math.PI / 2, { w: 2.2, d: 0.75, wood: 'walnut' }, { surface: true });
  place(L, 'computer', x1 - 0.85, -3.3, -Math.PI / 2, {}, { y: 0.78, interact: 'computer', label: { de: 'Computer 1', en: 'Computer 1' }, group: 'entrance', standAt: [x1 - 2.1, -3.3, 0] });
  place(L, 'computer', x1 - 0.85, -2.2, -Math.PI / 2, {}, { y: 0.78, interact: 'computer', label: { de: 'Computer 2', en: 'Computer 2' }, group: 'entrance', standAt: [x1 - 2.1, -2.2, 0] });
  place(L, 'bankerlamp', x1 - 0.85, -2.75, -Math.PI / 2, {}, { y: 0.78 });
  place(L, 'returncounter', x1 - 1.05, 2.45, -Math.PI / 2, {}, { interact: 'return', label: { de: 'Rückgabe-Theke', en: 'Return desk' }, group: 'entrance', standAt: [x1 - 2.5, 2.45, 0] });
  place(L, 'newsrack', x1 - 0.45, 4.15, -Math.PI / 2, {}, { interact: 'news', label: { de: 'Zeitungsständer', en: 'Newspaper rack' }, group: 'entrance', standAt: [x1 - 1.9, 4.15, 0] });

  // --- the reading table, the chess table, benches under the front windows -------------------------------------
  place(L, 'table', 1.6, -2.4, 0, { w: 2.5, d: 1.15, wood: 'walnut' }, { surface: true, id: 'table1' });
  place(L, 'bankerlamp', 1.6, -2.4, 0, {}, { y: 0.76 });
  for (const [dx, dz, rot, s, n] of [[-0.75, 0.85, Math.PI, 'a', 1], [0.75, 0.85, Math.PI, 'b', 2], [-0.75, -0.85, 0, 'c', 3], [0.75, -0.85, 0, 'd', 4]])
    place(L, 'chair', 1.6 + dx, -2.4 + dz, rot, { wood: 'walnut', cushion: '#4d5a45' }, { seat: 'table1' + s, label: { de: 'Lesetisch · Stuhl ' + n, en: 'Reading table · chair ' + n }, group: 'hall', table: 'table1' });
  const chessX = -2.95;
  place(L, 'sidetable', chessX, z1 - 1.5, 0, { r: 0.42, h: 0.7, wood: 'walnut' }, { surface: true, id: 'chesstable' });
  place(L, 'chessboardprop', chessX, z1 - 1.5, 0.15, {}, { y: 0.7, interact: 'chess', label: { de: 'Schachtisch', en: 'Chess table' }, group: 'hall', standAt: [chessX, z1 - 2.7, 0] });
  place(L, 'chair', chessX, z1 - 0.78, Math.PI, { wood: 'walnut', cushion: '#4d5a45' }, { seat: 'chess1', label: { de: 'Schachtisch am Fenster', en: 'Chess table by the window' }, group: 'hall', table: 'chesstable' });
  place(L, 'chair', chessX, z1 - 2.22, 0, { wood: 'walnut', cushion: '#4d5a45' }, { seat: 'chess2', label: { de: 'Schachtisch (gegenüber)', en: 'Chess table (opposite)' }, group: 'hall', table: 'chesstable' });
  place(L, 'plant', 2.95, z1 - 0.75, 0, { kind: 'ficus', seed: 17 });
  const benchZ = z1 - 0.33;
  place(L, 'windowbench', -5.75, benchZ, 0, { w: 3.3, d: 0.62, cushion: '#55644c', seed: 3 }, { seat: 'windowseat', label: { de: 'Fensterbank (West)', en: 'Window seat (west)' }, group: 'hall', cat: true });
  place(L, 'windowbench', 5.45, benchZ, 0, { w: 3.0, d: 0.62, cushion: '#8a6a3c', seed: 7 }, { seat: 'windowseat2', label: { de: 'Fensterbank (Ost)', en: 'Window seat (east)' }, group: 'hall' });

  // --- wall lights and pictures ---------------------------------------------------------------------------------
  for (const x of [-4.55, 4.55]) place(L, 'sconce', x, z0 + 0.04, 0, {}, { y: 2.8 });
  for (const s of [-1, 1]) place(L, 'sconce', x1 - 0.04, s * 1.75, -Math.PI / 2, {}, { y: 2.6 });
  const gallery = [
    [-6.4, z0 + 0.05, 0, 1.4, 1.05, 2.45, 0],
    [6.4, z0 + 0.05, 0, 1.4, 1.05, 2.3, 1],
    [x1 - 0.05, -3.7, -Math.PI / 2, 0.56, 0.72, 2.6, 2],
    [x1 - 0.05, 3.7, -Math.PI / 2, 0.56, 0.72, 2.6, 3],
    [x0 + 0.05, 3.7, Math.PI / 2, 0.56, 0.72, 2.6, 4],
    [x0 + 0.05, -3.7, Math.PI / 2, 0.56, 0.72, 2.6, 5],
  ];
  for (const [x, z, rot, w, hh, y, slot] of gallery) place(L, 'painting', x, z, rot, { w, h: hh }, { y, slot });

  L.places.push({ id: 'entrance', label: { de: 'Eingang', en: 'Entrance' }, group: 'hall', x: 0, z: z1 - 1.3, yaw: 0.35 });
  L.places.push({ id: 'hall', label: { de: 'Mitte des Lesesaals', en: 'Middle of the reading room' }, group: 'hall', x: 0, z: z0 + 2.7, yaw: Math.PI });
  L.places.push({ id: 'fireside', label: { de: 'Kamin', en: 'Fireplace' }, group: 'hall', x: x0 + 3.9, z: 0, yaw: Math.PI / 2 });
  L.places.push({ id: 'cinema', label: { de: 'Heimkino (Leinwand)', en: 'Home cinema (screen)' }, group: 'hall', x: x0 + 7.3, z: 0.9, yaw: Math.PI / 2 - 0.08 });
  L.places.push({ id: 'window', label: { de: 'Fenster zum Garten', en: 'Front windows' }, group: 'hall', x: 5.68, z: z1 - 1.6, yaw: Math.PI });
}
