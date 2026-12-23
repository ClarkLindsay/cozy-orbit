// The grounds of the Marion Carnegie Library as numbers (outdoor.js, layout.js, garden.js and the weather read them when
// that building is chosen): how high the ground lies, the front steps, the walk, the pavement and the street in front,
// what is planted, the car parks and how far you may walk round the house. Laid out after photographs and films of the
// front and the main door, the car parks after the map (OpenStreetMap): a big one along the side of the main door that
// goes on round the back, a smaller one on the other side. No meshes here: carnegie-grounds.js builds them. Metres, +z is the street side.
import { CARNEGIE } from './building.js';
import { STREET_PIECES, onKerbedRoad, onTownWalk } from './carnegie-town.js';

/** The lawn. The floors stand high over it, on a lower floor half in the ground (its windows just above the lawn): at
 *  the front door of 1916 seven steps go up outside and eight more inside, at today's main door three outside and twelve
 *  inside, as in the films of both (the lake house stands 10 cm above its garden). */
export const LOT_GROUND = -2.43;
/** The windows of the lower floor: low over the lawn on a stone course, a little more than a metre tall (photographs). */
export const LOW_WINDOW = { y0: LOT_GROUND + 0.43, h: 1.05 };
/** What carries you besides the lawn: [x0, x1, z0, z1, height of its top]. */
export const WALK_Y = LOT_GROUND + 0.03, ROAD_Y = LOT_GROUND - 0.12;
/** The landing before the front door of 1916 and the flight down from it, `n` risers over n - 1 treads; cheek walls on
 *  both sides. `y`: the landing, as high as the floor inside the door (VESTIBULE). */
export const STEPS = { x: 2.3, z0: 7.5, n: 7, run: 0.32, rise: 0.16, cheek: 0.42 };
STEPS.z1 = STEPS.z0 + (STEPS.n - 1) * STEPS.run;
STEPS.y = WALK_Y + STEPS.n * STEPS.rise;
/** Inside the front door of 1916, as in films of it: a hall of white marble in the middle of the front of the reading
 *  room, its floor as high as the landing outside; a short landing inside the doors, a flight of `n` marble steps up
 *  (risers from `foot` towards the back, each `run` further), at the top the inner doors (`door` wide, `doorH` high) in
 *  its back wall at z0, into the reading room. x: half its width inside, t: its walls; z1: the inner face of the front. */
export const VESTIBULE = { x: 1.75, t: 0.14, z1: 5.5, foot: 4.45, n: 8, run: 0.3, z0: 1.78, door: 1.7, doorH: 2.35 };
/** The flight up is only as wide as from the south wall to the low wall at `kx` (`kt` thick, a walnut cap on it, its end
 *  beside the right post of the inner doors); beyond it the stair down (DOWN), the hall reaching north to `xn` for it. */
VESTIBULE.kx = 0.95; VESTIBULE.kt = 0.15; VESTIBULE.xn = 2.35;
VESTIBULE.rise = -STEPS.y / VESTIBULE.n;
VESTIBULE.top = VESTIBULE.foot - (VESTIBULE.n - 1) * VESTIBULE.run;          // (the last riser: the floor of the reading room from here)
VESTIBULE.front = 5.86;
/** In the vestibule, its walls included, or in its doorway through the front wall (`front`: the wall's outer face; x of
 *  the house: it stands in the middle). */
