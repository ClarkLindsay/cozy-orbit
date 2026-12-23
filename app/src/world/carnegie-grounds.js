// The grounds of the Marion Carnegie Library, built from the numbers in carnegie-lot.js for garden.js: the front steps
// with their cheek walls and pipe rails, the concrete walk, the pavement with its kerb and the street in front, beds of
// bark mulch with striped lilyturf, globe lamps on black posts and the white sign. All of it is of the garden's own
// materials (nature.js), so rain, puddles, leaves, snow and footprints lie on it as they do on the lake house's garden.
import * as THREE from 'three';
import { boxGeo, cylGeo, planeGeo, Parts } from './geo.js';
import { natureMaterial, grassClumpGeometry } from './nature.js';
import { canvasTexture, speckle } from './carnegie.js';
import { seeded } from '../core/hash.js';
import { LOT, LOT_GROUND as G, STEPS, WALK_Y, ROAD_Y, BEDS, LAMPS, SIGN_POST, PLANTED, PARKING, BAY_ROWS, baysOf, PARKED, CAR, LOT_LIGHTS, FLAGPOLE, RAMP, LANDING, SHELTER, BIKE_RACK, landingHeight } from './carnegie-lot.js';
import { STREETS, STREET_PIECES } from './carnegie-town.js';

const slab = (joint) => canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.09);
  if (joint) { g.fillStyle = 'rgba(70,62,50,0.6)'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h); }
}, true);
/** A level surface over [x0, x1, z0, z1], its uvs in units of `u` × `v` metres from its corner, cut into pieces of 25 m. */
function level(r, u, v) {
  const [x0, x1, z0, z1] = r, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.round((x1 - x0) / 25)), 1), a = g.attributes.uv;
  g.rotateX(-Math.PI / 2);
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * (x1 - x0) / u, a.getY(i) * (z1 - z0) / v);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  return g;
}

/** A level surface over [x0, x1, z0, z1] in pieces of `seg` metres each way (the light and the haze follow them), its uvs
 *  in units of `u` × `v` metres from the world's origin (so neighbouring surfaces match). */
export function flat([x0, x1, z0, z1], u, v, seg = 12.5) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / seg)), Math.max(1, Math.ceil((z1 - z0) / seg)));
  g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / u, -pos.getZ(i) / v);
  return g;
}
/** The flag of the United States (the library's flagpole, the one across the street: carnegie-townscape.js). */
let FLAG = null;
export const flagTexture = () => (FLAG ||= canvasTexture(480, 252, (g, w2, h) => {
  const s = h / 13; for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#b22234'; g.fillRect(0, i * s, w2, s + 1); }
  g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w2 * 0.4, s * 7); g.fillStyle = '#f4f1ea';
  for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { g.beginPath(); g.arc(w2 * 0.4 * ((c * 2 + (r % 2 ? 2 : 1)) / 12), s * 7 * ((r + 1) / 10), h * 0.018, 0, 7); g.fill(); }
}));
/** Plain cars of no make (a body, the glass, a roof, wheels, lamps front and back; their front is +z before the turn):
 *  returns add(parts, x, z, turn, colour index) for these materials (`nat` makes them). */
