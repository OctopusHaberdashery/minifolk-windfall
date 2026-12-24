// node dev/run-bot.js [seconds per stage=150]   plays the whole game on paper, to tune what things cost.
// The bot builds a stage every so often with the answer on record (taking the four-leaf two times in five), buys the
// next orchard as soon as it can and spends what is left in the Shed. Income is the game's own estimate (hillRate:
// what a batch is worth, Windfalls included, at the pace the slowest orchard allows).
'use strict';
const g = require('./load');
const SOLVE = +process.argv[2] || 150;
g.newGame(1); const S = g.S;
let t = 0, busy = 30, waitFrom = null, n = 0; const log = [];
const fmt = s => (s / 60).toFixed(1) + ' min';
while (g.frontier() < g.STRETCHES.length && t < 40 * 3600) {
  t++; S.coins += g.hillRate();
  const f = g.frontier(), def = g.STRETCHES[f], o = g.ORCHARDS[def.o];
  if (def.o < S.orch) {
    busy--;
    if (busy <= 0) {
      const J = def.n + 1, r = g.testLayout(o, J, def.sol); if (!r.ok) throw new Error(def.label + ': the answer on record does not work');
      let c = g.solveReward(def); n++;
      for (let s = 0; s < J; s++) { const d = o.stretches[s], st = g.stState(d); st.tools = def.sol[s].map(q => q.slice()); st.wn = r.wish[s].reduce((a, b) => a + b, 0); if (s === J - 1) st.solved = 1; if (!st.thrift && st.tools.length <= d.par) { st.thrift = 1; c += Math.round(g.solveReward(d) * 0.5); } }
      if (n % 5 < 2 && def.four) g.stState(def).four = 1;
      S.coins += c; g.hillChanged(def.o); busy = SOLVE * (1 + def.n * 0.25); waitFrom = t;
    }
  } else if (S.coins >= g.ORCHARDS[S.orch].cost) {
    const no = g.ORCHARDS[S.orch];
    log.push(`${fmt(t).padStart(9)}  opened ${no.name.padEnd(18)} cost ${String(no.cost).padStart(10)}  waited ${fmt(t - waitFrom).padStart(9)}  rate ${g.hillRate().toFixed(1).padStart(9)}/s  pace ${g.hillPace().toFixed(1)}s  luck ${g.luck()}`);
    g.buyOrchard(); busy = SOLVE;
  }
  // the Shed: whatever is cheap next to the orchard being saved for
  const goal = S.orch < g.ORCHARDS.length ? g.ORCHARDS[S.orch].cost : 1e12, saving = def.o >= S.orch;
  for (const k of g.UPG_ORDER) if (g.canBuy(k) && g.upCost(k) < (saving ? 0.12 : 0.5) * goal && g.upCost(k) < S.coins * (saving ? 0.3 : 1)) g.buy(k);
}
console.log(log.join('\n')); console.log(`${fmt(t)}  hill finished. rate ${g.hillRate().toFixed(0)}/s, pace ${g.hillPace().toFixed(1)}s, coins ${Math.round(S.coins)}, luck ${g.luck()}, ribbons ${g.ribbons()}, shed ${g.UPG_ORDER.map(k => S.up[k] || 0).join('/')}`);
