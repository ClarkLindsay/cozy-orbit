// The Marion Carnegie Library has three floors. This file joins them: the stairs east of the passage, the two study
// rooms west of it, what the main floor has beyond the lake house (carnegie-main.js), and the lower floor (carnegie-lower.js) and the second floor
// (carnegie-upper.js), which are built once and stay through every rebuild of the shelves.
//
// Only the floor you are on is drawn, the stairs lead from one to the other. Below and above the few real lamps of the
// world serve that floor: they move there while you are on it, so no material is compiled for more lights. The sun does
// not reach these floors; the high windows below are bright by day and dark at night.
import * as THREE from 'three';
import { Kit, S, paint, shine, CHROME, BLACK } from './carnegie-kit.js';
import { M } from './materials.js';
import { outside } from './outdoor.js';
import { DOWN, FLIGHTS, LOBBY_X, LOWER, SIDE, STEPS, UP, UPPER, VESTIBULE, WELL, HOUSE_X, BAY_OUT, onDown, storeyFloor, upAt } from './carnegie-lot.js';
import { LINK_WINDOWS } from './carnegie-layout.js';

const ARCH_X = LOBBY_X, LOBBY_Y = FLIGHTS.down.y;      // (the lobby begins here, across the stairs; how high it is)
const LOWER_ROOM_Z = -8.05;
/** A layer only the sun's shadows see (godrays.js has 7). */
const UNSEEN = 6;                             // (the back wall of the meeting room below the hall: carnegie-lower.js zN)
import { lowerFloor, sign } from './carnegie-lower.js';
import { CatFloors } from './carnegie-cat.js';
import { upperFloor } from './carnegie-upper.js';
import { hall, wing, libraryWatercolor } from './carnegie-main.js';
import { boxGeoUV, cylGeo, seeded } from './geo.js';
import { stairs } from './carnegie-stairs.js';
import { vestibule } from './carnegie-vestibule.js';
import { CREAM_WALL, panorama } from './carnegie.js';

const PI = Math.PI, EYE = 1.62, lab = (de, en) => ({ de, en });
export { storeyFloor };

/** On the main floor: the study room and the Local History Room in the link beside the main door, across the passage from
 *  the stairs, on both sides of a short corridor from the passage to a window (where they lie in the library is a guess).
 *  The Local History Room after photographs of it, set up like a study: pale grey-blue walls, a long table with maroon
 *  chairs and a microfilm reader, an old panorama of the town, portraits with brass plates, a walnut bookcase with the
 *  choral music library, a walnut lectern. And what the reading room has beyond the lake house. */