export function carMaker(nat) {
  const paints = [0xb8bcc0, 0xe8e8e4, 0x26292d, 0x2c3e5c, 0x7a1f22, 0x5d646b, 0x8a8f94, 0x3b4a3d].map((color) => nat({ color, roughness: 0.35, metalness: 0.35 }));
  const tinted = nat({ color: 0x1d2328, roughness: 0.12, metalness: 0.5 }), tyre = nat({ color: 0x1a1a1a, roughness: 0.9 });
  const head = nat({ color: 0xd9d4c8, roughness: 0.3 }), tail = nat({ color: 0x8c1d1d, roughness: 0.4 }), up = new THREE.Vector3(0, 1, 0);
  return (p, x, z, rot, k, y = G) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), new THREE.Vector3(1, 1, 1));
    const at = (geo, mat, [px, py, pz]) => p.addMatrix(geo, mat, m.clone().multiply(new THREE.Matrix4().makeTranslation(px, py, pz)));
    const { l, w } = CAR;
    at(boxGeo(w, 0.62, l), paints[k], [0, 0.62, 0]); at(boxGeo(w - 0.14, 0.5, 2.35), tinted, [0, 1.17, -0.25]); at(boxGeo(w - 0.2, 0.06, 2.1), paints[k], [0, 1.45, -0.3]);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) at(cylGeo(0.33, 0.33, 0.24, 14).rotateZ(Math.PI / 2), tyre, [sx * (w / 2 - 0.1), 0.33, sz * (l / 2 - 0.82)]);
      at(boxGeo(0.34, 0.1, 0.04), head, [sx * (w / 2 - 0.3), 0.78, l / 2 + 0.005]); at(boxGeo(0.3, 0.1, 0.04), tail, [sx * (w / 2 - 0.3), 0.8, -l / 2 - 0.005]);
    }
  };
}

