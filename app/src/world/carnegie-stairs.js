// The stair hall behind the main door of today (the front door of 1916 is the other one), after the photographs (Baysinger
// Architects) and the films of the library: through the doors under a tall round arch you come into a little lobby as
// high as the landing outside, with a bench by the wall. In front of you one
// wide flight of twelve steps goes up in the middle to the main floor, open on both sides; from there two flights along the walls go on
// up and back towards the door, to a landing over it that bows out towards the window like a balcony, and from that
// landing one wide flight in the middle goes on to the second floor. Beside the flight in the middle two flights go
// down from the lobby to the floor below. Walnut newels with stepped caps (those at the foot of the flights from
// the main floor go on up and carry the head of the stairs, those of the landing end below in drops), walnut strings
// with raised panels, bronze balustrades with a row of rings under
// the walnut rail and another over the string, round walnut handrails on bronze brackets; steps of cream tiles with
// brass noses and teal tiles at their ends; landings of big beige tiles laid on the diagonal with a band of slate-teal
// tiles along the guards; walnut panelling on the walls (along the flights as high as a man), white plaster above, lit
// by the big window as much as by the lamps, big coves under the ceiling, alabaster bowls
// on brass rods. At the top the stairs lie open to the second floor, behind guards along the edge of its floor.
//
// Where the flights go and how high they are is carnegie-lot.js (FLIGHTS, WELL, ARCH, floorsAt). The doors open by
// themselves when you walk up to them (`tick`, from carnegie-storeys.js).
import * as THREE from 'three';
import { Kit, S, paint } from './carnegie-kit.js';
import { boxGeoUV, cylGeo } from './geo.js';
import { ARCH, FLIGHTS, LOBBY_X, LOWER, SIDE, UPPER, WELL, ROOF, underRoof } from './carnegie-lot.js';
import { HALL_GLASS } from './carnegie-outside.js';

const PI = Math.PI, lab = (de, en) => ({ de, en });
const mats = new Map(), memo = (key, make) => { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); };
const both = (color, roughness = 0.8) => memo('2:' + color, () => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide }));
const PLASTER = '#f4f1ea';
/** Plaster lit by the daylight of the big window besides the lamps (a little light of its own; the floors' lamps hang
 *  elsewhere). */
const lit = (color, double = false) => memo('lit:' + color + double, () => new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive: '#5a564e', emissiveIntensity: 1, side: double ? THREE.DoubleSide : THREE.FrontSide }));
/** The landing over the door: where its guard runs, and how far the bow in its middle comes out towards the window. */
const BALCONY = { x: WELL.x1 - 0.5, bow: 0.3 };

