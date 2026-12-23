// The hall inside the front door of 1916 (carnegie-lot.js VESTIBULE), as in films of it: through the doors you come in
// at the height of the landing outside, a floor below the reading room; a flight of white marble steps goes up between
// cream plaster walls with a dado of grey-veined marble along them, a round walnut rail on its top, to a pair of dark
// glazed doors with a transom over them, into the reading room. A bowl of alabaster hangs over the steps. The inner doors
// open by themselves when you come up to them (`tick`, from carnegie-storeys.js) and swing into the reading room. On the
// right of the flight a low wall with a walnut cap, and beyond it a stair goes down (carnegie-lot.js DOWN), on under the
// floor of the reading room to the meeting room below.
import * as THREE from 'three';
import { Kit, paint } from './carnegie-kit.js';
import { cylGeo } from './geo.js';
import { CREAM_WALL } from './carnegie.js';
import { HALL } from './layout.js';
import { DOOR_LEAF, PORTAL } from './carnegie-layout.js';
import { DOWN, LOWER, STEPS, VESTIBULE } from './carnegie-lot.js';

const PI = Math.PI;
const mats = new Map(), memo = (key, make) => { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); };
/** Plaster with a little light of its own (the lamps of the reading room do not reach in here). */
const lit = (color) => memo('vlit:' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive: '#4a463f', emissiveIntensity: 1 }));
/** White marble with faint grey veins, its uvs in metres. */
const marble = (base, key) => memo('marble:' + key, () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = `rgba(120,120,118,${0.08 + r() * 0.12})`; g.lineWidth = 0.6 + r() * 1.4; g.beginPath();
    let x = r() * 256, y = r() * 256; g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 60; y += (r() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.9, 1 / 0.9);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, emissive: '#2c2b29', emissiveIntensity: 1 });
});

