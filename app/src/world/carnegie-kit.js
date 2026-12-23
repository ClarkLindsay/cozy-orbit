// What the floors above and below the reading room of the Marion Carnegie Library are built with (carnegie-lower.js,
// carnegie-upper.js, carnegie-storeys.js). A floor is a Kit: its walls and furniture merged into one mesh per material,
// all its pictures in one texture, its books in one instanced mesh. So a whole floor takes a few dozen draw calls.
// Heights are measured from the floor of the kit, positions are those of the world. Every picture is drawn here.
import * as THREE from 'three';
import { boxGeoUV, cylGeo, Parts, seeded, MIRROR_X } from './geo.js';
import { speckle } from './carnegie.js';
import { GAME_CASES, KIT_ROWS, LOW, PITCH, rowSlots } from './carnegie-stacks.js';
import { bitmapOnPhone } from './phone-bitmap.js';

const mats = new Map();
const memo = (key, make) => { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); };
export const paint = (color, roughness = 0.85, metalness = 0) => memo(`p:${color}:${roughness}:${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness }));
export const shine = (color, k = 1) => memo(`e:${color}:${k}`, () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: k, roughness: 1 }));
function tiled(key, size, metres, draw, o = {}) {
  return memo(key, () => {
    const c = document.createElement('canvas'); c.width = size[0]; c.height = size[1]; draw(c.getContext('2d'), ...size);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    t.repeat.set(1 / metres[0], 1 / metres[1]);
    return new THREE.MeshStandardMaterial({ map: bitmapOnPhone(t), roughness: 0.92, ...o });
  });
}
/** Surfaces with a pattern, their uvs in metres. */
export const S = {
  carpet: () => tiled('carpet', [512, 512], [1.6, 1.6], (g, w, h) => {
    g.fillStyle = '#8b867d'; g.fillRect(0, 0, w, h); speckle(g, w, h, 22000, 0.22);
    const r = seeded(5); for (let i = 0; i < 2600; i++) { g.fillStyle = ['rgba(120,60,60,.35)', 'rgba(60,95,110,.35)', 'rgba(90,110,70,.35)'][i % 3]; g.fillRect(r() * w, r() * h, 2, 2); }
  }, { roughness: 1 }),
  /** Big light tiles with a sheen (the meeting room). */
  gloss: () => tiled('gloss', [256, 256], [0.6, 0.6], (g, w, h) => { g.fillStyle = '#e6e3dc'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, 0.05); g.fillStyle = 'rgba(120,115,105,0.55)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }, { roughness: 0.18 }),
  vinyl: () => tiled('vinyl', [256, 256], [1.4, 1.4], (g, w, h) => { g.fillStyle = '#d9cfa6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, 0.07); }, { roughness: 0.55 }),
  checker: () => tiled('checker', [256, 256], [0.62, 0.62], (g, w, h) => {
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.fillStyle = (x + y) % 2 ? '#1c1c1e' : '#e9e7e0'; g.fillRect(x * w / 2, y * h / 2, w / 2, h / 2); }
    speckle(g, w, h, 1600, 0.12);
  }, { roughness: 0.4 }),
  tile: () => tiled('tile', [256, 256], [0.9, 0.9], (g, w, h) => {
    g.fillStyle = '#a89a85'; g.fillRect(0, 0, w, h);
    const c = ['#cbbd9f', '#c3b496', '#d1c4a8', '#c8b899', '#bfae8f'];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.fillStyle = c[(x * 2 + y * 3) % 5]; g.fillRect(x * w / 3 + 2, y * h / 3 + 2, w / 3 - 4, h / 3 - 4); }
    speckle(g, w, h, 2500, 0.08);
  }, { roughness: 0.45 }),
  /** Mineral fibre panels of two by four feet in a white grid. */
  panels: () => tiled('panels', [256, 512], [0.61, 1.22], (g, w, h) => {
    g.fillStyle = '#ebe7dc'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, 0.1);
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, 9); g.fillRect(0, 0, 9, h); g.fillStyle = 'rgba(80,74,60,.4)'; g.fillRect(0, 9, w, 3); g.fillRect(9, 0, 3, h);
  }),
  /** Brown granite with dark and light grains (the counter of the Carnegie Commons). */
  granite: () => tiled('granite', [256, 256], [0.7, 0.7], (g, w, h) => {
    g.fillStyle = '#6a5442'; g.fillRect(0, 0, w, h); const r = seeded(12);
    for (let i = 0; i < 2600; i++) { g.fillStyle = ['rgba(30,20,14,.7)', 'rgba(190,160,128,.55)', 'rgba(120,80,56,.6)', 'rgba(20,16,14,.5)'][i % 4]; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); }
  }, { roughness: 0.3, metalness: 0.05 }),
  terrazzo: () => tiled('terrazzo', [256, 256], [0.8, 0.8], (g, w, h) => { g.fillStyle = '#b9b1a2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.3); }, { roughness: 0.4 }),
  /** Pressed metal in the pattern of bricks. */
  metalBrick: () => tiled('metalbrick', [256, 256], [0.5, 0.3], (g, w, h) => {
    g.fillStyle = '#70736f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) {
      const X = x * w / 2 * 2 / 2 + (y % 2) * w / 4 + 2, gr = g.createLinearGradient(0, y * 64, 0, y * 64 + 64);
      gr.addColorStop(0, '#dfe1dc'); gr.addColorStop(0.35, '#a9aca7'); gr.addColorStop(1, '#7b7e7a'); g.fillStyle = gr; g.fillRect(X, y * 64 + 3, w / 2 - 5, 58);
    }
    speckle(g, w, h, 1500, 0.12);
  }, { roughness: 0.38, metalness: 0.45 }),
  chalk: () => tiled('chalk', [512, 512], [4, 4], (g, w, h) => {
    g.fillStyle = '#26282a'; g.fillRect(0, 0, w, h); const r = seeded(9);
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, k = 20 + r() * 70, a = g.createRadialGradient(x, y, 0, x, y, k); a.addColorStop(0, `rgba(200,205,205,${0.05 + r() * 0.05})`); a.addColorStop(1, 'rgba(200,205,205,0)'); g.fillStyle = a; g.fillRect(x - k, y - k, 2 * k, 2 * k); }
  }),
  walnut: () => tiled('walnut', [256, 256], [0.7, 0.7], (g, w, h) => {
    g.fillStyle = '#4a2c1c'; g.fillRect(0, 0, w, h); const r = seeded(3);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? `rgba(24,12,6,${0.1 + r() * 0.2})` : `rgba(130,84,54,${r() * 0.16})`; g.fillRect(0, r() * h, w, 1 + r() * 2); }
  }, { roughness: 0.5 }),
  /** The floor of the stair hall: big speckled beige tiles laid on the diagonal (18 inches, a period of 0.64 m). */
  stairTile: () => tiled('stairtile', [256, 256], [0.636, 0.636], (g, w, h) => {
    g.fillStyle = '#a99c87'; g.fillRect(0, 0, w, h); const a = w / Math.SQRT2;
    g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 4);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { g.fillStyle = (i + j + 8) % 2 ? '#d9cebb' : '#ded4c2'; g.fillRect(i * a - a / 2 + 1.5, j * a - a / 2 + 1.5, a - 3, a - 3); }
    g.restore(); speckle(g, w, h, 9000, 0.13);
  }, { roughness: 0.38 }),
  /** The slate-teal border tiles along the guards of the stair hall (a foot square). */
  greens: () => tiled('greens', [128, 128], [0.3, 0.3], (g, w, h) => { g.fillStyle = '#4a5c58'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a918c'; g.fillRect(2, 2, w - 4, h - 4); speckle(g, w, h, 1400, 0.16); }, { roughness: 0.35 }),
  /** The walnut of the stair hall: lighter than that of the reading room, its grain plain to see. */
  honey: () => tiled('honey', [256, 256], [0.7, 0.7], (g, w, h) => {
    g.fillStyle = '#7b4f31'; g.fillRect(0, 0, w, h); const r = seeded(11);
    for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.55 ? `rgba(40,20,10,${0.08 + r() * 0.2})` : `rgba(160,108,70,${r() * 0.2})`; g.fillRect(0, r() * h, w, 1 + r() * 2); }
  }, { roughness: 0.45 }),
  /** The light grooved strip at the nose of a tread: three grooves to an inch. */
  nosing: () => tiled('nosing', [64, 16], [0.025, 1], (g, w, h) => { g.fillStyle = '#cdbb98'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b4736'; g.fillRect(w * 0.62, 0, w * 0.38, h); }, { roughness: 0.6 }),
  oak: () => tiled('oak', [256, 256], [0.8, 0.8], (g, w, h) => {
    g.fillStyle = '#c49a63'; g.fillRect(0, 0, w, h); const r = seeded(4);
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(110,70,34,${r() * 0.16})`; g.fillRect(0, r() * h, w, 1 + r() * 2); }
  }, { roughness: 0.6 }),
};
export const CHROME = () => paint('#b9bcbd', 0.3, 0.75), BLACK = () => paint('#1d1d1f', 0.6), WHITE = () => paint('#efede6', 0.7), LAMP = () => shine('#fff6e4', 1.15);

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** The parts of one floor. `mirror`: laid out as on the other side of the house and mirrored across x = 0 (the stairs
 *  stand on the other side than the one they are drawn for: carnegie-lot.js SIDE); `mx` can also be set for a while.
 *  Every part, wall, seat and place goes over to the other side; pictures and lettering are not turned round. */
