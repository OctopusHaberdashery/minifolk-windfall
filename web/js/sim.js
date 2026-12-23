// Minifolk Windfall — the game's rules. Three things live here:
//   a run     one batch of fruit going through one stretch, step by step, the same every time for the same layout
//   the bench building a stretch: the toolbox, Go, what went wrong, ribbons
//   the hill  every stretch already solved, joined top to bottom, with batches passing down it and paying as they go
// Touches nothing on the page, so it runs headless (see dev/check.js and dev/run-bot.js).
'use strict';

let S = null;                 // what is saved
const G = { mode: 'hill', ev: [], rnd: Math.random, t: 0, away: null };
const B = { on: false, i: 0, def: null, st: null, layout: [], view: null, run: null, phase: 'edit', trial: 0, trails: [], prev: [], got: null, result: null, speed: 1, wait: 0, old: null };
const H = { runs: [], tokens: [], q: 0, gq: 0, timer: 2, cd: 0, shake: 0, rateAcc: 0, rateT: 0, nextId: 1, view0: 0, view1: -1 };
const SAVE_KEY = 'minifolk-windfall-save-v2';

function mulberry32(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function freshState() {
  return { v: 2, coins: 0, up: {}, st: {}, orch: 1, bell: 0, rate: 0, stats: { fruit: 0, gold: 0, windfalls: 0, earned: 0, sold: 0, runs: 0, lucky: 0, wishes: 0, tries: 0, hints: 0, slips: 0 }, seen: {}, last: 0, time: 0 };
}
function upLvl(k) { return S.up[k] || 0; }
function stState(def) { return S.st[def.id] || (S.st[def.id] = { tools: [], solved: 0, four: 0, thrift: 0, hints: 0, tries: 0 }); }
function isSolved(i) { const s = S.st[STRETCHES[i].id]; return !!(s && s.solved); }
// how many stretches are joined up from the top: the length of the hill, and the number of the one to build next
function frontier() { let i = 0; while (i < STRETCHES.length && isSolved(i)) i++; return i; }
function canBuild(i) { const f = frontier(); return i >= 0 && i < STRETCHES.length && (i < f || (i === f && STRETCHES[i].o < S.orch)); }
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
// layout: [[tool, x, y, degrees], ...]. trial 1 is the lucky side of a fork. golds: which of the drops are golden.
function makeRun(def, layout, trial, golds) {
  const W = physWorld(BOARD.w, BOARD.h); W.windX = def.wind || 0;
  const run = { def, W, pieces: [], tools: [], fruits: [], trial: trial ? 1 : 0, step: 0, done: false, ok: false, ev: [], wish: def.wish.map(() => 0), four: false, acc: 0, alpha: 1,
    pop: def.gates.map(() => 0), rec: false, loud: false, tok: null, tail: 0, home: false };
  physAddCapsule(W, -0.008, -0.05, -0.008, 1.7, 0.02, MAT.wood, { t: 'wall' });
  physAddCapsule(W, 1.208, -0.05, 1.208, 1.7, 0.02, MAT.wood, { t: 'wall' });
  physAddCapsule(W, -0.02, -0.02, 1.22, -0.02, 0.02, MAT.wood, { t: 'wall' });
  for (const x of def.posts) physAddCapsule(W, x, BOARD.rim - 0.012, x, 1.7, 0.011, MAT.wicker, { t: 'post' });
  for (const d of def.fixed) run.pieces.push(buildPiece(W, Object.assign({}, d), false));
  for (const d of layout) if (TOOL[d[0]]) run.tools.push(buildPiece(W, { t: d[0], x: d[1], y: d[2], a: d[3] * DEG, def: d }, true));
  const drops = trial && def.lucky ? def.lucky : def.drops;
  drops.forEach((d, i) => run.fruits.push({ kind: d.k, x: d.x, at: Math.round(d.t / PHYS.H), gold: !!(golds && golds[i]), tree: d.tree, st: 0, b: null, sq: 0, trail: [], gate: -1, why: null, wm: 0, ex: d.x, ey: BOARD.dropY, age: 0 }));
  run.limit = Math.round((drops[drops.length - 1].t + RULES.timeout) / PHYS.H);
  return run;
}
function gateAt(def, x) { for (let g = 0; g < def.gates.length; g++) if (x >= def.gates[g].x0 && x < def.gates[g].x1) return g; return -1; }
const WISH_R = 0.026, FOUR_R = 0.03;
function runEnd(run, f, st, why) {
  const b = f.b; f.st = st; f.why = why; f.ex = b.sx; f.ey = b.sy;
  if (run.rec) f.trail.push(b.sx, b.sy);
  physRemoveBall(run.W, b);
}
// one physics step, and everything that is decided step by step so that a run does not depend on the frame rate
function runStep(run) {
  const W = run.W, def = run.def, F = run.fruits;
  for (const f of F) if (f.st === 0 && run.step >= f.at) {
    const P = PROD[f.kind]; f.st = 1;
    f.b = physAddBall(W, { x: f.x, y: BOARD.dropY, r: P.r, rho: P.rho, e: P.e, k: P.k, mu: P.mu, crr: P.crr, cd: P.cd, off: P.off, inertia: P.inertia, ref: f });
    run.ev.push({ t: 'drop', x: f.x, y: BOARD.dropY, kind: f.kind, gold: f.gold, f });
    if (run.trial) run.ev.push({ t: 'hoop', x: f.x, y: BOARD.dropY + 0.05, f });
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
    for (let i = 0; i < def.wish.length; i++) if (!(f.wm & (1 << i))) { const dx = b.sx - def.wish[i][0], dy = b.sy - def.wish[i][1], rr = b.r + WISH_R; if (dx * dx + dy * dy < rr * rr) { f.wm |= 1 << i; run.wish[i]++; run.ev.push({ t: 'wish', n: i, x: def.wish[i][0], y: def.wish[i][1], f }); } }
    if (def.four && !run.four) { const dx = b.sx - def.four[0], dy = b.sy - def.four[1], rr = b.r + FOUR_R; if (dx * dx + dy * dy < rr * rr) { run.four = true; run.ev.push({ t: 'four', x: def.four[0], y: def.four[1], f }); } }
    if (run.rec && f.age % 6 === 0) f.trail.push(b.sx, b.sy);
    if (b.y > BOARD.sink) {
      const g = gateAt(def, b.x);
      if (g >= 0 && def.gates[g].kinds.indexOf(f.kind) >= 0) { f.gate = g; run.pop[g] = 1; runEnd(run, f, 2, null); run.ev.push({ t: 'in', x: f.ex, y: BOARD.rim, kind: f.kind, gate: g, gold: f.gold, f }); }
      else { runEnd(run, f, 3, g >= 0 ? 'wrong' : 'bramble'); f.gate = g; run.ev.push({ t: 'out', x: f.ex, y: BOARD.rim, kind: f.kind, why: f.why, f }); }
    } else if (b.x < -0.3 || b.x > 1.5 || b.y > 2 || b.y < -1 || run.step > run.limit) { runEnd(run, f, 3, 'slow'); run.ev.push({ t: 'out', x: f.ex, y: f.ey, kind: f.kind, why: 'slow', f }); }
    else { open++; if (b.rest <= RULES.stuckAfter) moving++; }
  }
  // a fruit lying still is only given up on once nothing else is on its way: it may be sitting on a see-saw, waiting for the next one
  if (open && !moving && !waiting) { for (const f of F) if (f.st === 1) { runEnd(run, f, 3, 'stuck'); run.ev.push({ t: 'out', x: f.ex, y: f.ey, kind: f.kind, why: 'stuck', f }); } open = 0; }
  if (!open) { run.done = true; run.ok = F.every(f => f.st === 2); }
}
// Advance by a frame's worth of time in whole steps. Returns the number of steps taken.
function runAdvance(run, dt, maxSteps) {
  const h = PHYS.H, lim = maxSteps || 60; run.acc += dt; let k = 0;
  while (run.acc >= h && k < lim) {
    if (!run.done) runStep(run);
    else if (run.tail < 3) { physStep(run.W); run.W.hits.length = 0; run.tail += h; }       // nothing left to decide: let see-saws and doors swing back
    else break;
    run.acc -= h; k++;
  }
  if (run.acc > h) run.acc = 0;
  run.alpha = run.W.alpha = run.done && run.tail >= 3 ? 1 : run.acc / h;
  for (const f of run.fruits) if (f.sq > 0) f.sq = Math.max(0, f.sq - dt * 5);
  for (const p of run.pieces) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 5);
  for (const p of run.tools) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 5);
  for (let g = 0; g < run.pop.length; g++) if (run.pop[g] > 0) run.pop[g] = Math.max(0, run.pop[g] - dt * 4);
  // once all is quiet, wheels and pinwheels ease round to how they stand at the start of a run, so the next one begins from a picture that matches
  if (run.done && run.tail >= 3 && !run.home) {
    let far = false;
    for (const R of run.W.rotors) {
      const p = R.ref; if (!p || (p.t !== 'wheel' && p.t !== 'pin')) continue;
      const n = p.t === 'wheel' ? (p.n || 4) : 4, sym = 2 * Math.PI / n, a0 = p.t === 'wheel' ? 0 : (p.tool ? 0.4 : (p.a || 0.4));
      let d = (a0 - R.a) % sym; if (d > sym / 2) d -= sym; if (d < -sym / 2) d += sym;
      if (Math.abs(d) > 0.002) { far = true; R.a += d * Math.min(1, dt * 5); } else R.a += d;
      R.pa = R.a; R.w = 0; physRotorPose(R);
    }
    if (!far) run.home = true;
  }
  return k;
}
// straight to the end, for the tools: { ok, four, wish, steps }
function runToEnd(run) { let n = 0; while (!run.done && n++ < 40000) runStep(run); return run; }
function testLayout(def, layout) {
  const out = { ok: true, four: false, wish: def.wish.map(() => 0), steps: 0, runs: [] };
  for (let trial = 0; trial < (def.lucky ? 2 : 1); trial++) {
    const run = runToEnd(makeRun(def, layout, trial)); out.runs.push(run);
    out.steps += run.step; if (!run.ok) out.ok = false; if (run.four) out.four = true;
    run.wish.forEach((n, i) => { out.wish[i] += n; });
  }
  return out;
}

