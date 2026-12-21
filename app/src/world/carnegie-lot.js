// The grounds of the Marion Carnegie Library as numbers (outdoor.js, layout.js, garden.js and the weather read them when
// that building is chosen): how high the ground lies, the front steps, the walk, the pavement and the street in front,
// what is planted and how far you may walk round the house. Laid out after photographs of the front; the sides and the
// back are a guess. No meshes here: carnegie-grounds.js builds them. Metres, +z is the street side.
import { CARNEGIE } from './building.js';

/** The lawn: seven steps below the floors (the lake house stands 10 cm above its garden). */
export const LOT_GROUND = -1.05;
/** The landing before the doors and the flight down from it, `n` risers over n - 1 treads; cheek walls on both sides. */
export const STEPS = { x: 2.3, z0: 7.5, n: 7, run: 0.32, rise: 0.15, cheek: 0.42 };
STEPS.z1 = STEPS.z0 + (STEPS.n - 1) * STEPS.run;
/** What carries you besides the lawn: [x0, x1, z0, z1, height of its top]. */
export const WALK_Y = LOT_GROUND + 0.03, ROAD_Y = LOT_GROUND - 0.12;
export const LOT = {
  walk: [-2.72, 2.72, 7.6, 15.0], pavement: [-150, 150, 15.0, 16.9], road: [-150, 150, 17.0, 24.0], kerb: 0.18,
  middle: 20.5,
};
/** Beds of bark mulch: along the walls and on both sides of the walk by the street ([x0, x1, z0, z1]). */
export const BEDS = [
  [-9.2, -3.2, 5.9, 7.2], [3.2, 9.2, 5.9, 7.2],
  [-7.6, -2.95, 11.6, 14.7], [2.95, 7.6, 11.6, 14.7],
  [-10.3, -8.9, -5.6, 5.4], [8.9, 10.3, -5.6, 5.4],
  [-12.6, -11.4, -23.6, -9.4], [11.4, 12.6, -23.6, -9.4],
  [-11.2, -3.0, -25.3, -24.0], [3.0, 11.2, -25.3, -24.0],
];
const inRect = (r, x, z, m = 0) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m;
export const inBed = (x, z, m = 0) => BEDS.some((b) => inRect(b, x, z, m));
/** On a paved surface of the grounds: 'steps', 'walk', 'pavement' or 'road', else null. */
export function pavedAt(x, z, m = 0) {
  if (!CARNEGIE) return null;
  if (Math.abs(x) <= STEPS.x + STEPS.cheek + m && z > 5.4 && z < STEPS.z1 + m) return 'steps';
  for (const k of ['walk', 'pavement', 'road']) if (inRect(LOT[k], x, z, m)) return k;
  if (z >= 16.8 - m && z <= 24.25 + m && Math.abs(x) < 150) return 'pavement';      // the kerbs
  return null;
}
/** The height of what is built there (the landing, a step, the walk, the street), null on the lawn. */
export function lotHeight(x, z) {
  const k = pavedAt(x, z);
  if (!k) return null;
  if (k === 'steps') return z <= STEPS.z0 ? 0 : -STEPS.rise * Math.ceil((z - STEPS.z0) / STEPS.run - 1e-6);
  return k === 'road' ? ROAD_Y : WALK_Y;
}
/** Under the street the ground lies lower (its surface is drawn on top). */
export const underRoad = (z) => (z > 16.95 && z < 24.05 ? 0.2 : 0);
/** In the house: its rooms up to the middle of their walls. Everywhere else you are outside. */
export function insideLibrary(x, z) {
  const a = Math.abs(x);
  return (a < 8.68 && z > -5.68 && z < 5.45) || (a < 1.88 && z <= -5.6 && z >= -9.4) || (a < 11.18 && z > -23.78 && z < -9.02);
}
/** How far (x, z) lies from the outer walls (0 at them and within). */
export function wallDist(x, z) {
  const a = Math.abs(x), d = (hx, z0, z1) => Math.hypot(Math.max(0, a - hx), Math.max(0, z0 - z, z - z1));
  return Math.min(d(8.85, -5.85, 5.85), d(2.05, -8.85, -5.85), d(11.35, -23.95, -8.85));
}
/** The edge of the grounds beside and behind the house, in place of the lake house's sides (outdoor.js). */
export const LOT_EAST = [[20.5, -32], [22.5, -4], [24.6, 7.4]], LOT_WEST = [[-23.6, 13.4], [-22.2, 7.4], [-21.4, -4], [-20.5, -32]];
/** Trees and shrubs that stand on the grounds: [x, z, kind, size]. The two trees by the street frame the front. */
export const PLANTED = [
  [-12.4, 11.6, 'oak', 0.72], [12.9, 11.2, 'beech', 0.72], [-17.2, -2.5, 'beech', 0.85], [17.4, -9.5, 'oak', 0.85], [-16.9, -19.5, 'birch', 0.95], [16.6, -25.5, 'birch', 0.95], [-6.5, -30.0, 'oak', 0.8], [17.9, 3.6, 'birch', 0.85],
  // by the walk: a big round one and smaller ones beside it, as in the photographs
  [-4.6, 13.3, 'bush', 0.62], [-6.5, 12.6, 'bush', 0.4], [-3.7, 12.1, 'bush', 0.34], [4.1, 12.3, 'bush', 0.4], [6.6, 12.4, 'bush', 0.45],
  // under the front windows
  ...[-8.5, -7.1, -5.5, -4.1, 4.1, 5.5, 7.1, 8.5].map((x, i) => [x, 6.6, 'bush', i % 3 ? 0.34 : 0.42]),
  ...[-4.4, -1.4, 1.5, 4.3].flatMap((z, i) => [[-9.7, z, 'bush', i % 2 ? 0.44 : 0.36], [9.7, z, 'bush', i % 2 ? 0.36 : 0.44]]),
  ...[-22.6, -17.9, -14.6, -11.0].flatMap((z, i) => [[-12.1, z, 'bush', i % 2 ? 0.5 : 0.4], [12.1, z, 'bush', i % 2 ? 0.4 : 0.5]]),
  ...[-9.4, -6.8, -4.2, 4.2, 6.8, 9.4].map((x, i) => [x, -24.75, 'bush', i % 2 ? 0.48 : 0.38]),
];
/** Globe lamps on black posts, the white sign by the walk (its middle), the places of the two loungers on the lawn. */
export const LAMPS = [[-8.4, 14.2], [9.2, 14.2], [-14.6, -7.4], [14.6, -7.4], [0, -28.2]];
export const SIGN_POST = { x: 4.9, z: 14.1 };
export const LAWN_SEATS = { x: 8.6, z: 9.4 };
