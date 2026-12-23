// The second floor of the Marion Carnegie Library (carnegie-storeys.js): one room under the roof, an attic until it
// became the Young Adult Department. After photographs of it: the round orange desk before a wall of pressed metal with an
// aquarium, orange columns with rings, walls in turquoise and green, the lounge, the computers, the café with its black
// board walls, black moon chairs, white paper lanterns, magazines face out. Where each corner lies is a guess, and the
// room is a little higher than the roof outside would allow.
import * as THREE from 'three';
import { cylGeo, sphereGeo, torusGeo, seeded } from './geo.js';
import { Kit, S, paint, shine, CHROME, BLACK, WHITE } from './carnegie-kit.js';
import { SIDE, UP, UPPER, WELL } from './carnegie-lot.js';

const H = UPPER.h, PI = Math.PI;
const lab = (de, en) => ({ de, en }), both = (m) => { m.side = THREE.DoubleSide; return m; };
const blob = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

/** The department's sign with a friendly creature of our own. */
const logo = (g, w, h) => {
  g.fillStyle = '#d9822f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f1e2'; g.font = `italic 700 ${h * 0.2}px Georgia, serif`; g.fillText('Young Adults', w / 2, h * 0.14, w * 0.94); g.font = `600 ${h * 0.09}px Arial, sans-serif`; g.fillText('DEPARTMENT', w / 2, h * 0.29);
  g.beginPath(); g.ellipse(w / 2, h * 0.64, h * 0.15, h * 0.22, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.fillRect(w / 2 + s * h * 0.08 - h * 0.04, h * 0.8, h * 0.08, h * 0.15); g.beginPath(); g.ellipse(w / 2 + s * h * 0.18, h * 0.62, h * 0.045, h * 0.17, s * 0.35, 0, 7); g.fill(); blob(g, w / 2 + s * h * 0.055, h * 0.56, h * 0.022, '#d9822f'); }
  g.fillStyle = '#d9822f'; g.fillRect(w / 2 - h * 0.06, h * 0.66, h * 0.12, h * 0.018);
};
const reef = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2f8fb0'); s.addColorStop(1, '#0c3346'); g.fillStyle = s; g.fillRect(0, 0, w, h); const r = seeded(6);
  g.fillStyle = '#b79a6a'; g.fillRect(0, h * 0.9, w, h * 0.1); for (let i = 0; i < 16; i++) { g.strokeStyle = ['#3f8a4a', '#6fae4a', '#b04a6a'][i % 3]; g.lineWidth = 5; const x = r() * w; g.beginPath(); g.moveTo(x, h * 0.92); g.quadraticCurveTo(x + 16, h * 0.7, x - 8 + r() * 16, h * (0.35 + r() * 0.35)); g.stroke(); }
  for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.15 + r() * 0.6), c = ['#f08a2e', '#f3d04a', '#e8e8f0'][i % 3], k = i % 2 ? 1 : -1; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, h * 0.06, h * 0.032, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + k * h * 0.04, y); g.lineTo(x + k * h * 0.1, y - h * 0.035); g.lineTo(x + k * h * 0.1, y + h * 0.035); g.fill(); }
};
/** Chalk drawings on black. */
const chalk = (words) => (g, w, h) => {
  g.fillStyle = '#26282a'; g.fillRect(0, 0, w, h); const r = seeded(w + words.length);
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, k = 20 + r() * 80, a = g.createRadialGradient(x, y, 0, x, y, k); a.addColorStop(0, 'rgba(200,205,205,.08)'); a.addColorStop(1, 'rgba(200,205,205,0)'); g.fillStyle = a; g.fillRect(x - k, y - k, 2 * k, 2 * k); }
  const cols = ['#f3f1e8', '#f0c94a', '#7fc4d8', '#e88aa8', '#9fd08a'];
  words.forEach(([t, x, y, s, a], i) => { g.save(); g.translate(w * x, h * y); g.rotate(a || 0); g.fillStyle = cols[i % 5]; g.globalAlpha = 0.85; g.font = `700 ${h * s}px "Segoe Print", "Comic Sans MS", cursive`; g.fillText(t, 0, 0); g.restore(); });
  g.lineWidth = 3; g.globalAlpha = 0.8; for (let i = 0; i < 12; i++) { const x = r() * w, y = h * (0.08 + r() * 0.75), k = h * (0.03 + r() * 0.04); g.strokeStyle = cols[i % 5]; g.beginPath(); if (i % 3 === 0) for (let j = 0; j <= 10; j++) { const q = j % 2 ? k * 0.45 : k, a = j * PI / 5 - PI / 2; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } else if (i % 3 === 1) for (let a = 0; a < 16; a += 0.3) g.lineTo(x + Math.cos(a) * a * k * 0.07, y + Math.sin(a) * a * k * 0.07); else { g.moveTo(x, y + k); g.bezierCurveTo(x - k * 2, y - k * 0.3, x - k * 0.7, y - k * 1.4, x, y - k * 0.4); g.bezierCurveTo(x + k * 0.7, y - k * 1.4, x + k * 2, y - k * 0.3, x, y + k); } g.stroke(); }
  g.globalAlpha = 1;
};
const poster = (i) => (g, w, h) => {
  const [a, b, c] = [['#2b3a55', '#e8743b', '#f3e6c4'], ['#7a2f3a', '#f0c94a', '#f7efe0'], ['#234a3f', '#9fd08a', '#f3f1e2'], ['#3a2a55', '#e88aa8', '#f0e6f6'], ['#1c1c22', '#7fc4d8', '#f3f3f3'], ['#8a4a22', '#f3d9a0', '#fff6e2']][i % 6];
  g.fillStyle = a; g.fillRect(0, 0, w, h); if (i % 3 === 0) { blob(g, w / 2, h * 0.42, w * 0.3, b); g.fillStyle = a; g.fillRect(w * 0.2, h * 0.42, w * 0.6, 5); } else if (i % 3 === 1) for (let k = 0; k < 6; k++) { g.fillStyle = b; g.fillRect(w * (0.12 + k * 0.13), h * (0.2 + (k % 3) * 0.08), w * 0.08, h * 0.42); } else { g.fillStyle = b; g.beginPath(); g.moveTo(w * 0.5, h * 0.12); g.lineTo(w * 0.85, h * 0.62); g.lineTo(w * 0.15, h * 0.62); g.fill(); }
  g.fillStyle = c; g.font = `700 ${h * 0.12}px Georgia, serif`; g.fillText(['READ', 'MANGA', 'WRITE', 'DREAM', 'PLAY', 'STORIES'][i % 6], w / 2, h * 0.83, w * 0.9);
};
const machine = (kind) => (g, w, h) => {
  g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h);
  if (kind) { const s = g.createLinearGradient(0, h * 0.24, w, 0); s.addColorStop(0, '#d9402f'); s.addColorStop(0.5, '#f3f3f0'); s.addColorStop(1, '#2f5fb0'); g.fillStyle = s; g.beginPath(); g.moveTo(0, h * 0.24); g.lineTo(w, h * 0.1); g.lineTo(w, h * 0.13); g.lineTo(0, h * 0.28); g.fill(); g.fillStyle = '#f7f5ee'; g.font = `600 ${h * 0.055}px Arial, sans-serif`; g.fillText('COLD', w * 0.28, h * 0.08); g.fillText('DRINKS', w * 0.66, h * 0.24); } else { g.fillStyle = '#dfe6e6'; g.fillRect(w * 0.07, h * 0.06, w * 0.66, h * 0.68); }
  const c = ['#d9402f', '#2f7fc0', '#5aa85a', '#f0b429', '#8c4fae', '#e8743b'];
  for (let r = 0; r < (kind ? 3 : 6); r++) for (let i = 0; i < 6; i++) { g.fillStyle = c[(i * 2 + r) % 6]; if (kind) { g.fillRect(w * (0.1 + i * 0.11), h * (0.33 + r * 0.14), w * 0.06, h * 0.1); g.fillRect(w * (0.115 + i * 0.11), h * (0.315 + r * 0.14), w * 0.03, h * 0.02); } else g.fillRect(w * (0.1 + i * 0.105), h * (0.08 + r * 0.112), w * 0.08, h * 0.075); }
  g.fillStyle = '#8d9294'; g.fillRect(w * 0.8, h * 0.3, w * 0.13, h * 0.16); g.fillStyle = '#7fe0a0'; g.fillRect(w * 0.82, h * 0.26, w * 0.09, h * 0.025); g.fillStyle = '#333'; g.fillRect(w * 0.15, h * 0.82, w * 0.5, h * 0.08);
};

