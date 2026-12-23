// Finds layouts that solve a stretch, and says how sturdy a layout is. Used by dev/solve.js and dev/check.js.
'use strict';
const g = require('./load');
const { BOARD, TOOL, PROD } = g;

function evalLayout(def, layout, goal) {
  let pen = 0, four = false; const trails = [], wish = def.wish.map(() => 0); let steps = 0;
  for (let trial = 0; trial < (def.lucky ? 2 : 1); trial++) {
    const run = g.makeRun(def, layout, trial); run.rec = true; g.runToEnd(run); steps += run.step;
    if (run.four) four = true; run.wish.forEach((n, i) => { wish[i] += n; });
    for (const f of run.fruits) {
      trails.push(f.trail);
      if (f.st === 2) continue;
      const gate = def.gates.find(q => q.kinds.indexOf(f.kind) >= 0), gx = (gate.x0 + gate.x1) / 2;
      if (f.why === 'bramble' || f.why === 'wrong') pen += 1 + Math.abs(f.ex - gx);
      else pen += 2.5 + Math.hypot(f.ex - gx, f.ey - 1.45);
    }
  }
  const ok = pen === 0;
  if (goal === 'four' && !four) { let md = 9; for (const t of trails) for (let i = 0; i < t.length; i += 2) md = Math.min(md, Math.hypot(t[i] - def.four[0], t[i + 1] - def.four[1])); pen += 1 + md; }
  if (goal === 'wish') { def.wish.forEach((w, i) => { if (!wish[i]) { let md = 9; for (const t of trails) for (let k = 0; k < t.length; k += 2) md = Math.min(md, Math.hypot(t[k] - w[0], t[k + 1] - w[1])); pen += 0.5 + md; } }); }
  return { pen, ok, four, wish, trails, steps };
}
function fits(def, d) { return !g.inZone(def, d[1], d[2]); }
function randTool(def, type, rnd, trails) {
  const T = TOOL[type]; let x, y;
  const t = trails && trails.length ? trails[Math.floor(rnd() * trails.length)] : null;
  if (t && t.length > 8 && rnd() < 0.85) { const i = 2 * Math.floor(rnd() * (t.length / 2)); x = t[i] + (rnd() - 0.5) * 0.12; y = t[i + 1] + (rnd() - 0.2) * 0.1; }
  else { x = rnd() * BOARD.w; y = BOARD.top + rnd() * (BOARD.bot - BOARD.top); }
  const deg = T.kind === 'fan' ? Math.round(rnd() * 72) * 5 - 180 : T.turn ? Math.round((rnd() - 0.5) * 28) * 5 : 0;
  return g.toolFit(def, type, x, y, deg);
}
function pickTypes(tools, k, rnd) {
  const bag = []; for (const t in tools) for (let i = 0; i < tools[t]; i++) bag.push(t);
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const q = bag[i]; bag[i] = bag[j]; bag[j] = q; }
  return bag.slice(0, k);
}
function construct(def, tools, k, rnd, goal) {
  const layout = []; let ev = evalLayout(def, layout, goal);
  for (const type of pickTypes(tools, k, rnd)) {
    let d = null; for (let tries = 0; tries < 8 && !d; tries++) { const q = randTool(def, type, rnd, ev.trails); if (fits(def, q)) d = q; }
    if (!d) continue; layout.push(d); ev = evalLayout(def, layout, goal);
  }
  return { layout, ev };
}
function mutate(def, layout, rnd, trails) {
  const L = layout.map(d => d.slice()); if (!L.length) return L;
  const i = Math.floor(rnd() * L.length), d = L[i], u = rnd(); let q;
  if (u < 0.45) q = g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 8) * 0.01, d[2] + Math.round((rnd() - 0.5) * 8) * 0.01, d[3]);
  else if (u < 0.7) q = g.toolFit(def, d[0], d[1], d[2], d[3] + Math.round((rnd() - 0.5) * 8) * 5);
  else if (u < 0.85) q = g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 4) * 0.01, d[2] + Math.round((rnd() - 0.5) * 4) * 0.01, d[3] + Math.round((rnd() - 0.5) * 4) * 5);
  else q = randTool(def, d[0], rnd, trails);
  if (fits(def, q)) L[i] = q;
  return L;
}
const key = L => JSON.stringify(L.slice().sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[2] - b[2]));
// opts: { tools, k, n, goal: 'ok' | 'four' | 'wish', seed: layout, rseed, want }
function search(def, opts) {
  const tools = opts.tools || def.tools, rnd = g.mulberry32(opts.rseed || 1), goal = opts.goal || 'ok', n = opts.n || 2000, want = opts.want || 6;
  let kmax = 0; for (const t in tools) kmax += tools[t]; const k = Math.min(opts.k != null ? opts.k : kmax, kmax);
  const pool = [], seen = new Set(), sols = [];
  const add = (layout, ev) => { const id = key(layout); if (seen.has(id)) return; seen.add(id); if (ev.pen === 0) sols.push({ layout, ev }); pool.push({ layout, ev }); pool.sort((a, b) => a.ev.pen - b.ev.pen); if (pool.length > 14) pool.length = 14; };
  if (opts.seed) add(opts.seed.map(d => g.toolFit(def, d[0], d[1], d[2], d[3])), evalLayout(def, opts.seed, goal));
  let runs = 0;
  for (let it = 0; it < n && sols.length < want; it++) {
    if (!pool.length || rnd() < (opts.seed ? 0.1 : 0.4)) { const c = construct(def, tools, k, rnd, goal); runs += k + 1; add(c.layout, c.ev); }
    else { const p = pool[Math.floor(rnd() * rnd() * pool.length)], L = mutate(def, p.layout, rnd, p.ev.trails); const ev = evalLayout(def, L, goal); runs++; add(L, ev); }
  }
  return { sols, best: pool[0] || null, runs };
}
// how many of a layout's nearest neighbours (one tool one notch over, or one notch round) still work: 1 is rock solid
function sturdy(def, layout, goal) {
  let ok = 0, n = 0;
  layout.forEach((d, i) => {
    const moves = [[0.01, 0, 0], [-0.01, 0, 0], [0, 0.01, 0], [0, -0.01, 0]]; if (TOOL[d[0]].turn) moves.push([0, 0, 5], [0, 0, -5]);
    for (const m of moves) {
      const q = g.toolFit(def, d[0], d[1] + m[0], d[2] + m[1], d[3] + m[2]); if (q[1] === d[1] && q[2] === d[2] && q[3] === d[3]) continue;
      const L = layout.map(x => x.slice()); L[i] = q; n++; const ev = evalLayout(def, L, goal); if (ev.pen === 0) ok++;
    }
  });
  return n ? ok / n : 1;
}
// the same layout with the fruit let go a hair to one side: a layout that only works to the last decimal place fails this
function jitter(def, layout, goal) {
  const save = d => d.x; let ok = true; const all = def.drops.concat(def.lucky || []), xs = all.map(save);
  for (const dx of [1e-7, -1e-7, 1e-5, -1e-5, 0.0004, -0.0004]) { all.forEach((d, i) => { d.x = xs[i] + dx; }); const ev = evalLayout(def, layout, goal); if (ev.pen !== 0) ok = false; }
  all.forEach((d, i) => { d.x = xs[i]; });
  return ok;
}

