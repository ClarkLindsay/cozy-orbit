// The Marion Carnegie Library has three floors. This file joins them: the stairs east of the passage, the two study
// rooms west of it, the coffee counter in the reading room, and the lower floor (carnegie-lower.js) and the second floor
// (carnegie-upper.js), which are built once and stay through every rebuild of the shelves.
//
// Only the floor you are on is drawn, the stairs lead from one to the other. Below and above the few real lamps of the
// world serve that floor: they move there while you are on it, so no material is compiled for more lights. The sun does
// not reach these floors; the high windows below are bright by day and dark at night.
import * as THREE from 'three';
import { Kit, S, paint, shine, CHROME, BLACK, WHITE } from './carnegie-kit.js';
import { M } from './materials.js';
import { outside } from './outdoor.js';
import { FLIGHTS, LOWER, UPPER, WELL, inWell, storeyFloor } from './carnegie-lot.js';
import { lowerFloor, sign } from './carnegie-lower.js';
import { CatFloors } from './carnegie-cat.js';
import { upperFloor } from './carnegie-upper.js';
import { CREAM_WALL } from './carnegie.js';

const PI = Math.PI, EYE = 1.62, lab = (de, en) => ({ de, en });
export { storeyFloor };

function stairs() {
  const k = new Kit('stairs', 0), wall = paint(CREAM_WALL), stone = S.terrazzo(), walnut = S.walnut(), U = FLIGHTS.up, D = FLIGHTS.down, W = WELL;
  const zA = (W.mid + W.z1) / 2, zB = (W.z0 + W.mid) / 2, dw = W.z1 - W.mid, full = W.z1 - W.z0, cz = (W.z0 + W.z1) / 2;
  const slab = (x0, x1, z, d, top) => { k.box(x1 - x0, 0.2, d, stone, (x0 + x1) / 2, top - 0.2, z); };
  const step = (x0, x1, z, top, rise, dir) => {
    k.box(x1 - x0, rise + 0.05, dw - 0.05, paint('#d8cdb4'), (x0 + x1) / 2, top - rise - 0.05, z);
    k.box(x1 - x0 + 0.03, 0.035, dw - 0.05, stone, (x0 + x1) / 2 - dir * 0.015, top - 0.035, z);
  };
  // the landings: by the passage, half way up, half way down, at the top
  slab(W.x0 - 0.02, W.foot, cz, full, 0); slab(U.turn, W.x1, cz, full, U.y); slab(D.turn, W.x1, cz, full, D.y); slab(W.x0 - 0.2, W.foot, cz, full, UPPER.y);
  for (let i = 1; i <= U.n; i++) {
    const a = (i - 1) * U.run, b = i * U.run;
    step(W.foot + a, W.foot + b, zA, U.rise * i, U.rise, 1); step(U.turn - b, U.turn - a, zB, U.y + U.rise * i, U.rise, -1);
  }
  for (let i = 1; i <= D.n; i++) {
    const a = (i - 1) * D.run, b = i * D.run;
    step(W.foot + a, W.foot + b, zB, -D.rise * i, D.rise, 1); step(D.turn - b, D.turn - a, zA, D.y - D.rise * i, D.rise, -1);
  }
  // the wall between the flights, with handrails, and what closes the space under the lowest flight
  k.wall('x', W.mid, W.foot, D.turn, -LOWER.y, 0.12, wall, [], LOWER.y); k.wall('x', W.mid, W.foot, U.turn, UPPER.y + 0.95, 0.12, wall);
  k.box(U.turn - W.foot + 0.1, 0.05, 0.2, walnut, (W.foot + U.turn) / 2, UPPER.y + 0.95, W.mid);
  k.wall('z', W.foot + 0.06, W.z0, W.mid, -LOWER.y - 0.2, 0.12, wall, [], LOWER.y);
  const rail = (x0, y0, x1, y1, z) => { k.rod([x0, y0 + 0.9, z], [x1, y1 + 0.9, z], 0.024, walnut); for (const t of [0.05, 0.5, 0.95]) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + 0.9; k.rod([x, y, z], [x, y - 0.07, z + (Math.abs(z - W.mid) < 0.3 ? Math.sign(W.mid - z) : Math.sign(z - W.mid)) * 0.07], 0.01, BLACK()); } };
  for (const z of [W.mid + 0.13, W.z1 - 0.08]) { rail(W.foot, 0, U.turn, U.y, z); rail(D.turn, D.y, W.foot, LOWER.y, z); }
  for (const z of [W.mid - 0.13, W.z0 + 0.08]) { rail(U.turn, U.y, W.foot, UPPER.y, z); rail(W.foot, 0, D.turn, D.y, z); }
  // the rail at the top, where the first flight comes up below
  k.box(0.06, 0.06, dw, walnut, W.foot, UPPER.y + 0.92, zA); for (let i = 0; i < 9; i++) k.box(0.02, 0.92, 0.02, BLACK(), W.foot, UPPER.y, W.mid + 0.12 + i * (dw - 0.2) / 8);
  k.solid(W.foot, UPPER.y, zA, 0.08, 1, dw);
  // the walls of the stairs from the bottom to the second floor, and over the passage
  const tall = UPPER.y + 0.01 - LOWER.y;
  for (const s of [-1, 1]) k.box(W.x1 - W.x0, tall, 0.01, wall, (W.x0 + W.x1) / 2, LOWER.y, (s < 0 ? W.z0 : W.z1) - s * 0.003);
  k.box(0.01, tall, full, wall, W.x1 - 0.003, LOWER.y, cz);
  k.box(0.35, UPPER.y - 0.2 - 3.08, full, wall, W.x0 + 0.175, 3.08, cz); k.box(0.03, 0.4, full, wall, W.x0 + 0.01, -0.56, cz);
  for (const [y0, y1, x0] of [[LOWER.y, 0, W.x0], [0, UPPER.y + UPPER.h, W.x0]]) { k.solid((x0 + W.x1) / 2, y0, W.z0 - 0.15, W.x1 - x0, y1 - y0, 0.3); k.solid((x0 + W.x1) / 2, y0, W.z1 + 0.15, W.x1 - x0, y1 - y0, 0.3); k.solid(W.x1 + 0.15, y0, cz, 0.3, y1 - y0, full); }
  k.floor([W.x0 - 0.2, W.x1, W.z0, W.z1], WHITE(), UPPER.y + UPPER.h, true);
  for (const [x, y] of [[7.6, UPPER.y + UPPER.h], [2.5, UPPER.y + UPPER.h], [7.6, U.y - 0.2]]) { k.cyl(0.24, 0.24, 0.07, BLACK(), x, y - 0.07, cz); k.cyl(0.22, 0.2, 0.06, shine('#ffeccb', 1.1), x, y - 0.12, cz); }
  k.cyl(0.17, 0.15, 0.06, shine('#ffeccb', 1.1), 2.6, UPPER.y - 0.26, cz);
  // where the flights lead, pictures on the landings
  const plate = (t) => (g, w, h) => { g.fillStyle = '#3c2417'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b08c4a'; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#f1e4c4'; t.forEach((s, i) => { g.font = `600 ${h / (t.length + 0.6)}px "Cormorant Garamond", Georgia, serif`; g.fillText(s, w / 2, h * (i + 0.85) / (t.length + 0.6), w * 0.88); }); };
  k.picture(1.15, 0.36, W.foot + 0.78, 1.72, W.z1 - 0.012, PI, plate(['\u2191  Young Adults']), { px: 260 });
  k.picture(1.5, 0.5, W.foot + 0.95, 1.5, W.z0 + 0.012, 0, plate(['\u2193  Children\u2019s Department', 'Meeting rooms']), { px: 260 });
  k.picture(0.95, 1.2, W.x1 - 0.045, U.y + 1.55, cz, -PI / 2, (g, w, h) => {   // the front of the house, drawn small
    g.fillStyle = '#efe4c6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9dbe0'; g.fillRect(w * 0.08, h * 0.1, w * 0.84, h * 0.5); g.fillStyle = '#7f9a5a'; g.fillRect(w * 0.08, h * 0.6, w * 0.84, h * 0.1);
    g.fillStyle = '#6a3128'; g.fillRect(w * 0.16, h * 0.4, w * 0.68, h * 0.22); g.fillStyle = '#96493c'; g.beginPath(); g.moveTo(w * 0.12, h * 0.4); g.lineTo(w * 0.24, h * 0.29); g.lineTo(w * 0.76, h * 0.29); g.lineTo(w * 0.88, h * 0.4); g.fill();
    g.fillStyle = '#e6d9b2'; g.beginPath(); g.moveTo(w * 0.38, h * 0.4); g.lineTo(w * 0.5, h * 0.3); g.lineTo(w * 0.62, h * 0.4); g.fill(); g.fillRect(w * 0.44, h * 0.44, w * 0.12, h * 0.18); g.fillStyle = '#33424a'; for (const x of [0.2, 0.28, 0.36, 0.6, 0.68, 0.76]) g.fillRect(w * x, h * 0.45, w * 0.045, h * 0.12);
    g.fillStyle = '#3c2417'; g.font = `600 ${h * 0.07}px "Cormorant Garamond", Georgia, serif`; g.fillText('Carnegie Library', w / 2, h * 0.8); g.fillText('1916', w / 2, h * 0.89);
  }, { px: 240, frame: walnut });
  k.place('stairs', 2.55, -6.3, -PI / 2, lab('Treppenhaus', 'Stairs')); k.places[0].group = 'entrance';
  return k;
}

