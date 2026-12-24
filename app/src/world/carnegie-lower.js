// The lower floor of the Marion Carnegie Library (carnegie-storeys.js): the lobby at the foot of the stairs, the
// Children's Department under the wing, and under the reading room the meeting room with the stage of the story corner,
// the activity room and the blue room with the new books. What stands in them follows photographs; where the rooms lie
// is a guess. The murals and pictures are drawn for this model, they are not copies of the ones on those walls.
import * as THREE from 'three';
import { cylGeo, sphereGeo, torusGeo, seeded } from './geo.js';
import { Kit, S, paint, shine, CHROME, BLACK, WHITE } from './carnegie-kit.js';
import { DOWN, FLIGHTS, LOW_WINDOW, LOWER, SIDE, STAGE, STEPS, VESTIBULE, WELL } from './carnegie-lot.js';
import { FRONT_WINDOWS, END_WINDOWS, WING_WINDOWS } from './carnegie-layout.js';

const H = LOWER.h, PI = Math.PI;
const lab = (de, en) => ({ de, en });
export const LOWER_WINDOWS = { front: FRONT_WINDOWS.at, east: END_WINDOWS.at, west: END_WINDOWS.at, wing: WING_WINDOWS.at };   // (under those of the main floor)

// ------------------------------------------------------------------------------------------------ the pictures
const blob = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const poly = (g, col, ...pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const oval = (g, col, x, y, a, b, turn = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill(); };
const cloud = (g, x, y, r) => { for (const [a, b, k] of [[-1, 0.1, 0.62], [0, -0.25, 0.85], [0.95, 0.1, 0.6], [0.3, 0.2, 0.7], [-0.5, 0.25, 0.6]]) blob(g, x + a * r, y + b * r, k * r, '#f4f7f5'); };
/** A small rabbit, sitting. */
function rabbit(g, x, y, k, fur = '#b98e63', scarf = null) {
  oval(g, fur, x, y - 0.42 * k, 0.3 * k, 0.4 * k); blob(g, x, y - 0.95 * k, 0.24 * k, fur);
  for (const s of [-1, 1]) {
    oval(g, fur, x + s * 0.11 * k, y - 1.38 * k, 0.075 * k, 0.3 * k, s * 0.12); oval(g, fur, x + s * 0.18 * k, y - 0.05 * k, 0.16 * k, 0.08 * k);
    blob(g, x + s * 0.09 * k, y - 0.99 * k, 0.03 * k, '#1c1410');
  }
  blob(g, x, y - 0.36 * k, 0.17 * k, '#efe0c8'); blob(g, x, y - 0.89 * k, 0.03 * k, '#7a3a34');
  if (scarf) { g.fillStyle = scarf; g.fillRect(x - 0.2 * k, y - 0.76 * k, 0.4 * k, 0.09 * k); g.fillRect(x + 0.04 * k, y - 0.76 * k, 0.09 * k, 0.3 * k); }
}
/** The burrow under the old tree: warm earth walls, a round door, a dresser with crocks, roots overhead. */
function burrow(g, w, h, part) {
  const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, '#d7a660'); e.addColorStop(1, '#c0833f'); g.fillStyle = e; g.fillRect(0, 0, w, h);
  const r = seeded(part + 3);
  for (let i = 0; i < 170; i++) oval(g, `rgba(${r() < 0.5 ? '255,220,150' : '120,66,24'},.12)`, r() * w, r() * h, 12 + r() * 34, 8 + r() * 18, r() * 3);
  g.strokeStyle = '#5d3b20'; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.lineWidth = 34 - i * 4; g.beginPath(); g.moveTo(-10, 8 + i * 6); g.bezierCurveTo(w * 0.3, 40 + i * 9, w * 0.6, -14 + i * 8, w + 10, 22 + i * 13); g.stroke(); }
  if (!part) {
    g.fillStyle = '#7d4f2a'; g.fillRect(w * 0.08, h * 0.3, w * 0.38, h * 0.58); g.fillStyle = '#a9713d'; for (const y of [0.34, 0.5, 0.66]) g.fillRect(w * 0.1, h * y, w * 0.34, h * 0.12);
    ['#5b87a8', '#d9c9a4', '#a8463a', '#6f8f5a', '#5b87a8', '#e2b64f'].forEach((c, i) => { const x = w * (0.15 + (i % 3) * 0.12), y = h * (0.43 + Math.floor(i / 3) * 0.16); blob(g, x, y, h * 0.035, c); g.fillRect(x - h * 0.02, y - h * 0.055, h * 0.04, h * 0.03); });
    blob(g, w * 0.74, h * 0.56, h * 0.27, '#5d3b20'); blob(g, w * 0.74, h * 0.56, h * 0.235, '#6f8f4e'); blob(g, w * 0.82, h * 0.57, h * 0.016, '#e2b64f');
    g.fillStyle = 'rgba(40,60,30,.35)'; for (let i = 0; i < 5; i++) g.fillRect(w * 0.74 - h * 0.2 + i * h * 0.09, h * 0.38, 3, h * 0.36);
  } else {
    blob(g, w * 0.3, h * 0.42, h * 0.16, '#5d3b20'); blob(g, w * 0.3, h * 0.42, h * 0.13, '#8fb9cf');
    g.fillStyle = '#5d3b20'; g.fillRect(w * 0.3 - 3, h * 0.29, 6, h * 0.26); g.fillRect(w * 0.3 - h * 0.13, h * 0.42 - 3, h * 0.26, 6);
    rabbit(g, w * 0.5, h * 0.92, h * 0.28, '#b98e63', '#7b4a8a'); rabbit(g, w * 0.72, h * 0.93, h * 0.19, '#d8c3a2', '#c9553d'); rabbit(g, w * 0.87, h * 0.93, h * 0.16, '#8d6a4b', '#4a8a7a');
    for (const x of [0.1, 0.15, 0.2]) poly(g, '#e8743b', [w * x, h * 0.78], [w * (x + 0.03), h * 0.78], [w * (x + 0.015), h * 0.93]);
  }
  g.fillStyle = '#8c5a2c'; g.fillRect(0, h * 0.95, w, h * 0.05);
}
const quilts = [
  (g, w, h) => {
    g.fillStyle = '#f0e6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#232326';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2 && (i < 1 || i > 4 || j < 1 || j > 7)) g.fillRect(i * w / 6, j * h / 9, w / 6, h / 9);
    ['#e8743b', '#f0b429', '#3a7d6a', '#2f5f8f'].forEach((c, i) => { const x = 0.24 + i * 0.13; g.fillStyle = c; g.fillRect(w * x, h * 0.3, w * 0.1, h * 0.5); poly(g, '#e9cfa0', [w * x, h * 0.3], [w * (x + 0.1), h * 0.3], [w * (x + 0.05), h * 0.18]); });
  },
  (g, w, h) => {
    g.fillStyle = '#7f9f6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfe0dc'; g.fillRect(0, 0, w, h * 0.45);
    [['#e9e2cf', '#7a5a86', 0.05], ['#f0c95a', '#a8463a', 0.37], ['#cfe3d0', '#3f6f73', 0.68]].forEach(([a, b, x], i) => { const y = 0.36 + (i % 2) * 0.05; g.fillStyle = a; g.fillRect(w * x, h * y, w * 0.27, h * 0.36); poly(g, b, [w * (x - 0.03), h * y], [w * (x + 0.3), h * y], [w * (x + 0.135), h * 0.14]); g.fillStyle = b; g.fillRect(w * (x + 0.1), h * 0.55, w * 0.08, h * 0.17); });
    for (const x of [0.12, 0.5, 0.88]) blob(g, w * x, h * 0.86, h * 0.08, '#3f6a3a');
  },
  (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); poly(g, '#3d8a78', [0, h * 0.5], [w * 0.5, 0], [w, h * 0.5], [w * 0.5, h]); g.fillStyle = '#24304a';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(w * (0.68 + i * 0.08), h * j * 0.08, w * 0.08, h * 0.08); g.fillRect(w * i * 0.08, h * (0.68 + j * 0.08), w * 0.08, h * 0.08); }
    g.lineWidth = w * 0.09; g.strokeStyle = '#a34a34'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.27, h * 0.33, 0, 0, 7); g.stroke(); blob(g, w * 0.14, h * 0.14, w * 0.09, '#e8743b'); g.fillStyle = '#8c4fae'; g.fillRect(w * 0.8, h * 0.8, w * 0.12, h * 0.12);
  },
];
const face = (rim, hands) => (g, w) => { const c = w / 2; blob(g, c, c, c, rim); blob(g, c, c, c * 0.88, '#fafaf6'); g.strokeStyle = '#1c1c1e'; g.lineWidth = 4; g.beginPath(); for (const [x, y] of hands) { g.moveTo(c, c); g.lineTo(c * x, c * y); } g.stroke(); };
const seasons = (g, w) => {
  const c = w / 2; blob(g, c, c, c, '#1d2430');
  ['#f0b429', '#e8743b', '#5f9fd0', '#6fb05a'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.94, i * PI / 2, (i + 1) * PI / 2); g.fill(); });
  blob(g, c * 1.4, c * 1.4, c * 0.17, '#fff1b8'); blob(g, c * 0.6, c * 1.42, c * 0.2, '#c2561f'); g.fillStyle = '#3f5a2a'; g.fillRect(c * 0.57, c * 1.14, c * 0.07, c * 0.1);
  blob(g, c * 0.6, c * 0.72, c * 0.15, '#fff'); blob(g, c * 0.6, c * 0.48, c * 0.1, '#fff');
  for (let i = 0; i < 6; i++) blob(g, c * 1.4 + Math.cos(i) * c * 0.13, c * 0.6 + Math.sin(i) * c * 0.13, c * 0.07, '#f3a6c0'); blob(g, c * 1.4, c * 0.6, c * 0.07, '#f7e07a');
  for (const [t, x, y] of [['12', 1, 0.2], ['3', 1.8, 1], ['6', 1, 1.8], ['9', 0.2, 1]]) { blob(g, c * x, c * y, c * 0.15, '#16181c'); g.fillStyle = '#fff'; g.font = `700 ${c * 0.2}px Arial, sans-serif`; g.fillText(t, c * x, c * y); }
  g.strokeStyle = '#16181c'; g.lineCap = 'round'; g.lineWidth = c * 0.05; g.beginPath(); g.moveTo(c, c); g.lineTo(c * 1.32, c * 0.86); g.moveTo(c, c); g.lineTo(c * 0.86, c * 0.42); g.stroke();
};
const alphabet = (g, w, h) => {
  g.fillStyle = '#a98b63'; g.fillRect(0, 0, w, h); poly(g, '#3c2417', [w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]); g.font = `800 ${h * 0.22}px Arial, sans-serif`;
  const at = [[0.42, 0.26], [0.6, 0.26], [0.26, 0.5], [0.42, 0.5], [0.58, 0.5], [0.74, 0.5], [0.42, 0.74], [0.58, 0.74]], c = ['#f0b429', '#5aa85a', '#d9402f', '#e8743b', '#3f7fc0'];
  [...'ALPHABET'].forEach((t, i) => { g.fillStyle = c[i % 5]; g.fillText(t, w * at[i][0], h * at[i][1]); });
};
const rugs = {
  dots: (g, w, h) => {
    g.fillStyle = '#23232f'; g.fillRect(0, 0, w, h); const c = ['#7a78c8', '#dcd8cc', '#5f86c0', '#d6dc7a', '#6a5fb8', '#cfcabb'], s = w / 12;
    for (let j = 0; j * s < h; j++) for (let i = 0; i < 12; i++) {
      const k = (i * 5 + j * 3) % 6, x = (i + 0.5) * s, y = (j + 0.5) * s; blob(g, x, y, s * 0.45, c[k]);
      if (k === 3) { g.strokeStyle = '#33333c'; g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 15; a += 0.3) g.lineTo(x + Math.cos(a) * a * s * 0.026, y + Math.sin(a) * a * s * 0.026); g.stroke(); }
    }
  },
  sea: (g, w) => {
    const c = w / 2, r = seeded(8); blob(g, c, c, c, '#6fae3f'); blob(g, c, c, c * 0.84, '#22276a');
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 7, k = c * (0.3 + r() * 0.4); g.save(); g.translate(c + Math.cos(a) * k, c + Math.sin(a) * k); g.rotate(r() * 6);
      if (i % 3) { const col = ['', '#f0c94a', '#5fb8b0'][i % 3]; oval(g, col, 0, 0, c * 0.09, c * 0.05); poly(g, col, [c * 0.06, 0], [c * 0.14, -c * 0.05], [c * 0.14, c * 0.05]); }
      else { g.fillStyle = '#d9502f'; for (let q = 0; q < 5; q++) { g.rotate(PI * 0.4); g.fillRect(-c * 0.015, 0, c * 0.03, c * 0.08); } }
      g.restore();
    }
    g.fillStyle = '#fff7da'; g.font = `700 ${c * 0.1}px Arial, sans-serif`;
    [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].forEach((t, i) => { const a = i / 26 * PI * 2; g.save(); g.translate(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92); g.rotate(a + PI / 2); g.fillText(t, 0, 0); g.restore(); });
  },
  rings: (g, w) => { const c = w / 2; ['#c23b2e', '#f0b429', '#3f8f5a', '#2f6fb0', '#f3efe2'].forEach((col, i) => blob(g, c, c, c * (1 - i * 0.19), col)); },
  stripes: (g, w, h) => { for (let i = 0; i < 24; i++) { g.fillStyle = ['#7a3b31', '#c9a24d', '#3f5a4a', '#d8c9a6'][i % 4]; g.fillRect(i * w / 24, 0, w / 24 + 1, h); } },
};
export const sign = (text, bg, fg, k = 0.5) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; const l = [].concat(text); l.forEach((t, i) => { g.font = `600 ${h / l.length * k}px "Cormorant Garamond", Georgia, serif`; g.fillText(t, w / 2, h * (i + 0.53) / l.length, w * 0.92); }); };

