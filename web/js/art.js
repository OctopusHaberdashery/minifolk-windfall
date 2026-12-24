// Minifolk Windfall — the pictures. Everything is drawn in code, in the Minifolk way: warm ink outlines, soft shading,
// a cream cut-paper edge and a little paper grain. Produce is drawn exactly as big as it is to the physics, so two
// fruit that look as if they are touching are touching.
'use strict';

const TAU = Math.PI * 2;
const INK = '#3d2a1f', PAPER = '#fbf3df';
const ART = { spr: {}, url: {}, grain: null };

// ---------------------------------------------------------------- utils
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbHex(r, g, b) { const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); return '#' + c(r) + c(g) + c(b); }
// f > 0 lightens toward white, f < 0 darkens toward a warm black
function shade(hex, f) { const [r, g, b] = hexRgb(hex); if (f >= 0) return rgbHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); const k = 1 + f; return rgbHex(r * k + 12 * -f, g * k + 7 * -f, b * k + 10 * -f); }
function mixCol(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function rgba(hex, a) { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s | 0) * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function grainPattern(g) {
  if (!ART.grain) {
    ART.grain = newCanvas(128, 128); const x = ART.grain.getContext('2d'), id = x.createImageData(128, 128), r = mulberry32(99);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - 0.5) * 140; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    x.putImageData(id, 0, 0);
  }
  return g.createPattern(ART.grain, 'repeat');
}
function addGrain(g, c, a) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = grainPattern(g); g.fillRect(0, 0, c.width, c.height); g.restore(); }
// Turn a drawn canvas into a sticker: a dark hairline and a cream paper edge behind it.
function stickerize(c, edgePx, col) {
  const o = newCanvas(c.width, c.height), g = o.getContext('2d');
  const sil = (r, colr, alpha) => {
    const t = newCanvas(c.width, c.height), tg = t.getContext('2d'), n = 12;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; tg.drawImage(c, Math.cos(a) * r, Math.sin(a) * r); }
    tg.globalCompositeOperation = 'source-in'; tg.fillStyle = colr; tg.fillRect(0, 0, t.width, t.height);
    g.globalAlpha = alpha; g.drawImage(t, 0, 0); g.globalAlpha = 1;
  };
  sil(edgePx + Math.max(1, edgePx * 0.45), INK, 0.5);
  sil(edgePx, col || PAPER, 1);
  g.drawImage(c, 0, 0);
  return o;
}

// ---------------------------------------------------------------- primitives (the pen is LW wide, set by whoever is drawing)
let LW = 0.1;
function fs(g, col, lw) { g.fillStyle = col; g.fill(); const w = lw == null ? LW : lw; if (w > 0) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(); } }
function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
function poly(g, pts) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }
function line(g, x0, y0, x1, y1, col, w) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
function ball(g, x, y, rx, ry, col, lw) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
  const gr = g.createRadialGradient(x - rx * 0.35, y - ry * 0.4, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.05);
  gr.addColorStop(0, shade(col, 0.34)); gr.addColorStop(0.5, col); gr.addColorStop(1, shade(col, -0.3));
  g.fillStyle = gr; g.fill(); const w = lw == null ? LW : lw; if (w > 0) { g.strokeStyle = INK; g.lineWidth = w; g.stroke(); }
}
function shine(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-0.6); g.beginPath(); g.ellipse(0, 0, r, r * 0.5, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill(); g.restore(); }
function leaf(g, x, y, ang, len, wid, col, lw) { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); fs(g, col, lw == null ? LW * 0.8 : lw); g.restore(); }
function capsulePath(g, x1, y1, x2, y2, r) { const a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.arc(x1, y1, r, a + Math.PI / 2, a - Math.PI / 2); g.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2); g.closePath(); }

const GREEN = '#5aa335', DKGREEN = '#3f7f25', STEM = '#7a5230', GOLD = '#f2c23a';