/** grass: the lawn's material (garden.js), lampGlass and pool: the glow of the lanterns and the light round their feet. */
export function grounds({ grass, lampGlass, pool, metal }) {
  const nat = (o, extra) => natureMaterial('plain', { fog: false, ...o }, extra);
  // (noLamps: the rooms' lamps would shine through the walls onto what lies behind them)
  const plain = nat({ map: slab(false), color: 0xe6e0d4, roughness: 0.92 }, { puddles: 0.3, litter: 0.3 });
  const jointed = nat({ map: slab(true), color: 0xe6e0d4, roughness: 0.92 }, { puddles: 0.6, litter: 0.5 });
  const steel = nat({ color: 0xb9bdc1, roughness: 0.35, metalness: 0.6 }), white = nat({ color: 0xf0eee8, roughness: 0.6 });
  const asphalt = nat({ roughness: 0.95, map: canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#6b6a68'; g.fillRect(0, 0, w, h); speckle(g, w, h, 26000, 0.16);
    g.strokeStyle = 'rgba(38,37,36,0.55)'; g.lineWidth = 2;                         // tarred cracks
    const r = seeded(12); for (let k = 0; k < 3; k++) { let x = r() * w, y = 40 + k * 160; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (r() - 0.35) * 46; y += (r() - 0.5) * 34; g.lineTo(x, y); } g.stroke(); }
  }, true) }, { puddles: 0.9, litter: 0.35, noLamps: true, key: ':unlit' });
  const yellow = nat({ color: 0xd0a53a, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mulch = nat({ roughness: 1, map: canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#5a4031'; g.fillRect(0, 0, w, h);
    const r = seeded(5), tones = ['#6d4d3a', '#4a3327', '#7c5b45', '#3d2a20', '#86664f'];
    for (let i = 0; i < 2600; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.fillStyle = tones[i % 5]; g.fillRect(-7, -1.6, 6 + r() * 12, 2 + r() * 3); g.restore(); }
  }, true) }, { litter: 0.6, noLamps: true, key: ':unlit' });

  const p = new Parts(), glow = new Parts(), pools = new Parts();
  // --- the streets of the town, their kerbs and walks (carnegie-town.js): Market Street with its double yellow line ----------
  const L = LOT, RP = STREET_PIECES;
  const gravel = nat({ color: 0x8a8378, roughness: 1, map: canvasTexture(256, 256, (g, w, h) => { g.fillStyle = '#9a9286'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.3); }, true) }, { puddles: 1, litter: 0.6, noLamps: true, key: ':unlit' });
  for (const [x0, x1, z0, z1, kerbed, id] of RP.roads) p.add(flat([x0, x1, z0, z1], 4, 4), id === 'alley' ? gravel : asphalt, [0, kerbed ? ROAD_Y : G + 0.012, 0]);
  {
    const M = STREETS[0], cuts = STREETS.filter((s) => s.kerb && s.along === 'z' && s.r[2] < M.r[2]).map((s) => [s.r[0], s.r[1]]);
    let x = M.r[0];
    for (const [a, b] of [...cuts.sort((u, v) => u[0] - v[0]), [M.r[1], M.r[1]]]) {
      for (const z of [-0.11, 0.11]) if (a - x > 0.5) p.add(flat([x, a, L.middle + z - 0.05, L.middle + z + 0.05], 4, 4, 25), yellow, [0, ROAD_Y + 0.006, 0]);
      x = b;
    }
  }
  for (const [x0, x1, z0, z1] of RP.kerbs) {                                // (in pieces: the light and the haze follow them)
    const alongX = x1 - x0 > z1 - z0, len = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.ceil(len / 25)), d = alongX ? z1 - z0 : x1 - x0;
    for (let i = 0; i < n; i++) {
      const a = (alongX ? x0 : z0) + len * i / n, c = a + len / n / 2;
      p.add(alongX ? boxGeo(len / n, 0.3, d) : boxGeo(d, 0.3, len / n), plain, alongX ? [c, WALK_Y + 0.012 - 0.15, (z0 + z1) / 2] : [(x0 + x1) / 2, WALK_Y + 0.012 - 0.15, c]);
    }
  }
  for (const r of RP.walks) p.add(flat(r, 1.85, 1.9), jointed, [0, WALK_Y, 0]);
  const W = L.walk, w = W[1] - W[0];
  p.add(level([W[0], W[1], STEPS.z1 - 0.05, W[3] + 0.01], w / 3, 1.85), jointed, [0, WALK_Y + 0.002, 0]);
  // (the edge of the slabs above the lawn)
  for (const s of [-1, 1]) p.add(boxGeo(0.02, 0.12, W[3] - STEPS.z1), plain, [s * (w / 2), WALK_Y - 0.06, (W[3] + STEPS.z1) / 2]);
  // along the side of today's main door: the wide walk by the car park, out to the pavement
  p.add(level(L.side, 1.6, 1.85), jointed, [0, WALK_Y + 0.001, 0]);

  // --- the steps --------------------------------------------------------------------------------------------------------------
  const S = STEPS, Y = S.y, bottom = G - 0.1, block = (x0, x1, y1, z0, z1) => p.add(boxGeo(x1 - x0, y1 - bottom, z1 - z0), plain, [(x0 + x1) / 2, (y1 + bottom) / 2, (z0 + z1) / 2]);
  block(-S.x, S.x, Y, 5.5, S.z0);
  for (let i = 1; i < S.n; i++) block(-S.x, S.x, Y - S.rise * i, S.z0 + (i - 1) * S.run - 0.02, S.z0 + i * S.run);
  for (let i = 0; i < S.n - 1; i++) p.add(boxGeo(S.x * 2, 0.035, 0.03), plain, [0, Y - S.rise * i - 0.02, S.z0 + i * S.run + 0.012]);    // the nosings
  const pipe = (a, b, r = 0.021) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    p.addMatrix(cylGeo(r, r, len, 10), steel, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  };
  const zt = S.z0 + 0.12, zb = S.z1 - 0.08, yb = Y - S.rise * (S.n - 1), top = Y + 0.9;
  const rail = (x, y0, y1) => {                                              // y0, y1: what its two posts stand on
    pipe([x, y0, zt], [x, top, zt]); pipe([x, y1, zb], [x, yb + top + 0.12, zb]);
    pipe([x, top, zt], [x, yb + top + 0.12, zb]); pipe([x, top, zt], [x, top, zt - 0.3]); pipe([x, top, zt - 0.3], [x, top - 0.18, zt - 0.3]);
    pipe([x, yb + top + 0.12, zb], [x, yb + top + 0.06, zb + 0.26]);
    pipe([x, (y0 + top) / 2, zt], [x, (y1 + yb + top + 0.12) / 2, zb], 0.015);
  };
  for (const s of [-1, 1]) {
    const a = s < 0 ? -S.x - S.cheek : S.x, b = a + S.cheek;
    block(a, b, Y + 0.06, 5.5, 8.5); block(a, b, Y - 0.5, 8.5, S.z1 + 0.2);
    rail(s * (S.x + S.cheek / 2), Y + 0.06, Y - 0.5);
  }
  rail(-0.06, Y - S.rise, Y - S.rise * (S.n - 1)); rail(0.06, Y - S.rise, Y - S.rise * (S.n - 1));

  // --- the landing before the main door, its three steps down to the wide walk and the ramp off it along the wing: concrete,
  // steel rails on posts along their edges, the ramp's inner rail sweeping round its foot to the walk (carnegie-lot.js)
  {
    const P = LANDING, A = RAMP, at = (x, z) => landingHeight(x, z);
    /** A solid of concrete over [x0, x1] × [zb, za], its top sloping from ya at za to yb at zb; uvs in metres. */
    const solid = (x0, x1, zb, za, ya, yb) => {
      const g = new THREE.BoxGeometry(1, 1, 1), pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) > 0 ? x1 : x0, z = pos.getZ(i) > 0 ? za : zb, y = pos.getY(i) > 0 ? (z === za ? ya : yb) : bottom;
        pos.setXYZ(i, x, y, z);
        if (Math.abs(nrm.getY(i)) > 0.5) uv.setXY(i, x / 1.6, z / 1.6); else if (Math.abs(nrm.getX(i)) > 0.5) uv.setXY(i, z / 1.6, y / 1.6); else uv.setXY(i, x / 1.6, y / 1.6);
      }
      g.computeVertexNormals();
      p.add(g, plain);
    };
    const back = P.x0 + (P.n - 1) * P.run;                                   // (behind the steps: the landing itself)
    solid(back, P.x1, P.z0, P.z1, P.y, P.y);
    solid(P.x0, back, P.z0, P.s0, P.y, P.y); solid(P.x0, back, P.s1, P.z1, P.y, P.y);
    for (let i = 0; i < P.n - 1; i++) {
      solid(P.x0 + i * P.run, back, P.s0, P.s1, WALK_Y + (i + 1) * P.rise, WALK_Y + (i + 1) * P.rise);
      p.add(boxGeo(0.03, 0.035, P.s1 - P.s0), plain, [P.x0 + i * P.run + 0.012, WALK_Y + (i + 1) * P.rise - 0.02, (P.s0 + P.s1) / 2]);   // the nosings
    }
    p.add(boxGeo(0.03, 0.035, P.s1 - P.s0), plain, [back + 0.012, P.y - 0.02, (P.s0 + P.s1) / 2]);
    solid(A.x0, A.x1, A.z1, A.z0, P.y, WALK_Y);
    p.add(new THREE.CircleGeometry(A.r, 20, 0, Math.PI / 2), plain, [A.x0, WALK_Y + 0.003, A.z1], [-Math.PI / 2, 0, 0]);
    const hi = 0.9, mid = 0.45;
    const run = (pts) => {                                                   // a rail along [x, z] points, a post at each
      const ys = pts.map(([x, z]) => at(x, z));
      pts.forEach(([x, z], i) => pipe([x, ys[i], z], [x, ys[i] + hi + 0.02, z], 0.026));
      for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; pipe([a[0], ys[i - 1] + hi, a[1]], [b[0], ys[i] + hi, b[1]]); pipe([a[0], ys[i - 1] + mid, a[1]], [b[0], ys[i] + mid, b[1]], 0.015); }
    };
    const line = (x0, z0, x1, z1, n) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]);
    run(line(A.x0 + 0.04, A.z1, A.x0 + 0.04, P.s0 - 0.06, 5));                          // along the walk: the ramp and the landing up to the steps
    run([[P.x1 - 0.06, P.z0 + 0.04], ...line(A.x1 - 0.04, P.z0 + 0.04, A.x1 - 0.04, A.z1, 4),          // beside the bed: the landing's end, the ramp, round its foot
      ...Array.from({ length: 4 }, (_, i) => { const a = (i + 1) / 4 * Math.PI / 2, r = A.r - 0.04; return [A.x0 + r * Math.cos(a), A.z1 - r * Math.sin(a)]; })]);
    run(line(P.x0 + 0.04, P.s1 + 0.06, P.x0 + 0.04, P.z1 - 0.04, 1).concat([[P.x1 - 0.06, P.z1 - 0.04]]));
    for (const z of [P.s0 + 0.06, P.s1 - 0.06]) {                           // handrails down the steps
      pipe([back + 0.15, P.y, z], [back + 0.15, P.y + hi + 0.02, z], 0.026); pipe([P.x0 - 0.2, WALK_Y, z], [P.x0 - 0.2, WALK_Y + hi + 0.02, z], 0.026);
      pipe([back + 0.15, P.y + hi, z], [P.x0 - 0.2, WALK_Y + hi, z]);
    }
  }

  // --- the beds and their striped tufts ------------------------------------------------------------------------------------------
  for (const b of BEDS) p.add(level(b, 1.6, 1.6), mulch, [0, G + 0.03, 0]);
  const rnd = seeded(61), tufts = [];
  for (const [i, b] of BEDS.entries()) for (let k = 0, n = Math.round((b[1] - b[0]) * (b[3] - b[2]) * (i === 2 || i === 3 ? 1.1 : 0.45)); k < n; k++) {
    const x = b[0] + 0.3 + rnd() * (b[1] - b[0] - 0.6), z = b[2] + 0.25 + rnd() * (b[3] - b[2] - 0.5);
    if (PLANTED.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[3] + 0.2) || tufts.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.55)) continue;
    tufts.push([x, z]);
  }
  const m = new THREE.InstancedMesh(grassClumpGeometry({ blades: 26, h: 0.46, spread: 0.1, width: 0.016, bend: 1.0, seed: 9, segs: 4 }), grass, tufts.length), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  tufts.forEach(([x, z], i) => {
    const s = 0.8 + rnd() * 0.45;
    m.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, G + 0.03, z), q.setFromAxisAngle(up, rnd() * 6.3), new THREE.Vector3(s, s, s)));
    m.setColorAt(i, rnd() < 0.7 ? c.setRGB(0.42, 0.48, 0.2) : c.setRGB(0.2, 0.32, 0.09));
  });
  m.castShadow = false; m.receiveShadow = true; m.userData.noAO = true; m.computeBoundingSphere(); m.name = 'lilyturf';

  // --- the lamps and the sign ------------------------------------------------------------------------------------------------------
  for (const [x, z] of LAMPS) {
    p.add(cylGeo(0.05, 0.075, 2.8, 12), metal, [x, G + 1.4, z]); p.add(cylGeo(0.11, 0.17, 0.5, 12), metal, [x, G + 0.25, z]);
    p.add(cylGeo(0.13, 0.07, 0.1, 12), metal, [x, G + 2.83, z]);
    glow.add(new THREE.SphereGeometry(0.21, 20, 14), lampGlass, [x, G + 3.07, z]);
    pools.add(planeGeo(6.5, 6.5), pool, [x, G + 0.045, z], [-Math.PI / 2, 0, 0]);
  }
  // --- the car parks: asphalt, white lines between the bays, cars, tall lights ---------------------------------------------
  const lotY = WALK_Y + 0.004, lines = nat({ color: 0xe9e7df, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  for (const r of PARKING) p.add(level(r, 4, 4), asphalt, [0, lotY, 0]);
  const stop = nat({ color: 0xc9c3b6, roughness: 0.95 });
  for (const row of BAY_ROWS) {
    const [x0, x1, z0, z1] = row.r, bays = baysOf(row);
    if (row.slant) {                                                          // (along z: from the aisle to the head, at an angle)
      const depth = x1 - x0, len = Math.hypot(depth, row.slant), ax = row.head > 0 ? x0 : x1, ux = row.head * depth / len, uz = row.slant / len, turn = Math.atan2(ux, uz);
      for (const c of bays) p.add(planeGeo(len - 0.3, 0.1), lines, [ax + ux * (len / 2 + 0.15), lotY + 0.004, c + uz * (len / 2 + 0.15)], [-Math.PI / 2, 0, Math.atan2(-uz, ux)]);
      if (row.stops) for (let i = 0; i + 1 < bays.length; i++) { const c = (bays[i] + bays[i + 1]) / 2, s = len - 0.6; p.add(boxGeo(1.8, 0.12, 0.16), stop, [ax + ux * s, lotY + 0.06, c + uz * s], [0, turn, 0]); }
      continue;
    }
    for (const c of bays) {
      if (row.along === 'z') p.add(planeGeo(x1 - x0 - 0.3, 0.1), lines, [(x0 + x1) / 2 + row.head * 0.15, lotY + 0.004, c], [-Math.PI / 2, 0, 0]);
      else p.add(planeGeo(0.1, z1 - z0 - 0.3), lines, [c, lotY + 0.004, (z0 + z1) / 2 + row.head * 0.15], [-Math.PI / 2, 0, 0]);
    }
    // the wheel stops at the head of each bay, 60 cm in from its end
    if (row.stops) for (let i = 0; i + 1 < bays.length; i++) {
      const c = (bays[i] + bays[i + 1]) / 2;
      if (row.along === 'z') p.add(boxGeo(0.16, 0.12, 1.8), stop, [row.head > 0 ? x1 - 0.6 : x0 + 0.6, lotY + 0.06, c]);
      else p.add(boxGeo(1.8, 0.12, 0.16), stop, [c, lotY + 0.06, row.head > 0 ? z1 - 0.6 : z0 + 0.6]);
    }
  }
  const car = carMaker(nat);
  for (const [x, z, rot, k] of PARKED) car(p, x, z, rot, k);
  // the tall lights round the car parks: by the street a curved arm with a cobra head over the way out, as in the street
  // photographs; behind, a plain box on the post
  for (const [x, z] of LOT_LIGHTS) {
    p.add(cylGeo(0.07, 0.1, 7.6, 10), metal, [x, G + 3.8, z]); p.add(cylGeo(0.2, 0.24, 0.5, 10), metal, [x, G + 0.25, z]);
    if (z > 0) {
      for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI / 2, a1 = (i + 1) / 6 * Math.PI / 2, r = 1.1; pipe([x, G + 7.0 + Math.sin(a0) * r, z + (1 - Math.cos(a0)) * r], [x, G + 7.0 + Math.sin(a1) * r, z + (1 - Math.cos(a1)) * r], 0.05); }
      p.add(boxGeo(0.34, 0.14, 0.75), metal, [x, G + 8.12, z + 1.45]); glow.add(boxGeo(0.26, 0.02, 0.55), lampGlass, [x, G + 8.04, z + 1.45]);
      pools.add(planeGeo(11, 11), pool, [x, G + 0.05, z + 1.4], [-Math.PI / 2, 0, 0]);
      continue;
    }
    p.add(boxGeo(0.5, 0.16, 0.8), metal, [x, G + 7.65, z]);
    glow.add(boxGeo(0.4, 0.02, 0.66), lampGlass, [x, G + 7.56, z]);
    pools.add(planeGeo(11, 11), pool, [x, G + 0.05, z], [-Math.PI / 2, 0, 0]);
  }
  // --- the open shelter behind the house: four black posts under a flat roof on a pad of concrete (the bench under it is a
  // seat of layout.js); the bike rack of two hoops on its pad by the north wall
  {
    const S = SHELTER, black = nat({ color: 0x1d1f21, roughness: 0.55, metalness: 0.4 }), roofing = nat({ color: 0x2a2c2e, roughness: 0.7, metalness: 0.3 });
    p.add(level([S.x - S.w / 2 - 0.4, S.x + S.w / 2 + 0.4, S.z - S.d / 2 - 0.4, S.z + S.d / 2 + 0.4], 1.6, 1.6), plain, [0, WALK_Y + 0.006, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(boxGeo(0.08, S.h, 0.08), black, [S.x + sx * (S.w / 2 - 0.08), WALK_Y + S.h / 2, S.z + sz * (S.d / 2 - 0.08)]);
    p.add(boxGeo(S.w + 0.3, 0.08, S.d + 0.3), roofing, [S.x, WALK_Y + S.h + 0.06, S.z], [0.05, 0, 0]);
    for (const sz of [-1, 1]) p.add(boxGeo(S.w + 0.3, 0.16, 0.04), black, [S.x, WALK_Y + S.h + 0.02 - sz * 0.04, S.z + sz * (S.d / 2 + 0.15)]);
    const BR = BIKE_RACK;
    p.add(level([BR.x - 0.75, BR.x + 0.75, BR.z - 1.4, BR.z + 1.4], 1.6, 1.6), plain, [0, WALK_Y + 0.006, 0]);
    for (const dz of [-0.45, 0.45]) {
      const z = BR.z + dz, hoop = 0.42, top = 0.78;
      pipe([BR.x - hoop, WALK_Y, z], [BR.x - hoop, WALK_Y + top, z], 0.026); pipe([BR.x + hoop, WALK_Y, z], [BR.x + hoop, WALK_Y + top, z], 0.026);
      for (let i = 0; i < 6; i++) { const a0 = Math.PI - i / 6 * Math.PI, a1 = Math.PI - (i + 1) / 6 * Math.PI; pipe([BR.x + Math.cos(a0) * hoop, WALK_Y + top + Math.sin(a0) * 0.16, z], [BR.x + Math.cos(a1) * hoop, WALK_Y + top + Math.sin(a1) * 0.16, z], 0.026); }
    }
  }
  // --- the flag on its pole by the main door, flying back along the house in a light breeze (four strips, a little wave)
  const F = FLAGPOLE, gold = nat({ color: 0xc9a54e, roughness: 0.3, metalness: 0.8 });
  p.add(cylGeo(0.045, 0.075, F.h, 12), steel, [F.x, WALK_Y + F.h / 2, F.z]); p.add(new THREE.SphereGeometry(0.09, 14, 10), gold, [F.x, WALK_Y + F.h + 0.06, F.z]);
  const granite = nat({ color: 0x8f8b86, roughness: 0.5 });
  p.add(boxGeo(1.2, 0.24, 1.2), granite, [F.x, WALK_Y + 0.12, F.z]); p.add(boxGeo(0.72, 0.2, 0.72), granite, [F.x, WALK_Y + 0.34, F.z]);
  p.add(boxGeo(0.5, 0.42, 1.7), granite, [F.x, WALK_Y + 0.21, F.z - 1.7]);       // the bench beside it
  const flag = nat({ side: THREE.DoubleSide, roughness: 0.8, map: flagTexture() });
  const FW = 1.8, FH = 0.95, n = 4, pts = Array.from({ length: n + 1 }, (_, i) => [F.x + 0.1 * Math.sin(i * 1.7), F.z - 0.08 - i * FW / n]);
  for (let i = 0; i < n; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), strip = planeGeo(len, FH), uv = strip.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / n);
    p.add(strip, flag, [(ax + bx) / 2, G + F.h - 0.15 - FH / 2, (az + bz) / 2], [0, Math.atan2(-(bz - az), bx - ax), 0]);
  }

  // --- the sign by the walk, as in films of the front: a cream panel whose top rises in an arch, edged in rose, the name
  // in dark letters, on a footing of brick
  const T = SIGN_POST, Wp = 1.8, Hp = 1.0, Ra = 0.42, foot = 0.42, d = 0.28, y0 = G + foot;
  // (lighter than in the films, as the house's stone: the front never sees the sun here, carnegie-outside.js)
  const cream = nat({ color: new THREE.Color(0xece2c8).multiplyScalar(1.6), roughness: 0.8 }), rose = nat({ color: new THREE.Color(0xc9787a).multiplyScalar(1.45), roughness: 0.7 });
  const brick = nat({ roughness: 0.9, map: canvasTexture(512, 110, (g, w2, h) => {
    g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, w2, h);
    const tones = ['#6e2f2a', '#7b3a31', '#5f2924', '#84433a'], bw = 52, bh = 17;
    for (let r = 0, y = 2; y < h; r++, y += bh + 3) for (let x = r % 2 ? -bw / 2 : 0; x < w2; x += bw + 3) { g.fillStyle = tones[(r * 7 + Math.round(x)) % 4]; g.fillRect(x, y, bw, bh); }
    speckle(g, w2, h, 1500, 0.08);
  }) });
  const face = new THREE.Shape(); face.moveTo(-Wp / 2, 0); face.lineTo(Wp / 2, 0); face.lineTo(Wp / 2, Hp); face.lineTo(Ra, Hp); face.absarc(0, Hp, Ra, 0, Math.PI, false); face.lineTo(-Wp / 2, Hp); face.closePath();
  const body = new THREE.ExtrudeGeometry(face, { depth: d, bevelEnabled: false, curveSegments: 20 }); body.translate(0, 0, -d / 2);
  p.add(body, cream, [T.x, y0, T.z]);
  // the rose edge along the top: over the shoulders (a little beyond the sides) and round the arch
  const t = 0.075, o = 0.08, ro = Ra + t, a = Math.asin(t / ro), cap = new THREE.Shape();
  cap.moveTo(-Wp / 2 - o, Hp); cap.lineTo(-Ra, Hp); cap.absarc(0, Hp, Ra, Math.PI, 0, true); cap.lineTo(Wp / 2 + o, Hp); cap.lineTo(Wp / 2 + o, Hp + t);
  cap.lineTo(ro * Math.cos(a), Hp + t); cap.absarc(0, Hp, ro, a, Math.PI - a, false); cap.lineTo(-Wp / 2 - o, Hp + t); cap.closePath();
  const band = new THREE.ExtrudeGeometry(cap, { depth: d + 0.08, bevelEnabled: false, curveSegments: 20 }); band.translate(0, 0, -(d + 0.08) / 2);
  p.add(band, rose, [T.x, y0 + 0.001, T.z]);
  p.add(boxGeo(Wp + 0.15, foot, d + 0.14), brick, [T.x, G + foot / 2, T.z]);
  p.add(boxGeo(Wp + 0.22, 0.05, d + 0.2), cream, [T.x, y0 - 0.01, T.z]);
  // the lettering on both faces (shape coordinates as the picture's: no logo, the name and the year)
  const high = Hp + Ra, px = 500, letters = nat({ color: new THREE.Color(1.6, 1.6, 1.6), roughness: 0.8, map: canvasTexture(Wp * px, high * px, (g, w2, h) => {
    g.fillStyle = '#ece2c8'; g.fillRect(0, 0, w2, h); speckle(g, w2, h, 3000, 0.05);
    g.textAlign = 'center'; g.textBaseline = 'middle'; const at = (y) => (high - y) * px;
    g.fillStyle = '#3a2419'; g.font = '700 124px Georgia, "Times New Roman", serif';
    for (const [text, y] of [['MARION', 0.8], ['CARNEGIE', 0.575], ['LIBRARY', 0.35]]) { g.fillStyle = 'rgba(255,250,235,0.6)'; g.fillText(text, w2 / 2 + 2, at(y) + 3, w2 - 70); g.fillStyle = '#3a2419'; g.fillText(text, w2 / 2, at(y), w2 - 70); }
    g.font = '700 50px Georgia, "Times New Roman", serif'; g.fillText('Established 1916', w2 / 2, at(0.15), w2 - 260);
  }) });
  const plate = new THREE.ShapeGeometry(face, 20), uv = plate.attributes.uv, pos = plate.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + Wp / 2) / Wp, pos.getY(i) / high);
  for (const s of [1, -1]) p.add(plate.clone(), letters, [T.x, y0, T.z + s * (d / 2 + 0.003)], [0, s > 0 ? 0 : Math.PI, 0]);

  const g = p.build({ name: 'carnegie-grounds' });
  g.add(glow.build({ name: 'ground-lamps', castShadow: false }), pools.build({ name: 'ground-pools', castShadow: false, receiveShadow: false }), m);
  g.traverse((o) => { if (o.isMesh) { o.userData.noAO = true; if (o.material === pool) o.renderOrder = 2; else o.receiveShadow = true; } });
  return g;
}
