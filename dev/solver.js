// Finds layouts that solve an orchard down to a given screen, and says how sturdy a layout is.
// A layout is one list of tools for each screen: [[[tool, x, y, degrees], ...], ...]. Used by dev/work.js and dev/check.js.
'use strict';
const g = require('./load');
const { BOARD, TOOL, SH } = g;

const copy = L => L.map(a => a.map(d => d.slice()));
const sameTool = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
// goal: null, { four: s } to also brush screen s's four-leaf, { wish: s } to brush all of screen s's wish clovers
function evalChain(o, J, lay, goal) {
  const run = g.makeRun(o, J, lay); run.rec = true; g.runToEnd(run);
  const bot = o.stretches[J - 1]; let pen = 0; const trails = [];
  for (const f of run.fruits) {
    trails.push(f.trail);
    if (f.st === 2) continue;
    const low = f.why === 'bramble' || f.why === 'wrong' || f.why === 'pit' || f.why === 'thorn';
    if (f.s === J - 1) {
      const gate = bot.gates.find(q => q.kinds.indexOf(f.kind) >= 0), gx = gate ? (gate.x0 + gate.x1) / 2 : 0.6, gy = (J - 1) * SH + BOARD.rim;
      pen += low ? 1 + Math.abs(f.ex - gx) : 2.5 + Math.hypot(f.ex - gx, f.ey - gy);
    } else {
      // lost higher up: what counts is how far it was from a gap that is still open
      const def = o.stretches[f.s], nx = o.stretches[f.s + 1]; let d = 9;
      def.gates.forEach((q, h) => { if (nx.plugs.indexOf(h) < 0) d = Math.min(d, Math.abs(f.ex - (q.x0 + q.x1) / 2)); });
      pen += 4 * (J - 1 - f.s) + (low ? d : 1.5 + d + Math.abs(f.ey - (f.s * SH + BOARD.rim)));
    }
  }
  const ok = pen === 0;
  const near = (s, p) => { let md = 9; for (const t of trails) for (let i = 0; i < t.length; i += 2) md = Math.min(md, Math.hypot(t[i] - p[0], t[i + 1] - s * SH - p[1])); return md; };
  if (goal && goal.four != null && !run.four[goal.four]) pen += 1 + near(goal.four, o.stretches[goal.four].four);
  if (goal && goal.wish != null) o.stretches[goal.wish].wish.forEach((w, i) => { if (!run.wish[goal.wish][i]) pen += 0.5 + near(goal.wish, w); });
  return { pen, ok, four: run.four, wish: run.wish, trails, steps: run.step, pace: g.runPace(run) };
}
function fits(def, d) { return !g.inZone(def, d[1], d[2]); }
function fitsAll(o, L) { for (let s = 0; s < L.length; s++) for (const d of L[s]) if (!fits(o.stretches[s], d)) return false; return true; }
// a tool somewhere on screen s, most often near where fruit has been seen to go
function randTool(def, s, type, rnd, trails) {
  const T = TOOL[type]; let x, y, pts = null;
  if (trails && rnd() < 0.85) { pts = []; for (const t of trails) for (let i = 0; i < t.length; i += 2) if (Math.floor(t[i + 1] / SH) === s) pts.push(t[i], t[i + 1] - s * SH); }
  if (pts && pts.length > 8) { const i = 2 * Math.floor(rnd() * (pts.length / 2)); x = pts[i] + (rnd() - 0.5) * 0.12; y = pts[i + 1] + (rnd() - 0.2) * 0.1; }
  else { x = rnd() * BOARD.w; y = BOARD.top + rnd() * (BOARD.bot - BOARD.top); }
  const deg = T.kind === 'fan' ? Math.round(rnd() * 72) * 5 - 180 : T.turn ? Math.round((rnd() - 0.5) * 28) * 5 : 0;
  return g.toolFit(def, type, x, y, deg);
}
function count(L, type) { let n = 0; for (const d of L) if (d[0] === type) n++; return n; }
// One change to a layout. free[s]: may screen s be touched at all; room[s]: how many tools screen s may hold
function mutate(o, J, lay, rnd, trails, opt) {
  const L = copy(lay), free = opt.free, room = opt.room;
  // which screen: the new one most often, then the one above it, then further up
  const ws = []; let tot = 0;
  for (let s = 0; s < J; s++) { const w = !free[s] ? 0 : s === J - 1 ? 5 : s === J - 2 ? 3 : 1; ws.push(w); tot += w; }
  if (!tot) return L;
  let u = rnd() * tot, s = 0; while (s < J - 1 && (u -= ws[s]) >= 0) s++;
  while (!free[s]) s = (s + 1) % J;
  const def = o.stretches[s], T = L[s], v = rnd();
  const types = Object.keys(def.tools).filter(t => count(T, t) < def.tools[t]);
  if ((v < 0.12 || !T.length) && T.length < room[s] && types.length) { const q = randTool(def, s, types[Math.floor(rnd() * types.length)], rnd, trails); if (fits(def, q)) T.push(q); return L; }
  if (!T.length) return L;
  const i = Math.floor(rnd() * T.length), d = T[i]; let q;
  if (v < 0.17 && opt.drop) { T.splice(i, 1); return L; }
  if (v < 0.24) { const other = Object.keys(def.tools).filter(t => t !== d[0] && count(T, t) < def.tools[t]); if (other.length) { q = g.toolFit(def, other[Math.floor(rnd() * other.length)], d[1], d[2], d[3]); if (fits(def, q)) T[i] = q; return L; } }
  if (v < 0.55) q = g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 8) * 0.01, d[2] + Math.round((rnd() - 0.5) * 8) * 0.01, d[3]);
  else if (v < 0.75) q = g.toolFit(def, d[0], d[1], d[2], d[3] + Math.round((rnd() - 0.5) * 8) * 5);
  else if (v < 0.87) q = g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 4) * 0.01, d[2] + Math.round((rnd() - 0.5) * 4) * 0.01, d[3] + Math.round((rnd() - 0.5) * 4) * 5);
  else q = randTool(def, s, d[0], rnd, trails);
  if (fits(def, q)) T[i] = q;
  return L;
}
const key = L => JSON.stringify(L.map(T => T.slice().sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[2] - b[2] || a[3] - b[3])));
// how many tools on screens above the last are not where base has them
function changes(lay, base, J) { let n = 0; for (let s = 0; s < J - 1; s++) { const B = base[s] || []; for (const d of lay[s]) if (!B.some(b => sameTool(b, d))) n++; for (const b of B) if (!lay[s].some(d => sameTool(b, d))) n += 0.5; } return n; }      // a piece taken away counts for half
// opts: { base: layout to start from, free: [bool per screen], room: [max tools per screen], n, want, goal, rseed, drop }
function search(o, J, opts) {
  const rnd = g.mulberry32(opts.rseed || 1), goal = opts.goal || null, n = opts.n || 2000, want = opts.want || 6;
  const free = opts.free || o.stretches.slice(0, J).map(() => true);
  const room = opts.room || o.stretches.slice(0, J).map((d, s) => { let k = 0; for (const t in d.tools) k += d.tools[t]; return s < J - 1 ? Math.min(k, d.par) : k; });
  const base = copy(opts.base); while (base.length < J) base.push([]);
  const pool = [], seen = new Set(), sols = [], mo = { free, room, drop: !!opts.drop };
  const add = (lay, ev) => { const id = key(lay); if (seen.has(id)) return; seen.add(id); if (ev.pen === 0) sols.push({ lay, ev }); pool.push({ lay, ev }); pool.sort((a, b) => a.ev.pen - b.ev.pen); if (pool.length > 16) pool.length = 16; };
  add(base, evalChain(o, J, base, goal));
  let runs = 1;
  for (let it = 0; it < n && sols.length < want; it++) {
    const p = rnd() < 0.08 ? pool[pool.length - 1] : pool[Math.floor(rnd() * rnd() * pool.length)];
    let L = mutate(o, J, p.lay, rnd, p.ev.trails, mo); if (rnd() < 0.25) L = mutate(o, J, L, rnd, p.ev.trails, mo);
    if (seen.has(key(L))) continue;
    add(L, evalChain(o, J, L, goal)); runs++;
  }
  return { sols, best: pool[0] || null, runs };
}
// the tools that matter when judging how forgiving a layout is: [screen, index] of those not in base (all, if no base)
function moved(lay, base) { const out = []; lay.forEach((T, s) => T.forEach((d, i) => { if (!base || !(base[s] || []).some(b => sameTool(b, d))) out.push([s, i]); })); return out; }
// how many of a layout's nearest neighbours (one tool one notch over, or one notch round) still work: 1 is rock solid
function sturdy(o, J, lay, goal, which) {
  let ok = 0, n = 0;
  for (const [s, i] of which || moved(lay)) {
    const d = lay[s][i], def = o.stretches[s], moves = [[0.01, 0, 0], [-0.01, 0, 0], [0, 0.01, 0], [0, -0.01, 0]]; if (TOOL[d[0]].turn) moves.push([0, 0, 5], [0, 0, -5]);
    for (const m of moves) {
      const q = g.toolFit(def, d[0], d[1] + m[0], d[2] + m[1], d[3] + m[2]); if (sameTool(q, d)) continue;
      const L = copy(lay); L[s][i] = q; n++; if (evalChain(o, J, L, goal).pen === 0) ok++;
    }
  }
  return n ? ok / n : 1;
}
// the same layout with the fruit let go a hair to one side: a layout that only works to the last decimal place fails this
function jitter(o, J, lay, goal) {
  const xs = o.drops.map(d => d.x); let ok = true;
  for (const dx of [1e-7, -1e-7, 1e-5, -1e-5, 0.0004, -0.0004]) { o.drops.forEach((d, i) => { d.x = xs[i] + dx; }); if (evalChain(o, J, lay, goal).pen !== 0) ok = false; }
  o.drops.forEach((d, i) => { d.x = xs[i]; });
  return ok;
}
// how forgiving a layout is: the share of nudged copies (each tool that matters up to 2 cm and 5 degrees off) that still work
function wide(o, J, lay, goal, n, seed, which) {
  const rnd = g.mulberry32(seed || 7); let ok = 0; which = which || moved(lay);
  for (let k = 0; k < n; k++) {
    const L = copy(lay);
    for (const [s, i] of which) { const d = L[s][i]; L[s][i] = g.toolFit(o.stretches[s], d[0], d[1] + Math.round((rnd() - 0.5) * 4) * 0.01, d[2] + Math.round((rnd() - 0.5) * 4) * 0.01, d[3] + (TOOL[d[0]].turn ? Math.round((rnd() - 0.5) * 2) * 5 : 0)); }
    if (fitsAll(o, L) && evalChain(o, J, L, goal).pen === 0) ok++;
  }
  return ok / n;
}
// walk a working layout towards the middle of the region where it works, moving only the tools that matter
function polish(o, J, lay, goal, iters, rseed, base) {
  const rnd = g.mulberry32(rseed || 5), score = L => { const w = moved(L, base); return wide(o, J, L, goal, 24, 7, w) + 0.5 * sturdy(o, J, L, goal, w); };
  let best = copy(lay), bs = score(best);
  for (let it = 0; it < (iters || 40) && bs < 1.45; it++) {
    const w = moved(best, base); if (!w.length) break;
    const L = copy(best), [s, i] = w[Math.floor(rnd() * w.length)], d = L[s][i], def = o.stretches[s], u = rnd();
    const q = u < 0.6 ? g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 6) * 0.01, d[2] + Math.round((rnd() - 0.5) * 6) * 0.01, d[3]) : g.toolFit(def, d[0], d[1], d[2], d[3] + (rnd() < 0.5 ? 5 : -5) * (1 + Math.floor(rnd() * 2)));
    if (!fits(def, q)) continue; L[s][i] = q;
    if (base && changes(L, base, J) > changes(best, base, J)) continue;
    if (evalChain(o, J, L, goal).pen !== 0) continue;
    const sc = score(L); if (sc > bs) { best = L; bs = sc; }
  }
  return best;
}
// For as long as fn runs, stretch s wants what `want` says: { kind: gap number }. Used to ask "can this kind be got
// out through that gap" of a stretch that is not the bottom one.
function withWants(o, s, want, fn) {
  const d = o.stretches[s], old = d.gates; d.gates = old.map((q, h) => Object.assign({}, q, { kinds: Object.keys(want).filter(k => want[k] === h) }));
  try { return fn(); } finally { d.gates = old; }
}
const fmt1 = T => '[' + T.map(d => `['${d[0]}', ${d[1].toFixed(2)}, ${d[2].toFixed(2)}, ${d[3]}]`).join(', ') + ']';
function fmt(L) { return '[' + L.map(fmt1).join(', ') + ']'; }
module.exports = { withWants, evalChain, search, sturdy, jitter, fmt, key, wide, polish, changes, moved, copy, sameTool, fitsAll };
