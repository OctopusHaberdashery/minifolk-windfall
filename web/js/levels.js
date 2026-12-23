// Minifolk Windfall — the hill itself: eight orchards, each a run of hand-made stretches, top to bottom.
//
// A stretch:
//   drops   what comes in at the top: [kind, x, seconds] (seconds is optional: the first drops after a moment, the rest follow)
//   tree    true when the fruit comes off a tree here instead of out of the pipes from the stretch above
//   lucky   a fork: the same batch sent in by the lucky pipe instead. The stretch has to work from both.
//   gates   the baskets along the bottom: [x from, x to, kind or kinds, 'sell' for a cook's basket]. The rest is bramble.
//   fixed   what is already standing there (see data.js)
//   zones   [x0, y0, x1, y1] nettle patches where no tool may be put
//   tools   the toolbox;  par  how few of them a thrifty builder needs
//   four    where the four-leaf clover grows;  wish  where the wish clovers grow
//   sol     a layout that works, shown a piece at a time as hints: [tool, x, y, degrees]
'use strict';

const ORCHARDS = [
  {
    id: 'windfall', name: 'Windfall Orchard', blurb: 'One old apple tree at the top of the hill. Everything starts here.', cost: 0, reward: 180, theme: 'spring', cook: ['apple', '#4f7fb8'],
    stretches: [
      { id: 'w1', name: 'First Drop', tip: 'Drag the <b>plank</b> from the toolbox onto the outline, then press <b>Go</b>.', tree: true,
        drops: [['apple', 0.36]], gates: [[0.70, 0.98, 'apple']], fixed: [], tools: { plank: 1 }, par: 1, four: [0.63, 0.77], wish: [[0.52, 0.45], [0.47, 0.99]],
        sol: [['plank', 0.30, 0.95, 45]],
        sol4: [['plank', 0.39, 0.28, 60]] },
      { id: 'w2', name: 'The Other Way', tip: 'Tap a plank to pick it out, then pull the <b>green knob</b> to turn it. The dotted line shows where the fruit went last time.',
        drops: [['apple', 0.84]], gates: [[0.22, 0.50, 'apple']], fixed: [], tools: { plank: 2 }, par: 1, four: [0.84, 1.21], wish: [[0.75, 0.9], [0.52, 0.84]],
        sol: [['plank', 0.82, 0.29, -55]],
        sol4: [['plank', 0.79, 1.34, -20]] },
      { id: 'w3', name: 'Round the Ledge', tip: 'A ledge is in the way. What rolls off one plank can land on another.',
        drops: [['apple', 0.36]], gates: [[0.14, 0.42, 'apple']], fixed: [beam(0.12, 0.52, 0.70, 0.60)], zones: [[0, 0.2, 1.2, 0.56]], tools: { plank: 2 }, par: 1, four: [0.09, 1.1], wish: [[0.26, 1.24], [0.77, 0.8]],
        sol: [['plank', 0.79, 0.84, -25]],
        sol4: [['plank', 0.50, 0.57, 30], ['plank', 0.13, 1.35, 5]] },
      { id: 'w4', name: 'Pegged Back', tip: 'A <b>stake</b> is a peg. It does not turn, but fruit glances off it.',
        drops: [['apple', 0.28]], gates: [[0.62, 0.90, 'apple']], fixed: [ramp(0.10, 0.45, 0.5, 18)], tools: { stake: 2 }, par: 1, four: [0.74, 1.08], wish: [[0.85, 0.88]],
        sol: [['stake', 1.02, 1.28, 0]],
        sol4: [['stake', 0.89, 0.86, 0]] },
      { id: 'w5', name: 'The Garden Path', tip: 'The cook at the bottom of an orchard pays five times over. Past here, the orchard is done.',
        drops: [['apple', 0.76]], gates: [[0.36, 0.64, 'apple', 'sell']], fixed: [beam(1.2, 0.42, 0.45, 0.52), beam(0.0, 0.78, 0.75, 0.88)], tools: { plank: 1, stake: 2 }, par: 1, four: [0.96, 0.39], wish: [[0.84, 1.12], [0.89, 0.9]],
        sol: [['plank', 0.91, 0.96, -25]],
        sol4: [['stake', 0.92, 0.91, 0], ['stake', 0.73, 0.36, 0], ['plank', 0.78, 1.28, -45]] },
    ],
  },
  {
    id: 'plum', name: 'Plum Lane', blurb: 'Plums are small and slip through gaps an apple rolls over. Two kinds, two baskets.', cost: 6000, reward: 17000, theme: 'blossom', cook: ['plum', '#8a5ab0'],
    stretches: [
      { id: 'p1', name: 'Two by Two', tip: 'Two kinds now, one after the other. Each has to land in the basket with <b>its own picture</b> on.', tree: true,
        drops: [['plum', 0.40], ['apple', 0.80]], gates: [[0.10, 0.38, 'apple'], [0.82, 1.10, 'plum']], fixed: [], tools: { plank: 3 }, par: 2, four: [0.34, 1.06], wish: [[0.62, 0.39], [0.78, 1.03]],
        sol: [['plank', 0.56, 1.36, 20], ['plank', 0.44, 0.92, 25]],
        sol4: [['plank', 0.27, 0.66, 20], ['plank', 0.79, 0.32, -35]] },
      { id: 'p2', name: 'The Sieve', tip: 'A plum is 44 mm across and an apple 74. The gap in the ramp knows the difference.',
        drops: [['apple', 0.94], ['plum', 1.08]], gates: [[0.36, 0.64, 'apple'], [0.86, 1.14, 'plum']], fixed: [slats(1.18, 0.58, 0.30, 0.70, [[0.24, 0.31], [0.44, 0.51]], 0.012)], zones: [[0, 0.2, 1.2, 0.5]], tools: { plank: 3 }, par: 1, four: [0.09, 1.19], wish: [[1.09, 1.18], [0.23, 0.78]],
        sol: [['plank', 0.11, 0.82, 5]],
        sol4: [['plank', 0.94, 0.71, 15], ['plank', 0.13, 1.36, 55], ['plank', 0.10, 1.27, 30]] },
      { id: 'p3', name: 'Springcap', tip: 'A <b>springcap</b> gives back nearly all of a bounce. Where the fruit lands on the dome decides which way it goes.',
        drops: [['apple', 0.16], ['plum', 0.40]], gates: [[0.74, 1.14, ['apple', 'plum']]], fixed: [stone(0.6, 0.95, 0.6, 1.40)], zones: [[0, 0.2, 0.62, 0.9]], tools: { cap: 2, plank: 1 }, par: 2, four: [1.05, 0.9], wish: [[0.72, 1.06], [1.08, 1.21]],
        sol: [['cap', 0.14, 1.28, 0], ['cap', 0.38, 1.06, 0]],
        sol4: [['cap', 0.14, 1.28, 0], ['cap', 0.37, 1.05, 0]] },
      { id: 'p4', name: 'Either Way', tip: 'A <b>fork</b>. Some batches come by the gilded pipe instead, and pay three times over. The stretch has to work from both.',
        drops: [['plum', 0.94], ['apple', 0.94]], lucky: [['plum', 0.26], ['apple', 0.26]], gates: [[0.44, 0.76, ['plum', 'apple']]],
        fixed: [], tools: { plank: 3 }, par: 2, four: [0.6, 0.86], wish: [[0.74, 0.58], [0.35, 1.22]],
        sol: [['plank', 0.90, 1.36, -30], ['plank', 0.25, 1.31, 15]],
        sol4: [['plank', 0.29, 0.36, 55], ['plank', 0.89, 0.72, 50], ['plank', 1.09, 1.00, -5]] },
      { id: 'p5', name: 'Jam Today', tip: 'Both come down one pipe. The ramp sorts them; the cooks are a long way apart.',
        drops: [['plum', 0.50], ['apple', 0.50]], gates: [[0.08, 0.36, 'plum', 'sell'], [0.50, 0.78, 'apple', 'sell']], fixed: [slats(0.40, 0.62, 1.10, 0.72, [[0.24, 0.31]], 0.012)], zones: [[0, 0.2, 1.2, 0.58]], tools: { plank: 3, cap: 1 }, par: 2, four: [0.1, 0.52], wish: [[0.37, 1.16], [0.47, 0.51]],
        sol: [['plank', 0.46, 0.60, -35], ['cap', 0.11, 1.36, 0]],
        sol4: [['cap', 0.54, 0.60, 0], ['plank', 0.35, 1.35, 60], ['plank', 0.69, 0.82, -10], ['plank', 0.44, 1.33, 20]] },
    ],
  },
  {
    id: 'nut', name: 'Nutwood', blurb: 'A walnut bounces like a marble. A tomato lands like a dropped pudding.', cost: 550000, reward: 180000, theme: 'autumn', cook: ['walnut', '#c8562a'],
    stretches: [
      { id: 'n1', name: 'Hard and Soft', tip: 'Same slab of stone, two different landings. Watch each one before you move anything.', tree: true,
        drops: [['walnut', 0.30], ['tomato', 0.44]], gates: [[0.08, 0.36, 'tomato'], [0.84, 1.12, 'walnut']], fixed: [stone(0.20, 0.70, 0.56, 0.78)], zones: [[0, 0.2, 1.2, 0.6]], tools: { plank: 3 }, par: 2, four: [1.11, 0.95], wish: [[1.06, 1.17], [0.55, 0.94]],
        sol: [['plank', 0.39, 0.63, -35], ['plank', 0.35, 1.13, 60]],
        sol4: [['plank', 0.68, 0.92, 15], ['plank', 0.42, 0.69, -40], ['plank', 0.13, 1.36, 15]] },
      { id: 'n2', name: 'Soft Landing', tip: '<b>Moss</b> kills a bounce dead. Whatever lands on it just rolls off the low end.',
        drops: [['tomato', 0.22], ['walnut', 0.98]], gates: [[0.40, 0.68, 'tomato'], [0.90, 1.18, 'walnut']], fixed: [stone(1.16, 0.70, 0.86, 0.80)], tools: { moss: 1, plank: 2 }, par: 2, four: [0.43, 0.5], wish: [[0.58, 1.04], [0.59, 0.65]],
        sol: [['moss', 0.18, 0.64, 60], ['plank', 0.59, 0.78, 30]],
        sol4: [['plank', 0.70, 0.64, -20], ['moss', 0.20, 0.24, 50], ['plank', 0.68, 0.85, 45]] },
      { id: 'n3', name: 'Stone Steps', tip: 'The tomato plods down the steps. The walnut has other ideas.',
        drops: [['tomato', 0.12], ['walnut', 0.26]], gates: [[0.36, 0.64, 'walnut'], [0.90, 1.18, 'tomato']], fixed: [stone(0.04, 0.55, 0.34, 0.57), stone(0.34, 0.75, 0.60, 0.77), stone(0.60, 0.95, 0.86, 0.97)], tools: { plank: 2, moss: 1 }, par: 1, four: [1.1, 0.8], wish: [[0.56, 0.44], [0.76, 0.79]],
        sol: [['plank', 0.73, 0.84, -5]],
        sol4: [['plank', 0.32, 0.57, 25], ['plank', 0.90, 1.35, -15], ['moss', 0.17, 0.51, 45]] },
      { id: 'n4', name: 'Near and Far', tip: 'The plain pipes drop straight in. From the gilded one the tomato stops short off the stone and the walnut carries, but not far enough.',
        drops: [['walnut', 0.20], ['tomato', 0.64]], lucky: [['walnut', 1.04], ['tomato', 1.04]], gates: [[0.06, 0.34, 'walnut'], [0.50, 0.78, 'tomato']], fixed: [stone(1.16, 0.78, 0.84, 0.86)], zones: [[0.8, 0.2, 1.2, 0.7]], tools: { plank: 2, moss: 1 }, par: 1, four: [0.42, 0.71], wish: [[0.82, 0.45], [0.61, 0.86]],
        sol: [['plank', 0.37, 1.35, -10]],
        sol4: [['plank', 0.63, 0.75, 5]] },
      { id: 'n5', name: 'The Nutcracker', tip: 'The walnut has to end up down the well, and it does not like to stay where it lands.',
        drops: [['walnut', 0.20], ['tomato', 0.64]], gates: [[0.50, 0.70, 'walnut', 'sell'], [0.86, 1.14, 'tomato', 'sell']], fixed: [stone(0.50, 1.0, 0.50, 1.40), stone(0.70, 1.0, 0.70, 1.40)], tools: { plank: 2, moss: 1, stake: 1 }, par: 2, four: [0.2, 1.09], wish: [[0.2, 0.53], [0.64, 0.72]],
        sol: [['plank', 0.66, 0.91, 65], ['plank', 0.13, 0.26, 45]],
        sol4: [['plank', 0.68, 0.79, 15], ['plank', 0.24, 1.23, 65]] },
    ],
  },
  {
    id: 'ridge', name: 'Lantern Ridge', blurb: 'Up where the wind never quite stops. A lantern berry weighs less than a letter.', cost: 6000000, reward: 1100000, theme: 'breeze', cook: ['lantern', '#3f8a4a'],
    stretches: [
      { id: 'l1', name: 'A Stiff Breeze', tip: 'The sock on the post shows the wind. It carries a lantern berry a long way and an orange hardly at all.', tree: true, wind: 6,
        drops: [['orange', 0.30], ['lantern', 0.44]], gates: [[0.80, 1.12, ['orange', 'lantern']]], fixed: [], tools: { plank: 2 }, par: 1, four: [1.01, 0.87], wish: [[0.79, 1.05]],
        sol: [['plank', 0.30, 0.95, 30]],
        sol4: [['plank', 0.36, 0.33, 40], ['plank', 0.55, 0.54, 60]] },
      { id: 'l2', name: 'Bellows', tip: 'The <b>bellows</b> blow. Light fruit goes with the draught; heavy fruit falls straight through it.',
        drops: [['lantern', 0.96], ['orange', 0.96]], gates: [[0.10, 0.38, 'lantern'], [0.82, 1.10, 'orange']], fixed: [], tools: { fan: 1, plank: 2 }, par: 2, four: [0.8, 0.63], wish: [[0.58, 0.83], [1.08, 0.74]],
        sol: [['plank', 0.93, 0.42, 40], ['fan', 0.97, 0.24, -125]],
        sol4: [['plank', 0.68, 0.63, 65], ['fan', 1.00, 0.30, -160], ['plank', 0.95, 0.30, -35]] },
      { id: 'l3', name: 'Crossing Over', tip: 'One goes over on the wind, one goes over on a bounce.',
        drops: [['lantern', 0.24], ['orange', 0.96]], gates: [[0.10, 0.38, 'orange'], [0.84, 1.12, 'lantern']], fixed: [stone(0.6, 0.85, 0.6, 1.40)], tools: { fan: 1, plank: 2, cap: 1 }, par: 2, four: [0.09, 0.8], wish: [[0.29, 0.85], [0.77, 0.55]],
        sol: [['cap', 0.20, 0.46, 0], ['plank', 1.01, 0.52, -35]],
        sol4: [['fan', 0.21, 0.24, 5], ['plank', 1.00, 0.24, -60], ['cap', 0.81, 0.74, 0]] },
      { id: 'l4', name: 'Windward', tip: 'The plain pipes land true in this wind. It is the gilded one that needs you.', wind: -5,
        drops: [['orange', 0.24], ['lantern', 1.04]], lucky: [['orange', 0.64], ['lantern', 0.64]], gates: [[0.10, 0.38, 'orange'], [0.44, 0.72, 'lantern']], fixed: [], tools: { plank: 2, fan: 1 }, par: 2, four: [0.46, 1.12], wish: [[0.31, 0.8]],
        sol: [['plank', 0.51, 0.73, 55], ['plank', 0.72, 0.32, -45]],
        sol4: [['plank', 0.63, 0.86, -30], ['plank', 0.34, 1.11, 45], ['fan', 0.74, 0.73, 175]] },
      { id: 'l5', name: 'Kite Day', tip: 'Over the wall with the berry. The wind will help if you give it something to work with.', wind: 4,
        drops: [['orange', 0.24], ['lantern', 0.58]], gates: [[0.46, 0.74, 'orange', 'sell'], [0.90, 1.18, 'lantern', 'sell']], fixed: [stone(0.84, 0.70, 0.84, 1.40)], zones: [[0, 0.2, 1.2, 0.55]], tools: { fan: 1, plank: 2, cap: 1 }, par: 2, four: [0.73, 0.9], wish: [[0.98, 1.19], [0.66, 0.56]],
        sol: [['plank', 0.62, 0.59, 20], ['cap', 0.19, 1.10, 0]],
        sol4: [['plank', 0.62, 0.57, 5], ['fan', 1.17, 1.10, -25], ['cap', 0.23, 1.36, 0]] },
    ],
  },
  {
    id: 'melon', name: 'Melon Drop', blurb: 'A melon weighs more than a kilo. The trapdoor holds an apple and gives way under a melon.', cost: 35000000, reward: 4200000, theme: 'vine', cook: ['melon', '#d8463a'],
    stretches: [
      { id: 'm1', name: 'Heavy and Light', tip: 'The trapdoor is sprung. An apple rolls across it; a melon drops through.', tree: true,
        drops: [['apple', 0.12], ['melon', 0.26]], gates: [[0.48, 0.80, 'melon'], [0.86, 1.14, 'apple']], fixed: [beam(0.03, 0.56, 0.41, 0.62), { t: 'trap', x: 0.66, y: 0.655, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.675, 0.658, 0.82, 0.68)], zones: [[0, 0.2, 1.2, 0.6]], tools: { plank: 2 }, par: 1, four: [0.6, 0.95], wish: [[0.27, 0.88]],
        sol: [['plank', 0.26, 0.99, 30]],
        sol4: [['plank', 0.35, 0.93, 35]] },
      { id: 'm2', name: 'See-saw', tip: 'A <b>see-saw</b> tips under whatever lands on it, so one tool can send two fruit two ways.',
        drops: [['melon', 0.56], ['apple', 0.78]], gates: [[0.06, 0.38, 'melon'], [0.86, 1.14, 'apple']], fixed: [], zones: [[0, 0.2, 1.2, 0.45]], tools: { seesaw: 1, stake: 1 }, par: 1, four: [0.56, 1.1], wish: [[0.56, 0.72], [0.82, 0.62]],
        sol: [['seesaw', 0.64, 0.56, 0]],
        sol4: [['stake', 0.76, 0.51, 0], ['seesaw', 0.61, 1.17, 0]] },
      { id: 'm3', name: 'Wrong Way Round', tip: 'The trapdoor sorts them. It just sorts them onto the wrong sides.',
        drops: [['melon', 0.14], ['apple', 0.28]], gates: [[0.30, 0.58, 'apple'], [0.84, 1.16, 'melon']], fixed: [beam(0.03, 0.56, 0.41, 0.62), { t: 'trap', x: 0.66, y: 0.655, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.675, 0.658, 0.82, 0.68)], zones: [[0, 0.2, 1.2, 0.6]], tools: { plank: 3, cap: 1 }, par: 2, four: [0.44, 1.17], wish: [[0.66, 0.97], [0.28, 0.53]],
        sol: [['cap', 1.16, 1.05, 0], ['plank', 0.53, 0.68, 10]],
        sol4: [['cap', 1.06, 0.92, 0], ['plank', 0.36, 0.72, 20], ['plank', 0.55, 0.68, -20], ['plank', 0.53, 0.65, 0]] },
      { id: 'm4', name: 'Three Pipes', tip: 'Two plain pipes and a gilded one, and only so many planks.',
        drops: [['apple', 0.44], ['melon', 0.99]], lucky: [['apple', 0.16], ['melon', 0.16]], gates: [[0.10, 0.38, 'apple'], [0.60, 0.92, 'melon']], fixed: [], tools: { plank: 3, seesaw: 1, stake: 1 }, par: 4, four: [0.11, 1.01], wish: [[0.27, 0.84], [0.3, 1.1]],
        sol: [['plank', 0.22, 0.86, 65], ['plank', 0.99, 1.34, -20], ['plank', 0.15, 0.38, 35], ['seesaw', 0.57, 0.89, 0]],
        sol4: [['plank', 0.12, 0.33, 30], ['plank', 1.03, 1.16, -15], ['stake', 1.02, 0.27, 0], ['plank', 0.38, 0.94, -40], ['seesaw', 0.76, 0.36, 0]] },
      { id: 'm5', name: 'The Melon Cart', tip: 'Down the ramp, through the door, and then each to the far side.',
        drops: [['apple', 0.90], ['melon', 1.04]], gates: [[0.04, 0.36, 'melon', 'sell'], [0.84, 1.14, 'apple', 'sell']], fixed: [beam(1.17, 0.56, 0.79, 0.62), { t: 'trap', x: 0.54, y: 0.655, len: 0.225, dir: 1, tilt: -0.15 }, beam(0.525, 0.658, 0.38, 0.68)], zones: [[0, 0.2, 1.2, 0.6]], tools: { plank: 3, cap: 1, stake: 1 }, par: 4, four: [0.22, 1.06], wish: [[0.92, 0.52]],
        sol: [['cap', 0.33, 0.65, 0], ['stake', 0.84, 1.09, 0], ['plank', 0.57, 1.33, -10], ['plank', 0.44, 0.64, -20]],
        sol4: [['cap', 0.89, 1.06, 0], ['stake', 0.37, 1.17, 0], ['plank', 0.57, 1.32, -20], ['plank', 0.41, 0.65, -20]] },
    ],
  },
  {
    id: 'mill', name: 'The Millrace', blurb: 'Apples bob and pears go to the bottom. The water does half the sorting for you.', cost: 140000000, reward: 9300000, theme: 'mill', cook: ['pear', '#4f7fb8'],
    stretches: [
      { id: 'r1', name: 'Sink or Swim', tip: 'Apples float off over the weir. Pears sink and roll out along the bed.', tree: true,
        drops: [['pear', 0.50], ['apple', 0.64]], gates: [[0.04, 0.30, 'pear'], [0.62, 0.90, 'apple']],
        fixed: [beam(0.24, 0.45, 0.24, 0.74), beam(0.9, 0.70, 0.14, 0.925), beam(0.9, 0.70, 0.9, 0.615), beam(0.9, 0.70, 0.9, 0.95), { t: 'water', x0: 0.24, x1: 0.96, y0: 0.53, yb0: 0.895, yb1: 0.682, ux: 0.45, layer: 0.1 }], tools: { plank: 2 }, par: 1, four: [1.1, 1.22], wish: [[1.04, 0.79]],
        sol: [['plank', 1.13, 0.86, -65]],
        sol4: [['plank', 1.09, 1.36, -20]] },
      { id: 'r2', name: 'The Leat', tip: 'The pear must not get wet here: there is no way out of the leat along the bottom.',
        drops: [['pear', 0.50], ['apple', 0.70]], gates: [[0.04, 0.30, 'apple'], [0.86, 1.14, 'pear']],
        fixed: [beam(0.20, 0.80, 0.80, 0.80), beam(0.80, 0.80, 0.80, 0.66), beam(0.20, 0.80, 0.20, 0.745), { t: 'water', x0: 0.20, x1: 0.80, y0: 0.68, yb0: 0.79, yb1: 0.79, ux: -0.5, layer: 0.1 }], tools: { plank: 2, ice: 1 }, par: 1, four: [1.1, 0.7], wish: [[0.5, 0.39], [0.7, 0.5]],
        sol: [['ice', 0.52, 0.26, 40]],
        sol4: [['ice', 0.51, 0.31, 40]] },
      { id: 'r3', name: 'Mill Wheel', tip: 'The wheel never stops. Anything that lands on it goes where the paddles are going.',
        drops: [['apple', 0.40], ['pear', 0.80]], gates: [[0.08, 0.36, 'pear'], [0.84, 1.12, 'apple']], fixed: [{ t: 'wheel', x: 0.6, y: 0.8, w: 2.2, n: 4, len: 0.13 }], tools: { plank: 2, ice: 1, stake: 1 }, par: 2, four: [0.8, 0.57], wish: [[0.12, 1.01], [0.55, 1.24]],
        sol: [['ice', 0.80, 0.26, -30], ['plank', 0.47, 1.35, 25]],
        sol4: [['plank', 0.43, 0.36, 35], ['ice', 0.90, 1.11, 45]] },
      { id: 'r4', name: 'Headrace', tip: 'From the gilded pipe they fall in the pond. From the plain pipes they miss it. The baskets do not care which.',
        drops: [['pear', 0.12], ['apple', 1.04]], lucky: [['pear', 0.56], ['apple', 0.56]], gates: [[0.30, 0.58, 'pear'], [0.62, 0.88, 'apple']],
        fixed: [beam(0.24, 0.45, 0.24, 0.74), beam(0.9, 0.70, 0.14, 0.925), beam(0.9, 0.70, 0.9, 0.615), beam(0.9, 0.70, 0.9, 0.95), { t: 'water', x0: 0.24, x1: 0.96, y0: 0.53, yb0: 0.895, yb1: 0.682, ux: 0.45, layer: 0.1 }], tools: { plank: 3, ice: 1 }, par: 2, four: [0.11, 1.2], wish: [[0.99, 0.58]],
        sol: [['ice', 0.13, 1.07, 25], ['plank', 1.10, 1.36, -25]],
        sol4: [['ice', 0.12, 1.22, 30], ['plank', 1.09, 1.36, -25]] },
      { id: 'r5', name: 'Cider and Perry', tip: 'The perry barrel is at the bottom of the well. Only something that sinks will get there.',
        drops: [['pear', 0.30], ['apple', 0.60]], gates: [[0.44, 0.76, 'pear', 'sell'], [0.86, 1.14, 'apple', 'sell']],
        fixed: [stone(0.44, 0.86, 0.44, 1.40), stone(0.76, 0.86, 0.76, 1.40), { t: 'water', x0: 0.44, x1: 0.76, y0: 0.92, yb0: 1.62, yb1: 1.62, ux: 0, layer: 0 }], tools: { plank: 2, ice: 1, stake: 1 }, par: 2, four: [0.93, 0.48], wish: [[0.88, 0.99], [0.47, 0.8]],
        sol: [['plank', 0.67, 0.89, 35], ['stake', 0.28, 0.72, 0]],
        sol4: [['plank', 0.30, 0.49, -45], ['ice', 0.62, 0.24, 25], ['stake', 0.15, 1.07, 0], ['plank', 0.33, 0.34, 20]] },
    ],
  },
  {
    id: 'patch', name: 'Pumpkin Patch', blurb: 'The big ones. A pumpkin is heavy enough to open a trapdoor; a coconut is solid and bounces like a cannonball.', cost: 310000000, reward: 28000000, theme: 'dusk', cook: ['pumpkin', '#6a4a9a'],
    stretches: [
      { id: 'k1', name: 'Heavy Tread', tip: 'This trapdoor gives under a pumpkin. A coconut is light enough to roll across.', tree: true,
        drops: [['pumpkin', 0.92], ['coconut', 1.08]], gates: [[0.30, 0.60, 'coconut'], [0.84, 1.16, 'pumpkin']], fixed: [beam(1.17, 0.56, 0.79, 0.62), { t: 'trap', x: 0.54, y: 0.655, len: 0.225, dir: 1, tilt: -0.15, hold: 0.75 }, beam(0.525, 0.658, 0.38, 0.68)], zones: [[0, 0.2, 1.2, 0.6]], tools: { plank: 2 }, par: 1, four: [0.49, 0.99], wish: [[0.53, 1.19], [0.94, 0.53]],
        sol: [['plank', 0.13, 1.36, 35]],
        sol4: [['plank', 0.20, 0.77, 40]] },
      { id: 'k2', name: 'Pinwheels', tip: 'A <b>pinwheel</b> spins freely. Fruit that lands on one side of it is flicked off that side.',
        drops: [['coconut', 0.20], ['pumpkin', 1.0]], gates: [[0.42, 0.78, ['coconut', 'pumpkin']]], fixed: [{ t: 'pin', x: 0.6, y: 0.75 }], tools: { pin: 2, plank: 1 }, par: 2, four: [0.59, 1.03], wish: [[0.83, 0.37], [0.96, 0.55]],
        sol: [['pin', 1.02, 0.65, 0], ['pin', 0.18, 0.56, 0]],
        sol4: [['pin', 0.15, 0.24, 0], ['pin', 0.23, 0.77, 0], ['plank', 0.99, 0.68, -40]] },
      { id: 'k3', name: 'Thump', tip: 'Off the stone the coconut flies and the pumpkin just sits down.',
        drops: [['coconut', 0.60], ['pumpkin', 0.60]], gates: [[0.06, 0.36, 'coconut'], [0.84, 1.16, 'pumpkin']], fixed: [stone(0.44, 0.84, 0.76, 0.78)], zones: [[0, 0.2, 1.2, 0.6]], tools: { plank: 3, moss: 1 }, par: 1, four: [0.68, 1.16], wish: [[0.93, 1.22], [0.35, 0.87]],
        sol: [['plank', 0.42, 0.66, -25]],
        sol4: [['plank', 0.55, 0.69, 25], ['plank', 0.77, 1.36, 60], ['plank', 1.11, 0.75, -70]] },
      { id: 'k4', name: 'The Side Door', tip: 'The plain pipes drop straight in. The gilded one goes by way of the trapdoor.',
        drops: [['coconut', 0.21], ['pumpkin', 1.0]], lucky: [['coconut', 0.70], ['pumpkin', 0.70]], gates: [[0.06, 0.36, 'coconut'], [0.84, 1.16, 'pumpkin']], fixed: [beam(0.80, 0.50, 0.62, 0.53), { t: 'trap', x: 0.37, y: 0.565, len: 0.225, dir: 1, tilt: -0.15, hold: 0.75 }, beam(0.355, 0.568, 0.30, 0.575)], zones: [[0.3, 0.2, 0.9, 0.5]], tools: { plank: 2, cap: 1, moss: 1 }, par: 1, four: [0.5, 0.8], wish: [[0.84, 0.68], [0.43, 1.03]],
        sol: [['cap', 0.92, 1.34, 0]],
        sol4: [['cap', 0.57, 0.98, 0], ['plank', 0.74, 0.90, 65]] },
      { id: 'k5', name: 'Pumpkin Pie', tip: 'They have to change sides, and neither of them is light.',
        drops: [['coconut', 0.21], ['pumpkin', 1.0]], gates: [[0.06, 0.40, 'pumpkin', 'sell'], [0.84, 1.16, 'coconut', 'sell']], fixed: [stone(0.6, 0.9, 0.6, 1.40)], tools: { plank: 3, cap: 1, moss: 1, pin: 1 }, par: 2, four: [0.21, 0.64], wish: [[1.09, 1.17], [0.64, 0.55]],
        sol: [['cap', 1.06, 0.41, 0], ['plank', 0.29, 0.32, 30]],
        sol4: [['pin', 0.99, 0.35, 0], ['plank', 1.03, 0.31, -50], ['cap', 0.79, 0.66, 0], ['plank', 0.15, 0.79, 25]] },
    ],
  },
  {
    id: 'fair', name: 'The Harvest Fair', blurb: 'Three kinds at once, every trick on the hill, and three cooks waiting at the very bottom.', cost: 950000000, reward: 110000000, theme: 'fair', cook: ['orange', '#d8463a'],
    stretches: [
      { id: 'f1', name: 'The Sorting Ramp', tip: 'The slats take the plums, the trapdoor takes the melon and the orange rolls on.', tree: true,
        drops: [['plum', 0.08], ['orange', 0.20], ['melon', 0.34]], gates: [[0.06, 0.30, 'plum'], [0.44, 0.76, 'melon'], [0.90, 1.18, 'orange']],
        fixed: [slats(0.02, 0.44, 0.7094, 0.5616, [[0.22, 0.284], [0.384, 0.448], [0.548, 0.612]], 0.012), { t: 'trap', x: 0.9575, y: 0.634, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.972, 0.637, 1.07, 0.652)], zones: [[0, 0.2, 1.2, 0.62]], tools: { plank: 3 }, par: 1, four: [0.1, 1.02], wish: [[0.22, 0.85], [0.98, 1.2]],
        sol: [['plank', 0.42, 1.09, -60]],
        sol4: [['plank', 0.42, 0.97, 80]] },
      { id: 'f2', name: 'Change Places', tip: 'The plum is fine where it is. The other two are not.',
        drops: [['plum', 0.18], ['melon', 0.60], ['orange', 1.04]], gates: [[0.06, 0.30, 'plum'], [0.40, 0.68, 'orange'], [0.84, 1.16, 'melon']], fixed: [stake(0.18, 0.6), stake(0.12, 0.75), stake(0.24, 0.75)], tools: { plank: 3, cap: 1, stake: 1 }, par: 3, four: [0.6, 0.54], wish: [[0.85, 0.82]],
        sol: [['cap', 0.16, 0.53, 0], ['plank', 1.01, 0.27, -50], ['plank', 0.51, 0.46, -70]],
        sol4: [['stake', 1.03, 0.94, 0], ['plank', 1.11, 0.31, -50], ['plank', 0.20, 0.55, -20], ['cap', 0.59, 0.95, 0]] },
      { id: 'f3', name: 'All Roads', tip: 'Both ways in end up on the same ramp. Sort out what comes off it.',
        drops: [['plum', 0.18], ['orange', 0.50], ['melon', 0.80]], lucky: [['plum', 0.08], ['orange', 0.08], ['melon', 0.08]], gates: [[0.06, 0.30, 'plum'], [0.36, 0.68, 'melon'], [0.74, 0.98, 'orange']],
        fixed: [slats(0.02, 0.44, 0.7094, 0.5616, [[0.22, 0.284], [0.384, 0.448], [0.548, 0.612]], 0.012), { t: 'trap', x: 0.9575, y: 0.634, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.972, 0.637, 1.07, 0.652)], zones: [[0, 0.2, 1.2, 0.62]], tools: { plank: 3, cap: 1 }, par: 2, four: [1.08, 1.0], wish: [[0.39, 0.81]],
        sol: [['cap', 0.76, 1.28, 0], ['plank', 1.15, 0.76, -65]],
        sol4: [['cap', 0.80, 1.25, 0], ['plank', 1.17, 0.77, -70]] },
      { id: 'f4', name: 'Fairground', tip: 'Pinwheels, a springcap and three fruit that all want different things.',
        drops: [['plum', 0.18], ['melon', 0.52], ['orange', 0.86]], gates: [[0.06, 0.30, 'orange'], [0.44, 0.76, 'melon'], [0.90, 1.14, 'plum']], fixed: [{ t: 'pin', x: 0.52, y: 0.9 }, capAt(0.86, 1.2)], tools: { plank: 3, cap: 1, pin: 1, moss: 1 }, par: 2, four: [0.7, 0.62], wish: [[0.86, 0.9]],
        sol: [['moss', 0.91, 1.12, -55], ['plank', 0.12, 0.94, 30]],
        sol4: [['moss', 0.87, 0.49, -30], ['plank', 0.11, 0.91, 30]] },
      { id: 'f5', name: 'The Harvest Fair', tip: 'The last stretch. Three cooks, three kinds, and everything you know.',
        drops: [['orange', 0.86], ['melon', 1.0], ['plum', 1.12]], gates: [[0.06, 0.34, 'melon', 'sell'], [0.44, 0.72, 'plum', 'sell'], [0.86, 1.14, 'orange', 'sell']],
        fixed: [slats(1.18, 0.44, 0.4906, 0.5616, [[0.22, 0.284], [0.384, 0.448], [0.548, 0.612]], 0.012), { t: 'trap', x: 0.2425, y: 0.634, len: 0.225, dir: 1, tilt: -0.15 }, beam(0.228, 0.637, 0.13, 0.652)], zones: [[0, 0.2, 1.2, 0.62]], tools: { plank: 3, cap: 1, moss: 1, stake: 1 }, par: 2, four: [0.1, 1.03], wish: [[0.61, 1.13], [0.5, 0.94]],
        sol: [['plank', 0.18, 0.65, -55], ['stake', 0.58, 1.04, 0]],
        sol4: [['plank', 0.26, 0.65, 65], ['cap', 0.56, 0.99, 0]] },
    ],
  },
];