// ---------------------------------------------------------------- the toolbox
function toolAllow(def, type) { return def.tools[type] || 0; }
function toolCount(type) { let n = 0; for (const d of B.layout) if (d[0] === type) n++; return n; }
function snap(v) { return Math.round(v / GRID) * GRID; }
function snapDeg(deg) { let a = Math.round(deg / TURN) * TURN; a = ((a + 180) % 360 + 360) % 360 - 180; return a; }
function barDeg(type, deg) { let a = snapDeg(deg); if (TOOL[type].kind === 'bar') { if (a > 90) a -= 180; else if (a <= -90) a += 180; } return a; }   // a plank turned half round is the same plank
function inZone(def, x, y) { for (const z of def.zones) if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) return true; return false; }
// where a tool may stand: on the grid, inside the frame (a plank may butt up against a post but not poke through it)
function toolFit(def, type, x, y, deg) {
  const T = TOOL[type], a = T.turn ? barDeg(type, deg || 0) : 0;
  const hx = T.kind === 'bar' || T.kind === 'seesaw' ? Math.abs(Math.cos(a * DEG)) * T.len / 2 - 0.012 : T.kind === 'pin' ? T.len : T.r;
  const lo = Math.ceil((hx - 1e-9) / GRID) * GRID, hi = Math.floor((BOARD.w - hx + 1e-9) / GRID) * GRID;
  x = Math.max(lo, Math.min(hi, snap(x))); y = Math.max(BOARD.top, Math.min(BOARD.bot, snap(y)));
  return [type, +x.toFixed(2), +y.toFixed(2), a];
}
function benchChanged() {
  B.view = makeRun(B.def, B.layout, 0);
  if (!B.st.solved) B.st.draft = B.layout.map(d => d.slice());
}
function toolAdd(type, x, y, deg) {
  if (!TOOL[type] || B.phase !== 'edit' || toolCount(type) >= toolAllow(B.def, type)) return null;
  const d = toolFit(B.def, type, x, y, deg); B.layout.push(d); benchChanged(); return d;
}
function toolSet(d, x, y, deg) {
  if (B.phase !== 'edit') return; const q = toolFit(B.def, d[0], x, y, deg == null ? d[3] : deg);
  if (q[1] === d[1] && q[2] === d[2] && q[3] === d[3]) return false;
  d[1] = q[1]; d[2] = q[2]; d[3] = q[3]; benchChanged(); return true;
}
function toolDel(d) { if (B.phase !== 'edit') return; const i = B.layout.indexOf(d); if (i >= 0) { B.layout.splice(i, 1); benchChanged(); } }
function toolsClear() { if (B.phase !== 'edit') return; B.layout.length = 0; benchChanged(); }
function layoutBad() { for (const d of B.layout) if (inZone(B.def, d[1], d[2])) return d; return null; }