// ------------------------------------------------------------------------------------------------ the rooms
/** Under the hall inside the front door of 1916 the walls of this floor stop at the underside of its landing and its steps
 *  (carnegie-vestibule.js): their colliders are cut back to that, there (what is drawn of them is hidden by its soffit). */
function underVestibule(k) {
  const V = VESTIBULE, x0 = -V.x - V.t, x1 = V.xn + V.t, z0 = V.z0 - V.t / 2, z1 = V.front, top = STEPS.y - 0.25, out = [];   // (world x)
  for (const c of k.colliders) {
    if (c.max[1] <= top || c.max[0] <= x0 || c.min[0] >= x1 || c.max[2] <= z0 || c.min[2] >= z1) { out.push(c); continue; }
    const part = (ax0, ax1, az0, az1, y1) => { if (ax1 - ax0 > 1e-3 && az1 - az0 > 1e-3) out.push({ ...c, min: [ax0, c.min[1], az0], max: [ax1, y1, az1] }); };
    const a = Math.max(c.min[0], x0), b = Math.min(c.max[0], x1), e = Math.max(c.min[2], z0), f = Math.min(c.max[2], z1);
    part(c.min[0], a, c.min[2], c.max[2], c.max[1]); part(b, c.max[0], c.min[2], c.max[2], c.max[1]);      // beside it, in x
    part(a, b, c.min[2], e, c.max[1]); part(a, b, f, c.max[2], c.max[1]);                                // before and behind it
    part(a, b, e, f, Math.max(c.min[1], top));                                                           // under it
  }
  k.colliders = out;
}