const STRETCHES = [];
(function () {
  const flat = a => a.reduce((o, p) => o.concat(Array.isArray(p) ? flat(p) : [p]), []);
  ORCHARDS.forEach((o, oi) => {
    o.idx = oi; o.first = STRETCHES.length;
    o.stretches.forEach((d, n) => {
      d.o = oi; d.n = n; d.idx = STRETCHES.length; d.label = (oi + 1) + '-' + (n + 1);
      const dr = L => L.map((q, i) => ({ k: q[0], x: q[1], t: q[2] != null ? q[2] : RULES.lead + i * RULES.gap, tree: !!d.tree }));
      d.drops = dr(d.drops); d.lucky = d.lucky ? dr(d.lucky) : null;
      d.gates = d.gates.map(q => ({ x0: q[0], x1: q[1], kinds: [].concat(q[2]), sell: q[3] === 'sell' })).sort((a, b) => a.x0 - b.x0);
      d.posts = []; for (const g of d.gates) for (const x of [g.x0, g.x1]) if (x > 0.02 && x < BOARD.w - 0.02 && d.posts.indexOf(x) < 0) d.posts.push(x);
      d.fixed = flat(d.fixed || []).map(p => p.deg != null ? Object.assign({}, p, { a: p.deg * DEG }) : p);
      d.zones = d.zones || []; d.wish = d.wish || []; d.four = d.four || null; d.wind = d.wind || 0; d.sol = d.sol || [];
      let n0 = 0; for (const k in d.tools) n0 += d.tools[k]; if (d.par == null) d.par = n0;
      d.kinds = []; for (const q of d.drops.concat(d.lucky || [])) if (d.kinds.indexOf(q.k) < 0) d.kinds.push(q.k);
      STRETCHES.push(d);
    });
    o.last = STRETCHES.length - 1; o.count = o.stretches.length;
    o.kinds = []; for (const d of o.stretches) for (const k of d.kinds) if (o.kinds.indexOf(k) < 0) o.kinds.push(k);
  });
})();
;(typeof window !== 'undefined' ? window : globalThis).__stage = ((typeof window !== 'undefined' ? window : globalThis).__stage || []).concat('levels.js loaded');
