// The library cat on all three floors of the Carnegie library: a route finder of cat-nav.js for each floor, and the
// stairs between them. For the cat (cat.js) it answers like a single one, with a height in every point.
import * as THREE from 'three';
import { CatNav } from './cat-nav.js';
import { FLIGHTS, LOBBY_X, LOWER, SIDE, UPPER, WELL, inWell, sideLane, storeyNear } from './carnegie-lot.js';

// (the stairs and what lies round them are laid out on +x and stand on the side SIDE: these are as laid out, V and rect
// put them where they stand)
const V = (x, y, z) => new THREE.Vector3(SIDE * x, y, z), rect = (a, b, z0, z1) => { const x0 = Math.min(SIDE * a, SIDE * b), x1 = Math.max(SIDE * a, SIDE * b); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }; };
const LEVELS = [LOWER.y, 0, UPPER.y], A = (WELL.s1 + WELL.z1) / 2, B = (WELL.s0 + WELL.s1) / 2, OUT = 2.6;   // (A: the lane along the reading room, B: the middle one)
const landing = rect(WELL.x0, WELL.foot, WELL.z0, WELL.z1);
/** The middle of the flights from the lower end to the upper one: below, and above the main floor. */
const down = FLIGHTS.down, low = FLIGHTS.low, up = FLIGHTS.up;
const LINKS = [
  [V(OUT, LOWER.y, A), V(LOBBY_X + 0.5, down.y, A), V(LOBBY_X + 0.5, down.y, B), V(OUT, 0, B)],   // (across the lobby)
  [V(OUT, 0, A), V(up.turn + 0.65, up.y, A), V(up.turn + 0.65, up.y, B), V(OUT, UPPER.y, B)],
];
const FLOORS = [
  [rect(-10.3, 10.3, -30.9, -18.05), rect(-4.7, WELL.foot, -18.05, -8.05), rect(-10.3, 10.3, -8.05, 5.5)],
  null,
  [rect(-UPPER.x, UPPER.x, WELL.z1, 5.5), rect(-UPPER.x, WELL.foot, WELL.z0, WELL.z1)],
];
const STAIR = 0.26;      // the cat's height on the stairs is the mean over a step before and behind it

export class CatFloors {
  /** @param more the chairs without a collider of their own, for the cat only */
  constructor(colliders, floors, props, more, { cell = 0.2, radius = 0.2 } = {}) {
    const all = [...colliders, ...more];
    this.navs = LEVELS.map((y, i) => {
      const at = all.filter((c) => c.max[1] > y + 0.04 && c.min[1] < y + 0.42).map((c) => ({ min: [c.min[0], c.min[1] - y, c.min[2]], max: [c.max[0], c.max[1] - y, c.max[2]] }));
      return new CatNav(i === 1 ? [...at, ...props] : at, { floors: FLOORS[i] || [...floors, landing], cell, radius });
    });
  }
  level(y) { let best = 0; for (let i = 1; i < 3; i++) if (Math.abs(LEVELS[i] - y) < Math.abs(LEVELS[best] - y)) best = i; return best; }
  onStairs(p) { return SIDE * p.x > WELL.foot && inWell(p.x, p.z); }
  freeAt(x, z, avoid, y = 0) { return this.onStairs({ x, z }) || this.navs[this.level(y)].freeAt(x, z, avoid); }
  landing(spot, out) {
    // where the stairs can be reached from, else (a corner behind a table) anywhere next to it
    const i = this.level(spot.y), nav = this.navs[i], end = i ? LINKS[i - 1][3] : LINKS[0][0];
    const l = nav.landing(spot, out, { region: nav.regionAt(end.x, end.z) }) || nav.landing(spot, out);
    if (l) l.point.y = storeyNear(l.point.x, l.point.z, spot.y - 0.4);
    return l;
  }
  /** The flights between floor i and i + 1; past somebody who stands there on the side that is free, or null. */
  #link(i, avoid) {
    const L = LINKS[i];
    if (!avoid || !inWell(avoid.x, avoid.z)) return L;
    for (const s of [0, 0.22, -0.22]) if ([A, B].every((z) => Math.abs(avoid.z - z - s) >= avoid.r)) return s ? L.map((p) => new THREE.Vector3(p.x, p.y, p.z + s)) : L;
    return null;
  }
  path(a, b, avoid = null) {
    const goal = this.level(b.y), pts = [];
    let from = a, at = this.level(a.y), first = avoid;       // (who is in the way is on this floor, not on the next)
    if (this.onStairs(a)) {
      const i = a.y < 0 ? 0 : 1, L = this.#link(i, avoid); if (!L) return null;
      const lane = sideLane(a.z) ? 0 : 1, turn = i ? up.turn : lane ? down.turn : low.turn, k = SIDE * a.x > turn ? 1 : lane ? 2 : 0;   // the part of the flights it is on
      const rise = goal > i;
      pts.push(a.clone(), ...(rise ? L.slice(k + 1) : L.slice(0, k + 1).reverse()));
      at = rise ? i + 1 : i; from = pts[pts.length - 1]; first = null;
    }
    for (let guard = 0; guard < 4; guard++) {
      const rise = goal > at, i = rise ? at : at - 1, L = at === goal ? null : this.#link(i, first);
      if (at !== goal && !L) return null;
      const way = L && (rise ? L : [...L].reverse());
      const walk = this.navs[at].path(from, L ? way[0] : b, first);
      if (!walk) return null;
      for (const p of walk) p.y = LEVELS[at];
      pts.push(...(pts.length ? walk.slice(1) : walk));
      if (!L) return pts;
      pts.push(...way.slice(1).map((p) => p.clone())); at += rise ? 1 : -1; from = way[way.length - 1]; first = null;
    }
    return null;
  }
  /** Puts the walking cat on the ground under it and returns how steep that is along its way (radians). */
  ground(p, yaw) {
    const cx = Math.cos(yaw), cz = -Math.sin(yaw);
    let sum = 0, front = 0, back = 0;
    for (let i = -6; i <= 6; i++) { const d = i / 6 * STAIR, y = storeyNear(p.x + cx * d, p.z + cz * d, p.y); sum += y; if (i > 0) front += y; else if (i < 0) back += y; }
    const slope = Math.max(-0.75, Math.min(0.75, (front - back) / 6 / (STAIR * 7 / 6)));
    p.y = sum / 13 + Math.abs(slope) * 0.07;
    return Math.atan(slope);
  }
}