// ---------------------------------------------------------------- the bench: building one stretch
function benchEnter(i) {
  const def = STRETCHES[i], st = stState(def);
  B.on = true; B.i = i; B.def = def; B.st = st; G.mode = 'build';
  B.layout = (st.solved ? st.tools : st.draft || []).filter(d => TOOL[d[0]] && toolAllow(def, d[0]) > 0).map(d => d.slice());
  B.phase = 'edit'; B.run = null; B.trails = []; B.prev = []; B.result = null; B.got = null; B.wait = 0; B.old = null;
  if (i === 0 && !st.solved && st.hints < def.sol.length) st.hints = def.sol.length;          // the very first stretch shows where things go
  B.view = makeRun(def, B.layout, 0);
}
function benchLeave() { B.on = false; B.run = null; G.mode = 'hill'; }
function benchStart(trial) {
  B.trial = trial; B.run = makeRun(B.def, B.layout, trial); B.run.rec = true; B.run.loud = true; B.phase = 'run';
}
function benchGo() {
  if (B.phase === 'run' || B.phase === 'won') return false;
  if (layoutBad()) { G.ev.push({ t: 'bad' }); return false; }
  B.st.tries++; S.stats.tries++; B.prev = B.trails; B.trails = []; B.got = { four: false, wish: B.def.wish.map(() => 0) }; B.result = null;
  benchStart(0); G.ev.push({ t: 'go' });
  return true;
}
function benchKeepTrails() {
  for (const f of B.run.fruits) if (f.trail.length > 2 || f.st >= 2) B.trails.push({ kind: f.kind, pts: f.trail, ok: f.st === 2, why: f.why, x: f.ex, y: f.ey, trial: B.trial });
}
function benchStop() {
  if (B.phase !== 'run') return;
  if (B.run) { for (const f of B.run.fruits) if (f.st === 1) { f.ex = f.b.sx; f.ey = f.b.sy; f.why = 'stop'; } benchKeepTrails(); }
  B.run = null; B.phase = 'edit'; G.ev.push({ t: 'stop' });
}
function benchUpdate(dt) {
  if (B.phase !== 'run' || !B.run) { if (B.view) runAdvance(B.view, 0, 1); return; }
  const run = B.run;
  if (B.wait > 0) { B.wait -= dt; if (B.wait <= 0) { benchKeepTrails(); benchStart(1); G.ev.push({ t: 'side' }); } return; }
  runAdvance(run, dt * B.speed, 60 * B.speed);
  for (const e of run.ev) { e.i = B.i; if (e.t === 'four') B.got.four = true; else if (e.t === 'wish') B.got.wish[e.n]++; G.ev.push(e); }
  run.ev.length = 0;
  if (!run.done) return;
  if (!run.ok) { const bad = run.fruits.find(f => f.st === 3); benchKeepTrails(); B.run = null; B.phase = 'edit'; B.result = { ok: false, why: bad.why, kind: bad.kind, gate: bad.gate, trial: B.trial }; G.ev.push({ t: 'fail', why: bad.why, kind: bad.kind, gate: bad.gate, trial: B.trial }); return; }
  if (B.def.lucky && B.trial === 0) { B.wait = 0.5; return; }
  benchKeepTrails(); benchWin();
}
function benchWin() {
  const st = B.st, def = B.def, n = B.layout.length, first = !st.solved;
  const res = { ok: true, first, four: !st.four && B.got.four && !!def.four, thrift: !st.thrift && n <= def.par, tools: n, par: def.par, coins: 0, luck: 0, wish: B.got.wish.reduce((a, b) => a + (b ? 1 : 0), 0), grew: first && B.i + 1, changed: false };
  if (first) res.coins += solveReward(def);
  if (res.thrift) res.coins += Math.round(solveReward(def) * 0.5);
  B.old = first ? null : st.tools; res.changed = !first && JSON.stringify(st.tools) !== JSON.stringify(B.layout);
  B.oldWn = st.wn | 0; st.solved = 1; st.tools = B.layout.map(d => d.slice()); st.wn = B.got.wish.reduce((a, b) => a + b, 0); delete st.draft;
  if (res.four) { st.four = 1; res.luck = 1; }
  if (res.thrift) st.thrift = 1;
  S.coins += res.coins; S.stats.earned += res.coins;
  H.runs[B.i] = null;
  B.run = null; B.phase = 'won'; B.result = res; B.view = makeRun(def, B.layout, 0);
  G.ev.push({ t: 'solved', res });
}
// after a second solve: go back to the layout that was on the hill before
function benchPutBack() { if (!B.old) return; B.st.tools = B.old; B.st.wn = B.oldWn; B.old = null; H.runs[B.i] = null; }
function benchAgain() { if (B.phase === 'won') { B.phase = 'edit'; B.result = null; } }
function hintBuy() {
  const st = B.st, def = B.def; if (st.hints >= def.sol.length) return false;
  const c = hintCost(def); if (S.coins < c) return false;
  S.coins -= c; st.hints++; S.stats.hints++; G.ev.push({ t: 'hint' }); return true;
}
function hintGhosts() { return B.def.sol.slice(0, B.st.hints); }