export function vestibule() {
  const k = new Kit('vestibule', 0), V = VESTIBULE, Y = STEPS.y, X = V.x, T = V.t, H = HALL.h, zb = V.z0 + T / 2;   // zb: the back of the steps' landing
  const white = marble('#ecebe6', 'white'), dado = marble('#cdcfcc', 'dado'), plaster = lit('#efe6cf'), cream = paint(CREAM_WALL);
  const walnut = paint('#3b2519', 0.5), leaf = paint(DOOR_LEAF, 0.5), brass = paint('#c9a54e', 0.3, 0.85), mist = paint('#c3cfd3');
  const UW = X + V.kx, UC = (V.kx - X) / 2, DW = DOWN.x1 - DOWN.x0, DC = (DOWN.x0 + DOWN.x1) / 2;   // the flight up, the stair down: width, middle

  // --- the floors: the landing inside the doors, the steps, the landing before the inner doors ------------------------
  k.box(X + V.xn, 0.25, V.z1 - V.foot, white, (V.xn - X) / 2, Y - 0.25, (V.foot + V.z1) / 2);
  k.floor([-X, V.xn, V.foot, V.z1 - 0.005], white, Y + 0.002);
  // (each step a block as thick as a rise and a quarter metre: their undersides stay above the soffit of carnegie-lower.js)
  for (let i = 1; i <= V.n; i++) {
    const zr = V.foot - (i - 1) * V.run, z0 = i < V.n ? zr - V.run : zb, y = Y + i * V.rise, y0 = y - V.rise - 0.25;   // (the last one: the landing)
    k.box(UW, y - y0, zr - z0, white, UC, y0, (z0 + zr) / 2);
    k.box(UW, 0.03, 0.035, white, UC, y - 0.03, zr + 0.012);                                     // the nose
  }
  // the stair down: each step a block down to the floor below, its nose towards the back
  for (let i = 1; i < DOWN.n; i++) {
    const zr = V.foot - (i - 1) * DOWN.run, z0 = zr - DOWN.run, y = Y - i * DOWN.rise;
    k.box(DW, y - LOWER.y, DOWN.run, white, DC, LOWER.y, (z0 + zr) / 2);
    k.box(DW, 0.03, 0.035, white, DC, y - 0.03, z0 - 0.012);
  }
  k.box(V.door + 0.2, 0.25, T, white, 0, -0.25, V.z0);                                          // the threshold of the inner doors
  // a mat inside the doors
  k.box(1.9, 0.012, 0.75, paint('#3a3c3d', 0.95), 0, Y, V.z1 - 0.55);

  // --- the walls: plaster inside, the reading room's cream outside; the front below the floor of the reading room ------
  k.wall('z', -(X + T / 2), V.z0 - T / 2, V.z1, H - Y, T, [plaster, cream], [], Y);
  // the north wall: over the reading room's floor, and down beside the stair to the floor below (the meeting room's side)
  k.wall('z', V.xn + T / 2, V.z0 - T / 2, V.z1, H, T, [cream, plaster]);
  k.wall('z', V.xn + T / 2, DOWN.bottom, V.z0 - T / 2, -LOWER.y - 0.01, T, [mist, plaster], [], LOWER.y);   // (under the floor of the reading room)
  k.wall('z', V.xn + T / 2, V.z0 - T / 2, V.z1, -LOWER.y, T, [mist, plaster], [], LOWER.y);
  const hole = { c: 0, w: V.door + 0.2, h: V.doorH + 0.68, y: 0 };
  k.wall('x', V.z0, -X - T, V.xn + T, H, T, [plaster, cream], [hole]);
  k.box(DOWN.x1 - V.kx, 0.55, T, plaster, (DOWN.x1 + V.kx) / 2, -0.55, V.z0);                   // over the stair, where it goes on under the floor
  // beside the portal, and under its side lights (down to the landing): its pale frame, through the wall to the outside
  for (const s of [-1, 1]) {
    const e = s > 0 ? V.xn : X;
    k.box(e - PORTAL.x1, -Y, 0.02, plaster, s * (e + PORTAL.x1) / 2, Y, V.z1 - 0.01);
    const bay = (PORTAL.x1 - PORTAL.x0) / PORTAL.bays, a = PORTAL.x1 - (PORTAL.bays - 1 - PORTAL.door[1]) * bay;   // (the side light: from a to x1)
    k.box(PORTAL.x1 - a, PORTAL.y0 - Y, 0.98, paint('#d6c38e', 0.6), s * (a + PORTAL.x1) / 2, Y, V.z1 + 0.47);
  }

  // --- the dado of marble along both walls, rising with the steps, a round walnut rail on it -------------------------------
  const z1r = V.foot + V.run, rail = 0.95;
  const edge = [[V.z1, Y + rail], [z1r, Y + rail], [V.top, rail], [zb, rail]];
  for (const s of [-1]) {
    const shape = new THREE.Shape(), m = s > 0 ? 1 : -1;                                        // (shape x: z, or −z on the other wall)
    shape.moveTo(m * V.z1, Y - 0.01); shape.lineTo(m * zb, Y - 0.01);
    for (const [z, y] of [...edge].reverse()) shape.lineTo(m * z, y);
    k.geo(new THREE.ShapeGeometry(shape), dado, s * (X - 0.012), 0, 0, [0, -s * PI / 2, 0]);
    const x = s * (X - 0.05);
    for (let i = 1; i < edge.length; i++) k.rod([x, edge[i - 1][1] + 0.02, edge[i - 1][0]], [x, edge[i][1] + 0.02, edge[i][0]], 0.032, walnut);
    for (let i = 1; i < edge.length; i++) k.rod([s * (X - 0.02), edge[i - 1][1] - 0.02, edge[i - 1][0]], [s * (X - 0.02), edge[i][1] - 0.02, edge[i][0]], 0.025, walnut);
  }

  // along the north wall the dado and the rails go down with the stair
  {
    const pitch = (z) => Y - DOWN.rise * (V.foot - z) / DOWN.run, yb = pitch(DOWN.bottom);   // (the line of the noses)
    const top = [[V.z1, Y + rail], [V.foot, Y + rail], [DOWN.bottom, yb + rail]], shape = new THREE.Shape();
    shape.moveTo(V.z1, LOWER.y); shape.lineTo(DOWN.bottom, LOWER.y);
    for (const [z, y] of [...top].reverse()) shape.lineTo(z, y);
    k.geo(new THREE.ShapeGeometry(shape), dado, V.xn - 0.012, 0, 0, [0, -PI / 2, 0]);
    for (let i = 1; i < top.length; i++) {
      k.rod([V.xn - 0.05, top[i - 1][1] + 0.02, top[i - 1][0]], [V.xn - 0.05, top[i][1] + 0.02, top[i][0]], 0.032, walnut);
      k.rod([V.xn - 0.02, top[i - 1][1] - 0.02, top[i - 1][0]], [V.xn - 0.02, top[i][1] - 0.02, top[i][0]], 0.025, walnut);
    }
  }
  // the low wall between the flight up and the stair down: marble, a walnut cap rising with the steps to the inner doors;
  // under the floor of the reading room it goes on beside the stair (a closet under the steps behind it)
  {
    const z1 = V.foot + 0.12, cap = Y + rail + (rail - Y - rail) * (z1r - z1) / (z1r - V.top);
    const pts = [[DOWN.bottom, LOWER.y], [z1, LOWER.y], [z1, cap], [V.top, rail], [zb, rail], [zb, -0.55], [DOWN.bottom, -0.55]];
    const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    k.geo(new THREE.ExtrudeGeometry(shape, { depth: V.kt, bevelEnabled: false }), dado, V.kx + V.kt, 0, 0, [0, -PI / 2, 0]);
    const x = V.kx + V.kt / 2;
    for (const [a, b] of [[[z1, cap], [V.top, rail]], [[V.top, rail], [zb, rail]]]) k.rod([x, a[1] + 0.03, a[0]], [x, b[1] + 0.03, b[0]], 0.06, walnut);
    k.collide({ min: [V.kx, LOWER.y, DOWN.bottom], max: [V.kx + V.kt, -0.55, V.z0] });   // (under the floor of the reading room)
    k.collide({ min: [V.kx, LOWER.y, V.z0], max: [V.kx + V.kt, 1.0, z1] });
  }

  // --- the inner doors: a walnut frame, a transom of small panes, two dark leaves with a pane each ---------------------------
  const dw = V.door / 2, dh = V.doorH, zf = V.z0;
  for (const s of [-1, 1]) k.box(0.1, dh + 0.68, T + 0.08, walnut, s * (dw + 0.05), 0, zf);
  k.box(V.door + 0.2, 0.1, T + 0.08, walnut, 0, dh, zf); k.box(V.door + 0.2, 0.08, T + 0.08, walnut, 0, dh + 0.6, zf);
  const glass = memo('vglass', () => new THREE.MeshStandardMaterial({ color: 0xcfdde0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.25, depthWrite: false }));
  k.box(V.door, 0.5, 0.01, glass, 0, dh + 0.1, zf);
  for (let i = 1; i < 4; i++) k.box(0.025, 0.5, 0.03, walnut, -dw + i * V.door / 4, dh + 0.1, zf);
  k.box(V.door, 0.025, 0.03, walnut, 0, dh + 0.34, zf);
  const shut = k.collide({ min: [-dw, 0, zf - T / 2], max: [dw, dh, zf + T / 2], open: true });
  innerDoors(k, shut, { leaf, glass, brass });

  // --- a bowl of alabaster on brass rods over the steps ----------------------------------------------------------------------
  {
    const x = 0, z = (V.foot + V.top) / 2, y = 3.3, r = 0.3, glow = memo('valabaster', () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: '#f6e9d2', emissiveIntensity: 0.95, roughness: 1, side: THREE.DoubleSide }));
    k.geo(new THREE.SphereGeometry(r, 20, 7, 0, 2 * PI, PI / 2, PI / 2), glow, x, y, z);
    k.geo(new THREE.TorusGeometry(r, 0.012, 4, 24), brass, x, y, z, [PI / 2, 0, 0]);
    k.cyl(0.07, 0.07, 0.04, brass, x, H - 0.04, z);
    for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + 0.3; k.rod([x + Math.cos(a) * r * 0.98, y, z + Math.sin(a) * r * 0.98], [x, H - 0.04, z], 0.006, brass); }
  }

  // --- on the side of the reading room: the skirting round it ------------------------------------------------------------
  k.skirting('z', -(X + T), -1, V.z0 - T / 2, V.z1, walnut); k.skirting('z', V.xn + T, 1, V.z0 - T / 2, V.z1, walnut);
  k.skirting('x', V.z0 - T / 2, -1, -X - T, V.xn + T, walnut, [{ c: 0, w: V.door + 0.2 }]);
  return k;
}

