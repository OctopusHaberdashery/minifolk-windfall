// Minifolk Windfall — the picture. The hill is one tall column of stretches; the screen is a window on it that
// scrolls. What never moves on a stretch (grass, posts, pipes, fixed beams) is painted once onto a tile; what moves is
// drawn over it every frame. The physics runs in fixed steps and fruit is drawn between its last two positions.
'use strict';

const V = { cv: null, g: null, w: 0, h: 0, dpr: 1, s: 0, ox: 0, oy: 0, ah: 0, land: false, ins: null, t: 0, mx: 0.045,
  camY: 0, camV: 0, camTo: null, follow: null, tiles: new Map(), built: 0, idle: [], sky: null, skyKey: '' };
const FX = { p: [], flash: 0, sel: null, drag: null, purse: null };
const HILL = { y: [], head: [], total: 0 };
const wx = x => V.ox + x * V.s, wy = Y => V.oy + (Y - V.camY) * V.s;
const toWorld = (px, py) => [(px - V.ox) / V.s, (py - V.oy) / V.s + V.camY];
function pen() { return Math.max(1.1, Math.min(2.4, V.s * 0.0052)); }

// where each stretch sits on the hill, in metres from the top. An orchard's first stretch has a landing above it.
function layoutHill() {
  let y = 0;
  STRETCHES.forEach((d, i) => { const head = d.n === 0 ? (i === 0 ? 0.6 : 0.42) : 0; y += head; HILL.head[i] = head; HILL.y[i] = y; y += BOARD.h; });
  HILL.total = y;
}
function stretchAt(Y) { for (let i = 0; i < STRETCHES.length; i++) if (Y >= HILL.y[i] - HILL.head[i] && Y < HILL.y[i] + BOARD.h) return i; return -1; }
function viewH() { return V.ah / V.s; }
function hillBottom() { const f = frontier(); return f < STRETCHES.length ? HILL.y[f] + BOARD.h + 0.3 : HILL.total + 0.25; }
function camClamp(y) { return Math.max(-0.04, Math.min(Math.max(-0.04, hillBottom() - viewH()), y)); }
function camCentre(i) { return HILL.y[i] - (viewH() - BOARD.h) / 2; }
function camGo(y, snap) { V.follow = null; if (snap) { V.camY = y; V.camTo = null; V.camV = 0; } else V.camTo = y; }

const THEMES = {
  spring:  { sky: ['#9fd3ee', '#dff2f2'], grass: '#86c45c', grass2: '#7aba52', line: 'rgba(63,127,37,.26)', tuft: ['rgba(63,127,37,.55)', 'rgba(190,232,140,.6)'], flowers: ['#fbf3df', '#ffd76a', '#f6a8c0'], leaf: ['#3f7f25', '#5aa335', '#6fbd42'], far: ['#a9d68a', '#8cc86a'] },
  blossom: { sky: ['#b9dcf2', '#f6e6ee'], grass: '#8cc66a', grass2: '#80bc60', line: 'rgba(70,120,50,.26)', tuft: ['rgba(70,120,50,.55)', 'rgba(210,236,170,.6)'], flowers: ['#f8c8dc', '#fbf3df', '#e89ac0', '#f8c8dc'], leaf: ['#5a8f3a', '#f0a8c8', '#f8cade'], far: ['#c3dba0', '#a8cf86'] },
  autumn:  { sky: ['#c8dcec', '#f6ead0'], grass: '#a8b85a', grass2: '#9cae52', line: 'rgba(110,100,40,.26)', tuft: ['rgba(110,100,40,.55)', 'rgba(226,214,140,.6)'], flowers: ['#e8843a', '#f2c23a', '#c8562a'], leaf: ['#9a5a2a', '#d8862a', '#e8a83a'], far: ['#d6c27a', '#c8ae62'] },
  breeze:  { sky: ['#a8dcf4', '#e8f8fa'], grass: '#9ad080', grass2: '#8ec874', line: 'rgba(60,130,80,.24)', tuft: ['rgba(60,130,80,.5)', 'rgba(214,244,190,.65)'], flowers: ['#ffffff', '#bfe6f6', '#ffe48a'], leaf: ['#3f8a4a', '#62b060', '#86c878'], far: ['#b6e0b0', '#9ad49a'] },
  vine:    { sky: ['#a6d8e0', '#e6f2c8'], grass: '#6fb04a', grass2: '#64a642', line: 'rgba(40,100,30,.28)', tuft: ['rgba(40,100,30,.55)', 'rgba(170,220,120,.6)'], flowers: ['#ffe48a', '#fbf3df', '#f2c23a'], leaf: ['#2f6f25', '#4a9330', '#62ad3a'], far: ['#98cc78', '#7cbc5c'] },
  mill:    { sky: ['#9ccbe6', '#d8eef0'], grass: '#78b874', grass2: '#6cae6a', line: 'rgba(40,110,80,.26)', tuft: ['rgba(40,110,80,.55)', 'rgba(180,230,190,.6)'], flowers: ['#bfe6f6', '#fbf3df', '#8fc0e8'], leaf: ['#2f7850', '#48986a', '#62b080'], far: ['#9cd0a8', '#80c094'] },
  dusk:    { sky: ['#f0b890', '#f8e0b0'], grass: '#a0a850', grass2: '#949c48', line: 'rgba(100,90,30,.28)', tuft: ['rgba(100,90,30,.55)', 'rgba(220,204,130,.6)'], flowers: ['#e8843a', '#fbf3df', '#d8463a'], leaf: ['#6a6a2a', '#8a8a34', '#a8a040'], far: ['#d8b070', '#c89c5c'] },
  fair:    { sky: ['#8a78b8', '#f0b8a0'], grass: '#7aa860', grass2: '#709e58', line: 'rgba(50,90,50,.28)', tuft: ['rgba(50,90,50,.55)', 'rgba(190,220,150,.6)'], flowers: ['#ffd76a', '#f6a8c0', '#bfe6f6', '#fbf3df'], leaf: ['#3a6a3a', '#508a48', '#68a058'], far: ['#a890b8', '#9080a8'] },
};
function themeOf(i) { return THEMES[ORCHARDS[STRETCHES[Math.max(0, Math.min(STRETCHES.length - 1, i))].o].theme] || THEMES.spring; }