// ---------------------------------------------------------------- the hill
function hillReset() { H.runs = []; H.tokens = []; H.q = 0; H.gq = 0; H.timer = 1.5; H.cd = 0; H.shake = 0; H.rateAcc = 0; H.rateT = 0; }
function hillBusy(i) { for (const t of H.tokens) if (t.i === i && t.st === 'run') return true; return false; }
// a stretch as it stands on the hill, for drawing it when nothing is going through
function hillRun(i) { let r = H.runs[i]; if (!r) { const def = STRETCHES[i], st = S.st[def.id]; r = H.runs[i] = makeRun(def, st && st.solved ? st.tools : [], 0); r.done = true; r.tail = 3; r.home = true; } return r; }
function pay(i, kind, gold, mult, x, y, tag) {
  const n = Math.max(1, Math.round(PROD[kind].val * depthPay(i) * mult * (gold ? RULES.goldMult : 1) * valueMult()));
  S.coins += n; S.stats.earned += n; H.rateAcc += n;
  G.ev.push({ t: 'coin', i, x, y, n, gold, tag, mult });
  return n;
}
function bellRing() {
  S.bell++;
  if (S.bell >= bellNeed() && H.gq === 0) { S.bell = 0; S.stats.windfalls++; H.gq += windfallSize(); G.ev.push({ t: 'windfall', n: windfallSize() }); }
}
function hillEnter(tok, i) {
  const def = STRETCHES[i], st = S.st[def.id];
  tok.i = i; tok.st = 'run'; tok.t = 0; tok.lucky = !!def.lucky && G.rnd() < forkChance(luck());
  const drops = tok.lucky ? def.lucky : def.drops, was = tok.gold; tok.gold = {};
  const golds = drops.map(d => d.tree ? (tok.wf || G.rnd() < goldChance(luck())) : !!was[d.k]);
  drops.forEach((d, j) => { if (golds[j]) tok.gold[d.k] = true; if (d.tree) { S.stats.fruit++; if (golds[j]) S.stats.gold++; } });
  const run = makeRun(def, st.tools, tok.lucky ? 1 : 0, golds); run.tok = tok; run.loud = i >= H.view0 && i <= H.view1; H.runs[i] = run;
  if (tok.lucky) { S.stats.lucky++; G.ev.push({ t: 'lucky', i, x: drops[0].x }); }
  if (def.tree) G.ev.push({ t: 'shake', i });
}
// a batch that starts part of the way down: used to show a new stretch joining the hill
function hillSpawnAt(i) {
  if (i < 0 || i >= frontier() || hillBusy(i)) return null;
  const tok = { id: H.nextId++, i, st: 'run', t: 0, gold: {}, wf: false, lucky: false };
  H.tokens.push(tok); hillEnter(tok, i); return tok;
}
function hillSend() { if (H.cd > 0 || H.q >= RULES.queueMax || !frontier()) return false; H.q++; H.cd = RULES.handCool; return true; }
function hillUpdate(dt) {
  const len = frontier(); S.time += dt;
  if (H.cd > 0) H.cd -= dt; if (H.shake > 0) H.shake = Math.max(0, H.shake - dt * 3);
  if (!len) return;
  H.timer -= dt; if (H.timer <= 0) { H.timer += shakeInterval(); if (H.q < RULES.queueMax) H.q++; }
  if ((H.q > 0 || H.gq > 0) && !hillBusy(0)) {
    const wf = H.gq > 0; if (wf) H.gq--; else H.q--;
    const tok = { id: H.nextId++, i: 0, st: 'run', t: 0, gold: {}, wf, lucky: false };
    H.tokens.push(tok); hillEnter(tok, 0); H.shake = 1; S.stats.runs++;
  }
  for (let k = H.tokens.length - 1; k >= 0; k--) {
    const tok = H.tokens[k], i = tok.i;
    if (tok.st === 'run') {
      const run = H.runs[i]; if (!run || run.tok !== tok) { tok.st = 'pot'; tok.t = 0; continue; }
      run.loud = i >= H.view0 && i <= H.view1;
      runAdvance(run, dt, 60);
      for (const e of run.ev) {
        e.i = i;
        if (e.t === 'in') { const g = run.def.gates[e.gate]; pay(i, e.kind, e.gold, (g.sell ? stallMult() : 1) * (tok.lucky ? RULES.luckyMult : 1), e.x, e.y, g.sell ? 'sell' : 'pass'); if (g.sell) { S.stats.sold++; bellRing(); } }
        else if (e.t === 'wish') { const m = dipDraw(luck(), G.rnd()); S.stats.wishes++; pay(i, e.f.kind, e.f.gold, m, e.x, e.y, 'wish'); bellRing(); }
        else if (e.t === 'hoop') pay(i, e.f.kind, e.f.gold, RULES.hoopMult, e.x, e.y, 'hoop');
        else if (e.t === 'out') S.stats.slips++;
        if (run.loud) G.ev.push(e);
      }
      run.ev.length = 0;
      if (run.done) { tok.st = 'pot'; tok.t = 0; run.tok = null; }
    } else {
      tok.t += dt;
      if (tok.t < RULES.potWait) continue;
      if (i + 1 >= len) { H.tokens.splice(k, 1); G.ev.push({ t: 'end', i }); }
      else if (!hillBusy(i + 1)) hillEnter(tok, i + 1);
    }
  }
  // stretches in view that nothing is passing through still settle and ease home
  for (let i = Math.max(0, H.view0); i <= H.view1 && i < len; i++) { const r = H.runs[i]; if (r && !r.tok && !r.home) runAdvance(r, dt, 60); }
  H.rateT += dt;
  if (H.rateT >= 10) { const r = H.rateAcc / H.rateT; S.rate = S.rate ? S.rate * 0.7 + r * 0.3 : r; H.rateAcc = 0; H.rateT = 0; }
}
// what one batch earns on the way down, on average, as the hill stands (for the Shed's small print and the tools)
function hillWorth() {
  const len = frontier(), L = luck(); let sum = 0, dip = 0;
  for (let k = 0; k < 200; k++) dip += dipDraw(L, (k + 0.5) / 200); dip /= 200;
  for (let i = 0; i < len; i++) {
    const def = STRETCHES[i], st = S.st[def.id], p = def.lucky ? forkChance(L) : 0, gp = 1 + goldChance(L) * (RULES.goldMult - 1);
    for (const d of def.drops) { const g = def.gates.find(q => q.kinds.indexOf(d.k) >= 0); sum += PROD[d.k].val * depthPay(i) * gp * ((g && g.sell ? stallMult() : 1) * (1 + p * (RULES.luckyMult - 1)) + p * RULES.hoopMult + (st.wn || 0) * dip / def.drops.length); }
  }
  return sum * valueMult();
}