export const inVestibule = (x, z, m = 0) => x > -VESTIBULE.x - VESTIBULE.t - m && x < VESTIBULE.xn + VESTIBULE.t + m && z > VESTIBULE.z0 - VESTIBULE.t / 2 - m && z < VESTIBULE.front + m;
/** On the stair down off the hall (DOWN), from its head at the foot of the flight up to its last riser. */
export const onDown = (x, z, m = 0) => x > DOWN.x0 - m && x < DOWN.x1 + m && z > DOWN.bottom - m && z < VESTIBULE.foot + m;
/** The floor of the stair down at z: the landing inside the doors, then a step lower each `run`, the floor below at last. */
export function downHeight(z) {
  if (z >= VESTIBULE.foot) return STEPS.y;
  return STEPS.y - DOWN.rise * Math.min(DOWN.n, Math.ceil((VESTIBULE.foot - z) / DOWN.run - 1e-6));
}
/** The floor of the hall at (x, z): the flight up beside the low wall, the stair down beyond it. */
export const hallHeight = (x, z) => (x > VESTIBULE.kx + VESTIBULE.kt / 2 ? downHeight(z) : vestibuleHeight(z));
/** The floor of the vestibule at z: the landing inside the doors, a step, the reading room's floor from the top on. */
export function vestibuleHeight(z) {
  const V = VESTIBULE;
  if (z >= V.foot) return STEPS.y;
  return STEPS.y + V.rise * Math.max(1, Math.min(V.n, Math.ceil((V.foot - z) / V.run - 1e-6)));
}
export const LOT = {
  walk: [-2.72, 2.72, 7.6, 15.0], pavement: [-170, 170, 15.0, 16.9], road: [-170, 170, 17.0, 24.0], kerb: 0.18,
  middle: 20.5,
  // along the side of today's main door (the arched entrance in the middle of the long side): a wide walk from the
  // street along the whole house to the car park behind it, the cars standing nose to it (as in aerial films and street
  // photographs: no other walk along the house on this side)
  side: [-17.5, -14.15, -36.5, 15.0],
};
/** The landing before the main door, as high as the lobby inside it: three steps down to the wide walk in the middle of
 *  its front (z between s0 and s1), railings along the rest of its edges. x0 its front, x1 the wall. */
export const LANDING = { x0: -14.15, x1: -10.65, z0: -16.4, z1: -9.7, s0: -15.0, s1: -11.1, n: 3, run: 0.32, rise: 0.15, y: WALK_Y + 0.45 };
const onLanding = (x, z, m = 0) => x > LANDING.x0 - m && x < LANDING.x1 + m && z > LANDING.z0 - m && z < LANDING.z1 + m;
/** The ramp off the landing, as in aerial films: a lane along the bed by the wing with a rail on both sides, from the
 *  landing (z0) down along the house to the walk; where the outer rail stops (z1) the lane opens onto the wide walk, and
 *  the inner rail sweeps round to it in a quarter circle of radius r about (x0, z1). */
export const RAMP = { x0: -14.15, x1: -12.85, z0: -16.4, z1: -22.4, r: 1.3 };
const onRamp = (x, z, m = 0) => (x > RAMP.x0 - m && x < RAMP.x1 + m && z > RAMP.z1 - m && z < RAMP.z0 + m)
  || (z <= RAMP.z1 && x >= RAMP.x0 - m && Math.hypot(x - RAMP.x0, z - RAMP.z1) < RAMP.r + m);