export class Kit {
  constructor(name, y, { mirror = false } = {}) {
    this.name = name; this.y = y; this.mx = mirror;
    this.parts = new Parts();
    this.colliders = []; this.seats = []; this.uses = []; this.places = []; this.spots = []; this.rows = []; this.panes = []; this.naps = []; this.chairs = []; this.cases = [];
    // the pictures: one sheet, filled row by row
    this.sheet = document.createElement('canvas'); this.sheet.width = this.sheet.height = 2048;
    this.g2 = this.sheet.getContext('2d'); this.g2.fillStyle = '#777'; this.g2.fillRect(0, 0, 2048, 2048);
    this.shelf = { x: 0, y: 0, h: 0 };
    const t = this.sheetTexture = new THREE.CanvasTexture(this.sheet); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.pictures = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    this.screens = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.5 });
  }

  // --- plain parts: y is the underside, ry the turn ---------------------------------------------------------------------
  /** x, a turn, a box [min, max] as they are on the side the kit stands (see `mirror`). */
  X(x) { return this.mx ? -x : x; }
  R(ry) { return this.mx ? -ry : ry; }
  B(b) { if (this.mx) { const a = -b.max[0]; b.max[0] = -b.min[0]; b.min[0] = a; } return b; }
  /** `readable`: a picture, mirrored in where it hangs but not in what it shows. */
  geo(geometry, mat, x, y, z, rot = [0, 0, 0], scale, readable = false) {
    if (!this.mx) { this.parts.add(geometry, mat, [x, this.y + y, z], rot, scale); return this; }
    const m = new THREE.Matrix4().compose(V(x, this.y + y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), scale ? V(...scale) : V(1, 1, 1)).premultiply(MIRROR_X);
    if (readable) m.multiply(MIRROR_X);
    this.parts.addMatrix(geometry, mat, m);
    return this;
  }
  solid(x, y, z, w, h, d, ry = 0) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), W = w * c + d * s, D = w * s + d * c;
    this.colliders.push(this.B({ min: [x - W / 2, this.y + y, z - D / 2], max: [x + W / 2, this.y + y + h, z + D / 2] }));
  }
  /** A collider box as it is laid out (world heights); returns it as it stands. */
  collide(c) { this.colliders.push(this.B(c)); return c; }
  box(w, h, d, mat, x, y, z, { ry = 0, solid = false } = {}) {
    this.geo(boxGeoUV(w, h, d, 1), mat, x, y + h / 2, z, [0, ry, 0]);
    if (solid) this.solid(x, y, z, w, h, d, ry);
    return this;
  }
  cyl(top, bottom, h, mat, x, y, z, { seg = 20, solid = false } = {}) {
    this.geo(cylGeo(top, bottom, h, seg), mat, x, y + h / 2, z);
    if (solid) { const r = Math.max(top, bottom) * 1.7; this.solid(x, y, z, r, h, r); }
    return this;
  }
  /** A rod from a to b (heights from the floor). */
  rod(a, b, r, mat) {
    const A = V(a[0], a[1] + this.y, a[2]), B = V(b[0], b[1] + this.y, b[2]), dir = B.clone().sub(A), len = dir.length();
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()), V(1, 1, 1));
    this.parts.addMatrix(cylGeo(r, r, +len.toFixed(4), 8), mat, this.mx ? m.premultiply(MIRROR_X) : m);
    return this;
  }
  /** Floor or ceiling over [x0, x1, z0, z1]. */
  floor(r, mat, y = 0, down = false) {
    const w = r[1] - r[0], d = r[3] - r[2], g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    return this.geo(g, mat, (r[0] + r[1]) / 2, y, (r[2] + r[3]) / 2, [down ? Math.PI / 2 : -Math.PI / 2, 0, 0]);
  }
  /** A wall along x (axis 'x', at z = at) or along z, from a to b, with openings [{ c, w, h, y }]; `faces` colours the
   *  side towards +, the one towards − as [mat, mat]. */
  wall(axis, at, a, b, h, t, faces, holes = [], y = 0) {
    const [plus, minus] = Array.isArray(faces) ? faces : [faces, faces], X = axis === 'x';
    const piece = (u0, u1, y0, y1) => {
      if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return;
      const u = (u0 + u1) / 2, len = u1 - u0;
      for (const [s, m] of plus === minus ? [[0, plus]] : [[1, plus], [-1, minus]]) {
        const th = s ? t / 2 : t, off = s * t / 4;
        this.box(X ? len : th, y1 - y0, X ? th : len, m, X ? u : at + off, y + y0, X ? at + off : u);
      }
      this.solid(X ? u : at, y + y0, X ? at : u, X ? len : t, y1 - y0, X ? t : len);
    };
    let cur = a;
    for (const o of [...holes].sort((p, q) => p.c - q.c)) {
      const u0 = o.c - o.w / 2, u1 = o.c + o.w / 2, o0 = o.y || 0;
      piece(cur, u0, 0, h); piece(u0, u1, 0, o0); piece(u0, u1, o0 + o.h, h); cur = u1;
    }
    piece(cur, b, 0, h);
    return this;
  }
  /** The frame round an opening of a wall. */
  casing(axis, at, c, w, h, t, mat, sill = 0) {
    const X = axis === 'x', put = (u, y, len, hh) => this.box(X ? len : t + 0.08, hh, X ? t + 0.08 : len, mat, X ? u : at, y, X ? at : u);
    for (const s of [-1, 1]) put(c + s * (w / 2 + 0.02), sill, 0.09, h);
    put(c, sill + h - 0.02, w + 0.13, 0.1); if (sill) put(c, sill - 0.06, w + 0.2, 0.06);
    return this;
  }
  skirting(axis, face, dir, a, b, mat, holes = []) {
    let cur = a;
    const put = (u0, u1) => { if (u1 - u0 > 0.03) axis === 'x' ? this.box(u1 - u0, 0.11, 0.02, mat, (u0 + u1) / 2, 0, face + dir * 0.01) : this.box(0.02, 0.11, u1 - u0, mat, face + dir * 0.01, 0, (u0 + u1) / 2); };
    for (const o of [...holes].sort((p, q) => p.c - q.c)) { put(cur, o.c - o.w / 2); cur = o.c + o.w / 2; }
    put(cur, b); return this;
  }

  // --- pictures ---------------------------------------------------------------------------------------------------------
  /** A picture on a wall, w × h metres, its middle at (x, y, z), facing ry; drawn at `px` pixels a metre. */
  picture(w, h, x, y, z, ry, draw, { px = 200, lit = false, frame = null, flat = false, round = false } = {}) {
    const W = Math.min(2048, Math.round(w * px)), H = Math.min(1024, Math.round(h * px)), s = this.shelf;
    if (s.x + W + 4 > 2048) { s.x = 0; s.y += s.h + 4; s.h = 0; }
    if (s.y + H > 2048) { console.warn('[storeys] no room for a picture on', this.name); return this; }
    const g = this.g2, x0 = s.x, y0 = s.y;
    g.save(); g.beginPath(); g.rect(x0, y0, W, H); g.clip(); g.translate(x0, y0); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, W, H); g.restore();
    s.x += W + 4; s.h = Math.max(s.h, H);
    const geo = round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, e = 0.5;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + e + uv.getX(i) * (W - 2 * e)) / 2048, 1 - (y0 + H - e - uv.getY(i) * (H - 2 * e)) / 2048);
    this.geo(geo, lit ? this.screens : this.pictures, x, y, z, flat ? [-Math.PI / 2, 0, ry] : [0, ry, 0], undefined, true);
    if (frame) {
      const f = 0.045, at = (dx, dy, bw, bh) => this.geo(boxGeoUV(bw, bh, 0.035, 1), frame, x + Math.cos(ry) * dx, y + dy, z - Math.sin(ry) * dx, [0, ry, 0]);
      for (const k of [-1, 1]) { at(0, k * (h / 2 + f / 2), w + 2 * f, f); at(k * (w / 2 + f / 2), 0, f, h); }
    }
    return this;
  }

  // --- lamps, windows ----------------------------------------------------------------------------------------------------
  /** A light panel in the ceiling (`deep`: a box under it). */
  panel(x, z, h, { w = 1.2, d = 0.6, deep = 0 } = {}) {
    if (deep) this.box(w + 0.08, deep, d + 0.08, WHITE(), x, h - deep, z);
    return this.box(w, 0.02, d, LAMP(), x, h - deep - 0.012, z);
  }
  /** Where one of the few real lights stands: height over the floor, strength, reach. */
  spot(x, z, { y = this.h - 0.95, k = 9, reach = 13, color = 0xfff0d8 } = {}) { this.spots.push({ pos: V(this.X(x), this.y + y, z), k, reach, color }); return this; }
  /** A window of the lower floor: bright glass behind a deep sill, on the wall at (x, z) facing ry; `y`, `h`: its sill
   *  over the floor and its height (as outside: carnegie-lot.js LOW_WINDOW). */
  window(x, z, ry, trim, { y = 2.3, h = 0.46 } = {}) {
    const w = 1.1, f = [Math.sin(ry), Math.cos(ry)], u = [Math.cos(ry), -Math.sin(ry)];
    const put = (bw, bh, bd, du, dy, out, m) => this.geo(boxGeoUV(bw, bh, bd, 1), m, x + u[0] * du + f[0] * out, y + dy, z + u[1] * du + f[1] * out, [0, ry, 0]);
    put(w, h, 0.01, 0, h / 2, 0.012, this.pane ||= new THREE.MeshStandardMaterial({ color: 0x20262a, emissive: 0xffffff, roughness: 0.3 }));
    for (const s of [-1, 1]) put(0.06, h, 0.1, s * (w / 2 + 0.03), h / 2, 0.05, trim);
    for (let i = 1; i < 4; i++) put(0.018, h, 0.02, (i / 4 - 0.5) * w, h / 2, 0.02, WHITE()); const rows = Math.max(2, Math.round(h / 0.26)); for (let i = 1; i < rows; i++) put(w, i * 2 === rows ? 0.04 : 0.012, 0.03, 0, i * h / rows, 0.03, WHITE());
    put(w + 0.24, 0.05, 0.2, 0, -0.025, 0.1, trim);
  }

  // --- things to use -----------------------------------------------------------------------------------------------------
  /** A seat: its middle, the way it faces (a turn), the height of the eye. */
  /** `stand`: where you stand up to, from the middle of the seat ([dx, dz]); else in front of it (not for a chair at a table). */
  seat(id, x, z, ry, label, { eye = 1.18, pitch = -0.15, size = 0.6, kind = 'chair', top = 0.95, group = null, stand = null } = {}) { this.seats.push({ id, x: this.X(x), z, ry: this.R(ry), label, eye, pitch, size, kind, top, group, stand: stand && this.mx ? [-stand[0], stand[1]] : stand }); return this; }
  /** A place the cat sleeps on: y is the top of the cushion or the rug. */
  nap(id, x, y, z, ry = 0) { this.naps.push({ id: this.name + ':' + id, x: this.X(x), y: this.y + y, z, ry: this.R(ry) }); return this; }
  /** A chair without a collider: you walk through it, the cat goes round it and sleeps on it. */
  chairFor(x, z, ry, top) { this.chairs.push(this.B({ min: [x - 0.22, this.y, z - 0.22], max: [x + 0.22, this.y + top + 0.4, z + 0.22] })); return this.nap('chair' + this.chairs.length, x, top, z, ry); }
  use(kind, x, y, z, w, h, d, label) { this.uses.push({ kind, x: this.X(x), y, z, w, h, d, label }); return this; }
  place(id, x, z, yaw, label) { this.places.push({ id, x: this.X(x), z, yaw: this.R(yaw), label, y: this.y, group: this.name }); return this; }

  // --- furniture -----------------------------------------------------------------------------------------------------------
  /** Local frame of a piece at (x, z) turned by ry: put(w, h, d, mat, along, y, out). +out is its front. */
  frame(x, z, ry) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (u, o) => [x + c * u + s * o, z - s * u + c * o];
    const put = (w, h, d, m, u, y, o, rot = [0, 0]) => { const [X, Z] = at(u, o); this.geo(boxGeoUV(w, h, d, 1), m, X, y + h / 2, Z, [rot[0], ry, rot[1], 'YXZ']); };
    const rod = (a, b, r, m) => { const A = at(a[0], a[2]), B = at(b[0], b[2]); this.rod([A[0], a[1], A[1]], [B[0], b[1], B[1]], r, m); };
    return { at, put, rod };
  }
  /** A stacking chair with a moulded shell on four steel legs. */
  shell(x, z, ry, color, { seatH = 0.45, leg = CHROME(), pad = null } = {}) {
    const f = this.frame(x, z, ry), m = paint(color, 0.55), k = seatH;
    f.put(0.44, 0.03, 0.42, pad || m, 0, k - 0.03, 0.01); f.put(0.42, 0.36, 0.025, m, 0, k + 0.09, -0.21, [-0.13, 0]); f.put(0.3, 0.14, 0.022, m, 0, k - 0.01, -0.2, [-0.05, 0]);
    for (const s of [-1, 1]) for (const o of [-1, 1]) f.rod([s * 0.18, k - 0.03, o * 0.15], [s * 0.23, 0, o * 0.22], 0.011, leg);
    return this.chairFor(x, z, ry, k + 0.01);
  }
  /** A wooden chair, `seatH` 0.74 for the tall tables. */
  wooden(x, z, ry, pad, { seatH = 0.45 } = {}) {
    const f = this.frame(x, z, ry), m = S.walnut(), k = seatH;
    f.put(0.42, 0.05, 0.42, paint(pad, 0.7), 0, k - 0.02, 0); f.put(0.42, 0.04, 0.42, m, 0, k - 0.06, 0);
    for (const s of [-1, 1]) { f.put(0.035, k + 0.44, 0.035, m, s * 0.19, 0, -0.2); f.put(0.035, k - 0.05, 0.035, m, s * 0.19, 0, 0.19); f.put(0.02, 0.03, 0.36, m, s * 0.19, k * 0.42, 0); }
    for (const y of [0.16, 0.26, 0.36]) f.put(0.36, 0.05, 0.02, m, 0, k + y, -0.2);
    f.put(0.36, 0.03, 0.02, m, 0, k * 0.36, 0.19);
    return this.chairFor(x, z, ry, k + 0.03);
  }
  table(x, z, w, d, mat, { ry = 0, h = 0.74, leg = BLACK(), solid = true } = {}) {
    const f = this.frame(x, z, ry);
    f.put(w, 0.035, d, mat, 0, h - 0.035, 0);
    for (const s of [-1, 1]) for (const o of [-1, 1]) f.put(0.04, h - 0.03, 0.04, leg, s * (w / 2 - 0.1), 0, o * (d / 2 - 0.08));
    if (solid) this.solid(x, 0, z, w, h, d, ry);
    return this;
  }
  computer(x, y, z, ry) {
    const f = this.frame(x, z, ry), k = BLACK();
    f.put(0.5, 0.31, 0.03, k, 0, y + 0.11, -0.12); f.put(0.05, 0.12, 0.04, k, 0, y, -0.14); f.put(0.22, 0.015, 0.16, k, 0, y, -0.13); f.put(0.42, 0.018, 0.14, k, 0, y, 0.12);
    const [X, Z] = f.at(0, -0.103);
    this.screenArt ||= (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2f6f8f'); gr.addColorStop(1, '#8fc3a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f7f4ea'; g.fillRect(w * 0.12, h * 0.2, w * 0.76, h * 0.5); g.fillStyle = '#23413f'; g.font = `600 ${h * 0.17}px Georgia, serif`; g.fillText('Library', w / 2, h * 0.38); g.fillStyle = '#c9803f'; g.fillRect(w * 0.3, h * 0.53, w * 0.4, h * 0.07);
    };
    return this.picture(0.46, 0.27, X, y + 0.265, Z, ry, this.screenArt, { px: 260, lit: true });
  }
  /** A book shelf: `rows` boards, books on one side (or both), side panels in `end`, its boards in `body`. */
  shelves(x, z, ry, len, h, rows, { both = false, end = S.walnut(), body = paint('#e6dfc9', 0.6), top = null, fill = 0.82, kids = false } = {}) {
    const f = this.frame(x, z, ry), d = both ? 0.56 : 0.3, t = 0.03, step = (h - 0.1) / rows;
    f.put(len, h, 0.02, body, 0, 0, both ? 0 : -d / 2 + 0.01);
    for (const s of [-1, 1]) f.put(0.05, h + 0.04, d + 0.03, end, s * (len / 2 + 0.02), 0, 0);
    const bays = Math.max(1, Math.round(len / 0.95));
    for (let i = 1; i < bays; i++) f.put(0.015, h, d - 0.02, body, (i / bays - 0.5) * len, 0, 0);
    for (let r = 0; r <= rows; r++) f.put(len, r === rows && top ? 0.045 : t, r === rows && top ? d + 0.05 : d, r === rows && top ? top : body, 0, r === rows ? h - 0.02 : 0.08 + r * step, 0);
    for (let r = 0; r < rows; r++) for (const s of both ? [1, -1] : [1]) for (let i = 0; i < bays; i++) {
      const [X, Z] = f.at(((i + 0.5) / bays - 0.5) * len, s * (both ? 0.15 : 0.02));
      this.rows.push({ x: this.X(X), y: this.y + 0.08 + t + r * step, z: Z, ry: this.R(ry + (s < 0 ? Math.PI : 0)), len: len / bays - 0.06, room: step - t - 0.03, fill, kids });
    }
    this.solid(x, 0, z, len + 0.1, h, d, ry);
    return this;
  }

  /** A low row of double shelves for books of the library (carnegie-stacks.js KIT_ROWS). A case without any of them holds
   *  books for show, like the shelves around it. */
  stack(floor, i, top, { kids = false } = {}) {
    const { x, z, n } = KIT_ROWS[floor][i], f = this.frame(x, z, 0), len = n * PITCH, body = paint('#e6dfc9', 0.6), d = 0.7;
    f.put(len, LOW.top - 0.02, 0.03, body, 0, 0, 0); f.put(len, 0.07, d - 0.06, body, 0, 0, 0);
    for (let k = 1; k < n; k++) f.put(0.03, LOW.top - 0.04, d, body, (k / n - 0.5) * len, 0, 0);
    for (const y of LOW.rows) f.put(len, 0.025, d, body, 0, y - 0.025, 0);
    f.put(len + 0.12, 0.035, d + 0.06, top, 0, LOW.top - 0.035, 0); for (const s of [-1, 1]) f.put(0.05, LOW.top - 0.03, d + 0.03, S.walnut(), s * (len / 2 + 0.025), 0, 0);
    this.solid(x, 0, z, len + 0.1, LOW.top, d);
    for (const s of rowSlots(floor + i, x, z, n, floor)) for (const sl of s.slots) this.cases.push({ key: sl.key, rows: LOW.rows.map((y) => ({ x: this.X(sl.x), y: this.y + y, z: sl.z + Math.cos(sl.rot) * 0.06, ry: this.R(sl.rot), len: 1.08, room: 0.26, fill: 0.8, kids })) });
    return this;
  }

  /** The tall cases of the activity room (GAME_CASES), of cream steel like the rows upstairs. */
  gameCases() {
    const body = paint('#e6dfc9', 0.6), ys = [0.10, 0.54, 0.98, 1.34, 1.70];
    GAME_CASES.forEach((c, i) => {
      const f = this.frame(c.x, c.z, c.rot), D = 0.34;
      f.put(PITCH, 2.28, 0.02, body, 0, 0, -D / 2 + 0.012); f.put(PITCH, 0.07, D - 0.04, body, 0, 0, -0.01); f.put(PITCH, 0.03, D, body, 0, 2.27, 0);
      for (const s of [-1, 1]) f.put(0.03, 2.3, D, body, s * (PITCH / 2 - 0.015), 0, 0);
      for (const y of ys) f.put(PITCH - 0.06, 0.025, D - 0.03, body, 0, y - 0.025, 0.01);
      this.solid(c.x, 0, c.z, PITCH, 2.3, D, c.rot); this.colliders[this.colliders.length - 1].open = true;     // (no wall: one aims at the books in it)
      this.cases.push({ key: c.key, rows: ys.map((y) => ({ x: this.X(c.x + Math.sin(c.rot) * 0.04), y: this.y + y, z: c.z + Math.cos(c.rot) * 0.04, ry: this.R(c.rot), len: 1.12, room: 0.3, fill: 0.75, kids: i > 3 })) });
    });
    return this;
  }

  // --- done --------------------------------------------------------------------------------------------------------------
  #books(rows = this.rows, salt = 0) {
    const r = seeded(this.name.length * 97 + 11 + salt), list = [];
    const grown = ['#6e2f2a', '#2f4a5e', '#49583a', '#7b6a45', '#2c2c30', '#8a5a34', '#5b4666', '#d8cfb8', '#a33c30', '#3f7073', '#c9a24d', '#e6e2d6'], bright = ['#d9402f', '#2f78bd', '#f0b429', '#47a05a', '#8c4fae', '#f3efe4', '#e8743b', '#2ba3a0', '#e36f9b', '#1f3f78'];
    for (const row of rows) {
      const cols = row.kids ? bright : grown; let u = -row.len / 2; const end = -row.len / 2 + row.len * Math.min(1, row.fill + (r() - 0.5) * 0.3);
      while (u < end) {
        const w = (row.kids ? 0.016 : 0.022) + r() * 0.032, h = Math.min(row.room, 0.17 + r() * 0.1), d = 0.13 + r() * 0.05, lean = u + w * 2 > end && r() < 0.5 ? 0.14 : 0;
        list.push([row, u + w / 2 + lean * h / 2, w, h, d, lean, cols[Math.floor(r() * cols.length)], 0.8 + r() * 0.35]);
        u += w + 0.002;
      }
    }
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paint('#ffffff', 0.75), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    list.forEach(([row, u, w, h, d, lean, col, k], i) => {
      const cs = Math.cos(row.ry), sn = Math.sin(row.ry), o = 0.1 - d / 2 - 0.02;
      q.setFromEuler(new THREE.Euler(0, row.ry, lean, 'YXZ'));
      m.compose(V(row.x + cs * u + sn * o, row.y + h / 2, row.z - sn * u + cs * o), q, V(w - 0.0015, h, d)); mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(col).multiplyScalar(k));
    });
    mesh.computeBoundingSphere(); mesh.name = 'storey-books';
    return mesh;
  }
  build(small = false) {
    const g = this.parts.build({ name: 'storey-' + this.name, castShadow: false });
    this.shows = new Map(this.cases.map((c, i) => [c.key, this.#books(c.rows, i + 1)])); for (const m of this.shows.values()) if (m) g.add(m);
    const b = this.#books(); if (b) g.add(b);
    if (!this.shelf.x && !this.shelf.y) {   // no picture on it (the hall inside the front door): let go of the sheet
      this.sheet.width = this.sheet.height = 1; small = false;
    } else if (small) {                     // a phone has little memory: the pictures at half the size
      const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(this.sheet, 0, 0, 1024, 1024);
      this.sheet.width = this.sheet.height = 0; this.sheet = this.sheetTexture.image = c;
    }
    this.sheetTexture.needsUpdate = true; this.parts = null; this.rows = null;
    if (small) bitmapOnPhone(this.sheetTexture);   // (no picture is drawn on it any more)
    g.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
    return g;
  }
}
