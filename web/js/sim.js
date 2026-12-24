// Minifolk Windfall — the game's rules. Three things live here:
//   a run     one batch of fruit falling the whole length of an orchard, screen after screen, in one physics world,
//             step by step, the same every time for the same layout
//   the bench building an orchard: every screen's toolbox, Go, what went wrong, ribbons
//   the hill  every orchard as far as it is built, with batches falling down it and paying as they go
// An orchard is one continuous fall. Each screen ends in a hedge with gaps in it; fruit that drops through a gap
// carries on into the screen below with whatever speed and spin it has. Only the bottom screen has baskets.
// Touches nothing on the page, so it runs headless (see dev/check.js and dev/run-bot.js).
'use strict';

let S = null;                 // what is saved
const SH = BOARD.h;           // one screen of hill, m
const G = { mode: 'hill', ev: [], rnd: Math.random, t: 0, away: null, carried: false };
const B = { on: false, oi: 0, o: null, J: 0, top: null, st: null, lay: [], base: [], focus: 0, view: null, run: null, phase: 'edit', trails: [], prev: [], got: null, result: null, speed: 1, old: null, ff: 0 };
const H = { tokens: [], q: 0, gq: 0, timer: 2, cd: 0, shake: 0, rateAcc: 0, rateT: 0, nextId: 1, view0: 0, view1: -1, pace: [], idle: [] };
const SAVE_KEY = 'minifolk-windfall-save-v3', OLD_KEY = 'minifolk-windfall-save-v2';

function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function freshState() {
  return { v: 3, coins: 0, up: {}, st: {}, orch: 1, bell: 0, rate: 0, stats: { fruit: 0, gold: 0, windfalls: 0, earned: 0, sold: 0, runs: 0, lucky: 0, wishes: 0, tries: 0, hints: 0, slips: 0 }, seen: {}, last: 0, time: 0 };
}
function upLvl(k) { return S.up[k] || 0; }
function stState(def) { return S.st[def.id] || (S.st[def.id] = { tools: [], solved: 0, four: 0, thrift: 0, hints: 0, tries: 0 }); }
function isSolved(i) { const s = S.st[STRETCHES[i].id]; return !!(s && s.solved); }
// how many screens are built, counting from the top of the hill
function frontier() { let i = 0; while (i < STRETCHES.length && isSolved(i)) i++; return i; }
// how many screens of one orchard are built
function orBuilt(o) { let n = 0; while (n < o.count && isSolved(o.first + n)) n++; return n; }
function orOpen(oi) { return oi < S.orch && frontier() >= ORCHARDS[oi].first; }
function canBuild(i) { const f = frontier(); return i >= 0 && i < STRETCHES.length && (i < f || (i === f && STRETCHES[i].o < S.orch)); }
// the layout an orchard runs with: one list of tools for each built screen
function orLive(o, J) { const L = []; for (let s = 0; s < J; s++) { const st = S.st[o.stretches[s].id]; L.push(st && st.tools ? st.tools : []); } return L; }
function countSt(key) { let n = 0; for (const d of STRETCHES) { const s = S.st[d.id]; if (s && s[key]) n++; } return n; }
function ribbons() { return countSt('solved') + countSt('four') + countSt('thrift'); }
function luck() { return countSt('four') + upLvl('charm'); }
function shakeInterval() { return RULES.shakeEvery * Math.pow(0.92, upLvl('hands')); }
function valueMult() { return (1 + 0.2 * upLvl('ripe')) * (1 + RULES.ribbonBonus * ribbons()); }
function stallMult() { return RULES.stallMult * (1 + 0.3 * upLvl('stall')); }
function bellNeed() { return RULES.bellBase + RULES.bellPer * frontier(); }   // a long hill rings the bell more often, so it takes more to fill
function windfallSize() { return RULES.windfall + upLvl('bell'); }
function awayCap() { return RULES.awayCap + 3600 * upLvl('lantern'); }
function solveReward(def) { return Math.round(ORCHARDS[def.o].reward * (1 + def.n * 0.25)); }
function hintCost(def) { return Math.round(ORCHARDS[def.o].reward * 0.4); }

