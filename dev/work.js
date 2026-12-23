// The level workbench: node dev/work.js <label|id|orchard number> ... [n=2500] [json=file]
// For each stretch: does it fail bare, the fewest tools that solve it sturdily (that becomes par and the hint), where a
// four-leaf clover and wish clovers can go so that they are off the easy path but can be reached, and a layout that
// reaches the four-leaf. With json= the findings are written out for dev/apply.js to put into levels.js.
'use strict';
const fs = require('fs'), g = require('./load'), sv = require('./solver');
const args = process.argv.slice(2), opt = {}; const ids = [];
for (const a of args) { const m = /^(\w+)=(.*)$/.exec(a); if (m) opt[m[1]] = m[2]; else ids.push(a); }
const N = +opt.n || 2500, OKW = +opt.okw || 0.3;
let defs = []; for (const id of ids) { if (/^\d+$/.test(id)) defs = defs.concat(g.ORCHARDS[+id - 1].stretches); else { const d = g.STRETCHES.find(q => q.label === id || q.id === id); if (d) defs.push(d); } }
if (!ids.length) defs = g.STRETCHES;
const out = {};
function rate(def, L, goal) { return { L, st: sv.sturdy(def, L, goal), wd: sv.wide(def, L, goal, 40, 99), jit: sv.jitter(def, L, goal), ev: sv.evalLayout(def, L, goal) }; }
function bestOf(def, sols, goal, top) {
  const c = sols.map(s => ({ L: s.layout, w: sv.wide(def, s.layout, goal, 16, 3) })).sort((a, b) => b.w - a.w).slice(0, top || 3);
  let best = null; for (const q of c) { const r = rate(def, sv.polish(def, q.L, goal, 45), goal); if (r.jit && r.ev.pen === 0 && (!best || r.wd + r.st * 0.5 > best.wd + best.st * 0.5)) best = r; }
  return best;
}
const trailPts = ev => { const P = []; for (const t of ev.trails) for (let i = 0; i < t.length; i += 2) P.push([t[i], t[i + 1]]); return P; };
const dmin = (p, P) => { let m = 9; for (const q of P) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) m = d; } return m; };
function clearOfFixed(def, p, r) {
  for (const f of def.fixed) {
    if (f.t === 'beam') { const ex = f.x2 - f.x1, ey = f.y2 - f.y1, l2 = ex * ex + ey * ey; let t = l2 ? ((p[0] - f.x1) * ex + (p[1] - f.y1) * ey) / l2 : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(p[0] - f.x1 - ex * t, p[1] - f.y1 - ey * t) < r) return false; }
    else if (f.x != null && Math.hypot(p[0] - f.x, p[1] - f.y) < r + (f.t === 'wheel' || f.t === 'trap' ? 0.24 : f.t === 'pin' ? 0.1 : 0.04)) return false;
    else if (f.t === 'water' && p[0] > f.x0 - 0.03 && p[0] < f.x1 + 0.03 && p[1] > f.y0 - 0.05) return false;
  }
  return true;
}
const okSpot = (def, p) => p[0] > 0.09 && p[0] < 1.11 && p[1] > 0.36 && p[1] < 1.24 && clearOfFixed(def, p, 0.06);
for (const def of defs) {
  const t0 = Date.now(); let kmax = 0; for (const t in def.tools) kmax += def.tools[t];
  const bare = g.testLayout(def, []), rec = out[def.id] = { label: def.label };
  let line = `${def.label} ${def.name} [${def.id}] box ${JSON.stringify(def.tools)}\n   bare: ${bare.ok ? '!! SOLVES ITSELF' : 'fails'}`;
  let sol = null, alt = [], thin = null;
  for (let k = 1; k <= kmax && !sol; k++) {
    const r = sv.search(def, { k, n: N, want: 10, rseed: 3 + k });
    if (!r.sols.length) continue;
    const b = bestOf(def, r.sols, 'ok', 4);
    if (b && b.wd >= OKW) { sol = b; sol.k = k; alt = r.sols; }
    else { line += `\n   k=${k}: ${r.sols.length} found, best wide ${b ? b.wd.toFixed(2) : 'none pass jitter'}`; if (b && (!thin || b.wd > thin.wd)) { thin = b; thin.k = k; alt = r.sols; } }
  }
  if (!sol && thin) { sol = thin; line += `\n   !! only a fiddly solution (wide ${thin.wd.toFixed(2)})`; }
  if (!sol) { console.log(line + '\n   !! NO SOLUTION FOUND'); rec.fail = 1; continue; }
  line += `\n   par ${sol.k}: sturdy ${sol.st.toFixed(2)} wide ${sol.wd.toFixed(2)} ${(sol.ev.steps / 480).toFixed(1)}s\n   sol: ${sv.fmt(sol.L)},`;
  rec.par = sol.k; rec.sol = sol.L; rec.wide = sol.wd; rec.secs = sol.ev.steps / 480;
  if (!opt.quick) {
    const P = trailPts(sol.ev);
    // other ways through, with the whole toolbox, to find spots that the easy way does not pass
    const more = []; for (let k = sol.k; k <= kmax; k++) { const r = sv.search(def, { k, n: Math.round(N * 0.6), want: 6, rseed: 40 + k }); for (const s of r.sols) more.push(s); }
    for (const s of alt) more.push(s);
    const cands = [];
    for (const s of more) { if (sv.wide(def, s.layout, 'ok', 12, 5) < 0.2) continue; for (const p of trailPts(s.ev)) if (okSpot(def, p)) { const d = dmin(p, P); if (d > 0.15) cands.push({ p: [+p[0].toFixed(2), +p[1].toFixed(2)], d, L: s.layout }); } }
    cands.sort((a, b) => b.d - a.d);
    // the four-leaf: as far off the easy path as fruit can still be made to go, with a layout that is not too fiddly
    let four = null;
    for (let i = 0; i < cands.length && i < 400 && !four; i += 7) {
      const c = cands[i], save = def.four; def.four = c.p; const ev = sv.evalLayout(def, c.L, 'four');
      if (ev.pen === 0 && sv.evalLayout(def, sol.L, 'four').pen !== 0) { const r = rate(def, sv.polish(def, c.L, 'four', 30), 'four'); if (r.jit && r.wd >= 0.2) four = { p: c.p, L: r.L, wd: r.wd, n: r.L.length }; }
      def.four = save;
    }
    // nothing off the beaten track among the layouts already found: aim for a few likely spots on purpose
    if (!four) {
      const rnd = g.mulberry32(77), spots = [];
      for (let i = 0; i < 400 && spots.length < 10; i++) { const p = [+(0.1 + rnd() * 1.0).toFixed(2), +(0.4 + rnd() * 0.8).toFixed(2)]; if (okSpot(def, p) && dmin(p, P) > 0.16 && dmin(p, P) < 0.45) spots.push(p); }
      for (const p of spots) {
        const save = def.four; def.four = p; const r = sv.search(def, { k: kmax, n: Math.round(N * 0.5), goal: 'four', want: 3, rseed: 61, seed: sol.L });
        if (r.sols.length && sv.evalLayout(def, sol.L, 'four').pen !== 0) { const b = bestOf(def, r.sols, 'four', 2); if (b && b.wd >= 0.15) four = { p, L: b.L, wd: b.wd, n: b.L.length }; }
        def.four = save; if (four) break;
      }
    }
    if (four) { rec.four = four.p; rec.sol4 = four.L; line += `\n   four: [${four.p}] reached with ${four.n} tools, wide ${four.wd.toFixed(2)}\n   sol4: ${sv.fmt(four.L)},`; } else line += '\n   !! no place found for a four-leaf';
    // wish clovers: one that a different easy layout passes, one right on the path of the hint (a free one, early on)
    const wish = [];
    const far = cands.filter(c => (!four || Math.hypot(c.p[0] - four.p[0], c.p[1] - four.p[1]) > 0.2) && c.d > 0.15 && c.d < 0.5);
    if (far.length) wish.push(far[Math.floor(far.length / 2)].p);
    const onPath = P.filter(p => okSpot(def, p) && p[1] > 0.5 && (!four || Math.hypot(p[0] - four.p[0], p[1] - four.p[1]) > 0.2) && (!wish.length || Math.hypot(p[0] - wish[0][0], p[1] - wish[0][1]) > 0.2));
    if (onPath.length) { const p = onPath[Math.floor(onPath.length * 0.55)]; wish.push([+p[0].toFixed(2), +p[1].toFixed(2)]); }
    rec.wish = wish; line += `\n   wish: ${JSON.stringify(wish)}`;
  }
  console.log(line + `\n   (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(out));
