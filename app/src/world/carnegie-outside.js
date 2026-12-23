// The outside of the Marion Carnegie Library (carnegie.js), built from photographs and the map for garden.js: dark brick,
// cream stone and bracketed cornices, tiled hips round a flat roof, a cross gable with its chimney on each long side of the
// reading room and of the wing, the gabled entrance bay of 1916 with its lettered half circle, the arched main door of
// today in the link between the two, and the gabled bay in the middle of the back.
import * as THREE from 'three';
import { boxGeo, boxGeoUV, cylGeo, planeGeo, Parts } from './geo.js';
import { brickTexture } from './textures.js';
import { natureMaterial } from './nature.js';
import { canvasTexture, speckle } from './carnegie.js';
import { PORTAL, FRONT_WINDOWS, END_WINDOWS, WING_WINDOWS, LINK_WINDOWS, GABLES, BAY } from './carnegie-layout.js';
import { ARCH, LOT_GROUND, LOW_WINDOW, SIDE, HOUSE_X, BACK_Z, BAY_OUT, ROOF } from './carnegie-lot.js';

/** The glass of the stair hall seen from outside, where the hall behind it is not drawn: the arched window over the main
 *  door and the outer faces of the doors under it (carnegie-stairs.js). Pale with the sky by day; lit from inside at night (garden.js). */
export const HALL_GLASS = new THREE.MeshStandardMaterial({ color: 0x8da2b0, roughness: 0.15, metalness: 0.25, emissive: 0xffd9a6, emissiveIntensity: 0, fog: false });

const FOOT = LOT_GROUND - 0.1;                          // the walls go down into the lawn, some 2.4 m below the floors
const EAVE = ROOF.eave, OVER = ROOF.x - HOUSE_X, SOFFIT = 5.5;
const GABLE = { K: 0.54, apex: 8.1, half: 4.38 };       // over the entrance: slope, top, half width
/** The roofs, as in photographs from the air: tiled hips all round a flat roof in the middle, a cross gable on each long
 *  side of the reading room and of the wing, both against the link with the main door (their middles: GABLES), the gabled
 *  bay in the middle of the back. Slopes of the hips and the gables; the gables' half width at their walls. */
const KH = ROOF.k, KG = 0.52, KB = 0.6, GH = 6.0, GOV = 0.5;
const RIDGE = EAVE + (GH + GOV) * KG;                    // the gables' ridges, as high as the flat roof

/** A wall face as one sheet with holes, its uvs in metres: the courses run through over the whole wall.
 *  outline: [[u, y], …], holes: [{ c, w, h, y0 }]. */
function sheet(outline, holes = []) {
  const s = new THREE.Shape(outline.map(([u, y]) => new THREE.Vector2(u, y)));
  for (const o of holes) {
    const a = o.c - o.w / 2, b = o.c + o.w / 2, y0 = o.y0 < 0 ? o.y0 : Math.max(0.001, o.y0), y1 = o.y0 + o.h, q = new THREE.Path();   // (below 0: the main door, from its landing)
    q.moveTo(a, y0); q.lineTo(a, y1);
    if (o.arch) q.absarc(o.c, y1, o.w / 2, Math.PI, 0, true); else q.lineTo(b, y1);           // (arch: a round head over y1)
    q.lineTo(b, y0); q.closePath(); s.holes.push(q);
  }
  return new THREE.ShapeGeometry(s, 24);
}
const rect = (a, b, y1) => [[a, FOOT], [b, FOOT], [b, y1], [a, y1]];

/** One sloping face of a roof (or a triangle of one), its corners in order round it; the tiles run along its first edge,
 *  their rows up the slope. */
function slope(...corners) { return slopeFrom(corners[0], ...corners); }
/** As slope, with the tiles laid from the point O: the pieces of one face meet without a seam in the tiles. */
function slopeFrom(O, ...corners) {
  const pts = corners.map((v) => new THREE.Vector3(...v)), A = new THREE.Vector3(...O);
  const along = pts[1].clone().sub(pts[0]).normalize();
  const n = new THREE.Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize();
  const up = new THREE.Vector3().crossVectors(n, along);
  if (up.y < 0) up.negate();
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
/** A round bar from a to b. */
function bar(p, mat, a, b, r = 0.08, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
  p.addMatrix(cylGeo(r, r, len, seg), mat, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()), new THREE.Vector3(1, 1, 1)));
}