/** The inner doors, hinged at the door posts: they open into the reading room when you come up to them from either side
 *  and close behind you; shut, `shut` stands across the doorway. Adds k.moving and k.tick(dt, player). */
function innerDoors(k, shut, { leaf, glass, brass }) {
  const V = VESTIBULE, w = V.door / 2, h = V.doorH, z = V.z0, top = shut.max[1];
  const box = (W, H, D, mat, x, y, zz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mat); m.position.set(x, y, zz); return m; };
  const leaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.name = 'inner-door'; pivot.position.set(s * w, 0, z - 0.03);
    const o = -s;                                                                          // from the hinge towards the middle
    pivot.add(box(0.1, h, 0.05, leaf, o * 0.05, h / 2, 0), box(0.1, h, 0.05, leaf, o * (w - 0.05), h / 2, 0), box(w, 0.12, 0.05, leaf, o * w / 2, h - 0.06, 0), box(w, 0.78, 0.05, leaf, o * w / 2, 0.39, 0));
    pivot.add(box(w - 0.2, h - 0.9, 0.01, glass, o * w / 2, 0.78 + (h - 0.9) / 2, 0));
    for (const f of [-1, 1]) pivot.add(box(0.03, 0.3, 0.03, brass, o * (w - 0.12), 1.05, f * 0.045));
    pivot.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    return { pivot, s };
  });
  k.moving = leaves.map((l) => l.pivot);
  const d = { t: 0 };
  k.tick = (dt, player) => {
    const P = player.position, feet = player.feet ?? P.y - 1.62;
    const near = !player.seated && Math.abs(P.x) < w + 0.9 && Math.abs(P.z - z) < 1.7 && Math.abs(feet) < 0.6;
    const target = near ? 1 : 0;
    if (d.t === target) return;
    d.t = target > d.t ? Math.min(1, d.t + dt / 0.6) : Math.max(0, d.t - dt / 0.9);
    const e = d.t * d.t * (3 - 2 * d.t);
    for (const { pivot, s } of leaves) pivot.rotation.y = -s * e * 1.5;                     // (into the reading room, −z)
    shut.max[1] = d.t > 0 ? shut.min[1] - 1 : top;
  };
}