// insets: how much of each edge the bars cover, in CSS pixels
function resizeView(ins) {
  const cv = V.cv, w = window.innerWidth, h = window.innerHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
  const keep = V.s ? (V.camY + viewH() / 2) : 0;
  V.w = w; V.h = h; V.dpr = dpr; V.land = w > h * 1.08; V.ins = ins;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const aw = w - ins.l - ins.r, ah = h - ins.t - ins.b, s = Math.max(40, Math.min(aw / (BOARD.w + 2 * V.mx + 0.01), ah / (BOARD.h + 0.02)));
  if (Math.abs(s - V.s) > 0.01) { V.tiles.clear(); ART.spr = {}; }               // every picture is drawn for one size of screen
  V.s = s; V.ox = ins.l + (aw - BOARD.w * s) / 2; V.oy = ins.t; V.ah = ah;
  if (!HILL.y.length) layoutHill();
  if (G.mode === 'build') V.camY = camCentre(B.i); else V.camY = camClamp(keep - viewH() / 2);
  V.camTo = null; V.skyKey = '';
}

// ---------------------------------------------------------------- tiles: everything on a stretch that never moves
function pipeRuns(i) {
  const def = STRETCHES[i], out = [], prev = i > 0 ? STRETCHES[i - 1] : null; if (def.tree) return out;
  const seen = {};
  const add = (d, gold) => {
    const key = d.x + (gold ? 'g' : ''); if (seen[key]) { seen[key].r = Math.max(seen[key].r, PROD[d.k].r); return; }
    let gx = d.x; if (prev) { const gt = prev.gates.find(q => !q.sell && q.kinds.indexOf(d.k) >= 0); if (gt) gx = (gt.x0 + gt.x1) / 2; }
    out.push(seen[key] = { x: d.x, gx, r: PROD[d.k].r, gold });
  };
  for (const d of def.drops) add(d, false);
  if (def.lucky) for (const d of def.lucky) add(d, true);
  return out;
}
function tufts(g, r, n, x0, y0, w, h, s, lw, cols) {
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * w, y = y0 + r() * h, q = s * (0.008 + r() * 0.008);
    g.strokeStyle = cols[k % 2]; g.lineWidth = lw * 0.8;
    g.beginPath(); g.moveTo(x - q, y); g.lineTo(x - q * 0.4, y - q * 1.6); g.moveTo(x, y); g.lineTo(x, y - q * 2); g.moveTo(x + q, y); g.lineTo(x + q * 0.5, y - q * 1.5); g.stroke();
  }
}
function buildTile(i) {
  const def = STRETCHES[i], th = themeOf(i), head = HILL.head[i], s = V.s, dpr = V.dpr, mx = V.mx, lw = pen();
  const c = newCanvas(Math.round((BOARD.w + 2 * mx) * s * dpr), Math.round((BOARD.h + head) * s * dpr)), g = c.getContext('2d');
  g.scale(dpr, dpr); g.translate(mx * s, head * s); g.lineJoin = g.lineCap = 'round';
  const Wd = BOARD.w * s, Ht = BOARD.h * s, r = mulberry32(101 + i * 37);
  // the landing above an orchard's first stretch
  if (head) {
    const hh = head * s;
    if (i === 0) { g.beginPath(); g.moveTo(-mx * s, 1); g.lineTo(-mx * s, -hh * 0.3); g.bezierCurveTo(Wd * 0.25, -hh * 0.62, Wd * 0.7, -hh * 0.5, Wd + mx * s, -hh * 0.22); g.lineTo(Wd + mx * s, 1); g.closePath(); g.fillStyle = th.grass; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.2; g.stroke(); }
    else { g.fillStyle = th.grass2; g.fillRect(-mx * s, -hh, Wd + 2 * mx * s, hh + 1); g.fillStyle = 'rgba(196,160,110,.5)'; g.beginPath(); g.ellipse(Wd * 0.5, -hh * 0.42, Wd * 0.62, hh * 0.2, 0, 0, TAU); g.fill(); }
    tufts(g, r, 24, 0, -hh * (i === 0 ? 0.26 : 0.95), Wd, hh * (i === 0 ? 0.24 : 0.9), s, lw, th.tuft);
  }
  // the hillside
  g.save(); g.beginPath(); g.rect(0, 0, Wd, Ht); g.clip();
  g.fillStyle = th.grass; g.fillRect(0, 0, Wd, Ht);
  g.globalAlpha = 0.6; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(r() * Wd, r() * Ht, s * (0.2 + r() * 0.25), s * (0.08 + r() * 0.1), r() - 0.5, 0, TAU); g.fillStyle = k % 2 ? th.grass2 : 'rgba(255,255,220,.12)'; g.fill(); } g.globalAlpha = 1;
  g.strokeStyle = th.line; g.lineWidth = lw;
  for (let k = 0; k < 10; k++) { const yy = (0.1 + k * 0.155 + r() * 0.03) * s; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(Wd * 0.3, yy + s * 0.03, Wd * 0.7, yy - s * 0.02, Wd, yy + s * 0.02); g.stroke(); }
  tufts(g, r, 150, 0, 0.02 * s, Wd, 1.36 * s, s, lw, th.tuft);
  for (let k = 0; k < 24; k++) { const x = r() * Wd, y = (0.05 + r() * 1.3) * s, q = s * 0.007, col = th.flowers[k % th.flowers.length]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.257) * q, y + Math.sin(p * 1.257) * q, q * 0.7, 0, TAU); g.fillStyle = col; g.fill(); } g.beginPath(); g.arc(x, y, q * 0.6, 0, TAU); g.fillStyle = '#f2c23a'; g.fill(); }
  // nettle patches
  def.zones.forEach((z, k) => drawNettles(g, z[0] * s, z[1] * s, (z[2] - z[0]) * s, (z[3] - z[1]) * s, s, lw, mulberry32(7 + i * 11 + k)));
  // the pit along the bottom that the brambles grow out of
  const pit = g.createLinearGradient(0, (BOARD.rim - 0.03) * s, 0, Ht); pit.addColorStop(0, 'rgba(70,46,26,0)'); pit.addColorStop(0.25, 'rgba(70,46,26,.85)'); pit.addColorStop(1, 'rgba(50,32,18,.95)'); g.fillStyle = pit; g.fillRect(0, (BOARD.rim - 0.03) * s, Wd, Ht);
  g.fillStyle = grainPattern(g); g.globalAlpha = 0.07; g.fillRect(0, 0, Wd, Ht); g.globalAlpha = 1;
  g.restore();
  // the frame: a post down each side
  const pw = s * 0.034;
  for (const px of [-pw + s * 0.012, Wd - s * 0.012]) {
    g.beginPath(); g.rect(px, -1, pw, Ht + 2); const pg = g.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#b98548'); pg.addColorStop(0.5, '#a06f38'); pg.addColorStop(1, '#7a4f2a'); g.fillStyle = pg; g.fill();
    line(g, px, -1, px, Ht + 1, INK, lw * 1.2); line(g, px + pw, -1, px + pw, Ht + 1, INK, lw * 1.2);
    g.strokeStyle = 'rgba(61,42,31,.3)'; g.lineWidth = lw * 0.7; for (let yy = s * 0.05; yy < Ht; yy += s * 0.11) { g.beginPath(); g.moveTo(px + pw * 0.3, yy); g.lineTo(px + pw * 0.3, yy + s * 0.05); g.stroke(); }
  }
  const shadow = on => { g.shadowColor = on ? 'rgba(40,25,10,.32)' : 'transparent'; g.shadowBlur = on ? s * 0.012 * dpr : 0; g.shadowOffsetY = on ? s * 0.006 * dpr : 0; };
  shadow(true);
  // what comes in at the top: a tree's bough, or the pipes from the baskets above
  if (def.tree) {
    const rr = mulberry32(31 + i * 7), xs = def.drops.map(d => d.x), b0 = Math.min.apply(null, xs), b1 = Math.max.apply(null, xs), by = BOARD.boughY * s, side = (b0 + b1) / 2 > 0.6 ? 0 : 1, tx = side ? Wd - s * 0.075 : s * 0.075;
    g.beginPath(); g.moveTo(tx - s * 0.05, by + s * 0.03); g.quadraticCurveTo(tx - s * 0.03, -head * s * 0.4, tx - s * 0.065, -head * s * 0.85); g.lineTo(tx + s * 0.065, -head * s * 0.85); g.quadraticCurveTo(tx + s * 0.03, -head * s * 0.4, tx + s * 0.05, by + s * 0.03); g.closePath(); g.fillStyle = '#8a5a32'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.2; g.stroke();
    drawBar(g, -s * 0.01, by + s * 0.004, Wd + s * 0.01, by - s * 0.004, s * 0.011, 'wood', lw);
    drawBar(g, (b0 - 0.05) * s, by, (b1 + 0.05) * s, by, s * 0.017, 'wood', lw);
    shadow(false);
    const top = -Math.min(head, 0.5) * s;
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < 22; k++) { const x = (-0.05 + rr() * 1.3) * s, q = s * (0.06 + rr() * 0.04), y = Math.min(top * (0.25 + rr() * 0.75) + pass * s * 0.03 + s * 0.035, by - q * 0.55); g.beginPath(); g.arc(x, y, q, 0, TAU); g.fillStyle = th.leaf[pass]; g.fill(); if (!pass) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); } }
    for (let k = 0; k < 16; k++) { const x = (b0 - 0.08 + rr() * (b1 - b0 + 0.16)) * s, a = -Math.PI / 2 + (rr() - 0.5) * 1.6; LW = lw; leaf(g, x, by - s * 0.012, a, s * 0.045, s * 0.016, th.leaf[1 + k % 2], lw * 0.8); }
    for (let k = 0; k < 9; k++) { const x = rr() * Wd, y = top * (0.3 + rr() * 0.6) + s * 0.03, kind = def.drops[k % def.drops.length].k, sp = produceSprite(kind, PROD[kind].r * s * 0.75 * dpr, false); g.drawImage(sp.c, x - sp.half / dpr, y - sp.half / dpr, sp.half * 2 / dpr, sp.half * 2 / dpr); }
    shadow(true);
  } else {
    drawBar(g, -s * 0.03, 0, Wd + s * 0.03, 0, s * 0.016, 'wood', lw * 1.1);
    for (const p of pipeRuns(i)) { const pr = Math.max(0.034, p.r * 1.12) * s, pts = [p.gx * s, -s * 0.02, p.gx * s, 0.05 * s]; if (Math.abs(p.gx - p.x) > 0.005) pts.push(p.x * s, 0.05 * s); pts.push(p.x * s, (BOARD.dropY - 0.05) * s); drawPipe(g, pts, pr, lw, p.gold); drawMouth(g, p.x * s, (BOARD.dropY - 0.05) * s, pr, lw, p.gold); }
  }
  if (def.wind) drawWindsock(g, def.wind, s, lw);
  // fixed things that never move
  for (const p of def.fixed) {
    if (p.t === 'stake') drawStake(g, p.x * s, p.y * s, 0.012 * s, lw);
    else if (p.t === 'beam') drawBar(g, p.x1 * s, p.y1 * s, p.x2 * s, p.y2 * s, p.r * s, p.mat, lw);
    else if (p.t === 'trap') { g.beginPath(); g.arc(p.x * s, p.y * s, s * 0.013, 0, TAU); g.fillStyle = '#6a6a76'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
  }
  for (const x of def.posts) drawBar(g, x * s, (BOARD.rim - 0.012) * s, x * s, Ht, 0.011 * s, 'wicker', lw);
  shadow(false);
  // a tag with the stretch's number, and the orchard's name board on the landing
  drawSign(g, (def.tree && def.drops[0].x < 0.3 ? BOARD.w - 0.1 : 0.1) * s, (def.tree ? 0.215 : 0.2) * s, 0.14 * s, 0.052 * s, def.label, null, lw, '#f6e7c0');
  if (head) { const o = ORCHARDS[def.o]; drawSign(g, Wd * 0.5, -head * s * (i === 0 ? 0.2 : 0.56), Math.min(Wd * 0.66, s * 0.8), s * 0.14, o.name, 'Orchard ' + (def.o + 1), lw * 1.1, '#f6e7c0'); }
  return c;
}
function drawWindsock(g, w, s, lw) {
  const x = (w > 0 ? 0.06 : BOARD.w - 0.06) * s, y = 0.3 * s, dir = w >= 0 ? 1 : -1, str = Math.min(1, Math.abs(w) / 8), L = s * 0.085, droop = (1 - str) * 1.2;
  line(g, x, y + s * 0.07, x, y - s * 0.012, INK, lw * 3); line(g, x, y + s * 0.07, x, y - s * 0.012, '#8a5a32', lw * 1.6);
  g.save(); g.translate(x, y); g.scale(dir, 1); g.rotate(droop);
  for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, h0 = s * 0.022 * (1 - a * 0.55), h1 = s * 0.022 * (1 - b * 0.55); g.beginPath(); g.moveTo(a * L, -h0); g.lineTo(b * L, -h1); g.lineTo(b * L, h1); g.lineTo(a * L, h0); g.closePath(); g.fillStyle = i % 2 ? '#fbf3df' : '#d8463a'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
  g.restore();
}
function tileFor(i) {
  let t = V.tiles.get(i);
  if (t) { t.used = V.t; return t.c; }
  if (V.built > 0) return null;                                    // one new tile a frame, so scrolling never stalls
  V.built++;
  if (V.tiles.size >= 4) { let old = -1, ot = Infinity; for (const [k, v] of V.tiles) if (v.used < ot) { ot = v.used; old = k; } V.tiles.delete(old); }
  t = { c: buildTile(i), used: V.t }; V.tiles.set(i, t); return t.c;
}

