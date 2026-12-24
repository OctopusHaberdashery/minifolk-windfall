// node dev/check.js [orchard number ...] [n=1500]   everything a stretch has to be before it ships. Exits 1 on any failure.
// The two promises every stage after an orchard's first has to keep are checked here:
//   something higher up has to change   thorns close every gap that some kind of fruit had a basket under, so whatever
//                                       got it there before cannot be left as it was. That is a matter of fact, not of search.
//   something new has to be added       with no tool on the new stretch, a search that may do anything it likes to the
//                                       stretches above finds no way through; and from every open chute, bare, the fruit goes astray.
'use strict';
const g = require('./load'), sv = require('./solver');
const args = process.argv.slice(2), opt = {}, which = []; for (const a of args) { const m = /^(\w+)=(.*)$/.exec(a); if (m) opt[m[1]] = m[2]; else which.push(+a - 1); }
const N = +opt.n || 1500;
let bad = 0, warn = 0; const fail = (d, m) => { console.log(`FAIL ${d.label} ${d.name}: ${m}`); bad++; }, note = (d, m) => { console.log(`note ${d.label} ${d.name}: ${m}`); warn++; };
const count = L => { const c = {}; for (const q of L) c[q[0]] = (c[q[0]] || 0) + 1; return c; };
const legalOn = (d, L) => { const c = count(L); for (const t in c) if (c[t] > (d.tools[t] || 0)) return 'uses tools that are not in the box'; for (const q of L) { if (g.inZone(d, q[1], q[2])) return 'stands in the nettles'; if (JSON.stringify(g.toolFit(d, q[0], q[1], q[2], q[3])) !== JSON.stringify(q)) return 'is off the grid'; } return null; };
const legal = (o, lay) => { for (let s = 0; s < lay.length; s++) { const m = legalOn(o.stretches[s], lay[s]); if (m) return `${o.stretches[s].label} ${m}`; } return null; };
for (const o of g.ORCHARDS) {
  if (which.length && which.indexOf(o.idx) < 0) continue;
  const rmax = Math.max.apply(null, o.kinds.map(k => g.PROD[k].r));
  o.stretches.forEach((d, s) => {
    const J = s + 1, last = s === o.count - 1, up = s ? o.stretches[s - 1] : null;
    // the lie of the land
    if (!s !== !!d.drops) fail(d, s ? 'only the first stretch of an orchard has a tree' : 'an orchard starts at a tree');
    for (const q of d.gates) { if (q.sell !== last) fail(d, 'only the last stretch of an orchard sells'); if (q.x1 - q.x0 < rmax * 2 + 0.07) fail(d, 'a gap is too narrow for what grows here'); }
    for (const k of o.kinds) if (!d.gates.some(q => q.kinds.indexOf(k) >= 0)) fail(d, 'no basket for ' + k);
    if (s) {
      for (let h = 0; h < up.gates.length; h++) { const pl = d.plugs.indexOf(h) >= 0, ch = d.outs.some(q => q.h === h); if (pl === ch) fail(d, `gap ${h} of ${up.label} is ${pl ? 'both thorns and a chute' : 'neither thorns nor a chute'}`); }
      if (d.plugs.length >= up.gates.length) fail(d, 'thorns in every gap');
      // something higher up has to change
      const forced = o.kinds.filter(k => { const hs = []; up.gates.forEach((q, i) => { if (q.kinds.indexOf(k) >= 0) hs.push(i); }); return hs.length && hs.every(h => d.plugs.indexOf(h) >= 0); });
      if (!forced.length) fail(d, 'nothing forces a change higher up');
      // from every open chute, bare, some fruit goes astray
      for (const q of d.outs) for (const k of o.kinds) {
        const P = g.PROD[k], run = g.makeRun(o, J, o.stretches.slice(0, J).map(() => [])); run.fruits.length = 0; const x = up.gates[q.h];
        const f = { kind: k, x: (x.x0 + x.x1) / 2, at: 0, gold: false, st: 1, b: null, sq: 0, trail: [], gate: -1, why: null, wm: 0, fl: s, s: s, ex: 0, ey: 0, age: 0 };
        f.b = g.physAddBall(run.W, { x: f.x, y: s * g.SH - 0.1, r: P.r, rho: P.rho, e: P.e, k: P.k, mu: P.mu, crr: P.crr, cd: P.cd, off: P.off, inertia: P.inertia, ref: f }); f.b.vy = 2.5; run.fruits.push(f); g.runToEnd(run);
        q[k] = f.st === 2 ? 'in' : f.why;
        if (f.why === 'stuck' && f.ey < s * g.SH + 0.3) fail(d, `${k} sticks in the chute under gap ${q.h}`);
      }
      if (d.outs.some(q => o.kinds.every(k => q[k] === 'in'))) fail(d, 'from one of the chutes everything finds its basket with no help');
    }
    // the answer on record
    if (!d.sol) { fail(d, 'no answer on record'); return; }
    const base = s ? up.sol : [], m = d.sol.length !== J ? 'does not cover every stretch' : legal(o, d.sol);
    if (m) { fail(d, 'the answer ' + m); return; }
    if (d.sol[s].length > d.box) fail(d, 'the answer uses more than the box holds');
    if (!d.sol[s].length) fail(d, 'the answer adds nothing to the new stretch');
    if (s && base && !sv.changes(d.sol, base, J)) fail(d, 'the answer changes nothing higher up');
    for (let i = 0; i <= s; i++) if (d.sol[i].length > o.stretches[i].par) fail(d, `the answer leaves ${d.sol[i].length} tools on ${o.stretches[i].label}, more than its par`);
    const blank = d.sol.map((T, i) => i === s ? [] : T);
    if (sv.evalChain(o, J, blank, null).ok) fail(d, 'works with nothing on the new stretch');
    if (s && base) { const old = base.concat([d.sol[s]]); if (sv.evalChain(o, J, old, null).ok) fail(d, 'works with nothing changed higher up'); }
    const ev = sv.evalChain(o, J, d.sol, null);
    if (!ev.ok) { fail(d, 'the answer does not work'); return; }
    if (!sv.jitter(o, J, d.sol, null)) fail(d, 'the answer only works to the last decimal place');
    const w = sv.wide(o, J, d.sol, null, 40, 99, sv.moved(d.sol, base)); if (w < 0.25) note(d, 'the answer is fiddly (wide ' + w.toFixed(2) + ')');
    const wa = sv.wide(o, J, d.sol, null, 40, 98); if (wa < 0.1) note(d, 'the whole fall is touchy (wide ' + wa.toFixed(2) + ' with every tool nudged)');
    if (ev.steps / 480 > 8 + 7 * J) note(d, 'slow: ' + (ev.steps / 480).toFixed(1) + ' s');
    if (ev.pace > 9) note(d, 'holds up the hill: a batch is on one stretch for ' + ev.pace.toFixed(1) + ' s');
    if (d.hint.length < d.sol[s].length + (s ? 1 : 0)) fail(d, 'the hints do not show the change');
    if (s && !d.hint[0][5] && d.hint[0][0] >= s) fail(d, 'the first hint is not about what changes higher up');
    // something new has to be added: look hard for a way round it
    if (s && !opt.fast) {
      const room = o.stretches.slice(0, J).map((q, i) => i === s ? 0 : q.box);
      for (const seed of [31, 32]) { const r = sv.search(o, J, { base: seed === 31 ? d.sol.map((T, i) => i === s ? [] : T) : base.concat([[]]), room, n: N, want: 5, rseed: seed, drop: true }); const firm = r.sols.filter(q => sv.jitter(o, J, q.lay, null)); if (firm.length) { fail(d, 'can be done with no new tools: ' + sv.fmt(firm[0].lay)); break; } else if (r.sols.length) note(d, 'a fluke gets through with no new tools, but not steadily'); }
    }
    // clovers
    if (!d.four) fail(d, 'no four-leaf clover');
    else if (!d.sol4) fail(d, 'no layout on record that reaches the four-leaf');
    else {
      const L4 = d.sol4.lay, J4 = d.sol4.J, m4 = L4.length !== J4 || J4 <= s ? 'is for the wrong stage' : legal(o, L4);
      if (m4) fail(d, 'the four-leaf layout ' + m4);
      else { const e4 = sv.evalChain(o, J4, L4, { four: s }); if (e4.pen !== 0) fail(d, 'the four-leaf layout does not reach it'); else if (!sv.jitter(o, J4, L4, { four: s })) fail(d, 'the four-leaf layout only works to the last decimal place'); if (ev.four[s]) note(d, 'the answer picks up the four-leaf by itself'); }
    }
    for (const p of [d.four].concat(d.wish)) if (p && (p[0] < 0.06 || p[0] > 1.14 || p[1] < 0.28 || p[1] > 1.3)) fail(d, 'a clover is out of sight');
  });
  // the last answer has to be one the hill can run for ever: every stage's answer is played by somebody's hill
}
g.ORCHARDS.forEach((o, i) => { if (i && o.cost <= g.ORCHARDS[i - 1].cost) { console.log('FAIL orchard ' + o.name + ': cost does not rise'); bad++; } if (!o.cook || !o.blurb) { console.log('FAIL orchard ' + o.name + ': missing words'); bad++; } });
console.log(`${g.STRETCHES.length} stretches in ${g.ORCHARDS.length} orchards: ${bad} failures, ${warn} notes`);
process.exit(bad ? 1 : 0);
