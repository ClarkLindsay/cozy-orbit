// The Marion Carnegie Library in Marion, Illinois (Clifford Shopbell, 1915; opened 1916), modelled from photographs:
// what differs from the lake house inside. Walnut beams, pilasters and mantels, brown tiled fireplaces with a mirror
// above, divided sash windows, bowl lamps. The plan is in carnegie-layout.js, the outside in carnegie-outside.js.
// Every texture is drawn here; no photograph is part of the app.
import * as THREE from 'three';
import { boxGeo, boxGeoUV, cylGeo, planeGeo, Parts } from './geo.js';
import { M } from './materials.js';
import { glowDecal } from './furniture.js';
import { twoSidedAll } from './two-sided.js';
import { PORTAL } from './carnegie-layout.js';

export const CREAM_WALL = '#efe4c6', CREAM_CEILING = '#f3ecd9', SASH_RED = '#7a3b31';
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

export function canvasTexture(w, h, draw, tiled = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (tiled) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** A little unevenness over a flat colour (fixed, so that the picture is the same every time). */
export function speckle(g, w, h, n, alpha) {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${alpha * r()})` : `rgba(255,255,255,${alpha * r()})`;
    const k = 1 + r() * 3;
    g.fillRect(r() * w, r() * h, k, k);
  }
}

/** A divided sash window with a deep walnut sill: white inside, red-brown outside. Same local frame as glazing(). */
export function sashWindow({ w = 1.2, h = 2.8, bays = 1, cols = 4, rows = 7, reveal = 0.35 } = {}) {
  const inside = M.paint('#eee8da'), outside = M.paint(SASH_RED), wood = M.wood('walnut');
  const p = new Parts(), glass = new Parts();
  const zi = -0.13, zo = -0.19, d = 0.06, edge = 0.065, y0 = 0.03;
  const bar = (bw, bh, x, y, thin = false) => {
    const dd = thin ? 0.022 : d;
    p.add(boxGeo(bw, bh, dd), inside, [x, y, zi - (thin ? 0.012 : 0)]);
    p.add(boxGeo(bw, bh, dd), outside, [x, y, zo + (thin ? 0.012 : 0)]);
  };
  for (const s of [-1, 1]) bar(edge, h - y0, s * (w / 2 - edge / 2), (h + y0) / 2);
  bar(w - 2 * edge, edge, 0, h - edge / 2); bar(w - 2 * edge, edge, 0, y0 + edge / 2);
  const bw = w / bays, tall = h > 2;
  for (let i = 1; i < bays; i++) bar(0.09, h - y0 - 2 * edge, -w / 2 + i * bw, (h + y0) / 2);
  bar(w - 2 * edge, 0.05, 0, y0 + (h - y0) * (tall ? 0.72 : 0.5));
  for (let b = 0; b < bays; b++) {
    const xm = -w / 2 + (b + 0.5) * bw;
    if (tall) bar(0.05, h - y0 - 2 * edge, xm, (h + y0) / 2);
    for (let c = 1; c < cols; c++) if (!tall || c * 2 !== cols) bar(0.014, h - y0 - 2 * edge, xm - bw / 2 + (c * bw) / cols, (h + y0) / 2, true);
  }
  for (let r = 1; r < rows; r++) bar(w - 2 * edge, 0.014, 0, y0 + (r * (h - y0)) / rows, true);
  glass.add(planeGeo(w - 2 * edge, h - y0 - 2 * edge), M.glass(), [0, (h + y0) / 2, -0.16]);
  p.add(boxGeoUV(w + 0.2, 0.04, 0.24, 0.5), wood, [0, 0.01, 0]);
  p.add(boxGeoUV(w + 0.12, 0.13, 0.03, 0.5), wood, [0, -0.075, 0.018]);
  p.add(boxGeo(w, 0.03, reveal - 0.22), outside, [0, 0.015, -(reveal + 0.22) / 2]);
  const g = p.build({ name: 'glazing' });
  const pane = glass.build({ name: 'glazing-glass', castShadow: false, receiveShadow: false });
  pane.traverse((o) => { if (o.isMesh) { o.userData.noAO = true; o.userData.occluder = true; } });
  g.add(twoSidedAll(pane));
  g.userData.footprint = null; g.userData.height = h; g.userData.glassPanes = pane;
  return g;
}

const tiles = () => once('tiles', () => new THREE.MeshStandardMaterial({ roughness: 0.42, map: canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#3a2a1f'; g.fillRect(0, 0, w, h);
  const cols = ['#7b5638', '#6d4a2f', '#855f3f', '#5f4029', '#76512f', '#6a4c36'];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[(x * 5 + y * 3 + ((x * y) % 4)) % 6]; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  speckle(g, w, h, 1500, 0.1);
}, true) }));

/** The fireplace: brown tiles round the opening, a heavy walnut mantel, the cream chimney breast with a mirror, on the
 *  mantel candlesticks and two small lamps. `cold`: without logs (the one at the other end of the room). */
export function mantelpiece({ w = 2.5, ceiling = 5.4, cold = false } = {}) {
  const wm = M.wood('walnut', { along: 'x', contrast: 0.4 }), wy = M.wood('walnut', { along: 'y', contrast: 0.4 });
  const tile = tiles(), black = M.plain(0x120a06, { roughness: 1 }), stone = M.marble('#6f5a45', '#4a3a2c');
  const p = new Parts();
  const d = 0.62, ow = 1.2, oh = 0.8, tw = w - 0.4, th = 1.18;
  p.add(boxGeoUV((tw - ow) / 2, th, d, 0.6), tile, [-(ow + tw) / 4, th / 2, -0.04]);
  p.add(boxGeoUV((tw - ow) / 2, th, d, 0.6), tile, [(ow + tw) / 4, th / 2, -0.04]);
  p.add(boxGeoUV(ow, th - oh, d, 0.6), tile, [0, (oh + th) / 2, -0.04]);
  p.add(boxGeo(ow, oh, 0.06), black, [0, oh / 2, -d / 2]);
  for (const s of [-1, 1]) {
    p.add(boxGeo(0.02, oh, d - 0.08), black, [s * (ow / 2 - 0.01), oh / 2, -0.06]);
    p.add(boxGeoUV(0.22, th, d + 0.06, 0.5), wy, [s * (w / 2 - 0.11), th / 2, 0]);           // pilasters, foot and cap
    p.add(boxGeoUV(0.27, 0.16, d + 0.12, 0.5), wm, [s * (w / 2 - 0.115), 0.08, 0.01]);
    p.add(boxGeoUV(0.27, 0.07, d + 0.12, 0.5), wm, [s * (w / 2 - 0.115), th - 0.02, 0.01]);
  }
  p.add(boxGeoUV(w, 0.26, d + 0.06, 0.5), wm, [0, th + 0.13, 0]);
  for (let i = -5; i <= 5; i++) p.add(boxGeoUV(0.09, 0.09, 0.09, 0.5), wm, [i * 0.225, th + 0.205, d / 2 + 0.07]);
  p.add(boxGeoUV(w + 0.16, 0.05, d + 0.22, 0.5), wm, [0, th + 0.275, 0.04]);
  p.add(boxGeoUV(w + 0.28, 0.06, d + 0.32, 0.5), wm, [0, th + 0.33, 0.06]);
  const top = th + 0.36;
  p.add(boxGeoUV(w + 0.3, 0.05, d + 0.7, 0.6), stone, [0, 0.025, 0.28]);
  p.add(boxGeoUV(w * 0.86, ceiling - top, 0.42, 1.2), M.wall(CREAM_WALL), [0, (ceiling + top) / 2, -0.14]);
  // the mirror
  const my = top + 0.92, mw = 1.35, mh = 0.72;
  for (const s of [-1, 1]) {
    p.add(boxGeoUV(mw + 0.16, 0.08, 0.05, 0.5), wm, [0, my + s * (mh / 2 + 0.04), 0.095]);
    p.add(boxGeoUV(0.08, mh, 0.05, 0.5), wy, [s * (mw / 2 + 0.04), my, 0.095]);
  }
  p.add(boxGeo(mw, mh, 0.02), once('mirror', () => new THREE.MeshStandardMaterial({ color: 0x8f938f, metalness: 0.75, roughness: 0.22 })), [0, my, 0.082]);
  const iron = M.iron(), brass = M.brass();
  for (const [x, hh] of [[-0.78, 0.3], [-0.64, 0.22], [-0.5, 0.26], [0.52, 0.24], [0.66, 0.3]]) {
    p.add(cylGeo(0.045, 0.055, 0.02, 14), iron, [x, top + 0.01, 0.24]);
    p.add(cylGeo(0.012, 0.016, hh, 10), iron, [x, top + hh / 2, 0.24]);
    p.add(cylGeo(0.035, 0.02, 0.03, 12), iron, [x, top + hh, 0.24]);
    p.add(cylGeo(0.02, 0.02, 0.1, 10), M.plain(0xf2ead6), [x, top + hh + 0.06, 0.24]);
  }
  for (const s of [-1, 1]) { p.add(cylGeo(0.06, 0.07, 0.03, 16), brass, [s * 1.1, top + 0.015, 0.2]); p.add(cylGeo(0.018, 0.03, 0.3, 12), brass, [s * 1.1, top + 0.17, 0.2]); }
  const g = p.build({ name: 'fireplace' });
  for (const s of [-1, 1]) {
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.2, 24, 1, true), M.lampShade(0xffcf96, 0.8));
    shade.position.set(s * 1.1, top + 0.4, 0.2); shade.castShadow = false; g.add(shade);
  }
  if (!cold) {
    const logs = new Parts();
    for (let i = -3; i <= 3; i++) logs.add(cylGeo(0.012, 0.012, 0.32, 6), iron, [i * 0.1, 0.16, 0.1], [Math.PI / 2, 0, 0]);
    logs.add(cylGeo(0.07, 0.08, 0.7, 10), M.wood('ebony'), [-0.05, 0.25, 0.12], [0, 0, Math.PI / 2 - 0.1]);
    logs.add(cylGeo(0.06, 0.07, 0.6, 10), M.wood('walnut'), [0.08, 0.33, 0.08], [0.3, 0, Math.PI / 2 + 0.2]);
    logs.add(cylGeo(0.05, 0.06, 0.5, 10), M.wood('ebony'), [-0.02, 0.38, 0.17], [0, 0, Math.PI / 2 - 0.4]);
    g.add(logs.build());
    g.userData.fireAnchor = [0, 0.3, 0.1];
  }
  g.userData.lights = []; g.userData.glows = [];
  g.userData.footprint = { w: w + 0.4, d: d + 0.5, h: 2 };
  return g;
}

/** An alabaster bowl on three rods: the lamps of the reading room. Same frame and light as furniture.js pendant(). */
export function bowlPendant({ r = 0.46, h = 0.3, drop = 1.5 } = {}) {
  const p = new Parts(), metal = M.plain(0x3b2c20, { metalness: 0.6, roughness: 0.45 });
  const hub = h / 2 + Math.min(0.5, drop * 0.45), top = h / 2 + drop;
  p.add(cylGeo(0.012, 0.012, top - hub, 8), metal, [0, (top + hub) / 2, 0]);
  p.add(cylGeo(0.09, 0.05, 0.05, 20), metal, [0, top - 0.025, 0]);
  p.add(cylGeo(0.03, 0.045, 0.06, 12), metal, [0, hub, 0]);
  p.add(new THREE.TorusGeometry(r, 0.016, 8, 48), metal, [0, h / 2, 0], [Math.PI / 2, 0, 0]);
  p.add(cylGeo(0.03, 0.008, 0.06, 12), metal, [0, -h / 2 - 0.025, 0]);
  const run = r - 0.02, rise = hub - h / 2;
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Matrix4().makeRotationY(-(i / 3) * Math.PI * 2 - 0.4)
      .multiply(new THREE.Matrix4().makeTranslation(run / 2, h / 2 + rise / 2, 0)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(run, rise)));
    p.addMatrix(cylGeo(0.006, 0.006, Math.hypot(run, rise), 6), metal, m);
  }
  const g = p.build({ name: 'pendant', castShadow: false });
  const pts = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(a) * r), h / 2 - Math.cos(a) * h)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), M.lampLight(0xffe6bd, 0.85)); bowl.castShadow = false; g.add(bowl);
  const light = new THREE.PointLight(0xffd2a0, 0, 15, 1.25); light.position.y = -h / 2 - 0.15; g.add(light);
  const up = glowDecal(r * 7, r * 7, 0.24, 0xffdcb0); up.rotation.x = Math.PI / 2; up.position.y = top - 0.006; g.add(up);
  g.userData.lights = [{ light, intensity: 10 * Math.min(1, (r / 0.5) ** 2), tier: 1 }];
  g.userData.glows = [up]; g.userData.footprint = null; g.userData.lamp = 'pendant';
  return g;
}

/** What is fixed to the reading room: the two long beams, pilasters under them, the casing of the entrance and the
 *  lettering over the way to the shelves. */
export function roomTrim({ HALL }) {
  const wx = M.wood('walnut', { along: 'x', contrast: 0.4 }), wy = M.wood('walnut', { along: 'y', contrast: 0.4 });
  const p = new Parts(), { z0, z1, h } = HALL, X = 2.42;
  for (const s of [-1, 1]) {
    p.add(boxGeoUV(0.34, 0.35, z1 - z0, 0.5), wx, [s * X, h - 0.2, 0]);
    for (const [z, dir] of [[z0, 1], [z1, -1]]) {
      p.add(boxGeoUV(0.36, h - 0.38, 0.12, 0.5), wy, [s * X, (h - 0.38) / 2, z + dir * 0.06]);
      p.add(boxGeoUV(0.44, 0.26, 0.17, 0.5), wx, [s * X, 0.13, z + dir * 0.085]);
      p.add(boxGeoUV(0.46, 0.1, 0.18, 0.5), wx, [s * X, h - 0.5, z + dir * 0.09]);
      p.add(boxGeoUV(0.42, 0.05, 0.15, 0.5), wx, [s * X, h - 0.68, z + dir * 0.075]);
    }
    p.add(boxGeoUV(0.2, PORTAL.y1, 0.09, 0.5), wy, [s * (PORTAL.x1 + 0.1), PORTAL.y1 / 2, z1 - 0.045]);
  }
  p.add(boxGeoUV(PORTAL.x1 * 2 + 0.4, 0.24, 0.09, 0.5), wx, [0, PORTAL.y1 + 0.12, z1 - 0.045]);
  p.add(boxGeoUV(PORTAL.x1 * 2 + 0.56, 0.06, 0.16, 0.5), wx, [0, PORTAL.y1 + 0.27, z1 - 0.08]);
  const g = p.build({ name: 'carnegietrim' });
  const text = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, alphaTest: 0.3, map: canvasTexture(1024, 256, (c, w, hh) => {
    c.clearRect(0, 0, w, hh); c.fillStyle = '#2a1c14'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'italic 700 150px "Cormorant Garamond", Georgia, serif'; c.fillText('Carnegie Commons', w / 2, hh / 2, w - 30);
  }) });
  const sign = new THREE.Mesh(planeGeo(3.0, 0.75), text); sign.position.set(0, 4.02, z0 + 0.02); sign.castShadow = false; g.add(sign);
  g.userData.footprint = null;
  return g;
}