/** On the main floor: the study rooms with their glass walls, and the counter of the Carnegie Commons. */
function mainFloor() {
  const k = new Kit('main', 0), walnut = S.walnut(), wall = paint(CREAM_WALL), W = WELL, x0 = -8.5, x1 = -2.05, zp = -6.95, mid = -5.28, h = 2.9;
  k.floor([x0, x1, W.z0, W.z1], S.panels(), h, true); for (const x of [-3.7, -6.9]) k.panel(x, -7.95, h, { w: 1.2, d: 0.6 });
  const glass = M.glass(), doors = [-2.62, -5.86], dw = 0.9, t = 0.08;
  let cur = x0;
  for (const c of [...doors].reverse()) { const a = cur, b = c - dw / 2; part(a, b); cur = c + dw / 2; k.box(dw, h - 2.15, t, walnut, c, 2.15, zp); }
  part(cur, x1);
  function part(a, b) {
    if (b - a < 0.02) return;
    const c = (a + b) / 2, w = b - a; k.box(w, 0.85, t, walnut, c, 0, zp); k.box(w, 0.09, t + 0.03, walnut, c, 0.85, zp); k.box(w, h - 2.15, t, walnut, c, 2.15, zp); k.solid(c, 0, zp, w, h, t);
    for (const x of [a + 0.035, b - 0.035]) k.box(0.07, 1.25, t, walnut, x, 0.92, zp); if (w > 1.4) k.box(0.05, 1.25, t, walnut, c, 0.92, zp);
    k.box(w, 1.24, 0.008, glass, c, 0.92, zp);
  }
  k.wall('z', mid, W.z0, zp, h, 0.1, wall);
  for (const [i, c, n] of [[0, -3.68, 1], [1, -6.9, 2]]) {
    k.table(c, -8.35, 1.7, 0.75, walnut); k.wooden(c - 0.45, -7.72, PI, '#4d5a45'); k.wooden(c + 0.45, -7.72, PI, '#4d5a45');
    k.box(0.16, 0.02, 0.16, BLACK(), c + 0.62, 0.74, -8.5); k.cyl(0.012, 0.012, 0.36, CHROME(), c + 0.62, 0.75, -8.5); k.cyl(0.05, 0.12, 0.13, shine('#ffd9a0', 0.9), c + 0.62, 1.08, -8.5);
    k.box(0.24, 0.045, 0.17, paint(i ? '#2f5f8f' : '#a8463a', 0.7), c - 0.5, 0.74, -8.42, { ry: 0.3 }); k.box(0.22, 0.035, 0.16, paint('#c9a24d', 0.7), c - 0.49, 0.785, -8.42, { ry: 0.1 });
    k.seat('study' + n, c - 0.45, -7.72, PI, lab('Arbeitsraum ' + n, 'Study room ' + n));
    k.picture(1.1, 0.75, c, 1.75, W.z0 + 0.012, 0, (g, w, hh) => {           // a map of a small town, a leaf from a herbarium
      g.fillStyle = '#efe4c6'; g.fillRect(0, 0, w, hh);
      if (i) { g.strokeStyle = '#55703f'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.5, hh * 0.92); g.quadraticCurveTo(w * 0.46, hh * 0.5, w * 0.52, hh * 0.1); g.stroke(); for (let q = 0; q < 9; q++) { const y = hh * (0.2 + q * 0.075), s = q % 2 ? 1 : -1; g.fillStyle = q % 3 ? '#6f8f4e' : '#557a3f'; g.beginPath(); g.ellipse(w * 0.5 + s * w * 0.09, y, w * 0.1, hh * 0.04, s * -0.4, 0, 7); g.fill(); } } else {
        g.fillStyle = '#d9c9a0'; g.fillRect(w * 0.05, hh * 0.08, w * 0.9, hh * 0.84); g.strokeStyle = '#8c6b45'; for (let q = 0; q < 6; q++) { g.lineWidth = q === 2 ? 7 : 3; g.beginPath(); g.moveTo(w * 0.05, hh * (0.18 + q * 0.13)); g.lineTo(w * 0.95, hh * (0.15 + q * 0.14)); g.stroke(); g.beginPath(); g.moveTo(w * (0.15 + q * 0.14), hh * 0.08); g.lineTo(w * (0.13 + q * 0.145), hh * 0.92); g.stroke(); } g.fillStyle = '#a8463a'; g.fillRect(w * 0.47, hh * 0.42, w * 0.06, hh * 0.09); }
    }, { px: 170, frame: walnut });
    k.picture(0.5, 0.14, doors[i], 2.3, zp + t / 2 + 0.008, 0, sign('Study ' + n, '#3c2417', '#f1e4c4', 0.72), { px: 260 });
  }
  k.skirting('x', W.z0, 1, x0, x1, walnut); k.picture(0.9, 0.62, x0 + 0.012, 1.6, -6.4, PI / 2, (g, w, hh) => { g.fillStyle = '#dfe6e2'; g.fillRect(0, 0, w, hh); g.fillStyle = '#6f8f9a'; g.beginPath(); g.ellipse(w * 0.5, hh * 0.95, w * 0.6, hh * 0.35, 0, 0, 7); g.fill(); g.fillStyle = '#e8b45a'; g.beginPath(); g.arc(w * 0.7, hh * 0.3, hh * 0.1, 0, 7); g.fill(); }, { px: 150, frame: walnut });
  // the doors of the stairs and of the study rooms in the passage, with their signs
  for (const s of [-1, 1]) {
    k.casing('z', s * 1.875, -6.425, 1.05, 2.2, 0.35, walnut);
    k.picture(1.0, 0.2, s * 1.69, 2.52, -6.425, -s * PI / 2, sign(s > 0 ? 'Stairs' : 'Study Rooms', '#3c2417', '#f1e4c4', 0.74), { px: 260 });
  }
  { // the counter: walnut with a stone top, a coffee machine, jars, cups, the menu on a board
    const cx = -7.3, cz = -5.08, m = paint('#8d9294', 0.3, 0.7);
    k.box(2.3, 1.0, 0.5, walnut, cx, 0, cz, { solid: true }); k.box(2.4, 0.05, 0.62, paint('#4a4038', 0.35), cx, 1.0, cz + 0.02); for (const u of [-0.76, 0, 0.76]) k.box(0.66, 0.68, 0.02, walnut, cx + u, 0.16, cz + 0.262); for (const u of [-1.13, -0.38, 0.38, 1.13]) k.box(0.05, 0.98, 0.03, walnut, cx + u, 0, cz + 0.26);
    k.box(0.46, 0.4, 0.36, m, cx - 0.8, 1.05, cz); k.box(0.38, 0.12, 0.02, BLACK(), cx - 0.8, 1.3, cz + 0.185); k.box(0.3, 0.02, 0.12, BLACK(), cx - 0.8, 1.07, cz + 0.22); for (const u of [-0.08, 0.08]) k.cyl(0.02, 0.02, 0.05, BLACK(), cx - 0.8 + u, 1.21, cz + 0.2);
    for (let i = 0; i < 3; i++) { k.cyl(0.055, 0.055, 0.17, paint(['#6b4526', '#c98b4a', '#e9dcc0'][i], 0.4), cx - 0.42 + i * 0.14, 1.05, cz - 0.05); k.cyl(0.058, 0.058, 0.025, BLACK(), cx - 0.42 + i * 0.14, 1.22, cz - 0.05); } for (let i = 0; i < 4; i++) k.cyl(0.035, 0.026, 0.07, WHITE(), cx - 0.4 + i * 0.09, 1.05, cz + 0.17);
    k.cyl(0.13, 0.15, 0.02, WHITE(), cx + 0.12, 1.05, cz + 0.05); for (let i = 0; i < 5; i++) k.cyl(0.035, 0.035, 0.03, paint('#c98b4a', 0.9), cx + 0.12 + Math.cos(i * 1.26) * 0.07, 1.07, cz + 0.05 + Math.sin(i * 1.26) * 0.07);
    k.picture(0.85, 1.05, -7.95, 2.35, -5.485, 0, (g, w, hh) => { g.fillStyle = '#26332c'; g.fillRect(0, 0, w, hh); g.fillStyle = '#f3efe2'; g.font = `italic 700 ${hh * 0.13}px Georgia, serif`; g.fillText('Menu', w / 2, hh * 0.12); g.font = `600 ${hh * 0.068}px "Segoe Print", "Comic Sans MS", cursive`; ['Coffee', 'Cappuccino', 'Hot chocolate', 'Tea', 'Muffins', 'Cookies'].forEach((t2, i) => { g.fillStyle = i % 2 ? '#f0c94a' : '#f3efe2'; g.fillText(t2, w / 2, hh * (0.29 + i * 0.115)); }); }, { px: 240, frame: walnut });
  }
  k.place('study', -2.7, -6.4, PI / 2, lab('Arbeitsräume', 'Study rooms')); k.places[0].group = 'rooms';
  return k;
}