// ---------------------------------------------------------------- pieces
function barEnds(p, len) { const c = Math.cos(p.a || 0) * len / 2, s = Math.sin(p.a || 0) * len / 2; return [p.x - c, p.y - s, p.x + c, p.y + s]; }
function buildPiece(W, p, isTool) {
  p.tool = isTool; p.sh = []; p.rotor = null; p.zone = null; p.pop = 0;
  const T = TOOL[p.t];
  switch (p.t) {
    case 'stake': p.r = 0.012; p.sh.push(physAddCircle(W, p.x, p.y, p.r, MAT.wood, p)); break;
    case 'cap': p.r = 0.038; p.sh.push(physAddCircle(W, p.x, p.y, p.r, MAT.cap, p)); break;
    case 'beam': p.sh.push(physAddCapsule(W, p.x1, p.y1, p.x2, p.y2, p.r, MAT[p.mat], p)); break;
    case 'plank': case 'moss': case 'ice': { const e = barEnds(p, T.len); p.r = T.r; p.len = T.len; p.sh.push(physAddCapsule(W, e[0], e[1], e[2], e[3], T.r, MAT[T.mat], p)); break; }
    case 'seesaw': {
      const L = TOOL.seesaw.len, m = 0.2; p.len = L; p.r = TOOL.seesaw.r;
      const R = p.rotor = physAddRotor(W, { x: p.x, y: p.y, a: 0, I: rodInertia(m, L, 0), k: 0.03, c: 0.0015, fr: 0.002, lo: -0.5, hi: 0.5, ref: p });
      physRotorCapsule(W, R, -L / 2, 0, L / 2, 0, p.r, MAT.wood, p);
      break;
    }
    case 'trap': {
      // a sprung door on a hinge. The spring holds it shut with p.hold N m to spare over the door's own weight
      const L = p.len, m = p.m || 0.3, d = p.dir || 1, rest = d * (p.tilt || 0), k = 0.4, pre = (p.hold || 0.9) + m * PHYS.G * L / 2;
      const R = p.rotor = physAddRotor(W, { x: p.x, y: p.y, a: rest, I: m * L * L / 3, m, cx: d * L / 2, cy: 0, k, a0: rest - d * pre / k, c: 0.006, fr: 0.004,
        lo: d > 0 ? rest : rest - 1.25, hi: d > 0 ? rest + 1.25 : rest, ref: p });
      p.r = 0.009; physRotorCapsule(W, R, 0, 0, d * L, 0, p.r, MAT.wood, p);
      break;
    }
    case 'pin': {
      const L = TOOL.pin.len, mv = 0.025; p.len = L; p.r = TOOL.pin.r;
      const R = p.rotor = physAddRotor(W, { x: p.x, y: p.y, a: isTool ? 0.4 : (p.a || 0.4), I: 4 * mv * L * L / 3, c: 0.00002, fr: 0.0006, ref: p });
      for (let i = 0; i < 4; i++) physRotorCapsule(W, R, 0, 0, L * Math.cos(i * Math.PI / 2), L * Math.sin(i * Math.PI / 2), p.r, MAT.wood, p);
      break;
    }
    case 'wheel': {
      const L = p.len || 0.1, n = p.n || 4; p.r = 0.008;
      const R = p.rotor = physAddRotor(W, { x: p.x, y: p.y, drive: p.w, ref: p });
      physRotorCapsule(W, R, 0, 0, 0, 0, 0.022, MAT.wood, p);
      for (let i = 0; i < n; i++) physRotorCapsule(W, R, 0.02 * Math.cos(i * 2 * Math.PI / n), 0.02 * Math.sin(i * 2 * Math.PI / n), L * Math.cos(i * 2 * Math.PI / n), L * Math.sin(i * 2 * Math.PI / n), p.r, MAT.wood, p);
      break;
    }
    case 'fan': {
      p.r = TOOL.fan.r; p.sh.push(physAddCircle(W, p.x, p.y, p.r, MAT.wood, p));
      const c = Math.cos(p.a || 0), s = Math.sin(p.a || 0);
      p.zone = { type: 'jet', x: p.x + c * (p.r + 0.005), y: p.y + s * (p.r + 0.005), dx: c, dy: s, len: p.len || TOOL.fan.len, hw: 0.075, u: p.u || 13 }; W.zones.push(p.zone);
      break;
    }
    case 'water': p.zone = { type: 'water', x0: p.x0, x1: p.x1, y0: p.y0, yb0: p.yb0, yb1: p.yb1, ux: p.ux || 0, layer: p.layer || 0 }; W.zones.push(p.zone); break;
  }
  return p;
}

