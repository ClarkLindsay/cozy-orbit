// The town round the Marion Carnegie Library, built from the numbers in carnegie-town.js for garden.js: the neighbours'
// houses and halls (walls of siding, brick, ribbed metal or stucco with their windows, gabled, hipped or flat roofs,
// doors, porches, chimneys), the lodge hall and the civic centre beside the library, the wooden poles with their wires and
// street lights, the flagpole, the memorial and the lamps across the street, the cars beside the houses. All of it is of
// the garden's own materials (nature.js), so the haze, the rain, the snow and the light of the day lie on it as on the
// library. The windows light up at night (apply). Everything is drawn from our own pictures (canvas), none from photographs.
import * as THREE from 'three';
import { boxGeo, cylGeo, planeGeo, Parts } from './geo.js';
import { natureMaterial } from './nature.js';
import { canvasTexture, speckle } from './carnegie.js';
import { seeded } from '../core/hash.js';
import { LOT_GROUND as G, WALK_Y } from './carnegie-lot.js';
import { BUILDINGS, DRIVES, TOWN_LOTS, TOWN_CARS, POLE_LINES, POLE_LIGHTS, POLE_H, WIRES, wireAt, STREET_THINGS } from './carnegie-town.js';
import { flat, flagTexture } from './carnegie-grounds.js';
import { carMaker } from './carnegie-cars.js';
import { touch } from '../core/platform.js';

const nat = (o, extra) => natureMaterial('plain', { fog: false, ...o }, { noLamps: true, key: ':unlit', ...extra });