/** How high the landing or the ramp is at (x, z). */
export function landingHeight(x, z) {
  const L = LANDING;
  if (onLanding(x, z)) return z > L.s0 && z < L.s1 ? WALK_Y + L.rise * Math.min(L.n, 1 + Math.floor((x - L.x0) / L.run)) : L.y;
  if (z > RAMP.z1 && z <= RAMP.z0) return L.y + (WALK_Y - L.y) * (RAMP.z0 - z) / (RAMP.z0 - RAMP.z1);
  return WALK_Y;
}
/** Beds of bark mulch: along the walls and on both sides of the walk by the street ([x0, x1, z0, z1]). */
export const BEDS = [
  [-10.4, -3.9, 5.9, 7.2], [3.9, 10.4, 5.9, 7.2],
  [-7.6, -2.95, 11.6, 14.7], [2.95, 7.6, 11.6, 14.7],
  [-14.15, -10.75, -9.7, -5.6], [-12.4, -10.75, -5.6, 5.4], [10.75, 12.4, -31.15, 5.4],
  [-12.85, -10.75, -31.15, -16.4], [-14.15, -12.85, -31.15, -23.9],
  [-10.55, -5.55, -32.5, -31.35], [5.55, 10.55, -32.5, -31.35],
];
const inRect = (r, x, z, m = 0) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m;
export const inBed = (x, z, m = 0) => BEDS.some((b) => inRect(b, x, z, m));
/** On a paved surface of the grounds: 'steps', 'walk', 'landing' (with the ramp), 'pavement' or 'road', else null. */
export function pavedAt(x, z, m = 0) {
  if (!CARNEGIE) return null;
  if (Math.abs(x) <= STEPS.x + STEPS.cheek + m && z > 5.4 && z < STEPS.z1 + m) return 'steps';
  if (onKerbedRoad(x, z, m)) return 'road';                                       // (the streets of the town, carnegie-town.js)
  for (const k of ['walk', 'pavement']) if (inRect(LOT[k], x, z, m)) return k;
  if (onLanding(x, z, m) || onRamp(x, z, m)) return 'landing';
  if (inRect(LOT.side, x, z, m)) return 'walk';
  if (PARKING.some((r) => inRect(r, x, z, m))) return 'lot';
  if (onTownWalk(x, z, m) || STREET_PIECES.kerbs.some((r) => inRect(r, x, z, m))) return 'pavement';   // the walks and the kerbs
  return null;
}
/** The height of what is built there (the landing, a step, the walk, the street), null on the lawn. */
export function lotHeight(x, z) {
  // (the outer half of the main door's wall, outside the house's rooms but under the doors: as high as the landing and
  // the lobby on both sides of it, else a slow step through the doorway dropped into a gap down to the lot)
  if (CARNEGIE && atDoor(x, z)) return ARCH.y0;
  const k = pavedAt(x, z);
  if (!k) return null;
  if (k === 'steps') return z <= STEPS.z0 ? STEPS.y : STEPS.y - STEPS.rise * Math.ceil((z - STEPS.z0) / STEPS.run - 1e-6);
  if (k === 'landing') return landingHeight(x, z);
  return k === 'road' ? ROAD_Y : WALK_Y;
}
/** Under the streets the ground lies lower (their surface is drawn on top). */
export const underRoad = (x, z) => (onKerbedRoad(x, z, 0.05) ? 0.2 : 0);
/** In the house: its rooms up to the middle of their walls. Everywhere else you are outside. */
export function insideLibrary(x, z) {
  const a = Math.abs(x);
  return (a < 10.48 && z > -31.08 && z < 5.45) || (a < 5.28 && z > -33.98 && z <= -31.08);
}
/** How far (x, z) lies from the outer walls (0 at them and within). */
export function wallDist(x, z) {
  const a = Math.abs(x), d = (hx, z0, z1) => Math.hypot(Math.max(0, a - hx), Math.max(0, z0 - z, z - z1));
  return Math.min(d(HOUSE_X, BACK_Z, 5.85), d(BAY_OUT.x, BAY_OUT.z0, BACK_Z));
}
/** The outer faces of the walls: the long sides (±HOUSE_X), the back (BACK_Z) and the gabled bay in the middle of the
 *  back that stands out from it (BAY_OUT), as measured on the map. */
export const HOUSE_X = 10.65, BACK_Z = -31.25, BAY_OUT = { x: 5.45, z0: -34.15 };
/** The hip roof all round (carnegie-outside.js): the height of its eaves, how far out they reach, its slope; and the
 *  plaster under it at x (the stair hall reaches out under it). */
export const ROOF = { eave: 5.78, x: HOUSE_X + 0.7, k: 0.84 };
export const underRoof = (x) => ROOF.eave + (ROOF.x - Math.abs(x)) * ROOF.k - 0.3;
/** Where you may walk outside (outdoor.js REGION), counter-clockwise: the grounds and the car parks round the house up to
 *  the lodge hall on the north side, the walk along College Street and the far walk of Market Street, the hedge of the
 *  houses on the south side and the walk of Van Buren Street behind. */