// ---------------------------------------------------------------- produce, drawn in a circle of radius 1 about (0, 0)
// Nothing but a stalk or a leaf tip goes outside that circle. c is the colour (gold when it is a golden one).
const PRODUCE = {
  apple(g, c) { ball(g, 0, 0, 1, 1, c); g.beginPath(); g.moveTo(-0.22, -0.82); g.quadraticCurveTo(0, -0.62, 0.22, -0.82); g.strokeStyle = rgba(INK, 0.55); g.lineWidth = LW * 0.8; g.stroke(); line(g, 0, -0.7, 0.1, -1.08, INK, LW * 2.2); line(g, 0, -0.7, 0.1, -1.08, STEM, LW); leaf(g, 0.1, -0.95, -0.25, 0.6, 0.2, GREEN); shine(g, -0.42, -0.4, 0.26); },
  plum(g, c) { ball(g, 0, 0, 1, 1, c); g.beginPath(); g.moveTo(0.05, -0.95); g.quadraticCurveTo(-0.35, 0, 0.05, 0.95); g.strokeStyle = rgba(shade(c, -0.5), 0.7); g.lineWidth = LW; g.stroke(); line(g, 0, -0.85, -0.12, -1.12, STEM, LW * 1.4); g.beginPath(); g.ellipse(-0.35, -0.3, 0.42, 0.26, -0.6, 0, TAU); g.fillStyle = 'rgba(220,210,255,.4)'; g.fill(); },
  orange(g, c) { ball(g, 0, 0, 1, 1, c); for (const [x, y] of [[0.3, 0.25], [-0.2, 0.5], [0.5, -0.2], [-0.5, 0.1], [0.1, 0.72], [0.62, 0.42], [-0.05, -0.3]]) { g.beginPath(); g.arc(x, y, 0.05, 0, TAU); g.fillStyle = shade(c, -0.22); g.fill(); } for (let i = 0; i < 5; i++) leaf(g, 0, -0.82, i / 5 * TAU, 0.22, 0.09, DKGREEN, LW * 0.5); shine(g, -0.42, -0.42, 0.26); },
  walnut(g, c) { ball(g, 0, 0, 1, 1, c); g.strokeStyle = rgba(shade(c, -0.55), 0.75); g.lineWidth = LW; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, 1); g.stroke(); g.lineWidth = LW * 0.7; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.25, -0.7); g.quadraticCurveTo(s * 0.75, -0.3, s * 0.4, 0); g.quadraticCurveTo(s * 0.8, 0.4, s * 0.3, 0.72); g.stroke(); } },
  tomato(g, c) { ball(g, 0, 0, 1, 1, c); for (let i = 0; i < 5; i++) leaf(g, 0, -0.78, i / 5 * TAU + 0.3, 0.5, 0.15, DKGREEN, LW * 0.6); g.beginPath(); g.arc(0, -0.78, 0.1, 0, TAU); g.fillStyle = '#4a6a2a'; g.fill(); shine(g, -0.45, -0.3, 0.26); },
  lantern(g, c) {
    g.beginPath(); g.moveTo(0, -0.98); g.bezierCurveTo(0.95, -0.9, 1.05, 0.25, 0, 1); g.bezierCurveTo(-1.05, 0.25, -0.95, -0.9, 0, -0.98); g.closePath();
    const gr = g.createRadialGradient(-0.3, -0.35, 0.1, 0, 0, 1.1); gr.addColorStop(0, shade(c, 0.4)); gr.addColorStop(0.55, c); gr.addColorStop(1, shade(c, -0.25)); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = LW; g.stroke();
    g.strokeStyle = rgba(shade(c, -0.5), 0.6); g.lineWidth = LW * 0.6;
    for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(0, -0.95); g.quadraticCurveTo(k * 1.5, 0, 0, 0.97); g.stroke(); }
    g.beginPath(); g.arc(0, 0.12, 0.3, 0, TAU); g.fillStyle = 'rgba(255,240,170,.55)'; g.fill();
    line(g, 0, -0.95, 0.08, -1.2, STEM, LW * 1.3);
  },
  pear(g, c) {
    // heavy end down: the belly is a circle of 0.78 sitting on the bottom of the unit circle, the neck reaches its top
    g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(0.42, -1, 0.4, -0.5, 0.62, -0.18); g.bezierCurveTo(1.02, 0.4, 0.62, 1, 0, 1); g.bezierCurveTo(-0.62, 1, -1.02, 0.4, -0.62, -0.18); g.bezierCurveTo(-0.4, -0.5, -0.42, -1, 0, -1); g.closePath();
    const gr = g.createRadialGradient(-0.25, 0, 0.1, 0, 0.2, 1.1); gr.addColorStop(0, shade(c, 0.35)); gr.addColorStop(0.55, c); gr.addColorStop(1, shade(c, -0.28)); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = LW; g.stroke();
    for (const [x, y] of [[0.2, 0.5], [-0.3, 0.3], [0.35, 0.1], [-0.1, 0.72]]) { g.beginPath(); g.arc(x, y, 0.045, 0, TAU); g.fillStyle = shade(c, -0.3); g.fill(); }
    line(g, 0, -0.96, 0.1, -1.22, STEM, LW * 1.4); shine(g, -0.3, 0.1, 0.2);
  },
  melon(g, c) { ball(g, 0, 0, 1, 1, c); g.strokeStyle = rgba(shade(c, -0.45), 0.65); g.lineWidth = LW * 1.1; for (const k of [-0.8, -0.4, 0, 0.4, 0.8]) { g.beginPath(); g.moveTo(0, -0.97); g.quadraticCurveTo(k * 2.1, 0, 0, 0.97); g.stroke(); } g.beginPath(); g.arc(0, -0.95, 0.1, 0, TAU); g.fillStyle = STEM; g.fill(); shine(g, -0.42, -0.42, 0.24); },
  coconut(g, c) { ball(g, 0, 0, 1, 1, c); g.strokeStyle = rgba(shade(c, -0.5), 0.6); g.lineWidth = LW * 0.6; for (let i = 0; i < 16; i++) { const a = hash2(i, 3, 5) * TAU, r = 0.25 + hash2(i, 7, 2) * 0.6, x = Math.cos(a) * r, y = Math.sin(a) * r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.12, y + 0.16); g.stroke(); } for (const [x, y] of [[-0.18, -0.62], [0.18, -0.62], [0, -0.36]]) { g.beginPath(); g.arc(x, y, 0.1, 0, TAU); g.fillStyle = shade(c, -0.55); g.fill(); } },
  pumpkin(g, c) { ball(g, 0, 0, 1, 1, c); g.strokeStyle = rgba(shade(c, -0.5), 0.6); g.lineWidth = LW; for (const k of [-0.75, -0.3, 0.3, 0.75]) { g.beginPath(); g.moveTo(0, -0.95); g.quadraticCurveTo(k * 2.2, 0, 0, 0.95); g.stroke(); } g.beginPath(); rrect(g, -0.11, -1.12, 0.22, 0.26, 0.06); fs(g, '#5a7a2a', LW * 0.8); shine(g, -0.45, -0.4, 0.24); },
};
// a produce sprite, R pixels in radius; the middle of the canvas is the middle of the fruit
function produceSprite(kind, R, gold) {
  const key = kind + '|' + Math.round(R * 4) + (gold ? 'g' : ''); let s = ART.spr[key]; if (s) return s;
  const half = Math.ceil(R * 1.32) + 2, c = newCanvas(half * 2, half * 2), g = c.getContext('2d');
  g.translate(half, half); g.scale(R, R); g.lineJoin = g.lineCap = 'round'; LW = Math.max(1.1, Math.min(2.6, R * 0.09)) / R;
  PRODUCE[kind](g, gold ? GOLD : PROD[kind].col);
  if (gold) { g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(-1, -1, 1, 1); gr.addColorStop(0, 'rgba(255,250,200,.55)'); gr.addColorStop(0.5, 'rgba(255,230,120,.15)'); gr.addColorStop(1, 'rgba(200,120,20,.35)'); g.fillStyle = gr; g.fillRect(-1.4, -1.4, 2.8, 2.8); g.globalCompositeOperation = 'source-over'; }
  addGrain(g, c, 0.07);
  return ART.spr[key] = { c, half };
}
// the same as a sticker, for buttons, signs and heads
function produceIcon(kind, px, gold) {
  const key = 'ico|' + kind + '|' + px + (gold ? 'g' : ''); let s = ART.spr[key]; if (s) return s;
  const R = px * 0.34, sp = produceSprite(kind, R, gold), c = newCanvas(px, px), g = c.getContext('2d');
  g.drawImage(sp.c, px / 2 - sp.half, px / 2 - sp.half + R * 0.1);
  return ART.spr[key] = stickerize(c, Math.max(1.5, px * 0.035));
}
function iconURL(name, draw, px) { const key = name + '|' + px; if (!ART.url[key]) ART.url[key] = draw().toDataURL(); return ART.url[key]; }
function produceURL(kind, gold) { return iconURL('p-' + kind + (gold ? 'g' : ''), () => produceIcon(kind, 96, gold), 96); }

