// node dev/try.js <label> "[['plank',0.4,0.6,25]]" ...   says whether a layout works and how forgiving it is
'use strict';
const g = require('./load'), sv = require('./solver');
const a = process.argv.slice(2);
for (let i = 0; i < a.length; i += 2) {
  const def = g.STRETCHES.find(d => d.label === a[i] || d.id === a[i]), L = JSON.parse(a[i + 1].replace(/'/g, '"')).map(d => g.toolFit(def, d[0], d[1], d[2], d[3] || 0));
  const ev = sv.evalLayout(def, L, 'ok'), rnd = g.mulberry32(7); let ok = 0;
  for (let k = 0; k < 40; k++) { const M = L.map(d => g.toolFit(def, d[0], d[1] + Math.round((rnd() - 0.5) * 4) * 0.01, d[2] + Math.round((rnd() - 0.5) * 4) * 0.01, d[3] + (g.TOOL[d[0]].turn ? Math.round((rnd() - 0.5) * 2) * 5 : 0))); if (sv.evalLayout(def, M, 'ok').pen === 0) ok++; }
  const runs = g.testLayout(def, L).runs, why = runs.map(r => r.fruits.map(f => f.kind + ':' + (f.st === 2 ? 'in' : f.why + '@' + f.ex.toFixed(2) + ',' + f.ey.toFixed(2))).join(' ')).join(' | ');
  console.log(`${def.label}: ${ev.ok ? 'OK' : 'fails'} (${why}) sturdy ${sv.sturdy(def, L, 'ok').toFixed(2)} wide ${(ok / 40).toFixed(2)} jitter ${ev.ok && sv.jitter(def, L, 'ok') ? 'ok' : 'no'} four ${ev.four ? 'y' : 'n'} wish ${ev.wish.join('')} ${(ev.steps / 480).toFixed(1)}s  ${sv.fmt(L)}`);
}