const HEMI_SKY = new THREE.Color('#fff8ec'), HEMI_GROUND = new THREE.Color('#b9ab95'), AMBIENT = new THREE.Color('#fff2de'), DAY = new THREE.Color('#dfeaf0'), NIGHT = new THREE.Color('#0a121c');
const unseen = new THREE.MeshBasicMaterial({ visible: false });

export class Storeys {
  constructor(world) {
    this.world = world;
    this.root = new THREE.Group(); this.root.name = 'storeys'; world.scene.add(this.root);
    this.rig = new THREE.Group(); this.rig.name = 'storey-lights'; world.scene.add(this.rig);
    this.kits = {}; this.groups = {}; this.handles = [];
    this.boxes = [];                       // walls and floors nothing is aimed at through (world-actions.js)
    for (const make of [stairs, mainFloor, lowerFloor, upperFloor]) {
      const k = make(), g = k.build(world.settings.graphics?.quality === 'mobile'), hold = new THREE.Group(); hold.name = 'storey-of-' + k.name;
      hold.add(g); this.kits[k.name] = k; this.groups[k.name] = hold; this.root.add(hold);
      for (const s of k.seats) this.#handle(k, s, [s.size, s.top, s.size], [s.x, k.y + s.top / 2, s.z]);
      for (const u of k.uses) this.#handle(k, u, [u.w, u.h, u.d], [u.x, k.y + u.y + u.h / 2, u.z]);
      for (const c of k.colliders) if (c.max[1] - c.min[1] > 1.9 && !c.open) this.boxes.push(new THREE.Box3(new THREE.Vector3(...c.min), new THREE.Vector3(...c.max)));
    }
    const slab = (x0, x1, z0, z1, y0, y1) => this.boxes.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
    slab(-8.5, 8.5, WELL.z1, 5.5, 5.35, UPPER.y); slab(-8.5, WELL.x0, WELL.z0, WELL.z1, 5.0, UPPER.y); slab(-11.3, 11.3, -23.9, 5.8, LOWER.y - 0.2, LOWER.y); slab(-8.5, WELL.x0, WELL.z0, WELL.z1, -0.4, -0.05);
    this.at = 'main'; this.want = 'main'; this.w = 1; this.s = 0; this.dark = 0; this.borrowed = null; this.hidden = []; this.last = new THREE.Vector3();
    this.color = new THREE.Color();
  }
  /** An invisible box over a seat or a computer: what the crosshair and E find. */
  #handle(k, of, size, at) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), unseen); mesh.position.set(...at); mesh.rotation.y = of.ry || 0; mesh.name = 'storey-handle';
    const g = new THREE.Group(); g.add(mesh); this.groups[k.name].add(g); g.updateMatrixWorld(true);
    this.handles.push({ k, of, g, mesh });
  }
  /** Into a new build: what is in the way, what can be used, where one can go. Before the cat learns the floors. */
  attach() {
    const w = this.world, mine = new Set(w.layout.bookcases.map((b) => b.slot));
    for (const k of Object.values(this.kits)) for (const [key, m] of k.shows) if (m) m.visible = !mine.has(key);   // (books for show where none of yours stand)
    for (const k of Object.values(this.kits)) for (const c of k.colliders) w.colliders.push(c);
    for (const { k, of, g, mesh } of this.handles) {
      if (of.id) {
        const y = storeyFloor(of.x, of.z, k.y + 0.25), f = [Math.sin(of.ry), Math.cos(of.ry)], yaw = of.ry + PI;
        const seat = { id: of.id, obj: g, meta: { seat: of.id, label: of.label, group: k.name === 'main' ? 'rooms' : k.name }, eye: new THREE.Vector3(of.x, k.y + of.eye, of.z), yaw, pitch: of.pitch, standPos: new THREE.Vector3(of.x + f[0] * 0.95, y + EYE, of.z + f[1] * 0.95), standYaw: yaw, floor: y, table: null, kind: of.kind, catSpot: null, label: of.label };
        w.seats.set(of.id, seat); g.userData.interact = mesh.userData.interact = { kind: 'seat', seat: of.id };
      } else g.userData.interact = mesh.userData.interact = { kind: of.kind, label: of.label, standAt: null };
      w.interactables.push(g);
    }
  }
  get places() { return Object.values(this.kits).flatMap((k) => k.places); }
  /** Where the cat sleeps besides the places it has in both buildings: every chair indoors, the rugs of the other floors. */
  naps(known) {
    const out = [], has = new Set(known.map((s) => s.id));
    for (const s of this.world.seats.values()) {
      if (has.has(s.id) || s.floor != null || s.kind === 'windowseat' || outside(s.standPos.x, s.standPos.z)) continue;
      const position = s.catSpot || (s.kind === 'chair' ? new THREE.Vector3(0, 0.53, 0.02).applyMatrix4(s.obj.matrixWorld) : null);
      if (position) out.push({ id: s.id, position, yaw: s.yaw + PI / 2 });
    }
    for (const k of Object.values(this.kits)) for (const n of k.naps) out.push({ id: n.id, position: new THREE.Vector3(n.x, n.y + 0.02, n.z), yaw: n.ry - PI / 2 });
    return out;
  }
  // (not the woodwork of the whole hall, one thing with a box over everything in the middle: its posts have colliders)
  catNav(floors, props, radius) { return new CatFloors(this.world.colliders, floors, props.filter((c) => c.max[1] - c.min[1] < 3 || c.max[0] - c.min[0] < 2 || c.max[2] - c.min[2] < 2), Object.values(this.kits).flatMap((k) => k.chairs), { radius }); }
  /** On another floor than the main one (its light, and nothing of the rest in the picture). */
  get deep() { return this.at !== 'main'; }

  /** The lamps go back to where they hang (before a rebuild, and on the main floor). */
  release() {
    for (const b of this.borrowed || []) { b.parent.add(b.light); b.light.position.copy(b.pos); b.light.distance = b.distance; b.light.decay = b.decay; b.light.color.copy(b.color); }
    this.borrowed = null;
    const sun = this.world.env?.sun; if (sun?.shadow) sun.shadow.needsUpdate = true;
  }
  #borrow() {
    const w = this.world, tier = w.mobileTier, list = [];
    if (tier.on) for (const s of tier.slots) list.push(s.light);
    else w.scene.traverseVisible((o) => { if (o.isPointLight && !o.userData.pad && o.layers.test(w.camera.layers)) list.push(o); });
    this.borrowed = list.map((light) => ({ light, parent: light.parent, pos: light.position.clone(), distance: light.distance, decay: light.decay, color: light.color.clone(), spot: null, w: 0 }));
    for (const b of this.borrowed) this.rig.add(b.light);
  }
  #go(to) { if (this.borrowed) this.release(); this.at = to; if (to !== 'main') this.#borrow(); }

  /** Which floor it is, before the frame is prepared. */
  update(dt) {
    const p = this.world.camera.position, feet = this.world.player.feet, was = this.want, out = outside(p.x, p.z);
    if (out) this.want = 'main';
    else if (feet < -1.8 || (was === 'lower' && feet < -1.6)) this.want = 'lower';
    else if (feet > 3.4 || (was === 'upper' && feet > 3.1)) this.want = 'upper';
    else this.want = 'main';
    this.well = !out && p.z > WELL.z0 - 0.15 && p.z < WELL.z1 + 0.15 && p.x > 0.8;
    const jump = this.last.distanceTo(p) > 2.2; this.last.copy(p);
    if (this.want !== this.at) { this.w -= dt / 0.2; if (this.w <= 0 || jump) { this.w = jump ? 1 : 0; this.#go(this.want); this.fresh = jump; } } else this.w = Math.min(1, this.w + dt / 0.25);
    const s = this.at === 'main' ? 0 : 1, d = s || this.well ? 1 : 0, step = dt / 0.35;
    this.s = jump ? s : this.s + Math.max(-step, Math.min(step, s - this.s)); this.dark = jump ? d : this.dark + Math.max(-step, Math.min(step, d - this.dark));
    this.out = out; this.feet = feet;
  }

  /** What this frame shows and how it is lit; afterRender gives everything back. */
  beforeRender(dt) {
    const w = this.world, env = w.env, G = this.groups, hide = (o) => { if (o && o.visible) { this.hidden.push(o); o.visible = false; } };
    G.stairs.visible = !this.out && (this.well || w.camera.position.z > -13); G.main.visible = !this.deep && w.camera.position.z > -13;
    G.lower.visible = this.at === 'lower' || (this.well && this.feet < 1.2); const p = w.camera.position, hall = !this.out && p.z > WELL.z0 - 2 && p.z < WELL.z1 + 3 && Math.abs(p.x) < 3;
    G.upper.visible = this.at === 'upper' || ((this.well || hall) && this.feet > -1.2);   // (from the passage you look up the stairs)
    if (this.deep) { for (const c of w.scene.children) if (c !== this.root && c !== this.rig && c !== w.static && c !== w.books.group && c !== w.dynamic && c !== w.cat?.group && c !== w.camera && !c.isLight && !/light/.test(c.name)) hide(c);
      for (const c of w.static.children) if (c !== w.shelfGroup) hide(c);        // (your books on this floor, their labels and signs stay)
      for (const m of w.books.meshes) if (Math.abs((m.boundingSphere?.center.y ?? 0) - 1 - (this.at === 'lower' ? LOWER.y : UPPER.y)) > 1.8) hide(m);
    }
    else if (this.well) { hide(env?.scenery); hide(env?.rain); }
    // the light: that of the sky gives way to the even one of these rooms
    const b = Math.max(0.4, Math.min(1.6, w.settings.light?.brightness ?? 1)), k = this.s, keep = this.kept = [];
    const turn = (l, v, c, g) => { if (!l) return; keep.push([l, l.intensity, l.color.clone(), l.groundColor?.clone()]); l.intensity += (v - l.intensity) * k; if (c) l.color.lerp(c, k); if (g && l.groundColor) l.groundColor.lerp(g, k); };
    if (env) {
      turn(env.hemi, 1.05 * b, HEMI_SKY, HEMI_GROUND); turn(env.ambient, 0.42 * b, AMBIENT);
      if (env.sun) { keep.push([env.sun, env.sun.intensity, env.sun.color.clone()]); env.sun.intensity *= 1 - this.dark; }
      const day = Math.min(1, (env.daylight ?? 1) * 1.1), pane = this.kits.lower.pane; pane.emissive.copy(NIGHT).lerp(DAY, day); pane.emissiveIntensity = 0.9;
    }
    if (k > 0) { const r = w.renderer; r.toneMappingExposure += ((w.baseExposure ?? 0.94) - r.toneMappingExposure) * k; }
    if (this.borrowed) this.#lamps(dt, b); else if (this.w < 1) for (const l of w.mobileTier.on ? w.mobileTier.slots.map((s) => s.light) : w.lamps.map((l2) => l2.light)) l.intensity *= this.w;
  }
  /** The lamps of the world at the places of this floor nearest to you; one fades out before it moves. */
  #lamps(dt, b) {
    const p = this.world.camera.position, spots = this.kits[this.at].spots, B = this.borrowed;
    const want = spots.map((s) => [s, s.k / (6 + s.pos.distanceToSquared(p) * 0.35)]).sort((x, y) => y[1] - x[1]).slice(0, B.length).map((x) => x[0]);
    for (const l of B) if (l.spot && !want.includes(l.spot)) { l.w -= dt * 4; if (l.w <= 0) { l.w = 0; l.spot = null; } } else if (l.spot) l.w = Math.min(1, l.w + dt * 4);
    for (const s of want) if (!B.some((l) => l.spot === s)) { const free = B.find((l) => !l.spot); if (free) { free.spot = s; free.w = this.fresh ? 1 : 0; } }
    this.fresh = false;
    for (const { light, spot, w } of B) {
      if (!spot) { light.intensity = 0; continue; }
      light.position.copy(spot.pos); light.color.set(spot.color); light.distance = spot.reach; light.decay = 1.25; light.intensity = spot.k * 0.78 * b * w * Math.max(0.0001, this.w);
    }
  }
  afterRender() {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
    for (const [l, v, c, g] of this.kept || []) { l.intensity = v; l.color.copy(c); if (g) l.groundColor.copy(g); }
    this.kept = null;
  }
}
