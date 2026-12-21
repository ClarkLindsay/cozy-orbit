// The outside of the Marion Carnegie Library (carnegie.js), built from photographs for garden.js: dark brick, cream
// stone and bracketed cornices, tiled hip roofs, a chimney at each end, and the gabled entrance bay with its lettered
// half circle. Behind it the wing of 1997 with the shelves; its look is a guess in the manner of the old house.
import * as THREE from 'three';
import { boxGeo, boxGeoUV, cylGeo, planeGeo, Parts } from './geo.js';
import { brickTexture } from './textures.js';
import { natureMaterial } from './nature.js';
import { canvasTexture, speckle } from './carnegie.js';
import { PORTAL, FRONT_WINDOWS, END_WINDOWS, BAY, SIGN_POST } from './carnegie-layout.js';

const EAVE = 5.78, OVER = 0.7, SOFFIT = 5.5, RIDGE = 7.95;
const GABLE = { K: 0.54, apex: 7.72, half: 3.68 };      // over the entrance: slope, top, half width

/** A wall face as one sheet with holes, its uvs in metres: the courses run through over the whole wall.
 *  outline: [[u, y], …], holes: [{ c, w, h, y0 }]. */
function sheet(outline, holes = []) {
  const s = new THREE.Shape(outline.map(([u, y]) => new THREE.Vector2(u, y)));
  for (const o of holes) {
    const a = o.c - o.w / 2, b = o.c + o.w / 2, y0 = Math.max(0.001, o.y0), y1 = o.y0 + o.h, q = new THREE.Path();
    q.moveTo(a, y0); q.lineTo(a, y1); q.lineTo(b, y1); q.lineTo(b, y0); q.closePath(); s.holes.push(q);
  }
  return new THREE.ShapeGeometry(s);
}
const rect = (a, b, y1) => [[a, 0], [b, 0], [b, y1], [a, y1]];

