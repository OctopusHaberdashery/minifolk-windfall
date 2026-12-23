// node dev/solve.js <label or id> [n=3000] [k=tools to use] [goal=ok|four|wish] [tools=plank:2,stake:1] [seed='[[...]]'] [rseed=1] [want=6]
// Looks for layouts that solve a stretch and prints the sturdiest. With min it reports the fewest tools that do.
'use strict';
const g = require('./load'), sv = require('./solver');
const id = process.argv[2], arg = {}; for (const a of process.argv.slice(3)) { const m = /^(\w+)=(.*)$/.exec(a); if (m) arg[m[1]] = m[2]; else arg[a] = true; }
const def = g.STRETCHES.find(d => d.label === id || d.id === id); if (!def) { console.error('no stretch ' + id); process.exit(1); }
const opts = { n: +arg.n || 3000, goal: arg.goal || 'ok', rseed: +arg.rseed || 1, want: +arg.want || 6 };
if (arg.k != null) opts.k = +arg.k;
if (arg.tools) { opts.tools = {}; for (const p of arg.tools.split(',')) { const q = p.split(':'); opts.tools[q[0]] = +q[1] || 1; } }
if (arg.seed) opts.seed = JSON.parse(arg.seed.replace(/'/g, '"'));
const show = r => {
  const out = r.sols.map(s => ({ L: s.layout, st: sv.sturdy(def, s.layout, opts.goal), jit: sv.jitter(def, s.layout, opts.goal), ev: s.ev })).sort((a, b) => (b.jit - a.jit) || (b.st - a.st));
  for (const o of out.slice(0, 5)) console.log(`  sturdy ${o.st.toFixed(2)} jitter ${o.jit ? 'ok' : 'NO'} four ${o.ev.four ? 'y' : 'n'} wish ${o.ev.wish.join('')} ${(o.ev.steps / 480).toFixed(1)}s  ${sv.fmt(o.L)}`);
  if (!out.length && r.best) console.log('  none. nearest (pen ' + r.best.ev.pen.toFixed(2) + '): ' + sv.fmt(r.best.layout));
};
if (arg.min) {
  let kmax = 0; const tools = opts.tools || def.tools; for (const t in tools) kmax += tools[t];
  for (let k = 0; k <= kmax; k++) { const r = sv.search(def, Object.assign({}, opts, { k, want: 4 })); console.log(`${def.label} with ${k} tools: ${r.sols.length} found in ${r.runs} runs`); show(r); if (r.sols.length) break; }
} else { const r = sv.search(def, opts); console.log(`${def.label} ${def.name}: ${r.sols.length} found in ${r.runs} runs (goal ${opts.goal})`); show(r); }
