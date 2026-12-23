// The town round the Marion Carnegie Library as numbers (outdoor.js, garden.js and carnegie-townscape.js read them when
// that building is chosen): the streets with their kerbs and walks, the neighbours' houses and halls, the trees in the
// yards, the poles with the wires along the streets. Laid out after the map (OpenStreetMap: the streets and most of the
// buildings round the library) and street photographs (what stands there and what it looks like); the blocks the map
// leaves empty are filled with houses of the kind that stand in them. No meshes here. Metres, as the library's grounds
// (carnegie-lot.js): +z is Market Street in front of the library (east), +x north.
// The coordinates taken from the map are © OpenStreetMap contributors and, as a derived database, are available under the
// Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
import { seeded } from '../core/hash.js';

/** The streets: the carriageway [x0, x1, z0, z1], running along x or z. Kerbed ones lie lower, with kerbs and walks of
 *  walk[0] (the lower side) and walk[1] (the higher side) metres; the others are drawn on the ground. In order: the walks
 *  of a street go on across the mouths of the streets after it. */
export const STREETS = [
  { id: 'market', r: [-170, 170, 17.0, 24.0], along: 'x', kerb: true, walk: [2.0, 1.9], line: true },
  { id: 'college', r: [35.8, 43.4, -170, 170], along: 'z', kerb: true, walk: [1.6, 1.6] },
  { id: 'vanburen', r: [-170, 170, -69.5, -62.5], along: 'x', kerb: true, walk: [1.7, 1.7] },
  { id: 'marion', r: [-19.2, -12.2, 24.0, 170], along: 'z', kerb: true, walk: [1.5, 1.5] },
  { id: 'print', r: [43.4, 170, -41.6, -34.6], along: 'x', kerb: true, walk: [1.5, 1.5] },
  { id: 'glyda', r: [-41.3, -34.3, -170, -69.5], along: 'z', kerb: true, walk: [1.5, 1.5] },
  { id: 'thorn', r: [-86.3, -79.3, 24.0, 170], along: 'z' },
  { id: 'slater', r: [-96.5, -89.5, -170, -69.5], along: 'z' },
  { id: 'madison', r: [107.0, 114.0, -170, 170], along: 'z' },
  { id: 'liberty', r: [-170, 170, -122.0, -115.0], along: 'x' },
  { id: 'alley', r: [-79.3, -19.2, 53.8, 57.4], along: 'x', alley: true },
];
const KERBED = STREETS.filter((s) => s.kerb);
/** The carriageway and the walks of a street across its run: [lo, hi] of x for one along z, of z for one along x. */
const across = (s) => (s.along === 'x' ? [s.r[2], s.r[3]] : [s.r[0], s.r[1]]);
const span = (s) => (s.along === 'x' ? [s.r[0], s.r[1]] : [s.r[2], s.r[3]]);
export const corridor = (s) => { const [a, b] = across(s), w = s.walk || [0, 0]; return [a - w[0], b + w[1]]; };

/** [lo, hi] minus the intervals `cuts` ([[a, b], …]): what is left, in pieces. */
function minus([lo, hi], cuts) {
  let out = [[lo, hi]];
  for (const [a, b] of cuts) out = out.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [...(a > p ? [[p, a]] : []), ...(b < q ? [[b, q]] : [])]));
  return out.filter(([p, q]) => q - p > 0.05);
}
/** The streets that cross street `s` at the line c (an x for one along z, a z for one along x): which, and where along s. */
function crossings(s, c, { kerbedOnly = true, corridors = false, before = -1 } = {}) {
  const out = [];
  STREETS.forEach((t, k) => {
    if (t === s || t.along === s.along || (kerbedOnly && !t.kerb)) return;
    const [a, b] = span(t);
    if (c < a || c > b) return;
    out.push(corridors && k < before ? corridor(t) : across(t));
  });
  return out;
}
/** The pieces of the town's streets as they are drawn (carnegie-townscape.js):
 *    roads   [x0, x1, z0, z1, kerbed, street]   the carriageways, each crossing drawn once
 *    kerbs   [x0, x1, z0, z1]                    the kerbstones along the kerbed ones
 *    walks   [x0, x1, z0, z1]                    their walks, ending at the kerb of a street they meet */
