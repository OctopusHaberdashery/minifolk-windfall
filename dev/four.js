// node dev/four.js <label> "x,y" "x,y" ...   tries to reach each spot with a four-leaf clover there (and the stretch still solved)
'use strict';
const g = require('./load'), sv = require('./solver');
const def = g.STRETCHES.find(d => d.label === process.argv[2] || d.id === process.argv[2]);
for (const a of process.argv.slice(3)) {
  const p = a.split(',').map(Number); def.four = p;
  if (sv.evalLayout(def, def.sol, 'four').pen === 0) { console.log(a + ': the hint already passes it'); continue; }
  let best = null;
  for (let k = def.par; k <= Object.values(def.tools).reduce((x, y) => x + y, 0) && !best; k++) {
    const r = sv.search(def, { k, n: 1800, goal: 'four', want: 4, rseed: 5 + k, seed: k === def.par ? def.sol : null });
    for (const s of r.sols) { const L = sv.polish(def, s.layout, 'four', 25); if (!sv.jitter(def, L, 'four')) continue; const w = sv.wide(def, L, 'four', 30, 9); if (!best || w > best.w) best = { L, w }; }
  }
  console.log(a + ': ' + (best ? `wide ${best.w.toFixed(2)} n ${best.L.length}  four: [${p}]  sol4: ${sv.fmt(best.L)}` : 'not reached'));
}
