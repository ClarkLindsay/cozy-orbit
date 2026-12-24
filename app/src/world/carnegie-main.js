// The main floor of the Marion Carnegie Library beyond what both buildings share (carnegie-layout.js): the counter of the
// Carnegie Commons by the east fireplace, a tall table by a column, small tables between the armchairs, a reading table
// and the tall clock of the reading room of 1916; in the wing of 1997 the lay-in ceiling, the circulation desk, the
// table of the public computers and the magazines. Built as kits (carnegie-kit.js), merged into a few meshes.
// From photographs where there are some (the counter with its granite top, sink and chalkboard, the walnut tables and
// chairs, the rows of computers, the tall clock, the walnut ends of the shelves); the rest follows the other floors.
import * as THREE from 'three';
import { Kit, S, paint, shine, CHROME, BLACK, WHITE } from './carnegie-kit.js';
import { sign } from './carnegie-lower.js';
import { DESK, PCS, COLUMNS, FIRE, BACK_BAY, WING_LIGHTS } from './carnegie-layout.js';

const PI = Math.PI, lab = (de, en) => ({ de, en }), NAVY = '#2f3b57';
const plate = (text) => sign(text, '#3c2417', '#f1e4c4', 0.66);

/** A walnut library table: a thick top on an apron and four square legs. */
function libraryTable(k, x, z, w, d, { ry = 0, h = 0.76 } = {}) {
  const wood = S.walnut(), f = k.frame(x, z, ry);
  f.put(w, 0.045, d, wood, 0, h - 0.045, 0);
  f.put(w - 0.24, 0.1, d - 0.2, wood, 0, h - 0.145, 0);
  for (const s of [-1, 1]) for (const o of [-1, 1]) f.put(0.07, h - 0.045, 0.07, wood, s * (w / 2 - 0.12), 0, o * (d / 2 - 0.1));
  k.solid(x, 0, z, w, h, d, ry);
  return k;
}
/** Half a disc standing upright (an arched top), its flat side down, `t` thick, facing along z. */
function arch(k, r, t, mat, x, y, z) { return k.geo(new THREE.CylinderGeometry(r, r, t, 24, 1, false, -PI / 2, PI), mat, x, y, z, [-PI / 2, 0, 0]); }
/** A sign on two thin rods from the ceiling, readable from both sides. */
function hanging(k, text, x, z, { w = 1.6, y = 2.6, top = 4.98, ry = 0 } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const u of [-1, 1]) k.rod([x + c * u * (w / 2 - 0.15), y + 0.2, z - s * u * (w / 2 - 0.15)], [x + c * u * (w / 2 - 0.15), top, z - s * u * (w / 2 - 0.15)], 0.007, CHROME());
  k.box(w + 0.05, 0.4, 0.025, S.walnut(), x, y - 0.2, z, { ry });
  for (const side of [1, -1]) k.picture(w - 0.04, 0.33, x + s * side * 0.014, y, z + c * side * 0.014, ry + (side < 0 ? PI : 0), plate(text), { px: 260 });
}