export function stairs() {
  const k = new Kit('stairs', 0, { mirror: SIDE < 0 }), U = FLIGHTS.up, D = FLIGHTS.down, Lw = FLIGHTS.low, W = WELL, s0 = W.s0, s1 = W.s1, LOBBY = D.y;
  const full = W.z1 - W.z0, cz = (W.z0 + W.z1) / 2, top = UPPER.y + UPPER.h;
  // (towards the outer wall the ceiling slopes down under the roof: from xs, where it meets the flat one, to yE at the wall)
  const xs = ROOF.x - (top + 0.3 - ROOF.eave) / ROOF.k, yE = underRoof(W.x1);
  const walnut = S.honey(), wall = lit(PLASTER), plaster = lit(PLASTER, true), bronze = paint('#a8823f', 0.35, 0.85), dark = paint('#3d3730', 0.45, 0.6), inset = paint('#4e3020', 0.5);
  const tile = S.stairTile(), stone = paint('#d8cfbf', 0.5);
  const cream = paint('#e8e0cf', 0.42), creamRise = paint('#ddd3bf', 0.5), teal = paint('#4e8680', 0.38), brass = paint('#c9a54e', 0.3, 0.85), soffit = plaster;
  const ring = new THREE.TorusGeometry(0.048, 0.006, 4, 14);

  /** A board along the line from (x0, y0) to (x1, y1) at z: from `below` under the line to `above` over it (upright). */
  const along = (x0, y0, x1, y1, below, above, z, d, mat) => {
    const a = Math.atan2(y1 - y0, x1 - x0), c = Math.abs(Math.cos(a));
    k.geo(boxGeoUV(Math.hypot(x1 - x0, y1 - y0), (below + above) * c, d, 1), mat, (x0 + x1) / 2, (y0 + y1) / 2 + (above - below) / 2, z, [0, 0, a]);
  };
  /** Raised panels on a board along the line p0–p1 at z, from `lo` to `hi` over the line, on the faces `faces` (−1, +1)
   *  `off` out from z, each about `len` long. */
  const raised = (p0, p1, z, lo, hi, off, len, faces = [-1, 1]) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), a = Math.atan2(dy, dx), c = Math.abs(Math.cos(a)), n = Math.max(1, Math.round(L / len)), s = L / n;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; for (const f of faces) k.geo(boxGeoUV(s - 0.12, (hi - lo) * c, 0.014, 1), inset, p0[0] + dx * t, p0[1] + dy * t + (lo + hi) / 2, z + f * off, [0, 0, a]); }
  };
  /** A newel: square walnut, a stepped cap with a low pyramid; y is where it stands. */
  const newel = (x, y, z, h = 1.25, s = 0.2) => {
    k.box(s + 0.03, 0.12, s + 0.03, walnut, x, y, z); k.box(s, h - 0.1, s, walnut, x, y, z);
    k.box(s + 0.04, 0.05, s + 0.04, walnut, x, y + h - 0.12, z); k.box(s + 0.07, 0.04, s + 0.07, walnut, x, y + h - 0.07, z);
    k.box(s - 0.02, 0.03, s - 0.02, walnut, x, y + h - 0.03, z);
    k.geo(cylGeo(0.005, (s - 0.03) * 0.72, 0.06, 4), walnut, x, y + h + 0.03, z, [0, PI / 4, 0]);
  };
  const post = (x, y, z, h = 1.25) => { newel(x, y, z, h); k.solid(x, y, z, 0.2, h + 0.05, 0.2); };
  /** A bronze balustrade from A to B ([x, y, z], y where it stands), along x or along z: bars, a row of rings over the
   *  bottom and one under the rail, the walnut rail on top; `base`: a walnut panel under it (the guards of the floors). */
  const balustrade = (A, B, { h = 0.98, base = 0 } = {}) => {
    const alongZ = Math.abs(B[2] - A[2]) > Math.abs(B[0] - A[0]), L = alongZ ? Math.abs(B[2] - A[2]) : Math.abs(B[0] - A[0]);
    const n = Math.max(2, Math.round(L / 0.125)), P = (t, dy) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + dy, A[2] + (B[2] - A[2]) * t];
    const lo = base + 0.02, hi = h - 0.05;
    if (base) {
      if (alongZ) k.box(0.1, base, L, walnut, A[0], A[1], (A[2] + B[2]) / 2);
      else along(A[0], A[1], B[0], B[1], 0, base, A[2], 0.1, walnut);
    }
    for (const dy of [lo, lo + 0.13, hi - 0.13, hi]) k.rod(P(0, dy), P(1, dy), 0.009, bronze);
    for (let i = 1; i < n; i++) { const t = i / n; k.rod(P(t, lo), P(t, hi), 0.008, bronze); }
    for (let i = 0; i < n; i++) for (const dy of [lo + 0.065, hi - 0.065]) { const [x, y, z] = P((i + 0.5) / n, dy); k.geo(ring, bronze, x, y, z, [0, alongZ ? PI / 2 : 0, 0]); }
    if (alongZ) k.box(0.08, 0.07, L, walnut, A[0], A[1] + h - 0.05, (A[2] + B[2]) / 2);
    else along(A[0], A[1] + h, B[0], B[1] + h, 0.05, 0.02, A[2], 0.08, walnut);
  };
  /** A round walnut handrail from a to b on bronze brackets that hold it from `to` (the z of a wall or a balustrade). */
  const handrail = (a, b, to) => {
    k.rod(a, b, 0.025, walnut);
    const n = Math.max(2, Math.round(Math.abs(b[0] - a[0]) / 1.1));
    for (let i = 0; i <= n; i++) { const t = 0.06 + 0.88 * i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - 0.03; k.rod([x, y, to], [x, y, a[2]], 0.008, bronze); k.rod([x, y, a[2]], [x, y + 0.03, a[2]], 0.008, bronze); }
  };
  /** The rail over a line of noses, `d` shorter at both ends (along the slope), at z, held from `to`. */
  const railOver = (line, z, to, d = 0.12) => {
    const [x0, y0] = line.from, [x1, y1] = line.to, k2 = (y1 - y0) / (x1 - x0), s = Math.sign(x1 - x0);
    handrail([x0 + s * d, y0 + s * d * k2 + 0.86, z], [x1 - s * d, y1 - s * d * k2 + 0.86, z], to);
  };

  // --- the flights --------------------------------------------------------------------------------------------------
  /** A flight from x0 (where it leaves y0) `dir` along x, n steps of `dy` (up +, down −) and `run`, across z from za to
   *  zb; `open`: the z of the strings of its open sides (with a balustrade), `walls`: those of the strings on walls;
   *  `under`: what its underside is clad in. Gives the line of its noses. */
  const flight = (x0, dir, y0, dy, n, run, za, zb, open = [], walls = [], under = soffit) => {
    const rise = Math.abs(dy), s = dy > 0 ? dir : -dir, z = (za + zb) / 2, w = zb - za, ends = [za + 0.12, zb - 0.12];   // s: from the nose into the tread
    for (let i = 1; i <= n; i++) {
      const a = x0 + dir * (i - 1) * run, b = x0 + dir * i * run, y = y0 + i * dy, nose = dy > 0 ? a : b, m = (a + b) / 2;
      k.box(run, rise - 0.02, w, creamRise, m, y - rise, z);
      k.box(run + 0.02, 0.02, w, cream, m - s * 0.01, y - 0.02, z);
      for (const e of ends) { k.box(0.006, rise - 0.05, 0.2, teal, nose - s * 0.003, y - rise + 0.02, e); k.box(run - 0.08, 0.004, 0.2, teal, m + s * 0.03, y, e); }
      k.box(0.05, 0.007, w - 0.03, brass, nose + s * 0.028, y, z);
    }
    if (dy < 0) { k.box(0.02, rise, w, creamRise, x0 + dir * 0.01, y0 - rise, z); k.box(0.05, 0.007, w - 0.03, brass, x0 - dir * 0.025, y0, z); }   // the first nose: the edge of the landing
    // under the steps a sloping soffit, through the back corners of the treads
    const p0 = [x0, y0 - (dy < 0 ? rise : 0)], p1 = [x0 + dir * n * run, p0[1] + n * dy];
    along(p0[0], p0[1], p1[0], p1[1], 0.24, 0, z, w - 0.01, under);
    for (const zw of walls) along(p0[0], p0[1], p1[0], p1[1], 0.04, rise + 0.1, zw, 0.025, walnut);
    for (const zo of open) { along(p0[0], p0[1], p1[0], p1[1], 0.48, rise + 0.06, zo, 0.06, walnut); raised(p0, p1, zo, -0.4, rise - 0.03, 0.034, 0.75); }
    return { from: [p0[0], p0[1] + rise], to: [p1[0], p1[1] + rise] };   // the line of the noses
  };
  const up0 = flight(W.foot, 1, 0, U.rise, U.n, U.run, W.z0, s0 - 0.03, [s0 - 0.03], [W.z0 + 0.0125]);
  const up1 = flight(W.foot, 1, 0, U.rise, U.n, U.run, s1 + 0.03, W.z1, [s1 + 0.03], [W.z1 - 0.0125]);
  const upM = flight(U.turn, -1, U.y, U.rise, U.n, U.run, s0 + 0.03, s1 - 0.03, [s0 + 0.03, s1 - 0.03]);
  const dnM = flight(W.foot, 1, 0, -D.rise, D.n, D.run, s0 + 0.06, s1 - 0.06, [s0 + 0.06, s1 - 0.06], [], plaster);
  const dn0 = flight(Lw.turn, -1, LOBBY, -Lw.rise, Lw.n, Lw.run, W.z0, s0 - 0.06, [], [W.z0 + 0.0125, s0 - 0.0725], plaster);
  const dn1 = flight(Lw.turn, -1, LOBBY, -Lw.rise, Lw.n, Lw.run, s1 + 0.06, W.z1, [], [s1 + 0.0725, W.z1 - 0.0125], plaster);

  // --- the floors: the passage to the main floor, the lobby, the landing over the door, the head of the stairs -----
  const slab = (x0, x1, z0, z1, y) => { k.box(x1 - x0, 0.2, z1 - z0, wall, (x0 + x1) / 2, y - 0.2, (z0 + z1) / 2); k.floor([x0, x1, z0, z1], tile, y + 0.002); };
  slab(W.x0 - 0.02, W.foot, W.z0, W.z1, 0); slab(W.x0 - 0.2, W.foot, W.z0, W.z1, UPPER.y);
  // (the lobby across the whole hall from LOBBY_X; before that in the lanes where a flight ends first)
  slab(LOBBY_X, W.x1, W.z0, W.z1, LOBBY);
  if (D.turn < LOBBY_X) slab(D.turn, LOBBY_X, s0 + 0.06, s1 - 0.06, LOBBY);
  if (Lw.turn < LOBBY_X) for (const [a, b] of [[W.z0, s0 - 0.06], [s1 + 0.06, W.z1]]) slab(Lw.turn, LOBBY_X, a, b, LOBBY);
  slab(U.turn, BALCONY.x, W.z0, W.z1, U.y);
  // the bow of the landing: a round piece beyond its straight edge, between the two newels in the middle
  const half = (s1 - s0) / 2, R = (half * half + BALCONY.bow ** 2) / (2 * BALCONY.bow), bx0 = BALCONY.x + BALCONY.bow - R, span = Math.asin(half / R);
  {
    const seg = new THREE.Shape(); seg.moveTo(BALCONY.x, -s0);
    for (let i = 0; i <= 16; i++) { const a = -span + 2 * span * i / 16; seg.lineTo(bx0 + R * Math.cos(a), -(cz + R * Math.sin(a))); }
    k.geo(new THREE.ShapeGeometry(seg), tile, 0, U.y + 0.002, 0, [-PI / 2, 0, 0]);
    k.geo(new THREE.ExtrudeGeometry(seg, { depth: 0.2, bevelEnabled: false }), wall, 0, U.y - 0.2, 0, [-PI / 2, 0, 0]);
  }
  // in the lobby: a band of teal tiles along the walls, the half-round mat inside the door, the threshold of stone; a
  // bench by the wall with a burgundy cushion, a bin by the door
  for (const z of [W.z0 + 0.12, W.z1 - 0.12]) k.box(W.x1 - Lw.turn - 0.1, 0.004, 0.16, teal, (Lw.turn + W.x1) / 2 + 0.05, LOBBY, z);
  k.geo(new THREE.CircleGeometry(1.0, 28, PI / 2, PI), paint('#3a3c3d', 0.95), W.x1 - 0.02, LOBBY + 0.006, ARCH.c, [-PI / 2, 0, 0]);
  for (const r of [0.35, 0.6, 0.85]) k.geo(new THREE.RingGeometry(r, r + 0.014, 28, 1, PI / 2, PI), paint('#55585a', 0.95), W.x1 - 0.02, LOBBY + 0.008, ARCH.c, [-PI / 2, 0, 0]);
  {
    const bx = W.x1 - 0.65, bz = W.z1 - 0.24, red = paint('#6e2a33', 0.85);
    k.box(1.0, 0.07, 0.38, red, bx, LOBBY + 0.4, bz); k.box(1.04, 0.04, 0.4, walnut, bx, LOBBY + 0.36, bz); k.box(0.86, 0.05, 0.04, walnut, bx, LOBBY + 0.12, bz);
    for (const s of [-1, 1]) { k.box(0.05, 0.36, 0.3, walnut, bx + s * 0.44, LOBBY, bz); k.box(0.06, 0.04, 0.4, walnut, bx + s * 0.44, LOBBY, bz); }
    k.solid(bx, LOBBY, bz, 1.04, 0.47, 0.4);
    k.cyl(0.19, 0.16, 0.62, red, W.x1 - 0.3, LOBBY, W.z0 + 0.3, { solid: true });
  }
  k.box(0.42, 0.03, ARCH.door + 0.2, stone, W.x1 + 0.2, LOBBY - 0.028, ARCH.c);

  // --- between the flights: walls below the lobby and the flight in the middle, balustrades above -------------------
  // (under the flight in the middle down to the floor below; where the flights down are longer, under the lobby too)
  const soffit0 = [W.foot + 0.06, -D.rise - 0.3 - 0.06 * D.rise / D.run], soffit1 = [D.turn, D.y - D.rise - 0.3];
  const wallUnder = new THREE.Shape((Lw.turn > D.turn
    ? [[W.foot + 0.06, LOWER.y], [Lw.turn, LOWER.y], [Lw.turn, LOBBY - 0.2], [D.turn, LOBBY - 0.2], soffit1, soffit0]
    : [[W.foot + 0.06, LOWER.y], [D.turn, LOWER.y], soffit1, soffit0]).map(([x, y]) => new THREE.Vector2(x, y)));
  const wallGeo = new THREE.ShapeGeometry(wallUnder);
  for (const zs of [s0, s1]) {
    for (const z of [zs - 0.06, zs + 0.06]) k.geo(wallGeo, plaster, 0, 0, z);
    k.solid((W.foot + LOBBY_X) / 2, LOWER.y, zs, LOBBY_X - W.foot, UPPER.y + 0.95 - LOWER.y, 0.12);          // (no way across between the flights)
    k.solid((LOBBY_X + U.turn) / 2, 0.65, zs, U.turn - LOBBY_X, UPPER.y + 0.3 - 0.65, 0.08);                  // (over the lobby: under it one walks across)
    // along the middle of the lobby, over the flights that go down beside it: a guard on a walnut base
    if (Lw.turn > D.turn) balustrade([D.turn + 0.1, LOBBY, zs], [Lw.turn - 0.1, LOBBY, zs], { h: 1.0, base: 0.3 });
  }
  k.wall('z', W.foot + 0.06, s0 + 0.06, s1 - 0.06, -LOWER.y - 0.2, 0.12, wall, [], LOWER.y);        // under the main floor's edge, by the flight down
  /** The balustrade of a flight on its string at z, between its newels, with two posts on the way. */
  const posts = (line, z) => {
    const [x0, y0] = line.from, [x1, y1] = line.to, at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], dir = Math.sign(x1 - x0), k2 = (y1 - y0) / (x1 - x0);
    const shift = (p, d) => [p[0] + dir * d, p[1] + dir * d * k2], short = Math.abs(x1 - x0) < 2.5, cuts = short ? [shift(at(0), 0.1), shift(at(1), -0.1)] : [shift(at(0), 0.1), at(1 / 3), at(2 / 3), shift(at(1), -0.1)];
    for (let i = 0; i < cuts.length - 1; i++) { const p = i ? shift(cuts[i], 0.07) : cuts[i], q = i < cuts.length - 2 ? shift(cuts[i + 1], -0.07) : cuts[cuts.length - 1]; balustrade([p[0], p[1] + 0.06, z], [q[0], q[1] + 0.06, z]); }
    if (!short) for (const t of [1 / 3, 2 / 3]) { const [x, y] = at(t); newel(x, y + 0.03, z, 1.12, 0.14); }
  };
  posts(up0, s0 - 0.03); posts(up1, s1 + 0.03); posts(upM, s0 + 0.03); posts(upM, s1 - 0.03); posts(dnM, s0 + 0.06); posts(dnM, s1 - 0.06);
  railOver(up0, s0 - 0.12, s0 - 0.03); railOver(up1, s1 + 0.12, s1 + 0.03); railOver(upM, s0 + 0.12, s0 + 0.03); railOver(upM, s1 - 0.12, s1 - 0.03);
  railOver(dnM, s0 + 0.15, s0 + 0.06, 0.08); railOver(dnM, s1 - 0.15, s1 - 0.06, 0.08);
  // handrails on the walls, and below on the walls beside the flights down
  const wallRail = (line, z, to) => railOver(line, z, to, 0.05);
  wallRail(up0, W.z0 + 0.075, W.z0); wallRail(up1, W.z1 - 0.075, W.z1);
  wallRail(dn0, W.z0 + 0.075, W.z0); wallRail(dn0, s0 - 0.135, s0 - 0.06); wallRail(dn1, W.z1 - 0.075, W.z1); wallRail(dn1, s1 + 0.135, s1 + 0.06);
  // the newels: at both ends of the flight from the lobby, where the two flights meet over the door, at the head of
  // the stairs, and at the far end of the guards in the lobby (where the flights down begin)
  for (const zs of [s0, s1]) { post(W.foot, 0, zs); post(D.turn, LOBBY, zs); if (Lw.turn > D.turn) post(Lw.turn, LOBBY, zs); post(U.turn, U.y, zs); post(W.foot, UPPER.y, zs, 1.3); }
  // those at the foot of the flights from the main floor go on up and carry the head of the stairs (a collar where the
  // rail meets them); under the landing over the door its newels end in drops
  for (const zs of [s0, s1]) {
    k.box(0.17, UPPER.y - 0.5 - 1.25, 0.17, walnut, W.foot, 1.25, zs); k.box(0.25, 0.07, 0.25, walnut, W.foot, 1.32, zs);
    k.box(0.17, 0.5, 0.17, walnut, U.turn, U.y - 0.7, zs); k.geo(cylGeo(0.12, 0.012, 0.16, 4), walnut, U.turn, U.y - 0.78, zs, [0, PI / 4, 0]);
  }

  // --- the guards on the floors: walnut below, the balustrade over it, the green band at their feet -----------------
  /** The band of slate-teal tiles beside a guard, from a to b along x or z, towards `side` (±1) across. */
  const border = (alongZ, at, a, b, y, side) => {
    const c = (a + b) / 2, L = b - a;
    if (alongZ) k.box(0.3, 0.004, L, S.greens(), at + side * 0.2, y, c);
    else k.box(L, 0.004, 0.3, S.greens(), c, y, at + side * 0.2);
  };
  const Y = UPPER.y;
  // at the head of the stairs, over the two flights that come up along the walls
  balustrade([W.foot, Y, s0 - 0.1], [W.foot, Y, W.z0 + 0.22], { h: 1.05, base: 0.36 }); post(W.foot, Y, W.z0 + 0.12, 1.3);
  balustrade([W.foot, Y, s1 + 0.1], [W.foot, Y, W.z1 - 0.1], { h: 1.05, base: 0.36 }); post(W.foot, Y, W.z1, 1.3);
  k.solid(W.foot, Y, (W.z0 + s0) / 2, 0.08, 1.05, s0 - W.z0); k.solid(W.foot, Y, (W.z1 + s1) / 2, 0.08, 1.05, W.z1 - s1);
  border(true, W.foot, W.z0, s0 - 0.1, Y, -1); border(true, W.foot, s1 + 0.1, W.z1, Y, -1);
  // along the edge of the second floor beside the stairs (the stairs lie open to it), as far as that floor goes; beyond
  // it, under the roof, a wall
  const ez = W.z1 + 0.05, ex = UPPER.x, mid = (W.foot + ex) / 2;
  balustrade([W.foot + 0.1, Y, ez], [mid - 0.1, Y, ez], { h: 1.05, base: 0.36 }); balustrade([mid + 0.1, Y, ez], [ex - 0.1, Y, ez], { h: 1.05, base: 0.36 });
  post(mid, Y, ez, 1.3); post(ex, Y, ez, 1.3);
  k.solid(mid, Y, ez, ex - W.foot, 1.05, 0.12);
  border(false, ez, W.foot, ex, Y, 1);
  k.box(ex - W.foot, 0.2, 0.1, wall, mid, Y - 0.2, W.z1 + 0.05);                                    // the edge of that floor
  const upper = (pts, z) => k.geo(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), plaster, 0, 0, z);
  upper([[ex, Y - 0.2], [W.x1, Y - 0.2], [W.x1, yE], [ex, underRoof(ex)]], W.z1 - 0.003); k.solid((ex + W.x1) / 2, Y - 0.2, W.z1 + 0.05, W.x1 - ex, yE - Y + 0.2, 0.1);
  // the landing over the door: straight along both walls, bowed out in the middle between two newels
  const gx = BALCONY.x;
  balustrade([gx, U.y, W.z0 + 0.22], [gx, U.y, s0 - 0.1], { h: 1.0, base: 0.36 }); balustrade([gx, U.y, s1 + 0.1], [gx, U.y, W.z1 - 0.22], { h: 1.0, base: 0.36 });
  for (const z of [W.z0 + 0.12, s0, s1, W.z1 - 0.12]) newel(gx, U.y, z, 1.25);
  bow(k, { x: bx0, z: cz, R, span, y: U.y, h: 1.0, base: 0.36 }, { walnut, bronze, ring, green: S.greens() });
  k.solid(gx + 0.05, U.y, cz, 0.12, 1.05, full);
  border(true, gx, W.z0, s0 - 0.1, U.y, -1); border(true, gx, s1 + 0.1, W.z1, U.y, -1);
  for (const [a, b] of [[W.z0, s0], [s1, W.z1]]) k.box(0.06, 0.2, b - a, walnut, gx + 0.03, U.y - 0.2, (a + b) / 2);   // (its edge under the guard)
  // (beyond the guard the landing lies open down to the doors)

  // --- walnut panelling: in the lobby, on the main floor's landing, up and down along the flights by the walls, on the
  // landing over the door -----------------------------------------------------------------------------------------------
  const panels = (x0, x1, y, h, z, side) => {
    k.box(x1 - x0, h, 0.02, walnut, (x0 + x1) / 2, y, z); k.box(x1 - x0, 0.05, 0.05, walnut, (x0 + x1) / 2, y + h - 0.05, z + side * 0.015);
    const n = Math.max(1, Math.round((x1 - x0) / 0.62)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) k.box(w - 0.14, h - 0.36, 0.012, inset, x0 + w * (i + 0.5), y + 0.2, z + side * 0.014);
  };
  for (const [z, side] of [[W.z0 + 0.012, 1], [W.z1 - 0.012, -1]]) {
    panels(Lw.turn, W.x1 - 0.32, LOBBY, 1.15, z, side); panels(U.turn, BALCONY.x, U.y, 1.05, z, side); panels(W.x0 + 0.3, W.foot, 0, 1.05, z, side);
    for (const line of side > 0 ? [up0, dn0] : [up1, dn1]) {
      along(line.from[0], line.from[1], line.to[0], line.to[1], -0.28, 1.35, z, 0.02, walnut);
      along(line.from[0], line.from[1] + 1.33, line.to[0], line.to[1] + 1.33, 0.0, 0.05, z + side * 0.015, 0.05, walnut);
      raised(line.from, line.to, z, 0.4, 1.24, 0.012, 0.5, [side]);
    }
  }

  // --- the walls, the main door under its arch, the ceiling -----------------------------------------------------------
  const tall = UPPER.y + 0.01 - LOWER.y;
  k.box(W.x1 - W.x0, tall, 0.01, wall, (W.x0 + W.x1) / 2, LOWER.y, W.z1 - 0.003);
  k.box(W.x1 - W.x0, tall, 0.01, wall, (W.x0 + W.x1) / 2, LOWER.y, W.z0 + 0.003);
  upper([[W.x0 - 0.2, UPPER.y], [W.x1, UPPER.y], [W.x1, yE], [xs, top], [W.x0 - 0.2, top]], W.z0 + 0.005);   // (over the second floor's own wall there)
  {  // the outer wall, with the arch in it
    const A = ARCH, h = full / 2, s = new THREE.Shape([new THREE.Vector2(-h, LOWER.y), new THREE.Vector2(h, LOWER.y), new THREE.Vector2(h, yE), new THREE.Vector2(-h, yE)]);
    const hole = new THREE.Path(); hole.moveTo(-A.r, A.y0); hole.lineTo(A.r, A.y0); hole.lineTo(A.r, A.y1); hole.absarc(0, A.y1, A.r, 0, PI, false); hole.lineTo(-A.r, A.y0); s.holes.push(hole);
    k.geo(new THREE.ShapeGeometry(s), wall, W.x1 - 0.003, 0, A.c, [0, -PI / 2, 0]);
    entrance(k, A, W.x1, plaster, dark);
  }
  k.box(0.35, UPPER.y - 0.2 - 3.08, full, wall, W.x0 + 0.175, 3.08, cz); k.box(0.03, 0.4, full, wall, W.x0 + 0.01, -0.56, cz);
  screen(k, W, walnut);
  // what is in the way: the walls (the outer one round the doorway), the doors while they are shut (`tick`)
  for (const [y0, y1] of [[LOWER.y, 0], [0, UPPER.y]]) { k.solid((W.x0 + W.x1) / 2, y0, W.z0 - 0.15, W.x1 - W.x0, y1 - y0, 0.3); k.solid((W.x0 + W.x1) / 2, y0, W.z1 + 0.15, W.x1 - W.x0, y1 - y0, 0.3); }
  const dz0 = ARCH.c - ARCH.door / 2, dz1 = ARCH.c + ARCH.door / 2, dTop = LOBBY + ARCH.doorH;
  k.solid(W.x1 + 0.15, LOWER.y, cz, 0.3, LOBBY - LOWER.y, full);
  k.solid(W.x1 + 0.15, LOBBY, (W.z0 + dz0) / 2, 0.3, UPPER.y - LOBBY, dz0 - W.z0); k.solid(W.x1 + 0.15, LOBBY, (dz1 + W.z1) / 2, 0.3, UPPER.y - LOBBY, W.z1 - dz1);
  k.solid(W.x1 + 0.15, dTop, ARCH.c, 0.3, UPPER.y - dTop, ARCH.door);
  k.solid((W.x0 + W.x1) / 2, UPPER.y, W.z0 - 0.15, W.x1 - W.x0, UPPER.h, 0.3); k.solid(W.x1 + 0.15, UPPER.y, cz, 0.3, UPPER.h, full);
  const shut = k.collide({ min: [W.x1 - 0.02, LOBBY, dz0], max: [W.x1 + 0.42, dTop, dz1], open: true });
  doors(k, shut, dark);
  k.floor([W.x0 - 0.2, xs, W.z0, W.z1], plaster, top, true);
  k.geo(new THREE.PlaneGeometry(Math.hypot(W.x1 - xs, top - yE), full), plaster, (xs + W.x1) / 2, (top + yE) / 2, cz, [PI / 2, 0, -Math.atan2(top - yE, W.x1 - xs), 'ZYX']);
  // big coves: along the back wall, and on a beam along the edge of the second floor
  const cove = 0.45, len = xs - W.x0 + 0.2, cx = (W.x0 - 0.2 + xs) / 2;
  k.box(len, cove, 0.3, wall, cx, top - cove, W.z1);
  for (const [z, t] of [[W.z1 - 0.15 - cove, 1.5 * PI], [W.z0 + cove, PI]]) k.geo(new THREE.CylinderGeometry(cove, cove, len, 14, 1, true, t, PI / 2), plaster, cx, top - cove, z, [0, 0, -PI / 2]);
  // alabaster bowls on brass rods: two from the high ceiling, one over the landing by the door, one over the passage to
  // the main floor, one under the landing over the lobby
  const bowl = (x, z, y, ceiling) => {
    const r = 0.3, glow = memo('alabaster', () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: '#f6e9d2', emissiveIntensity: 0.95, roughness: 1, side: THREE.DoubleSide }));
    k.geo(new THREE.SphereGeometry(r, 20, 7, 0, 2 * PI, PI / 2, PI / 2), glow, x, y, z);
    k.geo(new THREE.TorusGeometry(r, 0.012, 4, 24), bronze, x, y, z, [PI / 2, 0, 0]);
    k.cyl(0.035, 0.01, 0.07, bronze, x, y - r - 0.06, z); k.cyl(0.02, 0.02, 0.03, bronze, x, y - r - 0.02, z);
    k.cyl(0.07, 0.07, 0.04, bronze, x, ceiling - 0.04, z);
    for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + 0.3; k.rod([x + Math.cos(a) * r * 0.98, y, z + Math.sin(a) * r * 0.98], [x, ceiling - 0.04, z], 0.006, bronze); }
  };
  const bx = (U.turn + BALCONY.x) / 2;
  bowl(3.2, cz, UPPER.y + 2.2, top); bowl((W.foot + U.turn) / 2, cz, 7.0, top); bowl(bx, cz, U.y + 2.6, underRoof(bx));
  bowl(3.2, cz, 4.55, UPPER.y - 0.2); bowl(bx, cz, U.y - 0.55, U.y - 0.2);

  // --- where the flights lead, the lobby's screen and notice board ----------------------------------------------------
  const plate = (t) => (g, w, h) => { g.fillStyle = '#3c2417'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b08c4a'; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#f1e4c4'; t.forEach((s, i) => { g.font = `600 ${h / (t.length + 0.6)}px "Cormorant Garamond", Georgia, serif`; g.fillText(s, w / 2, h * (i + 0.85) / (t.length + 0.6), w * 0.88); }); };
  // (both clear of the glass screen between the stairs and the passage, at x = W.x0 + 0.175: their middles 0.78 m from it)
  k.picture(1.15, 0.36, 2.65, 1.95, W.z1 - 0.012, PI, plate(['\u2191  Young Adults']), { px: 260 });
  k.picture(1.25, 0.46, 2.65, 1.6, W.z0 + 0.012, 0, plate(['\u2193  Children\u2019s Department', 'Meeting rooms']), { px: 260 });
  k.box(1.02, 0.6, 0.05, paint('#111214', 0.3), W.x1 - 0.95, LOBBY + 1.78, W.z1 - 0.04);
  k.picture(0.96, 0.54, W.x1 - 0.95, LOBBY + 1.81, W.z1 - 0.068, PI, (g, w, h) => { g.fillStyle = '#16324a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3e7c9'; g.font = `600 ${h * 0.16}px Georgia, serif`; g.fillText('Marion Carnegie Library', w / 2, h * 0.38, w * 0.9); g.font = `${h * 0.1}px Georgia, serif`; g.fillText('Welcome', w / 2, h * 0.62); }, { px: 200, lit: true });
  k.picture(0.72, 0.9, W.x1 - 0.95, LOBBY + 1.68, W.z0 + 0.03, 0, (g, w, h) => {   // a cork board of notices (its frame clear of the cabinet under it)
    g.fillStyle = '#b58a5a'; g.fillRect(0, 0, w, h); const r = (i) => (Math.sin(i * 91.7) + 1) / 2;
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#f4efe2', '#f2d76b', '#9fc6e0', '#f0a8a0', '#c9e2b0'][i % 5]; const x = r(i) * w * 0.7, y = r(i + 3) * h * 0.72; g.fillRect(x, y, w * 0.26, h * 0.22); g.fillStyle = '#c0392b'; g.fillRect(x + w * 0.12, y + 4, 6, 6); }
  }, { px: 160, frame: walnut });
  k.place('stairs', 3.0, (s1 + W.z1) / 2, -PI / 2, lab('Treppenhaus', 'Stairs')); k.places[0].group = 'entrance';
  k.place('frontdoor', W.x1 - 0.9, ARCH.c, PI / 2, lab('Haupteingang', 'Main entrance')); Object.assign(k.places[1], { group: 'entrance', y: LOBBY });
  return k;
}

