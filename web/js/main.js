// Minifolk Windfall — boot, the frame loop, and what happens when the phone is folded, turned or put away.
'use strict';

// For testing: ?play skips the title · ?dev=N runs N times faster · ?solve=N starts with the first N stretches built
// from their reference layouts · ?coins=N · ?build=K opens the bench on stretch K · ?sheet=1,2-3 draws contact sheets
// (an orchard number, or orchard-stage for the orchard as it stands at that stage)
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
  if (G.carried) { G.carried = false; setTimeout(() => showBanner(`<div class="bt">The hill has been replanted</div><div class="bn">Each orchard is one long fall now, so the old stretches could not be kept. Your purse and everything from the Shed came with you.</div><div class="bs">${ico('coin', 'sm')} ${fmt(S.coins)}</div><div class="row"><button class="btn green" data-act="hide">Start building</button></div>`, 'note'), 400); }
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

// a page of orchards side by side, each with its reference layout played through and the paths drawn: for checking levels by eye
function contactSheet(list, lays) {
  const cols = list.split(',').map(q => { const m = /^(\d+)(?:-(\d+))?$/.exec(q); if (!m) return null; const o = ORCHARDS[+m[1] - 1]; if (!o) return null; let J = m[2] ? +m[2] : o.count; while (J > 1 && !(lays && lays[o.idx + 1 + '-' + J]) && !o.stretches[J - 1].sol) J--; return { o, J, key: o.idx + 1 + '-' + J }; }).filter(Boolean);
  const s = +QS('s') || 220, maxJ = Math.max.apply(null, cols.map(c => c.J)), cw = (BOARD.w + 0.14) * s, ch = (maxJ * SH + 0.3) * s, c = V.cv;
  document.body.innerHTML = ''; document.body.appendChild(c); document.body.style.overflow = 'auto'; document.documentElement.style.overflow = 'auto';
  c.width = cols.length * cw; c.height = ch; c.style.cssText = `position:static;width:${c.width}px;height:${c.height}px`;
  const g = V.g; V.s = s; V.dpr = 1; V.mx = 0.045; V.t = 1; V.ox = 0; V.oy = 0; V.camY = 0; g.fillStyle = '#3a6a34'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round';
  newGame(1); HILL.head = STRETCHES.map(() => 0); HILL.y = STRETCHES.map(d => d.n * SH); G.mode = 'sheet';
  cols.forEach((col, n) => {
    const o = col.o, J = col.J, lay = (lays && lays[col.key]) || o.stretches[J - 1].sol || o.stretches.slice(0, J).map(() => []), x0 = n * cw + 0.07 * s, y0 = 0.22 * s, lw = pen();
    g.save(); g.translate(x0, y0);
    for (let sn = 0; sn < J; sn++) g.drawImage(buildTile(o.first + sn), -V.mx * s, sn * SH * s);
    const view = makeRun(o, J, lay), run = makeRun(o, J, lay); run.rec = true; runToEnd(run);
    for (let sn = 0; sn < J; sn++) drawScreen(g, o, sn, view, [], 'hill');
    for (const f of run.fruits) { g.beginPath(); for (let k = 0; k < f.trail.length; k += 2) g.lineTo(f.trail[k] * s, f.trail[k + 1] * s); g.strokeStyle = INK; g.lineWidth = lw * 2.6; g.stroke(); g.strokeStyle = shade(PROD[f.kind].col, 0.4); g.lineWidth = lw * 1.3; g.stroke(); if (f.st !== 2) { g.beginPath(); g.arc(f.ex * s, f.ey * s, s * 0.03, 0, TAU); g.fillStyle = '#d8463a'; g.fill(); g.strokeStyle = INK; g.stroke(); } }
    g.restore();
    labelText(g, `${col.key} ${o.name}  ${run.ok ? 'OK' : 'FAIL'}  ${lay.map(T => T.length).join('+')}`, x0 + BOARD.w * s / 2, 0.1 * s, s * 0.06, run.ok ? '#b8f08a' : '#ffb0a0');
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
  if (QS('solve') != null) {
    const n = Math.min(STRETCHES.length, +QS('solve') || 0);
    for (let i = 0; i < n; i++) { const def = STRETCHES[i], o = ORCHARDS[def.o], J = Math.min(o.count, n - o.first), st = stState(def); st.solved = 1; st.tools = (o.stretches[J - 1].sol[def.n] || []).map(d => d.slice()); S.orch = Math.max(S.orch, def.o + 1); }
    S.seen.start = 1;
  }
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
