// The cars parked about the library and in the town: saloons, hatchbacks, SUVs, pickups, people carriers and work vans of
// no make. Each kind is drawn once (its body a side view drawn out to its width, with round arches over the wheels; a tinted
// glasshouse under a roof on pillars; bumpers, lamps, mirrors, plates; tyres on light rims), one piece per material, and
// each car is that piece turned and put in place (carnegie-grounds.js, carnegie-townscape.js). Their sizes and which kind
// stands where: carnegie-lot.js (VEHICLES). The front of a car is +z before its turn.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VEHICLES, LOT_GROUND as G } from './carnegie-lot.js';

/** How each kind looks: wheels (radius R, width tw, middles along it, front first), the clearance under its sills (foot),
 *  the line of its body from the back to the front ([z, y]) and how round its corners are, the glasshouse (where its back
 *  and front glass meet the body at `rb` and `fb` and the roof at `rr` and `rf`, its sill and roof heights; null: none,
 *  the windows lie on the body), the width of its back pillars, one more before the back window [where, how wide], rails
 *  on the roof, the open bed of a pickup [from z, to z, its floor, its rim]. */
const KINDS = {
  sedan: { R: 0.33, tw: 0.22, wheels: [1.42, -1.38], foot: 0.2, round: 0.13,
    body: [[-2.375, 0.86], [-2.24, 0.99], [-1.3, 1.0], [0.95, 0.98], [2.2, 0.8], [2.375, 0.68]],
    cabin: { rb: -1.32, rr: -0.62, rf: 0.18, fb: 0.98, belt: 0.97, roof: 1.45 }, back: 0.2 },
  hatch: { R: 0.32, tw: 0.21, wheels: [1.32, -1.25], foot: 0.2, round: 0.13,
    body: [[-2.125, 0.98], [-2.05, 1.0], [0.85, 0.97], [1.95, 0.8], [2.125, 0.68]],
    cabin: { rb: -2.04, rr: -1.8, rf: 0.1, fb: 0.9, belt: 0.97, roof: 1.48 }, back: 0.24 },
  suv: { R: 0.38, tw: 0.25, wheels: [1.45, -1.42], foot: 0.26, round: 0.15,
    body: [[-2.4, 1.1], [-2.33, 1.15], [0.85, 1.13], [2.15, 1.03], [2.4, 0.88]],
    cabin: { rb: -2.32, rr: -2.18, rf: 0.18, fb: 0.95, belt: 1.13, roof: 1.82 }, back: 0.14, extra: [0.62, 0.13], rails: true },
  pickup: { R: 0.4, tw: 0.27, wheels: [1.72, -1.52], foot: 0.28, round: 0.12,
    body: [[-2.65, 0.92], [-0.62, 0.92], [-0.62, 1.3], [1.05, 1.28], [2.4, 1.18], [2.65, 0.98]],
    cabin: { rb: -0.58, rr: -0.47, rf: 0.48, fb: 1.12, belt: 1.29, roof: 1.96 }, back: 0.1, bed: [-2.65, -0.62, 0.92, 1.3] },
  minivan: { R: 0.35, tw: 0.23, wheels: [1.55, -1.5], foot: 0.21, round: 0.16,
    body: [[-2.55, 1.0], [-2.48, 1.06], [0.95, 1.05], [2.25, 0.92], [2.55, 0.76]],
    cabin: { rb: -2.47, rr: -2.32, rf: 0.36, fb: 1.22, belt: 1.05, roof: 1.82 }, back: 0.13, extra: [0.95, 0.12], rails: true },
  van: { R: 0.37, tw: 0.25, wheels: [1.85, -1.6], foot: 0.24, round: 0.14,
    body: [[-2.65, 2.36], [-2.55, 2.45], [1.05, 2.45], [1.95, 1.3], [2.5, 1.1], [2.65, 0.86]],
    cabin: null, windows: { z0: 0.9, z1: 1.86, y0: 1.36, y1: 2.06 } },
};
/** The colours of each kind (a car's colour index picks one; lighter than they are, as the rest of the town). */
const WHITE = 0xf2f2ee, SILVER = 0xc6cacd, GREY = 0x868c92, DARK = 0x45494e, NAVY = 0x41597c, BLUE = 0x7192b0, RED = 0xa52c2f,
  WINE = 0x74303a, GREEN = 0x55705a, SAND = 0xbdb196;