export function lowerFloor() {
  const k = new Kit('lower', LOWER.y, { mirror: SIDE < 0 });      // (laid out round the foot of the stairs: mirrored with them)
  k.h = H;
  const base = BLACK(), walnut = S.walnut(), cream = paint('#e6dfc9', 0.6);
  const teal = paint('#2f7f8c'), orange = paint('#c4572c'), yellow = paint('#d9bd55'), tan = paint('#a98b63'), brown = paint('#6d452c'), sky = paint('#a9cbd8'), light = paint('#e5dcc3'), mist = paint('#c3cfd3');   // (mist: the pale grey-blue of the meeting room)
  const X = 10.3, W = 10.3, zS = -8.4, zN = -8.05, A = -18.05, A1 = A + 0.35, B = -30.9;   // the half widths under the hall and the wing, the walls of the lobby

  // --- floors, ceilings, outer walls ---------------------------------------------------------------------------------------
  k.floor([-W, W, B, A], S.checker()); k.floor([-X, X, A, zN], S.tile()); k.floor([-X, -0.4, zN, 5.5], S.gloss()); k.floor([-0.4, X, zN, 0.7], S.checker()); k.floor([-0.4, X, 0.7, 5.5], S.carpet());
  k.floor([-W, W, B, A], S.panels(), H, true); k.floor([-X, WELL.x0, A, zN], S.panels(), H, true);
  // under the hall inside the front door of 1916 (carnegie-vestibule.js) no ceiling, its landing and its steps lower than
  // it: open over the stair down, boxed in under the flight up (below), as laid out
  const SOF = { a: -0.4, b: VESTIBULE.x + VESTIBULE.t, y0: STEPS.y - 0.25 - LOWER.y, z0: VESTIBULE.foot - VESTIBULE.run };
  SOF.zs = SOF.z0 - (H - SOF.y0) * VESTIBULE.run / VESTIBULE.rise;          // (where the steps come down out of the ceiling)
  {
    const a = -(VESTIBULE.xn + VESTIBULE.t), zv = VESTIBULE.z0 - VESTIBULE.t / 2;
    for (const r of [[-X, a, zN, 5.5], [a, SOF.b, zN, zv], [SOF.b, X, zN, 5.5], [SOF.a, SOF.b, zv, SOF.zs]]) k.floor(r, S.panels(), H, true);
  }
  {  // under the hall inside the front door of 1916 (carnegie-vestibule.js): its landing and its steps come down into the
     // ceiling, boxed in, flat under the landing and rising with the steps
    // (only over the room beside the meeting room: the meeting room's wall comes up to it; beside that a closet, and the stair down)
    const V = VESTIBULE, { a, b, z0, zs } = SOF, y0 = SOF.y0 - 0.012;   // (a little below the undersides of the landing and the first step, seen with them from the stair down)
    const soffit = new THREE.MeshStandardMaterial({ color: '#e9e4d6', roughness: 0.9, side: THREE.DoubleSide });
    const quad = (...pts) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => pts[i]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); return g; };
    k.geo(quad([a, y0, z0], [b, y0, z0], [b, y0, V.z1], [a, y0, V.z1]), soffit, 0, 0, 0);
    k.geo(quad([a, y0, z0], [b, y0, z0], [b, H, zs], [a, H, zs]), soffit, 0, 0, 0);
    k.geo(quad([b, y0, V.z1], [b, y0, z0], [b, H, zs], [b, H, V.z1]), soffit, 0, 0, 0);
  }
  const T = 0.3;
  k.wall('x', B - T / 2, -W - T, W + T, H, T, teal); k.wall('z', -W - T / 2, B, A, H, T, teal); k.wall('z', W + T / 2, B, A, H, T, orange);
  k.wall('z', -X - T / 2, A, 5.5, H, T, mist); k.wall('z', X + T / 2, A, WELL.z0, H, T, light); k.wall('z', X + T / 2, WELL.z1, 0.7, H, T, light);
  k.wall('z', X + T / 2, WELL.z0, WELL.z1, FLIGHTS.down.y - 0.2 - LOWER.y, T, light);   // (under the lobby of the stairs: up to its floor)
  k.wall('z', X + T / 2, 0.7, 5.5, H, T, sky);
  k.wall('x', 5.5 + T / 2, -X - T, -0.4, H, T, mist); k.wall('x', 5.5 + T / 2, -0.4, X + T, H, T, sky);
  // the closet under the steps of the hall inside the front door, beside the stair down from it into the meeting room
  k.wall('x', DOWN.bottom - 0.06, -VESTIBULE.kx, -0.48, H, 0.12, mist);
  // between the lobby and the Children's Department, and the rooms in front
  const arch = { c: 0, w: 2.8, h: 2.3 }, dMeet = { c: -2.9, w: 1.1, h: 2.15 }, dPlay = { c: 0.95, w: 1.1, h: 2.15 }, dBlue = { c: 1.1, w: 1.1, h: 2.15 };
  k.wall('x', (A + A1) / 2, -W - T, W + T, H, 0.35, [light, yellow], [arch]); k.casing('x', (A + A1) / 2, arch.c, arch.w, arch.h, 0.35, walnut);
  k.wall('x', (zS + zN) / 2, -X, -0.4, H, 0.35, [mist, light], [dMeet]); k.wall('x', (zS + zN) / 2, -0.4, X, H, 0.35, [light, light], [dPlay]);
  for (const d of [dMeet, dPlay]) k.casing('x', (zS + zN) / 2, d.c, d.w, d.h, 0.35, walnut);
  // (under the hall inside the front door only up to the underside of its landing and its steps: SOF)
  k.wall('z', -0.4, zN, SOF.zs, H, 0.16, [light, mist]); k.wall('z', -0.4, SOF.zs, 5.5, SOF.y0, 0.16, [light, mist]);
  {
    const s = new THREE.Shape([[SOF.zs, SOF.y0], [SOF.z0, SOF.y0], [SOF.zs, H]].map(([z, y]) => new THREE.Vector2(z, y)));
    k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }), light, -0.32, 0, 0, [0, -PI / 2, 0]);
  }
  const look = { c: 6.1, w: 2.6, h: 1.05, y: 1.0 };                                       // the dark-framed window between the two rooms
  k.wall('x', 0.7, -0.4, X, H, 0.16, [sky, light], [dBlue, look]); k.casing('x', 0.7, dBlue.c, dBlue.w, dBlue.h, 0.16, walnut); k.casing('x', 0.7, look.c, look.w, look.h, 0.16, base, look.y);
  k.box(0.05, look.h, 0.05, base, look.c, look.y, 0.7);
  k.wall('z', -4.7, A1, zS, H, 0.16, light);
  for (const [a, b] of [[A1, WELL.z0], [WELL.z1, zS]]) k.wall('z', WELL.x0 + 0.08, a, b, H, 0.16, light);   // (beside the foot of the stairs: rooms for the house)
  k.skirting('x', B, 1, -W, W, base); k.skirting('z', -W, 1, B, A, base); k.skirting('z', W, -1, B, A, base); k.skirting('x', A, -1, -W, W, base, [arch]);
  k.skirting('z', -X, 1, zN, STAGE[2], base); k.skirting('x', 5.5, -1, STAGE[1], -0.48, base); k.skirting('x', zN, 1, -X, -0.48, base, [dMeet]); k.skirting('z', -0.48, -1, zN, 5.5, base);
  k.skirting('x', 5.5, -1, -0.32, X, base); k.skirting('z', X, -1, zN, 5.5, base); k.skirting('x', zN, 1, -0.32, X, base, [dPlay]);
  // the columns and the beam under the wing
  for (const x of [-4.2, 4.2]) for (const z of [-22.2, -26.7]) k.box(0.5, H, 0.5, teal, x, 0, z, { solid: true });
  k.box(W * 2, 0.22, 0.4, cream, 0, H - 0.22, -24.45);

  // --- windows under the ceiling, lamps -------------------------------------------------------------------------------------
  const Q = LOWER_WINDOWS;
  const sash = { y: LOW_WINDOW.y0 - LOWER.y, h: LOW_WINDOW.h };
  for (const x of Q.front) k.window(x, 5.5, PI, walnut, sash); for (const z of Q.east) k.window(X, z, -PI / 2, walnut, sash); for (const z of Q.west) k.window(-X, z, PI / 2, walnut, sash);
  for (const z of Q.wing) { k.window(W, z, -PI / 2, walnut, sash); k.window(-W, z, PI / 2, walnut, sash); }
  for (const x of [-8.6, -5.2, -1.8, 1.8, 5.2, 8.6]) for (const z of [-19.9, -23.0, -26.1, -29.2]) k.panel(x, z, H);
  for (const x of [-8.0, -5.2, -3.3]) for (const z of [-5.6, -2.0, 1.6, 4.4]) k.panel(x, z, H);
  for (const x of [2.2, 5.6, 8.8]) for (const z of [-5.6, -2.2, 3.1]) k.panel(x, z, H);
  for (const x of [-3.2, 0.2]) for (const z of [-15.6, -13.05, -10.5]) k.panel(x, z, H);
  k.spot(-5.4, -21.0, { k: 13, reach: 15 }).spot(5.4, -21.0, { k: 13, reach: 15 }).spot(-5.4, -28.0, { k: 13, reach: 15 }).spot(5.4, -28.0, { k: 13, reach: 15 });
  k.spot(-5.6, -2.0, { k: 13 }).spot(-7.4, 3.2, { k: 7, reach: 9 }).spot(5.0, -3.6, { k: 11 }).spot(5.0, 3.1, { k: 9 }).spot(-1.4, -13.05, { k: 8, reach: 10 }).spot(2.6, -13.05, { k: 4, reach: 7 });

  // --- the lobby: the big mural by the meeting room, ribbons in the colours of the rainbow, doors --------------------------------
  k.picture(2.5, 1.25, -0.98, 1.55, zS - 0.012, PI, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#9fd0e6'); s.addColorStop(1, '#e8f1d8'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    ['#d9402f', '#e8743b', '#f0c94a', '#5aa85a', '#3f7fc0', '#7a4fa0'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = h * 0.05; g.beginPath(); g.arc(w * 0.5, h * 1.02, h * (0.88 - i * 0.05), PI, 0); g.stroke(); });
    cloud(g, w * 0.12, h * 0.25, h * 0.09); cloud(g, w * 0.86, h * 0.2, h * 0.08);
    oval(g, '#7fb25a', w * 0.2, h * 1.08, w * 0.4, h * 0.36); oval(g, '#5f9a48', w * 0.8, h * 1.12, w * 0.42, h * 0.38);
    for (const [x, c] of [[0.42, '#c23b2e'], [0.52, '#2f6fb0'], [0.62, '#f0b429']]) { poly(g, '#f6f1e2', [w * x, h * 0.92], [w * (x - 0.04), h * 0.86], [w * (x - 0.04), h * 0.72], [w * x, h * 0.78], [w * (x + 0.04), h * 0.72], [w * (x + 0.04), h * 0.86]); g.strokeStyle = c; g.lineWidth = 5; g.stroke(); }
    rabbit(g, w * 0.2, h * 0.86, h * 0.2);
  }, { px: 170 });
  ['#d9402f', '#e8743b', '#f0c94a', '#5aa85a', '#3f7fc0', '#7a4fa0'].forEach((c, i) => { for (const s of [-1, 1]) k.box(0.06, 1.5 - i * 0.16, 0.006, paint(c), s * (2.3 - i * 0.12), H - 1.5 + i * 0.16, A1 + 0.05 + i * 0.02); });
  k.picture(2.2, 0.32, 0, 2.6, A1 + 0.015, 0, sign("Children's Department", '#2f7f8c', '#fff6dc', 0.7));
  k.picture(0.95, 0.22, -2.9, 2.42, zS - 0.012, PI, sign('Meeting Room', '#3c2417', '#f1e4c4', 0.72)); k.picture(0.95, 0.22, 0.95, 2.42, zS - 0.012, PI, sign('Activity Room', '#3c2417', '#f1e4c4', 0.72));
  for (const [z, t] of [[-14.2, 'Women'], [-12.6, 'Men']]) {
    k.box(0.05, 2.05, 0.85, walnut, -4.6, 0, z); k.casing('z', -4.62, z, 0.88, 2.08, 0.04, walnut); k.picture(0.26, 0.12, -4.57, 1.5, z, PI / 2, sign(t, '#23211e', '#f1e4c4', 0.62)); k.box(0.05, 0.03, 0.12, CHROME(), -4.56, 1.0, z + 0.3);
  }
  const bz = A1 + 0.35;
  k.box(1.5, 0.05, 0.42, walnut, -3.2, 0.42, bz, { solid: true }); for (const s of [-1, 1]) k.box(0.06, 0.42, 0.38, walnut, -3.2 + s * 0.62, 0, bz);
  k.seat('lobbybench', -3.2, bz, 0, lab('Bank im Foyer', 'Bench in the lobby'), { size: 0.9, top: 0.5 }).nap('bench', -3.5, 0.47, bz);

  children(k, { W, A, B, cream, walnut });
  meeting(k, { zN, walnut });
  play(k, { X, zN, walnut });

  k.place('children', 0, A - 1.1, 0, lab('Kinderabteilung', "Children's Department"));
  k.place('lobby', 1.0, WELL.mid, PI / 2, lab('Foyer im Untergeschoss', 'Lobby'));
  k.place('meeting', -2.9, zN + 0.8, PI - 0.45, lab('Versammlungsraum', 'Meeting room'));
  k.place('storycorner', -6.0, 1.9, PI * 0.75, lab('Märchenecke mit Bühne', 'Story corner with its stage'));
  k.place('activity', 0.95, zN + 0.8, PI + 0.75, lab('Spielzimmer (Rollenspiele, Brettspiele)', 'Activity room (games)'));
  k.place('blueroom', 1.2, 1.5, PI + 0.95, lab('Blaues Zimmer (Neue Bücher)', 'Blue room (new books)'));
  underVestibule(k);
  return k;
}