export const TOWN_REGION = [[14.8, -62.4], [14.8, -29.4], [35.4, -29.4], [35.4, 27.0], [-38.2, 27.0], [-38.2, -62.4]];
/** Where the ground lies level, without hills or the wood (outdoor.js keepDist): [x0, x1, z0, z1]. */
export const LOT_KEEP = [-40, 40, -59, 24];
/** Trees and shrubs that stand on the grounds: [x, z, kind, size]. The two trees by the street frame the front. */
export const PLANTED = [
  [-12.4, 11.6, 'oak', 0.72], [12.9, 11.2, 'beech', 0.72], [-34.6, -2.5, 'beech', 0.85], [33.6, -9.5, 'oak', 0.85], [-34.4, -19.5, 'birch', 0.95], [13.2, -44.0, 'birch', 0.95], [12.8, -34.5, 'oak', 0.8], [33.4, 3.6, 'birch', 0.85],
  [-12.9, -7.7, 'birch', 0.45],                   // the small tree in the bed beside the landing
  // by the walk: a big round one and smaller ones beside it, as in the photographs
  [-4.9, 12.4, 'bush', 0.62], [-6.7, 13.2, 'bush', 0.4], [-3.5, 12.0, 'bush', 0.34], [4.1, 12.3, 'bush', 0.4], [6.6, 12.4, 'bush', 0.45],
  // under the front windows
  ...[-9.8, -8.1, -6.3, -4.6, 4.6, 6.3, 8.1, 9.8].map((x, i) => [x, 6.6, 'bush', i % 3 ? 0.34 : 0.42]),
  ...[-4.0, -1.2, 1.6, 4.4].map((z, i) => [-11.6, z, 'bush', i % 2 ? 0.44 : 0.36]),
  ...[-28.8, -25.6, -22.4, -19.2, -16.0, -12.8, -9.6, -6.6, -4.0, -1.2, 1.6, 4.4].map((z, i) => [11.6, z, 'bush', i % 2 ? 0.36 : 0.46]),
  ...[-29.4, -26.6, -23.8, -21.0, -18.2].map((z, i) => [-11.8, z, 'bush', i % 2 ? 0.5 : 0.4]),
  ...[-9.6, -7.4, 7.4, 9.6].map((x, i) => [x, -31.95, 'bush', i % 2 ? 0.48 : 0.38]),
];
/** Globe lamps on black posts, the white sign by the walk (its middle). */
export const LAMPS = [[-8.4, 14.2], [9.2, 14.2], [12.7, -13.0], [-13.85, -15.65], [-13.85, -10.45], [-14.45, 1.5], [0, -35.3]];   // (two on the landing before the main door, one by the wide walk)
export const SIGN_POST = { x: -4.6, z: 14.0 };   // (on the left of the walk as you come from the street)

// --- the car parks ---------------------------------------------------------------------------------------------------
/** The asphalt ([x0, x1, z0, z1]): the big car park along the side of the main door (-x) from the street round the back,
 *  the smaller one on the other side, and their ways out to the street. */
export const PARKING = [
  [-32.5, -17.5, -51.5, 12.5], [-17.5, 10.5, -51.5, -36.5], [15.0, 32.0, -28.0, 12.0],
  [-27.5, -22.5, 12.5, 15.0], [20.0, 26.0, 12.0, 15.0],
  // (behind, the car park goes on to Van Buren Street, out onto it in the middle)
  [-32.5, 10.5, -59.8, -51.5], [-7.0, -1.0, -60.8, -59.8],
];
/** The rows of bays: [x0, x1, z0, z1], the bays side by side along z or x, the cars' fronts towards `head` (+1, -1:
 *  the larger or smaller x or z across). Left open in the row by the main door: the way from it. `slant`: the bays by the
 *  main door lie at an angle (60 degrees to the aisle, the cars nosing in towards the back of the house, as in the
 *  street photographs), the lines going `slant` metres along the row over its depth. `stops`: a concrete wheel stop at
 *  the head of each bay. */
export const BAY_ROWS = [
  { r: [-22.5, -17.5, -34.0, -15.9], along: 'z', head: 1, slant: -2.89, stops: true }, { r: [-22.5, -17.5, -10.2, 12.0], along: 'z', head: 1, slant: -2.89, stops: true }, { r: [-32.5, -27.5, -34.0, 12.0], along: 'z', head: -1, stops: true },
  { r: [-15.0, 10.5, -41.5, -36.5], along: 'x', head: 1, stops: true }, { r: [-30.0, 10.5, -51.5, -46.5], along: 'x', head: -1 },
  { r: [15.0, 20.0, -27.5, 11.5], along: 'z', head: -1, stops: true }, { r: [26.5, 31.5, -27.5, 11.5], along: 'z', head: 1, stops: true },
];
export const BAY_W = 2.7;
/** The kinds of car parked about (carnegie-cars.js draws them): length, width, height. */
export const VEHICLES = {
  sedan: { l: 4.75, w: 1.83, h: 1.47 }, hatch: { l: 4.25, w: 1.79, h: 1.51 }, suv: { l: 4.8, w: 1.93, h: 1.87 },
  pickup: { l: 5.3, w: 1.98, h: 1.98 }, minivan: { l: 5.1, w: 1.99, h: 1.87 }, van: { l: 5.3, w: 2.02, h: 2.45 },
};
/** How many of each kind, about (shares adding up to 1). */
const MIX = [['sedan', 0.26], ['suv', 0.28], ['hatch', 0.13], ['pickup', 0.17], ['minivan', 0.1], ['van', 0.06]];
const kindOf = (u) => { let a = 0; for (const [k, s] of MIX) if ((a += s) > u) return k; return 'sedan'; };
/** The bays of a row: where the lines between them start along it (n + 1 lines for n bays); slanted bays are wider
 *  along the row. */
