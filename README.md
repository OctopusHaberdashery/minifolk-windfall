# Minifolk Windfall

**[▶ Play in your browser](https://octopushaberdashery.github.io/minifolk-windfall/)** (installs to an iPhone home screen: open it in Safari, tap Share, then Add to Home Screen)

<img src="pwa/icon-512.png" width="128" alt="Minifolk Windfall icon">

*Build the hill. Send the fruit. Get lucky.* A cosy falling-fruit puzzle for iPhone, set in the same world as Minifolk
Meadows and Minifolk Market Run.

Each orchard is **one continuous fall**, from its tree at the top to its cooks at the bottom, and you build it a
stretch at a time. Fruit hangs at the top, baskets wait at the foot of whatever you have built so far, and you have a
few planks, stakes and springcaps to get every kind into the basket with its picture on it. Place them, press **Go**,
watch what happens, move something, press Go again. You never touch the fruit in flight.

Then the orchard grows. A new stretch is added underneath, the baskets move down to it, and **thorns grow up into the
gap where a basket used to hang**. So the fruit has to leave the stretch above by a different gap, which means
scrolling back up the hill and changing something you built before, and then it has to be got to the new baskets,
which means building on at the bottom. Every stage after an orchard's first asks for both.

Under each open gap in a hedge is a **moss chute**: the fruit lands on it, rolls to the deep moss at its mouth, sinks
through and drops out from rest. Which gap the fruit came through decides where it starts the stretch below, and
nothing else about its journey does, so a stretch you have got working stays working until you choose to change
which gap feeds it.

When an orchard works, the Minifolk at the top keep shaking fruit loose and it runs the whole fall, paying coins at
every hedge it drops through and most of all at the cooks. When a batch is sold, the next orchard's tree shakes.

What sorts the fruit is physics, and it is the real thing: an apple weighs 176 g and floats, a pear sinks, a walnut
springs off stone where a tomato just sits down, a lantern berry weighs 9 g and goes wherever the wind does, and a
melon is heavy enough to open a sprung trapdoor that an apple rolls straight across. Nothing is scripted. The same
layout always does the same thing.

There is no way to lose and no clock. A layout that fails costs nothing; the dotted line shows where the fruit went.

## The game

- **Eight orchards of five stretches**, each orchard one scrolling level 8 m tall. Windfall Orchard teaches planks
  and thorns, Plum Lane brings a second fruit that needs its own way down, and after that come springy walnuts, a
  windy ridge, melons and trapdoors, a millrace where apples float and pears sink, pumpkins and coconuts, and the
  Harvest Fair with three kinds at once.
- **Scroll the hill** with a finger, or with the strip at the side. Every stretch keeps its own toolbox; the one on
  show belongs to the stretch in the middle of the screen. **Go** starts the run from the highest thing you changed.
- **Eight tools** on a 1 cm grid, turning in 5° steps: planks, moss and ice planks, stakes, springcaps, a see-saw,
  a pinwheel and bellows.
- **Fixed machinery does the sorting, you do the routing.** Slatted ramps let small fruit through, trapdoors open
  under heavy fruit, ponds float one kind and sink another, the wind carries the light ones.
- **Three ribbons a stretch**: built, few tools left standing on it, and its hidden **four-leaf clover** brushed on a
  run that works. Every ribbon adds 2% to every coin.
- **Luck** is a number that only ever goes up: +1 for each four-leaf clover and each charm from the Shed. It weights
  three draws and nothing else: how often fruit comes off the tree golden (five times the coins), how often a cook
  leaves a tip (three times the sale), and what a **wish clover** multiplies a fruit by when it brushes past. It
  never nudges a fruit in flight.
- **The Windfall Bell.** Clover rustles and cooks' sales fill it. When it is full, the next few batches are all golden.
- **The Shed.** Coins buy quicker hands, riper fruit, better-paying cooks, charms, a bigger Windfall and a lantern.
- **Hints.** For a few coins Pip shows where one piece goes, or rings one that has to be taken away, starting with
  what has to change higher up. Every stage has a worked answer behind it.
- **It carries on without you.** Close the game and the hill keeps earning at half pace, for two hours or more.

## The physics

`web/js/phys.js` is a small rigid-body engine written for this game. It has no dependencies, works in metres,
kilograms and seconds, and runs 480 fixed steps a second whatever the screen is doing.

- **Fruit** are solid spheres with mass from their size and density, moment of inertia 2/5 m r² (more for anything
  hollow) and, for the pear, a centre of mass off-centre.
- **In the air**: gravity, buoyancy, quadratic drag, and Magnus lift on anything spinning. Drag is integrated
  implicitly, so terminal velocity comes out right however light the fruit.
- **Hitting things**: impacts are resolved one pair at a time at the moment of contact inside the step, with Coulomb
  friction during the impact, so a ball that lands with sideways speed leaves with the right spin. Bounciness depends
  on both materials (weighted by how soft each is) and falls off above 2 m/s as real fruit bruises.
- **Resting, rolling, sliding**: sequential impulses with warm starting, static and kinetic friction, and rolling
  resistance. A ball on a slope rolls at 5/7 of the sliding acceleration, and starts to slide exactly when
  tan θ > 7/2 μ.
- **Things that turn**: see-saws, pinwheels and trapdoors are pivoted bodies with their own inertia, springs, friction
  and stops.
- **Water**: buoyancy from the submerged part of the sphere, added mass, drag, a surface current and a sloping bed.
- **Wind and bellows** push on fruit through the same drag law, so they sort by mass on their own.
- **Deep moss** at the mouth of a chute drags as the square of the speed, like a thick fluid: what arrives fast is
  pulled up short, and everything leaves at the same crawl.

It is checked against textbook answers, not against how it looks:

```
$ node dev/phys-test.js
Free flight
  ok   thrown ball, height after 0.75 s (m)                       got      1.25812   want      1.25812   off by 0.000%
  ok   lantern berry, terminal speed in still air (m/s)           got      9.16101   want      9.16101   off by 0.000%
Bouncing
  ok   dropped 1 m with e = 0.6, rebound height (m)               got     0.359999   want     0.360000   off by 0.000%
  ok   elastic head-on, light ball after (m/s)                    got      3.50000   want      3.50000   off by 0.000%
Friction and spin
  ok   grippy bounce: a solid ball keeps 5/7 of its sideways speed got     0.714286   want     0.714286   off by 0.000%
  ok   solid ball rolling down 20 deg: distance = 5/14 g sin(th) t^2 got      1.72495   want      1.72495   off by 0.000%
  ok   steep and slippery, it slides: g (sin - mu cos)            got      2.24871   want      2.24871   off by 0.000%
Things that turn
  ok   pendulum period, 2 pi sqrt(I / m g d) (s)                  got     0.897619   want     0.897652   off by 0.004%
  ok   ball onto a see-saw: angular momentum about the pivot      got    0.0450000   want    0.0450000   off by 0.000%
Water
  ok   an apple floats with this much under water (m)             got    0.0546922   want    0.0546922   off by 0.000%
  ok   a pear sinks at its terminal speed (m/s)                   got     0.252579   want     0.252611   off by 0.012%
Energy and safety
  ok   12 perfectly bouncy balls among pegs for 20 s: energy drift got -0.000621944   want      0.00000   off by 0.001
  ok   fruit-like balls (e 0.45, mu 0.45): energy only ever falls largest gain in one step 1.49e-7 J
  ok   a 12 mm ball at 30 m/s does not pass through a 8 mm plank  y = -1.774
  ok   the same start gives exactly the same ending
  ... 34 checks in all

all good
```

Two things it leaves out on purpose: fruit do not deform (a tomato's splat is a low bounce, not a shape), and the
world is flat, so everything is a sphere moving in a plane.

## iPhone Duo

The game is laid out for both screens of an iPhone Duo and for moving between them while it runs.

- Both displays are close to the same shape (1398 × 2034 outside, 1878 × 2670 inside), so the hill is drawn at one
  aspect ratio and simply gets bigger when the phone is opened. Type and buttons scale with it.
- Opening, closing or turning the phone arrives as a resize. The hill is re-measured, redrawn at the new size and
  carries on mid-fall; nothing restarts.
- Held sideways, the bars move to the two sides and the hill keeps the full height of the screen.
- The picture is drawn at the display's own pixel density (up to 3×) and the physics is interpolated between steps,
  so motion is smooth at 120 Hz and unchanged at 60.
- The bars keep clear of the safe-area insets, and nothing needs a pinch, a hover or a keyboard.
- Installed to the home screen it runs full screen and offline.

This was built and tested in a desktop browser set to those screen sizes, not on the phone itself. The layout does not
depend on exact point sizes, so it also fits other iPhones and iPads.

## Running it

It is plain JavaScript drawn on a canvas, with no libraries and no asset files: every fruit, Minifolk and icon is
drawn in code, and the sound is synthesised.

```
python3 -m http.server --directory web        # then open http://localhost:8000
```

Add `?play` to skip the title and `?dev=8` to run eight times faster. For looking around there are `?solve=12` (starts a
fresh hill with the first twelve stretches built, in place of the saved one), `?orch=3`, `?coins=5000`, `?build=7` and
`?sheet=2` (a contact sheet of every stage of an orchard, each with its answer played).

The installable web app is the same game bundled into one page, with a manifest, icons and a service worker:

```
python3 pwa/build.py          # writes pwa/build/
bash pwa/publish.sh           # builds, then replaces the gh-pages branch that GitHub Pages serves
```

## For developers

```
web/index.html      the page, its styles and the bars
web/js/phys.js      the physics engine
web/js/data.js      fruit, materials, tools, the Shed, the rules
web/js/levels.js    the eight orchards and their forty stretches
web/js/sim.js       the game: runs, the bench, the hill, luck, coins, saving (runs headless)
web/js/art.js       every picture, drawn in code
web/js/render.js    the hill on the canvas
web/js/audio.js     sound and the tune
web/js/ui.js        bars, panels, touch
web/js/main.js      boot and the frame loop
```

```
node dev/phys-test.js       the physics against textbook answers
node dev/check.js           every stage of every orchard (see below)
node dev/work.js 3          the workbench: solves orchard 3 a stage at a time and places its clovers
node dev/apply.js found.json    writes what the workbench found into levels.js
node dev/run-bot.js         plays the whole game on paper, to see how long each orchard takes to afford
```

A stretch is a few lines in `levels.js`: which gaps in its hedge take what, the fixed pieces (thorns in the gaps
above, chutes under the open ones, machinery), the toolbox, and the answer on record for the stage that ends there.
`dev/check.js` holds every stage after an orchard's first to the two promises the game makes:

- **Something higher up has to change.** Thorns close every gap that some kind of fruit had a basket under, so what
  got it there before cannot be left as it was. That is checked as a matter of fact.
- **Something new has to be added.** From every open chute, with nothing on the new stretch, some fruit goes astray;
  and a search that may do anything it likes to the stretches above, with no tools on the new one, finds no dependable
  way through (a fluke that stops working when the fruit starts a hair to one side does not count as a way).

An answer only counts if it still works when the fruit is dropped a hair to one side, so no stage depends on a lucky
decimal place. The checker also nudges every piece of an answer a notch each way and reports how many of the nudged
copies still work; at the moment it marks five of the forty stages as fiddly on that score.

Saves from version 0.2 keep their coins and everything bought in the Shed; the hill itself is replanted, because
every orchard is a different puzzle now. Saves from version 0.1 are not carried over: the game is a different one, and it starts a new hill.
