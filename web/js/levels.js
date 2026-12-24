// Minifolk Windfall — the hill itself: eight orchards, each one continuous fall of five screens.
//
// An orchard starts at a tree and is built a screen at a time. Every screen ends in a hedge with gaps in it. While a
// screen is the bottom of its orchard, baskets hang in some of the gaps and each wants one kind of fruit. When the
// next screen is built the baskets move down to it and the gaps are just gaps: fruit that drops through one carries
// on falling. Under the gap where a basket used to hang there are usually thorns, so the fruit has to be sent down
// another way, and that means going back up the hill and changing something.
//
// A screen:
//   drops   (first screen of an orchard only) what the tree lets go: [kind, x, seconds]
//   holes   the gaps in its hedge, left to right: [x from, x to]. Three standard ones unless given
//   want    for each gap, the kind (or kinds) its basket takes while this is the bottom screen; null for no basket
//   fixed   what is already standing there (see data.js). thorn() is a thicket; plug(h) fills gap h of the screen above with
//           thorns; chute(h, dir, reach) is a moss chute under gap h that lets fruit out from rest at one end
//   zones   [x0, y0, x1, y1] nettle patches where no tool may be put
//   wind    a steady breeze across this screen, m/s
//   tools   this screen's own toolbox;  par  how few of them a thrifty builder leaves standing on it
//   four    where the four-leaf clover grows;  wish  where the wish clovers grow
//   sol     a layout for the whole orchard down to this screen that works: one list of [tool, x, y, degrees] a screen
//   sol4    { J, lay }: a layout for the first J screens that works and brushes this screen's four-leaf
'use strict';