const COLOURS = {
  sedan: [SILVER, WHITE, DARK, NAVY, RED, GREY, SILVER, GREEN],
  hatch: [RED, WHITE, SILVER, BLUE, DARK, GREY, GREEN, SAND],
  suv: [SILVER, WHITE, DARK, NAVY, WINE, GREY, SAND, GREEN],
  pickup: [WHITE, DARK, RED, GREY, SILVER, NAVY, WINE, WHITE],
  minivan: [SILVER, WHITE, GREY, BLUE, WINE, SAND, SILVER, WHITE],
  van: [WHITE, WHITE, SILVER, WHITE, GREY, WHITE, WHITE, SILVER],
};

/** A corner of a path rounded by r (at most half of each side). */
function corner(s, a, b, c, r) {
  const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, d1 / 2, d2 / 2);
  s.lineTo(b[0] + (a[0] - b[0]) / d1 * q, b[1] + (a[1] - b[1]) / d1 * q);
  s.quadraticCurveTo(b[0], b[1], b[0] + (c[0] - b[0]) / d2 * q, b[1] + (c[1] - b[1]) / d2 * q);
}
/** A closed polygon ([z, y]) with all its corners rounded. */
function rounded(pts, r) {
  const s = new THREE.Shape(), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m = mid(pts[n - 1], pts[0]);
  s.moveTo(m[0], m[1]);
  for (let i = 0; i < n; i++) corner(s, pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], r);
  s.lineTo(m[0], m[1]);
  return s;
}
/** A side view drawn out to `width` across x (rounded at its edges by b), its middle on x = 0. */
function slab(shape, width, b = 0.04, curve = 4) {
  const depth = Math.max(0.005, width - 2 * b);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.7, bevelSegments: 1, curveSegments: curve });
  return g.translate(0, 0, -depth / 2).rotateY(-Math.PI / 2);   // (its side view in z and y, drawn out along x)
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A bar of w × t from a to b ([z, y]) at x. */
function bar(a, b, w, t, x) {
  const dz = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dz, dy);
  return new THREE.BoxGeometry(t, len, w).rotateX(Math.atan2(dz, dy)).translate(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2);
}