// ---------------------------------------------------------------- particles (in hill metres), and coins that fly to the purse (in pixels)
function fxAdd(o) { if (FX.p.length < 460) FX.p.push(Object.assign({ vx: 0, vy: 0, life: 0, max: 1, size: 0.01, g: 0, rot: 0, vr: 0, drag: 0 }, o)); }
function fxBurst(x, y, n, col, sp, type, size) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.7); fxAdd({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.2, max: 0.4 + Math.random() * 0.4, col: Array.isArray(col) ? col[i % col.length] : col, type: type || 'dot', size: (size || 0.008) * (0.6 + Math.random() * 0.8), g: 1.5, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12, drag: 1.5 }); } }
function fxText(x, y, text, col, big) { fxAdd({ x, y, vy: -0.16, max: big ? 1.6 : 1.0, type: 'text', text, col: col || '#fff6dc', size: big ? 0.07 : 0.046 }); }
function fxCoins(x, y, n) {
  if (!FX.purse) return; const k = Math.min(4, n), px = wx(x), py = wy(y); if (py < -20 || py > V.h + 20) return;
  for (let i = 0; i < k; i++) fxAdd({ type: 'fly', x0: px + (Math.random() - 0.5) * 16, y0: py + (Math.random() - 0.5) * 10, max: 0.55 + Math.random() * 0.25 + i * 0.05, bend: (Math.random() - 0.5) * 90 });
}
function fxConfetti(y0, n) { for (let i = 0; i < n; i++) fxAdd({ x: Math.random() * BOARD.w, y: y0 + Math.random() * 0.2, vx: (Math.random() - 0.5) * 0.8, vy: -0.4 - Math.random() * 0.7, max: 2.6, type: 'conf', col: ['#d8463a', '#f2c23a', '#4f7fb8', '#5aa335', '#fbf3df'][i % 5], size: 0.012, g: 1.1, drag: 0.8, rot: Math.random() * 6, vr: 9 }); }
function fxUpdate(dt) {
  for (let i = FX.p.length - 1; i >= 0; i--) {
    const p = FX.p[i]; p.life += dt; if (p.life >= p.max) { if (p.type === 'fly') UI.pursePop = 1; FX.p[i] = FX.p[FX.p.length - 1]; FX.p.pop(); continue; }
    if (p.type === 'fly') continue;
    p.vy += p.g * dt; if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  if (FX.flash > 0) FX.flash = Math.max(0, FX.flash - dt * 1.6);
}
function fxDraw(g) {
  const s = V.s; let coin = null;
  for (const p of FX.p) {
    const k = p.life / p.max;
    if (p.type === 'fly') { if (!FX.purse) continue; coin = coin || uiIcon('coin', Math.round(18 * V.dpr)); const e = k * k * (3 - 2 * k), x = p.x0 + (FX.purse[0] - p.x0) * e + Math.sin(k * Math.PI) * p.bend, y = p.y0 + (FX.purse[1] - p.y0) * e - Math.sin(k * Math.PI) * 26, z = 18 * (1 - k * 0.35); g.globalAlpha = Math.min(1, k * 8); g.drawImage(coin, x - z / 2, y - z / 2, z, z); continue; }
    const x = wx(p.x), y = wy(p.y), a = k < 0.7 ? 1 : (1 - k) / 0.3;
    if (y < -60 || y > V.h + 60) continue;
    g.globalAlpha = Math.max(0, a);
    if (p.type === 'text') {
      const sz = Math.max(11, p.size * s) * (k < 0.12 ? 0.6 + k / 0.12 * 0.4 : 1); g.font = `900 ${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = INK; g.lineWidth = sz * 0.28; g.strokeText(p.text, x, y); g.fillStyle = p.col; g.fillText(p.text, x, y);
    } else if (p.type === 'leaf') { g.save(); g.translate(x, y); g.rotate(p.rot); g.beginPath(); g.ellipse(0, 0, p.size * s, p.size * s * 0.45, 0, 0, TAU); g.fillStyle = p.col; g.fill(); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1; g.stroke(); g.restore(); }
    else if (p.type === 'streak') { g.globalAlpha = a * 0.5; g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - p.vx * s * 0.12, y - p.vy * s * 0.12); g.stroke(); }
    else if (p.type === 'star') { g.save(); g.translate(x, y); g.rotate(p.rot); const r = p.size * s * (1 - k * 0.5); g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.35 : r; g.lineTo(Math.cos(i * Math.PI / 4) * q, Math.sin(i * Math.PI / 4) * q); } g.closePath(); g.fillStyle = p.col; g.fill(); g.restore(); }
    else if (p.type === 'ring') { g.beginPath(); g.arc(x, y, p.size * s * (0.4 + k * 1.6), 0, TAU); g.strokeStyle = p.col; g.lineWidth = 2.5 * (1 - k); g.stroke(); }
    else if (p.type === 'conf') { g.save(); g.translate(x, y); g.rotate(p.rot); g.fillStyle = p.col; g.fillRect(-p.size * s, -p.size * s * 0.4, p.size * s * 2, p.size * s * 0.8); g.restore(); }
    else { g.beginPath(); g.arc(x, y, p.size * s * (1 - k * 0.6), 0, TAU); g.fillStyle = p.col; g.fill(); }
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- one stretch, in its own corner: (0, 0) is its top left, s pixels to the metre
function drawPiece(g, p, s, lw, alpha) {
  switch (p.t) {
    case 'stake': drawStake(g, p.x * s, p.y * s, p.r * s, lw); break;
    case 'cap': drawCap(g, p.x * s, p.y * s, p.r * s, lw, p.pop || 0); break;
    case 'plank': case 'moss': case 'ice': { const e = p.sh[0]; drawBar(g, e.x1 * s, e.y1 * s, e.x2 * s, e.y2 * s, p.r * s, TOOL[p.t].mat, lw); break; }
    case 'seesaw': {
      const R = p.rotor, a = R.pa + (R.a - R.pa) * alpha, c = Math.cos(a) * p.len / 2, sn = Math.sin(a) * p.len / 2;
      poly(g, [p.x * s, (p.y + 0.004) * s, (p.x - 0.03) * s, (p.y + 0.06) * s, (p.x + 0.03) * s, (p.y + 0.06) * s]); g.fillStyle = '#8a5a32'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
      drawBar(g, (p.x - c) * s, (p.y - sn) * s, (p.x + c) * s, (p.y + sn) * s, p.r * s, 'wood', lw); g.beginPath(); g.arc(p.x * s, p.y * s, s * 0.008, 0, TAU); g.fillStyle = '#6a6a76'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
      break;
    }
    case 'trap': {
      const R = p.rotor, a = R.pa + (R.a - R.pa) * alpha, d = p.dir || 1;
      drawBar(g, R.x * s, R.y * s, (R.x + Math.cos(a) * d * p.len) * s, (R.y + Math.sin(a) * d * p.len) * s, p.r * s, 'wood', lw);
      g.beginPath(); g.arc(R.x * s, R.y * s, s * 0.011, 0, TAU); g.fillStyle = '#9a9aa2'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
      break;
    }
    case 'pin': { const R = p.rotor; drawPinwheel(g, p.x * s, p.y * s, R.pa + (R.a - R.pa) * alpha, p.len * s, p.r * s, lw); break; }
    case 'wheel': { const R = p.rotor; drawWheel(g, p.x * s, p.y * s, R.pa + (R.a - R.pa) * alpha, (p.len || 0.1) * s, p.r * s, p.n || 4, lw); break; }
    case 'fan': {
      const z = p.zone; g.save(); g.translate(z.x * s, z.y * s); g.rotate(p.a || 0);
      const L = z.len * s, hw = z.hw * s, gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(255,255,255,.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.beginPath(); g.moveTo(0, -hw * 0.25); g.lineTo(L, -hw); g.lineTo(L, hw); g.lineTo(0, hw * 0.25); g.closePath(); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = lw; g.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const q = ((V.t * 1.6 + i * 0.2) % 1), yy = (i - 2) * hw * 0.3; g.globalAlpha = 1 - q; g.beginPath(); g.moveTo(q * L, yy * (0.4 + q)); g.lineTo(q * L + L * 0.1, yy * (0.4 + q + 0.06)); g.stroke(); }
      g.restore(); g.globalAlpha = 1;
      drawBellows(g, p.x * s, p.y * s, p.a || 0, p.r * s, lw, V.t);
      break;
    }
  }
}
function drawWater(g, z, s, front) {
  const x0 = z.x0 * s, x1 = z.x1 * s, t = V.t, wave = x => z.y0 * s + Math.sin(x * 0.07 + t * 2.4) * s * 0.0035 + Math.sin(x * 0.19 - t * 1.7) * s * 0.002;
  g.beginPath(); g.moveTo(x0, z.yb0 * s); for (let x = x0; x <= x1 + 1; x += 6) g.lineTo(Math.min(x, x1), wave(x)); g.lineTo(x1, z.yb1 * s); g.closePath();
  if (!front) { const gr = g.createLinearGradient(0, z.y0 * s, 0, Math.max(z.yb0, z.yb1) * s); gr.addColorStop(0, 'rgba(120,196,232,.75)'); gr.addColorStop(1, 'rgba(52,118,178,.8)'); g.fillStyle = gr; g.fill(); }
  else {
    g.fillStyle = 'rgba(96,176,222,.34)'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = pen() * 1.2; g.beginPath(); for (let x = x0; x <= x1 + 1; x += 6) { const yy = wave(x); if (x === x0) g.moveTo(x, yy); else g.lineTo(Math.min(x, x1), yy); } g.stroke();
    if (z.ux) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = pen(); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = ((t * z.ux * 0.6 + i * 0.2) % 1 + 1) % 1, x = x0 + q * (x1 - x0), y = (z.y0 + 0.03 + (i % 2) * 0.025) * s, k = s * 0.012 * Math.sign(z.ux); g.beginPath(); g.moveTo(x - k, y - Math.abs(k) * 0.6); g.lineTo(x, y); g.lineTo(x - k, y + Math.abs(k) * 0.6); g.stroke(); } }
  }
}
function fmtCoins(n) { return typeof fmt === 'function' ? fmt(n) : String(n); }
function labelText(g, text, x, y, sz, col) { g.font = `900 ${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = sz * 0.26; g.strokeText(text, x, y); g.fillStyle = col || '#fff6dc'; g.fillText(text, x, y); }
function basketSprite(w, h, kind, lw) {
  const key = 'bk|' + Math.round(w) + '|' + Math.round(h) + '|' + kind; if (ART.spr[key]) return ART.spr[key];
  const pad = Math.ceil(lw * 3 + h * 0.1), c = newCanvas((w + pad * 2) * V.dpr, (h + pad * 2) * V.dpr), g = c.getContext('2d'); g.scale(V.dpr, V.dpr); g.lineJoin = g.lineCap = 'round';
  drawBasket(g, pad, pad, w, h, kind, lw, 0); c.pad = pad;
  return ART.spr[key] = c;
}
function fruitAt(g, kind, gold, x, y, a, s, sq) {
  const dpr = V.dpr, sp = produceSprite(kind, PROD[kind].r * s * dpr, gold), q = (sq || 0) * 0.13, k = 1 / dpr;
  g.save(); g.translate(x, y); if (q > 0.005) g.scale(1 + q, 1 - q); if (a) g.rotate(a);
  g.drawImage(sp.c, -sp.half * k, -sp.half * k, sp.half * 2 * k, sp.half * 2 * k); g.restore();
}
// mode: 'hill' | 'build' (the stretch on the bench) | 'next' (the one waiting to be built)
function drawStretch(g, i, run, mode) {
  const def = STRETCHES[i], s = V.s, lw = pen(), dpr = V.dpr, alpha = run.alpha, W = run.W, st = S.st[def.id], Ht = BOARD.h * s;
  for (const z of W.zones) if (z.type === 'water') drawWater(g, z, s, false);
  for (const p of run.pieces) if (p.t !== 'stake' && p.t !== 'beam' && p.t !== 'water') drawPiece(g, p, s, lw, alpha);
  if (mode !== 'next') for (const p of run.tools) { if (FX.drag && FX.drag === p.def) g.globalAlpha = 0.8; drawPiece(g, p, s, lw, alpha); g.globalAlpha = 1; }
  // clovers
  def.wish.forEach((w, k) => { const sway = Math.sin(V.t * 1.7 + k * 2 + i) * 0.08 + (run.wish[k] ? Math.sin(V.t * 9) * 0.05 : 0); g.save(); g.translate(w[0] * s, w[1] * s); g.rotate(sway); drawClover(g, 0, 0, 0.021 * s, lw, 3, false, false); g.restore(); });
  if (def.four && !(st && st.four)) { const bob = Math.sin(V.t * 2.2 + i) * 0.006; drawClover(g, def.four[0] * s, (def.four[1] + bob) * s, 0.027 * s, lw, 4, false, true); if (mode === 'build' && Math.random() < 0.05) fxAdd({ x: def.four[0] + (Math.random() - 0.5) * 0.06, y: HILL.y[i] + def.four[1] + (Math.random() - 0.5) * 0.06, vy: -0.05, max: 0.8, type: 'star', col: '#fff3a8', size: 0.008 }); }
  // the golden hoop under a lucky pipe: its far half behind the fruit, its near half in front
  if (def.lucky) for (const d of def.lucky) drawHoop(g, d.x * s, (BOARD.dropY + 0.06) * s, Math.max(0.05, PROD[d.k].r * 1.45) * s, lw, V.t, false);
  if (mode === 'build') drawTrails(g, s, lw);
  for (const f of run.fruits) {
    const P = PROD[f.kind];
    if (f.st === 0) {
      if (def.tree) line(g, f.x * s, BOARD.boughY * s, f.x * s, BOARD.dropY * s - P.r * s * 0.8, '#5a7a2a', lw);
      fruitAt(g, f.kind, f.gold, f.x * s, BOARD.dropY * s, Math.sin(V.t * 3 + f.x * 9) * 0.03, s, 0);
    } else if (f.st === 1) {
      const b = f.b, a = b.pa + (b.a - b.pa) * alpha; let x = b.px + (b.x - b.px) * alpha, y = b.py + (b.y - b.py) * alpha;
      if (b.off) { x += Math.sin(a) * b.off; y -= Math.cos(a) * b.off; }
      fruitAt(g, f.kind, f.gold, x * s, y * s, a, s, f.sq);
      if (f.gold && Math.random() < 0.1) fxAdd({ x: x + (Math.random() - 0.5) * P.r * 2, y: HILL.y[i] + y + (Math.random() - 0.5) * P.r * 2, vy: -0.03, max: 0.5, type: 'star', col: '#fff3a8', size: 0.007 });
    }
  }
  if (def.lucky) for (const d of def.lucky) drawHoop(g, d.x * s, (BOARD.dropY + 0.06) * s, Math.max(0.05, PROD[d.k].r * 1.45) * s, lw, V.t, true);
  for (const z of W.zones) if (z.type === 'water') drawWater(g, z, s, true);
  // along the bottom: brambles wherever there is no basket, and the baskets in front of what drops into them
  const rim = BOARD.rim * s, bh = Ht - rim; let x = 0;
  const bramble = (x0, x1) => { if (x1 - x0 < 0.02) return; const w = (x1 - x0) * s, sp = brambleSprite(Math.round(w * dpr), Math.round((bh + s * 0.05) * dpr), 5 + Math.round(x0 * 100) + i * 13); g.drawImage(sp, x0 * s, rim - s * 0.05, w, bh + s * 0.05); };
  def.gates.forEach((gt, k) => {
    bramble(x, gt.x0); x = gt.x1;
    const x0 = gt.x0 * s + s * 0.014, w = (gt.x1 - gt.x0) * s - s * 0.028, sp = basketSprite(w, bh * 0.98, gt.sell ? 'want' : 'plain', lw), pop = run.pop[k] || 0, kx = 1 + pop * 0.06, cx = x0 + w / 2;
    g.save(); g.translate(cx, rim); g.scale(kx, 2 - kx); g.drawImage(sp, -w / 2 - sp.pad, -sp.pad, sp.width / dpr, sp.height / dpr); g.restore();
    const n = gt.kinds.length, isz = Math.min(bh * 0.7, w * 0.8 / n);
    gt.kinds.forEach((kd, q) => { const ic = produceIcon(kd, Math.round(isz * dpr)); g.drawImage(ic, cx + (q - (n - 1) / 2) * isz * 0.92 - isz / 2, rim + bh * 0.2 - pop * 3, isz, isz); });
    if (gt.sell) { const ci = uiIcon('coin', Math.round(isz * 0.5 * dpr)); g.drawImage(ci, x0 + w - isz * 0.42, rim + bh * 0.55, isz * 0.5, isz * 0.5); }
  });
  bramble(x, BOARD.w);
  if (mode === 'hill' && st) { const sx = (def.tree && def.drops[0].x < 0.3 ? BOARD.w - 0.1 : 0.1) * s, sy = (def.tree ? 0.215 : 0.2) * s + s * 0.055, q = s * 0.019; drawRosette(g, sx - q * 2.3, sy, q, 'solved', true, lw * 0.8); if (def.four) drawRosette(g, sx, sy, q, 'four', !!st.four, lw * 0.8); drawRosette(g, sx + (def.four ? q * 2.3 : 0), sy, q, 'thrift', !!st.thrift, lw * 0.8); }
  // who is here: the Shaker up the tree, the cooks at the foot of an orchard
  const fk = s * 0.036;
  if (def.tree) { const d0 = def.drops[0], side = d0.x > 0.6 ? -1 : 1, sh = i === 0 ? H.shake : 0, busy = mode !== 'next' && run.fruits.some(f => f.st === 0) && !run.done ? 0.5 + 0.5 * Math.sin(V.t * 16) : 0, up = mode === 'build' && B.phase !== 'run' ? 0 : Math.max(sh, busy); drawMinifolk(g, (d0.x + side * 0.085) * s, BOARD.boughY * s - s * 0.012, fk, { head: def.drops[0].k, body: '#4f7fb8', sit: true, arms: 0.25 + up * 0.75, bob: -up * fk * 0.25, t: V.t + i }); }
  def.gates.forEach((gt, k) => { if (!gt.sell) return; const o = ORCHARDS[def.o], left = gt.x0 > 0.14, cx = left ? gt.x0 - 0.06 : gt.x1 + 0.06, pop = run.pop[k] || 0; drawMinifolk(g, cx * s, Ht - s * 0.012, fk * 0.95, { head: o.cook[0], body: o.cook[1], arms: 0.15 + pop * 0.85, bob: -pop * fk * 0.5, t: V.t + k }); });
}
function drawTrails(g, s, lw) {
  const one = (T, old) => {
    for (const t of T) {
      const pts = t.pts; if (pts.length < 4) continue;
      g.beginPath(); g.moveTo(pts[0] * s, pts[1] * s); for (let k = 2; k < pts.length; k += 2) g.lineTo(pts[k] * s, pts[k + 1] * s);
      g.setLineDash([lw * 1.2, lw * 4.2]); g.lineCap = 'round';
      g.globalAlpha = old ? 0.25 : 0.9; g.strokeStyle = INK; g.lineWidth = lw * 3.4; g.stroke();
      g.strokeStyle = old ? '#fff6dc' : shade(PROD[t.kind].col, 0.45); g.lineWidth = lw * 2; g.stroke(); g.setLineDash([]);
      if (!old && !t.ok && t.why !== 'stop') { const x = t.x * s, y = Math.min(t.y, BOARD.rim - 0.02) * s, q = s * 0.022; g.globalAlpha = 1; g.beginPath(); g.arc(x, y, q * 1.5, 0, TAU); g.fillStyle = '#d8463a'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.2; g.stroke(); g.beginPath(); g.moveTo(x - q * 0.6, y - q * 0.6); g.lineTo(x + q * 0.6, y + q * 0.6); g.moveTo(x + q * 0.6, y - q * 0.6); g.lineTo(x - q * 0.6, y + q * 0.6); g.strokeStyle = '#fff6dc'; g.lineWidth = lw * 1.8; g.stroke(); }
    }
    g.globalAlpha = 1;
  };
  if (B.phase !== 'won') one(B.prev, true);
  one(B.trails, false);
  if (B.run) one(B.run.fruits.filter(f => f.st >= 1).map(f => ({ kind: f.kind, pts: f.trail, ok: true })), false);
}

// ---------------------------------------------------------------- the tool being handled, hints, and what cannot be done
function turnKnob(d) { const T = TOOL[d[0]]; if (!T.turn) return null; const k = (T.kind === 'fan' ? 0.09 : T.len / 2 + 0.055), a = d[3] * DEG; return [d[1] + Math.cos(a) * k, d[2] + Math.sin(a) * k]; }
function binKnob(d) { const k = turnKnob(d); return k ? [2 * d[1] - k[0], 2 * d[2] - k[1]] : [d[1] + 0.07, d[2] - 0.07]; }
function drawBench(g, s, lw) {
  const def = B.def;
  // hints: where a tool would go
  if (B.phase !== 'won') hintGhosts().forEach((h, k) => {
    if (B.layout.some(d => d[0] === h[0] && d[1] === h[1] && d[2] === h[2] && d[3] === h[3])) return;
    g.save(); g.setLineDash([lw * 3, lw * 2.5]); g.lineDashOffset = -V.t * 12; toolOutline(g, h[0], h[1] * s, h[2] * s, h[3] * DEG, s);
    g.fillStyle = 'rgba(255,246,170,' + (0.3 + 0.15 * Math.sin(V.t * 4 + k)) + ')'; g.fill(); g.strokeStyle = '#fff6dc'; g.lineWidth = lw * 2.6; g.stroke(); g.strokeStyle = '#b8860b'; g.lineWidth = lw * 1.1; g.stroke(); g.restore();
  });
  // a tool standing in the nettles
  for (const d of B.layout) if (inZone(def, d[1], d[2])) { g.beginPath(); g.arc(d[1] * s, d[2] * s, s * 0.03, 0, TAU); g.fillStyle = 'rgba(216,70,58,.5)'; g.fill(); g.strokeStyle = '#d8463a'; g.lineWidth = lw * 2; g.stroke(); }
  const d = FX.sel; if (!d || B.phase !== 'edit' || B.layout.indexOf(d) < 0) return;
  const T = TOOL[d[0]], rad = (T.kind === 'bar' || T.kind === 'seesaw' ? T.len / 2 + 0.02 : T.kind === 'pin' ? T.len + 0.015 : T.r + 0.018) * s;
  g.save(); g.setLineDash([6, 5]); g.lineDashOffset = -V.t * 14; g.beginPath(); g.arc(d[1] * s, d[2] * s, rad, 0, TAU); g.strokeStyle = 'rgba(255,246,220,.95)'; g.lineWidth = lw * 1.6; g.stroke(); g.restore();
  if (FX.drag) return;
  const k = turnKnob(d);
  if (k) {
    const x = k[0] * s, y = k[1] * s, r = Math.max(11, s * 0.03);
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.5, -2.4, 1.2); g.strokeStyle = '#3f7f25'; g.lineWidth = lw * 1.6; g.stroke();
    const ax = x + Math.cos(1.2) * r * 0.5, ay = y + Math.sin(1.2) * r * 0.5; g.beginPath(); g.moveTo(ax - r * 0.28, ay - r * 0.05); g.lineTo(ax + r * 0.05, ay + r * 0.2); g.lineTo(ax + r * 0.22, ay - r * 0.22); g.closePath(); g.fillStyle = '#3f7f25'; g.fill();
  }
  const b = binKnob(d), bx = b[0] * s, by = b[1] * s, br = Math.max(10, s * 0.027), q = br * 0.36;
  g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fillStyle = '#d8463a'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.stroke();
  g.beginPath(); g.moveTo(bx - q, by - q); g.lineTo(bx + q, by + q); g.moveTo(bx + q, by - q); g.lineTo(bx - q, by + q); g.strokeStyle = '#fff6dc'; g.lineWidth = lw * 1.8; g.stroke();
}

// ---------------------------------------------------------------- the sky behind everything
function drawSky(g) {
  const mid = V.camY + viewH() / 2, at = stretchAt(mid), th = themeOf(at < 0 ? Math.min(frontier(), STRETCHES.length - 1) : at), key = th.sky.join() + V.w + 'x' + V.h;
  if (V.skyKey !== key) {
    V.skyKey = key; const c = V.sky = newCanvas(V.cv.width / 2, V.cv.height / 2), x = c.getContext('2d'), w = c.width, h = c.height;
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.7, th.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = mulberry32(5); x.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 6; k++) { const cx = r() * w, cy = h * (0.05 + r() * 0.5), q = h * (0.03 + r() * 0.03); x.beginPath(); x.ellipse(cx, cy, q * 1.6, q * 0.5, 0, 0, TAU); x.ellipse(cx - q * 0.7, cy + q * 0.12, q, q * 0.38, 0, 0, TAU); x.ellipse(cx + q * 0.8, cy + q * 0.14, q * 0.9, q * 0.34, 0, 0, TAU); x.fill(); }
    const hill = (y0, amp, col, seed) => { x.beginPath(); x.moveTo(0, h); for (let px = 0; px <= w + 8; px += 8) x.lineTo(px, y0 + Math.sin(px * 0.012 + seed) * amp + Math.sin(px * 0.034 + seed * 2) * amp * 0.4); x.lineTo(w, h); x.closePath(); x.fillStyle = col; x.fill(); };
    hill(h * 0.62, h * 0.04, th.far[0], 1.3); hill(h * 0.76, h * 0.035, th.far[1], 4.1); x.fillStyle = th.grass2; x.fillRect(0, h * 0.9, w, h);
  }
  g.drawImage(V.sky, 0, 0, V.cv.width, V.cv.height);
}

// ---------------------------------------------------------------- a frame
function camUpdate(dt) {
  if (G.mode === 'build') { const to = camCentre(B.i); V.camY += (to - V.camY) * Math.min(1, dt * 9); if (Math.abs(to - V.camY) < 0.0015) V.camY = to; V.follow = null; V.camTo = null; V.camV = 0; return; }
  if (V.follow) {
    const tok = V.follow;
    if (H.tokens.indexOf(tok) < 0) V.follow = null;
    else {
      const run = H.runs[tok.i]; let y = tok.st === 'pot' ? BOARD.h : 0.3, n = 0, sum = 0;
      if (tok.st === 'run' && run) { for (const f of run.fruits) if (f.st === 1) { sum += f.b.y; n++; } if (n) y = sum / n; else if (run.fruits.some(f => f.st === 0)) y = 0.3; else y = BOARD.rim; }
      const to = camClamp(HILL.y[tok.i] + y - viewH() * 0.45); V.camY += (to - V.camY) * Math.min(1, dt * 3.2);
    }
  } else if (V.camTo != null) { const to = camClamp(V.camTo); V.camY += (to - V.camY) * Math.min(1, dt * 5); if (Math.abs(to - V.camY) < 0.003) { V.camY = to; V.camTo = null; } }
  else if (Math.abs(V.camV) > 0.001) { V.camY += V.camV * dt; V.camV *= Math.max(0, 1 - dt * 3.5); const c = camClamp(V.camY); if (c !== V.camY) { V.camY = c; V.camV = 0; } }
}
function render(dt) {
  const g = V.g, s = V.s, dpr = V.dpr, lw = pen();
  V.t += dt; V.built = 0; camUpdate(dt);
  g.setTransform(1, 0, 0, 1, 0, 0); drawSky(g);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = g.lineCap = 'round';
  const bot = V.camY + (V.h - V.oy) / s + 0.05, yTop = V.camY - V.oy / s - 0.05, f = frontier(), build = G.mode === 'build';
  let i0 = STRETCHES.length, i1 = -1;
  for (let i = 0; i < STRETCHES.length; i++) {
    const y0 = HILL.y[i] - HILL.head[i], y1 = HILL.y[i] + BOARD.h; if (y1 < yTop || y0 > bot) continue;
    if (i > f && !(build && i === B.i)) continue;
    i0 = Math.min(i0, i); i1 = Math.max(i1, i);
    const tile = tileFor(i), px = wx(0), py = wy(HILL.y[i]);
    if (tile) g.drawImage(tile, px - V.mx * s, py - HILL.head[i] * s, tile.width / dpr, tile.height / dpr);
    else { g.fillStyle = themeOf(i).grass; g.fillRect(px, py, BOARD.w * s, BOARD.h * s); }
    const mine = build && i === B.i, run = mine ? (B.run || B.view) : i < f ? hillRun(i) : (V.idle[i] || (V.idle[i] = makeRun(STRETCHES[i], [], 0)));
    g.save(); g.translate(px, py);
    drawStretch(g, i, run, mine ? 'build' : i < f ? 'hill' : 'next');
    if (mine) drawBench(g, s, lw);
    g.restore();
    if (!mine && (build || i >= f)) {            // not the business at hand: under a veil
      const shut = STRETCHES[i].o >= S.orch;
      g.fillStyle = build ? 'rgba(40,28,16,.5)' : shut ? 'rgba(40,56,36,.72)' : 'rgba(236,246,220,.35)'; g.fillRect(px - V.mx * s, py - (shut && !build ? 0 : HILL.head[i]) * s, (BOARD.w + 2 * V.mx) * s, (BOARD.h + HILL.head[i]) * s + 1);
      if (!build) { const o = ORCHARDS[STRETCHES[i].o], bob = Math.sin(V.t * 3) * s * 0.008; drawSign(g, px + BOARD.w * s / 2, py + BOARD.h * s * 0.42 + bob, s * 0.74, s * 0.17, shut ? fmtCoins(o.cost) + ' coins' : 'Build ' + STRETCHES[i].label, shut ? 'to open ' + o.name : 'tap here: ' + STRETCHES[i].name, lw * 1.1, shut ? '#e8d8a8' : '#ffe48a'); }
    }
  }
  H.view0 = i0; H.view1 = i1;
  // below the last stretch: the hill not yet cleared
  const yb = wy(f < STRETCHES.length ? HILL.y[f] + BOARD.h : HILL.total);
  if (yb < V.h) {
    const gr = g.createLinearGradient(0, yb, 0, yb + s * 0.5); gr.addColorStop(0, '#3f6f36'); gr.addColorStop(1, '#2c5030'); g.fillStyle = gr; g.fillRect(wx(0) - V.mx * s, yb, (BOARD.w + 2 * V.mx) * s, V.h - yb);
    const sp = brambleSprite(Math.round(BOARD.w * s * dpr), Math.round(s * 0.22 * dpr), 99); for (let k = 0; k < 3; k++) g.drawImage(sp, wx(0), yb + k * s * 0.16 - s * 0.05, BOARD.w * s, s * 0.22);
  }
  fxDraw(g);
  if (FX.flash > 0) { g.fillStyle = `rgba(255,246,200,${FX.flash * 0.35})`; g.fillRect(0, 0, V.w, V.h); }
  drawRail(g, lw);
}
// a strip down the side: the whole hill at a glance, with a dot for every batch on its way
function railRect() { const w = Math.max(7, Math.min(12, V.s * 0.028)), x = Math.min(V.w - V.ins.r - w - 3, wx(BOARD.w) + V.mx * V.s + 4); return [x, V.oy + 10, w, V.ah - 20]; }
function drawRail(g, lw) {
  if (G.mode !== 'hill') return; const f = frontier(); if (f < 2) return;
  const [x, y, w, h] = railRect(), tot = hillBottom(), Y = v => y + v / tot * h;
  g.beginPath(); rrect(g, x, y, w, h, w / 2); g.fillStyle = 'rgba(61,42,31,.35)'; g.fill();
  g.save(); g.beginPath(); rrect(g, x, y, w, h, w / 2); g.clip();
  for (let i = 0; i < f; i++) { g.fillStyle = themeOf(i).grass; g.fillRect(x, Y(HILL.y[i] - HILL.head[i]), w, Math.max(1, Y(HILL.y[i] + BOARD.h) - Y(HILL.y[i] - HILL.head[i]) - 0.6)); }
  g.restore();
  g.beginPath(); rrect(g, x, y, w, h, w / 2); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
  for (const t of H.tokens) { g.beginPath(); g.arc(x + w / 2, Y(HILL.y[t.i] + (t.st === 'pot' ? BOARD.h : 0.8)), w * 0.36, 0, TAU); g.fillStyle = t.wf ? GOLD : '#d8463a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
  g.beginPath(); rrect(g, x - 2, Y(Math.max(0, V.camY)), w + 4, Math.max(8, viewH() / tot * h), 3); g.strokeStyle = '#fff6dc'; g.lineWidth = 2; g.stroke();
}
;(window.__stage = window.__stage || []).push('render.js loaded');