// ---------------------------------------------------------------- a Minifolk: produce for a head, a round body, little limbs
// drawn about its feet at (0, 0), k pixels to the unit; arms 0 (down) to 1 (up); sit puts the legs forward
function drawMinifolk(g, x, y, k, o) {
  const body = o.body || '#4f7fb8', bob = o.bob || 0, up = o.arms || 0, sit = o.sit, lw = Math.max(1, k * 0.11);
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
  const hipY = sit ? -0.2 * k : -0.75 * k, by = hipY - 0.55 * k + bob;
  const limb = (x0, y0, x1, y1, col, w) => { line(g, x0, y0, x1, y1, INK, w + lw * 1.4); line(g, x0, y0, x1, y1, col, w); };
  const legs = o.legs || '#3f5f8a';
  if (sit) { const sw = Math.sin((o.t || 0) * 3) * 0.12 * k; limb(-0.28 * k, hipY, -0.34 * k + sw, hipY + 0.62 * k, legs, 0.26 * k); limb(0.28 * k, hipY, 0.34 * k - sw, hipY + 0.62 * k, legs, 0.26 * k); }
  else { limb(-0.26 * k, hipY, -0.3 * k, 0, legs, 0.28 * k); limb(0.26 * k, hipY, 0.3 * k, 0, legs, 0.28 * k); }
  const sy = by - 0.25 * k, hx = 0.95 * k - up * 0.25 * k, hy = by + 0.3 * k - up * 1.25 * k;
  limb(-0.5 * k, sy, -hx, hy, shade(body, -0.1), 0.22 * k);
  LW = lw; ball(g, 0, by, 0.62 * k, 0.66 * k, body, lw);
  limb(0.5 * k, sy, hx, hy, shade(body, -0.1), 0.22 * k);
  const hand = shade(PROD[o.head] ? PROD[o.head].col : '#e8c8a0', 0.45);
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * hx, hy, 0.15 * k, 0, TAU); g.fillStyle = hand; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 0.7; g.stroke(); }
  const R = 0.72 * k, sp = produceSprite(o.head, R, false);
  g.drawImage(sp.c, -sp.half, by - 0.62 * k - R * 0.92 - sp.half + bob * 0.3);
  g.restore();
}