/** One kind of car as pieces by material (paint, glass, rubber, rim, trim, lens, plate, tail), merged. */
function draw(kind) {
  const K = KINDS[kind], { l: L, w: W } = VEHICLES[kind], R = K.R, ra = R + 0.07, foot = K.foot, hl = L / 2, out = {};
  const put = (key, g) => (out[key] ||= []).push(g);
  // --- the body: its line from the back over the top to the front, and back along the sills over the wheels -----------
  {
    const s = new THREE.Shape(), top = [[-hl + 0.3, foot], [-hl, foot], [-hl, K.body[0][1] - 0.02], ...K.body, [hl, foot], [hl - 0.3, foot]];
    s.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i < top.length - 1; i++) corner(s, top[i - 1], top[i], top[i + 1], i === 1 || i === top.length - 2 ? 0.1 : K.round);
    const th = Math.asin(Math.max(-1, Math.min(1, (foot - R) / ra)));
    for (const zw of K.wheels) { s.lineTo(zw + ra * Math.cos(th), foot); s.absarc(zw, R, ra, th, Math.PI - th, false); }
    s.lineTo(top[0][0], top[0][1]);
    put('paint', slab(s, W, 0.05, 3));
    for (const zw of K.wheels) put('trim', box(W - 0.3, ra + R - foot - 0.02, 2 * ra - 0.04, 0, (foot + R + ra) / 2 - 0.01, zw));   // (dark in the arches)
    put('trim', box(W - 0.4, 0.12, L - 1.2, 0, foot + 0.04, 0));                                                                  // (under the sills)
  }
  const at = (z) => {   // the height of the body's line at z
    const P = K.body; if (z <= P[0][0]) return P[0][1]; if (z >= P[P.length - 1][0]) return P[P.length - 1][1];
    for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; }
    return P[P.length - 1][1];
  };
  // --- the glasshouse: tinted glass under a roof of the body's colour, on pillars ----------------------------------------
  const C = K.cabin, wc = W - 0.2, side = wc / 2 + 0.004;
  if (C) {
    put('glass', slab(rounded([[C.rb, C.belt - 0.03], [C.rr, C.roof], [C.rf, C.roof], [C.fb, C.belt - 0.03]], 0.09), wc, 0.035, 3));
    put('paint', slab(rounded([[C.rr - 0.06, C.roof - 0.07], [C.rr + 0.02, C.roof + 0.025], [C.rf - 0.02, C.roof + 0.025], [C.rf + 0.08, C.roof - 0.07]], 0.04), wc + 0.03, 0.02, 3));
    const zb = (C.rr + C.rf) / 2 + (C.rf - C.rr) * 0.12;
    for (const sx of [-1, 1]) {
      const x = sx * (side - 0.02);
      put('paint', bar([C.fb - 0.03, C.belt - 0.02], [C.rf + 0.02, C.roof], 0.09, 0.05, x));                   // the front pillars
      put('paint', bar([zb + 0.04, C.belt - 0.02], [zb - 0.02, C.roof], 0.11, 0.05, x));                       // between the doors
      put('paint', bar([C.rb + K.back / 2, C.belt - 0.02], [C.rr + K.back / 2 - 0.06, C.roof], K.back, 0.05, x));   // at the back
      if (K.extra) put('paint', bar([C.rb + K.extra[0], C.belt - 0.02], [C.rr + K.extra[0] - 0.03, C.roof], K.extra[1], 0.05, x));   // before the back window
      put('paint', box(0.05, 0.035, C.fb - C.rb - 0.1, x, C.belt + 0.005, (C.fb + C.rb) / 2 - 0.02));         // the sill of the windows
      put('paint', box(0.13, 0.1, 0.17, sx * (W / 2 + 0.07), C.belt + 0.05, C.fb - 0.16));                    // mirrors
      put('trim', box(0.1, 0.03, 0.06, sx * (W / 2 + 0.02), C.belt + 0.02, C.fb - 0.12));
      if (K.rails) put('trim', box(0.04, 0.05, (C.rf - C.rr) * 0.85, sx * (wc / 2 - 0.12), C.roof + 0.05, (C.rr + C.rf) / 2));
    }
  } else {   // (a van: the glass of its cab laid on the body)
    const P = K.body, a = P[P.length - 3], b = P[P.length - 4], O = K.windows;   // (the windscreen from the bonnet up to the roof)
    const n = [b[1] - a[1], -(b[0] - a[0])], nl = Math.hypot(n[0], n[1]), o = [n[0] / nl * 0.02, n[1] / nl * 0.02];
    put('glass', bar([a[0] - 0.06 + o[0], a[1] + 0.06 + o[1]], [b[0] + 0.12 + o[0], b[1] - 0.1 + o[1]], 0.02, W - 0.26, 0));
    const slope = (y) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) - 0.1;
    const win = new THREE.Shape([[O.z0, O.y0], [slope(O.y0), O.y0], [slope(O.y1), O.y1], [O.z0, O.y1]].map(([z, y]) => new THREE.Vector2(z, y)));
    put('glass', slab(win, W + 0.012, 0, 1));
    put('glass', box(W - 0.3, 0.55, 0.02, 0, 1.75, -hl - 0.045));                                               // the back doors' windows
    put('trim', box(0.025, 1.9, 0.02, 0, foot + 1.1, -hl - 0.05));
    for (const sx of [-1, 1]) { put('trim', box(0.13, 0.22, 0.2, sx * (W / 2 + 0.08), 1.55, O.z1 - 0.05)); put('trim', box(0.012, 1.3, 0.025, sx * (W / 2 + 0.004), foot + 0.95, -0.1)); }
  }
  // --- the doors: their seams (front edge, between them, back edge) and handles, a dark strip along the sills --------------
  {
    const [zf, zr] = K.wheels, belt = C ? C.belt : K.windows.y0 - 0.05, top = belt - 0.06;
    const seams = !C ? [K.windows.z0 - 0.06, zf - 0.06]
      : K.bed ? [zf - ra - 0.05, (C.rr + C.rf) / 2 + (C.rf - C.rr) * 0.14, C.rb + 0.04]
      : [zf - ra - 0.05, (C.rr + C.rf) / 2 + (C.rf - C.rr) * 0.14, zr + ra + 0.06];
    const bottom = (z) => {   // (above an arch where a seam crosses it)
      let y = foot + 0.1; for (const zw of K.wheels) if (Math.abs(z - zw) < ra) y = Math.max(y, R + Math.sqrt(ra * ra - (z - zw) ** 2) + 0.03);
      return y;
    };
    for (const sx of [-1, 1]) {
      const x = sx * (W / 2 + 0.003);
      for (const z of seams) { const y0 = bottom(z); put('trim', box(0.008, top - y0, 0.012, x, (top + y0) / 2, z)); }
      for (let i = 1; i < seams.length; i++) put('trim', box(0.022, 0.035, 0.13, sx * (W / 2 + 0.01), belt - 0.13, seams[i] + 0.16));
      put('trim', box(0.012, 0.08, zf - zr - 2 * ra - 0.1, sx * (W / 2 + 0.004), foot + 0.08, (zf + zr) / 2));
    }
  }
  // --- the open bed of a pickup -------------------------------------------------------------------------------------------
  if (K.bed) {
    const [z0, z1, y0, y1] = K.bed, t = 0.07;
    for (const sx of [-1, 1]) put('paint', box(t, y1 - y0 + 0.02, z1 - z0, sx * (W / 2 - t / 2 - 0.01), (y0 + y1) / 2, (z0 + z1) / 2));
    put('paint', box(W - 0.02, y1 - y0 + 0.02, t, 0, (y0 + y1) / 2, z0 + t / 2));
    put('trim', box(W - 2 * t - 0.02, 0.03, z1 - z0 - t, 0, y0 + 0.005, (z0 + z1 + t) / 2));
    for (const sx of [-1, 1]) put('trim', box(t + 0.01, 0.025, z1 - z0, sx * (W / 2 - t / 2 - 0.01), y1 + 0.02, (z0 + z1) / 2));
  }
  // --- bumpers, grille, lamps, plates -------------------------------------------------------------------------------------
  const fy = at(hl), ry = at(-hl), fz = hl + 0.05, rz = -hl - 0.05;
  put('trim', box(W - 0.25, 0.15, 0.12, 0, foot + 0.13, fz - 0.03)); put('trim', box(W - 0.2, 0.12, 0.12, 0, foot + 0.12, rz + 0.03));
  put('trim', box(Math.max(0.5, W - 1.05), Math.min(0.24, (fy - foot) * 0.32), 0.08, 0, fy - 0.17, fz - 0.03));
  for (const sx of [-1, 1]) {
    put('lens', box(0.4, 0.1, 0.1, sx * (W / 2 - 0.28), fy - 0.1, fz - 0.04)); put('trim', box(0.44, 0.13, 0.09, sx * (W / 2 - 0.28), fy - 0.1, fz - 0.05));
    put('tail', box(0.3, kind === 'van' || kind === 'pickup' ? 0.32 : 0.13, 0.08, sx * (W / 2 - (kind === 'van' || kind === 'pickup' ? 0.1 : 0.26)), ry - (kind === 'van' ? 1.2 : kind === 'pickup' ? 0.25 : 0.11), rz + 0.03));
  }
  put('plate', box(0.52, 0.12, 0.02, 0, foot + 0.33, fz + 0.012)); put('plate', box(0.52, 0.12, 0.02, 0, Math.min(ry - 0.3, foot + 0.55), rz - 0.012));
  // --- the wheels: a rounded tyre on a light rim ------------------------------------------------------------------------
  const tyre = new THREE.LatheGeometry([[R * 0.64, -K.tw / 2], [R, -K.tw / 2 + 0.04], [R, K.tw / 2 - 0.04], [R * 0.64, K.tw / 2]].map(([a, b]) => new THREE.Vector2(a, b)), 14).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(R * 0.66, R * 0.66, K.tw - 0.03, 12).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(R * 0.22, R * 0.22, K.tw + 0.004, 6).rotateZ(Math.PI / 2);
  for (const zw of K.wheels) for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - K.tw / 2 - 0.04);
    put('rubber', tyre.clone().translate(x, R, zw)); put('rim', rim.clone().translate(x, R, zw)); put('trim', hub.clone().translate(x, R, zw));
  }
  tyre.dispose(); rim.dispose(); hub.dispose();
  for (const key of Object.keys(out)) {
    const gs = out[key].map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); n.clearGroups(); return n; });
    out[key] = mergeGeometries(gs, false); for (const g of gs) g.dispose();
  }
  return out;
}
const DRAWN = {};