// how forgiving a layout is: the share of nudged copies (every tool up to 2 cm and 5 degrees off) that still work
function wide(def, layout, goal, n, seed) {
  const rnd = g.mulberry32(seed || 7); let ok = 0;
  for (let i = 0; i < n; i++) { const L = layout.map(d => g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 4) * 0.01, d[2] + Math.round((rnd() - 0.5) * 4) * 0.01, d[3] + (TOOL[d[0]].turn ? Math.round((rnd() - 0.5) * 2) * 5 : 0))); if (fitsAll(def, L) && evalLayout(def, L, goal).pen === 0) ok++; }
  return ok / n;
}
function fitsAll(def, L) { for (const d of L) if (!fits(def, d)) return false; return true; }
// walk a working layout towards the middle of the region where it works
function polish(def, layout, goal, iters, rseed) {
  const rnd = g.mulberry32(rseed || 5); const score = L => wide(def, L, goal, 24, 7) + 0.5 * sturdy(def, L, goal);
  let best = layout.map(d => d.slice()), bs = score(best);
  for (let it = 0; it < (iters || 40) && bs < 1.45; it++) {
    const L = best.map(d => d.slice()), i = Math.floor(rnd() * L.length), d = L[i], u = rnd();
    const q = u < 0.6 ? g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 6) * 0.01, d[2] + Math.round((rnd() - 0.5) * 6) * 0.01, d[3]) : g.toolFit(def, d[0], d[1], d[2], d[3] + (rnd() < 0.5 ? 5 : -5) * (1 + Math.floor(rnd() * 2)));
    if (!fits(def, q)) continue; L[i] = q;
    if (evalLayout(def, L, goal).pen !== 0) continue;
    const sc = score(L); if (sc > bs) { best = L; bs = sc; }
  }
  return best;
}
function fmt(L) { return '[' + L.map(d => `['${d[0]}', ${d[1].toFixed(2)}, ${d[2].toFixed(2)}, ${d[3]}]`).join(', ') + ']'; }
module.exports = { evalLayout, search, sturdy, jitter, fmt, key, wide, polish };
