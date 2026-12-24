// Minifolk Windfall — the numbers: produce, materials, tools, the Shed, luck and the rules of a run.
// Lengths are metres, densities kg/m^3. A stretch of the hill is a frame 1.2 m wide and 1.6 m tall; y runs down it.
'use strict';

const VERSION = '0.3';
// boughY: where a tree's bough crosses; dropY: where fruit hangs before it is let go; top..bot: where tools may stand;
// rim: the top of the baskets; sink: a fruit below this has landed in whatever is under it.
const BOARD = { w: 1.2, h: 1.6, boughY: 0.115, dropY: 0.165, top: 0.24, bot: 1.36, rim: 1.40, sink: 1.47 };
const GRID = 0.01;             // tools stand on a 1 cm grid and turn in steps of 5 degrees, so a layout can be told apart and put back exactly
const TURN = 5;
const DEG = Math.PI / 180;

// What each kind of produce is physically. r radius; rho density (under 998 floats); e bounce off something hard;
// k how firm it is (a firm thing makes the soft thing do the squashing); mu friction; crr rolling resistance;
// cd drag coefficient; off how far the heavy end is from the middle; inertia = I / m r^2 (hollow things turn slower).
const PROD = {
  apple:   { name: 'Apple', plural: 'Apples', r: 0.037, rho: 830, e: 0.42, k: 6, mu: 0.45, crr: 0.012, cd: 0.47, val: 2, col: '#d8463a', note: 'The plain honest one. Rolls true and floats.' },
  plum:    { name: 'Plum', plural: 'Plums', r: 0.022, rho: 1060, e: 0.38, k: 3, mu: 0.42, crr: 0.012, cd: 0.47, val: 3, col: '#6a4a9a', note: 'Small and dense. Slips through gaps an apple rolls over. Sinks.' },
  orange:  { name: 'Orange', plural: 'Oranges', r: 0.039, rho: 930, e: 0.5, k: 2.5, mu: 0.5, crr: 0.012, cd: 0.5, val: 4, col: '#f5a020', note: 'Springy peel: a good bouncer.' },
  walnut:  { name: 'Walnut', plural: 'Walnuts', r: 0.021, rho: 640, e: 0.68, k: 30, mu: 0.32, crr: 0.008, cd: 0.5, val: 4, col: '#b08050', note: 'Hard shell. Bounces off wood and stone like a marble.' },
  tomato:  { name: 'Tomato', plural: 'Tomatoes', r: 0.033, rho: 995, e: 0.14, k: 1, mu: 0.6, crr: 0.03, cd: 0.47, val: 4, col: '#e8392e', note: 'Soft. Lands with a thud and hardly bounces at all.' },
  lantern: { name: 'Lantern Berry', plural: 'Lantern Berries', r: 0.025, rho: 130, e: 0.3, k: 0.8, mu: 0.5, crr: 0.02, cd: 0.8, val: 6, col: '#f08a2a', note: 'A berry in a paper husk, light as a moth. The wind takes it.' },
  pear:    { name: 'Pear', plural: 'Pears', r: 0.036, rho: 1045, e: 0.36, k: 5, mu: 0.45, crr: 0.015, cd: 0.47, off: 0.008, val: 6, col: '#b8c83a', note: 'Bottom-heavy, so it wobbles as it rolls. Sinks.' },
  melon:   { name: 'Melon', plural: 'Melons', r: 0.066, rho: 930, e: 0.3, k: 8, mu: 0.5, crr: 0.012, cd: 0.47, val: 9, col: '#8cc060', note: 'Over a kilo. Goes where it likes and opens trapdoors.' },
  coconut: { name: 'Coconut', plural: 'Coconuts', r: 0.05, rho: 880, e: 0.58, k: 40, mu: 0.5, crr: 0.012, cd: 0.5, val: 10, col: '#8a5a32', note: 'Heavy and hard: it bounces where a melon thuds.' },
  pumpkin: { name: 'Pumpkin', plural: 'Pumpkins', r: 0.074, rho: 560, e: 0.3, k: 10, mu: 0.55, crr: 0.02, cd: 0.5, inertia: 0.6, val: 12, col: '#e8843a', note: 'Big and hollow, so slower down a ramp than anything solid.' },
};
for (const k in PROD) { const p = PROD[k]; p.id = k; p.m = p.rho * 4 / 3 * Math.PI * p.r * p.r * p.r; }