// ---------------------------------------------------------------- things on the hill, in pixels, drawn where they stand
function woodGrad(g, x1, y1, x2, y2, r, col) { const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * r, ny = Math.cos(a) * r, gr = g.createLinearGradient(x1 - nx, y1 - ny, x1 + nx, y1 + ny); gr.addColorStop(0, shade(col, 0.28)); gr.addColorStop(0.5, col); gr.addColorStop(1, shade(col, -0.25)); return gr; }
const BAR_COL = { wood: '#b07a42', stone: '#9a9aa2', moss: '#6aa83a', ice: '#bfe6f6', wicker: '#c9a060' };
function drawBar(g, x1, y1, x2, y2, r, mat, lw) {
  const col = BAR_COL[mat] || BAR_COL.wood, L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
  capsulePath(g, x1, y1, x2, y2, r); g.fillStyle = woodGrad(g, x1, y1, x2, y2, r, col); g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.save(); g.translate(x1, y1); g.rotate(a); g.lineCap = 'round';
  if (mat === 'wood' || mat === 'wicker') { g.strokeStyle = rgba(shade(col, -0.45), 0.5); g.lineWidth = lw * 0.55; for (let s = r * 1.5; s < L - r; s += r * 5.2) { g.beginPath(); g.moveTo(s, -r * 0.3); g.lineTo(s + r * 2.2, -r * 0.3); g.stroke(); g.beginPath(); g.moveTo(s + r * 1.6, r * 0.35); g.lineTo(s + r * 3.4, r * 0.35); g.stroke(); } }
  else if (mat === 'stone') { for (let s = r; s < L; s += r * 2.3) { g.beginPath(); g.arc(s, (hash2(Math.round(s * 7), 1, 3) - 0.5) * r, r * 0.16, 0, TAU); g.fillStyle = rgba('#5a5a66', 0.5); g.fill(); } }
  else if (mat === 'moss') { g.fillStyle = '#8cc84a'; for (let s = 0; s < L; s += r * 1.1) { g.beginPath(); g.arc(s, -r * 0.75, r * (0.45 + hash2(Math.round(s * 9), 2, 1) * 0.3), 0, TAU); g.fill(); } }
  else if (mat === 'ice') { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = lw * 0.8; for (let s = r * 2; s < L - r; s += r * 6) { g.beginPath(); g.moveTo(s, -r * 0.4); g.lineTo(s + r * 2, -r * 0.4); g.stroke(); } }
  g.restore();
}
function drawStake(g, x, y, r, lw) { LW = lw; ball(g, x, y, r, r, '#b07a42', lw); g.beginPath(); g.arc(x, y, r * 0.45, 0, TAU); g.strokeStyle = rgba('#5a3a20', 0.5); g.lineWidth = lw * 0.5; g.stroke(); }
function drawCap(g, x, y, r, lw, pop) {
  const k = 1 + (pop || 0) * 0.16; g.save(); g.translate(x, y); g.scale(k, 2 - k);
  g.beginPath(); rrect(g, -r * 0.3, r * 0.5, r * 0.6, r * 0.75, r * 0.2); fs(g, '#f4e4bc', lw);
  LW = lw; ball(g, 0, 0, r, r, '#d8463a', lw);
  for (const [dx, dy, s] of [[-0.42, -0.3, 0.22], [0.35, -0.45, 0.17], [0.1, 0.2, 0.2], [-0.5, 0.35, 0.13], [0.6, 0.15, 0.12]]) { g.beginPath(); g.arc(dx * r, dy * r, s * r, 0, TAU); g.fillStyle = '#fbf3df'; g.fill(); }
  g.restore();
}
function heartLeaf(g, r, col, lw) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.9, -r * 0.3, -r * 0.75, -r * 1.15, 0, -r * 0.8); g.bezierCurveTo(r * 0.75, -r * 1.15, r * 0.9, -r * 0.3, 0, 0); fs(g, col, lw); }
function drawClover(g, x, y, r, lw, n, wilt, glow) {
  g.save(); g.translate(x, y);
  if (glow) { const gr = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.4); gr.addColorStop(0, 'rgba(255,240,150,.75)'); gr.addColorStop(1, 'rgba(255,240,150,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 2.4, 0, TAU); g.fill(); }
  const col = wilt ? '#8a9a5a' : n === 4 ? '#4fae3a' : '#5aa335', k = wilt ? 0.8 : 1;
  for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU + (n === 3 ? 0 : Math.PI / 4)); heartLeaf(g, r * 1.05 * k, i % 2 ? shade(col, 0.12) : col, lw); g.restore(); }
  g.beginPath(); g.arc(0, 0, r * 0.2, 0, TAU); g.fillStyle = shade(col, 0.4); g.fill();
  g.restore();
}
function drawPinwheel(g, x, y, a, L, r, lw) {
  g.save(); g.translate(x, y); g.rotate(a);
  const cols = ['#d8463a', '#f2c23a', '#4f7fb8', '#5aa335'];
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); capsulePath(g, 0, 0, L, 0, r); fs(g, cols[i], lw); g.beginPath(); g.moveTo(L * 0.25, -r); g.lineTo(L, -r); g.lineTo(L * 0.62, -r - L * 0.3); g.closePath(); fs(g, shade(cols[i], 0.25), lw * 0.8); g.restore(); }
  g.restore(); LW = lw; ball(g, x, y, r * 1.6, r * 1.6, '#fbf3df', lw);
}
function drawWheel(g, x, y, a, L, r, n, lw) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.arc(0, 0, L * 0.62, 0, TAU); g.strokeStyle = INK; g.lineWidth = r * 1.5 + lw * 2; g.stroke(); g.strokeStyle = '#8a5a32'; g.lineWidth = r * 1.5; g.stroke();
  for (let i = 0; i < n; i++) { const c = Math.cos(i * TAU / n), s = Math.sin(i * TAU / n); drawBar(g, 0, 0, L * c, L * s, r, 'wood', lw); }
  g.restore(); LW = lw; ball(g, x, y, r * 2.75, r * 2.75, '#8a5a32', lw); g.beginPath(); g.arc(x, y, r * 0.9, 0, TAU); g.fillStyle = '#5a5a66'; g.fill();
}
function drawBellows(g, x, y, a, r, lw, t) {
  g.save(); g.translate(x, y); g.rotate(a); const sq = 1 + Math.sin(t * 9) * 0.08;
  g.beginPath(); g.moveTo(r * 0.7, -r * 0.3); g.lineTo(r * 1.25, -r * 0.16); g.lineTo(r * 1.25, r * 0.16); g.lineTo(r * 0.7, r * 0.3); g.closePath(); fs(g, '#6a6a76', lw);
  g.beginPath(); g.moveTo(r * 0.75, 0); g.quadraticCurveTo(-r * 0.3, -r * 1.2 * sq, -r * 0.95, -r * 0.55 * sq); g.lineTo(-r * 0.95, r * 0.55 * sq); g.quadraticCurveTo(-r * 0.3, r * 1.2 * sq, r * 0.75, 0); g.closePath(); fs(g, '#b07a42', lw);
  g.strokeStyle = rgba(INK, 0.5); g.lineWidth = lw * 0.6; for (const k of [-0.45, -0.1, 0.25]) { g.beginPath(); g.moveTo(k * r, -r * 0.62 * sq); g.lineTo(k * r, r * 0.62 * sq); g.stroke(); }
  g.restore();
}
// a basket, w wide and h tall with its rim along the top; kind: plain, want, dip
function drawBasket(g, x, y, w, h, kind, lw, pop) {
  g.save(); g.translate(x + w / 2, y); const k = 1 + pop * 0.06; g.scale(k, 2 - k);
  const col = kind === 'dip' ? '#7ab84a' : kind === 'want' ? '#d9a860' : '#c09058', hw = w / 2;
  g.beginPath(); g.moveTo(-hw, 0); g.lineTo(hw, 0); g.lineTo(hw * 0.86, h); g.lineTo(-hw * 0.86, h); g.closePath();
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, shade(col, 0.15)); gr.addColorStop(1, shade(col, -0.25)); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.save(); g.clip(); g.strokeStyle = rgba(shade(col, -0.5), 0.45); g.lineWidth = lw * 0.7;
  const step = Math.max(6, h * 0.16); for (let yy = step; yy < h; yy += step) { g.beginPath(); for (let xx = -hw; xx <= hw; xx += step) { g.moveTo(xx, yy); g.quadraticCurveTo(xx + step / 2, yy - step * 0.35, xx + step, yy); } g.stroke(); }
  g.restore();
  g.beginPath(); rrect(g, -hw - lw, -h * 0.07, w + lw * 2, h * 0.16, h * 0.07); fs(g, shade(col, 0.22), lw);
  g.restore();
}