const ORCHARDS = [
  {
    id: 'windfall', name: 'Windfall Orchard', blurb: 'Where it all starts: one tree, one kind of apple and a hillside to send it down.', cost: 0, reward: 180, theme: 'spring', cook: ['apple', '#d8463a'],
    stretches: [
      { id: 'w1', name: 'First Drop', tip: 'Drag the <b>plank</b> from the toolbox onto the outline, then press <b>Go</b>. The apple wants the basket.',
        drops: [['apple', 0.60]], want: [null, null, 'apple'], fixed: [],
        tools: { plank: 1 }, par: 1, four: [0.8, 0.76], wish: [[0.63, 1.22]],
        sol: [[['plank', 0.66, 1.32, 15]]],
        sol4: { J: 1, lay: [[['plank', 0.62, 0.73, 15]]] } },
      { id: 'w2', name: 'Second Thoughts', tip: 'The basket has moved down a stretch, and <b>thorns</b> have grown into the gap where it hung. <b>Scroll up</b> and send the apple down another gap.',
        want: [null, 'apple', null], fixed: [plug(1), plug(2), chute(0, 1)],
        tools: { plank: 1 }, par: 1, four: [0.61, 1.04], wish: [[0.38, 0.84]],
        sol: [[['plank', 0.62, 1.33, -20]], [['plank', 0.32, 1.15, 55]]],
        sol4: { J: 2, lay: [[['plank', 0.62, 1.33, -20]], [['plank', 0.36, 0.94, 10]]] } },
      { id: 'w3', name: 'Either Way', tip: 'Thorns in the old gap again. Two gaps are still open above, and each has a <b>moss chute</b> under it that lets the apple out at a set spot.',
        want: ['apple', null, null], fixed: [plug(1), chute(0, 1), chute(2, -1)],
        tools: { plank: 1, stake: 2 }, par: 1, four: [0.52, 0.78], wish: [[0.24, 0.6]],
        sol: [[['plank', 0.65, 1.29, -25]], [['plank', 0.51, 1.28, 35]], [['plank', 0.46, 0.53, -15]]],
        sol4: { J: 3, lay: [[['plank', 0.72, 1.28, -15]], [['plank', 0.51, 1.26, 0]], [['plank', 0.60, 0.77, -50], ['stake', 1.16, 0.64, 0], ['stake', 0.37, 0.56, 0]]] } },
      { id: 'w4', name: 'The Wall', tip: 'A wall down the middle. Which side the apple ends up on was decided higher up.',
        want: ['apple', null, null], fixed: [plug(0), chute(1, -1), chute(2, -1), stone(0.6, 0.55, 0.6, 1.40)],
        tools: { plank: 2 }, par: 1, four: [0.27, 1.16], wish: [[0.41, 0.91]],
        sol: [[['plank', 0.65, 1.29, -25]], [['plank', 0.49, 1.29, 40]], [['plank', 0.32, 0.46, 10]], [['plank', 0.46, 1.03, -20]]],
        sol4: { J: 4, lay: [[['plank', 0.65, 1.29, -25]], [['plank', 0.49, 1.29, 40]], [['plank', 0.32, 0.46, 10]], [['plank', 0.51, 1.06, -5]]] } },
      { id: 'w5', name: 'The Garden Path', tip: 'The cook at the foot of an orchard pays five times over.',
        want: [null, 'apple', null], fixed: [plug(0), plug(2), chute(1, 1), beam(1.2, 0.42, 0.45, 0.52), beam(0.0, 0.78, 0.75, 0.88)],
        tools: { plank: 1, stake: 2 }, par: 1, four: [0.89, 0.88], wish: [[0.22, 0.71]],
        sol: [[['plank', 0.65, 1.30, -25]], [['plank', 0.49, 1.29, 40]], [['plank', 0.31, 0.41, 10]], [['plank', 0.09, 1.14, 40], ['plank', 0.40, 0.69, 45]], [['plank', 0.89, 0.96, -25]]],
        sol4: { J: 5, lay: [[['plank', 0.65, 1.30, -25]], [['plank', 0.49, 1.29, 40]], [['plank', 0.31, 0.41, 10]], [['plank', 0.09, 1.14, 40], ['plank', 0.40, 0.69, 45]], [['plank', 0.89, 0.96, -25]]] } },
    ],
  },
  {
    id: 'plum', name: 'Plum Lane', blurb: 'Plums are small and slip through gaps an apple rolls over. Two kinds, two baskets.', cost: 6000, reward: 17000, theme: 'blossom', cook: ['plum', '#8a5ab0'],
    stretches: [
      { id: 'p1', name: 'Two by Two', tip: 'Two kinds now, one after the other. Each has to land in the basket with <b>its own picture</b> on.',
        drops: [['plum', 0.40], ['apple', 0.80]], want: ['apple', null, 'plum'], fixed: [],
        tools: { plank: 3 }, par: 2, four: [0.1, 1.15], wish: [[0.74, 0.42]],
        sol: [[['plank', 0.39, 0.50, 40], ['plank', 0.86, 0.43, -35]]],
        sol4: { J: 1, lay: [[['plank', 0.39, 0.50, 40], ['plank', 0.86, 0.43, -35], ['plank', 0.40, 1.06, -35]]] } },
      { id: 'p2', name: 'The Sieve', tip: 'A plum is 44 mm across and an apple 74. The gaps in the ramp know the difference.',
        want: [null, 'apple', 'plum'], fixed: [plug(0), chute(1, -1), chute(2, -1), slats(1.18, 0.58, 0.30, 0.70, [[0.24, 0.31], [0.44, 0.51]], 0.012)], zones: [[0, 0.3, 1.2, 0.5]],
        tools: { plank: 3 }, par: 2, four: [1.01, 0.85], wish: [[0.75, 0.58]],
        sol: [[['plank', 0.43, 0.53, 35], ['plank', 0.86, 0.43, -35], ['plank', 0.82, 0.98, 25]], [['plank', 0.67, 0.81, 15], ['plank', 0.18, 0.95, 35]]],
        sol4: { J: 2, lay: [[['plank', 0.45, 0.51, 35], ['plank', 0.85, 0.45, -35], ['plank', 0.79, 1.00, 35]], [['plank', 0.74, 0.75, 15], ['plank', 0.18, 0.95, 35]]] } },
      { id: 'p3', name: 'Springcap', tip: 'A <b>springcap</b> gives back nearly all of a bounce. Where the fruit lands on the dome decides which way it goes.',
        want: [null, null, ['apple', 'plum']], fixed: [plug(2), chute(0, 1), chute(1, 1), stone(0.86, 0.90, 0.86, 1.40)],
        tools: { cap: 2, plank: 1 }, par: 1, four: [0.73, 0.85], wish: [[0.79, 0.5]],
        sol: [[['plank', 0.43, 0.53, 35], ['plank', 0.88, 0.41, -30], ['plank', 0.82, 0.98, 25]], [['plank', 0.16, 0.54, 15], ['plank', 0.18, 0.95, 35]], [['plank', 0.81, 0.68, 45]]],
        sol4: { J: 3, lay: [[['plank', 0.46, 0.53, 40], ['plank', 0.88, 0.41, -30], ['plank', 0.82, 0.98, 25]], [['plank', 0.13, 0.56, 25], ['plank', 0.16, 0.93, 25]], [['plank', 0.76, 0.89, 25], ['cap', 1.09, 1.01, 0], ['cap', 1.10, 1.01, 0]]] } },
      { id: 'p4', name: 'Jam Today', tip: 'The ramp sorts them, and drops each one just short of its cook.',
        want: [null, 'plum', 'apple'], fixed: [plug(2), chute(0, 1), chute(1, 1), slats(0.30, 0.60, 1.10, 0.70, [[0.46, 0.53]], 0.012)], zones: [[0, 0.3, 1.2, 0.56]],
        tools: { plank: 3, cap: 1 }, par: 1, four: [0.68, 1.18], wish: [[0.42, 0.52]],
        sol: [[['plank', 0.43, 0.53, 35], ['plank', 0.88, 0.41, -30], ['plank', 0.82, 0.98, 25]], [['plank', 0.16, 0.54, 10], ['plank', 0.18, 0.95, 35]], [['cap', 0.81, 0.74, 0]], [['cap', 0.87, 0.68, 0]]],
        sol4: { J: 4, lay: [[['plank', 0.43, 0.53, 35], ['plank', 0.88, 0.41, -30], ['plank', 0.82, 0.98, 25]], [['plank', 0.16, 0.54, 10], ['plank', 0.18, 0.95, 35]], [['cap', 0.81, 0.74, 0]], [['cap', 0.87, 0.68, 0]]] } },
      { id: 'p5', name: 'Plum Duff', tip: 'One sieve, two cooks. The plums fall through a long way from where they are wanted.',
        want: ['apple', null, 'plum'], fixed: [plug(1), chute(0, 1), chute(2, -1), slats(1.0, 0.45, 0.46, 0.54, [[0.38, 0.45]], 0.012)], zones: [[0.3, 0.3, 1.1, 0.42]],
        tools: { plank: 3, cap: 1 }, par: 1, four: [1.01, 0.85], wish: [[0.8, 0.41]],
        sol: [[['plank', 0.43, 0.53, 35], ['plank', 0.88, 0.40, -30], ['plank', 0.82, 0.98, 25]], [['plank', 0.16, 0.54, 10], ['plank', 0.18, 0.95, 35]], [['cap', 0.81, 0.74, 0]], [['cap', 0.88, 0.74, 0]], [['plank', 0.63, 0.88, 15]]],
        sol4: { J: 5, lay: [[['plank', 0.43, 0.53, 35], ['plank', 0.88, 0.40, -30], ['plank', 0.82, 0.98, 25]], [['plank', 0.16, 0.54, 10], ['plank', 0.18, 0.95, 35]], [['cap', 0.81, 0.74, 0]], [['plank', 0.89, 0.73, 0]], [['cap', 0.60, 0.91, 0]]] } },
    ],
  },
  {
    id: 'nut', name: 'Nutwood', blurb: 'A walnut bounces like a marble. A tomato lands like a dropped pudding.', cost: 550000, reward: 180000, theme: 'autumn', cook: ['walnut', '#c8562a'],
    stretches: [
      { id: 'n1', name: 'Hard and Soft', tip: 'Same slab of stone, two different landings. Watch each one before you move anything.',
        drops: [['walnut', 0.30], ['tomato', 0.44]], want: ['tomato', null, 'walnut'], fixed: [stone(0.20, 0.70, 0.56, 0.78)], zones: [[0, 0.2, 1.2, 0.6]],
        tools: { plank: 3 }, par: 1, four: [1.01, 0.85], wish: [[0.7, 0.68]],
        sol: [[['plank', 0.46, 0.71, -50]]],
        sol4: { J: 1, lay: [[['plank', 0.46, 0.71, -35], ['plank', 0.75, 0.79, 25]]] } },
      { id: 'n2', name: 'Soft Landing', tip: '<b>Moss</b> kills a bounce dead. Whatever lands on it just rolls off the low end.',
        want: [null, 'tomato', 'walnut'], fixed: [plug(0), chute(1, -1), chute(2, -1), stone(1.0, 0.70, 0.66, 0.80)],
        tools: { moss: 1, plank: 2 }, par: 1, four: [0.42, 0.31], wish: [[0.42, 0.55], [0.79, 1.16]],
        sol: [[['plank', 1.09, 0.98, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.39, 1.06, 40]]],
        sol4: { J: 2, lay: [[['plank', 1.09, 0.98, 30], ['plank', 0.62, 0.93, 0]], [['plank', 0.39, 1.06, 40]]] } },
      { id: 'n3', name: 'Stone Steps', tip: 'The tomato plods down the steps. The walnut has other ideas.',
        want: [null, 'walnut', 'tomato'], fixed: [plug(1), plug(2), chute(0, 1), stone(0.30, 0.55, 0.56, 0.57), stone(0.56, 0.78, 0.80, 0.80), stone(0.80, 1.00, 1.04, 1.02)],
        tools: { plank: 2, moss: 1 }, par: 1, four: [0.96, 0.88], wish: [[0.7, 1.09]],
        sol: [[['plank', 1.09, 0.98, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.42, 1.07, 10]], [['plank', 0.35, 0.49, 45]]],
        sol4: { J: 3, lay: [[['plank', 1.09, 0.98, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.42, 1.07, 10]], [['plank', 0.35, 0.49, 45]]] } },
      { id: 'n4', name: 'Under the Slab', tip: 'The middle basket has a stone roof over it. Nothing falls into that one: it has to be rolled in from the side.',
        want: ['walnut', 'tomato', null], fixed: [plug(1), chute(0, 1), chute(2, -1), stone(0.46, 1.00, 0.74, 1.04)],
        tools: { plank: 2, moss: 1 }, par: 3, four: [0.38, 0.74], wish: [[0.82, 0.74]],
        sol: [[['plank', 1.09, 0.98, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.42, 1.07, 10]], [['plank', 0.38, 0.53, 25]], [['plank', 0.95, 0.74, -20], ['plank', 0.61, 0.75, 15], ['moss', 0.86, 1.25, -25]]],
        sol4: { J: 4, lay: [[['plank', 1.09, 0.98, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.42, 1.07, 10]], [['plank', 0.38, 0.53, 25]], [['plank', 0.95, 0.74, -20], ['plank', 0.61, 0.75, 15], ['moss', 0.86, 1.25, -25]]] } },
      { id: 'n5', name: 'The Nutcracker', tip: 'The walnut has to end up down the well, and it does not like to stay where it lands.',
        holes: [[0.06, 0.32], [0.50, 0.70], [0.88, 1.14]], want: [null, 'walnut', 'tomato'], fixed: [plug(0), plug(1), chute(2, -1), stone(0.50, 1.0, 0.50, 1.40), stone(0.70, 1.0, 0.70, 1.40)],
        tools: { plank: 2, moss: 1, stake: 1 }, par: 1, four: [0.77, 0.48], wish: [[0.75, 0.96]],
        sol: [[['plank', 1.05, 1.01, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.42, 1.07, 10]], [['plank', 0.38, 0.53, 25]], [['plank', 0.46, 1.04, 10], ['plank', 0.81, 1.06, 45], ['moss', 0.86, 1.25, -25]], [['stake', 0.85, 0.32, 0]]],
        sol4: { J: 5, lay: [[['plank', 1.05, 1.01, 30], ['plank', 0.62, 0.93, -5]], [['plank', 0.42, 1.07, 10]], [['plank', 0.38, 0.53, 25]], [['plank', 0.46, 1.04, 10], ['plank', 0.81, 1.06, 45], ['moss', 0.86, 1.25, -25]], [['stake', 0.85, 0.32, 0]]] } },
    ],
  },
  {
    id: 'ridge', name: 'Lantern Ridge', blurb: 'Up where the wind never quite stops. A lantern berry weighs less than a letter.', cost: 6000000, reward: 1100000, theme: 'breeze', cook: ['lantern', '#3f8a4a'],
    stretches: [
      { id: 'l1', name: 'A Stiff Breeze', tip: 'The sock on the post shows the wind. It carries a lantern berry a long way and an orange hardly at all.',
        drops: [['orange', 0.30], ['lantern', 0.44]], wind: 6, want: [null, null, ['orange', 'lantern']], fixed: [],
        tools: { plank: 2 }, par: 1, four: [1.11, 1.02], wish: [[0.97, 0.79], [0.57, 0.48]],
        sol: [[['plank', 0.38, 0.34, 25]]],
        sol4: { J: 1, lay: [[['plank', 0.39, 0.32, 20]]] } },
      { id: 'l2', name: 'Bellows', tip: 'The <b>bellows</b> blow. Light fruit goes with the draught; heavy fruit falls straight through it.',
        want: ['lantern', null, 'orange'], fixed: [plug(0), plug(2), chute(1, -1)],
        tools: { fan: 1, plank: 2 }, par: 2, four: [0.22, 1.05], wish: [[0.81, 1.02]],
        sol: [[['plank', 0.33, 1.32, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.51, 0.49, -175]]],
        sol4: { J: 2, lay: [[['plank', 0.33, 1.32, 0], ['plank', 0.49, 0.25, -30]], [['plank', 0.58, 0.80, -5], ['fan', 0.52, 0.47, -160], ['plank', 0.47, 0.86, 40]]] } },
      { id: 'l3', name: 'Crossing Over', tip: 'Both come down on the same side of the wall, and only one of them belongs there.',
        holes: [[0.06, 0.34], [0.86, 1.14]], want: ['orange', 'lantern'], fixed: [plug(0), chute(1, -1), chute(2, -1), stone(0.6, 0.85, 0.6, 1.40)],
        tools: { fan: 1, plank: 2, cap: 1 }, par: 2, four: [0.33, 1.16], wish: [[0.47, 0.88], [0.16, 0.92]],
        sol: [[['plank', 0.37, 1.30, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.38, 1.33, 140]], [['cap', 0.84, 0.79, 0], ['plank', 0.38, 0.34, 5]]],
        sol4: { J: 3, lay: [[['plank', 0.37, 1.30, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.38, 1.33, 140], ['plank', 0.78, 0.54, 55]], [['fan', 0.84, 0.81, 0], ['plank', 0.38, 0.34, 5]]] } },
      { id: 'l4', name: 'Windward', tip: 'The wind has turned round. What it used to help, it now hinders.',
        wind: -5, want: ['orange', 'lantern', null], fixed: [plug(1), chute(0, 1)],
        tools: { plank: 2, fan: 1 }, par: 2, four: [0.34, 1.19], wish: [[0.57, 0.55]],
        sol: [[['plank', 0.37, 1.30, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.40, 1.33, 135]], [['fan', 0.84, 0.79, 0], ['plank', 0.35, 0.37, -20]], [['fan', 0.26, 0.25, 15], ['plank', 0.40, 1.36, -10]]],
        sol4: { J: 4, lay: [[['plank', 0.37, 1.30, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.40, 1.33, 135]], [['fan', 0.84, 0.79, 0], ['plank', 0.35, 0.37, -20]], [['fan', 0.26, 0.25, 15], ['plank', 0.40, 1.36, -10]]] } },
      { id: 'l5', name: 'Kite Day', tip: 'Over the wall with the berry. The wind will help if you give it something to work with.',
        holes: [[0.06, 0.32], [0.47, 0.73], [0.90, 1.16]], wind: 4, want: [null, 'orange', 'lantern'], fixed: [plug(1), chute(0, 1), chute(2, -1), stone(0.87, 0.70, 0.87, 1.40)],
        tools: { fan: 1, plank: 2, cap: 1 }, par: 1, four: [1.09, 0.55], wish: [[0.66, 1.17]],
        sol: [[['plank', 0.37, 1.30, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.40, 1.33, 135]], [['fan', 0.84, 0.79, 0], ['plank', 0.35, 0.40, -35]], [['fan', 0.27, 0.24, 0], ['plank', 0.40, 1.36, -10]], [['fan', 0.36, 0.40, -5]]],
        sol4: { J: 5, lay: [[['plank', 0.39, 1.31, 0], ['plank', 0.51, 0.27, -30]], [['plank', 0.26, 0.94, -20], ['fan', 0.40, 1.33, 135]], [['fan', 0.84, 0.79, 0], ['plank', 0.35, 0.40, -35]], [['fan', 0.27, 0.24, 0], ['plank', 0.40, 1.36, -10]], [['fan', 0.36, 0.40, -5], ['cap', 0.68, 0.54, 0]]] } },
    ],
  },
  {
    id: 'melon', name: 'Melon Drop', blurb: 'A melon weighs more than a kilo. The trapdoor holds an apple and gives way under a melon.', cost: 35000000, reward: 4200000, theme: 'vine', cook: ['melon', '#d8463a'],
    stretches: [
      { id: 'm1', name: 'Heavy and Light', tip: 'The trapdoor is sprung. An apple rolls across it; a melon drops through.',
        drops: [['apple', 0.12], ['melon', 0.26]], want: [null, 'melon', 'apple'], fixed: [beam(0.03, 0.56, 0.41, 0.62), { t: 'trap', x: 0.66, y: 0.655, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.675, 0.658, 0.82, 0.68)], zones: [[0, 0.2, 1.2, 0.6]],
        tools: { plank: 3 }, par: 1, four: [0.22, 1.05], wish: [[0.34, 0.53]],
        sol: [[['plank', 0.29, 0.81, 40]]],
        sol4: { J: 1, lay: [[['plank', 0.15, 0.96, 50], ['plank', 0.57, 0.74, -30]]] } },
      { id: 'm2', name: 'See-saw', tip: 'A <b>see-saw</b> tips under whatever lands on it, so one tool can send two fruit two ways.',
        want: ['melon', null, 'apple'], fixed: [plug(1), chute(0, 1), chute(2, -1)],
        tools: { seesaw: 1, stake: 1, plank: 1 }, par: 2, four: [0.92, 1.05], wish: [[0.91, 0.81], [0.38, 0.72]],
        sol: [[['plank', 0.32, 0.82, 15]], [['seesaw', 0.44, 0.77, 0], ['stake', 0.79, 0.49, 0]]],
        sol4: { J: 2, lay: [[['plank', 0.33, 0.82, 15]], [['seesaw', 0.44, 0.77, 0], ['stake', 0.81, 0.48, 0]]] } },
      { id: 'm3', name: 'Through the Floor', tip: 'The trapdoor again. It still sorts them; the melon just comes down in the wrong place.',
        want: [null, 'melon', 'apple'], fixed: [plug(0), plug(2), chute(1, -1), beam(0.03, 0.56, 0.41, 0.62), { t: 'trap', x: 0.66, y: 0.655, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.675, 0.658, 0.82, 0.68)], zones: [[0, 0.3, 1.2, 0.6]],
        tools: { plank: 3, cap: 1 }, par: 2, four: [0.59, 1.04], wish: [[0.38, 0.52]],
        sol: [[['plank', 0.35, 0.82, 5]], [['seesaw', 0.24, 0.47, 0], ['stake', 0.83, 0.44, 0], ['plank', 0.29, 0.26, 65]], [['plank', 0.33, 1.15, 35], ['plank', 0.90, 0.74, 0]]],
        sol4: { J: 3, lay: [[['plank', 0.40, 0.83, 20]], [['seesaw', 0.21, 0.47, 0], ['stake', 0.82, 0.45, 0], ['plank', 0.29, 0.26, 65]], [['plank', 0.37, 1.09, 35], ['plank', 0.90, 0.74, 0], ['cap', 0.40, 1.11, 0]]] } },
      { id: 'm4', name: 'Meet in the Middle', tip: 'One cook for both, and a stone post between the two chutes.',
        want: [null, ['apple', 'melon'], null], fixed: [plug(1), chute(0, 1), chute(2, -1), stone(0.6, 0.55, 0.6, 0.95)],
        tools: { plank: 2, moss: 1, stake: 1 }, par: 2, four: [0.65, 1.03], wish: [[0.46, 0.46]],
        sol: [[['plank', 0.35, 0.81, 5]], [['seesaw', 0.23, 0.44, 0], ['stake', 0.83, 0.44, 0], ['plank', 0.29, 0.26, 65]], [['plank', 0.35, 1.19, 5], ['plank', 0.94, 0.72, 0]], [['moss', 0.25, 0.38, 25], ['plank', 0.87, 0.44, -70]]],
        sol4: { J: 4, lay: [[['plank', 0.35, 0.81, 5]], [['seesaw', 0.23, 0.44, 0], ['stake', 0.83, 0.44, 0], ['plank', 0.29, 0.26, 65]], [['plank', 0.35, 1.19, 5], ['plank', 0.94, 0.72, 0]], [['moss', 0.25, 0.38, 25], ['plank', 0.87, 0.44, -70]]] } },
      { id: 'm5', name: 'The Melon Cart', tip: 'Down the ramp and onto the door. One cook at the bottom takes both, and only one of them lands anywhere near.',
        want: [null, ['apple', 'melon'], null], fixed: [plug(1), chute(0, 1), chute(2, -1), beam(0.86, 0.50, 0.67, 0.53), { t: 'trap', x: 0.42, y: 0.565, len: 0.225, dir: 1, tilt: -0.15 }, beam(0.405, 0.568, 0.30, 0.58)], zones: [[0.25, 0.3, 0.9, 0.52]],
        tools: { plank: 3, cap: 1, stake: 1 }, par: 1, four: [0.22, 1.05], wish: [[0.5, 1.11]],
        sol: [[['plank', 0.35, 0.81, 5]], [['seesaw', 0.23, 0.44, 0], ['stake', 0.83, 0.44, 0], ['plank', 0.29, 0.26, 65]], [['plank', 0.39, 1.16, 5], ['plank', 0.94, 0.72, 0]], [['moss', 0.25, 0.37, 15], ['plank', 0.85, 0.44, -70], ['plank', 0.67, 1.03, 10]], [['plank', 0.18, 0.75, 35]]],
        sol4: { J: 5, lay: [[['plank', 0.38, 0.80, 5]], [['seesaw', 0.23, 0.44, 0], ['stake', 0.83, 0.44, 0], ['plank', 0.29, 0.26, 65]], [['plank', 0.39, 1.16, 5], ['plank', 0.94, 0.72, 0]], [['moss', 0.22, 0.41, 10], ['plank', 0.84, 0.43, -70], ['plank', 0.67, 1.03, 15]], [['plank', 0.18, 1.00, 35]]] } },
    ],
  },
  {
    id: 'mill', name: 'The Millrace', blurb: 'Apples bob and pears go to the bottom. The water does half the sorting for you.', cost: 140000000, reward: 9300000, theme: 'mill', cook: ['pear', '#4f7fb8'],
    stretches: [
      { id: 'r1', name: 'Sink or Swim', tip: 'Apples float off over the weir. Pears sink and roll out along the bed.',
        drops: [['pear', 0.50], ['apple', 0.64]], holes: [[0.04, 0.30], [0.62, 0.90], [0.94, 1.16]], want: ['pear', 'apple', null],
        fixed: [beam(0.24, 0.45, 0.24, 0.74), beam(0.9, 0.70, 0.14, 0.925), beam(0.9, 0.70, 0.9, 0.615), beam(0.9, 0.70, 0.9, 0.95), { t: 'water', x0: 0.24, x1: 0.96, y0: 0.53, yb0: 0.895, yb1: 0.682, ux: 0.45, layer: 0.1 }],
        tools: { plank: 3 }, par: 2, four: [0.16, 0.5], wish: [[0.37, 0.48]],
        sol: [[['plank', 0.54, 0.46, -20], ['plank', 1.07, 1.11, -50]]],
        sol4: { J: 1, lay: [[['plank', 0.42, 0.38, -25], ['plank', 1.12, 1.15, -50], ['plank', 0.46, 0.61, -40]]] } },
      { id: 'r2', name: 'Change Sides', tip: 'A wall between them, and each one is on the wrong side of it. An <b>ice plank</b> grips nothing: fruit slides off it faster than it would roll.',
        want: ['apple', null, 'pear'], fixed: [plug(1), chute(0, 1), chute(2, -1), stone(0.6, 0.72, 0.6, 1.40)],
        tools: { plank: 2, ice: 1, stake: 1 }, par: 3, four: [0.35, 1.09], wish: [[1.01, 0.92], [0.69, 0.51]],
        sol: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.84, 0.44, -40], ['plank', 0.39, 0.37, 40], ['stake', 0.38, 1.09, 0]]],
        sol4: { J: 2, lay: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.83, 0.43, -30], ['plank', 0.39, 0.37, 40], ['stake', 0.40, 1.14, 0]]] } },
      { id: 'r3', name: 'The Culvert', tip: 'The cook is under a stone roof. Nothing drops in from above: it has to come in from the side.',
        want: [null, ['pear', 'apple'], null], fixed: [plug(1), plug(2), chute(0, 1), stone(0.44, 1.05, 0.78, 1.07)],
        tools: { plank: 2, ice: 1, stake: 1 }, par: 1, four: [0.38, 1.11], wish: [[0.38, 0.46]],
        sol: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.84, 0.44, -40], ['plank', 0.32, 0.48, -25]], [['ice', 0.38, 1.20, 55]]],
        sol4: { J: 3, lay: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.84, 0.44, -40], ['plank', 0.32, 0.48, -25]], [['ice', 0.38, 1.20, 55]]] } },
      { id: 'r4', name: 'Headrace', tip: 'Into the pond with both of them. One comes out at each end; one of them is a basket short.',
        want: ['pear', 'apple', null],
        fixed: [plug(0), plug(1), chute(2, -1), beam(0.24, 0.45, 0.24, 0.74), beam(0.9, 0.70, 0.14, 0.925), beam(0.9, 0.70, 0.9, 0.615), beam(0.9, 0.70, 0.9, 0.95), { t: 'water', x0: 0.24, x1: 0.96, y0: 0.53, yb0: 0.895, yb1: 0.682, ux: 0.45, layer: 0.1 }],
        tools: { plank: 3, ice: 1 }, par: 1, four: [1.02, 0.71], wish: [[1.06, 0.94]],
        sol: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.80, 0.44, -35], ['plank', 0.31, 0.50, -40]], [['ice', 0.41, 0.81, 45]], [['ice', 1.08, 1.08, -40]]],
        sol4: { J: 4, lay: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.80, 0.44, -35], ['plank', 0.31, 0.50, -40]], [['ice', 0.41, 0.81, 45]], [['ice', 1.08, 1.08, -40]]] } },
      { id: 'r5', name: 'Cider and Perry', tip: 'The perry barrel is at the bottom of the well. Only something that sinks will get there.',
        holes: [[0.06, 0.32], [0.44, 0.76], [0.88, 1.14]], want: [null, 'pear', 'apple'],
        fixed: [plug(1), chute(0, 1), chute(2, -1), stone(0.44, 0.86, 0.44, 1.40), stone(0.76, 0.86, 0.76, 1.40), { t: 'water', x0: 0.44, x1: 0.76, y0: 0.92, yb0: 1.62, yb1: 1.62, ux: 0, layer: 0 }],
        tools: { plank: 2, ice: 1, stake: 1 }, par: 2, four: [0.52, 0.8], wish: [[1.1, 1.2], [0.82, 0.81]],
        sol: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.80, 0.44, -35], ['plank', 0.31, 0.50, -40]], [['ice', 0.41, 0.81, 45]], [], [['stake', 0.83, 1.12, 0], ['plank', 0.29, 0.80, 10]]],
        sol4: { J: 5, lay: [[['plank', 0.54, 0.45, -35], ['plank', 0.57, 0.73, 25], ['plank', 0.68, 0.39, 30]], [['ice', 0.80, 0.44, -35], ['plank', 0.31, 0.50, -40]], [['ice', 0.41, 0.81, 45]], [], [['stake', 0.83, 1.12, 0], ['plank', 0.29, 0.80, 10]]] } },
    ],
  },
  {
    id: 'patch', name: 'Pumpkin Patch', blurb: 'The big ones. A pumpkin is heavy enough to open a trapdoor; a coconut is solid and bounces like a cannonball.', cost: 230000000, reward: 28000000, theme: 'dusk', cook: ['pumpkin', '#6a4a9a'],
    stretches: [
      { id: 'k1', name: 'Heavy Tread', tip: 'This trapdoor gives under a pumpkin. A coconut is light enough to roll across.',
        drops: [['pumpkin', 0.92], ['coconut', 1.08]], want: [null, 'coconut', 'pumpkin'], fixed: [beam(1.17, 0.56, 0.79, 0.62), { t: 'trap', x: 0.54, y: 0.655, len: 0.225, dir: 1, tilt: -0.15, hold: 0.75 }, beam(0.525, 0.658, 0.38, 0.68)], zones: [[0, 0.2, 1.2, 0.6]],
        tools: { plank: 3 }, par: 1, four: [0.22, 1.05], wish: [[1.06, 0.46]],
        sol: [[['plank', 0.24, 0.82, 70]]],
        sol4: { J: 1, lay: [[['plank', 0.16, 1.32, 80], ['plank', 0.07, 1.15, -60]]] } },
      { id: 'k2', name: 'Pinwheels', tip: 'A <b>pinwheel</b> spins freely. Fruit that lands on one side of it is flicked off that side.',
        want: ['pumpkin', null, 'coconut'], fixed: [plug(0), plug(2), chute(1, -1), { t: 'pin', x: 0.6, y: 0.75 }],
        tools: { pin: 2, plank: 2 }, par: 1, four: [1.1, 1.17], wish: [[0.27, 1.1]],
        sol: [[['plank', 0.24, 0.81, 60], ['plank', 1.03, 1.34, -20], ['plank', 0.98, 0.98, -35]], [['plank', 0.48, 1.13, 25]]],
        sol4: { J: 2, lay: [[['plank', 0.24, 0.81, 60], ['plank', 1.03, 1.34, -20], ['plank', 0.98, 0.98, -35]], [['plank', 0.48, 1.13, 25], ['plank', 0.95, 1.36, 75]]] } },
      { id: 'k3', name: 'Thump', tip: 'Off the stone the coconut flies and the pumpkin just sits down.',
        want: ['coconut', null, 'pumpkin'], fixed: [plug(0), plug(1), chute(2, -1), stone(0.90, 0.78, 0.56, 0.84)],
        tools: { plank: 3, moss: 1 }, par: 1, four: [0.8, 0.45], wish: [[0.67, 0.65]],
        sol: [[['plank', 0.24, 0.81, 60], ['plank', 1.03, 1.34, -20], ['plank', 0.95, 1.01, -35]], [['plank', 0.44, 0.66, 25]], [['plank', 0.64, 0.57, -45]]],
        sol4: { J: 3, lay: [[['plank', 0.24, 0.81, 60], ['plank', 1.03, 1.34, -20], ['plank', 0.95, 1.01, -35]], [['plank', 0.44, 0.66, 25]], [['plank', 0.64, 0.57, -45]]] } },
      { id: 'k4', name: 'The Side Door', tip: 'Along the beam and onto the door. It lets one of them through, and neither ends up where it is wanted.',
        want: [null, 'coconut', 'pumpkin'], fixed: [plug(0), plug(2), chute(1, 1), beam(0.97, 0.47, 0.62, 0.53), { t: 'trap', x: 0.37, y: 0.565, len: 0.225, dir: 1, tilt: -0.15, hold: 0.75 }, beam(0.355, 0.568, 0.30, 0.575)], zones: [[0.3, 0.35, 1.0, 0.62]],
        tools: { plank: 3, moss: 1 }, par: 2, four: [0.98, 1.02], wish: [[0.8, 1.13]],
        sol: [[['plank', 0.21, 0.79, 60], ['plank', 1.03, 1.34, -20], ['plank', 0.91, 0.97, -45]], [['plank', 0.41, 0.61, 10]], [['moss', 0.36, 1.23, 35]], [['plank', 0.80, 1.26, 0], ['plank', 0.14, 0.66, 35]]],
        sol4: { J: 4, lay: [[['plank', 0.21, 0.79, 60], ['plank', 1.03, 1.34, -20], ['plank', 0.91, 0.97, -45]], [['plank', 0.41, 0.61, 10]], [['moss', 0.36, 1.23, 35]], [['plank', 0.80, 1.26, 0], ['plank', 0.14, 0.66, 35], ['plank', 0.64, 0.80, 40]]] } },
      { id: 'k5', name: 'Pumpkin Pie', tip: 'They have to change sides, and neither of them is light.',
        holes: [[0.06, 0.40], [0.80, 1.14]], want: ['pumpkin', 'coconut'], fixed: [plug(1), chute(0, 1), chute(2, -1), stone(0.6, 0.9, 0.6, 1.40)],
        tools: { plank: 3, cap: 1, moss: 1, pin: 1 }, par: 1, four: [0.48, 0.83], wish: [[0.83, 0.43]],
        sol: [[['plank', 0.17, 0.82, 55], ['plank', 1.03, 1.34, -20], ['plank', 0.91, 0.97, -45]], [['plank', 0.41, 0.61, 10]], [['plank', 0.36, 1.23, 15]], [['plank', 0.81, 1.30, 0], ['plank', 0.14, 0.66, 25]], [['pin', 0.80, 0.50, 0]]],
        sol4: { J: 5, lay: [[['plank', 0.17, 0.82, 55], ['plank', 1.03, 1.34, -20], ['plank', 0.91, 0.97, -45]], [['plank', 0.41, 0.61, 10]], [['plank', 0.36, 1.23, 15]], [['plank', 0.81, 1.30, 0], ['plank', 0.14, 0.66, 25]], [['pin', 0.80, 0.50, 0]]] } },
    ],
  },
  {
    id: 'fair', name: 'The Harvest Fair', blurb: 'Three kinds at once, every trick on the hill, and three cooks waiting at the very bottom.', cost: 640000000, reward: 110000000, theme: 'fair', cook: ['orange', '#d8463a'],
    stretches: [
      { id: 'f1', name: 'The Sorting Ramp', tip: 'The slats take the plums, the trapdoor takes the melon and the orange rolls on.',
        drops: [['plum', 0.08], ['orange', 0.20], ['melon', 0.34]], want: ['plum', 'melon', 'orange'],
        fixed: [slats(0.02, 0.44, 0.7094, 0.5616, [[0.22, 0.284], [0.384, 0.448], [0.548, 0.612]], 0.012), { t: 'trap', x: 0.9575, y: 0.634, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.972, 0.637, 1.07, 0.652)], zones: [[0, 0.2, 1.2, 0.62]],
        tools: { plank: 3 }, par: 1, four: [0.11, 1.14], wish: [[0.4, 0.44]],
        sol: [[['plank', 0.40, 1.08, -60]]],
        sol4: { J: 1, lay: [[['plank', 0.37, 1.07, -30]]] } },
      { id: 'f2', name: 'Change Places', tip: 'Three baskets, three kinds, and thorns in one of the gaps: somebody has to share on the way down.',
        want: ['plum', 'orange', 'melon'], fixed: [plug(1), chute(0, 1), chute(2, -1), stake(0.18, 0.6), stake(0.12, 0.75), stake(0.24, 0.75)],
        tools: { plank: 3, cap: 1, stake: 1 }, par: 2, four: [0.17, 0.45], wish: [[0.77, 1.1], [0.61, 0.84]],
        sol: [[['plank', 0.40, 1.08, -60], ['plank', 0.66, 0.88, -30]], [['plank', 0.88, 0.36, -10], ['cap', 0.37, 0.91, 0]]],
        sol4: { J: 2, lay: [[['plank', 0.42, 0.97, -60], ['plank', 0.71, 0.78, -20], ['plank', 0.54, 1.11, 40]], [['plank', 0.89, 0.37, -5], ['cap', 0.38, 0.80, 0], ['stake', 0.84, 0.31, 0]]] } },
      { id: 'f3', name: 'Fairground', tip: 'All three come out of the same chute. Only one of them is heavy enough to tip a see-saw.',
        want: [['plum', 'orange'], 'melon', null], fixed: [plug(0), plug(2), chute(1, -1)],
        tools: { seesaw: 1, plank: 2, stake: 1 }, par: 2, four: [0.41, 1.1], wish: [[0.41, 0.72]],
        sol: [[['plank', 0.43, 1.08, -60], ['plank', 0.69, 0.86, -25]], [['plank', 0.88, 0.35, -20], ['plank', 0.37, 1.22, 55]], [['plank', 0.39, 1.33, -35], ['stake', 0.31, 1.22, 0]]],
        sol4: { J: 3, lay: [[['plank', 0.43, 1.08, -60], ['plank', 0.69, 0.86, -25]], [['plank', 0.88, 0.35, -20], ['plank', 0.37, 1.22, 55]], [['plank', 0.39, 1.33, -35], ['stake', 0.31, 1.22, 0]]] } },
      { id: 'f4', name: 'Two to a Basket', tip: 'The melon and the orange finish up together. Getting them there is another matter.',
        want: [null, ['orange', 'melon'], 'plum'], fixed: [plug(1), chute(0, 1), chute(2, -1)],
        tools: { plank: 3, moss: 1 }, par: 3, four: [0.41, 0.83], wish: [[0.78, 1.02]],
        sol: [[['plank', 0.43, 1.08, -60], ['plank', 0.69, 0.86, -25]], [['plank', 0.88, 0.35, -20], ['plank', 0.37, 1.22, 55]], [['plank', 0.39, 1.36, -40], ['stake', 0.14, 1.28, 0]], [['moss', 0.38, 0.86, 35], ['plank', 0.35, 0.69, 35], ['plank', 0.87, 0.96, -80]]],
        sol4: { J: 4, lay: [[['plank', 0.43, 1.08, -60], ['plank', 0.68, 0.83, -25]], [['plank', 0.88, 0.35, -20], ['plank', 0.36, 1.22, 55], ['cap', 0.84, 0.24, 0]], [['plank', 0.37, 1.32, -40], ['stake', 0.14, 1.28, 0]], [['moss', 0.38, 0.86, 35], ['plank', 0.31, 0.78, 35], ['plank', 0.87, 0.98, -75]]] } },
      { id: 'f5', name: 'The Harvest Fair', tip: 'The last stretch. Three cooks, three kinds, and everything you know.',
        want: [null, ['plum', 'melon'], 'orange'],
        fixed: [plug(1), plug(2), chute(0, 1), slats(0.02, 0.44, 0.7094, 0.5616, [[0.22, 0.284], [0.384, 0.448], [0.548, 0.612]], 0.012), { t: 'trap', x: 0.9575, y: 0.634, len: 0.225, dir: -1, tilt: -0.15 }, beam(0.972, 0.637, 1.07, 0.652)], zones: [[0, 0.35, 1.2, 0.62]],
        tools: { plank: 3, cap: 1, moss: 1, stake: 1 }, par: 1, four: [0.52, 0.48], wish: [[0.32, 1.02]],
        sol: [[['plank', 0.43, 1.08, -60], ['plank', 0.72, 0.82, -35]], [['cap', 0.88, 0.35, 0], ['plank', 0.37, 1.22, 55]], [['plank', 0.39, 1.36, -40], ['stake', 0.14, 1.28, 0]], [['moss', 0.38, 0.86, 35], ['plank', 0.45, 0.68, 25], ['plank', 0.87, 0.96, -65], ['plank', 0.43, 0.46, -70]], [['moss', 0.36, 1.11, 15]]],
        sol4: { J: 5, lay: [[['plank', 0.43, 1.08, -60], ['plank', 0.72, 0.82, -35]], [['cap', 0.88, 0.35, 0], ['plank', 0.37, 1.22, 55]], [['plank', 0.39, 1.36, -40], ['stake', 0.14, 1.28, 0]], [['moss', 0.38, 0.86, 35], ['plank', 0.45, 0.68, 25], ['plank', 0.87, 0.96, -65], ['plank', 0.43, 0.46, -70]], [['moss', 0.36, 1.11, 15]]] } },
    ],
  },
];