/** A guard bowed round (x, z) with radius R from -span to span, standing at y: bars, rings, the walnut rail and base, the
 *  slate-teal band at its foot on the inner side. */
function bow(k, { x, z, R, span, y, h, base }, { walnut, bronze, ring, green }) {
  const n = 14, at = (a, r = R) => [x + r * Math.cos(a), z + r * Math.sin(a)], lo = base + 0.02, hi = h - 0.05;
  for (let i = 0; i < n; i++) {
    const a0 = -span + 2 * span * i / n, a1 = a0 + 2 * span / n, [x0, z0] = at(a0), [x1, z1] = at(a1), L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), m = at((a0 + a1) / 2);
    k.box(L + 0.012, base, 0.1, walnut, m[0], y, m[1], { ry }); k.box(L + 0.012, 0.07, 0.08, walnut, m[0], y + h - 0.05, m[1], { ry });
    for (const dy of [lo, lo + 0.13, hi - 0.13, hi]) k.rod([x0, y + dy, z0], [x1, y + dy, z1], 0.009, bronze);
    k.rod([x0, y + lo, z0], [x0, y + hi, z0], 0.008, bronze);
    for (const dy of [lo + 0.065, hi - 0.065]) k.geo(ring, bronze, m[0], y + dy, m[1], [0, ry, 0]);
    const g = at((a0 + a1) / 2, R - 0.2);
    k.box(L * (R - 0.2) / R + 0.01, 0.004, 0.3, green, g[0], y, g[1], { ry });
  }
}