// ---------------------------------------------------------------- small pictures for the buttons and panels
function uiIcon(name, px) {
  const key = 'ui|' + name + '|' + px; if (ART.spr[key]) return ART.spr[key];
  const c = newCanvas(px, px), g = c.getContext('2d'), u = px / 32; g.scale(u, u); g.lineJoin = g.lineCap = 'round'; LW = 1.4;
  const lw = 1.4;
  switch (name) {
    case 'coin': ball(g, 16, 16, 10.5, 10.5, GOLD); g.beginPath(); g.arc(16, 16, 6.5, 0, TAU); g.strokeStyle = '#b8860b'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#b8860b'; g.font = '900 10px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 16, 16.8); shine(g, 11.5, 11.5, 2.6); break;
    case 'luck': drawClover(g, 16, 16.5, 9.5, lw, 4, false, false); line(g, 16, 16, 20, 28, DKGREEN, 1.6); break;
    case 'bell': g.beginPath(); g.moveTo(7, 23); g.quadraticCurveTo(9, 21, 9, 15); g.quadraticCurveTo(9, 6, 16, 6); g.quadraticCurveTo(23, 6, 23, 15); g.quadraticCurveTo(23, 21, 25, 23); g.closePath(); fs(g, GOLD); g.beginPath(); g.arc(16, 25.5, 2.6, 0, TAU); fs(g, '#b8860b'); line(g, 16, 6, 16, 3.5, INK, 2); shine(g, 12, 11, 2.4); break;
    case 'plank': drawBar(g, 5, 21, 27, 11, 3.2, 'wood', lw); break;
    case 'moss': drawBar(g, 5, 21, 27, 11, 3.4, 'moss', lw); break;
    case 'ice': drawBar(g, 5, 21, 27, 11, 3.2, 'ice', lw); break;
    case 'stake': drawStake(g, 16, 16, 6.5, lw); break;
    case 'cap': drawCap(g, 16, 14, 10, lw, 0); break;
    case 'seesaw': poly(g, [16, 17, 10, 27, 22, 27]); fs(g, '#8a5a32'); drawBar(g, 4, 20, 28, 13, 2.6, 'wood', lw); break;
    case 'pin': drawPinwheel(g, 16, 16, 0.4, 11, 1.6, lw); break;
    case 'fan': drawBellows(g, 13, 16, 0, 9, lw, 0); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; for (const k of [-4, 0, 4]) { g.beginPath(); g.moveTo(25, 16 + k); g.lineTo(30, 16 + k * 1.5); g.stroke(); } break;
    case 'shed': poly(g, [4, 15, 16, 5, 28, 15]); fs(g, '#d8463a'); g.beginPath(); rrect(g, 7, 15, 18, 12, 1.5); fs(g, '#f4e4bc'); g.beginPath(); rrect(g, 13, 19, 6, 8, 1); fs(g, '#8a5a32'); break;
    case 'hills': g.beginPath(); g.moveTo(2, 27); g.quadraticCurveTo(10, 8, 18, 27); g.closePath(); fs(g, GREEN); g.beginPath(); g.moveTo(12, 27); g.quadraticCurveTo(21, 12, 30, 27); g.closePath(); fs(g, DKGREEN); ball(g, 24, 8, 3.6, 3.6, GOLD, 1); break;
    case 'gear': g.save(); g.translate(16, 16); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 11.5 : 8.6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); fs(g, '#9a9aa2'); g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); fs(g, PAPER); g.restore(); break;
    case 'hands': for (const s of [-1, 1]) { g.save(); g.translate(16 + s * 5.5, 17); g.rotate(s * 0.3); g.beginPath(); rrect(g, -4, -8, 8, 13, 3.5); fs(g, '#f1c9a0'); g.restore(); } g.strokeStyle = GOLD; g.lineWidth = 2; for (const [x, y] of [[4, 6], [28, 6], [16, 3]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (16 - x) * 0.2, y + 3.5); g.stroke(); } break;
    case 'ripe': ball(g, 16, 18, 10, 9.6, '#d8463a'); line(g, 16, 10, 18, 5, STEM, 1.8); leaf(g, 18, 7, -0.3, 8, 3, GREEN, 1); ball(g, 23.5, 23.5, 5.4, 5.4, GOLD, 1.1); break;
    case 'shaker': drawMinifolk(g, 16, 29, 9, { head: 'apple', body: '#4f7fb8', arms: 1 }); break;
    case 'charm': g.beginPath(); g.arc(16, 9, 5, 0, TAU); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.stroke(); drawClover(g, 16, 20, 7.5, lw, 4, false, false); break;
    case 'star': g.save(); g.translate(16, 17); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 5 : 11.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); fs(g, GOLD); g.restore(); break;
    case 'lock': g.beginPath(); g.arc(16, 13, 5.5, Math.PI, 0); g.strokeStyle = INK; g.lineWidth = 4.2; g.stroke(); g.strokeStyle = '#9a9aa2'; g.lineWidth = 2.2; g.stroke(); g.beginPath(); rrect(g, 8, 13, 16, 13, 3); fs(g, '#b07a42'); g.beginPath(); g.arc(16, 19.5, 2, 0, TAU); g.fillStyle = INK; g.fill(); break;
    case 'wind': g.strokeStyle = INK; g.lineWidth = 4; for (const pass of [0, 1]) { if (pass) { g.strokeStyle = '#dff1fb'; g.lineWidth = 2.2; } g.beginPath(); g.moveTo(4, 12); g.lineTo(20, 12); g.arc(20, 8.5, 3.5, Math.PI / 2, -Math.PI * 0.9, true); g.stroke(); g.beginPath(); g.moveTo(4, 19); g.lineTo(24, 19); g.arc(24, 22.5, 3.5, -Math.PI / 2, Math.PI * 0.9); g.stroke(); } break;
    case 'book': g.beginPath(); rrect(g, 6, 6, 20, 21, 2.5); fs(g, '#4f7fb8'); g.beginPath(); rrect(g, 9, 6, 17, 18, 1.5); fs(g, PAPER, 1); line(g, 12.5, 11, 22.5, 11, rgba(INK, 0.5), 1.2); line(g, 12.5, 15, 22.5, 15, rgba(INK, 0.5), 1.2); line(g, 12.5, 19, 19, 19, rgba(INK, 0.5), 1.2); break;
    default: if (ICONS[name]) ICONS[name](g, lw); else if (PROD[name]) { const s = produceIcon(name, px); return ART.spr[key] = s; }
  }
  return ART.spr[key] = stickerize(c, Math.max(1.5, px * 0.035));
}
function uiURL(name) { return iconURL('u-' + name, () => uiIcon(name, 96), 96); }
function figureURL(head, body) { return iconURL('f-' + head + body, () => { const c = newCanvas(96, 110), g = c.getContext('2d'); drawMinifolk(g, 48, 102, 26, { head, body, arms: 0.9 }); return stickerize(c, 3); }, 96); }

