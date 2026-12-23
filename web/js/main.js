// Minifolk Windfall — boot, the frame loop, and what happens when the phone is folded, turned or put away.
'use strict';

// For testing: ?play skips the title · ?dev=N runs N times faster · ?solve=N starts with the first N stretches built
// from their reference layouts · ?coins=N · ?build=K opens the bench on stretch K · ?sheet=1-1,1-2 draws contact sheets
const QS = k => { const m = new RegExp('[?&]' + k + '(?:=([^&]*))?').exec(location.search); return m ? (m[1] == null ? '' : decodeURIComponent(m[1])) : null; };
const DEV = Math.max(0, +QS('dev') || 0);
let lastT = 0, hidden = false, saveT = 0, fitT = 0, hadSave = false;

function buildTitle() {
  $('titleFolk').innerHTML = [['apple', '#d8463a'], ['plum', '#4f7fb8'], ['orange', '#5aa335'], ['pear', '#f2c23a'], ['walnut', '#8a5a32']].map(f => `<img src="${figureURL(f[0], f[1])}" alt="">`).join('');
  $('titleMenu').innerHTML = `<button class="btn green" id="playBtn">${hadSave ? 'Carry on' : 'Play'}</button>` + (hadSave ? `<div class="sm" style="text-align:center;color:#fff6dc;font-weight:800">${plural(frontier(), 'stretch')} built · ${ribbons()} ribbons</div>` : '');
  $('playBtn').addEventListener('click', () => { AUDIO.unlock(); startGame(); });
}
function startGame() {
  UI.inGame = true; document.body.classList.remove('title');
  $('title').classList.add('hidden'); document.querySelector('.ver').classList.add('hidden');
  UI.coins = S.coins; setMode(); sndTick(true);
  if (G.away) { const a = G.away; G.away = null; const h = a.secs / 3600; setTimeout(() => showBanner(`<div class="bt">Welcome back</div><div class="bn">The Minifolk kept the hill going for ${h >= 1 ? h.toFixed(1) + ' hours' : Math.round(a.secs / 60) + ' minutes'} while you were away.</div><div class="bs">${ico('coin', 'sm')} +${fmt(a.coins)}</div><div class="row"><button class="btn green" data-act="hide">Lovely</button></div>`, 'note'), 400); }
  if (frontier() === 0 && !S.seen.start) { S.seen.start = 1; pipSay('I am <b>Pip</b>, foreman of this hill. Fruit falls from the tree, and it wants to end up in the <b>basket</b>, not the brambles.', 9000); enterBuild(0); }
  else camGo(camClamp(frontier() >= STRETCHES.length ? 0 : camCentre(Math.max(0, frontier() - 1))), true);
  saveGame();
}

function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) { lastT = now; return; }
  let dt = (now - lastT) / 1000; lastT = now;
  if (!(dt > 0)) return;
  dt = Math.min(dt, 0.1);
  // the physics runs at its own fixed step whatever the screen does: 60 Hz, 120 Hz or a dropped frame
  if (UI.inGame) for (let k = 0, n = Math.max(1, DEV); k < n; k++) { if (G.mode === 'build') benchUpdate(dt); hillUpdate(dt); drain(k === n - 1); }
  if (UI.inGame) updateHud(dt);
  fxUpdate(dt); render(dt); AUDIO.tick();
  if (UI.inGame) { saveT += dt; if (saveT > 15) { saveT = 0; saveGame(); } }
  if (fitT > 0) { fitT -= dt; if (fitT <= 0) refit(); }
}
function drain(show) {
  for (const e of G.ev) if (show || e.t === 'solved' || e.t === 'fail' || e.t === 'orchard') { try { onGameEvent(e); } catch (err) { console.error(err); } }
  G.ev.length = 0;
}