// ---------------------------------------------------------------- the Shed and the land office
// About what the hill makes in a second, Windfalls and all: what one batch is worth, how often one can leave, and
// the golden batches the bell adds for every clover rustle and cook's sale on the way down.
function hillRate() {
  const f = frontier(); if (!f) return 0;
  const gp = 1 + goldChance(luck()) * (RULES.goldMult - 1); let rings = 0;
  for (let i = 0; i < f; i++) { const def = STRETCHES[i]; rings += S.st[def.id].wn || 0; for (const d of def.drops) { const g = def.gates.find(q => q.kinds.indexOf(d.k) >= 0); if (g && g.sell) rings++; } }
  return hillWorth() * (1 + windfallSize() * (RULES.goldMult / gp) * rings / bellNeed()) / Math.max(shakeInterval(), 5);
}
function upCost(k) { return UPG[k].cost(upLvl(k)); }
function canBuy(k) { return upLvl(k) < UPG[k].max && S.coins >= upCost(k); }
function buy(k) { if (!canBuy(k)) return false; S.coins -= upCost(k); S.up[k] = upLvl(k) + 1; G.ev.push({ t: 'buy', k }); return true; }
function nextOrchard() { return S.orch < ORCHARDS.length ? ORCHARDS[S.orch] : null; }
function orchardReady() { const o = nextOrchard(); return !!o && frontier() >= o.first; }       // every stretch above it is joined up
function buyOrchard() { const o = nextOrchard(); if (!o || !orchardReady() || S.coins < o.cost) return false; S.coins -= o.cost; S.orch++; G.ev.push({ t: 'orchard', o: o.idx }); return true; }