export const baysOf = ({ r, along, slant = 0 }) => {
  const depth = along === 'z' ? r[1] - r[0] : r[3] - r[2], step = BAY_W * Math.hypot(depth, slant) / depth;
  const [a, b] = along === 'z' ? [r[2], r[3]] : [r[0], r[1]], lo = a - Math.min(0, slant), hi = b - Math.max(0, slant);
  const n = Math.floor((hi - lo) / step), o = (hi - lo - n * step) / 2;
  return Array.from({ length: n + 1 }, (_, i) => lo + o + i * step);
};
/** The parked cars, the same every time: [x, z, turn (their front +z at 0), colour index, kind]. Fuller by the main door. */
export const PARKED = (() => {
  let s = 917; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let t = 4021; const kinds = () => kindOf((t = (t * 48271) % 2147483647) / 2147483647);   // (a draw of its own: where the cars stand stays)
  const out = [];
  BAY_ROWS.forEach((row, k) => {
    const lines = baysOf(row), [x0, x1, z0, z1] = row.r, full = k < 3 ? 0.68 : 0.42;
    for (let i = 0; i + 1 < lines.length; i++) {
      if (rnd() > full) continue;
      const c = (lines[i] + lines[i + 1]) / 2, colour = Math.floor(rnd() * 8), back = 0.35 + rnd() * 0.15, kind = kinds(), half = VEHICLES[kind].l / 2;
      if (row.slant) {                                       // (along z, its lines from the aisle at x0 or x1 towards the head)
        const depth = x1 - x0, len = Math.hypot(depth, row.slant), ax = row.head > 0 ? x0 : x1, ux = row.head * depth / len, uz = row.slant / len, s = len - back - half;
        out.push([ax + ux * s, c + uz * s, Math.atan2(ux, uz), colour, kind]); continue;
      }
      if (row.along === 'z') { const x = row.head > 0 ? x1 - back - half : x0 + back + half; out.push([x, c, row.head > 0 ? Math.PI / 2 : -Math.PI / 2, colour, kind]); }
      else { const z = row.head > 0 ? z1 - back - half : z0 + back + half; out.push([c, z, row.head > 0 ? 0 : Math.PI, colour, kind]); }
    }
  });
  return out;
})();
/** Tall lights round the car parks, on the verge beside them. */
export const LOT_LIGHTS = [[-33.3, -32], [-33.3, -12], [-33.3, 6], [-24.0, -52.3], [-1.0, -52.3], [32.8, -12], [32.8, 5]];
/** The open shelter on four posts behind the house beside the back bay, a bench under it (as in the street photographs),
 *  and the bike rack of two hoops on a pad by the north wall: middles and sizes. */
export const SHELTER = { x: -8.6, z: -34.6, w: 3.0, d: 1.5, h: 2.35 };
export const BIKE_RACK = { x: 13.3, z: -17.0 };
/** The flagpole before the steps of the landing, on a plinth of granite with a granite bench beside it (aerial films
 *  of that side). */
export const FLAGPOLE = { x: -14.75, z: -14.3, h: 9.0 };

// --- the floors below and above (carnegie-storeys.js) ----------------------------------------------------------------
/** The floor of the lower level and of the second floor, and the heights of their rooms. */
export const LOWER = { y: -3.4, h: 2.85 }, UPPER = { y: 5.55, h: 2.7, x: 8.5, z0: -15.75 };   // (the second floor: within ±x, from z0 to the front)
/** The stair down off the hall inside the front door of 1916, as in films of it: on the right of the flight up as you
 *  come in, between the low wall with the walnut cap and the north wall of the hall (x0 to x1), `n` risers of white
 *  marble from the foot of the flight up towards the back, each `run` further, on under the floor of the reading room
 *  to the meeting room below; `bottom`: its last riser. */
