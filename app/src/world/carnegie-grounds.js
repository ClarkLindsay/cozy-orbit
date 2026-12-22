// The grounds of the Marion Carnegie Library, built from the numbers in carnegie-lot.js for garden.js: the front steps
// with their cheek walls and pipe rails, the concrete walk, the pavement with its kerb and the street in front, beds of
// bark mulch with striped lilyturf, globe lamps on black posts and the white sign. All of it is of the garden's own
// materials (nature.js), so rain, puddles, leaves, snow and footprints lie on it as they do on the lake house's garden.
import * as THREE from 'three';
import { boxGeo, cylGeo, planeGeo, Parts } from './geo.js';
import { natureMaterial, grassClumpGeometry } from './nature.js';
import { canvasTexture, speckle } from './carnegie.js';
import { seeded } from '../core/hash.js';
import { LOT, LOT_GROUND as G, STEPS, WALK_Y, ROAD_Y, BEDS, LAMPS, SIGN_POST, PLANTED } from './carnegie-lot.js';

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
  // --- the street, its kerbs and the pavement -----------------------------------------------------------------------------
  const L = LOT, R = L.road, V = L.pavement;
  p.add(level(R, 4, 4), asphalt, [0, ROAD_Y, 0]);
  for (const z of [-0.11, 0.11]) p.add(level([R[0], R[1], L.middle + z - 0.05, L.middle + z + 0.05], 4, 4), yellow, [0, ROAD_Y + 0.006, 0]);
  for (let x = V[0]; x < V[1]; x += 25) {                                     // (in pieces: the light and the haze follow them)
    p.add(boxGeo(25, 0.3, R[2] - V[3] + 0.08), plain, [x + 12.5, WALK_Y + 0.012 - 0.15, (R[2] + V[3]) / 2 - 0.04]);
    p.add(boxGeo(25, 0.3, 0.26), plain, [x + 12.5, WALK_Y + 0.012 - 0.15, R[3] + 0.13]);
  }
  p.add(level(V, 1.85, 1.9), jointed, [0, WALK_Y, 0]);
  const W = L.walk, w = W[1] - W[0];
  p.add(level([W[0], W[1], STEPS.z1 - 0.05, W[3] + 0.01], w / 3, 1.85), jointed, [0, WALK_Y + 0.002, 0]);
  // (the edge of the slabs above the lawn)
  for (const s of [-1, 1]) p.add(boxGeo(0.02, 0.12, W[3] - STEPS.z1), plain, [s * (w / 2), WALK_Y - 0.06, (W[3] + STEPS.z1) / 2]);
  // the way from today's front door, at the side, out to the pavement
  for (const r of [L.entry, L.path]) p.add(level(r, 1.85, 1.85), jointed, [0, WALK_Y + 0.001, 0]);

  // --- the steps --------------------------------------------------------------------------------------------------------------
  const S = STEPS, bottom = G - 0.1, block = (x0, x1, y1, z0, z1) => p.add(boxGeo(x1 - x0, y1 - bottom, z1 - z0), plain, [(x0 + x1) / 2, (y1 + bottom) / 2, (z0 + z1) / 2]);
  block(-S.x, S.x, 0, 5.5, S.z0);
  for (let i = 1; i < S.n; i++) block(-S.x, S.x, -S.rise * i, S.z0 + (i - 1) * S.run - 0.02, S.z0 + i * S.run);
  for (let i = 0; i < S.n - 1; i++) p.add(boxGeo(S.x * 2, 0.035, 0.03), plain, [0, -S.rise * i - 0.02, S.z0 + i * S.run + 0.012]);    // the nosings
  const pipe = (a, b, r = 0.021) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    p.addMatrix(cylGeo(r, r, len, 10), steel, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  };
  const zt = S.z0 + 0.12, zb = S.z1 - 0.08, yb = -S.rise * (S.n - 1) + 0.0, top = 0.9;
  const rail = (x, y0, y1) => {                                              // y0, y1: what its two posts stand on
    pipe([x, y0, zt], [x, top, zt]); pipe([x, y1, zb], [x, yb + top + 0.12, zb]);
    pipe([x, top, zt], [x, yb + top + 0.12, zb]); pipe([x, top, zt], [x, top, zt - 0.3]); pipe([x, top, zt - 0.3], [x, top - 0.18, zt - 0.3]);
    pipe([x, yb + top + 0.12, zb], [x, yb + top + 0.06, zb + 0.26]);
    pipe([x, (y0 + top) / 2, zt], [x, (y1 + yb + top + 0.12) / 2, zb], 0.015);
  };
  for (const s of [-1, 1]) {
    const a = s < 0 ? -S.x - S.cheek : S.x, b = a + S.cheek;
    block(a, b, 0.06, 5.5, 8.5); block(a, b, -0.5, 8.5, S.z1 + 0.2);
    rail(s * (S.x + S.cheek / 2), 0.06, -0.5);
  }
  rail(-0.06, -S.rise, -S.rise * (S.n - 1)); rail(0.06, -S.rise, -S.rise * (S.n - 1));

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
  const T = SIGN_POST;
  for (const s of [-1, 1]) { p.add(boxGeo(0.13, 2.1, 0.13), white, [T.x + s * 0.92, G + 0.95, T.z]); p.add(new THREE.SphereGeometry(0.1, 14, 10), white, [T.x + s * 0.92, G + 2.08, T.z]); }
  const board = nat({ roughness: 0.6, map: canvasTexture(768, 512, (g, w2, h) => {
    g.fillStyle = '#f0eee8'; g.fillRect(0, 0, w2, h); g.strokeStyle = '#2b3440'; g.lineWidth = 6; g.strokeRect(18, 18, w2 - 36, h - 36);
    g.fillStyle = '#20282f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 150px "Cormorant Garamond", Georgia, serif'; g.fillText('MCL', w2 / 2, 130);
    g.font = '700 78px "Cormorant Garamond", Georgia, serif'; g.fillText('Marion Carnegie Library', w2 / 2, 275, w2 - 80);
    g.font = '600 46px "Cormorant Garamond", Georgia, serif'; g.fillText('Marion, Illinois · 1916', w2 / 2, 385, w2 - 90);
  }) });
  p.add(boxGeo(1.72, 1.16, 0.06), white, [T.x, G + 1.25, T.z]);
  p.add(planeGeo(1.66, 1.1), board, [T.x, G + 1.25, T.z + 0.032]); p.add(planeGeo(1.66, 1.1), board, [T.x, G + 1.25, T.z - 0.032], [0, Math.PI, 0]);

  const g = p.build({ name: 'carnegie-grounds' });
  g.add(glow.build({ name: 'ground-lamps', castShadow: false }), pools.build({ name: 'ground-pools', castShadow: false, receiveShadow: false }), m);
  g.traverse((o) => { if (o.isMesh) { o.userData.noAO = true; if (o.material === pool) o.renderOrder = 2; else o.receiveShadow = true; } });
  return g;
}