function children(k, { W, A, B, cream, walnut }) {
  // along the walls the tall cream shelves
  for (const x of [-8.4, -4.75, 4.75, 8.4]) k.shelves(x, B + 0.2, 0, 3.5, 1.9, 5, { end: cream, kids: true });
  k.shelves(-W + 0.2, -24.5, PI / 2, 5.4, 1.9, 5, { end: cream, kids: true });
  // low ones with a walnut top in the room, toys and books standing on them
  for (const i of [0, 1, 2]) k.stack('lower', i, walnut, { kids: true });
  for (const [x, z, len] of [[-2.9, -28.5, 2.6], [2.9, -28.5, 2.6]]) k.shelves(x, z, 0, len, 1.12, 3, { both: true, top: walnut, kids: true });
  const r = seeded(21), toy = ['#d9402f', '#f0b429', '#47a05a', '#5f86c0', '#c98b5a', '#e36f9b'];
  for (const [x, z, n, s] of [[-7.4, -21.6, 6, 0.6], [-7.4, -24.6, 5, 0.7], [7.0, -21.6, 5, 0.65], [-2.9, -28.5, 3, 0.75], [2.9, -28.5, 3, 0.75]]) for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * s, c = paint(toy[(i + n) % 6], 0.95), y = 1.125;
    if (i % 3 === 1) { k.box(0.2, 0.26, 0.02, paint(toy[(i * 2 + 1) % 6]), u, y, z + 0.06, { ry: 0.2 }); k.box(0.2, 0.26, 0.02, paint(toy[(i + 3) % 6]), u + 0.24, y, z, { ry: -0.15 }); continue; }
    const t = 0.1 + r() * 0.03;                                                                   // a stuffed animal
    k.geo(sphereGeo(t, 14), c, u, y + t, z); k.geo(sphereGeo(+(t * 0.72).toFixed(3), 14), c, u, y + t * 2.4, z + 0.02);
    for (const q of [-1, 1]) { k.geo(sphereGeo(0.03, 8), c, u + q * t * 0.55, y + t * 3.0, z); k.geo(sphereGeo(0.04, 8), c, u + q * t * 0.75, y + t * 0.4, z + t * 0.8); }
  }
  // the mural over the shelves: clouds and a volcano on the teal wall
  k.picture(5.6, 1.7, 0, 1.95, B + 0.012, 0, (g, w, h) => {
    g.fillStyle = '#2f7f8c'; g.fillRect(0, 0, w, h); for (const [x, y, s] of [[0.09, 0.3, 0.1], [0.3, 0.16, 0.07], [0.66, 0.2, 0.09], [0.92, 0.34, 0.08]]) cloud(g, w * x, h * y, h * s);
    poly(g, '#5a3a2c', [w * 0.34, h], [w * 0.45, h * 0.4], [w * 0.53, h * 0.4], [w * 0.66, h]); poly(g, '#7a4c36', [w * 0.39, h], [w * 0.46, h * 0.4], [w * 0.5, h * 0.4], [w * 0.51, h]);
    poly(g, '#e8743b', [w * 0.45, h * 0.4], [w * 0.53, h * 0.4], [w * 0.55, h * 0.6], [w * 0.515, h * 0.5], [w * 0.5, h * 0.72], [w * 0.478, h * 0.5], [w * 0.455, h * 0.58]);
    for (const [x, y, s] of [[0.49, 0.29, 0.07], [0.51, 0.17, 0.09]]) blob(g, w * x, h * y, h * s, 'rgba(225,225,220,.8)');
    for (const x of [0.06, 0.16, 0.8, 0.9]) { g.strokeStyle = '#4f7a3a'; g.lineCap = 'round'; for (let i = -3; i <= 3; i++) { g.lineWidth = 9; g.beginPath(); g.moveTo(w * x, h); g.quadraticCurveTo(w * (x + i * 0.008), h * 0.7, w * (x + i * 0.02), h * (0.66 + Math.abs(i) * 0.05)); g.stroke(); } }
    oval(g, '#6fa04a', w * 0.22, h * 0.98, w * 0.09, h * 0.1); g.lineWidth = h * 0.07; g.strokeStyle = '#6fa04a'; g.beginPath(); g.moveTo(w * 0.28, h * 0.95); g.quadraticCurveTo(w * 0.31, h * 0.7, w * 0.3, h * 0.5); g.stroke();
    blob(g, w * 0.305, h * 0.48, h * 0.05, '#6fa04a'); blob(g, w * 0.31, h * 0.465, h * 0.01, '#1c1410');
  }, { px: 150 });
  // fish of sheet metal on the orange wall
  const fish = (z, y, s, c) => {
    const f = new THREE.Shape(); f.moveTo(-1, 0); f.quadraticCurveTo(-0.3, 0.55, 0.55, 0.08); f.lineTo(1, 0.38); f.lineTo(0.88, 0); f.lineTo(1, -0.38); f.lineTo(0.55, -0.08); f.quadraticCurveTo(-0.3, -0.55, -1, 0);
    k.geo(new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: false }), paint(c, 0.4, 0.6), W - 0.045, y, z, [0, -PI / 2, 0], [s, s, 1]);
  };
  fish(-21.0, 1.75, 0.34, '#9aa7a4'); fish(-23.8, 1.55, 0.24, '#4a86b8'); fish(-26.6, 1.8, 0.3, '#8f9b74'); fish(-29.4, 1.6, 0.26, '#4a86b8');
  // the reading corner by the orange wall: egg chairs, a yellow table like a cog wheel, the rug of dots
  k.picture(3.4, 2.5, W - 2.5, 0.012, -25.4, PI / 2, rugs.dots, { px: 120, flat: true }).nap('dots', W - 3.4, 0.02, -26.5, 2);
  const egg = (id, x, z, ry, n) => {
    const m = paint('#33206e', 0.95), two = paint('#33206f', 0.95); two.side = THREE.DoubleSide; const pad = paint('#7a62cc', 0.95); pad.side = THREE.BackSide;
    k.geo(cylGeo(0.3, 0.34, 0.14, 24), BLACK(), x, 0.07, z); k.geo(new THREE.SphereGeometry(0.46, 28, 14, 0, PI * 2, PI * 0.5, PI * 0.42), m, x, 0.56, z); k.geo(cylGeo(0.42, 0.4, 0.12, 24), paint('#7a62cc', 0.95), x, 0.4, z);
    // (the back: three fifths of a bowl open to the front)
    k.geo(new THREE.SphereGeometry(0.47, 30, 14, PI * 0.95, PI * 1.1, PI * 0.14, PI * 0.42), two, x, 0.56, z, [0, ry, 0], [1, 1.1, 1]);
    k.geo(new THREE.SphereGeometry(0.45, 30, 14, PI * 0.95, PI * 1.1, PI * 0.14, PI * 0.42), pad, x, 0.56, z, [0, ry, 0], [1, 1.1, 1]);
    k.solid(x, 0, z, 0.74, 0.9, 0.74);
    k.seat(id, x, z, ry, lab('Eiersessel ' + n + ' (Kinder)', 'Egg chair ' + n + " (Children's)"), { eye: 1.02, size: 0.8, kind: 'armchair' }).nap(id, x + Math.sin(ry) * 0.06, 0.47, z + Math.cos(ry) * 0.06, ry);
  };
  egg('egg1', W - 1.6, -24.4, -PI / 2 - 0.5, 1); egg('egg2', W - 1.6, -26.5, -PI / 2 + 0.5, 2);
  {
    const s = new THREE.Shape();
    for (let i = 0; i <= 112; i++) { const a = i / 112 * PI * 2, q = 0.33 + 0.03 * Math.sin(a * 14); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: false }), paint('#d9d23a', 0.5), W - 3.1, 0, -25.45, [-PI / 2, 0, 0]); k.solid(W - 3.1, 0, -25.45, 0.6, 0.45, 0.6);
  }
  { // the wooden rack with two sloping sides
    const f = k.frame(5.7, -28.9, 0.35), o = S.oak();
    for (const s of [-1, 1]) {
      for (const u of [-0.42, 0.42]) f.put(0.05, 1.62, 0.05, o, u, 0, s * 0.24, [-s * 0.29, 0]);
      for (let i = 0; i < 4; i++) { const y = 0.25 + i * 0.32, z = s * (0.42 - y * 0.27); f.put(0.86, 0.025, 0.16, o, 0, y, z); for (let b = 0; b < 4; b++) f.put(0.15, 0.22, 0.015, paint(toy[(b + i * 2 + (s > 0)) % 6]), -0.3 + b * 0.2, y + 0.02, z + s * 0.03, [-s * 0.25, 0]); }
    }
    k.solid(5.7, 0, -28.9, 0.95, 1.6, 0.85);
  }
  // the round sea rug: a small table with legs like pencils and four chairs
  k.picture(3.9, 3.9, -0.3, 0.012, -24.7, 0, rugs.sea, { px: 130, flat: true, round: true }).nap('sea', -1.2, 0.02, -25.4, 1);
  k.geo(cylGeo(0.5, 0.5, 0.04, 36), WHITE(), 0.3, 0.5, -25.2); k.solid(0.3, 0, -25.2, 0.85, 0.5, 0.85);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + 0.7, px = 0.3 + Math.cos(a) * 0.36, pz = -25.2 + Math.sin(a) * 0.36; k.cyl(0.032, 0.032, 0.42, paint(toy[i], 0.5), px, 0.07, pz, { seg: 6 }); k.geo(cylGeo(0.032, 0.004, 0.07, 6), S.oak(), px, 0.035, pz);
    const b = i * PI / 2, f = k.frame(0.3 + Math.cos(b) * 0.82, -25.2 + Math.sin(b) * 0.82, -b - PI / 2), c = paint(toy[(i + 1) % 6], 0.5);
    f.put(0.3, 0.03, 0.3, WHITE(), 0, 0.28, 0); f.put(0.3, 0.09, 0.02, c, 0, 0.5, -0.14);
    for (const s of [-1, 1]) { f.put(0.025, 0.58, 0.025, c, s * 0.13, 0, -0.14); f.put(0.025, 0.28, 0.025, paint(toy[(i + 3) % 6], 0.5), s * 0.13, 0, 0.13); }
  }
  { // a butterfly to sit on
    const g = paint('#6cbf3f', 0.95), y = paint('#e8a23a', 0.95), v = paint('#5f4fc0', 0.95), o = paint('#d9502f', 0.95), x = -2.5;
    for (let i = 0; i < 5; i++) k.geo(sphereGeo(+(0.2 - i * 0.02).toFixed(2), 16), i % 2 ? y : g, x - i * 0.04, 0.17, -23.4 - i * 0.25);
    k.geo(sphereGeo(0.24, 18), g, x, 0.22, -23.1);
    for (const s of [-1, 1]) { k.geo(sphereGeo(0.06, 10), WHITE(), x + s * 0.1, 0.38, -22.94); k.geo(sphereGeo(0.03, 8), BLACK(), x + s * 0.1, 0.38, -22.89); for (const [dz, q, m] of [[0.05, 0.42, v], [-0.45, 0.33, o]]) { k.geo(sphereGeo(1, 16), m, x + s * (0.2 + q), 0.07, -23.55 + dz, [0, s * 0.3, 0], [q, 0.05, q * 0.6]); k.geo(sphereGeo(1, 12), y, x + s * (0.2 + q), 0.09, -23.55 + dz, [0, s * 0.3, 0], [q * 0.5, 0.05, q * 0.3]); } }
  }
  { // the puppet theatre
    const f = k.frame(2.3, -27.2, 0.25), v = paint('#5b2f8f', 0.6), re = paint('#c9502f', 0.95);
    f.put(0.9, 0.55, 0.42, v, 0, 0, 0); for (const s of [-1, 1]) f.put(0.13, 1.35, 0.42, v, s * 0.385, 0, 0); f.put(0.9, 0.2, 0.42, v, 0, 1.15, 0); f.put(0.64, 0.6, 0.03, re, 0, 0.55, -0.1);
    for (const u of [-0.26, -0.17, 0.17, 0.26]) f.put(0.05, 0.6, 0.04, paint('#e07a3a', 0.95), u, 0.55, 0.05); f.put(0.5, 0.24, 0.02, paint('#d8d2e6'), 0, 0.16, 0.215);
    k.geo(cylGeo(0.45, 0.45, 0.42, 24), v, 2.3, 1.35, -27.2, [PI / 2, 0.25, 0, 'YXZ'], [1, 1, 0.35]); k.solid(2.3, 0, -27.2, 0.95, 1.4, 0.55);
  }
  { // the desk of the department: a long walnut front in panels under a pale top, a red light along its foot
    const top = paint('#e9e4da', 0.35), red = shine('#ff3a2a', 1.4), inset = paint('#3a281c', 0.6);
    k.box(3.2, 1.05, 0.1, walnut, 4.0, 0, -20.3, { solid: true }); k.box(3.35, 0.05, 0.5, top, 4.0, 1.05, -20.2); k.box(0.1, 1.05, 1.3, walnut, 5.55, 0, -19.7, { solid: true }); k.box(0.5, 0.05, 1.4, top, 5.45, 1.05, -19.7);
    for (let i = 0; i < 4; i++) k.box(0.68, 0.62, 0.012, inset, 2.8 + i * 0.8, 0.22, -20.356);
    k.box(3.2, 0.025, 0.012, red, 4.0, 0.05, -20.356); k.box(0.012, 0.025, 1.3, red, 5.606, 0.05, -19.7);
    k.box(2.9, 0.04, 0.6, walnut, 4.0, 0.72, -19.95); k.computer(4.6, 0.76, -19.95, 0); k.shell(4.2, -19.15, PI, '#3b4a55', { leg: BLACK() }); k.picture(1.5, 0.3, 4.0, 1.24, -20.45, PI, sign("Children's Department", '#2f7f8c', '#fff3d6', 0.6));
  }
  { // the pets of the department in their cages beside the entrance: a rabbit and a hamster
    const x = -3.6, z = -19.05, o = S.oak(), wire = CHROME();
    k.box(1.7, 0.6, 0.6, walnut, x, 0, z); k.box(1.74, 0.03, 0.64, o, x, 0.6, z); k.solid(x, 0, z, 1.7, 1.2, 0.6);
    for (const [a, w, hh] of [[-0.3, 1.0, 0.5], [0.56, 0.5, 0.34]]) {
      k.box(w, 0.09, 0.5, paint(a < 0 ? '#3f7073' : '#c23b2e', 0.5), x + a, 0.63, z);
      for (let i = 0; i <= Math.round(w / 0.05); i++) for (const s of [-1, 1]) k.box(0.005, hh, 0.005, wire, x + a - w / 2 + i * 0.05, 0.7, z + s * 0.25);
      for (const y of [0.72, 0.7 + hh]) for (const s of [-1, 1]) k.box(w, 0.008, 0.008, wire, x + a, y, z + s * 0.25);
      for (let i = 0; i <= 10; i++) k.box(w, 0.005, 0.005, wire, x + a, 0.7 + hh, z - 0.25 + i * 0.05); k.box(w - 0.04, 0.03, 0.46, paint('#d9c08a', 1), x + a, 0.71, z);
    }
    const fur = paint('#c9b79c', 1), gold = paint('#c9873f', 1);
    k.geo(sphereGeo(0.12, 16), fur, x - 0.42, 0.84, z, [0, 0, 0], [1.35, 1, 1]); k.geo(sphereGeo(0.075, 14), fur, x - 0.26, 0.92, z);
    for (const s of [-1, 1]) { k.geo(sphereGeo(0.05, 10), fur, x - 0.29, 1.03, z + s * 0.03, [s * 0.15, 0, 0.35], [0.35, 1.7, 0.5]); k.geo(sphereGeo(0.011, 6), BLACK(), x - 0.2, 0.94, z + s * 0.045); }
    k.geo(sphereGeo(0.05, 12), gold, x + 0.5, 0.78, z - 0.08, [0, 0, 0], [1.3, 1, 1]); k.geo(torusGeo(0.1, 0.008, 6, 24, PI * 2), paint('#e36f9b', 0.5), x + 0.68, 0.86, z + 0.06); k.box(0.16, 0.1, 0.05, paint('#3f8f5a', 0.6), x + 0.1, 0.74, z + 0.1);
    k.picture(1.3, 0.22, x, 0.42, z - 0.312, PI, sign('Please say hello quietly', '#f3ead2', '#3c2417', 0.62));
  }
  for (const x of [-9.1, -7.7, -6.3]) { k.table(x, A - 0.42, 1.2, 0.62, S.oak()); k.computer(x, 0.74, A - 0.32, PI); k.shell(x, A - 1.1, 0, '#e8743b'); k.use('computer', x, 0.74, A - 0.3, 0.6, 0.5, 0.3, lab('Computer (Kinderabteilung)', "Computer (Children's)")); }
  k.table(W - 1.4, -28.4, 1.1, 0.7, walnut); for (const s of [-1, 1]) k.wooden(W - 1.4 + s * 0.8, -28.4, -s * PI / 2, '#5b3a26');
  k.shelves(W - 0.2, -20.05, -PI / 2, 2.6, 1.9, 5, { end: walnut, kids: true });
}