/** The glazing of the main door's arch (its inner face at x): reveals, the glass (bright by day: storeys) round the
 *  doors, the bars: a frame, the transom over the doors, mullions, a ring round the middle and a fan in the arch. */
function entrance(k, A, x, plaster, dark) {
  const deep = 0.3, gx = x + deep - 0.04, outline = new THREE.Shape(), dw = A.door / 2, yd = A.y0 + A.doorH, yt = yd + 0.55, c = A.c;
  outline.moveTo(-A.r, A.y0); outline.lineTo(A.r, A.y0); outline.lineTo(A.r, A.y1); outline.absarc(0, A.y1, A.r, 0, PI, false); outline.lineTo(-A.r, A.y0);
  const doorway = new THREE.Path(); doorway.moveTo(-dw, A.y0 + 0.001); doorway.lineTo(-dw, yd); doorway.lineTo(dw, yd); doorway.lineTo(dw, A.y0 + 0.001); doorway.lineTo(-dw, A.y0 + 0.001); outline.holes.push(doorway);
  k.pane ||= new THREE.MeshStandardMaterial({ color: 0x20262a, emissive: 0xffffff, roughness: 0.3 });
  k.geo(new THREE.ShapeGeometry(outline, 24), k.pane, gx, 0, c, [0, -PI / 2, 0]);
  for (const s of [-1, 1]) k.box(deep, A.y1 - A.y0, 0.01, plaster, x + deep / 2, A.y0, c + s * A.r);
  k.geo(new THREE.CylinderGeometry(A.r, A.r, deep, 28, 1, true, 0, PI), plaster, x + deep / 2, A.y1, c, [0, 0, PI / 2]);
  const bx = gx - 0.02, rod = (y0, z0, y1, z1, r = 0.014) => k.rod([bx, y0, z0], [bx, y1, z1], r, dark), P = (r, a) => [A.y1 + r * Math.sin(a), c + r * Math.cos(a)];
  for (const s of [-1, 1]) { rod(A.y0, c + s * (A.r - 0.03), A.y1, c + s * (A.r - 0.03), 0.03); rod(A.y0, c + s * dw, yt, c + s * dw, 0.03); }
  for (const y of [yd + 0.03, yt, (yt + A.y1) / 2, A.y1]) rod(y, c - A.r, y, c + A.r, 0.026);
  for (let u = -A.r + 0.3; u < A.r - 0.1; u += 0.3) rod(yd, c + u, yt, c + u, 0.012);                                   // the small panes of the transom
  for (const u of [-0.6, -0.3, 0, 0.3, 0.6]) rod(yt, c + u, A.y1, c + u, 0.014);
  for (const s of [-1, 1]) rod(A.y0 + 1.0, c + s * dw, A.y0 + 1.0, c + s * A.r, 0.014);                                   // across the side lights
  const inner = A.r * 0.55;
  k.geo(new THREE.TorusGeometry(A.r - 0.03, 0.022, 4, 32, PI), dark, bx, A.y1, c, [0, -PI / 2, 0]);
  k.geo(new THREE.TorusGeometry(inner, 0.02, 4, 40), dark, bx, A.y1, c, [0, -PI / 2, 0]);
  for (let i = 1; i < 8; i++) { const a = i * PI / 8, [y0, z0] = P(inner, a), [y1, z1] = P(A.r - 0.03, a); rod(y0, z0, y1, z1, 0.013); }
  for (const a of [PI / 4, PI / 2, 3 * PI / 4]) { const [y1, z1] = P(inner, a); rod(A.y1, c, y1, z1, 0.012); }
}