function mainFloor() {
  // (laid out across the passage from the stairs, and mirrored with them; ZB, ZA: the walls of the reading room and of the
  // wing, C0..C1 the corridor, the glass fronts of the rooms along it)
  const k = new Kit('main', 0, { mirror: SIDE < 0 }), walnut = S.walnut(), wall = paint(CREAM_WALL), W = WELL, x0 = -10.3, x1 = -2.05, h = 2.9;
  const ZB = -8.4, ZA = -17.7, C0 = W.mid - 0.8, C1 = W.mid + 0.8, door = -3.4, dw = 0.9, t = 0.08, glass = M.glass();
  k.floor([x0, x1, ZA, ZB], S.panels(), h, true);
  for (const x of [-4.2, -8.0]) { k.panel(x, (C1 + ZB) / 2, h); k.panel(x, (ZA + C0) / 2, h); }
  for (const x of [-4.0, -7.6]) k.panel(x, W.mid, h, { w: 0.6, d: 0.6 });
  /** A glass front along x at z = zp, the door at x = door with a transom over it. */
  const front = (zp) => {
    part(x0, door - dw / 2); part(door + dw / 2, x1); k.box(dw, h - 2.15, t, walnut, door, 2.15, zp);
    function part(a, b) {
      const c = (a + b) / 2, w = b - a; k.box(w, 0.85, t, walnut, c, 0, zp); k.box(w, 0.09, t + 0.03, walnut, c, 0.85, zp); k.box(w, h - 2.15, t, walnut, c, 2.15, zp); k.solid(c, 0, zp, w, h, t);
      for (const x of [a + 0.035, b - 0.035]) k.box(0.07, 1.25, t, walnut, x, 0.92, zp);
      for (let i = 1, n = Math.round(w / 1.5); i < n; i++) k.box(0.05, 1.25, t, walnut, a + (i / n) * w, 0.92, zp);
      k.box(w, 1.24, 0.008, glass, c, 0.92, zp);
    }
  };
  front(C1); front(C0);
  // the Local History Room's pale grey-blue on its walls (round the window in the outer one)
  const mist = paint('#d2dcdf'), win = LINK_WINDOWS.find((o) => o.c > ZA && o.c < C0), wa = win.c - win.w / 2, wb = win.c + win.w / 2;
  k.box(x1 - x0 - 0.01, h, 0.006, mist, (x0 + x1) / 2, 0, ZA + 0.004); k.box(0.006, h, C0 - ZA - 0.05, mist, x1 - 0.004, 0, (ZA + C0 - 0.05) / 2);
  for (const [za, zb] of [[ZA + 0.005, wa], [wb, C0 - 0.045]]) k.box(0.006, h, zb - za, mist, x0 + 0.004, 0, (za + zb) / 2);
  k.box(0.006, win.y0, win.w, mist, x0 + 0.004, 0, win.c); k.box(0.006, h - win.y0 - win.h, win.w, mist, x0 + 0.004, win.y0 + win.h, win.c);
  // the tables against the far walls: (where, its wall, which way that is, the seat, the pad of the chairs)
  for (const [i, c, far, dir, n] of [[0, -4.4, ZB, 1, 1], [0, -7.8, ZB, 1, 3], [1, -6.2, ZA, -1, 2]]) {
    const pad = i ? '#6e2630' : '#4d5a45', z = (d) => far - dir * d, ry = dir > 0 ? 0 : PI;
    k.table(c, z(0.5), i ? 2.0 : 1.7, 0.75, walnut); k.wooden(c - 0.45, z(1.13), ry, pad); k.wooden(c + 0.45, z(1.13), ry, pad);
    const lamp = i ? c - 0.82 : c + 0.62;
    k.box(0.16, 0.02, 0.16, BLACK(), lamp, 0.74, z(0.35)); k.cyl(0.012, 0.012, 0.36, CHROME(), lamp, 0.75, z(0.35)); k.cyl(0.05, 0.12, 0.13, shine('#ffd9a0', 0.9), lamp, 1.08, z(0.35));
    k.box(0.24, 0.045, 0.17, paint(i ? '#2f5f8f' : '#a8463a', 0.7), c - 0.5, 0.74, z(0.43), { ry: 0.3 }); k.box(0.22, 0.035, 0.16, paint('#c9a24d', 0.7), c - 0.49, 0.785, z(0.43), { ry: 0.1 });
    k.seat('study' + n, c - 0.45, z(1.13), ry, i ? lab('Heimatgeschichte', 'Local History Room') : lab('Arbeitsraum', 'Study room'), { stand: [0, -dir * 0.75] });
    if (i) { k.picture(2.3, 0.5, c, 1.85, ZA + 0.012, 0, panorama, { px: 200, frame: walnut }); localHistory(k, { x0, x1, c, ZA, walnut }); }
    else if (n === 1) k.picture(1.1, 0.75, c, 1.75, ZB - 0.012, PI, (g, w, hh) => {           // a map of a small town
      g.fillStyle = '#efe4c6'; g.fillRect(0, 0, w, hh);
      g.fillStyle = '#d9c9a0'; g.fillRect(w * 0.05, hh * 0.08, w * 0.9, hh * 0.84); g.strokeStyle = '#8c6b45'; for (let q = 0; q < 6; q++) { g.lineWidth = q === 2 ? 7 : 3; g.beginPath(); g.moveTo(w * 0.05, hh * (0.18 + q * 0.13)); g.lineTo(w * 0.95, hh * (0.15 + q * 0.14)); g.stroke(); g.beginPath(); g.moveTo(w * (0.15 + q * 0.14), hh * 0.08); g.lineTo(w * (0.13 + q * 0.145), hh * 0.92); g.stroke(); } g.fillStyle = '#a8463a'; g.fillRect(w * 0.47, hh * 0.42, w * 0.06, hh * 0.09);
    }, { px: 170, frame: walnut });
    else k.picture(0.9, 0.62, c, 1.75, ZB - 0.012, PI, (g, w, hh) => { g.fillStyle = '#dfe6e2'; g.fillRect(0, 0, w, hh); g.fillStyle = '#6f8f9a'; g.beginPath(); g.ellipse(w * 0.5, hh * 0.95, w * 0.6, hh * 0.35, 0, 0, 7); g.fill(); g.fillStyle = '#e8b45a'; g.beginPath(); g.arc(w * 0.7, hh * 0.3, hh * 0.1, 0, 7); g.fill(); }, { px: 150, frame: walnut });
  }
  // the signs over the doors, on the corridor's side
  k.picture(0.5, 0.14, door, 2.3, C1 - t / 2 - 0.008, PI, sign('Study', '#3c2417', '#f1e4c4', 0.72), { px: 260 });
  k.picture(0.8, 0.14, door, 2.3, C0 + t / 2 + 0.008, 0, sign('Local History', '#3c2417', '#f1e4c4', 0.72), { px: 260 });
  k.skirting('x', ZB, -1, x0, x1, walnut); k.skirting('x', ZA, 1, x0, x1, walnut);
  k.skirting('z', x1, -1, ZA, ZB, walnut, [{ c: W.mid, w: 1.05 }]); k.skirting('z', x0, 1, ZA, ZB, walnut);
  // the doors of the stairs and of the study rooms in the passage, with their signs
  k.casing('z', -1.875, W.mid, 1.05, 2.2, 0.35, walnut);
  k.picture(1.0, 0.2, -1.69, 2.52, W.mid, PI / 2, sign('Study · History', '#3c2417', '#f1e4c4', 0.74), { px: 260 });
  k.picture(1.0, 0.2, 1.79, 2.62, W.mid, -PI / 2, sign('Stairs', '#3c2417', '#f1e4c4', 0.74), { px: 260 });   // (on the glass over the way to them)
  k.place('study', -2.7, W.mid, PI / 2, lab('Arbeitsräume', 'Study rooms')); k.places[0].group = 'rooms';
  k.mx = false;                           // (the reading room is not mirrored)
  return hall(k);                         // the coffee counter, the tall table, the reading table (carnegie-main.js)
}
/** A portrait in oils of a person of the town's past, no one in particular: dark ground, dark coat, a white collar. */
const portrait = (n) => (g, w, h) => {
  const bg = g.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.45, h * 0.75); bg.addColorStop(0, ['#6b5a44', '#4f5a52', '#5c4a3e'][n % 3]); bg.addColorStop(1, '#1e1914'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1c1a1d'; g.beginPath(); g.ellipse(w * 0.5, h * 1.02, w * 0.46, h * 0.36, 0, 0, 7); g.fill();
  g.fillStyle = '#e8e2d4'; g.beginPath(); g.moveTo(w * 0.41, h * 0.67); g.lineTo(w * 0.5, h * 0.8); g.lineTo(w * 0.59, h * 0.67); g.fill();
  g.fillStyle = ['#c9a88a', '#d2b394', '#bf9c80'][n % 3]; g.beginPath(); g.ellipse(w * 0.5, h * 0.47, w * 0.16, h * 0.17, 0, 0, 7); g.fill();
  g.fillStyle = ['#3a2c22', '#8d8a86', '#5a4636'][n % 3]; g.beginPath(); g.ellipse(w * 0.5, h * 0.37, w * 0.17, h * 0.1, 0, PI, 0); g.fill();
};
/** A page of an old newspaper on the screen of the microfilm reader. */
const microfilm = (g, w, h) => {
  g.fillStyle = '#ece6d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b3630'; g.fillRect(w * 0.06, h * 0.06, w * 0.88, h * 0.1); const r = seeded(19);
  for (let col = 0; col < 4; col++) for (let y = 0.22; y < 0.94; y += 0.035) if (r() > 0.08) g.fillRect(w * (0.06 + col * 0.225), h * y, w * (0.19 - r() * 0.04), h * 0.012);
  g.fillStyle = '#8d8578'; g.fillRect(w * 0.29, h * 0.24, w * 0.2, h * 0.22);
};
function localHistory(k, { x0, x1, c, ZA, walnut }) {
  const brass = paint('#b8963e', 0.35, 0.8), grey = paint('#c9cbcb', 0.45), dark = paint('#2c2d30', 0.6);
  // the portraits with their brass plates, and the watercolour of the library, on the far wall beside the panorama
  for (const [x, n] of [[-9.2, 0], [-8.3, 1]]) {
    k.picture(0.42, 0.55, x, 1.78, ZA + 0.014, 0, portrait(n), { px: 160, frame: paint('#8a6a32', 0.35, 0.7) });
    k.picture(0.22, 0.06, x, 1.36, ZA + 0.012, 0, (g, w, h) => { g.fillStyle = '#b8963e'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a3a1c'; g.fillRect(w * 0.15, h * 0.28, w * 0.7, h * 0.14); g.fillRect(w * 0.25, h * 0.6, w * 0.5, h * 0.1); }, { px: 300 });
  }
  k.picture(0.62, 0.45, -3.9, 1.72, ZA + 0.014, 0, libraryWatercolor, { px: 220, frame: paint('#a8874f', 0.4, 0.5) });
  // the walnut lectern in the corner, its desk sloping towards the room
  const lx = x0 + 0.28, lz = ZA + 0.3;
  k.box(0.46, 0.05, 0.4, walnut, lx, 0, lz); k.box(0.34, 0.98, 0.28, walnut, lx, 0.05, lz, { solid: true });
  k.geo(boxGeoUV(0.46, 0.04, 0.44, 1), walnut, lx + 0.02, 1.08, lz, [0, 0, -0.3]); k.box(0.03, 0.04, 0.42, walnut, lx + 0.24, 1.0, lz);
  // the microfilm reader at the east end of the table: the scanner, its screen, film on reels beside it
  const mx = c + 0.62, mz = ZA + 0.35;
  k.box(0.42, 0.15, 0.36, grey, mx, 0.74, mz); k.box(0.36, 0.012, 0.26, dark, mx, 0.89, mz + 0.02); k.box(0.2, 0.03, 0.04, grey, mx, 0.8, mz + 0.19);
  k.box(0.06, 0.2, 0.05, dark, mx, 0.89, mz - 0.14); k.box(0.52, 0.34, 0.035, dark, mx, 1.08, mz - 0.15); k.picture(0.48, 0.3, mx, 1.25, mz - 0.13, 0, microfilm, { px: 300, lit: true });
  for (const dz of [-0.06, 0.08]) k.geo(cylGeo(0.06, 0.06, 0.025, 18), BLACK(), mx - 0.34, 0.755, mz + dz);
  // the walnut bookcase of the choral music library along the wall to the passage, its plate over it
  // (at the back of the room, clear of the way in by the door)
  k.shelves(x1 - 0.22, ZA + 0.75, -PI / 2, 1.0, 2.0, 6, { end: walnut, body: walnut }); k.solid(x1 - 0.22, 0, ZA + 0.75, 0.34, 2.0, 1.05);
  k.picture(1.1, 0.16, x1 - 0.056, 2.3, ZA + 0.75, -PI / 2, sign('Choral Music Library', '#3c2417', '#f1e4c4', 0.66), { px: 260 });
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
    for (const make of [stairs, vestibule, mainFloor, wing, lowerFloor, upperFloor]) {
      const k = make(), g = k.build(world.settings.graphics?.quality === 'mobile'), hold = new THREE.Group(); hold.name = 'storey-of-' + k.name;
      hold.add(g); this.kits[k.name] = k; this.groups[k.name] = hold; this.root.add(hold);
      for (const o of k.moving || []) this.root.add(o);           // (the doors of the side entrance: seen from both sides, always)
      for (const s of k.seats) this.#handle(k, s, [s.size, s.top, s.size], [s.x, k.y + s.top / 2, s.z]);
      for (const u of k.uses) this.#handle(k, u, [u.w, u.h, u.d], [u.x, k.y + u.y + u.h / 2, u.z]);
      for (const c of k.colliders) if (c.max[1] - c.min[1] > 1.9 && !c.open) this.boxes.push(new THREE.Box3(new THREE.Vector3(...c.min), new THREE.Vector3(...c.max)));
    }
    const slab = (x0, x1, z0, z1, y0, y1) => this.boxes.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
    const [a, b] = SIDE < 0 ? [-WELL.x0, WELL.x1] : [-WELL.x1, WELL.x0];     // (the depth beside the stairs, across the passage)
    slab(-WELL.x1, WELL.x1, WELL.z1, 5.5, 5.35, UPPER.y); slab(a, b, WELL.z0, WELL.z1, 5.0, UPPER.y); slab(-HOUSE_X, HOUSE_X, BAY_OUT.z0, 5.9, LOWER.y - 0.2, LOWER.y); slab(a, b, WELL.z0, WELL.z1, -0.4, -0.05);
    this.at = 'main'; this.want = 'main'; this.down = false; this.up = false; this.shy = []; this.w = 1; this.s = 0; this.dark = 0; this.borrowed = null; this.hidden = []; this.last = new THREE.Vector3();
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
        const seat = { id: of.id, obj: g, meta: { seat: of.id, label: of.label, group: of.group || (k.name === 'main' || k.name === 'wing' ? 'rooms' : k.name) }, eye: new THREE.Vector3(of.x, k.y + of.eye, of.z), yaw, pitch: of.pitch, standPos: of.stand ? new THREE.Vector3(of.x + of.stand[0], y + EYE, of.z + of.stand[1]) : new THREE.Vector3(of.x + f[0] * 0.95, y + EYE, of.z + f[1] * 0.95), standYaw: yaw, floor: y, table: null, kind: of.kind, catSpot: null, label: of.label };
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
    // the stair down off the hall inside the front door of 1916 seen, from the hall, from on it or from the meeting room
    // below (all of whose floor sees up it): the hall and the meeting room both shown, the floor below yours only at its foot
    this.down = !out && p.x > DOWN.x0 - 3 && p.x < HOUSE_X && p.z > LOWER_ROOM_Z && p.z < VESTIBULE.front + 0.2 && feet < STEPS.y + 0.5;
    // the stair up from the hall: the hall, and the floor above through the opening at its top; on the stair, this floor
    this.up = !out && ((p.x > -2 && p.x < UP.well.x1 + 0.8 && p.z > UP.za - 1.8 && p.z < VESTIBULE.front + 0.2 && feet > STEPS.y - 0.3 && feet < UPPER.y - 0.3)
      || (feet > UPPER.y - 0.3 && p.x > UP.well.x0 - 3 && p.x < UP.well.x1 + 3 && p.z > UP.well.z0 - 3.5));
    if (out) this.want = 'main';
    else if (upAt(p.x, p.z) != null && feet < UPPER.y - 0.25) this.want = 'main';
    else if (onDown(p.x, p.z) && feet > LOWER.y + 0.55) this.want = 'main';
    else if (feet < LOBBY_Y - 0.45 || (was === 'lower' && feet < LOBBY_Y - 0.25)) this.want = 'lower';      // (a few steps down from the lobby)
    else if (feet > 3.4 || (was === 'upper' && feet > 3.1)) this.want = 'upper';
    else this.want = 'main';
    const sx = SIDE * p.x;                 // (as the stairs are laid out)
    this.well = !out && p.z > WELL.z0 - 0.15 && p.z < WELL.z1 + 0.15 && sx > 0.8;
    // outside by the main door: the lobby is seen through it
    this.porch = p.z > WELL.z0 - 3 && p.z < WELL.z1 + 3 && (out ? sx > WELL.x1 && sx < WELL.x1 + 14 : sx > ARCH_X && feet < 0.6);
    this.kits.stairs.tick?.(dt, this.world.player); this.kits.vestibule.tick?.(dt, this.world.player);
    const jump = this.last.distanceTo(p) > 2.2; this.last.copy(p);
    if (this.want !== this.at) { this.w -= dt / 0.2; if (this.w <= 0 || jump) { this.w = jump ? 1 : 0; this.#go(this.want); this.fresh = jump; } } else this.w = Math.min(1, this.w + dt / 0.25);
    const s = this.at === 'main' ? 0 : 1, d = s || this.well ? 1 : 0, step = dt / 0.35;
    this.s = jump ? s : this.s + Math.max(-step, Math.min(step, s - this.s)); this.dark = jump ? d : this.dark + Math.max(-step, Math.min(step, d - this.dark));
    this.out = out; this.feet = feet;
  }

  /** What this frame shows and how it is lit; afterRender gives everything back. */
  beforeRender(dt) {
    const w = this.world, env = w.env, G = this.groups, hide = (o) => { if (o && o.visible) { this.hidden.push(o); o.visible = false; } };
    G.stairs.visible = (!this.out && (this.well || w.camera.position.z > -22)) || this.porch; G.main.visible = G.wing.visible = !this.deep; G.vestibule.visible = !this.deep || this.down || this.up;
    G.lower.visible = this.at === 'lower' || (this.well && this.feet < 1.2) || this.down; const p = w.camera.position, hall = !this.out && p.z > WELL.z0 - 2 && p.z < WELL.z1 + 3 && Math.abs(p.x) < 3;
    G.upper.visible = this.at === 'upper' || ((this.well || hall) && this.feet > LOBBY_Y - 0.3) || this.up;   // (from the passage and the lobby you look up the stairs)
    if (this.up) {   // (the floor above seen through the opening of the stair up: the roofs dip into it; they still keep the sun out, unseen)
      const cam = env?.sun?.shadow.camera; if (cam && !cam.layers.isEnabled(UNSEEN)) cam.layers.enable(UNSEEN);
      for (const g of env?.scenery?.children || []) if (g.name === 'carnegie') for (const m of g.children) if (m.name === 'roof' && m.layers.isEnabled(0)) { m.layers.set(UNSEEN); this.shy.push(m); }
    }
    if (this.deep) {
      // (from below the stair down off the hall: up it the front doors of 1916, and the sky through them; never the lawns, which lie through this floor)
      for (const c of w.scene.children) if (c !== this.root && c !== this.rig && c !== w.static && c !== w.books.group && c !== w.dynamic && c !== w.cat?.group && c !== w.camera && !c.isLight && !/light/.test(c.name)) {
        if ((this.down || this.up) && c.name === 'sky') continue;
        if ((this.down || this.up) && c.name === 'garden') { for (const g of c.children) if (g.name !== 'carnegie') hide(g); } else hide(c);
      }
      // (your books on this floor, their labels and signs stay; so does what is placed on this floor, the film on the big screen)
      const fy = this.at === 'lower' ? LOWER.y : UPPER.y, here = (c) => { const y = c.userData.placement?.meta?.y; return y != null && y > fy - 0.5 && y < fy + 2.7; };
      for (const c of w.static.children) if (c !== w.shelfGroup && !here(c)) hide(c);
      for (const m of w.books.meshes) if (Math.abs((m.boundingSphere?.center.y ?? 0) - 1 - (this.at === 'lower' ? LOWER.y : UPPER.y)) > 1.8) hide(m);
    }
    else if (this.well) { hide(env?.scenery); hide(env?.rain); }
    // the light: that of the sky gives way to the even one of these rooms
    const b = Math.max(0.4, Math.min(1.6, w.settings.light?.brightness ?? 1)), k = this.s, keep = this.kept = [];
    const turn = (l, v, c, g) => { if (!l) return; keep.push([l, l.intensity, l.color.clone(), l.groundColor?.clone()]); l.intensity += (v - l.intensity) * k; if (c) l.color.lerp(c, k); if (g && l.groundColor) l.groundColor.lerp(g, k); };
    if (env) {
      turn(env.hemi, 1.05 * b, HEMI_SKY, HEMI_GROUND); turn(env.ambient, 0.42 * b, AMBIENT);
      if (env.sun) { keep.push([env.sun, env.sun.intensity, env.sun.color.clone()]); env.sun.intensity *= 1 - this.dark; }
      const day = Math.min(1, (env.daylight ?? 1) * 1.1);
      for (const pane of [this.kits.lower.pane, this.kits.stairs.pane]) if (pane) { pane.emissive.copy(NIGHT).lerp(DAY, day); pane.emissiveIntensity = 0.9; }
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
    for (const m of this.shy) m.layers.set(0);
    this.shy.length = 0;
    for (const [l, v, c, g] of this.kept || []) { l.intensity = v; l.color.copy(c); if (g) l.groundColor.copy(g); }
    this.kept = null;
  }
}