// What things are made of: e bounce, k firmness, mu friction (a pair uses the geometric mean).
const MAT = {
  wood:   { id: 'wood', e: 0.5, k: 60, mu: 0.5 },
  stone:  { id: 'stone', e: 0.5, k: 300, mu: 0.6 },
  cap:    { id: 'cap', e: 0.9, k: 0.25, mu: 0.7 },       // a springcap mushroom: gives a lot and gives it nearly all back
  moss:   { id: 'moss', e: 0.05, k: 0.4, mu: 0.95 },
  ice:    { id: 'ice', e: 0.5, k: 100, mu: 0.004 },
  leaf:   { id: 'leaf', e: 0.3, k: 2, mu: 0.5 },
  wicker: { id: 'wicker', e: 0.2, k: 3, mu: 0.6 },
};

// The tools that can be picked up and put down. len is a plank's length; r its half-thickness or a round thing's radius.
const TOOL = {
  plank:  { name: 'Plank', kind: 'bar', len: 0.24, r: 0.010, mat: 'wood', turn: true, note: 'Fruit rolls along it and flies off the end.' },
  stake:  { name: 'Stake', kind: 'dot', r: 0.012, mat: 'wood', note: 'A peg to knock fruit aside.' },
  cap:    { name: 'Springcap', short: 'Cap', kind: 'dot', r: 0.038, mat: 'cap', note: 'A mushroom that gives back nearly all of a bounce.' },
  moss:   { name: 'Moss Plank', short: 'Moss', kind: 'bar', len: 0.24, r: 0.011, mat: 'moss', turn: true, note: 'Kills a bounce dead, and grips.' },
  ice:    { name: 'Ice Plank', short: 'Ice', kind: 'bar', len: 0.24, r: 0.010, mat: 'ice', turn: true, note: 'Nothing grips it: fruit slides without rolling, and leaves faster.' },
  seesaw: { name: 'See-saw', kind: 'seesaw', len: 0.30, r: 0.009, mat: 'wood', turn: false, note: 'Tips under whatever lands on it.' },
  pin:    { name: 'Pinwheel', short: 'Wheel', kind: 'pin', len: 0.075, r: 0.007, mat: 'wood', note: 'Spins freely and flicks fruit either way.' },
  fan:    { name: 'Bellows', kind: 'fan', r: 0.03, mat: 'wood', turn: true, len: 0.5, note: 'Blows. Light fruit goes with it, heavy fruit hardly notices.' },
};
const TOOL_ORDER = ['plank', 'moss', 'ice', 'stake', 'cap', 'seesaw', 'pin', 'fan'];

// ---------------------------------------------------------------- what a stretch is built from (see levels.js)
// fixed pieces: { t, x, y, ... }
//   stake x y · cap x y · beam x1 y1 x2 y2 [mat] [r] · trap x y len dir (hinge at x, y; dir 1 opens to the right)
//   seesaw x y · pin x y · wheel x y w (rad/s) [n paddles] [len] · fan x y a (degrees)
//   water x0 x1 y0 (surface) yb0 yb1 (bed at x0 and x1) ux layer
const stake = (x, y) => ({ t: 'stake', x, y });
const capAt = (x, y) => ({ t: 'cap', x, y });
const beam = (x1, y1, x2, y2, mat, r) => ({ t: 'beam', x1, y1, x2, y2, mat: mat || 'wood', r: r || 0.011 });
const stone = (x1, y1, x2, y2, r) => beam(x1, y1, x2, y2, 'stone', r || 0.014);
// a thorn thicket: whatever falls into it stays there
const thorn = (x0, y0, x1, y1) => ({ t: 'thorn', x0, y0, x1, y1 });
// thorns grown up under one of the gaps in the hedge above (0 is the leftmost): nothing gets down that way
const plug = h => ({ t: 'plug', h });
// A moss chute under gap h of the hedge above. Whatever drops through the gap lands on its ledge, rolls to the wall at
// the low end and falls out from rest, close against that wall. dir 1: the way out is at the right-hand end. reach is
// how far past the gap the ledge carries on, so the way out can be put where the stretch below wants it.
const chute = (h, dir, reach) => ({ t: 'chute', h, dir: dir || 1, reach: reach || 0 });
// the gaps in the hedge at the foot of a screen, unless it says otherwise
const HOLES3 = [[0.06, 0.32], [0.47, 0.73], [0.88, 1.14]];
// a beam given by where it starts, how long it is and which way it slopes (degrees, positive is down to the right)
const ramp = (x, y, len, deg, mat, r) => beam(x, y, +(x + Math.cos(deg * DEG) * len).toFixed(4), +(y + Math.sin(deg * DEG) * len).toFixed(4), mat, r);
function pegRows(y0, dy, rows, x0, dx, cols, skip) {
  const out = [];
  for (let i = 0; i < rows; i++) for (let k = 0; k < cols + (i % 2); k++) {
    const x = +(x0 + dx * k - (i % 2) * dx / 2).toFixed(3), y = +(y0 + dy * i).toFixed(3);
    if (x < 0.05 || x > 1.15) continue;
    if (skip && skip(x, y, i, k)) continue;
    out.push(stake(x, y));
  }
  return out;
}
// A grading ramp from (x1, y1) towards (x2, y2), cut into slats. cuts are [from, to] distances along it that are left
// open; after each gap the ramp carries on a step lower, so what is too big to fall in drops onto the next slat
// instead of having to climb out of the gap.
function slats(x1, y1, x2, y2, cuts, step, mat, r) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, out = []; let s = 0, drop = 0;
  for (const c of cuts.concat([[L, L]])) { if (c[0] > s + 0.001) out.push(beam(+(x1 + ux * s).toFixed(4), +(y1 + uy * s + drop).toFixed(4), +(x1 + ux * c[0]).toFixed(4), +(y1 + uy * c[0] + drop).toFixed(4), mat, r || 0.009)); s = c[1]; drop += step || 0; }
  return out;
}