export const STREET_PIECES = (() => {
  const roads = [], kerbs = [], walks = [];
  const rect = (s, [p, q], [a, b]) => (s.along === 'x' ? [p, q, a, b] : [a, b, p, q]);
  STREETS.forEach((s, i) => {
    const [a, b] = across(s);
    // the carriageway: what the streets before it leave (their carriageways and, for a street without kerbs, their walks)
    const cuts = STREETS.slice(0, i).filter((t) => t.along !== s.along && (() => { const [p, q] = span(t); return !(b < p || a > q); })()).map((t) => (s.kerb ? across(t) : corridor(t)));
    for (const piece of minus(span(s), cuts)) roads.push([...rect(s, piece, [a, b]), !!s.kerb, s.id]);
    if (!s.kerb) return;
    for (const [side, edge, w] of [[-1, a, s.walk[0]], [1, b, s.walk[1]]]) {
      // the kerb: broken only where a kerbed street comes in
      for (const piece of minus(span(s), crossings(s, edge + side * 0.1))) kerbs.push(rect(s, piece, side < 0 ? [edge - 0.18, edge + 0.0] : [edge, edge + 0.26]));
      // the walk: ends at the kerb of a street coming in, or at the walk of one before it
      const mid = edge + side * w / 2;
      for (const piece of minus(span(s), crossings(s, mid, { corridors: true, before: i }))) walks.push(rect(s, piece, side < 0 ? [edge - w, edge] : [edge, edge + w]));
    }
  });
  return { roads, kerbs, walks };
})();
const inRect = (r, x, z, m = 0) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m;
/** On a kerbed street's carriageway (the ground lies lower there: outdoor.js), with `m` metres to spare. */
export const onKerbedRoad = (x, z, m = 0) => KERBED.some((s) => inRect(s.r, x, z, m));
/** On a walk of the town (not the library's own: carnegie-lot.js). */
export const onTownWalk = (x, z, m = 0) => STREET_PIECES.walks.some((r) => inRect(r, x, z, m));

/** Asphalt beside the neighbours' houses and halls: [x0, x1, z0, z1]. */
export const TOWN_LOTS = [
  [-6.4, 4.0, 25.9, 35.4],      // before the low house across the street from the library
  [5.0, 16.6, 25.9, 34.0],      // the small car park beside it, the flagpole and the memorial at its corner
  [45.2, 54.2, -27.5, 16.5],    // along the civic centre's wall, the cars beside its air conditioners
  [62.0, 92.0, 52.0, 60.0],     // behind the hall on the corner
];
/** Cars on them: [x, z, turn (their front +z at 0), colour index, kind (carnegie-lot.js VEHICLES)]. */
export const TOWN_CARS = [
  [-3.4, 29.6, Math.PI, 2, 'suv'], [1.0, 30.4, Math.PI, 5, 'sedan'], [9.4, 29.8, Math.PI, 3, 'pickup'], [13.6, 29.2, Math.PI + 0.12, 2, 'hatch'],
  [49.6, -22.0, -Math.PI / 2, 4, 'van'], [49.6, -12.5, -Math.PI / 2, 6, 'sedan'], [49.6, 2.0, -Math.PI / 2, 1, 'suv'],
  [70.0, 56.0, Math.PI / 2, 0, 'minivan'], [80.5, 56.0, Math.PI / 2, 7, 'pickup'],
];

/**
 * The buildings: { x0, x1, z0, z1 } their walls, h the height of their eaves above the lawn, roof 'gable' | 'hip' |
 * 'flat', ridge 'x' | 'z' (a gable's ridge runs along), pitch (its rise per metre), wall / roofing (the materials of
 * carnegie-townscape.js), front '+z' | '-z' | '+x' | '-x' (the side with the door, towards the street), porch (its
 * depth), door (its colour), chimney. Those named after the map first, then the houses filling the blocks.
 */
