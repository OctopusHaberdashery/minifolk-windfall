// The level workbench: node dev/work.js <orchard number> [from=1] [to=5] [n=2500] [json=file] [quick=1]
// Works down an orchard a stage at a time. For each stage: does anything force a change higher up, does it fail as it
// stands, can it be done without new tools, the fewest new tools that solve it sturdily (with as little changed above
// as will do), and where a four-leaf clover and wish clovers can go on the new stretch. Each stage starts from the
// answer to the one before. With json= the findings are written out for dev/apply.js to put into levels.js.
'use strict';
const fs = require('fs'), g = require('./load'), sv = require('./solver');
const args = process.argv.slice(2), opt = {}; const ids = [];
for (const a of args) { const m = /^(\w+)=(.*)$/.exec(a); if (m) opt[m[1]] = m[2]; else ids.push(a); }
const N = +opt.n || 2500, OKW = +opt.okw || 0.3, SH = g.SH;
const o = g.ORCHARDS[(+ids[0] || 1) - 1], from = +opt.from || 1, to = Math.min(o.count, +opt.to || o.count);
const out = {};
const boxSize = def => { let k = 0; for (const t in def.tools) k += def.tools[t]; return k; };
// what a kind had for baskets at the stage before, and whether thorns have closed every one of them
function forced(J) {
  if (J < 2) return [];
  const up = o.stretches[J - 2], me = o.stretches[J - 1], out = [];
  for (const k of o.kinds) { const hs = []; up.gates.forEach((q, i) => { if (q.kinds.indexOf(k) >= 0) hs.push(i); }); if (hs.length && hs.every(h => me.plugs.indexOf(h) >= 0)) out.push(k); }
  return out;
}
function rate(J, L, base, goal) { const w = sv.moved(L, base); return { L, st: sv.sturdy(o, J, L, goal, w), wd: sv.wide(o, J, L, goal, 40, 99, w), jit: sv.jitter(o, J, L, goal), ev: sv.evalChain(o, J, L, goal), ch: sv.changes(L, base, J) }; }
function bestOf(J, sols, base, goal, top) {
  const c = sols.map(s => ({ L: s.lay, ch: sv.changes(s.lay, base, J), w: sv.wide(o, J, s.lay, goal, 16, 3, sv.moved(s.lay, base)) })).sort((a, b) => (b.w - 0.08 * b.ch) - (a.w - 0.08 * a.ch)).slice(0, top || 3);
  let best = null; const sc = r => r.wd + r.st * 0.5 - 0.08 * r.ch;
  for (const q of c) { const r = rate(J, sv.polish(o, J, q.L, goal, 40, 5, base), base, goal); if (r.jit && r.ev.pen === 0 && (!best || sc(r) > sc(best))) best = r; }
  return best;
}
// Does the fruit arrive at the new stretch the same way when it starts a hair to one side? Each one has to come out
// of its chute at the same place and at the same moment, give or take. An answer built on a fall that fails this
// would be built on sand. (What happens after that, with nothing on the new stretch yet, is not held against it.)
function stable(J, lay) {
  const xs = o.drops.map(d => d.x), yl = (J - 1) * SH + 0.3;
  const ends = dx => { o.drops.forEach((d, i) => { d.x = xs[i] + dx; }); const run = g.makeRun(o, J, lay); run.rec = true; g.runToEnd(run); return run.fruits.map(f => { const t = f.trail; for (let i = 0; i < t.length; i += 2) if (t[i + 1] >= yl) return [t[i], i / 2]; return null; }); };
  const e0 = ends(0); let ok = e0.every(q => q);
  for (const dx of [1e-7, -1e-7, 1e-5, -1e-5, 0.0004, -0.0004]) { if (!ok) break; const e = ends(dx); e.forEach((q, i) => { if (!q || Math.abs(q[0] - e0[i][0]) > 0.03 || Math.abs(q[1] - e0[i][1]) > 120) ok = false; }); }
  o.drops.forEach((d, i) => { d.x = xs[i]; });
  return ok;
}
const ptsOn = (ev, s) => { const P = []; for (const t of ev.trails) for (let i = 0; i < t.length; i += 2) if (Math.floor(t[i + 1] / SH) === s) P.push([t[i], t[i + 1] - s * SH]); return P; };
const dmin = (p, P) => { let m = 9; for (const q of P) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) m = d; } return m; };
function clearOfFixed(def, p, r) {
  for (const f of def.fixed) {
    if (f.t === 'beam') { const ex = f.x2 - f.x1, ey = f.y2 - f.y1, l2 = ex * ex + ey * ey; let t = l2 ? ((p[0] - f.x1) * ex + (p[1] - f.y1) * ey) / l2 : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(p[0] - f.x1 - ex * t, p[1] - f.y1 - ey * t) < r) return false; }
    else if (f.t === 'water') { if (p[0] > f.x0 - 0.03 && p[0] < f.x1 + 0.03 && p[1] > f.y0 - 0.05) return false; }
    else if (f.x != null && Math.hypot(p[0] - f.x, p[1] - f.y) < r + (f.t === 'wheel' || f.t === 'trap' ? 0.24 : f.t === 'pin' ? 0.1 : 0.04)) return false;
  }
  for (const t of def.thorns) if (p[0] > t.x0 - 0.05 && p[0] < t.x1 + 0.05 && p[1] > t.y0 - 0.05 && p[1] < t.y1 + 0.05) return false;
  return true;
}
const okSpot = (def, p) => p[0] > 0.09 && p[0] < 1.11 && p[1] > 0.3 && p[1] < 1.26 && clearOfFixed(def, p, 0.06);