// ---------------------------------------------------------------- a run
// A piece as the level file gives it, moved down the hill to the screen it stands on.
function shiftPiece(d, dy) { const p = Object.assign({}, d); for (const k of ['y', 'y1', 'y2', 'y0', 'yb0', 'yb1']) if (p[k] != null) p[k] += dy; return p; }
// The first J screens of orchard o as one world. lay: for each screen, [[tool, x, y, degrees], ...] with y measured
// from the top of that screen. golds: which of the drops are golden.
function makeRun(o, J, lay, golds) {
  const W = physWorld(BOARD.w, J * SH + 0.4), bot = J * SH + 0.2;
  const run = { o, J, W, pieces: [], tools: [], fruits: [], step: 0, done: false, ok: false, ev: [], wish: [], four: [], occ: [], acc: 0, alpha: 1,
    pop: o.stretches[J - 1].gates.map(() => 0), rec: false, loud: false, quick: false, tok: null, tail: 0, home: false };
  physAddCapsule(W, -0.008, -0.05, -0.008, bot, 0.02, MAT.wood, { t: 'wall' });
  physAddCapsule(W, 1.208, -0.05, 1.208, bot, 0.02, MAT.wood, { t: 'wall' });
  physAddCapsule(W, -0.02, -0.02, 1.22, -0.02, 0.02, MAT.wood, { t: 'wall' });
  // what stands there already, screen by screen; then the tools, screen by screen
  for (let s = 0; s < J; s++) {
    const def = o.stretches[s], dy = s * SH;
    run.wish.push(def.wish.map(() => 0)); run.four.push(false); run.occ.push([-1, -1]);
    for (const x of def.posts) physAddCapsule(W, x, dy + BOARD.rim - 0.012, x, dy + SH + (s === J - 1 ? 0.1 : -0.012), 0.011, MAT.wicker, { t: 'post' });
    if (def.wind) W.zones.push({ type: 'wind', y0: dy + (s ? 0.32 : 0), y1: dy + SH, ux: def.wind });      // the chutes are in the lee of the hedge
    for (const m of def.moss) W.zones.push({ type: 'moss', x0: m.x0, x1: m.x1, y0: dy + m.y0, y1: dy + m.y1, c: m.c });
    const z0 = W.zones.length;
    for (const d of def.fixed) { const p = buildPiece(W, shiftPiece(d, dy), false); p.s = s; run.pieces.push(p); }
    for (let k = z0; k < W.zones.length; k++) W.zones[k].s = s;
  }
  for (let s = 0; s < J; s++) for (const d of lay[s] || []) if (TOOL[d[0]]) { const p = buildPiece(W, { t: d[0], x: d[1], y: d[2] + s * SH, a: d[3] * DEG, def: d }, true); p.s = s; run.tools.push(p); }
  o.drops.forEach((d, i) => run.fruits.push({ kind: d.k, x: d.x, at: Math.round(d.t / PHYS.H), gold: !!(golds && golds[i]), st: 0, b: null, sq: 0, trail: [], gate: -1, why: null, wm: 0, fl: 0, s: 0, ex: d.x, ey: BOARD.dropY, age: 0 }));
  run.limit = Math.round((o.drops[o.drops.length - 1].t + RULES.timeout + J * 10) / PHYS.H);
  return run;
}
function gateAt(def, x) { for (let g = 0; g < def.gates.length; g++) if (x >= def.gates[g].x0 && x < def.gates[g].x1) return g; return -1; }
const WISH_R = 0.026, FOUR_R = 0.03;
function runEnd(run, f, st, why) {
  const b = f.b; f.st = st; f.why = why; f.ex = b.sx; f.ey = b.sy;
  if (run.rec) f.trail.push(b.sx, b.sy);
  physRemoveBall(run.W, b);
}
function runOut(run, f, why, x, y) { runEnd(run, f, 3, why); run.ev.push({ t: 'out', x: x != null ? x : f.ex, y: y != null ? y : f.ey, s: f.s, kind: f.kind, why, f }); }
// one physics step, and everything that is decided step by step so that a run does not depend on the frame rate
function runStep(run) {
  const W = run.W, o = run.o, J = run.J, F = run.fruits;
  for (const f of F) if (f.st === 0 && run.step >= f.at) {
    const P = PROD[f.kind]; f.st = 1;
    f.b = physAddBall(W, { x: f.x, y: BOARD.dropY, r: P.r, rho: P.rho, e: P.e, k: P.k, mu: P.mu, crr: P.crr, cd: P.cd, off: P.off, inertia: P.inertia, ref: f });
    run.ev.push({ t: 'drop', x: f.x, y: BOARD.dropY, s: 0, kind: f.kind, gold: f.gold, f });
  }
  physStep(W); run.step++;
  if (W.hits.length) {
    for (const h of W.hits) {
      const f = h.b.ref, ref = h.s ? h.s.ref : null;
      if (f) f.sq = Math.min(1, Math.max(f.sq, h.v * 0.18));
      if (h.o && h.o.ref) h.o.ref.sq = Math.min(1, Math.max(h.o.ref.sq, h.v * 0.18));
      if (ref && ref.t === 'cap') ref.pop = 1;
      if (run.loud && run.ev.length < 40) run.ev.push({ t: 'hit', x: h.x, y: h.y, v: h.v, m: h.o ? 'fruit' : h.s.mat.id, kind: f ? f.kind : null });
    }
    W.hits.length = 0;
  }
  let open = 0, moving = 0, waiting = 0;
  for (const f of F) {
    if (f.st === 0) { open++; waiting++; continue; }
    if (f.st !== 1) continue;
    const b = f.b; f.age++;
    if (b.splash > 0) { if (run.loud && b.splash > 0.4) run.ev.push({ t: 'splash', x: b.x, y: b.y, v: b.splash }); b.splash = 0; }
    const s = f.s = Math.max(0, Math.min(J - 1, Math.floor(b.sy / SH))), def = o.stretches[s], dy = s * SH, ly = b.sy - dy, oc = run.occ[s];
    if (oc[0] < 0) oc[0] = run.step; oc[1] = run.step;
    for (let i = 0; i < def.wish.length; i++) if (!(f.wm & (1 << (s * 4 + i)))) { const dx = b.sx - def.wish[i][0], dw = ly - def.wish[i][1], rr = b.r + WISH_R; if (dx * dx + dw * dw < rr * rr) { f.wm |= 1 << (s * 4 + i); run.wish[s][i]++; run.ev.push({ t: 'wish', n: i, s, x: def.wish[i][0], y: dy + def.wish[i][1], f }); } }
    if (def.four && !run.four[s]) { const dx = b.sx - def.four[0], df = ly - def.four[1], rr = b.r + FOUR_R; if (dx * dx + df * df < rr * rr) { run.four[s] = true; run.ev.push({ t: 'four', s, x: def.four[0], y: dy + def.four[1], f }); } }
    if (run.rec && f.age % 6 === 0) f.trail.push(b.sx, b.sy);
    // thorns: a thicket that keeps whatever falls into it
    let lost = false;
    for (const t of def.thorns) if (b.sx > t.x0 - b.r * 0.4 && b.sx < t.x1 + b.r * 0.4 && ly > t.y0 - b.r * 0.4 && ly < t.y1 + b.r * 0.4) { runOut(run, f, 'thorn'); lost = true; break; }
    if (lost) continue;
    // the hedge at the foot of the screen it is on: anything that comes down onto it anywhere but over a gap is held fast
    if (f.fl <= s && ly + b.r > BOARD.rim - 0.045 && ly <= BOARD.sink && gateAt(def, b.x) < 0) { f.gate = -1; runOut(run, f, 'bramble', b.sx, dy + BOARD.rim); continue; }
    if (f.fl <= s && b.y - dy > BOARD.sink) {
      const g = gateAt(def, b.x);
      if (s < J - 1) {
        if (g >= 0 && o.stretches[s + 1].plugs.indexOf(g) >= 0) { f.gate = g; runOut(run, f, 'thorn', b.sx, dy + BOARD.rim + 0.05); continue; }     // thorns have grown up into this gap
        else if (g >= 0) { f.fl = s + 1; run.ev.push({ t: 'pass', s, gate: g, x: b.x, y: dy + BOARD.rim, kind: f.kind, gold: f.gold, f }); }
        else { f.gate = -1; runOut(run, f, 'bramble', b.sx, dy + BOARD.rim); continue; }
      } else if (g >= 0 && def.gates[g].kinds.indexOf(f.kind) >= 0) { f.gate = g; run.pop[g] = 1; runEnd(run, f, 2, null); run.ev.push({ t: 'in', s, x: f.ex, y: dy + BOARD.rim, kind: f.kind, gate: g, gold: f.gold, f }); continue; }
      else { f.gate = g; runOut(run, f, g < 0 ? 'bramble' : def.gates[g].kinds.length ? 'wrong' : 'pit', b.sx, dy + BOARD.rim); continue; }
    }
    if (b.x < -0.3 || b.x > 1.5 || b.y > J * SH + 0.6 || b.y < -1 || run.step > run.limit) runOut(run, f, 'slow');
    else { open++; if (b.rest <= RULES.stuckAfter) moving++; }
  }
  // a fruit lying still is only given up on once nothing else is on its way: it may be sitting on a see-saw, waiting for the next one
  if (open && !moving && !waiting) { for (const f of F) if (f.st === 1) runOut(run, f, 'stuck'); open = 0; }
  if (!open) { run.done = true; run.ok = F.every(f => f.st === 2); }
  else if (run.quick && F.some(f => f.st === 3)) { run.done = true; run.ok = false; }      // for the tools: one lost is enough to know
}
// Advance by a frame's worth of time in whole steps. Returns the number of steps taken.
function runAdvance(run, dt, maxSteps) {
  const h = PHYS.H, lim = maxSteps || 60; run.acc += dt; let k = 0;
  while (run.acc >= h && k < lim) {
    if (!run.done) runStep(run);
    else if (run.tail < 2) { physStep(run.W); run.W.hits.length = 0; run.tail += h; }       // nothing left to decide: let see-saws and doors swing back
    else break;
    run.acc -= h; k++;
  }
  if (run.acc > h) run.acc = 0;
  run.alpha = run.W.alpha = run.done && run.tail >= 2 ? 1 : run.acc / h;
  for (const f of run.fruits) if (f.sq > 0) f.sq = Math.max(0, f.sq - dt * 5);
  for (const p of run.pieces) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 5);
  for (const p of run.tools) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 5);
  for (let g = 0; g < run.pop.length; g++) if (run.pop[g] > 0) run.pop[g] = Math.max(0, run.pop[g] - dt * 4);
  return k;
}
// straight to the end, for the tools
function runToEnd(run) { let n = 0; while (!run.done && n++ < 200000) runStep(run); return run; }
// how long the slowest screen has fruit on it: two batches closer together than this would share a screen
function runPace(run) { let m = 0; for (const oc of run.occ) if (oc[0] >= 0) m = Math.max(m, oc[1] - oc[0]); return m * PHYS.H; }
// lay: one list of tools for each of the first J screens. { ok, four: [per screen], wish: [[per clover] per screen], steps, run }
function testLayout(o, J, lay, quick) {
  const run = makeRun(o, J, lay); run.quick = !!quick; runToEnd(run);
  return { ok: run.ok, four: run.four, wish: run.wish, steps: run.step, run, pace: runPace(run) };
}