export const DOWN = { x0: VESTIBULE.kx + VESTIBULE.kt, x1: VESTIBULE.xn, n: 13, run: 0.27 };
DOWN.rise = (STEPS.y - LOWER.y) / DOWN.n;
DOWN.bottom = VESTIBULE.foot - (DOWN.n - 1) * DOWN.run;
/** The stair up from the hall inside the front door of 1916 to the floor above. Films show how it starts: beside the
 *  inner doors, climbing towards the front high over the stair down, railed on its open side. The rest is a guess: it
 *  comes up from the reading room through the wall behind the inner doors (its first riser at `za`), climbs along the
 *  north wall (x0 to x1) to a landing in the corner by the front (from `zl` to `zf`), turns, and climbs along the front
 *  wall over the doors (z from zl to zf) to the floor above, which it reaches at `xb`. `n` risers in all, `na` of them up
 *  to the landing, each step `run` deep. `well`: the opening round its top in the floor above ([x0, x1] from z0 to the front). */
export const UP = { x0: DOWN.x0, x1: VESTIBULE.xn, zl: 4.5, zf: VESTIBULE.z1 - 0.01, n: 30, na: 20, run: 0.21 };
UP.rise = UPPER.y / UP.n;
UP.za = UP.zl - (UP.na - 1) * UP.run;
UP.xb = UP.x0 - (UP.n - UP.na - 1) * UP.run;
UP.well = { x0: UP.xb, x1: VESTIBULE.xn + VESTIBULE.t, z0: 4.0 };
/** The floor of the stair up at (x, z), or null off it. */
export function upAt(x, z) {
  const U = UP;
  if (x > U.x0 && x < U.x1 && z > U.za && z < U.zf) return z >= U.zl ? U.na * U.rise : U.rise * Math.max(1, Math.ceil((z - U.za) / U.run - 1e-6));
  if (x > U.xb && x <= U.x0 && z > U.zl && z < U.zf) return U.rise * (U.na + Math.max(1, Math.ceil((U.x0 - x) / U.run - 1e-6)));
  return null;
}
/** In the opening of the stair up in the floor above (no floor there). */
export const inUpWell = (x, z) => x > UP.well.x0 && x < UP.well.x1 && z > UP.well.z0 && z < VESTIBULE.front + 0.4;
/** Which side of the house the stairs and their arched door stand on: -1, the left one as you face the front door of
 *  1916 from the street (the photographs from the air, the map: the big car park is outside that door, it is seen
 *  through the window over it in films of the stairs). The stairs, the lower floor and the second floor are laid out as
 *  on the other side (+x, the numbers here) and mirrored (carnegie-kit.js `mirror`); `SIDE * x` turns an x of the house
 *  into one of that layout and back. */
export const SIDE = -1;
/** On one side of the passage the stairs, on the other the two study rooms: both in the depth between the reading room
 *  and the wing, up to the walls of the house. The stairs have three lanes side by side: along both walls (z0 to s0, s1
 *  to z1) and in the middle. As laid out (see SIDE). */
export const WELL = { x0: 1.7, x1: 10.3, z0: -15.75, z1: -10.35, mid: -13.05, foot: 4.85, s0: -14.4, s1: -11.7 };
/** Whether z is in one of the lanes along the walls of the stairs (else in the middle one). */
export const sideLane = (z) => z < WELL.s0 || z > WELL.s1;
/** The stairs behind today's main door (the front door of 1916 is the other one), as in the photographs and films of the
 *  library: from the lobby inside the door
 *  one wide flight in the middle goes up to the main floor (twelve steps, as counted in films of it), from there two along the walls go on up and back to a
 *  landing over the door, under the round arch of its window, and from that landing one wide flight in the middle goes
 *  on to the second floor. From the lobby two flights along the walls go down to the floor below.
 *  down: the flight in the middle from the main floor down to the lobby; low: those along the walls from the lobby
 *  down to the floor below (both end at the lobby, `turn` is where; the lobby is as high as the landing outside). */
export const FLIGHTS = {
  up: { n: 15, rise: 0.185, run: 0.26, turn: WELL.foot + 15 * 0.26, y: 2.775 },
  down: { n: 12, rise: -LANDING.y / 12, run: 0.28, turn: WELL.foot + 12 * 0.28, y: LANDING.y },
  low: { n: 9, rise: (LANDING.y - LOWER.y) / 9, run: 0.26, turn: WELL.foot + 9 * 0.26, y: LANDING.y },
};
/** Where the lobby begins across the whole stair hall (past the ends of the flight up and of those down). */
export const LOBBY_X = Math.max(FLIGHTS.down.turn, FLIGHTS.low.turn);
/** The round-arched opening of the main door in the outer wall of the stairs (carnegie-stairs.js, from outside
 *  carnegie-outside.js): its middle along z, its foot (the lobby), where the arch springs (over the landing), its radius;
 *  in it the doors, as wide as `door` and as high as `doorH`. */