const B = (x0, x1, z0, z1, o) => ({ x0, x1, z0, z1, h: 3.0, roof: 'gable', ridge: x1 - x0 > z1 - z0 ? 'x' : 'z', pitch: 0.5, wall: 'siding-white', roofing: 'shingle-grey', front: '+z', ...o });
const NAMED = [
  // the lodge hall behind the car park on the north side: white ribbed metal over a band of brick, a brick porch with a
  // glass door facing the car park, a flat roof
  B(16.5, 34.0, -51.3, -29.6, { kind: 'lodge', h: 5.0, roof: 'flat', wall: 'metal-white', front: '+z' }),
  // the civic centre across College Street: a tall plain block, a painted band along its side facing the library
  B(57.0, 93.0, -29.0, 18.0, { kind: 'civic', h: 10.5, roof: 'flat', wall: 'civic', front: '-x' }),
  // across Market Street: the low house of grey brick with its white gable and a porch on four columns
  B(-6.9, 4.5, 37.0, 50.0, { kind: 'porch', h: 3.2, ridge: 'z', wall: 'brick-grey', gable: 'siding-white', roofing: 'shingle-grey', front: '-z', porch: 2.4, door: 0x2f5d8a }),
  // the white house of two storeys with grey shutters, its gable to the street
  B(20.0, 28.5, 36.0, 47.0, { h: 5.8, ridge: 'z', pitch: 0.75, wall: 'siding-shutters', roofing: 'shingle-grey', front: '-z', door: 0x3b3f44, chimney: true }),
  // the low commercial building of tan stucco with a red door on the corner of College Street
  B(46.5, 60.5, 29.5, 47.5, { kind: 'shop', h: 3.9, roof: 'flat', wall: 'stucco-tan', front: '-z', door: 0xa3262a }),
  B(63.0, 92.0, 27.0, 51.0, { kind: 'shop', h: 4.6, roof: 'flat', wall: 'brick-brown', front: '-x', door: 0x3b3f44 }),
  // south of the library's car park, across the hedge: a ranch house of red brick and the houses beyond it
  B(-48.0, -39.8, -12.6, 4.0, { h: 2.8, ridge: 'z', pitch: 0.42, wall: 'brick-red', roofing: 'shingle-black', front: '+z', door: 0xf0eee8 }),
  B(-63.0, -50.8, -9.0, 3.0, { h: 2.9, wall: 'siding-cream', roofing: 'shingle-brown', front: '+z', chimney: true }),
  B(-77.8, -67.6, -11.3, 1.9, { h: 5.6, pitch: 0.7, wall: 'siding-grey', front: '+z', porch: 2.0 }),
  B(-105.8, -87.9, -22.5, -2.0, { h: 3.0, roof: 'hip', wall: 'brick-brown', front: '+z' }),
  B(-49.0, -39.6, -60.0, -41.6, { h: 2.8, ridge: 'z', wall: 'siding-blue', roofing: 'shingle-grey', front: '-z' }),
  B(-77.7, -54.3, -57.8, -35.0, { kind: 'apartments', h: 5.8, roof: 'hip', pitch: 0.35, wall: 'brick-red', roofing: 'shingle-black', front: '-z' }),
  // across Market Street beyond Marion Street: a house of two storeys with a brown roof, a white garage
  B(-33.0, -24.0, 35.0, 45.5, { h: 5.6, ridge: 'x', pitch: 0.6, wall: 'siding-cream', roofing: 'shingle-brown', front: '-z', porch: 2.2, chimney: true }),
  B(-43.0, -37.0, 38.5, 45.0, { kind: 'garage', h: 2.6, ridge: 'z', wall: 'siding-white', front: '-z' }),
  B(-72.6, -63.1, 33.0, 50.3, { h: 2.9, ridge: 'z', wall: 'brick-red', roofing: 'shingle-black', front: '-z' }),
  B(-76.8, -60.2, 62.3, 70.7, { h: 3.0, wall: 'siding-grey', front: '-x' }),
  B(-45.2, -30.4, 78.3, 91.3, { h: 3.0, roof: 'hip', wall: 'brick-brown', front: '+x' }),
  B(-69.7, -53.5, 82.0, 95.2, { h: 5.4, wall: 'siding-yellow', roofing: 'shingle-brown', front: '+x', porch: 2.0 }),
  B(-106.3, -96.0, 36.8, 54.3, { h: 3.0, ridge: 'z', wall: 'siding-sage', front: '-x' }),
  B(5.6, 15.1, 58.9, 69.2, { kind: 'garage', h: 2.7, wall: 'siding-white', front: '-z' }),
  // west of Van Buren Street, behind the library
  B(-6.4, 4.4, -88.0, -72.2, { h: 3.0, ridge: 'z', wall: 'siding-white', front: '+z', porch: 1.8 }),
  B(-30.8, -15.0, -95.9, -74.5, { kind: 'apartments', h: 5.6, roof: 'hip', pitch: 0.35, wall: 'brick-brown', roofing: 'shingle-black', front: '+z' }),
  B(-59.0, -45.8, -89.3, -73.9, { h: 3.0, roof: 'hip', wall: 'brick-red', front: '+z' }),
  B(-79.5, -70.0, -92.1, -75.5, { h: 5.4, ridge: 'z', pitch: 0.7, wall: 'siding-blue', front: '+z' }),
  B(1.4, 8.8, -112.2, -95.4, { h: 2.9, ridge: 'z', wall: 'siding-cream', front: '-z' }),
  B(-11.0, -3.2, -112.3, -96.7, { h: 2.9, ridge: 'z', wall: 'siding-grey', front: '-z' }),
  B(12.8, 30.6, -113.5, -92.6, { kind: 'apartments', h: 5.6, roof: 'hip', wall: 'brick-red', front: '+z' }),
  // the museum in the old brick house, the buildings towards the square
  B(70.2, 92.8, -61.1, -40.7, { kind: 'old', h: 6.6, roof: 'hip', pitch: 0.45, wall: 'brick-old', roofing: 'metal-grey', front: '+x' }),
  B(95.9, 123.7, -53.9, -21.8, { kind: 'shop', h: 7.2, roof: 'flat', wall: 'brick-brown', front: '-x' }),
  B(96.4, 122.1, -60.1, -47.1, { kind: 'shop', h: 4.2, roof: 'flat', wall: 'stucco-tan', front: '-x' }),
  B(85.4, 92.8, 56.3, 75.1, { kind: 'shop', h: 7.0, roof: 'flat', wall: 'brick-old', front: '+x' }),
  B(96.8, 103.4, 55.6, 83.0, { kind: 'shop', h: 7.4, roof: 'flat', wall: 'brick-red', front: '+x' }),
  B(47.8, 57.6, 80.4, 98.2, { h: 5.4, ridge: 'z', pitch: 0.7, wall: 'siding-white', front: '-x', porch: 2.0 }),
];