// ---------------------------------------------------------------- the Shed
const UPG = {
  hands:   { name: 'Quick Hands', icon: 'hands', desc: 'The Shaker at the top sends fruit 8% sooner.', max: 6, cost: l => Math.round(40 * Math.pow(4.5, l)) },
  ripe:    { name: 'Ripe Pickings', icon: 'ripe', desc: 'Every coin the hill pays is worth 20% more.', max: 40, cost: l => Math.round(40 * Math.pow(1.55, l)) },
  stall:   { name: 'Market Day', icon: 'stall', desc: 'The cooks at the foot of each orchard pay 30% more.', max: 20, cost: l => Math.round(150 * Math.pow(2.1, l)) },
  charm:   { name: 'Lucky Charm', icon: 'charm', desc: '+1 Luck, for good.', max: 20, cost: l => Math.round(80 * Math.pow(2.3, l)) },
  bell:    { name: 'Windfall Bell', icon: 'bell', desc: 'One more golden batch in every Windfall.', max: 6, cost: l => Math.round(400 * Math.pow(6, l)) },
  lantern: { name: 'Night Lantern', icon: 'lamp', desc: 'The Minifolk keep going an hour longer while you are away.', max: 6, cost: l => Math.round(1000 * Math.pow(9, l)) },
};
const UPG_ORDER = ['hands', 'ripe', 'stall', 'charm', 'bell', 'lantern'];

const RULES = {
  shakeEvery: 9,          // seconds between batches sent from the top, before Quick Hands
  handCool: 0.35,         // seconds between your own shakes
  queueMax: 3,            // batches that can wait at the top
  lead: 0.45,             // seconds a fruit hangs at the spout before the first one drops
  gap: 1.2,               // seconds between two fruit from one run
  potWait: 0.35,          // seconds a batch spends being handed from one stretch to the next
  stuckAfter: 1.2,        // seconds lying still before a fruit is given up on
  timeout: 30,            // seconds after the last drop before the Minifolk call it
  stallMult: 5,           // a cook's basket pays this many times a passing basket
  goldMult: 5,            // a golden fruit
  luckyMult: 3,           // a cook's tip: a sale that pays this many times over
  ribbonBonus: 0.02,      // every ribbon adds this to every coin
  bellBase: 8, bellPer: 24, // clover rustles and cook's sales to a Windfall: this many, and this many more for every stretch on the hill
  windfall: 4,            // golden batches in one
  awayCap: 2 * 3600, awayRate: 0.5,
};
// The further down the hill a basket is, the more it pays: basket i (counting from 0) pays this many fruit values.
function depthPay(i) { return 1 + i * 0.15; }
// Luck never touches the physics. It weights three kinds of draw:
// the chance a fruit comes off a tree golden,
function goldChance(luck) { return Math.min(0.4, 0.03 + 0.012 * luck); }
// the chance a cook is so pleased that the sale pays three times over,
function tipChance(luck) { return Math.min(0.6, 0.08 + 0.02 * luck); }
// and what a wish clover multiplies a fruit by when it brushes past. Luck leans the draw towards the big ones.
function dipDraw(luck, u) { const t = Math.pow(u, 1 + luck / 10); return t > 0.5 ? 1 : t > 0.24 ? 2 : t > 0.09 ? 3 : t > 0.02 ? 5 : 10; }
;(typeof window !== 'undefined' ? window : globalThis).__stage = ((typeof window !== 'undefined' ? window : globalThis).__stage || []).concat('data.js loaded');