// ---------------------------------------------------------------- more small pictures (32 units square)
const ICONS = {
  thorn(g) { const st = (x0, y0, cx, cy, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#7a3a5a'; g.lineWidth = 2.8; g.stroke(); }; st(5, 27, 10, 12, 26, 7); st(8, 6, 18, 14, 27, 26);
    for (const q of [[9, 19, -2.4], [14, 12, -0.6], [21, 8, 1.2], [14, 11, 2.2], [20, 18, -0.9], [24, 23, 0.4]]) { g.beginPath(); g.moveTo(q[0] - 1.6, q[1]); g.lineTo(q[0] + Math.cos(q[2]) * 6, q[1] + Math.sin(q[2]) * 6); g.lineTo(q[0] + 1.6, q[1] + 1); g.closePath(); fs(g, '#f6e7c0', 1); } },
  stall(g) { g.beginPath(); rrect(g, 6, 15, 20, 12, 2); fs(g, '#c9a060'); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(4 + i * 6, 8); g.lineTo(10 + i * 6, 8); g.lineTo(10 + i * 6, 13); g.quadraticCurveTo(7 + i * 6, 16.5, 4 + i * 6, 13); g.closePath(); fs(g, i % 2 ? PAPER : '#d8463a'); } ball(g, 12, 19, 3.2, 3.2, '#d8463a', 1); ball(g, 19.5, 19.5, 3, 3, '#f5a020', 1); },
  lamp(g) { line(g, 16, 3, 16, 7, INK, 2); g.beginPath(); rrect(g, 10, 7, 12, 3.5, 1.2); fs(g, '#8a5a32'); g.beginPath(); rrect(g, 9, 10.5, 14, 14, 3.5); fs(g, '#ffe48a'); g.beginPath(); g.arc(16, 18, 3.4, 0, TAU); g.fillStyle = '#fff8d0'; g.fill(); g.beginPath(); rrect(g, 10, 24.5, 12, 3.5, 1.2); fs(g, '#8a5a32'); },
  go(g) { g.beginPath(); g.moveTo(10, 6); g.lineTo(26, 16); g.lineTo(10, 26); g.closePath(); fs(g, PAPER, 1.6); },
  stop(g) { g.beginPath(); rrect(g, 8, 8, 16, 16, 3); fs(g, PAPER, 1.6); },
  again(g) { g.beginPath(); g.arc(16, 16, 9, -0.4, Math.PI * 1.45); g.strokeStyle = INK; g.lineWidth = 6.4; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 3.6; g.stroke(); g.beginPath(); g.moveTo(19, 4.5); g.lineTo(27.5, 10); g.lineTo(18.5, 14); g.closePath(); fs(g, PAPER, 1.4); },
  hint(g) { g.beginPath(); g.arc(16, 13, 8, Math.PI * 0.8, Math.PI * 0.2); g.lineTo(19.5, 23); g.lineTo(12.5, 23); g.closePath(); fs(g, '#ffe48a'); g.beginPath(); rrect(g, 12, 23, 8, 4.5, 1.5); fs(g, '#9a9aa2'); shine(g, 12.5, 10, 2.2); },
  follow(g) { g.beginPath(); g.moveTo(3, 16); g.quadraticCurveTo(16, 3, 29, 16); g.quadraticCurveTo(16, 29, 3, 16); g.closePath(); fs(g, PAPER); ball(g, 16, 16, 5.6, 5.6, '#4f7fb8', 1.2); g.beginPath(); g.arc(16, 16, 2.2, 0, TAU); g.fillStyle = INK; g.fill(); },
  back(g) { g.beginPath(); g.moveTo(4, 16); g.lineTo(15, 6); g.lineTo(15, 12); g.lineTo(27, 12); g.lineTo(27, 20); g.lineTo(15, 20); g.lineTo(15, 26); g.closePath(); fs(g, PAPER, 1.6); },
  fast(g) { for (const x of [5, 15]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 11, 16); g.lineTo(x, 24); g.closePath(); fs(g, PAPER, 1.5); } },
  broom(g) { line(g, 22, 5, 13, 18, INK, 4.2); line(g, 22, 5, 13, 18, '#b07a42', 2.2); g.beginPath(); g.moveTo(8, 16); g.lineTo(17, 21); g.lineTo(12, 29); g.lineTo(3, 24); g.closePath(); fs(g, '#f2c23a'); },
  ribbon(g) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(16 + s * 2, 17); g.lineTo(16 + s * 9, 29); g.lineTo(16 + s * 4.5, 26.5); g.lineTo(16 + s * 1, 29.5); g.closePath(); fs(g, '#3f6fb0'); } g.save(); g.translate(16, 13); g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? 9 : 10.6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); fs(g, '#4f7fb8'); g.beginPath(); g.arc(0, 0, 5.6, 0, TAU); fs(g, PAPER, 1); g.restore(); },
  solved(g) { ball(g, 16, 16, 11, 11, '#5aa335'); g.beginPath(); g.moveTo(10, 16.5); g.lineTo(14.5, 21); g.lineTo(22.5, 11.5); g.strokeStyle = INK; g.lineWidth = 5.4; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 3; g.stroke(); },
  four(g, lw) { drawClover(g, 16, 16.5, 10.5, lw, 4, false, false); },
  wish(g, lw) { drawClover(g, 16, 17, 10, lw, 3, false, false); },
  thrift(g) { drawBar(g, 5, 22, 27, 14, 3.2, 'wood', 1.4); g.save(); g.translate(21, 10); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 3 : 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); fs(g, GOLD, 1.2); g.restore(); },
  send(g) { g.beginPath(); g.arc(16, 9, 8, Math.PI, 0); g.closePath(); fs(g, GREEN); ball(g, 16, 20, 6.5, 6.5, '#d8463a'); line(g, 16, 13.5, 16, 9, STEM, 1.6); g.strokeStyle = PAPER; g.lineWidth = 1.6; for (const x of [6, 26]) { g.beginPath(); g.moveTo(x, 17); g.lineTo(x, 24); g.stroke(); } },
  build(g) { g.save(); g.translate(16, 16); g.rotate(-0.7); g.beginPath(); rrect(g, -2, -4, 4, 16, 1.5); fs(g, '#b07a42'); g.beginPath(); rrect(g, -8, -11, 16, 8, 2); fs(g, '#9a9aa2'); g.restore(); },
  map(g) { poly(g, [4, 8, 12, 5, 20, 8, 28, 5, 28, 24, 20, 27, 12, 24, 4, 27]); fs(g, PAPER); line(g, 12, 5, 12, 24, rgba(INK, 0.4), 1); line(g, 20, 8, 20, 27, rgba(INK, 0.4), 1); g.setLineDash([2.5, 2.5]); g.beginPath(); g.moveTo(8, 21); g.quadraticCurveTo(14, 10, 23, 13); g.strokeStyle = '#d8463a'; g.lineWidth = 1.8; g.stroke(); g.setLineDash([]); },
  tree(g) { g.beginPath(); rrect(g, 13.5, 17, 5, 11, 1.5); fs(g, '#8a5a32'); for (const [x, y, r] of [[10, 13, 6.5], [22, 13, 6.5], [16, 8.5, 7.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); fs(g, GREEN); } ball(g, 12, 14, 2.2, 2.2, '#d8463a', 0.8); ball(g, 20.5, 11, 2.2, 2.2, '#d8463a', 0.8); },
  fork(g) { line(g, 16, 28, 16, 17, INK, 5); line(g, 16, 28, 16, 17, '#b07a42', 3); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(16, 17); g.quadraticCurveTo(16 + s * 2, 9, 16 + s * 9, 5); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = s > 0 ? GOLD : '#b07a42'; g.lineWidth = 3; g.stroke(); } },
  pip(g) { drawMinifolk(g, 16, 30, 8.5, { head: 'pear', body: '#3f9a8a', arms: 0.7 }); },
  cart(g) { g.beginPath(); rrect(g, 5, 10, 20, 11, 2); fs(g, '#b07a42'); ball(g, 11, 24, 4, 4, '#6a4a32', 1.2); ball(g, 21, 24, 4, 4, '#6a4a32', 1.2); line(g, 25, 12, 30, 7, INK, 2.6); ball(g, 11, 9, 3, 3, '#d8463a', 1); ball(g, 18, 8.5, 3, 3, '#f5a020', 1); },
  text(g) { g.beginPath(); rrect(g, 6, 4, 20, 24, 2.5); fs(g, PAPER); for (const y of [10, 14, 18, 22]) line(g, 10, y, y === 22 ? 18 : 22, y, rgba(INK, 0.5), 1.3); },
  speaker(g) { poly(g, [5, 12, 11, 12, 18, 6, 18, 26, 11, 20, 5, 20]); fs(g, PAPER); g.beginPath(); g.arc(18, 16, 6, -0.9, 0.9); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(18, 16, 10, -0.8, 0.8); g.stroke(); },
};