// ---------------------------------------------------------------- saving
function newGame(seed) { S = freshState(); G.rnd = seed != null ? mulberry32(seed) : Math.random; G.away = null; hillReset(); B.on = false; G.mode = 'hill'; }
function saveGame() {
  S.last = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }        // no storage (private mode, a sandboxed frame, node): play on unsaved
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function adoptState(d) {
  if (!d || d.v !== 2 || typeof d.st !== 'object') return false;
  const f = freshState(); S = Object.assign(f, d); S.stats = Object.assign(freshState().stats, d.stats || {}); S.up = Object.assign({}, d.up || {}); S.seen = Object.assign({}, d.seen || {});
  S.coins = Math.max(0, +S.coins || 0); S.orch = Math.max(1, Math.min(ORCHARDS.length, S.orch | 0)); S.st = {};
  for (const def of STRETCHES) {
    const s = d.st[def.id]; if (!s) continue;
    const clean = L => (Array.isArray(L) ? L : []).filter(q => Array.isArray(q) && TOOL[q[0]] && toolAllow(def, q[0]) > 0).map(q => toolFit(def, q[0], +q[1] || 0, +q[2] || 0, +q[3] || 0));
    const o = S.st[def.id] = { tools: clean(s.tools), solved: s.solved ? 1 : 0, four: s.four ? 1 : 0, thrift: s.thrift ? 1 : 0, hints: Math.max(0, Math.min(def.sol.length, s.hints | 0)), tries: s.tries | 0, wn: s.wn | 0 };
    if (s.draft && !o.solved) o.draft = clean(s.draft);
  }
  // an orchard is open if anything in it has been built
  for (const def of STRETCHES) if (S.st[def.id] && S.st[def.id].solved && def.o >= S.orch) S.orch = def.o + 1;
  return true;
}
function loadGame() {
  let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { }
  if (!raw) return false;
  let d; try { d = JSON.parse(raw); } catch (e) { return false; }
  if (!adoptState(d)) return false;
  G.rnd = Math.random; hillReset(); B.on = false; G.mode = 'hill';
  // the Minifolk carried on while you were away, at half the pace the hill was making
  const away = Math.min(awayCap(), (Date.now() - (S.last || Date.now())) / 1000), rate = S.rate || hillRate();   // no measurement yet: what the hill ought to make
  G.away = null;
  if (away > 90 && rate > 0) { const coins = Math.floor(away * rate * RULES.awayRate); if (coins > 0) { S.coins += coins; S.stats.earned += coins; G.away = { coins, secs: away }; } }
  return true;
}
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
// a save as a block of text, to carry to another phone
function exportSave() { S.last = Date.now(); const s = JSON.stringify(S); let b; try { b = btoa(unescape(encodeURIComponent(s))); } catch (e) { b = Buffer.from(s, 'utf8').toString('base64'); } return 'MFW2.' + b; }
function importSave(text) {
  const m = /MFW2\.([A-Za-z0-9+/=]+)/.exec(String(text).replace(/\s+/g, '')); if (!m) return false;
  let d; try { let s; try { s = decodeURIComponent(escape(atob(m[1]))); } catch (e) { s = Buffer.from(m[1], 'base64').toString('utf8'); } d = JSON.parse(s); } catch (e) { return false; }
  const keep = S; if (!adoptState(d)) { S = keep; return false; }
  hillReset(); B.on = false; G.mode = 'hill'; G.away = null; saveGame(); return true;
}
;(typeof window !== 'undefined' ? window : globalThis).__stage = ((typeof window !== 'undefined' ? window : globalThis).__stage || []).concat('sim.js loaded');