export function upperFloor() {
  const k = new Kit('upper', UPPER.y, { mirror: SIDE < 0 });      // (laid out round the head of the stairs: mirrored with them)
  k.h = H;
  const base = BLACK(), walnut = S.walnut(), orange = both(paint('#d9822f', 0.65)), turq = paint('#1f7f8a'), green = paint('#5f9a45'), blue = paint('#3f86ad'), white = paint('#e4e2dc'), dark = paint('#2c2d30', 0.7), top = paint('#77797a', 0.45);
  const X = UPPER.x, N = WELL.z0, F = 5.5, T = 0.25, lounge = paint('#17171a', 0.95);

  // --- the shell: carpet, white ceiling with the slopes of the roof along its edges, coloured walls --------------------------
  // (open over the stair up from the hall inside the front door of 1916: UP; laid out mirrored, so its x the other way round)
  const ua = -UP.well.x1, ub = -UP.well.x0, uz = UP.well.z0, carpet = S.carpet();
  for (const r of [[-X, ua, WELL.z1, F], [ua, ub, WELL.z1, uz], [ub, X, WELL.z1, F]]) {   // (the pattern running on over them as over one floor)
    const w = r[1] - r[0], d = r[3] - r[2], g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w + r[0] + X, uv.getY(i) * d + F - r[3]);
    k.geo(g, carpet, (r[0] + r[1]) / 2, 0, (r[2] + r[3]) / 2, [-Math.PI / 2, 0, 0]);
  }
  k.floor([-X, WELL.x0, N, WELL.z1], carpet); k.floor([3.4, X, 0.5, F], S.checker(), 0.006);
  k.floor([-X, X, WELL.z1, F], white, H, true); k.floor([-X, WELL.x0, N, WELL.z1], white, H, true);
  k.wall('x', F + T / 2, -X - T, 3.4, H, T, turq); k.wall('x', F + T / 2, 3.4, X + T, H, T, S.chalk());
  k.wall('z', -X - T / 2, N, F, H, T, turq); k.wall('z', X + T / 2, WELL.z1, 0.5, H, T, green); k.wall('z', X + T / 2, 0.5, F, H, T, S.chalk());
  k.wall('x', N - T / 2, -X - T, WELL.x1 + T, H, T, [turq, turq]);
  // (the stairs lie open to this floor, behind guards along its edge: carnegie-stairs.js)
  k.wall('z', WELL.x1 + T / 2, N, WELL.z1, H, T, white);
  // (the slopes: over the front and along the west side)
  k.geo(new THREE.BoxGeometry(2 * X, 0.9, 0.02), white, 0, H - 0.3, F - 0.3, [-0.6, 0, 0]); k.geo(new THREE.BoxGeometry(0.02, 0.9, F - N), white, -X + 0.3, H - 0.3, (F + N) / 2, [0, 0, -0.6]);
  k.skirting('x', F, -1, -X, X, base, [{ c: (ua + ub) / 2, w: ub - ua }]); k.skirting('z', -X, 1, N, F, base); k.skirting('z', X, -1, WELL.z1 + 0.2, F, base); k.skirting('x', N, 1, -X, 0.25, base);

  // a rail round the opening of the stair up: walnut on slim bronze balusters, open where the stair comes up
  {
    const bronze = paint('#8a6a48', 0.45, 0.55), z1 = UP.zl, guard = (a, b) => {
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.11));
      for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; k.rod([x, 0.06, z], [x, 0.92, z], 0.011, bronze); }
      k.rod([a[0], 0.95, a[1]], [b[0], 0.95, b[1]], 0.032, walnut); k.rod([a[0], 0.04, a[1]], [b[0], 0.04, b[1]], 0.03, walnut);
      k.solid((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + 0.08, 1.0, Math.abs(b[1] - a[1]) + 0.08);
    };
    guard([ua, uz], [ub, uz]); guard([ub, uz], [ub, z1]); guard([ua, uz], [ua, F]);
  }

  // --- lamps ------------------------------------------------------------------------------------------------------------------
  for (const [x, z] of [[-6.8, -13.6], [-3, -13.6], [-0.2, -12.4], [-6.8, -8.4], [-3.6, -8.4], [-0.4, -8.4], [3.4, -8.0], [6.6, -8.0], [-6.6, -3.2], [-3.2, -1.4], [-1.2, -4.2], [1.8, -4.2], [-6.8, 0.6], [-5.2, 3.6], [-1.4, 3.2], [1.7, 3.2], [4.9, 1.9], [7.3, 1.9], [6.1, 4.3], [4.5, -2.4], [6.9, -4.2]]) k.panel(x, z, H, { deep: 0.1 });
  k.spot(0.2, -3.4, { k: 10 }).spot(-5.8, 2.6, { k: 11 }).spot(6.0, 2.6, { k: 10 }).spot(-5.4, -3.2, { k: 9 }).spot(-4.6, -13.4, { k: 9 }).spot(0, 3.2, { k: 8 }).spot(6.6, -3.0, { k: 7, reach: 9 }).spot(3.2, -13.05, { k: 6, reach: 9 }).spot(-3.4, -8.2, { k: 9 }).spot(5.6, -8.0, { k: 7, reach: 9 });
  const glow = shine('#f2c23a', 0.9);                    // yellow glass, long like lemons
  for (const [x, z, y] of [[-0.65, -3.15, 1.75], [0.95, -3.15, 1.75], [-1.65, -2.4, 1.85], [1.95, -2.4, 1.85], [5.1, 2.0, 1.85], [6.1, 3.9, 1.85]]) { k.rod([x, y + 0.2, z], [x, H, z], 0.004, BLACK()); k.geo(sphereGeo(0.07, 14), glow, x, y + 0.1, z, [0, 0, 0], [1, 1.5, 1]); k.cyl(0.03, 0.03, 0.03, CHROME(), x, y + 0.19, z); }

  // --- the wall of pressed metal with the aquarium, and the round desk before it ---------------------------------------------------
  const mz = 0.7, niche = { c: 0.15, w: 1.9, h: 1.45, y: 0.12 };
  k.wall('x', mz, -2.8, 3.1, H, 0.3, [green, S.metalBrick()], [niche]);
  k.box(niche.w, niche.h, 0.03, blue, niche.c, niche.y, mz + 0.1); k.box(niche.w, niche.h, 0.02, green, niche.c, niche.y, mz + 0.14); k.box(1.05, 0.62, 0.24, BLACK(), niche.c, niche.y, mz - 0.02); k.box(1.05, 0.05, 0.26, BLACK(), niche.c, 1.24, mz - 0.03);
  k.picture(1.0, 0.5, niche.c, 0.99, mz - 0.145, PI, reef, { px: 300, lit: true });
  for (const s of [-1, 1]) { k.box(0.05, niche.h, 0.3, paint('#2b5f86'), niche.c + s * (niche.w / 2 - 0.3), niche.y, mz); for (let i = 0; i < 4; i++) k.picture(0.2, 0.27, niche.c + s * (niche.w / 2 - 0.15), 0.35 + i * 0.33, mz - 0.03, PI, poster(i + (s > 0 ? 3 : 1)), { px: 170 }); }
  k.picture(0.5, 0.66, niche.c, 2.02, mz - 0.165, PI, (g, w, h) => { g.fillStyle = '#7d2f27'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7efe0'; ['QUIET', 'IS', 'OPTIONAL', 'UP HERE'].forEach((t, i) => { g.font = `700 ${h * (i === 1 ? 0.08 : 0.14)}px Georgia, serif`; g.fillText(t, w / 2, h * (0.24 + i * 0.18), w * 0.86); }); }, { px: 260, frame: BLACK() });
  for (const [i, x, y, s] of [[0, -2.4, 1.9, 1], [1, -2.05, 1.5, 0.8], [2, -1.65, 1.98, 0.9], [3, -1.35, 1.35, 0.75], [4, -2.45, 1.25, 0.8], [5, 1.55, 1.95, 0.9], [2, 1.85, 1.45, 0.8], [0, 2.2, 2.0, 0.75], [4, 2.55, 1.6, 1], [3, 2.75, 1.15, 0.75]]) k.picture(0.24 * s, 0.32 * s, x, y, mz - 0.165, PI, poster(i), { px: 230, frame: BLACK() });
  { // an arc of the circle round (0.15, −0.6), its front towards the stairs
    const cx = 0.15, cz = -0.75, R = 2.35, arc = (r, h, y, a, b, m) => { const g = new THREE.CylinderGeometry(r, r, h, Math.max(3, Math.round((b - a) * 14)), 1, true, PI + a, b - a); k.geo(g, m, cx, y + h / 2, cz); };
    const ring = (r0, r1, a, b, y, m) => { const s = new THREE.Shape(), n = 24; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; s[i ? 'lineTo' : 'moveTo'](Math.sin(t) * r1, Math.cos(t) * r1); } for (let i = n; i >= 0; i--) { const t = a + (b - a) * i / n; s.lineTo(Math.sin(t) * r0, Math.cos(t) * r0); } k.geo(new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false, curveSegments: 1 }), m, cx, y, cz, [-PI / 2, 0, 0]); };
    const perforated = both(paint('#9ea1a2', 0.35, 0.7));
    arc(R, 1.02, 0.08, -0.72, -0.21, orange); arc(R, 0.7, 0.08, -0.21, 0.21, orange); arc(R, 1.02, 0.08, 0.21, 0.72, orange); arc(R, 1.02, 0.08, -1.25, -0.72, perforated); arc(R, 1.02, 0.08, 0.72, 1.25, perforated); arc(R + 0.01, 0.09, 0, -1.25, 1.25, dark);
    for (const [a, b] of [[-1.27, -0.2], [0.2, 1.27]]) ring(R - 0.42, R + 0.07, a, b, 1.1, top); ring(R - 0.62, R + 0.1, -0.22, 0.22, 0.77, top); ring(R - 0.85, R - 0.05, -1.2, 1.2, 0.7, paint('#8d8f90', 0.6));
    for (const s of [-1, 1]) { const f = k.frame(cx + s * Math.sin(1.25) * (R - 0.2), cz - Math.cos(1.25) * (R - 0.2), 0); f.put(0.42, 1.1, 0.05, dark, 0, 0, 0); for (const a of [0.21]) k.box(0.03, 0.34, 0.4, dark, cx + s * Math.sin(a) * (R - 0.2), 0.77, cz - Math.cos(a) * (R - 0.2)); }
    k.picture(0.85, 0.62, cx, 0.42, cz - R - 0.012, PI, logo, { px: 330 });
    for (let i = -4; i <= 4; i++) { const a = i * 0.29; k.solid(cx + Math.sin(a) * (R - 0.2), 0, cz - Math.cos(a) * (R - 0.2), 0.62, 1.1, 0.5); }
    k.computer(cx - 1.3, 0.75, cz - 1.45, 0.75); k.computer(cx + 1.3, 0.75, cz - 1.45, -0.75); k.shell(cx, cz - 0.8, PI, '#3a3d40', { leg: BLACK() });
    k.geo(sphereGeo(0.09, 16), WHITE(), cx - 0.72, 1.24, cz - 2.08); // the globe on the counter
    k.box(0.34, 0.12, 0.26, WHITE(), cx + 1.25, 1.145, cz - 1.75, { ry: -0.6 });
  }

  // --- columns ---------------------------------------------------------------------------------------------------------------
  for (const [x, z] of [[-3.3, -3.6], [3.55, -1.3], [-3.3, 1.0]]) {
    k.geo(cylGeo(0.3, 0.3, H, 6), orange, x, H / 2, z); k.solid(x, 0, z, 0.5, H, 0.5); k.geo(cylGeo(0.32, 0.32, 0.1, 6), base, x, 0.05, z);
    [[0.4, 1.9, 0], [1.5, 1.45, 1], [2.6, 1.75, 0], [3.7, 1.2, 1], [4.7, 1.95, 1], [5.8, 1.5, 0]].forEach(([a, y, c]) => { const n = Math.floor(a / (PI / 3)) * PI / 3 + PI / 6; k.geo(torusGeo(0.1, 0.011, 6, 28, PI * 2), c ? BLACK() : top, x + Math.sin(n) * 0.262, y, z + Math.cos(n) * 0.262, [0, n, 0.5, 'YXZ'], [0.7, 1.25, 1]); });
  }

  // --- the stacks beside the stairs ----------------------------------------------------------------------------------------------
  for (const x of [-7.0, -4.0]) k.shelves(x, N + 0.2, 0, 2.8, 1.9, 5, { end: walnut }); k.shelves(-1.05, N + 0.2, 0, 2.6, 1.9, 5, { end: walnut });
  for (const i of [0, 1]) k.stack('upper', i, top);
  k.shelves(-X + 0.2, -13.3, PI / 2, 2.6, 1.9, 5, { end: walnut });

  // --- the computers under the turquoise wall ---------------------------------------------------------------------------------------
  for (const z of [-3.9, -2.4, -0.9]) { k.table(-X + 0.42, z, 1.25, 0.7, BLACK(), { ry: PI / 2 }); k.computer(-X + 0.32, 0.74, z, PI / 2); k.shell(-X + 1.15, z, -PI / 2, '#d9742f'); k.box(0.42, 0.42, 0.18, BLACK(), -X + 0.3, 0, z + 0.45); k.use('computer', -X + 0.3, 0.74, z, 0.3, 0.5, 0.6, lab('Computer (Jugendabteilung)', 'Computer (Young Adults)')); }

  // --- the lounge: a big screen, round black moon chairs, a swirling rug --------------------------------------------------------------
  k.picture(3.6, 2.4, -5.6, 0.012, 3.2, 0, (g, w, h) => { g.fillStyle = '#7d1f26'; g.fillRect(0, 0, w, h); const c = ['#e6d2a8', '#1f1a1a', '#b5532f', '#cdb88a', '#3a2320']; for (let i = 0; i < 15; i++) { g.strokeStyle = c[i % 5]; g.lineWidth = 9 + (i % 4) * 8; g.beginPath(); g.moveTo(w * (i / 15 - 0.1), h * 1.1); g.bezierCurveTo(w * (i / 15 + 0.35), h * 0.7, w * (i / 15 - 0.3), h * 0.35, w * (i / 15 + 0.15), -h * 0.1); g.stroke(); } for (const [x, y] of [[0.22, 0.3], [0.62, 0.6], [0.82, 0.24]]) { blob(g, w * x, h * y, h * 0.13, '#e6d2a8'); blob(g, w * x, h * y, h * 0.09, '#1f1a1a'); blob(g, w * x, h * y, h * 0.05, '#b5532f'); } }, { px: 120, flat: true });
  k.box(1.9, 0.5, 0.42, dark, -5.6, 0, F - 0.3, { solid: true }); k.box(0.36, 0.08, 0.28, BLACK(), -6.1, 0.5, F - 0.3); k.box(0.24, 0.06, 0.24, WHITE(), -5.2, 0.5, F - 0.3);
  k.picture(1.55, 0.88, -5.6, 1.35, F - 0.05, PI, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#5fa8e0'); s.addColorStop(1, '#cfe9f4'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#6fae4a'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = '#8a5a34'; g.fillRect(0, h * 0.86, w, h * 0.14); for (const [x, y] of [[0.3, 0.55], [0.38, 0.55], [0.46, 0.55], [0.72, 0.4]]) { g.fillStyle = '#d9822f'; g.fillRect(w * x, h * y, w * 0.07, h * 0.1); } blob(g, w * 0.55, h * 0.73, h * 0.06, '#c23b2e'); g.fillStyle = '#2f5fb0'; g.fillRect(w * 0.525, h * 0.74, w * 0.05, h * 0.07); for (const x of [0.12, 0.6]) blob(g, w * x, h * 0.2, h * 0.07, '#fff'); g.fillStyle = '#fff'; g.font = `700 ${h * 0.08}px monospace`; g.fillText('SCORE 004200', w * 0.78, h * 0.08); }, { px: 240, lit: true, frame: BLACK() });
  // (the films of the media library show on it: cinema.js; E on it pauses one, or opens the library when none runs)
  k.use('screen', -5.6, 0.55, F - 0.2, 1.7, 1.3, 0.42, lab('Großer Bildschirm', 'Big screen'));
  const sling = both(paint('#17171a', 0.95));
  const mesh = (id, x, z, ry, n) => {   // a moon chair: a round bowl of black sling leaning back on a ring of steel
    const f = k.frame(x, z, ry), c = CHROME(), [bx, bz] = f.at(0, 0.06), [rx, rz] = f.at(0, 0.023);
    k.geo(new THREE.SphereGeometry(0.5, 22, 8, 0, 2 * PI, PI * 0.56, PI * 0.44), sling, bx, 0.86, bz, [0.4, ry, 0, 'YXZ']);
    k.geo(torusGeo(0.496, 0.02, 6, 32, PI * 2), lounge, rx, 0.774, rz, [PI / 2 + 0.4, ry, 0, 'YXZ']);
    k.geo(torusGeo(0.3, 0.014, 6, 24, PI * 2), c, x, 0.38, z, [PI / 2, 0, 0]);
    for (const a of [0.8, 2.35, 3.9, 5.5]) k.rod([x + Math.sin(a) * 0.3, 0.38, z + Math.cos(a) * 0.3], [x + Math.sin(a) * 0.4, 0, z + Math.cos(a) * 0.4], 0.014, c);
    k.solid(x, 0, z, 0.72, 0.9, 0.72); k.seat(id, x, z, ry, lab('Lounge-Sessel ' + n, 'Lounge chair ' + n), { eye: 1.05, kind: 'armchair', size: 0.75 }).nap(id, x, 0.43, z, ry); };
  mesh('teen1', -6.7, 2.2, 0.35, 1); mesh('teen2', -4.6, 2.2, -0.35, 2); mesh('teen3', -7.4, 3.7, PI / 2 + 0.2, 3);
  mesh('teen4', 6.1, -8.2, 0.3, 4); mesh('teen5', 7.5, -7.0, -0.4, 5);                       // (by the guard over the stairs)
  // a long table for homework between the stacks and the lounge
  k.table(-5.2, -8.1, 2.4, 0.9, walnut);
  for (const [x, z, ry] of [[-5.8, -8.8, 0], [-4.6, -8.8, 0], [-5.8, -7.4, PI], [-4.6, -7.4, PI]]) k.shell(x, z, ry, '#d9742f', { leg: BLACK() });
  k.seat('teenstudy', -5.8, -8.8, 0, lab('Hausaufgabentisch', 'Homework table'));
  k.cyl(0.2, 0.16, 0.44, paint('#d9502f', 0.5), -3.8, 0, 3.6, { solid: true }); k.box(0.7, 0.03, 0.7, paint('#cfe0e4', 0.1, 0.1), -5.65, 0.42, 3.35); k.box(0.62, 0.03, 0.62, paint('#cfe0e4', 0.1, 0.1), -5.65, 0.08, 3.35); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.02, 0.42, 0.02, CHROME(), -5.65 + a * 0.32, 0, 3.35 + b * 0.32); k.solid(-5.65, 0, 3.35, 0.7, 0.45, 0.7);

  // white paper lanterns over the lounge and the computers, grey domes over the stacks
  const paper = shine('#fbf4e4', 0.75), dome = both(paint('#8d9294', 0.4, 0.6));
  for (const [x, z, r] of [[-6.3, 2.9, 0.24], [-5.0, 3.9, 0.2], [-7.0, 4.4, 0.18], [-7.3, -2.4, 0.22], [-7.3, -0.6, 0.2]]) { k.rod([x, H - 0.75 + r, z], [x, H, z], 0.004, BLACK()); k.geo(sphereGeo(r, 18), paper, x, H - 0.75, z); }
  for (const [x, z] of [[-5.5, -13.8], [-2.5, -13.8], [-5.5, -12.1]]) { k.rod([x, H - 0.85, z], [x, H, z], 0.005, BLACK()); k.geo(new THREE.SphereGeometry(0.26, 20, 6, 0, 2 * PI, 0, PI / 2), dome, x, H - 1.05, z); k.geo(new THREE.CircleGeometry(0.22, 20), shine('#fff3d6', 1), x, H - 1.04, z, [PI / 2, 0, 0]); }

  // --- behind the metal wall: the place for talks and shows, art on slats ---------------------------------------------------------------
  for (let i = 0; i < 9; i++) k.box(3.4, 0.05, 0.02, walnut, 0.15, 0.95 + i * 0.17, mz + 0.165); [0, 1, 2, 3, 4].forEach((i) => k.picture(0.42, 0.56, -1.15 + i * 0.66, 1.5 + (i % 2) * 0.22, mz + 0.19, 0, poster(5 - i), { px: 190, frame: WHITE() }));
  for (const [x, z, a] of [[-1.3, 2.55, 0.1], [-0.3, 2.6, 0], [0.7, 2.55, -0.1], [-0.8, 3.4, 0.05], [0.3, 3.4, -0.05]]) k.shell(x, z, PI + a, '#d9742f'); k.seat('teenshow', -0.3, 2.6, PI, lab('Stuhl vor der Bilderwand', 'Chair before the picture wall'));

  // --- a rack for skateboards on the back wall by the stairs, the office --------------------------------------------------------------
  const rz = N + 0.04;
  k.box(1.15, 0.08, 0.05, walnut, 0.9, 1.55, rz); k.box(1.15, 0.08, 0.05, walnut, 0.9, 0.75, rz); ['#d9402f', '#3f86ad', '#5f9a45'].forEach((c, i) => { const x = 0.54 + i * 0.36; k.box(0.2, 0.62, 0.02, paint(c, 0.4), x, 0.85, rz + 0.05); for (const y of [0.85, 1.47]) k.geo(cylGeo(0.1, 0.1, 0.02, 18), paint(c, 0.4), x, y, rz + 0.05, [PI / 2, 0, 0]); for (const y of [0.98, 1.34]) for (const s of [-1, 1]) k.geo(cylGeo(0.028, 0.028, 0.03, 10), WHITE(), x + s * 0.075, y, rz + 0.1, [0, 0, PI / 2]); });
  k.picture(1.1, 0.2, 0.9, 1.85, rz - 0.025, 0, (g, w, h) => { g.fillStyle = '#26282a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c94a'; g.font = `700 ${h * 0.62}px Arial, sans-serif`; g.fillText('PARK YOUR BOARD', w / 2, h / 2, w * 0.92); }, { px: 180 });
  const od = { c: -2.95, w: 0.95, h: 2.1 }, ow = { c: 6.9, w: 1.9, h: 1.0, y: 1.0 };
  k.wall('z', 5.2, -5.85, -2.2, H, 0.12, green, [od]); k.wall('x', -2.2, 5.14, X, H, 0.12, green, [ow]); k.wall('x', -5.85, 5.14, X, H, 0.12, green); k.casing('z', 5.2, od.c, od.w, od.h, 0.12, dark); k.casing('x', -2.2, ow.c, ow.w, ow.h, 0.12, dark, ow.y);
  { // magazines and new books face out on grey racks, on the west side of the office's wall
    const fx = 5.14, ledge = paint('#8d9294', 0.4, 0.6), cols = ['#d9402f', '#2f7fc0', '#f0b429', '#5aa85a', '#8c4fae', '#e8743b', '#1f7f8a', '#f3efe4'];
    const cover = (i) => (g, w, h) => { const r = seeded(40 + i); g.fillStyle = cols[i % 8]; g.fillRect(0, 0, w, h); g.fillStyle = cols[(i + 3) % 8]; g.fillRect(0, h * (0.55 + r() * 0.2), w, h * 0.3); blob(g, w * (0.3 + r() * 0.4), h * 0.4, w * 0.2, cols[(i + 5) % 8]); g.fillStyle = i % 8 === 7 ? '#26282a' : '#f7f5ee'; g.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.07); };
    k.box(0.03, 1.72, 1.82, paint('#5b5f62', 0.5), fx - 0.015, 0.15, -4.55);
    for (let r = 0; r < 4; r++) { const y = 0.3 + r * 0.42; k.box(0.12, 0.03, 1.76, ledge, fx - 0.08, y, -4.55); for (let i = 0; i < 4; i++) k.picture(0.22, 0.3, fx - 0.075, y + 0.18, -5.2 + i * 0.43, -PI / 2, cover(r * 4 + i), { px: 90 }); }
  }
  k.table(7.2, -3.2, 1.6, 0.75, walnut); k.computer(7.2, 0.74, -3.2, PI); k.shell(7.2, -4.0, 0, '#3a3d40', { leg: BLACK() }); k.shelves(X - 0.2, -4.6, -PI / 2, 1.7, 1.9, 5, { end: walnut }); k.picture(0.7, 0.18, 5.12, 2.3, -2.95, -PI / 2, (g, w, h) => { g.fillStyle = '#2c2d30'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f1e2'; g.font = `600 ${h * 0.6}px Arial, sans-serif`; g.fillText('Office', w / 2, h / 2); }, { px: 200 });

  // --- the café: black board walls, a blue counter with stools, tall tables, the machines ---------------------------------------------------
  k.wall('x', 0.5, 5.3, X, H, 0.14, blue);
  for (const [kind, x, w] of [[1, 7.6, 0.95], [0, 6.45, 1.0]]) { k.box(w, 1.85, 0.78, BLACK(), x, 0, 1.0, { solid: true }); k.picture(w - 0.04, 1.78, x, 0.93, 1.397, 0, machine(kind), { px: 220, lit: true }); }
  k.picture(4.2, 1.45, 6.0, 1.7, F - 0.012, PI, chalk([['Marion', 0.2, 0.3, 0.2, -0.08], ['what are you reading?', 0.6, 0.18, 0.13, 0.03], ['MANGA CLUB', 0.68, 0.55, 0.16, -0.04], ['Fridays!', 0.78, 0.78, 0.13, 0.06], ['be kind', 0.3, 0.72, 0.15, 0.05]]), { px: 190 });
  k.picture(3.9, 1.45, X - 0.012, 1.7, 3.35, -PI / 2, chalk([['one more chapter', 0.38, 0.24, 0.17, -0.04], ['ART', 0.82, 0.32, 0.26, 0.1], ['game night', 0.24, 0.62, 0.14, 0.05], ['1916', 0.62, 0.68, 0.2, -0.06]]), { px: 190 });
  const bar = paint('#4aa3bd', 0.5); k.box(0.42, 0.06, 3.6, bar, X - 0.22, 1.0, 3.5); k.box(0.03, 0.18, 3.6, bar, X - 0.42, 0.86, 3.5); k.solid(X - 0.22, 0, 3.5, 0.42, 1.06, 3.6); k.box(3.2, 0.06, 0.42, bar, 6.45, 1.0, F - 0.22); k.box(3.2, 0.18, 0.03, bar, 6.45, 0.86, F - 0.42); k.solid(6.45, 0, F - 0.22, 3.2, 1.06, 0.42);
  for (const z of [2.3, 3.2, 4.1]) { k.cyl(0.17, 0.17, 0.06, paint('#4a3a9a', 0.6), X - 0.75, 0.68, z); k.cyl(0.02, 0.02, 0.68, CHROME(), X - 0.75, 0, z); k.geo(torusGeo(0.15, 0.01, 6, 24, PI * 2), CHROME(), X - 0.75, 0.25, z, [PI / 2, 0, 0]); k.cyl(0.19, 0.2, 0.03, CHROME(), X - 0.75, 0, z); }
  k.seat('cafebar', X - 0.75, 3.2, PI / 2, lab('Hocker an der Theke (Jugendcafé)', 'Stool at the counter (teen café)'), { eye: 1.42 });
  for (const [x, z, n] of [[4.75, 2.15, 1], [5.6, 4.0, 2]]) {
    k.geo(cylGeo(0.5, 0.5, 0.04, 36), top, x, 1.05, z); k.cyl(0.04, 0.04, 1.03, BLACK(), x, 0, z); k.cyl(0.05, 0.3, 0.04, BLACK(), x, 0, z); k.solid(x, 0, z, 0.8, 1.06, 0.8);
    for (const a of n === 1 ? [0, PI / 2, PI, -PI / 2] : [0.5, 0.5 + PI / 2 + 0.3, 0.5 + PI + 0.3, -PI / 2 + 0.5]) k.wooden(x + Math.sin(a) * 0.72, z + Math.cos(a) * 0.72, a + PI, '#d9822f', { seatH: 0.74 });
    const a = n === 1 ? PI : 0.5; k.seat('cafe' + n, x + Math.sin(a) * 0.72, z + Math.cos(a) * 0.72, a + PI, lab('Hoher Tisch ' + n + ' (Jugendcafé)', 'Tall table ' + n + ' (teen café)'), { eye: 1.42 });
  }
  k.box(1.9, 0.9, 0.35, bar, 4.3, 0, 0.5, { solid: true }); k.box(2.0, 0.05, 0.45, top, 4.3, 0.9, 0.5);

  k.place('teens', 0.9, -14.25, PI / 2 + 0.75, lab('Jugendabteilung (oben)', 'Young Adult Department'));
  k.place('teendesk', 0.15, -5.0, PI, lab('Runde Theke mit Aquarium', 'Round desk and aquarium'));
  k.place('teenlounge', -2.6, 2.4, PI / 2 + 0.55, lab('Lounge mit Bildschirm', 'Lounge with the big screen'));
  k.place('teencafe', 3.9, 1.3, -PI + 0.95, lab('Café mit Tafelwänden', 'Café with the chalkboard walls'));
  return k;
}
