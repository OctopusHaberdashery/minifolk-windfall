// node dev/run-bot.js [seconds per solve=150]   plays the whole game on paper, to tune what things cost.
// The bot builds a stretch every so often (taking the thrifty ribbon half the time and the four-leaf two times in
// five), buys the next orchard as soon as it can and spends what is left in the Shed. Income is the game's own
// estimate (hillRate: batch worth, Windfalls included), held to the pace of the slowest stretch on the hill.
'use strict';
const g = require('./load');
const SOLVE = +process.argv[2] || 150;
g.newGame(1); const S = g.S;
const secs = {}; for (const d of g.STRETCHES) { const r = g.testLayout(d, d.sol); secs[d.id] = r.steps / 480 / (d.lucky ? 2 : 1) + g.RULES.potWait; d._wn = r.wish.reduce((a, b) => a + b, 0) / (d.lucky ? 2 : 1); }
const rate = () => { const f = g.frontier(); if (!f) return 0; let slow = 0; for (let i = 0; i < f; i++) slow = Math.max(slow, secs[g.STRETCHES[i].id]); return g.hillRate() * Math.max(g.shakeInterval(), 5) / Math.max(g.shakeInterval(), slow); };
let t = 0, busy = 30, waitFrom = null, n = 0; const log = [];
const fmt = s => (s / 60).toFixed(1) + ' min';
while (g.frontier() < g.STRETCHES.length && t < 40 * 3600) {
  t++; S.coins += rate();
  const f = g.frontier(), def = g.STRETCHES[f];
  if (def.o < S.orch) { busy--; if (busy <= 0) { const st = g.stState(def); st.solved = 1; st.tools = def.sol.map(q => q.slice()); st.wn = def._wn; n++; let c = g.solveReward(def); if (n % 2) { st.thrift = 1; c += Math.round(g.solveReward(def) * 0.5); } if (n % 5 < 2) st.four = 1; S.coins += c; busy = SOLVE; if (g.frontier() < g.STRETCHES.length && g.STRETCHES[g.frontier()].o >= S.orch) waitFrom = t; } }
  else if (S.coins >= g.ORCHARDS[S.orch].cost) { const o = g.ORCHARDS[S.orch]; log.push(`${fmt(t).padStart(9)}  opened ${o.name.padEnd(18)} cost ${String(o.cost).padStart(9)}  waited ${fmt(t - waitFrom).padStart(9)}  rate ${rate().toFixed(1).padStart(8)}/s  luck ${g.luck()} shed ${g.UPG_ORDER.map(k => S.up[k] || 0).join('/')}`); g.buyOrchard(); busy = SOLVE; }
  // the Shed: whatever is cheap next to the orchard being saved for
  const goal = S.orch < g.ORCHARDS.length ? g.ORCHARDS[S.orch].cost : 1e12, saving = def.o >= S.orch;
  for (const k of g.UPG_ORDER) if (g.canBuy(k) && g.upCost(k) < (saving ? 0.12 : 0.5) * goal && g.upCost(k) < S.coins * (saving ? 0.3 : 1)) g.buy(k);
}
console.log(log.join('\n')); console.log(`${fmt(t)}  hill finished. rate ${rate().toFixed(0)}/s, coins ${Math.round(S.coins)}, luck ${g.luck()}, ribbons ${g.ribbons()}, shed ${g.UPG_ORDER.map(k => S.up[k] || 0).join('/')}`);