function meeting(k, { zN, walnut }) {
  const top = paint('#eae6da', 0.5), shell = '#6e2a33', wood = paint('#5c222a', 0.9), H2 = H;   // (maroon stacking chairs)
  // the tables in a U, open towards the door
  for (const [x, z, ry] of [[-8.8, -4.6, PI / 2], [-8.8, -2.75, PI / 2], [-8.2, -1.5, 0], [-6.4, -1.5, 0], [-4.6, -1.5, 0]]) k.table(x, z, 1.8, 0.72, top, { ry });
  for (const z of [-5.2, -4.4, -3.4, -2.5]) k.shell(-9.45, z, PI / 2, shell, { pad: wood }); for (const x of [-8.4, -7.6, -6.8, -6.0, -5.2, -4.3]) k.shell(x, -0.85, PI, shell, { pad: wood });
  k.seat('meeting1', -6.8, -0.85, PI, lab('Versammlungsraum · Stuhl', 'Meeting room · chair'));
  // pictures like painted quilts, water, first aid, a clock, the white board, the projector
  quilts.forEach((q, i) => k.picture(1.05, i === 1 ? 1.25 : 1.4, -0.5, 1.72, -5.2 + i * 1.6, -PI / 2, q, { px: 170, frame: BLACK() }));
  k.picture(2.0, 1.15, -7.4, 1.55, zN + 0.02, 0, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f8f'; g.font = `600 ${h * 0.15}px "Segoe Print", "Comic Sans MS", cursive`; g.fillText('Book club', w / 2, h * 0.3); g.fillStyle = '#a8463a'; g.font = `${h * 0.11}px "Segoe Print", "Comic Sans MS", cursive`; g.fillText('bring a page you loved', w / 2, h * 0.58); }, { px: 170, frame: CHROME() });
  // (short of the closet under the steps of the hall above: the stair down from it comes in beside them)
  k.cyl(0.16, 0.16, 0.95, WHITE(), -0.75, 0, 0.75, { solid: true }); k.cyl(0.13, 0.13, 0.34, paint('#9fc4da', 0.2), -0.75, 0.95, 0.75);
  k.box(0.1, 0.34, 0.28, WHITE(), -0.53, 1.4, -0.45); k.box(0.012, 0.16, 0.05, paint('#c23b2e'), -0.586, 1.49, -0.45); k.box(0.012, 0.05, 0.16, paint('#c23b2e'), -0.586, 1.545, -0.45);
  k.picture(0.34, 0.34, -0.5, 2.2, 0.2, -PI / 2, face('#8d9294', [[1, 0.3], [1.4, 1.1]]), { px: 220, round: true });
  k.box(0.34, 0.12, 0.3, WHITE(), -6.3, H2 - 0.42, -2.9); k.rod([-6.3, H2 - 0.3, -2.9], [-6.3, H2, -2.9], 0.02, BLACK()); k.cyl(0.045, 0.045, 0.03, shine('#cfe6ff'), -6.3, H2 - 0.39, -2.75);
  // the wall with the windows: the clock of the seasons, the sign with the letters, a printer
  k.picture(0.95, 0.95, -4.82, 1.5, 5.485, PI, seasons, { px: 260, round: true }); k.picture(0.9, 0.9, -3.55, 1.6, 5.485, PI, alphabet, { px: 190 });
  k.box(1.0, 0.8, 0.5, walnut, -3.55, 0, 5.2, { solid: true }); k.box(0.46, 0.26, 0.4, WHITE(), -3.55, 0.8, 5.2);
  // the flags of the country and of the state by the board, on poles with a gilt ball; the walnut door stands open
  // (the country's on the left as you face them, each hanging away from the board; on a mirrored floor they change poles)
  for (const [x, flag, s] of k.mx ? [[-6.15, stars, 1], [-8.8, prairie, -1]] : [[-8.8, stars, -1], [-6.15, prairie, 1]]) {
    const z = zN + 0.32, gold = paint('#c9a54e', 0.3, 0.85), side = k.mx ? -s : s;   // (side: where it hangs as built)
    k.cyl(0.16, 0.18, 0.06, gold, x, 0, z, { solid: true }); k.cyl(0.016, 0.016, 2.35, gold, x, 0.06, z); k.geo(sphereGeo(0.045, 12), gold, x, 2.45, z);
    for (let i = 0; i < 3; i++) k.picture(0.3, 0.92, x + s * (0.17 + i * 0.29), 1.85, z + (i % 2 ? 0.05 : 0), (i % 2 ? -1 : 1) * 0.35 * s, (g, w, h) => { g.save(); if (side < 0) { g.translate(w, 0); g.scale(-1, 1); } g.translate(-i * w, 0); flag(g, w * 3, h); g.restore(); }, { px: 160 });
  }
  { const d = { x0: -2.35, w: 1.05 }, z = zN + 0.03;
    k.box(d.w, 2.1, 0.045, walnut, d.x0 + d.w / 2, 0, z, { solid: true }); for (const y of [0.25, 1.2]) k.box(d.w - 0.3, 0.75, 0.012, paint('#4e3020', 0.5), d.x0 + d.w / 2, y, z + 0.028); k.box(0.03, 0.03, 0.14, paint('#c9a54e', 0.3, 0.85), d.x0 + 0.12, 1.0, z + 0.06); }
  // the stage with its burrow, a rocking chair on the rug
  const [x0, x1, z0, z1, y] = STAGE; k.box(x1 - x0, y, z1 - z0, S.oak(), (x0 + x1) / 2, 0, (z0 + z1) / 2);
  k.picture(z1 - z0, H2 - y, x0 + 0.015, y + (H2 - y) / 2, (z0 + z1) / 2, PI / 2, (g, w, h) => burrow(g, w, h, 0), { px: 190 }); k.picture(x1 - x0, H2 - y, (x0 + x1) / 2, y + (H2 - y) / 2, z1 - 0.015, PI, (g, w, h) => burrow(g, w, h, 1), { px: 190 });
  k.picture(1.7, 1.2, x0 + 1.3, y + 0.012, 3.7, PI / 2, rugs.stripes, { px: 110, flat: true }).nap('stage', x0 + 1.5, y + 0.02, 3.1, 1.6);
  rocker(k, 'storychair', x0 + 1.2, 3.9, 2.25, walnut, '#a8604a', lab('Schaukelstuhl auf der Bühne', 'Rocking chair on the stage'), y);
}
/** The flag of the country, a third of it to each fold (the stars a pattern of dots). */
function stars(g, w, h) {
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); }
  g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, h * 7 / 13); g.fillStyle = '#f4f1ea';
  for (let r = 0; r < 9; r++) for (let q = 0; q < (r % 2 ? 5 : 6); q++) { g.beginPath(); g.arc(w * 0.4 * (q + (r % 2 ? 1 : 0.5)) / 6, h * 7 / 13 * (r + 0.6) / 9.6, h * 0.012, 0, 7); g.fill(); }
}
/** The flag of the state: white, a round emblem in the middle (no seal drawn), its name below it. */
function prairie(g, w, h) {
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#6f8f4e'; g.beginPath(); g.arc(w / 2, h * 0.44, h * 0.24, 0, 7); g.fill();
  g.fillStyle = '#c9a24d'; g.beginPath(); g.arc(w / 2, h * 0.4, h * 0.13, 0, 7); g.fill(); g.fillStyle = '#5a3a22'; g.fillRect(w / 2 - h * 0.05, h * 0.38, h * 0.1, h * 0.16);
  g.fillStyle = '#2b3a6b'; g.font = `700 ${h * 0.11}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ILLINOIS', w / 2, h * 0.84);
}
function rocker(k, id, x, z, ry, wood, pad, label, y = 0) {
  const f = k.frame(x, z, ry);
  for (const s of [-1, 1]) {
    for (let i = -4; i < 4; i++) { const a = (i + 0.5) / 4 * 0.42; f.put(0.04, 0.035, 0.12, wood, s * 0.24, y + a * a * 0.5, i * 0.115 + 0.0575, [-a * 0.95, 0]); }
    f.put(0.035, 0.6, 0.035, wood, s * 0.24, y + 0.03, 0.22); f.put(0.035, 1.12, 0.035, wood, s * 0.24, y + 0.03, -0.24, [-0.08, 0]); f.put(0.07, 0.03, 0.52, wood, s * 0.25, y + 0.63, 0);
  }
  f.put(0.46, 0.04, 0.46, wood, 0, y + 0.4, 0); f.put(0.42, 0.05, 0.42, paint(pad, 0.95), 0, y + 0.44, 0);
  for (let i = 0; i < 5; i++) f.put(0.05, 0.6, 0.02, wood, -0.17 + i * 0.085, y + 0.5, -0.26, [-0.08, 0]); f.put(0.5, 0.12, 0.03, wood, 0, y + 1.04, -0.29, [-0.08, 0]);
  k.solid(x, y, z, 0.6, 1.1, 0.62); k.seat(id, x, z, ry, label, { eye: 1.14 + y, kind: 'armchair', size: 0.65, top: 1.1 + y }).nap(id, x, y + 0.5, z, ry);
}

function play(k, { X, zN, walnut }) {
  const red = paint('#b5332a', 0.5), toy = ['#d9402f', '#f0b429', '#47a05a', '#3f7fc0'];
  // the activity room: cream cases along the wall and beside the screen, the red cabinet with games below it, a rug, a red
  // rocking chair, and in the middle the big table for a round of dungeons and dice
  k.gameCases();
  k.picture(2.3, 2.3, 5.3, 0.012, -5.05, 0, rugs.rings, { px: 100, flat: true, round: true }).nap('rings', 5.5, 0.02, -5.1, -0.6);
  k.picture(1.3, 0.74, 5.3, 1.86, zN + 0.05, 0, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#4a90c0'); s.addColorStop(1, '#cfe7d0'); g.fillStyle = s; g.fillRect(0, 0, w, h); cloud(g, w * 0.25, h * 0.28, h * 0.1); g.fillStyle = '#5f9a48'; g.fillRect(0, h * 0.74, w, h * 0.26); rabbit(g, w * 0.62, h * 0.9, h * 0.38, '#c9a075', '#d9402f'); }, { px: 230, lit: true, frame: BLACK() });
  const chest = ['#2f5f8f', '#a8463a', '#3f7d6a', '#e0b04a', '#6a4a86', '#c9803f'], box = (x, y, z, w, h, d, c, ry = 0) => { k.box(w, h, d, paint(c, 0.6), x, y, z, { ry }); k.box(w * 0.6, h * 0.5, d + 0.004, paint('#f1e7cf', 0.6), x, y + h * 0.25, z, { ry }); };
  k.box(1.1, 0.28, 0.4, walnut, 5.3, 0, zN + 0.24); k.box(1.1, 0.95, 0.03, red, 5.3, 0.28, zN + 0.055); for (const s of [-1, 1]) k.box(0.05, 0.95, 0.4, red, 5.3 + s * 0.525, 0.28, zN + 0.24);
  for (const y of [0.28, 0.58, 0.88, 1.19]) k.box(1.08, 0.035, 0.4, red, 5.3, y, zN + 0.24);
  k.solid(5.3, 0, zN + 0.24, 1.1, 1.23, 0.4);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2 + (r % 2); i++) for (let j = 0; j < 3 - ((i + r) % 2); j++) box(5.3 + (i - (1 + (r % 2)) / 2) * 0.33, 0.316 + r * 0.3 + j * 0.066, zN + 0.26, 0.28, 0.06, 0.26, chest[(i * 2 + j + r * 3) % 6]);
  rocker(k, 'redrocker', 8.35, -5.85, -0.75, red, '#e9dcc0', lab('Roter Schaukelstuhl', 'Red rocking chair'));
  // toys: the train on its table, the bins
  k.table(8.1, -1.65, 1.3, 0.8, paint('#6fae5a', 0.8), { h: 0.44, leg: S.oak() }); k.geo(torusGeo(0.27, 0.012, 6, 40, PI * 2), BLACK(), 8.1, 0.455, -1.65, [PI / 2, 0, 0], [1.6, 1, 1]);
  toy.forEach((c, i) => k.box(0.13, 0.08, 0.06, paint(c, 0.5), 7.8 + i * 0.16, 0.46, -1.91 + Math.abs(i - 1.5) * 0.02)); k.box(0.16, 0.16, 0.16, red, 8.56, 0.44, -1.46);
  k.box(0.4, 0.66, 2.0, S.oak(), X - 0.22, 0, -3.7, { solid: true }); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) k.box(0.3, 0.2, 0.4, paint(toy[(i + r) % 4], 0.6), X - 0.3, 0.08 + r * 0.29, -4.46 + i * 0.5);
  for (let i = 0; i < 3; i++) box(X - 0.24, 0.66 + i * 0.075, -4.2, 0.3, 0.07, 0.3, chest[(i * 2 + 1) % 6], i * 0.12);
  gameTable(k, 5.2, -2.65, walnut);
  // beside the door, the board that says which game stands on the cases and puts another there (ui/game-shelves.js)
  k.picture(1.0, 0.7, 2.45, 1.5, zN + 0.012, 0, gameBoard, { px: 260 });
  k.use('game-shelves', 2.45, 1.15, zN + 0.07, 1.0, 0.7, 0.14, lab('Spieleregale wählen', 'Choose the game shelves'));
  // the blue room: the display with the new books, two computers, a clock, a table to read at
  const f = k.frame(X - 0.3, 3.1, -PI / 2), book = ['#a8463a', '#2f5f8f', '#e0b04a', '#3f7d6a', '#6a4a86', '#d9d2bd'];
  f.put(2.4, 1.5, 0.3, walnut, 0, 0, -0.1); for (let r = 0; r < 3; r++) { f.put(2.3, 0.03, 0.2, S.oak(), 0, 0.42 + r * 0.38, 0.14); for (let i = 0; i < 8; i++) f.put(0.19, 0.27, 0.025, paint(book[(i * 2 + r) % 6], 0.6), -0.98 + i * 0.28, 0.45 + r * 0.38, 0.15, [-0.22, 0]); }
  k.solid(X - 0.3, 0, 3.1, 0.6, 1.5, 2.5); k.picture(1.6, 0.3, X - 0.02, 1.72, 3.1, -PI / 2, sign('New Books', '#2f5f8f', '#fff6dc', 0.8));
  k.picture(0.36, 0.36, 3.0, 2.0, 0.79, 0, face('#1c1c1e', [[0.7, 0.5], [1.6, 1]]), { px: 220, round: true });
  for (const x of [3.4, 4.9]) { k.table(x, 5.1, 1.3, 0.65, S.oak()); k.computer(x, 0.74, 5.2, PI); k.shell(x, 4.45, 0, '#3f7073'); k.use('computer', x, 0.74, 5.2, 0.6, 0.5, 0.3, lab('Computer (Blaues Zimmer)', 'Computer (blue room)')); }
  k.table(5.5, 2.5, 1.4, 0.9, walnut); for (const s of [-1, 1]) k.wooden(5.5, 2.5 + s * 0.72, s < 0 ? 0 : PI, '#5f86a0');
  k.seat('blue1', 5.5, 3.22, PI, lab('Tisch im blauen Zimmer', 'Table in the blue room'), { stand: [0, 0.75] });
  k.shelves(-0.14, 3.6, PI / 2, 2.8, 1.9, 5, { end: walnut });
  k.picture(0.9, 0.62, 8.5, 1.6, 0.79, 0, (g, w, h) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f7fc0'; g.font = `700 ${h * 0.3}px Georgia, serif`; g.fillText('READ', w / 2, h * 0.34); g.fillStyle = '#a8463a'; g.font = `600 ${h * 0.17}px Georgia, serif`; g.fillText('everything', w / 2, h * 0.68); }, { px: 160, frame: walnut });
}

/** The board beside the activity room's door: a cork board with a card for the game shelves and a die. */
function gameBoard(g, w, h) {
  g.fillStyle = '#5b3a22'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c49a64'; g.fillRect(w * 0.035, w * 0.035, w - w * 0.07, h - w * 0.07);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(92,58,30,0.18)' : 'rgba(240,214,170,0.22)'; g.fillRect((i * 97) % w, (i * 53) % h, 2, 2); }
  g.save(); g.translate(w * 0.5, h * 0.5); g.rotate(-0.03);
  g.fillStyle = '#f6efdc'; g.fillRect(-w * 0.36, -h * 0.3, w * 0.72, h * 0.6);
  g.fillStyle = '#7a2e24'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${h * 0.13}px Georgia, serif`; g.fillText('GAME SHELVES', 0, -h * 0.13);
  g.fillStyle = '#3b3b3b'; g.font = `italic ${h * 0.085}px Georgia, serif`; g.fillText('choose a game here', 0, h * 0.08);
  g.restore();
  g.fillStyle = '#c0392b'; g.beginPath(); g.arc(w * 0.5, h * 0.17, h * 0.035, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(w * 0.84, h * 0.74); g.rotate(0.3); g.fillStyle = '#f3f0e8'; g.fillRect(-h * 0.08, -h * 0.08, h * 0.16, h * 0.16);
  g.fillStyle = '#1c1c1e'; for (const [a, b] of [[-1, -1], [1, 1], [0, 0], [-1, 1], [1, -1]]) { g.beginPath(); g.arc(a * h * 0.045, b * h * 0.045, h * 0.014, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

/** The table for role-playing and board games: the map of a dungeon with its figures, the game master's screen, dice, sheets. */
function gameTable(k, x, z, walnut) {
  const top = 0.74, ink = '#2c2a27';
  k.table(x, z, 2.3, 1.15, walnut); k.box(2.1, 0.07, 0.06, walnut, x, top - 0.1, z);
  const chair = '#6b4a8e';
  for (const u of [-0.7, 0, 0.7]) { k.shell(x + u, z - 0.88, 0, chair); k.shell(x + u, z + 0.88, PI, chair); }
  k.shell(x - 1.5, z, PI / 2, chair); k.shell(x + 1.5, z, -PI / 2, chair);
  // squared paper: rooms, corridors, a round hall, a chasm
  k.picture(0.95, 0.66, x + 0.12, top + 0.004, z, 0, (g, w, h) => {
    const s = w / 24; g.fillStyle = '#a8996f'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f3930'; g.fillRect(s * 0.6, s * 0.6, w - s * 1.2, h - s * 1.2);
    g.fillStyle = '#bfb28c'; for (const [a, b, c, d] of [[2, 2, 6, 5], [8, 4, 4, 1], [12, 2, 8, 6], [15, 8, 2, 3], [3, 7, 1, 4], [2, 11, 8, 4], [10, 12, 3, 1]]) g.fillRect(a * s, b * s, c * s, d * s);
    blob(g, s * 16, s * 12.6, s * 2.8, '#bfb28c'); oval(g, '#2f5f7f', s * 6, s * 13, s * 2.2, s * 0.8);
    g.strokeStyle = 'rgba(60,50,35,.35)'; g.lineWidth = Math.max(1, s * 0.05); for (let i = 1; i < 24; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    for (const [a, b] of [[8, 4], [12, 4], [15, 8], [10, 12]]) { g.fillStyle = '#8c4a2c'; g.fillRect(a * s - s * 0.15, b * s, s * 0.3, s); }
  }, { px: 420, flat: true });
  // the figures on it, and what they are up against
  const figure = (u, o, c, h = 0.045) => { k.cyl(0.013, 0.013, 0.004, BLACK(), x + u, top + 0.006, z + o, { seg: 12 }); k.cyl(0.004, 0.009, h * 0.7, paint(c, 0.5), x + u, top + 0.01, z + o, { seg: 8 }); k.geo(sphereGeo(0.006, 8), paint('#d9b48f'), x + u, top + 0.012 + h * 0.78, z + o); };
  figure(0.0, -0.13, '#3f7fc0'); figure(0.05, -0.17, '#b5332a'); figure(0.09, -0.11, '#47a05a'); figure(0.15, -0.16, '#8a5a34');
  k.geo(sphereGeo(0.03, 12), paint('#7a2320', 0.5), x + 0.31, top + 0.04, z - 0.12, [0, 0, 0], [1.4, 0.9, 0.8]); k.geo(sphereGeo(0.016, 10), paint('#7a2320', 0.5), x + 0.265, top + 0.075, z - 0.12);
  for (const s of [-1, 1]) k.box(0.05, 0.002, 0.06, paint('#a8463a', 0.6), x + 0.32, top + 0.06, z - 0.12 + s * 0.045, { ry: s * 0.4 });
  // the game master's place at the end of the table: the screen of three boards, notes behind it
  const art = (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#3b2350'); s.addColorStop(1, '#c9603a'); g.fillStyle = s; g.fillRect(0, 0, w, h); blob(g, w * 0.72, h * 0.34, h * 0.13, '#f3dfa8'); poly(g, '#1d1626', [0, h], [0, h * 0.72], [w * 0.2, h * 0.5], [w * 0.36, h * 0.7], [w * 0.4, h * 0.36], [w * 0.44, h * 0.36], [w * 0.44, h * 0.3], [w * 0.47, h * 0.36], [w * 0.52, h * 0.36], [w * 0.56, h * 0.7], [w * 0.8, h * 0.56], [w, h * 0.78], [w, h]); };
  const sx = x - 0.62; k.box(0.006, 0.23, 0.3, paint(ink), sx, top, z); k.picture(0.3, 0.23, sx + 0.004, top + 0.115, z, PI / 2, art, { px: 420 });
  for (const s of [-1, 1]) k.box(0.2, 0.23, 0.006, paint('#4a2d5e', 0.7), sx - 0.085, top, z + s * 0.2, { ry: s * 0.95 });
  const sheet = (g, w, h) => { g.fillStyle = '#f7f1e0'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = w * 0.012; g.strokeRect(w * 0.07, h * 0.06, w * 0.86, h * 0.09); for (let i = 0; i < 6; i++) g.strokeRect(w * 0.07, h * (0.2 + i * 0.12), w * 0.17, h * 0.09); g.fillStyle = 'rgba(44,42,39,.55)'; for (let i = 0; i < 13; i++) g.fillRect(w * 0.32, h * (0.21 + i * 0.055), w * (0.35 + ((i * 7) % 5) * 0.05), h * 0.012); };
  for (const [u, o, r] of [[-0.55, -0.42, 0.1], [0.05, -0.45, -0.08], [0.72, -0.42, 0.06], [-0.05, 0.45, PI + 0.07], [0.7, 0.43, PI - 0.1], [0.92, 0.02, -PI / 2], [-0.92, 0.05, PI / 2]]) k.picture(0.2, 0.27, x + u, top + 0.004, z + o, r + PI, sheet, { px: 330, flat: true });
  // dice, pencils, rule books, mugs
  const die = (geo, c, u, o, y, t) => k.geo(geo, paint(c, 0.25), x + u, top + y, z + o, [t, t * 2, 0]), D = [new THREE.IcosahedronGeometry(0.014), new THREE.OctahedronGeometry(0.013), new THREE.TetrahedronGeometry(0.014), new THREE.DodecahedronGeometry(0.013)];
  [['#b5332a', 0.72, -0.12], ['#2f6fb0', 0.78, -0.08], ['#47a05a', 0.3, 0.42], ['#6a4a86', 0.36, 0.45], ['#e0b04a', -0.3, -0.36], ['#2c2a27', -0.24, -0.4], ['#b5332a', -0.86, 0.26], ['#3f7d6a', -0.8, 0.22]].forEach(([c, u, o], i) => die(D[i % 4], c, u, o, 0.012, i * 0.8));
  for (const [u, o, r] of [[0.24, -0.46, 0.5], [0.5, 0.46, 1.2], [-0.35, 0.44, 0.2]]) k.box(0.15, 0.007, 0.007, paint('#e0b04a'), x + u, top, z + o, { ry: r });
  for (const [u, o, c, i] of [[-0.95, -0.32, '#7a2320', 0], [-0.95, -0.32, '#23415e', 1], [-0.94, -0.31, '#2f5a40', 2]]) k.box(0.21, 0.028, 0.28, paint(c, 0.5), x + u, top + i * 0.029, z + o, { ry: 0.1 + i * 0.14 });
  for (const [u, o, c] of [[0.98, -0.4, '#c9553d'], [-0.62, 0.42, '#3f7073'], [0.42, -0.47, '#e6dfc9']]) k.cyl(0.036, 0.032, 0.09, paint(c, 0.4), x + u, top, z + o);
  k.seat('gamemaster', x - 1.5, z, PI / 2, lab('Spielleiter (Spieltisch)', 'Game master (game table)')); k.seat('player', x + 0.7, z + 0.88, PI, lab('Spieltisch · Platz am Fenster', 'Game table · by the window')); k.seat('player2', x, z - 0.88, 0, lab('Spieltisch · Platz an der Tür', 'Game table · by the door'));
}
