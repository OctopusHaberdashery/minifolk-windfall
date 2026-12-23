// node dev/check.js   everything a stretch has to be before it ships. Exits 1 on any failure.
'use strict';
const g = require('./load'), sv = require('./solver');
let bad = 0, warn = 0; const fail = (d, m) => { console.log(`FAIL ${d.label} ${d.name}: ${m}`); bad++; }, note = (d, m) => { console.log(`note ${d.label} ${d.name}: ${m}`); warn++; };
const S = g.STRETCHES;
S.forEach((d, i) => {
  // the chain: what leaves by the plain baskets is what the next stretch's pipes bring in, and no two pipes cross
  const nx = S[i + 1], last = d.n === g.ORCHARDS[d.o].count - 1;
  if (d.n === 0 && !d.tree) fail(d, 'an orchard starts at a tree');
  if (d.n > 0 && d.tree) fail(d, 'a tree in the middle of an orchard');
  for (const q of d.gates) { if (!!q.sell !== last) fail(d, last ? 'the last stretch of an orchard sells everything' : 'only the last stretch of an orchard sells'); if (q.x1 - q.x0 < Math.max.apply(null, q.kinds.map(k => g.PROD[k].r * 2)) + 0.09) fail(d, 'a basket is too narrow'); }
  if (nx && !nx.tree) {
    const out = []; for (const q of d.gates) for (const k of q.kinds) out.push(k);
    if (out.slice().sort().join() !== nx.drops.map(q => q.k).sort().join()) fail(d, 'does not hand on what ' + nx.label + ' takes in');
    const src = k => { const gt = d.gates.find(q => q.kinds.indexOf(k) >= 0); return (gt.x0 + gt.x1) / 2; }, ds = nx.drops.slice().sort((a, b) => a.x - b.x);
    for (let j = 1; j < ds.length; j++) { if (src(ds[j].k) < src(ds[j - 1].k) - 1e-9) fail(nx, 'pipes cross'); if (ds[j].x !== ds[j - 1].x && ds[j].x - ds[j - 1].x < 0.1) fail(nx, 'pipes too close together'); }
    if (nx.lucky && nx.lucky.map(q => q.k).sort().join() !== nx.drops.map(q => q.k).sort().join()) fail(nx, 'the lucky pipe brings different fruit');
  }
  for (const q of d.drops.concat(d.lucky || [])) if (!d.gates.some(gt => gt.kinds.indexOf(q.k) >= 0)) fail(d, 'no basket for ' + q.k);
  // the puzzle
  let box = 0; for (const t in d.tools) box += d.tools[t];
  if (g.testLayout(d, []).ok) fail(d, 'solves itself');
  if (!d.sol.length) { fail(d, 'no hint layout'); return; }
  const count = L => { const c = {}; for (const q of L) c[q[0]] = (c[q[0]] || 0) + 1; return c; }, fitsBox = L => { const c = count(L); for (const t in c) if (c[t] > (d.tools[t] || 0)) return false; return true; };
  const legal = L => L.every(q => !g.inZone(d, q[1], q[2]) && JSON.stringify(g.toolFit(d, q[0], q[1], q[2], q[3])) === JSON.stringify(q));
  if (!fitsBox(d.sol)) fail(d, 'the hint uses tools that are not in the box');
  if (!legal(d.sol)) fail(d, 'the hint is off the grid or in the nettles');
  if (d.sol.length !== d.par) fail(d, `par is ${d.par} but the hint uses ${d.sol.length}`);
  if (d.par > box) fail(d, 'par is more than the box holds');
  const ev = sv.evalLayout(d, d.sol, 'ok');
  if (!ev.ok) fail(d, 'the hint does not work');
  else { if (!sv.jitter(d, d.sol, 'ok')) fail(d, 'the hint only works to the last decimal place'); const w = sv.wide(d, d.sol, 'ok', 40, 99); if (w < 0.25) note(d, 'the hint is fiddly (wide ' + w.toFixed(2) + ')'); if (ev.steps / 480 > 14) note(d, 'slow: ' + (ev.steps / 480).toFixed(1) + ' s'); }
  if (!d.four) fail(d, 'no four-leaf clover');
  else if (!d.sol4) fail(d, 'no layout on record that reaches the four-leaf');
  else { if (!fitsBox(d.sol4) || !legal(d.sol4)) fail(d, 'the four-leaf layout is not legal'); const e4 = sv.evalLayout(d, d.sol4, 'four'); if (e4.pen !== 0) fail(d, 'the four-leaf layout does not reach it'); else if (!sv.jitter(d, d.sol4, 'four')) fail(d, 'the four-leaf layout only works to the last decimal place'); if (ev.four) note(d, 'the hint picks up the four-leaf by itself'); }
  for (const p of [d.four].concat(d.wish)) if (p && (p[0] < 0.06 || p[0] > 1.14 || p[1] < 0.3 || p[1] > 1.3)) fail(d, 'a clover is out of sight');
});
// every orchard: costs rise, names are there
g.ORCHARDS.forEach((o, i) => { if (i && o.cost <= g.ORCHARDS[i - 1].cost) { console.log('FAIL orchard ' + o.name + ': cost does not rise'); bad++; } if (!o.cook || !o.blurb) { console.log('FAIL orchard ' + o.name + ': missing words'); bad++; } });
console.log(`${S.length} stretches in ${g.ORCHARDS.length} orchards: ${bad} failures, ${warn} notes`);
process.exit(bad ? 1 : 0);