export const ARCH = { c: (WELL.z0 + WELL.z1) / 2, y0: LANDING.y, y1: FLIGHTS.up.y + 0.1, r: 1.9, door: 2.0, doorH: 2.4 };
/** In the doorway of the main door (in the thickness of its wall); x as laid out. */
const doorAt = (x, z) => x >= WELL.x1 - 0.01 && x < WELL.x1 + 0.45 && Math.abs(z - ARCH.c) < ARCH.door / 2;
export const atDoor = (x, z) => doorAt(SIDE * x, z);
/** The stage of the story corner in the meeting room, a step high ([x0, x1, z0, z1, height]). */
export const STAGE = [-10.3, -8.0, 1.7, 5.5, 0.18];
const wellAt = (x, z, m = 0) => x > WELL.x0 - m && x < WELL.x1 + m && z > WELL.z0 - m && z < WELL.z1 + m;
/** In the stair hall (x of the house). */
export const inWell = (x, z, m = 0) => wellAt(SIDE * x, z, m);

const heights = [];
/** Every floor over each other at (x, z) in the house (x as laid out: the stage and the stairs are on mirrored floors). */
function floorsAt(hx, z) {
  const x = SIDE * hx;
  heights.length = 0;
  if (doorAt(x, z)) { heights.push(ARCH.y0); return heights; }
  housed(hx, z, x);
  const u = upAt(hx, z);
  if (u != null) heights.push(u);
  if (inUpWell(hx, z)) { const i = heights.indexOf(UPPER.y); if (i >= 0) heights.splice(i, 1); }
  return heights;
}
/** (floorsAt but for the stair up from the hall inside the front door) */
function housed(hx, z, x) {
  if (onDown(hx, z)) { heights.push(downHeight(z), LOWER.y, UPPER.y); if (!inVestibule(hx, z)) heights.push(0); return heights; }   // (under the reading room's floor at its foot)
  if (inVestibule(hx, z)) { heights.push(hallHeight(hx, z), LOWER.y, UPPER.y); return heights; }
  if (!wellAt(x, z)) {
    const s = STAGE;
    heights.push(0, LOWER.y + (x < s[1] && x > s[0] && z > s[2] && z < s[3] ? s[4] : 0));
    if (Math.abs(x) < UPPER.x + 0.18 && z > UPPER.z0 - 0.18) heights.push(UPPER.y);
    return heights;
  }
  const U = FLIGHTS.up, D = FLIGHTS.down, Lw = FLIGHTS.low, first = sideLane(z);      // along the walls: the first flights up, the second ones down
  if (x < WELL.foot) { heights.push(0, LOWER.y, UPPER.y); return heights; }
  const k = (f, from) => Math.max(1, Math.min(f.n, Math.ceil(from / f.run - 1e-6)));
  if (x >= U.turn) heights.push(U.y);
  else heights.push(first ? U.rise * k(U, x - WELL.foot) : U.y + U.rise * k(U, U.turn - x));
  if (first) heights.push(x >= Lw.turn ? Lw.y : Lw.y - Lw.rise * k(Lw, Lw.turn - x));
  else heights.push(x >= D.turn ? D.y : -D.rise * k(D, x - WELL.foot));
  return heights;
}
/** The highest floor in the house at (x, z) not above `ref` (player.js floorAt); the lowest one when all are. */
export function storeyFloor(x, z, ref = 0.2) {
  if (ref > LOT_GROUND - 0.3 && ref < 0 && !inWell(x, z) && !atDoor(x, z)) {   // (coming in from the lower ground outside)
    if (!inVestibule(x, z) && !onDown(x, z)) return 0;
    if (ref < STEPS.y) return hallHeight(x, z);
  }
  let best = -Infinity, low = Infinity;
  for (const y of floorsAt(x, z)) { if (y <= ref + 1e-6 && y > best) best = y; if (y < low) low = y; }
  return best > -Infinity ? best : low;
}
/** The floor in the house at (x, z) nearest to the height y (the cat, carnegie-cat.js). */
export function storeyNear(x, z, y) {
  let best = 0, d = Infinity;
  for (const h of floorsAt(x, z)) if (Math.abs(h - y) < d) { d = Math.abs(h - y); best = h; }
  return best;
}