const chalk = (lines, { big = 0.2 } = {}) => (g, w, h) => {
  g.fillStyle = '#26332c'; g.fillRect(0, 0, w, h);
  lines.forEach((t, i) => { g.fillStyle = i % 2 ? '#f0c94a' : '#f3efe2'; g.font = `${i ? 600 : 700} ${h * (i ? big * 0.62 : big)}px "Segoe Print", "Comic Sans MS", cursive`; g.fillText(t, w / 2, h * (0.2 + i * (0.72 / Math.max(1, lines.length - 1))) * (lines.length > 1 ? 1 : 2.5), w * 0.9); });
};
const clockFace = (g, w, h) => {
  g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill(); g.strokeStyle = '#2a2018'; g.lineWidth = w * 0.06; g.stroke();
  g.fillStyle = '#2a2018'; for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.fillRect(w / 2 + Math.sin(a) * w * 0.37 - 2, h / 2 - Math.cos(a) * h * 0.37 - 2, 4, 4); }
  g.lineWidth = w * 0.035; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w * 0.5, h * 0.24); g.moveTo(w / 2, h / 2); g.lineTo(w * 0.68, h * 0.56); g.stroke();
};
/** The library seen from Market Street, in watercolour: dark brick, the cream entrance bay, green lawn. */
export const libraryWatercolor = (g, w, h) => {
  g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, w, h);
  const wash = (c, x, y, ww, hh) => { g.globalAlpha = 0.75; g.fillStyle = c; g.fillRect(w * x, h * y, w * ww, h * hh); g.globalAlpha = 1; };
  wash('#b9d3dc', 0.04, 0.05, 0.92, 0.45); wash('#7f9a5a', 0.04, 0.72, 0.92, 0.22); wash('#6e3a2c', 0.1, 0.4, 0.8, 0.34);
  g.fillStyle = '#8f4a3a'; g.beginPath(); g.moveTo(w * 0.06, h * 0.41); g.lineTo(w * 0.2, h * 0.28); g.lineTo(w * 0.8, h * 0.28); g.lineTo(w * 0.94, h * 0.41); g.fill();
  g.fillStyle = '#e6d9b2'; g.beginPath(); g.moveTo(w * 0.36, h * 0.42); g.lineTo(w * 0.5, h * 0.27); g.lineTo(w * 0.64, h * 0.42); g.fill(); g.fillRect(w * 0.41, h * 0.42, w * 0.18, h * 0.32);
  g.fillStyle = '#3e4a50'; for (const x of [0.15, 0.23, 0.31, 0.62, 0.7, 0.78]) g.fillRect(w * x, h * 0.46, w * 0.055, h * 0.16); g.fillRect(w * 0.46, h * 0.52, w * 0.08, h * 0.22);
  g.fillStyle = '#d9cfb3'; g.fillRect(w * 0.38, h * 0.74, w * 0.24, h * 0.04);
};