/** Everything outside. lampGlass: the material of the deck's lanterns; hallGlass, roomGlass: the arched window over the
 *  main door and the windows whose rooms are not drawn from outside (garden.js lets all three glow at night). */
export function exterior({ HALL, FACADE_Z, BACK_WIN, lampGlass, metal, hallGlass, roomGlass }) {
  const nat = (o, extra) => natureMaterial('plain', { fog: false, ...o }, extra);
  const bt = brickTexture({ tone: 'maroon', repeat: [1 / 1.3, 1 / 1.12] });
  // the front looks north and never sees the sun: brick and stone are lighter than their pictures, or they turn black
  const bricks = { color: new THREE.Color(3.5, 3.2, 3.1), map: bt.map, normalMap: bt.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.9 };
  // (wall: the sides and the back, without the light of the rooms' lamps, which would shine through the masonry)
  const brick = nat(bricks), wall = nat(bricks, { noLamps: true, key: ':unlit' });
  const inset = nat({ ...bricks, color: new THREE.Color(2.55, 2.25, 2.15) }, { noLamps: true, key: ':unlit' });     // (the brick in the round heads over the windows)
  const rubbed = nat({ color: new THREE.Color(0.5, 0.15, 0.1), roughness: 0.85 }, { noLamps: true, key: ':unlit' });   // (the bricks of their rings)
  const stone = nat({ color: new THREE.Color(0xd9cba8).multiplyScalar(1.7), roughness: 0.85 }), trim = nat({ color: new THREE.Color(0xe6d9b2).multiplyScalar(1.4), roughness: 0.75 });
  const cornice = nat({ color: new THREE.Color(0xe6d9b2).multiplyScalar(1.4), roughness: 0.75 }, { noLamps: true, key: ':unlit' });
  const pane = roomGlass || nat({ color: 0x232b2e, roughness: 0.18, metalness: 0.35 }), rust = nat({ color: 0x96493c, roughness: 0.6 });
  const white = nat({ color: new THREE.Color(0xf0eee8).multiplyScalar(1.4), roughness: 0.6 }),     // (the surround of the main door: it stands in shade, as the front)
  sky = hallGlass || nat({ color: 0x4f6474, roughness: 0.12, metalness: 0.45 });
  const membrane = nat({ color: new THREE.Color(0xe2e0da).multiplyScalar(1.15), roughness: 0.75 }, { noLamps: true, key: ':unlit' });     // the flat roof
  const unit = nat({ color: new THREE.Color(0xc4c6c4).multiplyScalar(1.1), roughness: 0.45, metalness: 0.3 }, { noLamps: true, key: ':unlit' });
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
  const wx = HOUSE_X, gap = 0.02, zF = FACADE_Z, zB = BACK_Z, BX = BAY_OUT.x, zW = BAY_OUT.z0;     // the outer faces of the walls
  const F = FRONT_WINDOWS, E = END_WINDOWS, Wg = WING_WINDOWS, B = BAY.half, zb = FACADE_Z + BAY.out;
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
  const base = ([at, box], len, c) => { at(box(len, 0.36, 0.12), stone, c, LOT_GROUND + 0.13, 0.05); };
  /** A window that only shows outside (behind shelves, or high in a gable): frame and dark panes on the wall. */
  const blind = ([at, box], c, y, w = 1.12, h = 0.7, cols = 4, rows = 3) => {
    at(box(w + 0.14, h + 0.14, 0.05), trim, c, y, 0.035); at(box(w, h, 0.05), pane, c, y, 0.045); at(box(w + 0.3, 0.1, 0.12), stone, c, y - h / 2 - 0.12, 0.06);
    for (let i = 1; i < cols; i++) at(box(0.022, h, 0.02), trim, c + (i / cols - 0.5) * w, y, 0.072);
    for (let i = 1; i < rows; i++) at(box(w, 0.022, 0.02), trim, c, y + (i / rows - 0.5) * h, 0.072);
  };
  /** A window of the lower floor, as in the photographs: low over the lawn, a stone sill on the stone course at the foot
   *  of the wall, two sashes of small panes. */
  const low = (side, c, w = 1.16) => blind(side, c, LOW_WINDOW.y0 + LOW_WINDOW.h / 2, w, LOW_WINDOW.h, 4, 4);
  /** The round brick head over a window of the gabled walls (as in the photographs), with its keystone; on the wall
   *  x = s·wx at z = c. Its ring: bricks set on edge, standing out a little and a shade lighter than the wall, so that it
   *  reads at night too (the keystone alone looked as if it hung on the wall). */
  const head = (s, W, c) => {
    const y = W.y0 + W.h + 0.15, r = W.w / 2 + 0.17, rot = [0, s * Math.PI / 2, 0], N = 13, rm = r - 0.07;
    p.add(new THREE.CircleGeometry(r - 0.14, 20, 0, Math.PI), inset, [s * (wx + 0.01), y, c], rot);
    const brick = boxGeo(0.05, 0.14, Math.PI * rm / N - 0.014);
    for (let i = 0; i < N; i++) {
      if (i === (N - 1) / 2) continue;                                       // (the keystone's place)
      const t = (i + 0.5) / N * Math.PI;
      p.add(brick, rubbed, [s * (wx + 0.035), y + rm * Math.sin(t), c + rm * Math.cos(t)], [Math.PI / 2 - t, 0, 0]);
    }
    p.add(boxGeo(0.1, 0.34, 0.2), stone, [s * (wx + 0.05), y + r - 0.1, c]);
  };
  /** The boxed eaves along a wall: soffit with fascia, a frieze on the wall, brackets under the soffit. axis 'x': the wall
   *  runs along x at z = at, its outside towards dir (±1); 'z' along z at x = at. From a to b along it. */
  const eaves = (axis, at, dir, a, b) => {
    const len = b - a, m = (a + b) / 2, n = Math.max(1, Math.round((len - 0.4) / 0.62));
    const put = (geo, along, y, out) => p.add(geo, cornice, axis === 'x' ? [along, y, at + dir * out] : [at + dir * out, y, along]);
    const bx = (l, h, d) => (axis === 'x' ? boxGeo(l, h, d) : boxGeo(d, h, l));
    put(bx(len, EAVE - SOFFIT, OVER + 0.06), m, (SOFFIT + EAVE) / 2, OVER / 2 + 0.03);
    put(bx(len, 0.24, 0.08), m, SOFFIT - 0.12, 0.05);
    for (let i = 0; i <= n; i++) put(bx(0.12, 0.13, OVER * 0.72), a + 0.2 + i * (len - 0.4) / n, SOFFIT - 0.065, 0.08 + OVER * 0.36);
  };

  // --- the front ---------------------------------------------------------------------------------------------------
  const front = onX(zF, 1), [at, box] = front;
  for (const s of [-1, 1]) {
    const cs = F.at.filter((x) => Math.sign(x) === s);
    p.add(sheet(rect(s < 0 ? -wx - gap : B, s < 0 ? -B : wx + gap, SOFFIT), cs.map((c) => ({ ...F, c }))), brick, [0, 0, zF + gap]);
    for (const c of cs) { dress(front, F, c); low(front, c); }
    base(front, wx - B + 0.05, s * (wx + B) / 2);
    for (const x of [B + 0.14, wx - 0.02]) p.add(cylGeo(0.05, 0.05, SOFFIT - 0.1 - LOT_GROUND, 10), rust, [s * x, (SOFFIT + LOT_GROUND) / 2, zF + 0.1]);   // downpipes
    eaves('x', zF, 1, s < 0 ? -wx - OVER : B + 0.1, s < 0 ? -B - 0.1 : wx + OVER);
  }

  // --- the long sides: the gabled walls of the reading room and of the wing, the link between them with the main door on
  // the side of the stairs (carnegie-lot.js SIDE) and windows on the other ----------------------------------------------------
  const top = (z) => { for (const c of GABLES) if (Math.abs(z - c) <= GH + 1e-6) return EAVE - 0.25 + (GH + GOV - Math.abs(z - c)) * KG; return SOFFIT; };
  for (const s of [-1, 1]) {
    const u = (z) => -s * z, side = onZ(s * wx, s);
    // (along the foot from the front to the back, then along the top back to the front: each gable from the eave up its rake)
    const outline = [[u(zF), FOOT], [u(zB), FOOT], [u(zB), SOFFIT]];
    for (const c of [...GABLES].reverse()) outline.push([u(c - GH), SOFFIT], [u(c - GH), top(c - GH)], [u(c), top(c)], [u(c + GH), top(c + GH)], [u(c + GH), SOFFIT]);
    outline.push([u(zF), SOFFIT]);
    const holes = [...E.at, ...Wg.at].map((z) => ({ ...E, c: u(z) }));
    if (s === SIDE) holes.push({ c: u(ARCH.c), w: 2 * ARCH.r, y0: ARCH.y0, h: ARCH.y1 - ARCH.y0, arch: true });
    else holes.push(...LINK_WINDOWS.map((W) => ({ ...W, c: u(W.c) })));
    p.add(sheet(outline, holes), wall, [s * (wx + gap), 0, 0], [0, s * Math.PI / 2, 0]);
    for (const z of [...E.at, ...Wg.at]) { dress(side, E, z); head(s, E, z); low(side, z); }
    if (s !== SIDE) for (const W of LINK_WINDOWS) { dress(side, W, W.c); low(side, W.c, 1.0); }
    for (const c of GABLES) for (const dz of [-0.85, 0.85]) { blind(side, c + dz, 6.55, 0.62, 0.86, 2, 3); }    // the two small windows high in each gable
    base(side, zF - zB, (zF + zB) / 2);
    for (const c of GABLES) for (const e of [-1, 1]) p.add(cylGeo(0.05, 0.05, SOFFIT - 0.1 - LOT_GROUND, 10), rust, [s * (wx + 0.1), (SOFFIT + LOT_GROUND) / 2, c + e * (GH - 0.2)]);   // downpipes
    // the eaves between the gables and beyond them; the raking cornices of the gables
    const runs = [[zF + OVER, GABLES[0] + GH + GOV], [GABLES[0] - GH - GOV, GABLES[1] + GH + GOV], [GABLES[1] - GH - GOV, zB - OVER]];
    for (const [a, b] of runs) if (a - b > 0.05) eaves('z', s * wx, s, b, a);
    const lean = Math.atan(KG), len = Math.hypot(GH + GOV, RIDGE - EAVE);
    for (const c of GABLES) for (const e of [-1, 1]) {
      p.add(boxGeo(0.62, 0.26, len + 0.1), cornice, [s * (wx + 0.3), (EAVE + RIDGE) / 2 - 0.16, c + e * (GH + GOV) / 2], [e * lean, 0, 0]);
      p.add(boxGeo(0.1, 0.34, len - 0.6), cornice, [s * (wx + 0.05), (EAVE + RIDGE) / 2 - 0.36, c + e * (GH + GOV) / 2 - e * 0.22], [e * lean, 0, 0]);
    }
  }
  // the arched main door: its glass round the doors (carnegie-stairs.js hangs them), the bars, a broad white surround with
  // pilasters and a keystone, a lantern on each side (laid out on the +x wall, put on the side the stairs stand)
  {
    const put = (g, m, pos, rot) => (SIDE < 0 ? p.addMirrored(g, m, pos, rot) : p.add(g, m, pos, rot));
    const px = wx + gap, A = ARCH, c = A.c, out = new THREE.Shape(), turn = [0, Math.PI / 2, 0], bx = px - 0.035, dw = A.door / 2, yd = A.y0 + A.doorH, yt = yd + 0.55, inner = A.r * 0.55;
    out.moveTo(-A.r, A.y0); out.lineTo(A.r, A.y0); out.lineTo(A.r, A.y1); out.absarc(0, A.y1, A.r, 0, Math.PI, false); out.lineTo(-A.r, A.y0);
    const doorway = new THREE.Path(); doorway.moveTo(-dw, A.y0 + 0.001); doorway.lineTo(-dw, yd); doorway.lineTo(dw, yd); doorway.lineTo(dw, A.y0 + 0.001); doorway.lineTo(-dw, A.y0 + 0.001); out.holes.push(doorway);
    put(new THREE.ShapeGeometry(out, 24), sky, [px - 0.06, 0, c], turn);
    put(new THREE.TorusGeometry(A.r - 0.03, 0.022, 4, 28, Math.PI), trim, [bx, A.y1, c], turn); put(new THREE.TorusGeometry(inner, 0.02, 4, 40), trim, [bx, A.y1, c], turn);
    const rod = (y0, z0, y1, z1, r = 0.014) => { const len = Math.hypot(y1 - y0, z1 - z0); put(cylGeo(r, r, len, 6), trim, [bx, (y0 + y1) / 2, (z0 + z1) / 2], [Math.atan2(z1 - z0, y1 - y0), 0, 0]); };
    for (const y of [yd + 0.03, yt, A.y1]) rod(y, c - A.r, y, c + A.r, 0.026);
    for (const s of [-1, 1]) { rod(A.y0, c + s * (A.r - 0.03), A.y1, c + s * (A.r - 0.03), 0.03); rod(A.y0, c + s * dw, yt, c + s * dw, 0.03); for (const y of [A.y0 + 1.0, A.y0 + 1.8]) rod(y, c + s * dw, y, c + s * A.r); rod(A.y0, c + s * (dw + A.r) / 2, yd, c + s * (dw + A.r) / 2, 0.016); }
    for (let u = -A.r + 0.3; u < A.r - 0.1; u += 0.3) rod(yd, c + u, yt, c + u, 0.012);
    for (const u of [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2]) rod(yt, c + u, A.y1, c + u);
    for (let i = 1; i < 10; i++) { const a = i * Math.PI / 10; rod(A.y1 + inner * Math.sin(a), c + inner * Math.cos(a), A.y1 + (A.r - 0.03) * Math.sin(a), c + (A.r - 0.03) * Math.cos(a), 0.013); }
    for (const a of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) rod(A.y1, c, A.y1 + inner * Math.sin(a), c + inner * Math.cos(a), 0.012);
    const band = 0.75, pil = 0.75;                                       // (the surround: some 5.3 m across, up to the eaves)
    put(new THREE.RingGeometry(A.r, A.r + band, 32, 1, 0, Math.PI), white, [px + 0.012, A.y1, c], turn);
    for (const s of [-1, 1]) {
      put(boxGeo(0.08, A.y1 - A.y0 + 0.1, pil), white, [px + 0.02, (A.y0 + A.y1) / 2 - 0.05, c + s * (A.r + pil / 2)]);
      put(boxGeo(0.14, 0.18, pil + 0.12), white, [px + 0.05, A.y1 - 0.09, c + s * (A.r + pil / 2)]); put(boxGeo(0.12, 0.25, pil + 0.08), white, [px + 0.04, A.y0 + 0.125, c + s * (A.r + pil / 2)]);
      // the lanterns on the wall beside it
      const lz = c + s * (A.r + pil + 0.55), ly = A.y0 + 2.55;
      put(boxGeo(0.05, 0.3, 0.05), metal, [px + 0.03, ly + 0.2, lz]); put(boxGeo(0.2, 0.03, 0.04), metal, [px + 0.12, ly + 0.35, lz]);
      put(new THREE.ConeGeometry(0.17, 0.16, 6), metal, [px + 0.24, ly + 0.3, lz]); put(cylGeo(0.09, 0.06, 0.05, 6), metal, [px + 0.24, ly - 0.21, lz]);
      if (SIDE < 0) glow.addMirrored(cylGeo(0.12, 0.08, 0.4, 6), lampGlass, [px + 0.24, ly + 0.02, lz]); else glow.add(cylGeo(0.12, 0.08, 0.4, 6), lampGlass, [px + 0.24, ly + 0.02, lz]);
    }
    put(boxGeo(0.14, 0.62, 0.42), white, [px + 0.05, A.y1 + A.r + band * 0.4, c]);
  }

  // --- the back: brick on both sides of the gabled bay, which has the wide window of the wing and a round medallion high
  // in its gable ----------------------------------------------------------------------------------------------------------
  {
    const rear = onX(zB, -1);
    for (const s of [-1, 1]) {
      const a = s * BX, b = s * (wx + gap), c = s * (BX + wx) / 2;
      p.add(sheet(rect(Math.min(-a, -b), Math.max(-a, -b), SOFFIT)), wall, [0, 0, zB - gap], [0, Math.PI, 0]);
      blind(rear, c, 2.75, 1.1, 1.5, 3, 4); low(rear, c); base(rear, wx - BX + 0.05, c);
      eaves('x', zB, -1, s < 0 ? -wx - OVER : BX + 0.5, s < 0 ? -BX - 0.5 : wx + OVER);
      p.add(cylGeo(0.05, 0.05, SOFFIT - 0.1 - LOT_GROUND, 10), rust, [s * (wx - 0.02), (SOFFIT + LOT_GROUND) / 2, zB - 0.1]);
    }
    const bay = onX(zW, -1), half = BX + GOV, apex = EAVE + half * KB, under = (x) => EAVE - 0.25 + (half - Math.abs(x)) * KB;
    p.add(sheet([[-BX - gap, FOOT], [BX + gap, FOOT], [BX + gap, SOFFIT], [BX + gap, under(BX)], [0, under(0)], [-BX - gap, under(BX)], [-BX - gap, SOFFIT]], [{ ...BACK_WIN, c: 0 }]), wall, [0, 0, zW - gap], [0, Math.PI, 0]);
    dress(bay, BACK_WIN, 0); base(bay, 2 * BX + 0.1, 0);
    for (const x of [-1.5, 0, 1.5]) low(bay, x, 1.0);
    for (const s of [-1, 1]) p.add(sheet(rect(-(zB - zW) / 2 - gap, (zB - zW) / 2 + gap, SOFFIT)), wall, [s * (BX + gap), 0, (zB + zW) / 2], [0, s * Math.PI / 2, 0]);
    for (const s of [-1, 1]) eaves('z', s * BX, s, zW - OVER + 0.2, zB);
    const my = (under(0) + SOFFIT) / 2 + 0.35;                          // the medallion
    p.add(new THREE.CircleGeometry(0.72, 36), stone, [0, my, zW - 0.04], [0, Math.PI, 0]); p.add(new THREE.TorusGeometry(0.72, 0.07, 6, 36), stone, [0, my, zW - 0.05]);
    p.add(new THREE.TorusGeometry(0.46, 0.04, 6, 36), trim, [0, my, zW - 0.07]);
    for (const k of [0, 1, 2, 3]) p.add(boxGeo(0.16, 0.3, 0.12), stone, [Math.cos(k * Math.PI / 2) * 0.8, my + Math.sin(k * Math.PI / 2) * 0.8, zW - 0.05], [0, 0, k * Math.PI / 2]);
    const lean = Math.atan(KB), len = Math.hypot(half, apex - EAVE);
    for (const e of [-1, 1]) {
      p.add(boxGeo(len + 0.1, 0.26, 0.62), cornice, [e * half / 2, (EAVE + apex) / 2 - 0.16, zW - 0.3], [0, 0, -e * lean]);
      // its roof: from the gable back to where it meets the hip of the main roof
      const meet = zB - OVER + (apex - EAVE) / KH;
      p.add(slope([e * half, EAVE, zW - OVER + 0.2], [0, apex, zW - OVER + 0.2], [0, apex, meet], [e * half, EAVE, zB - OVER]), roof);
    }
    bar(p, roof, [0, apex + 0.02, zW - OVER + 0.2], [0, apex + 0.02, zB - OVER + (apex - EAVE) / KH], 0.09, 10);
  }

  // --- the roof: hips all round, the flat roof in the middle with the plant on it, the cross gables with their chimneys -----
  {
    const X = wx + OVER, zf = zF + OVER, zk = zB - OVER, run = (RIDGE - EAVE) / KH, d = X - run, y = RIDGE;
    // the long sides in three pieces: where a cross gable stands, its two faces cover the hip from the eave up to the
    // valleys, and the hip would else come out through the gable's wall under its small windows
    const stops = [[zf, zf - run]];
    for (const c of [...GABLES].sort((a, b) => b - a)) stops.push([c + GH + GOV, c], [c - GH - GOV, c]);
    stops.push([zk, zk + run]);
    for (let i = 0; i < stops.length; i += 2) {
      const [[ea, ra], [eb, rb]] = [stops[i], stops[i + 1]];
      p.add(slopeFrom([X, EAVE, zf], [X, EAVE, ea], [X, EAVE, eb], [d, y, rb], [d, y, ra]), roof);
      p.add(slopeFrom([-X, EAVE, zk], [-X, EAVE, eb], [-X, EAVE, ea], [-d, y, ra], [-d, y, rb]), roof);
    }
    p.add(slope([-X, EAVE, zf], [X, EAVE, zf], [d, y, zf - run], [-d, y, zf - run]), roof);
    p.add(slope([X, EAVE, zk], [-X, EAVE, zk], [-d, y, zk + run], [d, y, zk + run]), roof);
    for (const sx of [-1, 1]) for (const [z, dz] of [[zf, -run], [zk, run]]) bar(p, roof, [sx * X, EAVE, z], [sx * d, y, z + dz]);   // the hips
    for (const sx of [-1, 1]) bar(p, roof, [sx * d, y, zf - run], [sx * d, y, zk + run], 0.07);
    for (const z of [zf - run, zk + run]) bar(p, roof, [-d, y, z], [d, y, z], 0.07);
    const z0 = zk + run, z1 = zf - run;
    p.add(boxGeo(2 * d, 0.1, z1 - z0), membrane, [0, y - 0.04, (z0 + z1) / 2]);
    // the plant on the flat roof: boxes of air handlers, a few smaller units and vents (aerial photographs)
    for (const [x, z, w, h, dd] of [[-2.6, -6.5, 2.2, 1.0, 1.4], [2.2, -11.0, 1.6, 0.9, 1.6], [-1.0, -15.5, 2.6, 1.1, 1.6], [3.4, -19.5, 1.4, 0.8, 1.4], [-3.0, -22.5, 1.8, 0.9, 1.2], [1.0, -26.0, 2.0, 1.0, 1.5]]) {
      p.add(boxGeo(w, h, dd), unit, [x, y + h / 2, z]); p.add(boxGeo(w * 0.4, 0.05, dd * 0.4), metal, [x, y + h + 0.025, z]);
    }
    for (const [x, z] of [[4.2, -4.0], [-4.6, -12.0], [4.6, -15.0], [-4.4, -27.0]]) { p.add(cylGeo(0.14, 0.14, 0.5, 10), unit, [x, y + 0.25, z]); p.add(cylGeo(0.24, 0.2, 0.08, 10), unit, [x, y + 0.52, z]); }
    // the cross gables: two faces each from their eaves up to the ridge, which runs in to the flat roof; a chimney where it ends
    for (const s of [-1, 1]) for (const c of GABLES) {
      const W = GH + GOV;
      for (const e of [-1, 1]) p.add(slope([s * X, y, c], [s * d, y, c], [s * X, EAVE, c + e * W]), roof);
      bar(p, roof, [s * X, y + 0.02, c], [s * d, y + 0.02, c], 0.09, 10);
      for (const e of [-1, 1]) bar(p, roof, [s * X, EAVE, c + e * W], [s * d, y, c], 0.06);                 // (the valleys)
      const cx = s * (d + 0.55);
      p.add(boxGeoUV(0.95, 2.4, 1.25, 1), wall, [cx, y + 0.9, c]); p.add(boxGeoUV(1.07, 0.16, 1.37, 1), wall, [cx, y + 2.18, c]); p.add(boxGeo(1.15, 0.12, 1.45), stone, [cx, y + 2.32, c]);
    }
  }

  // --- the entrance bay ---------------------------------------------------------------------------------------------------
  const { K, apex, half } = GABLE, lean = Math.atan(K);
  const under = (x) => apex - 0.2 - K * Math.abs(x), P = PORTAL;
  p.add(sheet([[-B, FOOT], [B, FOOT], [B, under(B)], [0, under(0)], [-B, under(B)]], [{ c: 0, w: P.x1 * 2, h: P.y1 - P.floor, y0: P.floor }]), brick, [0, 0, zb]);
  const zr = zb + 0.64, zf = zF + OVER, back = zf - (apex - EAVE) / KH;                    // the gable's roof: its front edge, where it meets the main one
  for (const s of [-1, 1]) {
    p.add(sheet(rect(-BAY.out / 2, BAY.out / 2, under(B))), brick, [s * B, 0, FACADE_Z + BAY.out / 2], [0, s * Math.PI / 2, 0]);
    p.add(boxGeo(0.04, P.y1 - P.floor, BAY.out + 0.16), stone, [s * (P.x1 + 0.01), (P.y1 + P.floor) / 2, FACADE_Z + BAY.out / 2 - 0.08]);      // the reveal
    // pilasters of cut stone with foot and capital (from the landing before the doors), and a flat band outside them
    const F0 = P.floor;
    p.add(boxGeoUV(0.4, 3.2 - F0, 0.2, 0.7), block, [s * 1.77, (3.2 + F0) / 2, zb + 0.1]); p.add(boxGeoUV(0.22, 3.5 - F0, 0.1, 0.7), block, [s * 2.08, (3.5 + F0) / 2, zb + 0.05]);
    p.add(boxGeo(0.5, 0.34, 0.27), stone, [s * 1.77, F0 + 0.17, zb + 0.12]);
    p.add(boxGeo(0.46, 0.07, 0.25), stone, [s * 1.77, 2.86, zb + 0.12]); p.add(boxGeo(0.48, 0.1, 0.27), stone, [s * 1.77, 3.22, zb + 0.12]);
    for (const dx of [-0.13, 0, 0.13]) p.add(boxGeo(0.09, 0.2, 0.07), stone, [s * 1.77 + dx, 3.03, zb + 0.22]);
    // the raking cornice with its brackets
    const len = half / Math.cos(lean), mx = s * half / 2, my = apex - K * half / 2 - 0.16;
    p.add(boxGeo(len + 0.06, 0.26, 0.62), trim, [mx, my, zb + 0.3], [0, 0, -s * lean]);
    p.add(boxGeo(len - 0.6, 0.34, 0.1), trim, [mx - s * 0.22, my - 0.2, zb + 0.05], [0, 0, -s * lean]);
    for (let i = 0, n = Math.floor((half - 0.4) / 0.56); i <= n; i++) { const x = 0.35 + i * 0.56; p.add(boxGeo(0.13, 0.13, 0.42), trim, [s * x, apex - K * x - 0.36, zb + 0.31], [0, 0, -s * lean]); }
    // the lanterns
    p.add(boxGeo(0.05, 0.3, 0.05), metal, [s * 2.75, 2.85, zb + 0.03]); p.add(boxGeo(0.04, 0.03, 0.2), metal, [s * 2.75, 3.0, zb + 0.12]);
    p.add(new THREE.ConeGeometry(0.17, 0.16, 6), metal, [s * 2.75, 2.95, zb + 0.24]); p.add(cylGeo(0.09, 0.06, 0.05, 6), metal, [s * 2.75, 2.44, zb + 0.24]);
    glow.add(cylGeo(0.12, 0.08, 0.4, 6), lampGlass, [s * 2.75, 2.67, zb + 0.24]);
    const a = [s * half, apex - K * half, zr], b = [s * half, apex - K * half, zf - 0.1], t = [0, apex, zr], u = [0, apex, back];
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

  const g = p.build({ name: 'carnegie' });
  for (const m of g.children) if (m.material === roof || m.material === membrane || m.material === unit) m.name = 'roof';   // (carnegie-storeys.js: not drawn from the stair up)
  g.add(glow.build({ name: 'carnegie-lamps', castShadow: false }));
  g.traverse((o) => { if (o.isMesh) { o.userData.noAO = true; o.receiveShadow = true; } });
  return g;
}