/** The two glazed doors in the arch, on hinges at its door posts: they open by themselves when you come up to them,
 *  away from you, and close behind you; shut, `shut` stands across the doorway. Adds k.moving (put into the scene by
 *  carnegie-storeys.js) and k.tick(dt, player). */
function doors(k, shut, dark) {
  const A = ARCH, y = A.y0, h = A.doorH, w = A.door / 2, gx = WELL.x1 + 0.27, steel = paint('#c9ccd0', 0.3, 0.9), outside = HALL_GLASS;
  const box = (W, H, D, mat, x, yy, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mat); m.position.set(x, yy, z); return m; };
  const leaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.name = 'front-door'; pivot.position.set(gx, y, A.c + s * w);
    const out = -s;                                                    // from the hinge towards the middle
    pivot.add(box(0.05, h, 0.09, dark, 0, h / 2, out * 0.045), box(0.05, h, 0.09, dark, 0, h / 2, out * (w - 0.045)), box(0.05, 0.13, w, dark, 0, h - 0.065, out * w / 2), box(0.05, 0.24, w, dark, 0, 0.12, out * w / 2));
    for (const [side, mat] of [[-1, k.pane], [1, outside]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.18, h - 0.37), mat); g.rotation.y = side * PI / 2; g.position.set(side * 0.004, 0.24 + (h - 0.37) / 2, out * w / 2); pivot.add(g); }
    for (const side of [-1, 1]) { pivot.add(box(0.025, 0.7, 0.025, steel, side * 0.065, 1.2, out * (w - 0.12))); for (const yy of [0.9, 1.5]) pivot.add(box(0.05, 0.02, 0.02, steel, side * 0.04, yy, out * (w - 0.12))); }
    pivot.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    return { pivot, s };
  });
  // (on a mirrored kit each leaf hangs in a mirrored frame: inside it everything is as laid out)
  k.moving = leaves.map((l) => { if (!k.mx) return l.pivot; const m = new THREE.Group(); m.name = 'front-door-side'; m.scale.x = -1; m.add(l.pivot); return m; });
  const d = { t: 0, swing: 1, top: shut.max[1] };
  k.tick = (dt, player) => {
    const P = player.position, p = { x: k.X(P.x), y: P.y, z: P.z }, near = !player.seated && Math.abs(p.z - A.c) < 1.6 && Math.abs(p.x - gx) < 2.3 && Math.abs((player.feet ?? p.y - 1.62) - y) < 0.6;
    if (near && d.t === 0) d.swing = p.x < gx ? 1 : -1;                // from inside they go out, from outside in
    const target = near ? 1 : 0;
    if (d.t === target) return;
    d.t = target > d.t ? Math.min(1, d.t + dt / 0.6) : Math.max(0, d.t - dt / 0.9);
    const e = d.t * d.t * (3 - 2 * d.t);
    for (const { pivot, s } of leaves) pivot.rotation.y = -s * d.swing * e * 1.45;
    shut.max[1] = d.t > 0 ? shut.min[1] - 1 : d.top;
  };
}