/** One sloping face of a roof, corners counter-clockwise from outside, the first two along the eave. */
function slope(...corners) {
  const pts = corners.map((v) => new THREE.Vector3(...v)), A = pts[0];
  const along = pts[1].clone().sub(A).normalize();
  const n = new THREE.Vector3().crossVectors(pts[1].clone().sub(A), pts[2].clone().sub(A)).normalize();
  const up = new THREE.Vector3().crossVectors(n, along);
  const pos = [], uv = [];
  for (let k = 1; k < pts.length - 1; k++) {
    for (const i of [0, k, k + 1]) { const v = pts[i], q = v.clone().sub(A); pos.push(v.x, v.y, v.z); uv.push(q.dot(along) / 1.2, q.dot(up) / 1.4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
/** A hip roof over x ±hx, z cz ± hz, its ridge along x (half length rx) at height y1. `gable` { half, y, z }: left open
 *  in front where a gable's roof runs into it (its half width at the eave, the point where its ridge ends). */
function hipRoof(p, mat, cz, hx, hz, rx, y0, y1, gable = null) {
  if (gable) {
    const G = [0, gable.y, gable.z], T = [0, y1, cz];
    p.add(slope([-hx, y0, cz + hz], [-gable.half, y0, cz + hz], G, T, [-rx, y1, cz]), mat);
    p.add(slope([gable.half, y0, cz + hz], [hx, y0, cz + hz], [rx, y1, cz], T, G), mat);
  } else p.add(slope([-hx, y0, cz + hz], [hx, y0, cz + hz], [rx, y1, cz], [-rx, y1, cz]), mat);
  p.add(slope([hx, y0, cz - hz], [-hx, y0, cz - hz], [-rx, y1, cz], [rx, y1, cz]), mat);
  p.add(slope([hx, y0, cz + hz], [hx, y0, cz - hz], [rx, y1, cz]), mat);
  p.add(slope([-hx, y0, cz - hz], [-hx, y0, cz + hz], [-rx, y1, cz]), mat);
  p.add(cylGeo(0.09, 0.09, rx * 2, 10), mat, [0, y1, cz], [0, 0, Math.PI / 2]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const a = new THREE.Vector3(sx * hx, y0, cz + sz * hz), b = new THREE.Vector3(sx * rx, y1, cz), dir = b.clone().sub(a), len = dir.length();
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()), new THREE.Vector3(1, 1, 1));
    p.addMatrix(cylGeo(0.08, 0.08, len, 8), mat, m);
  }
}
/** The boxed eaves of a roof (hx, hz: its half sizes; wx, wz: those of the walls): soffit with fascia, a frieze on the
 *  wall and brackets under the soffit, none in front where the entrance bay stands (|x| < skip). */
function eaves(p, mat, cz, hx, hz, wx, wz, y0, y1, skip = 0) {
  const over = hx - wx;
  const row = (half) => { const n = Math.round((2 * half - 0.4) / 0.62); return Array.from({ length: n + 1 }, (_, i) => -half + 0.2 + i * (2 * half - 0.4) / n); };
  for (const s of [-1, 1]) {
    const gap = s > 0 ? skip : 0;                                       // the gable stands in the middle of the front
    for (const e of gap ? [-1, 1] : [0]) p.add(boxGeo(e ? hx - gap : hx * 2, y1 - y0, over + 0.06), mat, [e * (hx + gap) / 2, (y0 + y1) / 2, cz + s * (hz - over / 2 + 0.03)]);
    p.add(boxGeo(over + 0.06, y1 - y0, hz * 2 - 2 * over), mat, [s * (hx - over / 2 + 0.03), (y0 + y1) / 2, cz]);
    for (const e of gap ? [-1, 1] : [0]) p.add(boxGeo(e ? wx + 0.05 - gap : wx * 2 + 0.1, 0.24, 0.08), mat, [e * (wx + 0.05 + gap) / 2, y0 - 0.12, cz + s * (wz + 0.05)]);
    p.add(boxGeo(0.08, 0.24, wz * 2), mat, [s * (wx + 0.05), y0 - 0.12, cz]);
    for (const x of row(wx)) if (s < 0 || Math.abs(x) > skip) p.add(boxGeo(0.12, 0.13, over * 0.72), mat, [x, y0 - 0.065, cz + s * (wz + 0.08 + over * 0.36)]);
    for (const z of row(wz)) p.add(boxGeo(over * 0.72, 0.13, 0.12), mat, [s * (wx + 0.08 + over * 0.36), y0 - 0.065, cz + z]);
  }
}

/** Everything outside. lampGlass: the material of the deck's lanterns (garden.js lets it glow at night). */
export function exterior({ HALL, PASSAGE, ROOM, FACADE_Z, BACK_WIN, SIDE_WIN, TERRACE, lampGlass, metal, groundY }) {
  const nat = (o) => natureMaterial('plain', { fog: false, ...o });
  const bt = brickTexture({ tone: 'maroon', repeat: [1 / 1.3, 1 / 1.12] });
  // the front looks north and never sees the sun: brick and stone are lighter than their pictures, or they turn black
  const brick = nat({ color: new THREE.Color(3.5, 3.2, 3.1), map: bt.map, normalMap: bt.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.9 });
  const stone = nat({ color: new THREE.Color(0xd9cba8).multiplyScalar(1.7), roughness: 0.85 }), trim = nat({ color: new THREE.Color(0xe6d9b2).multiplyScalar(1.4), roughness: 0.75 });
  const pane = nat({ color: 0x232b2e, roughness: 0.18, metalness: 0.35 }), rust = nat({ color: 0x96493c, roughness: 0.6 });
  const white = nat({ color: 0xf0eee8, roughness: 0.6 });
  const block = nat({ color: new THREE.Color(1.45, 1.45, 1.45), roughness: 0.85, map: canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ddd0ae'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, 0.07);
    g.fillStyle = 'rgba(96,80,54,0.6)'; for (const y of [0, 128]) g.fillRect(0, y, w, 3);
  }, true) });
  const roof = nat({ roughness: 0.85, side: THREE.DoubleSide, map: canvasTexture(256, 256, (g, w, h) => {
    const reds = ['#8d4a3a', '#94513f', '#854434', '#9b5946'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const gr = g.createLinearGradient(x * 64, 0, x * 64 + 64, 0), c = reds[(x * 3 + y * 5) % 4];
      gr.addColorStop(0, '#4c231b'); gr.addColorStop(0.18, c); gr.addColorStop(0.45, '#b06d58'); gr.addColorStop(0.75, c); gr.addColorStop(1, '#4c231b');
      g.fillStyle = gr; g.fillRect(x * 64, y * 64, 64, 64); g.fillStyle = 'rgba(35,12,8,0.5)'; g.fillRect(x * 64, y * 64 + 58, 64, 6);
    }
    speckle(g, w, h, 1200, 0.08);
  }, true) });

  const p = new Parts(), glow = new Parts();
  const wx = HALL.x1 + HALL.wall, gap = 0.02;                       // the hall's outer faces: ±wx, ±FACADE_Z
  const F = FRONT_WINDOWS, E = END_WINDOWS, B = BAY.half, zb = FACADE_Z + BAY.out;
  // pieces on a wall: at(geometry, material, along, y, out) and box(along, high, out)
  const onX = (zz, dir) => [(geo, mat, u, y, out) => p.add(geo, mat, [u, y, zz + dir * out]), (a, b, c) => boxGeo(a, b, c)];
  const onZ = (xx, dir) => [(geo, mat, u, y, out) => p.add(geo, mat, [xx + dir * out, y, u]), (a, b, c) => boxGeo(c, b, a)];
  /** Sill and lintel of a window, and what lines its opening in the thickness of the wall. */
  const dress = ([at, box], W, c) => {
    at(box(W.w + 0.26, 0.14, 0.2), stone, c, W.y0 - 0.07, 0.08); at(box(W.w + 0.34, 0.15, 0.12), stone, c, W.y0 + W.h + 0.075, 0.05);
    for (const s of [-1, 1]) {
      at(box(0.12, 0.14, 0.14), stone, c + s * (W.w / 2 - 0.05), W.y0 - 0.2, 0.06);
      at(box(0.012, W.h, 0.15), rust, c + s * (W.w / 2 - 0.006), W.y0 + W.h / 2, -0.075);
    }
    at(box(W.w, 0.012, 0.15), rust, c, W.y0 + W.h - 0.006, -0.075);
  };
  const base = ([at, box], len, c) => at(box(len, 0.17, 0.12), stone, c, 0.085, 0.05);

  // --- the front ---------------------------------------------------------------------------------------------------
  const front = onX(FACADE_Z, 1), [at, box] = front;
  for (const s of [-1, 1]) {
    const cs = F.at.filter((x) => Math.sign(x) === s);
    p.add(sheet(rect(s < 0 ? -wx - gap : B, s < 0 ? -B : wx + gap, SOFFIT), cs.map((c) => ({ ...F, c }))), brick, [0, 0, FACADE_Z + gap]);
    for (const c of cs) {
      dress(front, F, c);
      // the windows of the lower floor: frames and dark panes on the wall
      at(box(1.26, 0.84, 0.05), trim, c, 0.6, 0.035); at(box(1.12, 0.7, 0.05), pane, c, 0.6, 0.045);
      for (const dx of [-0.28, 0, 0.28]) at(box(0.022, 0.7, 0.02), trim, c + dx, 0.6, 0.072);
      for (const dy of [-0.12, 0.12]) at(box(1.12, 0.022, 0.02), trim, c, 0.6 + dy, 0.072);
    }
    base(front, wx - B + 0.05, s * (wx + B) / 2);
    for (const x of [B + 0.14, wx - 0.02]) p.add(cylGeo(0.05, 0.05, SOFFIT - 0.1, 10), rust, [s * x, SOFFIT / 2, FACADE_Z + 0.1]);   // downpipes
  }
  // --- the ends and the back of the reading room ------------------------------------------------------------------------
  for (const s of [-1, 1]) {
    p.add(sheet(rect(-FACADE_Z - gap, FACADE_Z + gap, SOFFIT), E.at.map((c) => ({ ...E, c: -s * c }))), brick, [s * (wx + gap), 0, 0], [0, s * Math.PI / 2, 0]);
    const side = onZ(s * wx, s);
    for (const c of E.at) dress(side, E, c);
    base(side, FACADE_Z * 2, 0);
    // the chimney over the fireplace
    const cx = s * (wx - 0.75);
    p.add(boxGeoUV(0.95, 3.1, 1.25, 1), brick, [cx, 7.0, 0]); p.add(boxGeoUV(1.07, 0.16, 1.37, 1), brick, [cx, 8.35, 0]); p.add(boxGeo(1.15, 0.12, 1.45), stone, [cx, 8.6, 0]);
  }
  const link = { c: 0, w: PASSAGE.w + 2 * HALL.wall, h: PASSAGE.h + 0.3, y0: 0 };
  p.add(sheet(rect(-wx - gap, wx + gap, SOFFIT), [link]), brick, [0, 0, -FACADE_Z - gap], [0, Math.PI, 0]);
  const hx = wx + OVER, hz = FACADE_Z + OVER;
  eaves(p, trim, 0, hx, hz, wx, FACADE_Z, SOFFIT, EAVE, B + 0.1);
  hipRoof(p, roof, 0, hx + 0.05, hz + 0.05, 6.5, EAVE + 0.01, RIDGE, { half: GABLE.half, y: GABLE.apex, z: hz * (1 - (GABLE.apex - EAVE) / (RIDGE - EAVE)) });

  // --- the link and the wing with the shelves ------------------------------------------------------------------------------
  {
    const zs = ROOM.z1 + HALL.wall, zn = HALL.z0 - HALL.wall, px = PASSAGE.w / 2 + HALL.wall + gap;
    for (const s of [-1, 1]) p.add(sheet(rect(-(zn - zs) / 2, (zn - zs) / 2, PASSAGE.h + 0.32)), brick, [s * px, 0, (zn + zs) / 2], [0, s * Math.PI / 2, 0]);
    const rx = ROOM.x1 + HALL.wall, cz = (ROOM.z0 + ROOM.z1) / 2, rz = (ROOM.z1 - ROOM.z0) / 2 + HALL.wall, top = 5.1;
    p.add(sheet(rect(-rx - gap, rx + gap, top), [link]), brick, [0, 0, cz + rz + gap]);
    p.add(sheet(rect(-rx - gap, rx + gap, top), [{ ...BACK_WIN, c: 0 }]), brick, [0, 0, cz - rz - gap], [0, Math.PI, 0]);
    const rear = onX(cz - rz, -1);
    dress(rear, BACK_WIN, 0); base(rear, rx * 2, 0);
    for (const s of [-1, 1]) {
      p.add(sheet(rect(-rz - gap, rz + gap, top), [{ ...SIDE_WIN, c: -s * (SIDE_WIN.z - cz) }]), brick, [s * (rx + gap), 0, cz], [0, s * Math.PI / 2, 0]);
      const side = onZ(s * rx, s);
      dress(side, SIDE_WIN, SIDE_WIN.z); base(side, rz * 2, cz);
    }
    eaves(p, trim, cz, rx + 0.62, rz + 0.62, rx, rz, top, 5.4);
    hipRoof(p, roof, cz, rx + 0.67, rz + 0.67, 5.2, 5.41, 7.5);
  }

  // --- the entrance bay ---------------------------------------------------------------------------------------------------
  const { K, apex, half } = GABLE, lean = Math.atan(K);
  const under = (x) => apex - 0.2 - K * Math.abs(x), P = PORTAL;
  p.add(sheet([[-B, 0], [B, 0], [B, under(B)], [0, under(0)], [-B, under(B)]], [{ c: 0, w: P.x1 * 2, h: P.y1, y0: 0 }]), brick, [0, 0, zb]);
  const zr = zb + 0.64, back = hz * (1 - (apex - EAVE) / (RIDGE - EAVE));                   // the gable's roof: its front edge, where it meets the main one
  for (const s of [-1, 1]) {
    p.add(sheet(rect(-BAY.out / 2, BAY.out / 2, under(B))), brick, [s * B, 0, FACADE_Z + BAY.out / 2], [0, s * Math.PI / 2, 0]);
    p.add(boxGeo(0.04, P.y1, BAY.out + 0.16), stone, [s * (P.x1 + 0.01), P.y1 / 2, FACADE_Z + BAY.out / 2 - 0.08]);      // the reveal
    // pilasters of cut stone with foot and capital, and a flat band outside them
    p.add(boxGeoUV(0.4, 3.2, 0.2, 0.7), block, [s * 1.77, 1.6, zb + 0.1]); p.add(boxGeoUV(0.22, 3.5, 0.1, 0.7), block, [s * 2.08, 1.75, zb + 0.05]);
    p.add(boxGeo(0.5, 0.34, 0.27), stone, [s * 1.77, 0.17, zb + 0.12]);
    p.add(boxGeo(0.46, 0.07, 0.25), stone, [s * 1.77, 2.86, zb + 0.12]); p.add(boxGeo(0.48, 0.1, 0.27), stone, [s * 1.77, 3.22, zb + 0.12]);
    for (const dx of [-0.13, 0, 0.13]) p.add(boxGeo(0.09, 0.2, 0.07), stone, [s * 1.77 + dx, 3.03, zb + 0.22]);
    // the raking cornice with its brackets
    const len = half / Math.cos(lean), mx = s * half / 2, my = apex - K * half / 2 - 0.16;
    p.add(boxGeo(len + 0.06, 0.26, 0.62), trim, [mx, my, zb + 0.3], [0, 0, -s * lean]);
    p.add(boxGeo(len - 0.6, 0.34, 0.1), trim, [mx - s * 0.22, my - 0.2, zb + 0.05], [0, 0, -s * lean]);
    for (let i = 0; i < 6; i++) { const x = 0.35 + i * 0.56; p.add(boxGeo(0.13, 0.13, 0.42), trim, [s * x, apex - K * x - 0.36, zb + 0.31], [0, 0, -s * lean]); }
    // the lanterns
    p.add(boxGeo(0.05, 0.3, 0.05), metal, [s * 2.6, 2.85, zb + 0.03]); p.add(boxGeo(0.04, 0.03, 0.2), metal, [s * 2.6, 3.0, zb + 0.12]);
    p.add(new THREE.ConeGeometry(0.17, 0.16, 6), metal, [s * 2.6, 2.95, zb + 0.24]); p.add(cylGeo(0.09, 0.06, 0.05, 6), metal, [s * 2.6, 2.44, zb + 0.24]);
    glow.add(cylGeo(0.12, 0.08, 0.4, 6), lampGlass, [s * 2.6, 2.67, zb + 0.24]);
    const a = [s * half, apex - K * half, zr], b = [s * half, apex - K * half, hz - 0.1], t = [0, apex, zr], u = [0, apex, back];
    p.add(s > 0 ? slope(a, b, u, t) : slope(b, a, t, u), roof);
  }
  p.add(cylGeo(0.09, 0.09, zr - back, 10), roof, [0, apex + 0.02, (zr + back) / 2], [Math.PI / 2, 0, 0]);
  p.add(boxGeo(P.x1 * 2, 0.04, BAY.out + 0.16), stone, [0, P.y1 + 0.01, FACADE_Z + BAY.out / 2 - 0.08]);
  p.add(boxGeoUV(4.0, 0.42, 0.22, 0.7), block, [0, 3.5, zb + 0.1]);
  p.add(boxGeo(4.5, 0.1, 0.4), stone, [0, 3.76, zb + 0.18]); p.add(boxGeo(4.3, 0.07, 0.3), stone, [0, 3.68, zb + 0.14]);
  // the half circle: ring with rosettes, lettering, keystone
  const R = 1.68, y = 3.81;
  p.add(new THREE.RingGeometry(R - 0.3, R, 48, 1, 0, Math.PI), stone, [0, y, zb + 0.06]);
  p.add(new THREE.TorusGeometry(R - 0.03, 0.06, 6, 48, Math.PI), stone, [0, y, zb + 0.05]); p.add(new THREE.TorusGeometry(R - 0.3, 0.04, 6, 48, Math.PI), stone, [0, y, zb + 0.05]);
  p.add(boxGeo(0.3, 0.52, 0.24), stone, [0, y + R - 0.06, zb + 0.1]); p.add(boxGeo(0.4, 0.08, 0.3), stone, [0, y + R + 0.23, zb + 0.12]);
  for (let i = 1; i < 12; i++) if (i !== 6) { const a = (i / 12) * Math.PI; p.add(cylGeo(0.055, 0.07, 0.04, 8), stone, [Math.cos(a) * (R - 0.16), y + Math.sin(a) * (R - 0.16), zb + 0.08], [Math.PI / 2, 0, 0]); }
  const letters = nat({ color: new THREE.Color(1.45, 1.45, 1.45), roughness: 0.85, map: canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#ddd0ae'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, 0.06);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 112px "Cormorant Garamond", Georgia, serif';
    for (const [text, yy, room] of [['CARNEGIE', 238, 650], ['LIBRARY', 362, 760]]) { g.fillStyle = '#f7efd6'; g.fillText(text, w / 2 + 3, yy + 4, room); g.fillStyle = '#8b7650'; g.fillText(text, w / 2, yy, room); }
  }) });
  p.add(new THREE.CircleGeometry(R - 0.3, 48, 0, Math.PI), letters, [0, y, zb + 0.03]);

  // --- lamp posts at the corners of the forecourt, the sign on the lawn --------------------------------------------------------
  for (const x of TERRACE.posts) {
    p.add(cylGeo(0.05, 0.075, 2.5, 12), metal, [x, 1.25, TERRACE.postZ]); p.add(cylGeo(0.12, 0.16, 0.4, 12), metal, [x, 0.2, TERRACE.postZ]);
    p.add(cylGeo(0.12, 0.07, 0.09, 12), metal, [x, 2.52, TERRACE.postZ]);
    glow.add(new THREE.SphereGeometry(0.2, 20, 14), lampGlass, [x, 2.74, TERRACE.postZ]);
  }
  const S = SIGN_POST, gy = groundY(S.x, S.z);
  for (const s of [-1, 1]) { p.add(boxGeo(0.13, 2.0, 0.13), white, [S.x + s * 0.92, gy + 0.95, S.z]); p.add(new THREE.SphereGeometry(0.1, 14, 10), white, [S.x + s * 0.92, gy + 2.03, S.z]); }
  const board = nat({ roughness: 0.6, map: canvasTexture(768, 512, (g, w, h) => {
    g.fillStyle = '#f0eee8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b3440'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = '#20282f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 150px "Cormorant Garamond", Georgia, serif'; g.fillText('MCL', w / 2, 130);
    g.font = '700 78px "Cormorant Garamond", Georgia, serif'; g.fillText('Marion Carnegie Library', w / 2, 275, w - 80);
    g.font = '600 46px "Cormorant Garamond", Georgia, serif'; g.fillText('Marion, Illinois · 1916', w / 2, 385, w - 90);
  }) });
  p.add(boxGeo(1.72, 1.16, 0.06), white, [S.x, gy + 1.2, S.z]);
  p.add(planeGeo(1.66, 1.1), board, [S.x, gy + 1.2, S.z + 0.032]); p.add(planeGeo(1.66, 1.1), board, [S.x, gy + 1.2, S.z - 0.032], [0, Math.PI, 0]);

  const g = p.build({ name: 'carnegie' });
  g.add(glow.build({ name: 'carnegie-lamps', castShadow: false }));
  g.traverse((o) => { if (o.isMesh) { o.userData.noAO = true; o.receiveShadow = true; } });
  return g;
}

/** The slabs of the forecourt in place of the deck's boards. */
export function concreteTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.09);
    g.fillStyle = 'rgba(70,62,50,0.55)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
  }, true);
}