// ---------------------------------------------------------------- the pictures of the walls and roofs --------------------
// A wall's picture: four bays of 3 m side by side (256 px each), the upper half one storey with a window in each bay, the
// lower half the plain wall (gables, plinths, storeys above the windows). Its glow at night: some of the windows lit.
const PX = 256 / 3;
// a phone draws them at half the size in each direction (a quarter of the memory): seen from the library's grounds the
// walls are some metres away at least
const SCALE = touch ? 0.5 : 1;
const BASES = {
  'siding-white': ['#eceae4', 'lap'], 'siding-shutters': ['#eceae4', 'lap'], 'siding-cream': ['#e4dcc4', 'lap'], 'siding-grey': ['#b9bcbc', 'lap'],
  'siding-blue': ['#a9b8c4', 'lap'], 'siding-yellow': ['#e6d9a6', 'lap'], 'siding-sage': ['#b5bea2', 'lap'],
  'brick-red': ['#8a3b2e', 'brick'], 'brick-brown': ['#6e4a36', 'brick'], 'brick-grey': ['#8d8a86', 'brick'], 'brick-old': ['#7d3a2b', 'brick'],
  'metal-white': ['#e8e8e4', 'rib'], 'stucco-tan': ['#cdb48d', 'stucco'], 'civic': ['#d8ccb2', 'stucco'], 'civic-base': ['#7b5d45', 'stucco'],
};
function paintBase(g, kind, colour, x, y, w, h) {
  g.fillStyle = colour; g.fillRect(x, y, w, h);
  if (kind === 'lap') for (let yy = y; yy < y + h; yy += 17) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x, yy + 14, w, 3); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, yy, w, 2); }
  if (kind === 'rib') for (let xx = x; xx < x + w; xx += 26) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(xx, y, 3, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(xx + 4, y, 4, h); }
  if (kind === 'brick') {
    const tones = ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0.04)', 'rgba(40,10,0,0.1)'];
    for (let r = 0, yy = y; yy < y + h; r++, yy += 7) {
      g.fillStyle = 'rgba(210,200,185,0.55)'; g.fillRect(x, yy + 6, w, 1);
      for (let xx = x - (r % 2 ? 9 : 0); xx < x + w; xx += 19) { g.fillStyle = tones[(r * 5 + Math.round(xx)) & 3]; g.fillRect(xx, yy, 18, 6); g.fillStyle = 'rgba(210,200,185,0.5)'; g.fillRect(xx + 18, yy, 1, 6); }
    }
  }
  if (kind === 'stucco') { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); speckle(g, x + w, y + h, 6000, 0.09); g.restore(); }
}
/** Window styles: [width, height, sill] in metres; panes across × up. */
const STYLES = { house: [1.0, 1.45, 0.95, 2, 2], shop: [2.3, 1.9, 0.55, 3, 1], tall: [0.9, 2.0, 0.85, 2, 3], none: null };
const LIT = { house: [1, 0, 1, 1], shop: [1, 1, 0, 1], tall: [0, 1, 1, 0] };
const textures = new Map();
/** The picture of a wall and its glow at night; the glow depends on the window style alone and is shared. */
function wallPictures(wall, style) {
  const key = wall + '|' + style;
  if (textures.has(key)) return textures.get(key);
  const [colour, kind] = BASES[wall], S = STYLES[style];
  const win = (g, i, glow) => {
    if (!S) return;
    const [w, h, sill, cols, rows] = S, cx = i * 256 + 128, x0 = cx - w * PX / 2, y1 = 256 - sill * PX, y0 = y1 - h * PX;
    if (glow) { if (LIT[style][i]) { g.fillStyle = '#ffd59a'; g.fillRect(x0 + 6, y0 + 6, w * PX - 12, h * PX - 12); } return; }
    if (wall === 'siding-shutters') { g.fillStyle = '#5b6066'; g.fillRect(x0 - 30, y0, 26, h * PX); g.fillRect(x0 + w * PX + 4, y0, 26, h * PX); }
    g.fillStyle = '#f2f0ea'; g.fillRect(x0 - 5, y0 - 5, w * PX + 10, h * PX + 10);
    const glass = g.createLinearGradient(x0, y0, x0 + w * PX, y0 + h * PX); glass.addColorStop(0, '#5d6b78'); glass.addColorStop(0.45, '#2c3640'); glass.addColorStop(1, '#3d4852');
    g.fillStyle = glass; g.fillRect(x0 + 3, y0 + 3, w * PX - 6, h * PX - 6);
    g.fillStyle = '#f2f0ea';
    for (let c = 1; c < cols; c++) g.fillRect(x0 + c * w * PX / cols - 2, y0, 4, h * PX);
    for (let r = 1; r < rows; r++) g.fillRect(x0, y0 + r * h * PX / rows - 2, w * PX, 4);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x0 - 8, y1 + 4, w * PX + 16, 6);    // the sill
  };
  const map = canvasTexture(1024 * SCALE, 512 * SCALE, (g) => { g.scale(SCALE, SCALE); paintBase(g, kind, colour, 0, 0, 1024, 512); for (let i = 0; i < 4; i++) win(g, i, false); }, true);
  const glowKey = 'glow|' + style;
  if (S && !textures.has(glowKey)) textures.set(glowKey, canvasTexture(1024 * SCALE, 512 * SCALE, (g) => { g.scale(SCALE, SCALE); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 4; i++) win(g, i, true); }, true));
  const out = { map, glow: S ? textures.get(glowKey) : null };
  textures.set(key, out);
  return out;
}
function roofPicture(kind) {
  const key = 'roof|' + kind;
  if (textures.has(key)) return textures.get(key).map;
  const base = { 'shingle-grey': '#5f6264', 'shingle-black': '#34363a', 'shingle-brown': '#5e4a3c', 'metal-grey': '#7c8184', flat: '#8e8f8c' }[kind];
  const map = canvasTexture(512 * SCALE, 512 * SCALE, (g) => {
    const w = 512, h = 512; g.scale(SCALE, SCALE);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (kind.startsWith('shingle')) {
      const r = seeded(kind.length * 7);
      for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = -(row % 2) * 21; x < w; x += 42) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + r() * 0.08})`; g.fillRect(x, y, 41, 31); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, y + 29, 42, 3); g.fillRect(x + 40, y, 2, 30); }
    } else if (kind === 'metal-grey') for (let x = 0; x < w; x += 48) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + 4, 0, 3, h); }
    else speckle(g, w, h, 9000, 0.12);
  }, true);
  textures.set(key, { map });
  return map;
}

// ---------------------------------------------------------------- faces --------------------------------------------------
/** Faces gathered per material and built into one mesh each: quads and triangles with flat normals and their uvs. */
class Faces {
  constructor() { this.byMat = new Map(); }
  #list(mat) { if (!this.byMat.has(mat)) this.byMat.set(mat, { p: [], n: [], uv: [] }); return this.byMat.get(mat); }
  tri(mat, a, b, c, ua, ub, uc) {
    const L = this.#list(mat), e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { L.p.push(...p); L.n.push(...n); L.uv.push(...u); }
  }
  /** a, b, c, d counter-clockwise as seen from the side it faces. */
  quad(mat, a, b, c, d, ua, ub, uc, ud) { this.tri(mat, a, b, c, ua, ub, uc); this.tri(mat, a, c, d, ua, uc, ud); }
  build(name) {
    const group = new THREE.Group(); group.name = name;
    for (const [mat, L] of this.byMat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.userData.noAO = true; m.renderOrder = 12;
      group.add(m);
    }
    return group;
  }
}

export function townscape({ lampGlass, pool }) {
  const F = new Faces(), p = new Parts(), glow = new Parts(), pools = new Parts(), rnd = seeded(4242);
  const mats = new Map(), glowing = [];
  const wallMat = (wall, style) => {
    const key = wall + '|' + style;
    if (!mats.has(key)) {
      const t = wallPictures(wall, style);
      const m = nat({ map: t.map, color: 0xffffff, roughness: 0.85, ...(t.glow ? { emissiveMap: t.glow, emissive: 0xffc98a, emissiveIntensity: 0 } : {}) }, { puddles: 0, litter: 0 });
      if (t.glow) glowing.push(m);
      mats.set(key, m);
    }
    return mats.get(key);
  };
  const roofMat = (kind) => { const key = 'roof|' + kind; if (!mats.has(key)) mats.set(key, nat({ map: roofPicture(kind), color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }, { litter: 0.4 })); return mats.get(key); };
  const paint = (color, o = {}) => { const key = 'paint|' + color + JSON.stringify(o); if (!mats.has(key)) mats.set(key, nat({ color, roughness: 0.6, ...o })); return mats.get(key); };
  const white = paint(0xf0eee8), concrete = paint(0xc9c3b6, { roughness: 0.95 }), black = paint(0x1d1f21, { roughness: 0.5, metalness: 0.4 });
  const wood = paint(0x6b5a48, { roughness: 0.95 }), brown = paint(0x4a3a2e, { roughness: 0.8 });
  const glass = nat({ color: 0x27313a, roughness: 0.15, metalness: 0.35, emissive: 0xffd9a6, emissiveIntensity: 0 });
  glowing.push(glass);

  // --- the walls of a building: storey by storey round it, their windows in bays of the picture ------------------------
  /** One wall from (sx, sz) along the unit `right` for `len` metres, facing `n`, from y0 to y1 (above the lawn). */
  const wall = (mat, sx, sz, rx, rz, len, y0, y1, storeys, offU, inset = 0) => {
    const nx = -rz, nz = rx, ox = sx + nx * inset, oz = sz + nz * inset, bays = Math.max(1, Math.round(len / 3)), U = (s) => offU + s / len * bays / 4;
    const at = (s, y) => [ox + rx * s, G + y, oz + rz * s];
    const hs = (y1 - y0) / storeys;
    for (let k = 0; k < storeys; k++) {
      const a = y0 + k * hs, b = a + hs, va = 0.5, vb = 0.5 + 0.5 * hs / 3;
      F.quad(mat, at(0, a), at(len, a), at(len, b), at(0, b), [U(0), va], [U(len), va], [U(len), vb], [U(0), vb]);
    }
    // down into the lawn, the plain wall
    F.quad(mat, at(0, -0.2), at(len, -0.2), at(len, y0), at(0, y0), [U(0), 0.45], [U(len), 0.45], [U(len), 0.5], [U(0), 0.5]);
  };
  /** The four walls of [x0, x1] × [z0, z1]: +z, -x, -z, +x, each as seen from outside. */
  const sides = (b) => [
    { s: [b.x0, b.z1], r: [1, 0], len: b.x1 - b.x0, face: '+z' }, { s: [b.x1, b.z0], r: [-1, 0], len: b.x1 - b.x0, face: '-z' },
    { s: [b.x1, b.z1], r: [0, -1], len: b.z1 - b.z0, face: '+x' }, { s: [b.x0, b.z0], r: [0, 1], len: b.z1 - b.z0, face: '-x' },
  ];
  /** A gable triangle over the wall from (ax, az) to (bx, bz) at the eaves, its top at y1 over the middle. */
  const gableEnd = (mat, ax, az, bx, bz, ye, y1, off) => {
    const len = Math.hypot(bx - ax, bz - az), u = (s) => off + s / 12;
    F.tri(mat, [ax, G + ye, az], [bx, G + ye, bz], [(ax + bx) / 2, G + y1, (az + bz) / 2], [u(0), 0.02], [u(len), 0.02], [u(len / 2), Math.min(0.48, 0.02 + (y1 - ye) / 6)]);
  };
  /** A sloping face of a roof, corners counter-clockwise from outside; tiles along its first edge, up the slope. */
  const slope = (mat, pts) => {
    const [a, b] = pts, ex = b[0] - a[0], ez = b[2] - a[2], el = Math.hypot(ex, ez) || 1, ux = ex / el, uz = ez / el;
    const uvs = pts.map((q) => { const dx = q[0] - a[0], dz = q[2] - a[2], along = dx * ux + dz * uz, acr = Math.hypot(dx - along * ux, dz - along * uz), up = Math.hypot(acr, q[1] - a[1]); return [along / 4, up / 4]; });
    if (pts.length === 4) F.quad(mat, ...pts, ...uvs); else F.tri(mat, ...pts, ...uvs);
  };

  for (const b of BUILDINGS) {
    const style = b.kind === 'shop' ? 'shop' : b.kind === 'old' ? 'tall' : b.kind === 'lodge' || b.kind === 'civic' || b.kind === 'garage' ? 'none' : 'house';
    const mat = wallMat(b.wall, style), gmat = wallMat(b.gable || b.wall, 'none'), roofing = roofMat(b.roofing || 'shingle-grey');
    const storeys = Math.max(1, Math.round(b.h / 3)), flatTop = b.roof === 'flat', top = b.h + (flatTop ? 0.35 : 0), offU = (b.seed % 4) / 4;
    for (const w of sides(b)) wall(mat, w.s[0], w.s[1], w.r[0], w.r[1], w.len, 0, top, storeys, offU);
    const dx = b.x1 - b.x0, dz = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, o = 0.35, e = b.h, ye = e - o * b.pitch;
    let ridgeY = e;
    if (flatTop) {
      F.quad(roofMat('flat'), [b.x0, G + top, b.z1], [b.x1, G + top, b.z1], [b.x1, G + top, b.z0], [b.x0, G + top, b.z0], [b.x0 / 4, b.z1 / 4], [b.x1 / 4, b.z1 / 4], [b.x1 / 4, b.z0 / 4], [b.x0 / 4, b.z0 / 4]);
      for (const w of sides(b)) { const ln = w.len + 0.2; p.add(boxGeo(w.r[0] ? ln : 0.3, 0.1, w.r[0] ? 0.3 : ln), white, [w.s[0] + w.r[0] * w.len / 2, G + top + 0.05, w.s[1] + w.r[1] * w.len / 2]); }
    } else if (b.roof === 'gable') {
      const fwd = b.kind === 'porch' ? b.porch : 0;                   // (the roof of the low house across the street reaches over its porch)
      if (b.ridge === 'x') {
        const h = b.pitch * dz / 2, x0 = b.x0 - o, x1 = b.x1 + o; ridgeY = e + h;
        slope(roofing, [[x0, G + ye, b.z1 + o], [x1, G + ye, b.z1 + o], [x1, G + e + h, cz], [x0, G + e + h, cz]]);
        slope(roofing, [[x1, G + ye, b.z0 - o], [x0, G + ye, b.z0 - o], [x0, G + e + h, cz], [x1, G + e + h, cz]]);
        gableEnd(gmat, b.x1, b.z1, b.x1, b.z0, e, e + h, offU); gableEnd(gmat, b.x0, b.z0, b.x0, b.z1, e, e + h, offU);
      } else {
        const h = b.pitch * dx / 2, z0 = b.z0 - o - fwd, z1 = b.z1 + o; ridgeY = e + h;
        slope(roofing, [[b.x1 + o, G + ye, z1], [b.x1 + o, G + ye, z0], [cx, G + e + h, z0], [cx, G + e + h, z1]]);
        slope(roofing, [[b.x0 - o, G + ye, z0], [b.x0 - o, G + ye, z1], [cx, G + e + h, z1], [cx, G + e + h, z0]]);
        gableEnd(gmat, b.x0, b.z1, b.x1, b.z1, e, e + h, offU);
        gableEnd(gmat, b.x1, b.z0 - fwd, b.x0, b.z0 - fwd, e, e + h, offU);
        if (fwd) {                                                      // the porch under it: columns and a floor
          gableEnd(gmat, b.x1, b.z0, b.x0, b.z0, e, e + h, offU);
          for (let i = 0; i < 4; i++) p.add(boxGeo(0.2, e, 0.2), white, [b.x0 + 0.5 + i * (dx - 1.0) / 3, G + e / 2, b.z0 - fwd + 0.25]);
          p.add(boxGeo(dx, 0.08, 0.2), white, [cx, G + e - 0.04, b.z0 - fwd + 0.25]);
          p.add(boxGeo(dx + 0.2, 0.3, fwd + 0.1), concrete, [cx, G + 0.05, b.z0 - fwd / 2]);
        }
      }
    } else {                                                            // hipped: a ridge along the longer side
      const long = dx >= dz, h = b.pitch * Math.min(dx, dz) / 2, half = Math.min(dx, dz) / 2; ridgeY = e + h;
      const X0 = b.x0 - o, X1 = b.x1 + o, Z0 = b.z0 - o, Z1 = b.z1 + o, y = G + ye, yr = G + e + h;
      if (long) {
        const r0 = [b.x0 + half, yr, cz], r1 = [b.x1 - half, yr, cz];
        slope(roofing, [[X0, y, Z1], [X1, y, Z1], r1, r0]); slope(roofing, [[X1, y, Z0], [X0, y, Z0], r0, r1]);
        slope(roofing, [[X1, y, Z1], [X1, y, Z0], r1]); slope(roofing, [[X0, y, Z0], [X0, y, Z1], r0]);
      } else {
        const r0 = [cx, yr, b.z0 + half], r1 = [cx, yr, b.z1 - half];
        slope(roofing, [[X1, y, Z1], [X1, y, Z0], r0, r1]); slope(roofing, [[X0, y, Z0], [X0, y, Z1], r1, r0]);
        slope(roofing, [[X0, y, Z1], [X1, y, Z1], r1]); slope(roofing, [[X1, y, Z0], [X0, y, Z0], r0]);
      }
    }
    // the door on the front, a step before it; a porch roof on posts on some
    const fw = sides(b).find((w) => w.face === b.front), nx = -fw.r[1], nz = fw.r[0];
    const along = b.kind === 'porch' || b.kind === 'shop' || b.kind === 'civic' ? 0.5 : 0.32 + (b.seed % 3) * 0.12;
    const doorAt = (t, wd, hd) => {
      const x = fw.s[0] + fw.r[0] * fw.len * t + nx * 0.04, z = fw.s[1] + fw.r[1] * fw.len * t + nz * 0.04;
      p.add(boxGeo(fw.r[0] ? wd : 0.08, hd, fw.r[0] ? 0.08 : wd), paint(b.door), [x, G + hd / 2 + 0.12, z]);
      p.add(boxGeo(fw.r[0] ? wd + 0.5 : 0.5, 0.18, fw.r[0] ? 0.5 : wd + 0.5), concrete, [x + nx * 0.25, G + 0.05, z + nz * 0.25]);
      return [x, z];
    };
    if (b.kind !== 'lodge' && b.kind !== 'civic') {
      const [x, z] = doorAt(along, b.kind === 'shop' ? 1.8 : 0.95, b.kind === 'garage' ? 2.2 : 2.1);
      if (b.porch && b.kind !== 'porch') {
        const w = Math.min(fw.len * 0.55, 5), d = b.porch, y1 = Math.min(b.h, 2.9) - 0.05, y0 = y1 - 0.35, rx = fw.r[0], rz = fw.r[1];
        const c = (s, dd, yy) => [x + rx * s + nx * dd, G + yy, z + rz * s + nz * dd];
        slope(roofing, [c(-w / 2, d + 0.2, y0), c(w / 2, d + 0.2, y0), c(w / 2, 0, y1), c(-w / 2, 0, y1)]);
        for (const s of [-w / 2 + 0.15, w / 2 - 0.15]) p.add(boxGeo(0.14, y0, 0.14), white, [x + rx * s + nx * (d - 0.05), G + y0 / 2, z + rz * s + nz * (d - 0.05)]);
        p.add(boxGeo(rx ? w : d, 0.25, rx ? d : w), concrete, [x + nx * d / 2, G + 0.06, z + nz * d / 2]);
      }
      if (b.chimney && b.roof !== 'flat') { const t = b.seed % 2 ? 0.2 : 0.8; p.add(boxGeo(0.7, ridgeY - b.h + 1.6, 0.7), wallMat('brick-red', 'none'), [b.x0 + dx * (b.ridge === 'x' ? t : 0.5) + (b.ridge === 'x' ? 0 : dx * 0.18), G + (ridgeY + b.h) / 2 + 0.6, b.z0 + dz * (b.ridge === 'z' ? t : 0.5) + (b.ridge === 'z' ? 0 : dz * 0.18)]); }
    }
    // a dark brown mansard band round the top of the low commercial building
    if (b.kind === 'shop' && b.wall === 'stucco-tan') for (const w of sides(b)) {
      const nx2 = -w.r[1], nz2 = w.r[0], a = [w.s[0], G + top - 0.95, w.s[1]], bb = [w.s[0] + w.r[0] * w.len, G + top - 0.95, w.s[1] + w.r[1] * w.len];
      const up = (q) => [q[0] - nx2 * 0.0, q[1] + 0.95, q[2] - nz2 * 0.0], out = (q) => [q[0] + nx2 * 0.45, q[1], q[2] + nz2 * 0.45];
      slope(roofMat('shingle-brown'), [out(a), out(bb), up(bb), up(a)]);
    }
  }

  // --- the lodge hall: a band of brick round its foot, the brick porch with the glass door, the concrete before it -------
  {
    const b = BUILDINGS.find((q) => q.kind === 'lodge'), base = wallMat('brick-red', 'none');
    for (const w of sides(b)) wall(base, w.s[0], w.s[1], w.r[0], w.r[1], w.len, 0, 1.1, 1, 0, 0.04);
    const px0 = 25.0, px1 = 29.6, pz0 = b.z1 - 0.1, pz1 = b.z1 + 1.3, ph = 4.4;
    const porch = { x0: px0, x1: px1, z0: pz0, z1: pz1 };
    for (const w of sides(porch)) wall(base, w.s[0], w.s[1], w.r[0], w.r[1], w.len, 0, ph, 1, 0);
    p.add(boxGeo(px1 - px0 + 0.2, 0.2, pz1 - pz0 + 0.2), white, [(px0 + px1) / 2, G + ph + 0.1, (pz0 + pz1) / 2]);
    p.add(boxGeo(1.9, 2.3, 0.06), glass, [(px0 + px1) / 2, G + 1.25, pz1 + 0.02]);
    p.add(boxGeo(2.05, 0.08, 0.08), black, [(px0 + px1) / 2, G + 2.42, pz1 + 0.04]); p.add(boxGeo(0.06, 2.3, 0.08), black, [(px0 + px1) / 2, G + 1.25, pz1 + 0.04]);
    p.add(flat([b.x0, b.x1, b.z1, b.z1 + 1.6], 1.6, 1.6), concrete, [0, WALK_Y + 0.004, 0]);
    flagpole(17.6, b.z1 + 0.9, 8.0);
  }
  // --- the civic centre: its brown foot, the painted band on the side facing the library (an abstract one of our own), the
  // air conditioners against the wall behind yellow posts, a brown door
  {
    const b = BUILDINGS.find((q) => q.kind === 'civic'), base = wallMat('civic-base', 'none');
    for (const w of sides(b)) wall(base, w.s[0], w.s[1], w.r[0], w.r[1], w.len, 0, 3.2, 1, 0, 0.03);
    const mural = nat({ roughness: 0.8, map: canvasTexture(2048, 176, (g, w, h) => {
      const r = seeded(31), cols = ['#d9822b', '#e7b43c', '#2f7f86', '#9d3b2d', '#f1e3c4', '#5a3f6e', '#c4572e', '#3d6b8f'];
      g.fillStyle = '#e9d9b8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.55 + r() * 0.4; g.beginPath(); const x = r() * w, y = r() * h, s = 30 + r() * 120; g.moveTo(x, y - s); g.lineTo(x + s * (0.6 + r()), y + s * 0.4); g.lineTo(x - s * (0.4 + r()), y + s * (0.2 + r())); g.closePath(); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = 'rgba(60,40,30,0.85)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
    }) });
    p.add(planeGeo(43, 3.6), mural, [b.x0 - 0.04, G + 6.0, (b.z0 + b.z1) / 2 - 1.5], [0, -Math.PI / 2, 0]);
    const unit = paint(0x9ea3a6, { roughness: 0.6, metalness: 0.3 }), grille = paint(0x3c4044), yellow = paint(0xe2b021, { roughness: 0.5 });
    for (const z of [-21, -17.6, -3, 5.5]) {
      p.add(boxGeo(1.3, 1.9, 2.0), unit, [b.x0 - 0.7, G + 0.95, z]); p.add(boxGeo(1.0, 0.04, 1.7), grille, [b.x0 - 0.7, G + 1.92, z]);
      for (const dz of [-1.15, 1.15]) p.add(cylGeo(0.1, 0.1, 1.05, 10), yellow, [b.x0 - 1.8, G + 0.52, z + dz]);
    }
    p.add(boxGeo(0.08, 2.2, 1.0), paint(0x5d4030), [b.x0 - 0.04, G + 1.1, -8.5]);
  }

  // --- drives and the small car parks of the neighbours, their cars --------------------------------------------------
  for (const r of DRIVES) p.add(flat(r, 1.6, 1.6), concrete, [0, G + 0.018, 0]);
  const asphalt = nat({ color: 0xffffff, roughness: 0.95, map: canvasTexture(256, 256, (g, w, h) => { g.fillStyle = '#6b6a68'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.16); }, true) }, { puddles: 0.9, litter: 0.35 });
  for (const r of TOWN_LOTS) p.add(flat(r, 4, 4), asphalt, [0, WALK_Y + 0.004, 0]);
  const car = carMaker(nat);
  for (const [x, z, rot, k, kind] of TOWN_CARS) car(p, x, z, rot, k, WALK_Y, kind);

  // --- the poles, the wires between them, the cobra heads over the street ---------------------------------------------
  POLE_LINES.forEach((line, li) => line.forEach(([x, z], i) => {
    const q = line[Math.min(line.length - 1, i + 1)], pr = line[Math.max(0, i - 1)], ang = Math.atan2(q[0] - pr[0], q[1] - pr[1]);
    p.add(cylGeo(0.11, 0.15, POLE_H + 1.5, 9), wood, [x, G + POLE_H / 2 - 0.75, z]);
    p.add(boxGeo(2.5, 0.11, 0.11), wood, [x, G + POLE_H - 0.6, z], [0, ang, 0]);
    for (const s of [-1.0, 0, 1.0]) p.add(cylGeo(0.035, 0.05, 0.16, 8), white, [x + Math.cos(ang) * s, G + POLE_H - 0.48, z - Math.sin(ang) * s]);
    if (li === 0 && i % 3 === 2) p.add(cylGeo(0.27, 0.27, 0.95, 12), paint(0x8f9497, { metalness: 0.4 }), [x + 0.32, G + POLE_H - 2.6, z]);
    if (POLE_LIGHTS[li].includes(i)) {                                  // an arm out over the street, the lamp at its end
      const dirX = li === 0 ? 0 : 1, dirZ = li === 0 ? -1 : 0, y = G + POLE_H - 3.0;
      for (let k = 0; k < 5; k++) { const t0 = k / 5, t1 = (k + 1) / 5, arm = (t) => [x + dirX * t * 2.1, y + Math.sin(t * Math.PI / 2) * 0.5, z + dirZ * t * 2.1]; const A = arm(t0), Bp = arm(t1), d = new THREE.Vector3(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]), l = d.length(); p.addMatrix(cylGeo(0.04, 0.04, l, 6), paint(0x9aa0a4, { metalness: 0.5 }), new THREE.Matrix4().compose(new THREE.Vector3((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, (A[2] + Bp[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); }
      const hx = x + dirX * 2.35, hz = z + dirZ * 2.35;
      p.add(boxGeo(dirX ? 0.75 : 0.34, 0.14, dirX ? 0.34 : 0.75), paint(0x9aa0a4, { metalness: 0.5 }), [hx, y + 0.55, hz]);
      glow.add(boxGeo(dirX ? 0.55 : 0.24, 0.02, dirX ? 0.24 : 0.55), lampGlass, [hx, y + 0.47, hz]);
      pools.add(planeGeo(13, 13), pool, [hx, G + 0.05, hz], [-Math.PI / 2, 0, 0]);
    }
  }));
  {
    const up = new THREE.Vector3(0, 1, 0);
    for (const w of WIRES) {
      const n = 10, mat = w.r > 0.015 ? black : paint(0x2a2a2a, { roughness: 0.5 });
      for (let k = 0; k < n; k++) {
        const A = wireAt(w, k / n), Bq = wireAt(w, (k + 1) / n), d = new THREE.Vector3(Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]), l = d.length();
        p.addMatrix(new THREE.CylinderGeometry(w.r, w.r, l, 4, 1, true), mat, new THREE.Matrix4().compose(new THREE.Vector3((A[0] + Bq[0]) / 2, G + (A[1] + Bq[1]) / 2, (A[2] + Bq[2]) / 2), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1)));
      }
    }
  }

  // --- across the street: the flagpole, the memorial with its two-globe lamp and the blue sign, the black lamp with four
  // globes and the brick planter of yellow flowers before the low house ---------------------------------------------------
  function flagpole(x, z, h) {
    p.add(cylGeo(0.04, 0.07, h, 12), paint(0xc9ccd0, { metalness: 0.6, roughness: 0.35 }), [x, WALK_Y + h / 2, z]);
    p.add(new THREE.SphereGeometry(0.08, 12, 8), paint(0xc9a54e, { metalness: 0.8, roughness: 0.3 }), [x, WALK_Y + h + 0.05, z]);
    const flag = nat({ side: THREE.DoubleSide, roughness: 0.8, map: flagTexture() }), FW = 1.6, FH = 0.85, n = 4;
    for (let i = 0; i < n; i++) {
      const ax = x + 0.08 * Math.sin(i * 1.7), bx = x + 0.08 * Math.sin((i + 1) * 1.7), az = z - 0.07 - i * FW / n, bz = z - 0.07 - (i + 1) * FW / n, len = Math.hypot(bx - ax, bz - az);
      const strip = planeGeo(len, FH).clone(), uv = strip.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / n);
      p.add(strip, flag, [(ax + bx) / 2, WALK_Y + h - 0.12 - FH / 2, (az + bz) / 2], [0, Math.atan2(-(bz - az), bx - ax), 0]);
    }
  }
  const T = STREET_THINGS, brick = wallMat('brick-red', 'none'), amber = lampGlass;
  flagpole(T.flag.x, T.flag.z, T.flag.h);
  p.add(boxGeo(1.8, 0.7, 1.8), brick, [T.memorial.x, G + 0.35, T.memorial.z]); p.add(boxGeo(1.9, 0.08, 1.9), concrete, [T.memorial.x, G + 0.74, T.memorial.z]);
  const globes = (x, z, y, arms, r) => {
    p.add(cylGeo(0.05, 0.08, y - G, 10), black, [x, (y + G) / 2, z]); p.add(cylGeo(0.13, 0.17, 0.6, 10), black, [x, G + 0.3, z]);
    arms.forEach(([ax, az]) => {
      p.add(boxGeo(Math.abs(ax) + 0.06, 0.04, Math.abs(az) + 0.06), black, [x + ax / 2, y, z + az / 2]);
      p.add(cylGeo(0.05, 0.08, 0.1, 10), black, [x + ax, y + 0.06, z + az]);
      glow.add(new THREE.SphereGeometry(r, 16, 12), amber, [x + ax, y + 0.12 + r * 1.2, z + az], [0, 0, 0], [1, 1.35, 1]);
    });
    pools.add(planeGeo(7, 7), pool, [x, G + 0.05, z], [-Math.PI / 2, 0, 0]);
  };
  globes(T.memorial.x, T.memorial.z, G + 3.3, [[-0.42, 0], [0.42, 0]], 0.17);
  for (const dx of [-0.5, 0.5]) p.add(cylGeo(0.035, 0.035, 2.0, 8), black, [T.sign.x + dx, G + 1.0, T.sign.z]);
  p.add(boxGeo(1.3, 0.85, 0.06), paint(0x24508c, { roughness: 0.5 }), [T.sign.x, G + 1.55, T.sign.z]);
  globes(T.lamp4.x, T.lamp4.z, G + 3.6, [[-0.45, 0], [0.45, 0], [0, -0.45], [0, 0.45]], 0.16);
  p.add(boxGeo(2.0, 0.6, 1.0), brick, [T.planter.x, G + 0.3, T.planter.z]);
  {
    const yellowFlower = paint(0xf0c929, { roughness: 0.8 }), leaf = paint(0x3f5a26, { roughness: 0.9 }), fr = seeded(9);
    p.add(boxGeo(1.8, 0.16, 0.8), leaf, [T.planter.x, G + 0.66, T.planter.z]);
    for (let i = 0; i < 40; i++) p.add(new THREE.SphereGeometry(0.05, 6, 4), yellowFlower, [T.planter.x + (fr() - 0.5) * 1.7, G + 0.76 + fr() * 0.1, T.planter.z + (fr() - 0.5) * 0.7]);
  }

  const group = new THREE.Group(); group.name = 'town';
  const faces = F.build('town-buildings'), parts = p.build({ name: 'town-things' }), lights = glow.build({ name: 'town-lamps', castShadow: false }), pooled = pools.build({ name: 'town-pools', castShadow: false, receiveShadow: false });
  group.add(faces, parts, lights, pooled);
  group.traverse((o) => { if (o.isMesh) { o.userData.noAO = true; o.renderOrder = o.material === pool ? 2 : 12; } });
  return {
    group,
    /** glow: 0 by day … 1 at night: the windows light up. */
    apply(glowK) { for (const m of glowing) m.emissiveIntensity = 0.85 * glowK; },
  };
}