/** The reading room of 1916: what the kit of the main floor adds there (carnegie-storeys.js mainFloor). */
export function hall(k) {
  const walnut = S.walnut(), stone = S.granite(), steel = CHROME(), x1 = 10.3, z0 = -8.05, X = 1.8, Z = -2.55;   // (the Commons: X, Z from where they stood in a smaller room)
  // --- the Carnegie Commons by the fireplace of the east end, on its left as you face it: a back counter on the end wall
  // with the sink and the coffee machine, the counter in front
  k.box(0.6, 0.9, 3.4, walnut, 8.2 + X, 0, -3.45 + Z, { solid: true });
  k.box(0.64, 0.04, 3.44, stone, 8.18 + X, 0.9, -3.45 + Z);
  for (const z of [-4.6, -3.45, -2.3]) k.box(0.02, 0.6, 0.9, walnut, 7.89 + X, 0.16, z + Z);
  k.box(0.34, 0.012, 0.44, steel, 8.14 + X, 0.942, -2.3 + Z);
  k.rod([8.42 + X, 0.94, -2.3 + Z], [8.42 + X, 1.2, -2.3 + Z], 0.013, steel).rod([8.42 + X, 1.2, -2.3 + Z], [8.24 + X, 1.17, -2.3 + Z], 0.01, steel);
  const machine = paint('#8d9294', 0.3, 0.7);
  k.box(0.44, 0.44, 0.66, machine, 8.24 + X, 0.94, -3.2 + Z); k.box(0.02, 0.14, 0.5, BLACK(), 8.01 + X, 1.2, -3.2 + Z); k.box(0.16, 0.02, 0.4, BLACK(), 7.95 + X, 0.96, -3.2 + Z);
  for (const u of [-0.12, 0.12]) k.cyl(0.025, 0.025, 0.06, BLACK(), 7.97 + X, 1.1, -3.2 + Z + u);
  k.cyl(0.07, 0.07, 0.3, BLACK(), 8.26 + X, 0.94, -3.78 + Z); k.cyl(0.09, 0.05, 0.16, paint('#6b4526', 0.5), 8.26 + X, 1.24, -3.78 + Z);
  for (let i = 0; i < 5; i++) k.cyl(0.04, 0.03, 0.08, WHITE(), 8.34 + X - (i % 2) * 0.1, 0.94, -2.75 + Z - i * 0.07);
  for (let i = 0; i < 3; i++) { k.cyl(0.06, 0.06, 0.18, paint(['#6b4526', '#c98b4a', '#e9dcc0'][i], 0.4), 8.3 + X, 0.94, -1.95 + Z - i * 0.15); k.cyl(0.062, 0.062, 0.025, BLACK(), 8.3 + X, 1.12, -1.95 + Z - i * 0.15); }
  const bronze = paint('#4f3d2a', 0.38, 0.65);                       // a little bronze figure on the end of the counter
  k.cyl(0.06, 0.07, 0.04, bronze, 8.32 + X, 0.94, -5.0 + Z).cyl(0.035, 0.05, 0.26, bronze, 8.32 + X, 0.98, -5.0 + Z).cyl(0.028, 0.03, 0.06, bronze, 8.32 + X, 1.24, -5.0 + Z);
  const fx = 7.0 + X, fz = -3.75 + Z, len = 1.7;                     // (its end clear of the fireside chairs)
  k.box(0.55, 1.0, len, walnut, fx, 0, fz, { solid: true });
  k.box(0.66, 0.05, len + 0.1, stone, fx - 0.02, 1.0, fz);
  for (const u of [-0.57, 0, 0.57]) k.box(0.02, 0.62, 0.5, walnut, fx - 0.285, 0.18, fz + u);
  for (const u of [-0.85, -0.28, 0.28, 0.85]) k.box(0.04, 0.96, 0.05, walnut, fx - 0.29, 0, fz + u);
  k.box(0.6, 0.1, len, BLACK(), fx + 0.02, 0, fz);
  k.cyl(0.16, 0.16, 0.012, WHITE(), fx, 1.05, fz - 0.25).cyl(0.025, 0.04, 0.09, WHITE(), fx, 1.062, fz - 0.25);
  for (let i = 0; i < 5; i++) k.cyl(0.035, 0.03, 0.05, paint('#b47b42', 0.9), fx + Math.cos(i * 1.26) * 0.08, 1.152, fz - 0.25 + Math.sin(i * 1.26) * 0.08);
  k.cyl(0.05, 0.05, 0.12, paint('#d6e4e6', 0.15), fx, 1.05, fz + 0.25);     // the tip jar
  k.box(0.28, 0.1, 0.24, BLACK(), fx + 0.06, 1.05, fz - 0.67);              // the cash box
  // the board ("cash only") under the clock between the small windows of the end wall; the menu on the back wall in the
  // corner, the lettering beside it (carnegie.js)
  // (z of the clock, carnegie-layout.js FIRE - 2.85; below the sills of the windows on both sides of it)
  k.picture(0.62, 0.42, x1 - 0.012, 1.62, -2.7 + Z, -PI / 2, chalk(['Cash only']), { px: 220, frame: walnut });
  k.picture(0.75, 0.95, 7.9 + X, 2.05, z0 + 0.012, 0, chalk(['Menu', 'Coffee', 'Latte', 'Hot chocolate', 'Tea', 'Muffins', 'Cookies'], { big: 0.13 }), { px: 220, frame: walnut });
  // tall walnut tables by the columns of the east half (one on the side of the passage, one by the front windows), four
  // tall chairs at each
  for (const [ht, id, de, en] of [[{ x: 3.8, z: COLUMNS[1][1] }, 'commons', 'Hoher Tisch an der Säule', 'Tall table by the column'], [{ x: 3.8, z: COLUMNS[3][1] }, 'hightop', 'Hoher Tisch am Fenster', 'Tall table by the windows']]) {
  const top = 1.0;
  k.box(1.0, 0.045, 0.6, walnut, ht.x, top - 0.045, ht.z); k.box(0.86, 0.08, 0.46, walnut, ht.x, top - 0.125, ht.z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.06, top - 0.045, 0.06, walnut, ht.x + sx * 0.43, 0, ht.z + sz * 0.23);
  for (const sx of [-1, 1]) k.box(0.04, 0.04, 0.4, walnut, ht.x + sx * 0.43, 0.3, ht.z);
  k.solid(ht.x, 0, ht.z, 1.0, top + 0.05, 0.6);
  [[-0.28, 1], [0.28, 1], [-0.28, -1], [0.28, -1]].forEach(([dx, s], i) => {
    const sx = ht.x + dx, sz = ht.z + s * 0.62, ry = s > 0 ? PI : 0;
    k.wooden(sx, sz, ry, NAVY, { seatH: 0.74 }); k.seat(id + (i + 1), sx, sz, ry, lab(de, en), { eye: 1.47, top: 1.25, group: 'hall', stand: [0, s * 0.62] });
  });
  }
  // small square tables between the navy armchairs (placements, carnegie-layout.js): a dark frame, a shelf below
  for (const z of [FIRE - 1.5, FIRE + 1.5]) {
    const x = 5.25, dark = paint('#2a2420', 0.5);
    k.box(0.44, 0.03, 0.44, walnut, x, 0.55, z); k.box(0.4, 0.02, 0.4, dark, x, 0.14, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.03, 0.55, 0.03, dark, x + sx * 0.2, 0, z + sz * 0.2);
    k.solid(x, 0, z, 0.44, 0.58, 0.44);
  }

  // --- the reading table by the windows near the fire ---------------------------------------------------------------
  libraryTable(k, 7.6, 3.65, 1.5, 0.8);
  for (const [x, z, ry, n] of [[7.2, 2.95, 0, 1], [8.0, 2.95, 0, 2], [7.2, 4.35, PI, 3], [8.0, 4.35, PI, 4]]) { k.wooden(x, z, ry, NAVY); k.seat('hallread' + n, x, z, ry, lab('Lesetisch am Fenster · Stuhl ' + n, 'Table by the windows · chair ' + n), { group: 'hall', stand: [0, ry ? 0.5 : -0.6] }); }

  // --- the tall clock beside the way to the wing ------------------------------------------------------------------------
  { const x = -2.48, z = z0 + 0.2, f = k.frame(x, z, 0), brass = paint('#b08c4a', 0.35, 0.7);
    f.put(0.56, 0.1, 0.36, walnut, 0, 0, 0); f.put(0.5, 0.72, 0.32, walnut, 0, 0.1, 0); f.put(0.56, 0.05, 0.36, walnut, 0, 0.82, 0);
    f.put(0.42, 0.8, 0.27, walnut, 0, 0.87, 0); f.put(0.54, 0.06, 0.35, walnut, 0, 1.67, 0); f.put(0.48, 0.5, 0.32, walnut, 0, 1.73, 0); f.put(0.54, 0.06, 0.36, walnut, 0, 2.23, 0);
    arch(k, 0.22, 0.3, walnut, x, 2.29, z); for (const u of [-0.22, 0, 0.22]) k.cyl(0.02, 0.03, 0.1, brass, x + u, u ? 2.29 : 2.51, z + 0.05);
    k.picture(0.2, 0.52, x, 1.27, z + 0.137, 0, (g, w, h) => { g.fillStyle = '#1d1712'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b08c4a'; g.lineWidth = w * 0.05; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h * 0.74); g.stroke(); g.fillStyle = '#c9a24d'; g.beginPath(); g.arc(w / 2, h * 0.8, w * 0.26, 0, 7); g.fill(); }, { px: 220 });
    k.picture(0.34, 0.34, x, 1.98, z + 0.162, 0, clockFace, { px: 260, round: true });
    k.solid(x, 0, z, 0.56, 2.5, 0.36); }
  k.place('commons', 7.0, -3.0, -0.64, lab('Carnegie Commons', 'Carnegie Commons')); k.places[k.places.length - 1].group = 'hall';
  k.place('stacks', -2.2, -2.555, PI / 2, lab('Regale im Lesesaal', 'Stacks of the reading room')); k.places[k.places.length - 1].group = 'hall';
  return k;
}

/** The wing of 1997 on the main floor, its own kit: seen from everywhere on this floor. */
export function wing() {
  const k = new Kit('wing', 0), walnut = S.walnut(), H = 5.0;
  // --- a lay-in ceiling with flat lights in a grid; the seven that light the room are placements (dressCarnegieRoom) ---
  k.floor([-10.3, 10.3, -30.9, -18.05], S.panels(), H - 0.012, true); k.floor([-BACK_BAY.x, BACK_BAY.x, BACK_BAY.z0, -30.9], S.panels(), H - 0.012, true);
  const lit = new Set(WING_LIGHTS.map(([x, z]) => `${x}:${z}`));
  for (const x of [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4]) for (const z of [-19.45, -22.25, -25.05, -27.85, ...(Math.abs(x) < 4 ? [-32.35] : [])]) {
    if (lit.has(`${x}:${z}`)) continue;
    k.box(1.26, 0.03, 0.65, paint('#f2f0ea', 0.6), x, H - 0.035, z); k.box(1.16, 0.012, 0.55, shine('#fff6e4', 1.15), x, H - 0.047, z);
  }

  // --- the circulation desk of the main floor: books are given back here (E on the desk) --------------------------------
  { const { x0, x1, z } = DESK, cx = (x0 + x1) / 2, len = x1 - x0, top = paint('#e9e4da', 0.35);
    k.box(len, 1.0, 0.6, walnut, cx, 0, z, { solid: true }); k.box(len + 0.06, 0.05, 0.72, top, cx, 1.0, z);
    for (let i = 0; i < 4; i++) k.box(len / 4 - 0.14, 0.62, 0.02, walnut, x0 + (i + 0.5) * len / 4, 0.18, z - 0.31);
    for (let i = 0; i <= 4; i++) k.box(0.05, 0.96, 0.04, walnut, x0 + i * len / 4, 0, z - 0.315);
    k.box(len, 0.1, 0.56, BLACK(), cx, 0, z + 0.02);
    for (const x of [4.95, 6.3]) { k.computer(x, 1.05, z + 0.1, 0); k.shell(x, z + 0.78, PI, NAVY, { seatH: 0.72 }); }
    k.box(0.09, 0.13, 0.12, BLACK(), 5.62, 1.05, z + 0.05).box(0.18, 0.12, 0.22, paint('#3a3d40', 0.5), 5.85, 1.05, z + 0.12);
    [['#6e2f2a', 0.04], ['#2f4a5e', 0.035], ['#c9a24d', 0.05], ['#49583a', 0.03]].reduce((y, [c, t]) => { k.box(0.17, t, 0.24, paint(c, 0.7), 6.75, y, z - 0.1, { ry: y * 3 }); return y + t; }, 1.05);
    hanging(k, 'Circulation', cx + 0.6, z);
    k.use('return', cx, 0, z - 0.05, len + 0.1, 1.15, 0.85, lab('Ausleihe (Rückgabe)', 'Circulation desk (returns)'));
    k.place('desk', cx + 0.6, z - 0.85, PI, lab('Ausleihe', 'Circulation desk')); k.places[0].group = 'entrance'; }
  // --- new books on the table opposite (a placement), under their sign ------------------------------------------------
  hanging(k, 'New Books', -5.6, -19.65);

  // --- the public computers: a long table in the middle aisle; the first two are placements ----------------------------
  libraryTable(k, 0, PCS.z, PCS.w, PCS.d, { h: PCS.h });
  for (const x of [-1.65, -0.55, 0.55, 1.65]) { k.wooden(x, PCS.z + 0.68, PI, NAVY); k.box(0.19, 0.42, 0.44, BLACK(), x + 0.32, 0, PCS.z - 0.06); }
  for (const x of [-1.65, 1.65]) { k.computer(x, PCS.h, PCS.z - 0.05, 0); k.use('computer', x, PCS.h, PCS.z - 0.05, 0.6, 0.5, 0.4, lab('Computer (Hauptgeschoss)', 'Computer (main floor)')); }
  hanging(k, 'Public Computers', 0, PCS.z - 0.1, { w: 2.0, y: 2.75 });
  k.place('computers', 0, PCS.z + 2.1, 0, lab('Computer', 'Public computers')); k.places[k.places.length - 1].group = 'rooms';

  // --- the magazines on the back wall right of the big window --------------------------------------------------------
  { const x = 7.7, z = -30.9, w = 2.6, d = 0.42, tiers = 4;
    k.box(w, 1.5, 0.04, walnut, x, 0, z + 0.02); for (const s of [-1, 1]) k.box(0.05, 1.55, d, walnut, x + s * (w / 2 + 0.025), 0, z + d / 2);
    k.box(w, 0.08, d - 0.02, walnut, x, 0, z + d / 2); k.box(w + 0.1, 0.04, d + 0.04, walnut, x, 1.55, z + d / 2);
    const r = (n) => { let s = n * 7 + 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    for (let t = 0; t < tiers; t++) {
      const y = 0.18 + t * 0.34, rnd = r(t);
      k.box(w, 0.025, 0.2, walnut, x, y, z + 0.28); k.box(w, 0.05, 0.02, walnut, x, y + 0.02, z + 0.38);
      k.picture(w - 0.06, 0.29, x, y + 0.17, z + 0.3, 0, (g, W, Hh) => {
        g.fillStyle = '#e8e1cf'; g.fillRect(0, 0, W, Hh); const n = 9, cw = W / n;
        for (let i = 0; i < n; i++) { const c = ['#a33c30', '#2f5f8f', '#e8b45a', '#3f7073', '#6b4f8a', '#e36f4b', '#2c2c30', '#7f9a5a', '#c9973f'][(i + t * 4) % 9];
          g.fillStyle = c; g.fillRect(i * cw + cw * 0.08, Hh * 0.04, cw * 0.84, Hh * 0.96); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(i * cw + cw * 0.16, Hh * 0.1, cw * 0.68, Hh * 0.1);
          g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.3})`; g.fillRect(i * cw + cw * 0.2, Hh * (0.35 + rnd() * 0.2), cw * 0.6, Hh * 0.35); }
      }, { px: 200 });
    }
    k.solid(x, 0, z + d / 2, w + 0.1, 1.55, d);
    k.picture(1.3, 0.28, x, 1.95, z + 0.012, 0, plate('Magazines'), { px: 260 }); }
  // --- what is on in town, on a board by the way in --------------------------------------------------------------------
  // (under the end window of the wing: its frame stays below the window's sill at 2.0)
  k.picture(1.6, 1.05, -10.288, 1.33, -19.8, PI / 2, (g, w, h) => {
    g.fillStyle = '#b48a58'; g.fillRect(0, 0, w, h); const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(29);
    g.fillStyle = '#3c2417'; g.font = `700 ${h * 0.1}px "Cormorant Garamond", Georgia, serif`; g.fillText('Community Events', w / 2, h * 0.1);
    for (let i = 0; i < 9; i++) { const x = (i % 3) * w / 3 + w * 0.04 + rnd() * w * 0.03, y = h * 0.2 + Math.floor(i / 3) * h * 0.26, fw = w * 0.24, fh = h * 0.22;
      g.fillStyle = ['#f4efe2', '#f0c94a', '#cfe3e6', '#f3d6c9', '#e6efd8'][i % 5]; g.fillRect(x, y, fw, fh); g.fillStyle = 'rgba(60,40,30,.55)'; g.fillRect(x + fw * 0.1, y + fh * 0.12, fw * 0.8, fh * 0.14);
      for (let l = 0; l < 3; l++) g.fillRect(x + fw * 0.1, y + fh * (0.42 + l * 0.15), fw * (0.5 + rnd() * 0.3), fh * 0.05); g.fillStyle = '#a33c30'; g.beginPath(); g.arc(x + fw / 2, y + 4, 4, 0, 7); g.fill(); }
  }, { px: 200, frame: walnut });
  return k;
}