/** returns add(parts, x, z, turn, colour index, height of the ground, kind) for these materials (`nat` makes them). */
export function carMaker(nat) {
  const paints = new Map(), paint = (c) => paints.get(c) || paints.set(c, nat({ color: c, roughness: 0.38, metalness: 0.06 })).get(c);
  const M = {
    glass: nat({ color: 0x232b31, roughness: 0.1, metalness: 0.25 }), rubber: nat({ color: 0x18181a, roughness: 0.92 }),
    rim: nat({ color: 0xc4c8cc, roughness: 0.35, metalness: 0.25 }), trim: nat({ color: 0x2a2b2e, roughness: 0.72 }),
    lens: nat({ color: 0xdfe4e8, roughness: 0.15, metalness: 0.2 }), plate: nat({ color: 0xe8e4d8, roughness: 0.6 }), tail: nat({ color: 0x9a1f1f, roughness: 0.3 }),
  };
  const up = new THREE.Vector3(0, 1, 0);
  return (p, x, z, rot, k, y = G, kind = 'sedan') => {
    const parts = (DRAWN[kind] ||= draw(KINDS[kind] ? kind : 'sedan')), cs = COLOURS[kind] || COLOURS.sedan;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), new THREE.Vector3(1, 1, 1));
    for (const [key, g] of Object.entries(parts)) p.addMatrix(g, key === 'paint' ? paint(cs[k % cs.length]) : M[key], m);
  };
}