/** Between the passage and the stairs, in the wall of the passage: a walnut frame with glass at both sides and over the
 *  opening, the side panes doors with brass push bars and kick plates; a grey mat before it. */
function screen(k, W, walnut) {
  const x = W.x0 + 0.175, side = (W.z1 - W.z0 - 3.4) / 2, h = 3.08, door = 2.35, brass = paint('#c9a54e', 0.3, 0.85), glass = memo('screen', () => new THREE.MeshStandardMaterial({ color: 0xcfdde0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false }));
  for (const [z0, z1] of [[W.z0, W.z0 + side], [W.z1 - side, W.z1]]) {
    const c = (z0 + z1) / 2;
    k.box(0.08, 0.42, z1 - z0, walnut, x, 0, c); k.box(0.06, h - 0.5, z1 - z0 - 0.06, glass, x, 0.42, c); k.solid(x, 0, c, 0.1, h, z1 - z0);
    for (const z of [z0 + 0.03, z1 - 0.03]) k.box(0.1, h, 0.06, walnut, x, 0, z);
    for (const s of [-1, 1]) { k.box(0.012, 0.3, z1 - z0 - 0.1, brass, x + s * 0.047, 0.07, c); k.box(0.03, 0.035, z1 - z0 - 0.16, brass, x + s * 0.07, 1.02, c); }
  }
  k.box(0.1, 0.12, W.z1 - W.z0, walnut, x, door, (W.z0 + W.z1) / 2); k.box(0.06, h - door - 0.18, W.z1 - W.z0 - 2 * side, glass, x, door + 0.12, (W.z0 + W.z1) / 2);
  k.box(0.1, 0.1, W.z1 - W.z0, walnut, x, h - 0.1, (W.z0 + W.z1) / 2);
  k.box(0.9, 0.01, 1.7, paint('#4a4d50', 0.95), x + 0.6, 0.002, (W.z0 + W.z1) / 2);
}