// ---------------------------------------------------------------- the toolbox: every screen has its own
function toolAllow(def, type) { return def.tools[type] || 0; }
function toolCount(s, type) { let n = 0; for (const d of B.lay[s]) if (d[0] === type) n++; return n; }
function toolScreen(d) { for (let s = 0; s < B.lay.length; s++) if (B.lay[s].indexOf(d) >= 0) return s; return -1; }
function snap(v) { return Math.round(v / GRID) * GRID; }
function snapDeg(deg) { let a = Math.round(deg / TURN) * TURN; a = ((a + 180) % 360 + 360) % 360 - 180; return a; }
function barDeg(type, deg) { let a = snapDeg(deg); if (TOOL[type].kind === 'bar') { if (a > 90) a -= 180; else if (a <= -90) a += 180; } return a; }   // a plank turned half round is the same plank
function inZone(def, x, y) { for (const z of def.zones) if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) return true; return false; }
// where a tool may stand: on the grid, inside its own screen (a plank may butt up against a post but not poke through it)
function toolFit(def, type, x, y, deg) {
  const T = TOOL[type], a = T.turn ? barDeg(type, deg || 0) : 0;
  const hx = T.kind === 'bar' || T.kind === 'seesaw' ? Math.abs(Math.cos(a * DEG)) * T.len / 2 - 0.012 : T.kind === 'pin' ? T.len : T.r;
  const lo = Math.ceil((hx - 1e-9) / GRID) * GRID, hi = Math.floor((BOARD.w - hx + 1e-9) / GRID) * GRID;
  x = Math.max(lo, Math.min(hi, snap(x))); y = Math.max(BOARD.top, Math.min(BOARD.bot, snap(y)));
  return [type, +x.toFixed(2), +y.toFixed(2), a];
}
function layCopy(L) { return L.map(a => a.map(d => d.slice())); }
function laySame(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function benchChanged() {
  B.view = makeRun(B.o, B.J, B.lay);
  for (let s = 0; s < B.J; s++) stState(B.o.stretches[s]).draft = B.lay[s].map(d => d.slice());
}
function toolAdd(s, type, x, y, deg) {
  if (!TOOL[type] || B.phase !== 'edit' || s < 0 || s >= B.J || toolCount(s, type) >= toolAllow(B.o.stretches[s], type)) return null;
  const d = toolFit(B.o.stretches[s], type, x, y, deg); B.lay[s].push(d); benchChanged(); return d;
}
function toolSet(d, x, y, deg) {
  if (B.phase !== 'edit') return false; const s = toolScreen(d); if (s < 0) return false;
  const q = toolFit(B.o.stretches[s], d[0], x, y, deg == null ? d[3] : deg);
  if (q[1] === d[1] && q[2] === d[2] && q[3] === d[3]) return false;
  d[1] = q[1]; d[2] = q[2]; d[3] = q[3]; benchChanged(); return true;
}
function toolDel(d) { if (B.phase !== 'edit') return; const s = toolScreen(d); if (s >= 0) { B.lay[s].splice(B.lay[s].indexOf(d), 1); benchChanged(); } }
function toolsClear(s) { if (B.phase !== 'edit' || s < 0 || s >= B.J) return; B.lay[s].length = 0; benchChanged(); }
function layoutBad() { for (let s = 0; s < B.J; s++) for (const d of B.lay[s]) if (inZone(B.o.stretches[s], d[1], d[2])) return d; return null; }
// the highest screen whose tools are not as they were on the last run (or on the hill): the fall is the same above it
function benchFirstChange() { for (let s = 0; s < B.J; s++) if (!laySame(B.lay[s], B.base[s] || [])) return s; return B.J; }

// ---------------------------------------------------------------- the bench: building an orchard
// Work is always on the whole orchard as far as it goes: the screens already built and, if there is one, the next.
function benchEnter(oi, focus) {
  const o = ORCHARDS[oi], built = orBuilt(o), J = Math.min(o.count, built + 1);
  B.on = true; B.oi = oi; B.o = o; B.J = J; B.top = o.stretches[J - 1]; B.st = stState(B.top); B.fresh = built < J; G.mode = 'build';
  B.lay = []; B.base = [];
  for (let s = 0; s < J; s++) {
    const def = o.stretches[s], st = stState(def), clean = L => (L || []).filter(d => TOOL[d[0]] && toolAllow(def, d[0]) > 0).map(d => d.slice());
    B.lay.push(clean(st.draft || st.tools)); B.base.push(clean(st.solved ? st.tools : []));
  }
  B.focus = Math.max(0, Math.min(J - 1, focus == null ? J - 1 : focus));
  B.phase = 'edit'; B.run = null; B.trails = []; B.prev = []; B.result = null; B.got = null; B.old = null; B.ff = 0; B.free = false;
  if (oi === 0 && B.fresh && J <= 2 && B.st.hints < 1) B.st.hints = J === 1 ? B.top.hint.length : 1;          // the first two stages show where things go
  B.view = makeRun(o, J, B.lay);
}
function benchLeave() {
  // work left half done is kept as a draft; a layout put back the way the hill has it leaves nothing behind
  if (B.on) for (let s = 0; s < B.J; s++) { const st = stState(B.o.stretches[s]); if (st.solved && st.draft && laySame(st.draft, st.tools)) delete st.draft; }
  B.on = false; B.run = null; G.mode = 'hill';
}
// from: the screen to start watching at. The fall above it is played through unseen, exactly as it would have gone.
function benchGo(from) {
  if (B.phase === 'run' || B.phase === 'won') return false;
  if (layoutBad()) { G.ev.push({ t: 'bad' }); return false; }
  B.st.tries++; S.stats.tries++; B.prev = B.trails; B.trails = []; B.result = null;
  B.got = { four: B.lay.map(() => false), wish: B.o.stretches.slice(0, B.J).map(d => d.wish.map(() => 0)) };
  const run = B.run = makeRun(B.o, B.J, B.lay); run.rec = true; B.phase = 'run'; B.base = layCopy(B.lay);
  from = Math.max(0, Math.min(B.J - 1, from | 0)); B.ff = 0; B.free = false;
  if (from > 0) {
    const line = from * SH - 0.35; let n = 0;
    while (!run.done && n++ < 200000 && !run.fruits.some(f => f.st === 1 && f.b.y > line)) runStep(run);
    benchEvents(run, true); B.ff = from;
  }
  run.loud = true; G.ev.push({ t: 'go', from });
  return true;
}
function benchEvents(run, quiet) {
  for (const e of run.ev) { e.oi = B.oi; e.bench = true; if (e.t === 'four') B.got.four[e.s] = true; else if (e.t === 'wish') B.got.wish[e.s][e.n]++; if (!quiet) G.ev.push(e); }
  run.ev.length = 0;
}
function benchKeepTrails() {
  for (const f of B.run.fruits) if (f.trail.length > 2 || f.st >= 2) B.trails.push({ kind: f.kind, pts: f.trail, ok: f.st === 2, why: f.why, x: f.ex, y: f.ey });
}
function benchStop() {
  if (B.phase !== 'run') return;
  if (B.run) { for (const f of B.run.fruits) if (f.st === 1) { f.ex = f.b.sx; f.ey = f.b.sy; f.why = 'stop'; } benchKeepTrails(); }
  B.run = null; B.phase = 'edit'; G.ev.push({ t: 'stop' });
}
function benchUpdate(dt) {
  if (B.phase !== 'run' || !B.run) return;
  const run = B.run;
  runAdvance(run, dt * B.speed, 60 * B.speed);
  benchEvents(run, false);
  if (!run.done) return;
  if (!run.ok) { const bad = run.fruits.find(f => f.st === 3); benchKeepTrails(); B.run = null; B.phase = 'edit'; B.result = { ok: false, why: bad.why, kind: bad.kind, gate: bad.gate, s: bad.s, x: bad.ex, y: bad.ey }; G.ev.push({ t: 'fail', why: bad.why, kind: bad.kind, gate: bad.gate, s: bad.s, x: bad.ex, y: bad.ey }); return; }
  benchKeepTrails(); benchWin();
}
function benchWin() {
  const o = B.o, J = B.J, top = B.top, first = !B.st.solved;
  const res = { ok: true, first, stage: J, fours: [], thrifts: [], coins: 0, luck: 0, tools: 0, changed: false, grew: first && top.idx + 1 };
  if (first) res.coins += solveReward(top);
  B.old = first ? null : { lay: layCopy(orLive(o, J)), wn: o.stretches.slice(0, J).map(d => stState(d).wn | 0) };
  res.changed = !first && !laySame(orLive(o, J), B.lay);
  for (let s = 0; s < J; s++) {
    const def = o.stretches[s], st = stState(def);
    st.tools = B.lay[s].map(d => d.slice()); st.wn = B.got.wish[s].reduce((a, b) => a + b, 0); delete st.draft; res.tools += st.tools.length;
    if (s === J - 1) st.solved = 1;
    if (def.four && !st.four && B.got.four[s]) { st.four = 1; res.fours.push(s); res.luck++; }
    if (!st.thrift && st.tools.length <= def.par) { st.thrift = 1; res.thrifts.push(s); res.coins += Math.round(solveReward(def) * 0.5); }
  }
  S.coins += res.coins; S.stats.earned += res.coins;
  hillChanged(B.oi);
  B.run = null; B.phase = 'won'; B.result = res; B.view = makeRun(o, J, B.lay);
  G.ev.push({ t: 'solved', res });
}
// after solving an orchard that was already built: go back to the layout that was on the hill before
function benchPutBack() { if (!B.old) return; for (let s = 0; s < B.J; s++) { const st = stState(B.o.stretches[s]); st.tools = B.old.lay[s]; st.wn = B.old.wn[s]; } B.old = null; hillChanged(B.oi); }
function benchAgain() { if (B.phase === 'won') { B.phase = 'edit'; B.result = null; } }
function hintBuy() {
  const st = B.st, def = B.top; if (st.hints >= def.hint.length) return false;
  const c = hintCost(def); if (S.coins < c) return false;
  S.coins -= c; st.hints++; S.stats.hints++; G.ev.push({ t: 'hint' }); return true;
}
// [screen, tool, x, y, degrees] for each piece shown so far
function hintGhosts() { return B.top.hint.slice(0, B.st.hints); }

// ---------------------------------------------------------------- the hill
function hillReset() { H.tokens = []; H.q = 0; H.gq = 0; H.timer = 1.5; H.cd = 0; H.shake = 0; H.rateAcc = 0; H.rateT = 0; H.pace = []; H.idle = []; }
// An orchard has been rebuilt. Batches part way down it were falling through the old layout: they are taken as
// having arrived, and go on to the next orchard.
function hillChanged(oi) {
  H.pace[oi] = null; H.idle[oi] = null;
  for (let k = H.tokens.length - 1; k >= 0; k--) { const t = H.tokens[k]; if (t.o !== oi) continue; H.tokens.splice(k, 1); if (t.st !== 'tail') hillOnward(t); }
}
function hillOnward(tok) {
  const nx = tok.o + 1;
  if (!tok.solo && nx < S.orch && nx < ORCHARDS.length && orBuilt(ORCHARDS[nx]) > 0) { tok.next = { id: H.nextId++, o: nx, st: 'wait', t: 0, wf: tok.wf, run: null }; H.tokens.push(tok.next); }
}
// an orchard as it stands, for drawing it when nothing is going through
function hillIdle(oi) { let r = H.idle[oi]; const o = ORCHARDS[oi], J = orBuilt(o); if (!J) return null; if (!r || r.J !== J) { r = H.idle[oi] = makeRun(o, J, orLive(o, J)); r.done = true; r.tail = 9; } return r; }
// how far apart batches have to be in an orchard so that no two are ever on the same screen, s
function orPace(oi) { const o = ORCHARDS[oi], J = orBuilt(o); if (!J) return 0; let p = H.pace[oi]; if (!p || p.J !== J) p = H.pace[oi] = { J, t: testLayout(o, J, orLive(o, J)).pace + 0.4 }; return p.t; }
function hillPace() { let m = 0; for (let oi = 0; oi < S.orch; oi++) m = Math.max(m, orPace(oi)); return m; }
function canEnter(oi) { const p = orPace(oi); for (const t of H.tokens) if (t.o === oi && t.st === 'run' && t.run.step * PHYS.H < p) return false; return true; }
function pay(i, kind, gold, mult, oi, x, y, tag) {
  const n = Math.max(1, Math.round(PROD[kind].val * depthPay(i) * mult * (gold ? RULES.goldMult : 1) * valueMult()));
  S.coins += n; S.stats.earned += n; H.rateAcc += n;
  G.ev.push({ t: 'coin', i, oi, x, y, n, gold, tag, mult });
  return n;
}
function bellRing() {
  S.bell++;
  if (S.bell >= bellNeed() && H.gq === 0) { S.bell = 0; S.stats.windfalls++; H.gq += windfallSize(); G.ev.push({ t: 'windfall', n: windfallSize() }); }
}
function hillEnter(tok, oi) {
  const o = ORCHARDS[oi], J = orBuilt(o);
  tok.o = oi; tok.st = 'run'; tok.t = 0;
  const golds = o.drops.map(() => tok.wf || G.rnd() < goldChance(luck()));
  for (const g of golds) { S.stats.fruit++; if (g) S.stats.gold++; }
  const run = tok.run = makeRun(o, J, orLive(o, J), golds); run.tok = tok;
  G.ev.push({ t: 'shake', oi });
}
// a batch sent straight to one orchard's tree: to watch a screen that has just joined the hill
function hillSendTo(oi) {
  if (!orBuilt(ORCHARDS[oi]) || !canEnter(oi)) return null;
  const tok = { id: H.nextId++, o: oi, st: 'run', t: 0, wf: false, run: null, solo: true };
  H.tokens.push(tok); hillEnter(tok, oi); return tok;
}
function hillWaiting() { for (const t of H.tokens) if (t.st === 'wait' && !canEnter(t.o)) return true; return false; }
function hillSend() { if (H.cd > 0 || H.q >= RULES.queueMax || !frontier()) return false; H.q++; H.cd = RULES.handCool; return true; }
function hillUpdate(dt) {
  const len = frontier(); S.time += dt;
  if (H.cd > 0) H.cd -= dt; if (H.shake > 0) H.shake = Math.max(0, H.shake - dt * 3);
  if (!len) return;
  // the Shaker holds off while a batch is still waiting for room further down
  H.timer -= dt; if (H.timer <= 0) { H.timer += shakeInterval(); if (H.q < RULES.queueMax && !hillWaiting()) H.q++; }
  if ((H.q > 0 || H.gq > 0) && canEnter(0)) {
    const wf = H.gq > 0; if (wf) H.gq--; else H.q--;
    const tok = { id: H.nextId++, o: 0, st: 'run', t: 0, wf, run: null };
    H.tokens.push(tok); hillEnter(tok, 0); H.shake = 1; S.stats.runs++;
  }
  for (let k = H.tokens.length - 1; k >= 0; k--) {
    const tok = H.tokens[k], oi = tok.o;
    if (tok.st === 'wait') { tok.t += dt; if (tok.t >= RULES.potWait && canEnter(oi)) hillEnter(tok, oi); continue; }
    const run = tok.run, o = run.o, was = run.done;
    run.loud = o.first <= H.view1 && o.first + run.J - 1 >= H.view0 && G.mode === 'hill';
    runAdvance(run, dt, 60);
    for (const e of run.ev) {
      e.oi = oi; const i = o.first + (e.s || 0);
      if (e.t === 'pass') pay(i, e.kind, e.gold, 1, oi, e.x, e.y, 'pass');
      else if (e.t === 'in') {
        const g = o.stretches[e.s].gates[e.gate], tip = g.sell && G.rnd() < tipChance(luck());
        pay(i, e.kind, e.gold, (g.sell ? stallMult() : 1) * (tip ? RULES.luckyMult : 1), oi, e.x, e.y, tip ? 'tip' : g.sell ? 'sell' : 'in');
        if (g.sell) { S.stats.sold++; bellRing(); } if (tip) S.stats.lucky++;
      }
      else if (e.t === 'wish') { const m = dipDraw(luck(), G.rnd()); S.stats.wishes++; pay(i, e.f.kind, e.f.gold, m, oi, e.x, e.y, 'wish'); bellRing(); }
      else if (e.t === 'out') S.stats.slips++;
      if (run.loud) G.ev.push(e);
    }
    run.ev.length = 0;
    if (run.done && !was) {
      // the batch is home. Its doors and see-saws swing shut behind it; the next orchard's tree shakes
      tok.st = 'tail'; G.ev.push({ t: 'end', oi });
      hillOnward(tok);
    } else if (tok.st === 'tail' && run.tail >= 2) H.tokens.splice(H.tokens.indexOf(tok), 1);
  }
  H.rateT += dt;
  if (H.rateT >= 10) { const r = H.rateAcc / H.rateT; S.rate = S.rate ? S.rate * 0.7 + r * 0.3 : r; H.rateAcc = 0; H.rateT = 0; }
}
// what one batch earns on the way down, on average, as the hill stands (for the Shed's small print and the tools)
function hillWorth() {
  const L = luck(), gp = 1 + goldChance(L) * (RULES.goldMult - 1), tip = 1 + tipChance(L) * (RULES.luckyMult - 1); let sum = 0, dip = 0;
  for (let k = 0; k < 200; k++) dip += dipDraw(L, (k + 0.5) / 200); dip /= 200;
  for (let oi = 0; oi < S.orch && oi < ORCHARDS.length; oi++) {
    const o = ORCHARDS[oi], J = orBuilt(o); if (!J) break;
    let val = 0; for (const d of o.drops) val += PROD[d.k].val;
    for (let s = 0; s < J; s++) {
      const def = o.stretches[s], i = o.first + s, sell = s === J - 1 && def.gates.some(g => g.sell);
      sum += val * depthPay(i) * gp * (sell ? stallMult() * tip : 1) + (S.st[def.id].wn || 0) * dip * (val / o.drops.length) * depthPay(i) * gp;
    }
  }
  return sum * valueMult();
}

// ---------------------------------------------------------------- the Shed and the land office
// About what the hill makes in a second, Windfalls and all: what one batch is worth, how often one can leave, and
// the golden batches the bell adds for every clover rustle and cook's sale on the way down.
function hillRate() {
  const f = frontier(); if (!f) return 0;
  const gp = 1 + goldChance(luck()) * (RULES.goldMult - 1); let rings = 0;
  for (let oi = 0; oi < S.orch && oi < ORCHARDS.length; oi++) {
    const o = ORCHARDS[oi], J = orBuilt(o); if (!J) break;
    for (let s = 0; s < J; s++) rings += S.st[o.stretches[s].id].wn || 0;
    if (J === o.count) rings += o.drops.length;
  }
  return hillWorth() * (1 + windfallSize() * (RULES.goldMult / gp) * rings / bellNeed()) / Math.max(shakeInterval(), hillPace());
}
function upCost(k) { return UPG[k].cost(upLvl(k)); }
function canBuy(k) { return upLvl(k) < UPG[k].max && S.coins >= upCost(k); }
function buy(k) { if (!canBuy(k)) return false; S.coins -= upCost(k); S.up[k] = upLvl(k) + 1; G.ev.push({ t: 'buy', k }); return true; }
function nextOrchard() { return S.orch < ORCHARDS.length ? ORCHARDS[S.orch] : null; }
function orchardReady() { const o = nextOrchard(); return !!o && frontier() >= o.first; }       // every screen above it is built
function buyOrchard() { const o = nextOrchard(); if (!o || !orchardReady() || S.coins < o.cost) return false; S.coins -= o.cost; S.orch++; G.ev.push({ t: 'orchard', o: o.idx }); return true; }

// ---------------------------------------------------------------- saving
function newGame(seed) { S = freshState(); G.rnd = seed != null ? mulberry32(seed) : Math.random; G.away = null; G.carried = false; hillReset(); B.on = false; G.mode = 'hill'; }
function saveGame() {
  S.last = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }        // no storage (private mode, a sandboxed frame, node): play on unsaved
}
function hasSave() { try { return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY)); } catch (e) { return false; } }
function adoptState(d) {
  if (!d || d.v !== 3 || typeof d.st !== 'object') return false;
  const f = freshState(); S = Object.assign(f, d); S.stats = Object.assign(freshState().stats, d.stats || {}); S.up = Object.assign({}, d.up || {}); S.seen = Object.assign({}, d.seen || {});
  S.coins = Math.max(0, +S.coins || 0); S.orch = Math.max(1, Math.min(ORCHARDS.length, S.orch | 0)); S.st = {};
  for (const def of STRETCHES) {
    const s = d.st[def.id]; if (!s) continue;
    const clean = L => (Array.isArray(L) ? L : []).filter(q => Array.isArray(q) && TOOL[q[0]] && toolAllow(def, q[0]) > 0).map(q => toolFit(def, q[0], +q[1] || 0, +q[2] || 0, +q[3] || 0));
    const o = S.st[def.id] = { tools: clean(s.tools), solved: s.solved ? 1 : 0, four: s.four ? 1 : 0, thrift: s.thrift ? 1 : 0, hints: Math.max(0, Math.min(def.hint.length, s.hints | 0)), tries: s.tries | 0, wn: s.wn | 0 };
    if (s.draft) o.draft = clean(s.draft);
  }
  // an orchard is open if anything in it has been built
  for (const def of STRETCHES) if (S.st[def.id] && S.st[def.id].solved && def.o >= S.orch) S.orch = def.o + 1;
  return true;
}
// A hill from before it became one continuous fall cannot be kept: the screens are different ones. The purse and
// everything bought in the Shed come along.
function adoptOld(d) {
  if (!d || d.v !== 2) return false;
  S = freshState(); S.coins = Math.max(0, +d.coins || 0);
  for (const k of UPG_ORDER) if (d.up && d.up[k] > 0) S.up[k] = Math.min(UPG[k].max, d.up[k] | 0);
  if (d.stats) S.stats.earned = +d.stats.earned || 0;
  return true;
}
function loadGame() {
  let raw = null, old = null; try { raw = localStorage.getItem(SAVE_KEY); if (!raw) old = localStorage.getItem(OLD_KEY); } catch (e) { }
  if (!raw && !old) return false;
  let d; try { d = JSON.parse(raw || old); } catch (e) { return false; }
  G.carried = false;
  if (raw) { if (!adoptState(d)) return false; } else { if (!adoptOld(d)) return false; G.carried = S.coins > 0 || Object.keys(S.up).length > 0; }
  G.rnd = Math.random; hillReset(); B.on = false; G.mode = 'hill';
  // the Minifolk carried on while you were away, at half the pace the hill was making
  const away = raw ? Math.min(awayCap(), (Date.now() - (S.last || Date.now())) / 1000) : 0, rate = S.rate || hillRate();   // no measurement yet: what the hill ought to make
  G.away = null;
  if (away > 90 && rate > 0) { const coins = Math.floor(away * rate * RULES.awayRate); if (coins > 0) { S.coins += coins; S.stats.earned += coins; G.away = { coins, secs: away }; } }
  return true;
}
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); } catch (e) { } }
// a save as a block of text, to carry to another phone
function exportSave() { S.last = Date.now(); const s = JSON.stringify(S); let b; try { b = btoa(unescape(encodeURIComponent(s))); } catch (e) { b = Buffer.from(s, 'utf8').toString('base64'); } return 'MFW3.' + b; }
function importSave(text) {
  const m = /MFW3\.([A-Za-z0-9+/=]+)/.exec(String(text).replace(/\s+/g, '')); if (!m) return false;
  let d; try { let s; try { s = decodeURIComponent(escape(atob(m[1]))); } catch (e) { s = Buffer.from(m[1], 'base64').toString('utf8'); } d = JSON.parse(s); } catch (e) { return false; }
  const keep = S; if (!adoptState(d)) { S = keep; return false; }
  hillReset(); B.on = false; G.mode = 'hill'; G.away = null; saveGame(); return true;
}
;(typeof window !== 'undefined' ? window : globalThis).__stage = ((typeof window !== 'undefined' ? window : globalThis).__stage || []).concat('sim.js loaded');