// a page of stretches side by side, each with a layout played through and its path drawn: for checking levels by eye
function contactSheet(list, lays) {
  const ids = list.split(',').map(q => STRETCHES.find(d => d.label === q || d.id === q)).filter(Boolean), s = +QS('s') || 300, cols = Math.min(ids.length, +QS('cols') || 4), rows = Math.ceil(ids.length / cols);
  const cw = (BOARD.w + 0.12) * s, ch = (BOARD.h + 0.2) * s, c = V.cv; document.body.innerHTML = ''; document.body.appendChild(c); document.body.style.overflow = 'auto'; document.documentElement.style.overflow = 'auto';
  c.width = cols * cw; c.height = rows * ch; c.style.cssText = `position:static;width:${c.width}px;height:${c.height}px`;
  const g = V.g; V.s = s; V.dpr = 1; V.mx = 0.045; V.t = 1; g.fillStyle = '#3a6a34'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round';
  newGame(1); HILL.y = STRETCHES.map(() => 0); HILL.head = STRETCHES.map(() => 0);
  ids.forEach((def, n) => {
    const lay = (lays && (lays[def.label] || lays[def.id])) || def.sol, x0 = (n % cols) * cw + 0.06 * s, y0 = Math.floor(n / cols) * ch + 0.16 * s, lw = pen();
    g.save(); g.translate(x0, y0); const tile = buildTile(def.idx); g.drawImage(tile, -V.mx * s, 0);
    const res = testLayout(def, lay), view = makeRun(def, lay, 0);
    drawStretch(g, def.idx, view, 'hill');
    res.runs.forEach((run, t) => { /* replay to record paths */ const r2 = makeRun(def, lay, t); r2.rec = true; runToEnd(r2);
      for (const f of r2.fruits) { g.beginPath(); for (let k = 0; k < f.trail.length; k += 2) g.lineTo(f.trail[k] * s, f.trail[k + 1] * s); g.strokeStyle = INK; g.lineWidth = lw * 2.6; g.stroke(); g.strokeStyle = t ? '#ffe48a' : shade(PROD[f.kind].col, 0.4); g.lineWidth = lw * 1.3; g.stroke(); if (f.st !== 2) { g.beginPath(); g.arc(f.ex * s, Math.min(f.ey, 1.42) * s, s * 0.03, 0, TAU); g.fillStyle = '#d8463a'; g.fill(); } } });
    g.restore();
    labelText(g, `${def.label} ${def.name}  ${res.ok ? 'OK' : 'FAIL'}${def.four ? (res.four ? ' +4' : ' -4') : ''} w${res.wish.join('')} n${lay.length}/${def.par}`, x0 + BOARD.w * s / 2, y0 - 0.08 * s, s * 0.055, res.ok ? '#b8f08a' : '#ffb0a0');
  });
  window.__booted = true; window.__sheet = true;
}

function boot() {
  __stage.push('boot');
  V.cv = $('game'); V.g = V.cv.getContext('2d');
  loadSettings(); layoutHill();
  if (QS('sheet') != null) { let lays = null; try { lays = JSON.parse(QS('lay') || 'null'); } catch (e) { } if (window.__lays) lays = window.__lays; contactSheet(QS('sheet'), lays); return; }
  const fresh = QS('fresh') != null || QS('solve') != null;
  try { hadSave = !fresh && loadGame(); } catch (e) { console.error(e); hadSave = false; }
  if (!hadSave) newGame();
  if (QS('solve') != null) { const n = Math.min(STRETCHES.length, +QS('solve') || 0); for (let i = 0; i < n; i++) { const def = STRETCHES[i], st = stState(def); st.solved = 1; st.tools = def.sol.map(d => d.slice()); S.orch = Math.max(S.orch, def.o + 1); } S.seen.start = 1; }
  if (QS('coins') != null) S.coins = +QS('coins') || 0;
  if (QS('orch') != null) S.orch = Math.max(1, Math.min(ORCHARDS.length, +QS('orch') || 1));
  __stage.push('game ready');
  buildHud(); bindInput(); buildTitle();
  __stage.push('hud ready');
  refit();
  // folding, unfolding and turning all arrive as a resize; the bars need a frame to settle before they are measured
  const again = () => { refit(); fitT = 0.25; };
  window.addEventListener('resize', again); window.addEventListener('orientationchange', again);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', again);
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (hidden) { if (UI.inGame) saveGame(); AUDIO.suspend(); } else { lastT = performance.now(); AUDIO.resume(); }
  });
  window.addEventListener('pagehide', () => { if (UI.inGame) saveGame(); });
  window.__booted = true; $('loading').classList.add('hidden');
  if (QS('play') != null || QS('build') != null) startGame();
  if (QS('build') != null) { const i = Math.max(0, +QS('build') || 0); if (canBuild(i)) enterBuild(i); }
  lastT = performance.now(); requestAnimationFrame(frame);
  __stage.push('running');
}
try { boot(); } catch (e) { console.error(e); if (window.__bootError) window.__bootError(e); }