/** Where the library's grounds keep the town away: [x0, x1, z0, z1] (its car parks, lawns and the walkable edge). */
const GROUNDS = [-38.5, 35.6, -62.4, 27.2];
/** The houses filling the blocks: along each street, a lot every 17 … 23 m, the house 6 … 10 m back from the walk,
 *  turned to the street; none where a building stands, on another street, a car park or the library's grounds. */
const FILL = (() => {
  const rnd = seeded(5150), out = [];
  const walls = ['siding-white', 'siding-white', 'siding-cream', 'siding-grey', 'siding-blue', 'siding-yellow', 'siding-sage', 'brick-red', 'brick-red', 'brick-brown'];
  const roofs = ['shingle-grey', 'shingle-grey', 'shingle-black', 'shingle-brown'];
  const clear = (r, m) => !inRect(GROUNDS, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, Math.max(r[1] - r[0], r[3] - r[2]) / 2 + 2)
    && ![...NAMED, ...out].some((b) => r[0] < b.x1 + m && r[1] > b.x0 - m && r[2] < b.z1 + m && r[3] > b.z0 - m)
    && !STREETS.some((s) => { const [a, b] = corridor(s), [p, q] = span(s); const c = s.along === 'x' ? [p, q, a, b] : [a, b, p, q]; return r[0] < c[1] + 1 && r[1] > c[0] - 1 && r[2] < c[3] + 1 && r[3] > c[2] - 1; })
    && !TOWN_LOTS.some((l) => r[0] < l[1] + 1 && r[1] > l[0] - 1 && r[2] < l[3] + 1 && r[3] > l[2] - 1)
    && Math.hypot((r[0] + r[1]) / 2, (r[2] + r[3]) / 2 + 12) < 175;
  for (const s of STREETS) {
    if (s.alley) continue;
    const [a, b] = corridor(s), [p, q] = span(s);
    for (const side of [-1, 1]) {
      const edge = side < 0 ? a : b;
      for (let t = p + rnd() * 8; t < q; t += 17 + rnd() * 6) {
        const wide = 8.5 + rnd() * 5, deep = 8 + rnd() * 4.5, back = 6 + rnd() * 4;
        const n0 = edge + side * back, n1 = n0 + side * deep, lo = Math.min(n0, n1), hi = Math.max(n0, n1);
        const r = s.along === 'x' ? [t, t + wide, lo, hi] : [lo, hi, t, t + wide];
        if (!clear(r, 3)) continue;
        const two = rnd() < 0.35, ranch = !two && rnd() < 0.5;
        const front = s.along === 'x' ? (side < 0 ? '+z' : '-z') : (side < 0 ? '+x' : '-x');
        out.push(B(r[0], r[1], r[2], r[3], {
          h: two ? 5.4 + rnd() * 0.5 : 2.7 + rnd() * 0.4, pitch: two ? 0.55 + rnd() * 0.25 : ranch ? 0.35 + rnd() * 0.1 : 0.5 + rnd() * 0.25,
          roof: !two && rnd() < 0.3 ? 'hip' : 'gable', ridge: rnd() < 0.7 ? (s.along === 'x' ? 'x' : 'z') : (s.along === 'x' ? 'z' : 'x'),
          wall: walls[Math.floor(rnd() * walls.length)], roofing: roofs[Math.floor(rnd() * roofs.length)], front,
          porch: rnd() < 0.35 ? 1.6 + rnd() * 0.8 : 0, chimney: rnd() < 0.4, door: [0xf0eee8, 0x3b3f44, 0x7a1f22, 0x2c3e5c, 0x3b4a3d][Math.floor(rnd() * 5)],
          drive: rnd() < 0.6 ? (rnd() < 0.5 ? -1 : 1) : 0, street: s.id,
        }));
      }
    }
  }
  return out;
})();
export const BUILDINGS = [...NAMED, ...FILL].map((b, i) => ({ ...b, seed: i, door: b.door ?? 0x3b3f44 }));
/** Inside a building of the town (with `m` metres round it). */
export const inBuilding = (x, z, m = 0) => BUILDINGS.some((b) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
/** Under something of the town where no grass grows: a street, a walk, a lot, a building. */
export function townCovered(x, z, m = 0) {
  return STREET_PIECES.roads.some((r) => inRect(r, x, z, m)) || STREET_PIECES.walks.some((r) => inRect(r, x, z, m)) || TOWN_LOTS.some((r) => inRect(r, x, z, m)) || inBuilding(x, z, m)
    || DRIVES.some((r) => inRect(r, x, z, m));
}
/** The concrete drives from the street to the side of a house: [x0, x1, z0, z1]. */
export const DRIVES = BUILDINGS.filter((b) => b.drive).map((b) => {
  const s = STREETS.find((t) => t.id === b.street), [a, c] = corridor(s), w = 3.0;
  if (s.along === 'x') {
    const x = b.drive < 0 ? b.x0 - w / 2 - 0.6 : b.x1 + w / 2 + 0.6, near = b.front === '+z' ? a : c, far = b.front === '+z' ? b.z1 - 2 : b.z0 + 2;
    return [x - w / 2, x + w / 2, Math.min(near, far), Math.max(near, far)];
  }
  const z = b.drive < 0 ? b.z0 - w / 2 - 0.6 : b.z1 + w / 2 + 0.6, near = b.front === '+x' ? a : c, far = b.front === '+x' ? b.x1 - 2 : b.x0 + 2;
  return [Math.min(near, far), Math.max(near, far), z - w / 2, z + w / 2];
}).filter((r) => !inRect(GROUNDS, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, 1) && !BUILDINGS.some((b) => r[0] < b.x1 && r[1] > b.x0 && r[2] < b.z1 && r[3] > b.z0));

/** The wooden poles with the wires: along the far side of Market Street and along the south side of College Street
 *  (as in the street photographs), [x, z]; the wires run from pole to pole in each line. */
export const POLE_LINES = [
  [-150, -112, -74, -36, -2, 31.0, 70, 108, 146].map((x) => [x, 26.6]),
  [[33.2, 12.5], [33.2, -9], [33.2, -44], [33.2, -80], [33.2, -116], [33.2, -152]],
];
/** Cobra-head street lights on some of them: the poles' indices per line. */
export const POLE_LIGHTS = [[1, 3, 5, 7], [1, 3]];

/** Things of the street photographs across the road: the flagpole and the memorial with its two-globe lamp beside the
 *  small car park, the black cast-iron lamp with four globes and the brick planter before the low house. */
export const STREET_THINGS = {
  flag: { x: 15.8, z: 33.0, h: 7.5 },
  memorial: { x: 17.8, z: 30.2 },
  sign: { x: 15.2, z: 29.0 },
  lamp4: { x: 5.2, z: 27.0 },
  planter: { x: 3.2, z: 27.4 },
};

/** The trees of the town: [x, z, kind, size]: in the yards round the houses, along the walks, and as a canopy over the
 *  blocks further out (the town is full of trees; from the street the far ones close the view). The tall pines and the
 *  spruce beyond the back of the library's car park, as in the street photographs. */
export const TOWN_TREES = (() => {
  const rnd = seeded(808), out = [[-30.5, -74.5, 'pine', 1.45], [-24.0, -76.5, 'pine', 1.35], [-17.0, -74.0, 'spruce', 1.15], [-8.0, -75.0, 'beech', 1.0],
    [-19.0, 33.5, 'oak', 1.15], [-9.8, 31.5, 'beech', 0.95], [31.8, 31.0, 'oak', 1.0], [-36.0, 31.2, 'beech', 1.05]];
  const ok = (x, z, gap) => !inRect(GROUNDS, x, z, 1.5) && !townCovered(x, z, 2.2) && !POLE_LINES.flat().some(([px, pz]) => Math.hypot(px - x, pz - z) < 3)
    && out.every(([ox, oz]) => Math.hypot(ox - x, oz - z) > gap);
  const kinds = ['oak', 'beech', 'oak', 'beech', 'birch', 'spruce', 'pine', 'fruit'];
  // round each house: one to three, beside and behind it
  for (const b of BUILDINGS) {
    const n = b.kind && b.kind !== 'garage' ? 1 : 1 + Math.floor(rnd() * 2.6);
    for (let i = 0, tries = 0; i < n && tries < 14; tries++) {
      const a = rnd() * Math.PI * 2, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 3 + rnd() * 6;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!ok(x, z, 6.5)) continue;
      out.push([x, z, kinds[Math.floor(rnd() * kinds.length)], 0.85 + rnd() * 0.45]); i++;
    }
  }
  // the canopy over the blocks further out, thinner near the library
  for (let i = 0; i < 4000 && out.length < 430; i++) {
    const a = rnd() * Math.PI * 2, r = 60 + Math.pow(rnd(), 0.7) * 120, x = Math.cos(a) * r, z = Math.sin(a) * r - 12;
    if (!ok(x, z, 8)) continue;
    out.push([x, z, ['oak', 'beech', 'oak', 'spruce', 'beech', 'pine'][Math.floor(rnd() * 6)], 0.9 + rnd() * 0.45]);
  }
  return out;
})();

/** The poles' height and the wires between them (their ends above the lawn, the sag in the middle of each span):
 *  three on the crossarm, the neutral below it, the telephone cable lower down. [{ a: [x, y, z], b, sag, r }] */
export const POLE_H = 10.5;
export const WIRES = POLE_LINES.flatMap((line) => line.slice(1).flatMap((q, i) => {
  const p = line[i], dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), sx = -dz / len, sz = dx / len, sag = 0.012 * len;
  return [[-1.0, POLE_H - 0.42, 0.011], [0, POLE_H - 0.42, 0.011], [1.0, POLE_H - 0.42, 0.011], [0, POLE_H - 1.9, 0.013], [0.18, POLE_H - 3.6, 0.02]]
    .map(([o, y, r]) => ({ a: [p[0] + sx * o, y, p[1] + sz * o], b: [q[0] + sx * o, y, q[1] + sz * o], sag, r }));
}));
/** A point on a wire, t from 0 (a) to 1 (b): a parabola through its ends, `sag` lower in the middle. */
export const wireAt = (w, t) => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t - 4 * w.sag * t * (1 - t), w.a[2] + (w.b[2] - w.a[2]) * t];