for (let J = from; J <= to; J++) {
  const t0 = Date.now(), s = J - 1, def = o.stretches[s], kmax = boxSize(def), rec = out[def.id] = { label: def.label };
  const base = J > 1 ? sv.copy(o.stretches[J - 2].sol || []) : []; while (base.length < J) base.push([]);
  if (J > 1 && !o.stretches[J - 2].sol) { console.log(`${def.label}: the stage before has no answer yet`); break; }
  let line = `${def.label} ${def.name} [${def.id}] box ${JSON.stringify(def.tools)} wants ${def.gates.map(q => q.kinds.join('+') || '-').join(' | ')}${def.plugs.length ? ' thorns in ' + def.plugs.join(',') : ''}`;
  const fc = forced(J); if (J > 1) line += fc.length ? `\n   forces a change above for: ${fc.join(', ')}` : '\n   !! NOTHING FORCES A CHANGE ABOVE';
  const bare = sv.evalChain(o, J, base, null); line += `\n   as it stands: ${bare.ok ? '!! SOLVES ITSELF' : 'fails'}`;
  const free = base.map(() => true), room = o.stretches.slice(0, J).map((d, i) => i < s ? boxSize(d) : kmax);
  if (!bare.ok && !opt.keep) {
    const r0 = sv.search(o, J, { base, free, room: room.map((v, i) => i === s ? 0 : v), n: Math.round(N * 0.8), want: 6, rseed: 21, drop: true });
    { const firm = r0.sols.filter(q => sv.jitter(o, J, q.lay, null) && stable(J, q.lay)); if (firm.length) { line += `\n   !! NEEDS NO NEW TOOLS: ${sv.fmt(firm[0].lay)}`; rec.noNew = 1; } else if (r0.sols.length) line += `\n   (a fluke without new tools exists: ${r0.sols.length} found, none of them steady)`; }
    if (J > 1) { const r1 = sv.search(o, J, { base, free: free.map((v, i) => i === s), room, n: Math.round(N * 0.4), want: 1, rseed: 22 }); if (r1.sols.length) { line += `\n   !! NEEDS NO CHANGE ABOVE: ${sv.fmt(r1.sols[0].lay)}`; rec.noOld = 1; } }
  }
  let sol = null, alt = [], thin = null;
  // keep=1: the answer on record stands; only the clovers are placed
  const kept = opt.keep && def.sol && def.sol.length === J ? def.sol : null;
  if (kept) { sol = rate(J, sv.copy(kept), base, null); sol.k = kept[s].length; line += '\n   (answer kept)'; }
  const consider = (full, k) => {
    const b = bestOf(J, full, base, null, 4); if (!b) return;
    b.k = k; const sc = r => r.wd + r.st * 0.5 - 0.08 * r.ch;
    if (b.wd >= OKW) { if (!sol || b.k < sol.k || (b.k === sol.k && sc(b) > sc(sol))) sol = b; } else if (!thin || b.wd > thin.wd) thin = b;
  };
  if (kept) { /* nothing to search for */ } else if (J === 1) {
    for (let k = 1; k <= kmax && !sol; k++) { const r = sv.search(o, J, { base, free, room: [k], n: N, want: 10, rseed: 3 + k }); const full = r.sols.filter(q => q.lay[s].length === k); if (full.length) { consider(full, k); for (const q of r.sols) alt.push(q); } }
  } else {
    // In two steps, the way a player would go about it. First, higher up: which open gap each kind is to leave the
    // stretch above by, and a layout that gets it there. Then, with that settled, the new stretch on its own.
    const up = o.stretches[s - 1], open = up.gates.map((q, h) => h).filter(h => def.plugs.indexOf(h) < 0), was = {};
    for (const k of o.kinds) was[k] = up.gates.findIndex(q => q.kinds.indexOf(k) >= 0);
    let ways = [{}]; for (const k of o.kinds) { const nx = []; for (const w of ways) for (const h of open) nx.push(Object.assign({}, w, { [k]: h })); ways = nx; }
    const cost = w => o.kinds.filter(k => w[k] !== was[k]).length; ways.sort((a, b) => cost(a) - cost(b));
    for (const way of ways.slice(0, +opt.ways || 6)) {
      const name = o.kinds.map(k => k + '>' + way[k]).join(' ');
      // up='[[...],[...]]' gives the layout for the stretches above by hand, for the first stage worked on
      const given = opt.up && J === from ? eval('(' + opt.up + ')') : null;
      const ru = given ? { sols: [{ lay: given }] } : sv.withWants(o, s - 1, way, () => sv.search(o, J - 1, { base: base.slice(0, J - 1), n: N, want: 10, rseed: 11 }));
      if (!ru.sols.length) { line += `\n   ${name}: no way to get them there`; continue; }
      // the calmest few ways of getting there
      // the calmest few ways of getting there, each one steadied first: a way that only works to the last decimal
      // place is no use to build on
      const b1 = base.slice(0, J - 1);
      const ups = given ? [{ lay: given, ch: sv.changes(given.concat([[]]), base, J), w: 1, jit: true }] : sv.withWants(o, s - 1, way, () => ru.sols.map(q => ({ lay: q.lay, w: sv.wide(o, J - 1, q.lay, null, 12, 3, sv.moved(q.lay, b1)) })).sort((a, b) => b.w - a.w).slice(0, 6)
        .map(q => { const L = sv.polish(o, J - 1, q.lay, null, 30, 5, b1); return { lay: L, ch: sv.changes(L.concat([[]]), base, J), w: sv.wide(o, J - 1, L, null, 16, 3, sv.moved(L, b1)), jit: sv.jitter(o, J - 1, L, null) }; })
        .filter(q => q.jit && stable(J, q.lay.concat([[]]))).sort((a, b) => (b.w - 0.08 * b.ch) - (a.w - 0.08 * a.ch)).slice(0, 3));
      if (!ups.length) { line += `\n   ${name}: only by a hair`; continue; }
      let got = 0, bareOk = 0;
      for (const u of ups) {
        const b2 = u.lay.concat([[]]); if (sv.evalChain(o, J, b2, null).ok) { bareOk++; continue; }
        for (let k = 1; k <= kmax; k++) {
          if (sol && sol.k < k) break;
          const r = sv.search(o, J, { base: b2, free: free.map((v, i) => i === s), room: room.map((v, i) => i === s ? k : v), n: N, want: 8, rseed: 3 + k });
          const full = r.sols.filter(q => q.lay[s].length === k); if (!full.length) continue;
          consider(full, k); for (const q of r.sols) alt.push(q); got++; break;
        }
      }
      if (bareOk) { line += `\n   ${name}: !! NEEDS NO NEW TOOLS that way`; rec.noNew = 1; }
      line += `\n   ${name}: ${ups.length} ways down to it, ${got} carried on to the baskets`;
      if ((sol && sol.wd >= 0.5 && !opt.all) || given) break;
    }
  }
  if (!sol && thin) { sol = thin; line += `\n   !! only a fiddly answer (wide ${thin.wd.toFixed(2)})`; }
  if (!sol) { console.log(line + '\n   !! NO ANSWER FOUND'); rec.fail = 1; break; }
  line += `\n   par ${sol.k}, ${sol.ch} changed above: sturdy ${sol.st.toFixed(2)} wide ${sol.wd.toFixed(2)} ${(sol.ev.steps / 480).toFixed(1)}s pace ${sol.ev.pace.toFixed(1)}s\n   sol: ${sv.fmt(sol.L)},`;
  rec.par = sol.k; rec.sol = sol.L; rec.wide = sol.wd; rec.secs = sol.ev.steps / 480; rec.changed = sol.ch; rec.pace = sol.ev.pace;
  def.sol = sol.L; def.par = sol.k;
  if (!opt.quick) {
    const P = ptsOn(sol.ev, s), room2 = room.map((v, i) => i === s ? kmax : v);
    // other ways through, with the whole toolbox, to find spots on the new stretch that the easy way does not pass
    const more = alt.slice(); for (const sd of [40, 41]) { const r = sv.search(o, J, { base: sol.L, free, room: room2, n: Math.round(N * 0.5), want: 8, rseed: sd }); for (const q of r.sols) more.push(q); }
    const cands = [];
    for (const q of more) { for (const p of ptsOn(q.ev, s)) if (okSpot(def, p)) { const d = dmin(p, P); if (d > 0.14) cands.push({ p: [+p[0].toFixed(2), +p[1].toFixed(2)], d, L: q.lay }); } }
    cands.sort((a, b) => b.d - a.d);
    let four = null;
    for (let i = 0; i < cands.length && i < 400 && !four; i += 7) {
      const c = cands[i]; def.four = c.p; const goal = { four: s };
      if (sv.evalChain(o, J, c.L, goal).pen === 0 && sv.evalChain(o, J, sol.L, goal).pen !== 0) { const r = rate(J, sv.polish(o, J, c.L, goal, 25, 5, sol.L), sol.L, goal); if (r.jit && r.ev.pen === 0 && r.wd >= 0.2) four = { p: c.p, L: r.L, wd: r.wd }; }
      def.four = null;
    }
    // nothing off the beaten track among the layouts already found: aim for a few likely spots on purpose
    if (!four) {
      const rnd = g.mulberry32(77), spots = [];
      for (let i = 0; i < 500 && spots.length < 10; i++) { const p = [+(0.1 + rnd() * 1.0).toFixed(2), +(0.35 + rnd() * 0.85).toFixed(2)]; if (okSpot(def, p) && dmin(p, P) > 0.15 && dmin(p, P) < 0.45) spots.push(p); }
      for (const p of spots) {
        def.four = p; const goal = { four: s }, r = sv.search(o, J, { base: sol.L, free, room: room2, n: Math.round(N * 0.5), goal, want: 3, rseed: 61 });
        if (r.sols.length && sv.evalChain(o, J, sol.L, goal).pen !== 0) { const b = bestOf(J, r.sols, sol.L, goal, 2); if (b && b.wd >= 0.15) four = { p, L: b.L, wd: b.wd }; }
        def.four = null; if (four) break;
      }
    }
    // still nothing: one on the way the answer goes, for the taking (a little way down, clear of the fixed things)
    if (!four) { const on = P.filter(p => okSpot(def, p) && p[1] > 0.45); if (on.length) { const p = on[Math.floor(on.length * 0.4)], q = [+p[0].toFixed(2), +p[1].toFixed(2)]; def.four = q; if (sv.evalChain(o, J, sol.L, { four: s }).pen === 0 && sv.jitter(o, J, sol.L, { four: s })) { four = { p: q, L: sol.L, wd: 1 }; line += '\n   (four-leaf put on the answer\'s own path)'; } def.four = null; } }
    if (four) { rec.four = four.p; rec.sol4 = { J, lay: four.L }; def.four = four.p; line += `\n   four: [${four.p}] wide ${four.wd.toFixed(2)}\n   sol4: ${sv.fmt(four.L)},`; } else line += '\n   !! no place found for a four-leaf';
    // wish clovers: one that a different layout passes, one right on the path of the answer (a free one)
    const wish = [];
    const far = cands.filter(c => (!four || Math.hypot(c.p[0] - four.p[0], c.p[1] - four.p[1]) > 0.2) && c.d > 0.15 && c.d < 0.5);
    if (far.length) wish.push(far[Math.floor(far.length / 2)].p);
    const onPath = P.filter(p => okSpot(def, p) && p[1] > 0.4 && (!four || Math.hypot(p[0] - four.p[0], p[1] - four.p[1]) > 0.2) && (!wish.length || Math.hypot(p[0] - wish[0][0], p[1] - wish[0][1]) > 0.2));
    if (onPath.length) { const p = onPath[Math.floor(onPath.length * 0.55)]; wish.push([+p[0].toFixed(2), +p[1].toFixed(2)]); }
    rec.wish = wish; def.wish = wish; line += `\n   wish: ${JSON.stringify(wish)}`;
  }
  console.log(line + `\n   (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(out));