const STRETCHES = [];
(function () {
  const flat = a => a.reduce((o, p) => o.concat(Array.isArray(p) ? flat(p) : [p]), []);
  const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  ORCHARDS.forEach((o, oi) => {
    o.idx = oi; o.first = STRETCHES.length; o.count = o.stretches.length;
    o.drops = o.stretches[0].drops.map((q, i) => ({ k: q[0], x: q[1], t: q[2] != null ? q[2] : RULES.lead + i * RULES.gap }));
    o.kinds = o.drops.map(q => q.k).filter((k, i, a) => a.indexOf(k) === i);
    // the way out of a chute is just wide enough for the biggest thing this orchard grows
    const rmax = Math.max.apply(null, o.kinds.map(k => PROD[k].r)), rmin = Math.min.apply(null, o.kinds.map(k => PROD[k].r)), slot = 2 * rmax + 0.035;
    o.stretches.forEach((d, n) => {
      d.o = oi; d.n = n; d.idx = STRETCHES.length; d.label = (oi + 1) + '-' + (n + 1); d.tree = n === 0;
      const prev = n ? o.stretches[n - 1] : null;
      d.holes = (d.holes || HOLES3).map(q => ({ x0: q[0], x1: q[1] }));
      d.gates = d.holes.map((h, i) => ({ x0: h.x0, x1: h.x1, kinds: d.want && d.want[i] ? [].concat(d.want[i]) : [], sell: n === o.count - 1 }));
      d.posts = []; for (const g of d.gates) for (const x of [g.x0, g.x1]) if (x > 0.02 && x < BOARD.w - 0.02 && d.posts.indexOf(x) < 0) d.posts.push(x);
      d.plugs = []; d.thorns = []; d.outs = []; const fixed = [];
      d.moss = []; const spans = []; d.spans = spans;
      for (const p of flat(d.fixed || [])) {
        if (p.t === 'plug') d.plugs.push(p.h);
        else if (p.t === 'chute') {
          // The ledge starts under the gap and runs on under the hedge beside it, so nothing can fall straight through
          // from above; there is headroom under the hedge for the biggest fruit that grows here. The last of the ledge
          // and the mouth below it are deep moss: everything creeps off the lip and drops from rest, close by the lip.
          const h = prev.holes[p.h], dir = p.dir, xa = dir > 0 ? h.x0 : h.x1, far = dir > 0 ? h.x1 : h.x0, slope = 0.3;
          const lip = +(far + dir * (0.012 + p.reach)).toFixed(4), xe = +(lip + dir * slot).toFixed(4);
          const y0 = +Math.max(0.07, 2 * rmax + 0.04 - slope * Math.abs(far - xa)).toFixed(3), y1 = +(y0 + slope * Math.abs(lip - xa)).toFixed(3), yb = +(y1 + 0.1).toFixed(3);
          fixed.push(beam(xa, y0, lip, y1, 'moss', 0.011), beam(xa, -0.03, xa, y0, 'moss', 0.011), beam(xe, -0.03, xe, yb, 'moss', 0.011), beam(lip, y1, lip, yb, 'moss', 0.011), beam(far, -0.025, xe, -0.025, 'wood', 0.009));
          d.moss.push({ x0: Math.min(lip - dir * 0.04, xe), x1: Math.max(lip - dir * 0.04, xe), y0: y1 - 0.11 - 2 * rmax, y1: yb + 0.02, c: 50, lip, xe, dir, yl: y1, yb });
          if (xe < 0.03 || xe > BOARD.w - 0.03) console.warn(d.id + ': the chute under gap ' + p.h + ' runs into the wall');
          // a chute that runs on under the next gap along would catch what comes down that one; and two chutes must not meet
          prev.holes.forEach((q, i2) => { if (i2 !== p.h && !flat(d.fixed || []).some(z => z.t === 'plug' && z.h === i2) && Math.min(Math.max(far, xe) + 0.011, q.x1) - Math.max(Math.min(far, xe) - 0.011, q.x0) > 0.001) console.warn(d.id + ': the chute under gap ' + p.h + ' runs under open gap ' + i2); });
          for (const c of spans) if (Math.min(Math.max(xa, xe), c[1]) - Math.max(Math.min(xa, xe), c[0]) > -0.02) console.warn(d.id + ': two chutes meet');
          spans.push([Math.min(xa, xe), Math.max(xa, xe)]); d.spans = spans;
          d.outs.push({ h: p.h, x: +(lip + dir * (0.011 + rmin)).toFixed(3), x2: +(lip + dir * (0.011 + rmax)).toFixed(3), y: yb });
        }
        else if (p.t === 'thorn') d.thorns.push({ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1 });
        else fixed.push(p.deg != null ? Object.assign({}, p, { a: p.deg * DEG }) : p);
      }
      d.fixed = fixed; d.zones = d.zones || []; d.wish = d.wish || []; d.four = d.four || null; d.wind = d.wind || 0;
      d.sol = d.sol && d.sol.length ? d.sol : null; d.sol4 = d.sol4 || null;
      let n0 = 0; for (const k in d.tools) n0 += d.tools[k]; if (d.par == null) d.par = n0; d.box = n0;
      // hints, a piece at a time: first what has to change higher up, then what is new, then the rest from the bottom up
      d.hint = [];
      if (d.sol) {
        const ps = prev && prev.sol ? prev.sol : [], done = new Set();
        // (a sixth entry, 'out', marks a piece of the answer before that has to be taken away)
        for (let s = 0; s < n; s++) (ps[s] || []).forEach(q => { if (!(d.sol[s] || []).some(p => same(p, q))) d.hint.push([s].concat(q, ['out'])); });
        for (let s = 0; s < n; s++) (d.sol[s] || []).forEach((q, k) => { if (!(ps[s] || []).some(p => same(p, q))) { d.hint.push([s].concat(q)); done.add(s + ':' + k); } });
        (d.sol[n] || []).forEach(q => d.hint.push([n].concat(q)));
        for (let s = n - 1; s >= 0; s--) (d.sol[s] || []).forEach((q, k) => { if (!done.has(s + ':' + k)) d.hint.push([s].concat(q)); });
      }
      STRETCHES.push(d);
    });
    o.last = STRETCHES.length - 1;
    // thrifty means no more tools on a stretch than the answers ever leave there, at whatever stage
    o.stretches.forEach((d, n) => { for (const q of o.stretches) if (q.sol && q.sol[n]) d.par = Math.max(d.par, q.sol[n].length); });
  });
})();
;(typeof window !== 'undefined' ? window : globalThis).__stage = ((typeof window !== 'undefined' ? window : globalThis).__stage || []).concat('levels.js loaded');