// ---------------------------------------------------------------- the hill's own furniture, in pixels
function drawNettles(g, x, y, w, h, s, lw, rnd) {
  g.save(); g.beginPath(); rrect(g, x, y, w, h, s * 0.02); g.clip();
  g.fillStyle = 'rgba(46,96,40,.34)'; g.fillRect(x, y, w, h);
  const n = Math.max(6, Math.round(w * h / (s * s) * 520));
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w, py = y + rnd() * h, k = s * (0.012 + rnd() * 0.008), a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
    line(g, px, py + k, px + Math.cos(a) * k * 1.6, py + k + Math.sin(a) * k * 1.6, 'rgba(40,84,34,.8)', lw * 0.8);
    for (const sgn of [-1, 1]) leaf(g, px + Math.cos(a) * k, py + k + Math.sin(a) * k, a + sgn * 0.9, k * 1.2, k * 0.42, i % 3 ? '#4d8f3a' : '#5fa446', lw * 0.5);
  }
  g.restore();
  g.save(); g.setLineDash([s * 0.012, s * 0.012]); g.beginPath(); rrect(g, x, y, w, h, s * 0.02); g.strokeStyle = 'rgba(36,70,30,.75)'; g.lineWidth = lw; g.stroke(); g.restore();
}
// a tangle of bramble, w by h pixels
function brambleSprite(w, h, seed) {
  const key = 'br|' + Math.round(w) + '|' + Math.round(h) + '|' + seed; if (ART.spr[key]) return ART.spr[key];
  const c = newCanvas(w, h), g = c.getContext('2d'), r = mulberry32(seed), lw = Math.max(1, h * 0.03); g.lineCap = g.lineJoin = 'round';
  const n = Math.max(3, Math.round(w / h * 3.2));
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const x0 = (i + r() * 0.6 - 0.3) / n * w, x1 = x0 + (r() - 0.5) * w * 0.5, top = h * (0.08 + r() * 0.3);
    g.beginPath(); g.moveTo(x0, h * 1.05); g.bezierCurveTo(x0 + (r() - 0.5) * h, h * 0.3, x1 - h * 0.6, top - h * 0.2, x1, top + h * 0.2 + r() * h * 0.3);
    g.strokeStyle = INK; g.lineWidth = h * 0.085 + lw; g.stroke(); g.strokeStyle = pass ? '#6a8a3a' : '#4f6f2c'; g.lineWidth = h * 0.085; g.stroke();
    for (let k = 0; k < 3; k++) { const t = 0.3 + k * 0.25, px = x0 + (x1 - x0) * t + (r() - 0.5) * h * 0.2, py = h * (1.0 - t * 0.75) + (r() - 0.5) * h * 0.1; LW = lw * 0.7; leaf(g, px, py, r() * TAU, h * 0.2, h * 0.075, pass ? '#5a9a3a' : '#3f7a2a', lw * 0.6); if (r() < 0.35) { g.beginPath(); g.arc(px + h * 0.07, py - h * 0.03, h * 0.045, 0, TAU); g.fillStyle = r() < 0.5 ? '#5a2a5a' : '#b83a4a'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 0.5; g.stroke(); } }
  }
  return ART.spr[key] = c;
}
// a thorn thicket: dark canes with pale spikes, nothing like the leafy hedge
function thornSprite(w, h, seed) {
  const key = 'th|' + Math.round(w) + '|' + Math.round(h) + '|' + seed; if (ART.spr[key]) return ART.spr[key];
  const c = newCanvas(w, h), g = c.getContext('2d'), r = mulberry32(seed + 3), u = Math.min(w, h * 1.4), lw = Math.max(1, u * 0.022); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = 'rgba(46,22,40,.55)'; rrect(g, lw, lw, w - lw * 2, h - lw * 2, u * 0.12); g.fill();
  const n = Math.max(5, Math.round(w * h / (u * u) * 9));
  for (let i = 0; i < n; i++) {
    const x0 = r() * w, y0 = r() * h, a = r() * TAU, L = u * (0.35 + r() * 0.4), x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, mx = (x0 + x1) / 2 + (r() - 0.5) * L * 0.6, my = (y0 + y1) / 2 + (r() - 0.5) * L * 0.6;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.strokeStyle = INK; g.lineWidth = u * 0.06 + lw; g.stroke(); g.strokeStyle = i % 3 ? '#7a3a5a' : '#5a2a4a'; g.lineWidth = u * 0.06; g.stroke();
    for (let k = 0; k < 4; k++) { const t = 0.15 + k * 0.22, q = 1 - t, px = q * q * x0 + 2 * q * t * mx + t * t * x1, py = q * q * y0 + 2 * q * t * my + t * t * y1, sa = a + (k % 2 ? 1 : -1) * (1.1 + r() * 0.5), sl = u * 0.09;
      g.beginPath(); g.moveTo(px - Math.cos(a) * sl * 0.3, py - Math.sin(a) * sl * 0.3); g.lineTo(px + Math.cos(sa) * sl, py + Math.sin(sa) * sl); g.lineTo(px + Math.cos(a) * sl * 0.3, py + Math.sin(a) * sl * 0.3); g.closePath(); g.fillStyle = '#f6e7c0'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 0.7; g.stroke(); }
  }
  return ART.spr[key] = c;
}
// a wooden board with writing on it; (x, y) is the middle
function drawSign(g, x, y, w, h, text, sub, lw, col) {
  g.save(); g.translate(x, y);
  g.beginPath(); rrect(g, -w / 2, -h / 2, w, h, h * 0.2); const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, col || '#f6e7c0'); gr.addColorStop(1, shade(col || '#f6e7c0', -0.12)); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.stroke();
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * (w / 2 - h * 0.2), 0, h * 0.045, 0, TAU); g.fillStyle = rgba(INK, 0.55); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK;
  let fz = h * (sub ? 0.4 : 0.52); g.font = `900 ${fz}px ${FONT}`; const tw = g.measureText(text).width, room = w - h * 0.75; if (tw > room) { fz *= room / tw; g.font = `900 ${fz}px ${FONT}`; }
  g.fillText(text, 0, sub ? -h * 0.15 : h * 0.03);
  if (sub) { let sz = h * 0.27; g.font = `800 ${sz}px ${FONT}`; const sw = g.measureText(sub).width; if (sw > room) { sz *= room / sw; g.font = `800 ${sz}px ${FONT}`; } g.fillStyle = '#6a4a32'; g.fillText(sub, 0, h * 0.24); }
  g.restore();
}
const FONT = '"Nunito","Varela Round","Trebuchet MS","Segoe UI",Roboto,system-ui,sans-serif';
// a rosette for a stretch's ribbons: kind 'solved' | 'four' | 'thrift', lit or not
function drawRosette(g, x, y, r, kind, lit, lw) {
  const col = !lit ? '#cdbf9c' : kind === 'solved' ? '#5aa335' : kind === 'four' ? '#3f9a5a' : '#f2c23a';
  g.save(); g.translate(x, y); g.globalAlpha = lit ? 1 : 0.6;
  g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r * 0.84 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fillStyle = lit ? PAPER : '#e4d8b8'; g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = lw * 0.6; g.stroke();
  if (kind === 'solved') { g.beginPath(); g.moveTo(-r * 0.3, 0); g.lineTo(-r * 0.06, r * 0.24); g.lineTo(r * 0.32, -r * 0.24); g.strokeStyle = lit ? '#3f7f25' : rgba(INK, 0.35); g.lineWidth = r * 0.2; g.stroke(); }
  else if (kind === 'four') drawClover(g, 0, r * 0.03, r * 0.42, lw * 0.5, 4, !lit, false);
  else { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, q = i % 2 ? r * 0.2 : r * 0.46; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = lit ? GOLD : '#cdbf9c'; g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = lw * 0.5; g.stroke(); }
  g.restore();
}
// the outline of a tool that is not there yet (a hint, or something being dragged)
function toolOutline(g, type, x, y, a, s) {
  const T = TOOL[type];
  if (T.kind === 'bar' || T.kind === 'seesaw') { const c = Math.cos(a) * T.len / 2 * s, sn = Math.sin(a) * T.len / 2 * s; capsulePath(g, x - c, y - sn, x + c, y + sn, T.r * s); }
  else if (T.kind === 'pin') { g.beginPath(); g.arc(x, y, T.len * s, 0, TAU); }
  else { g.beginPath(); g.arc(x, y, T.r * s, 0, TAU); if (T.kind === 'fan') { g.moveTo(x + Math.cos(a) * T.r * s, y + Math.sin(a) * T.r * s); g.lineTo(x + Math.cos(a) * T.r * s * 2.4, y + Math.sin(a) * T.r * s * 2.4); } }
}
;(window.__stage = window.__stage || []).push('art.js loaded');
