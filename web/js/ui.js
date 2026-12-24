// Minifolk Windfall — everything on top of the picture: the bars, the notes, the panels, and fingers on the hill.
'use strict';

const $ = id => document.getElementById(id);
const UI = { inGame: false, panel: null, ptr: null, coins: 0, last: {}, banner: null, pop: null, pursePop: 0, hintArm: 0, wipeArmed: false, loadArmed: false, followOn: false, wantFollow: false, tipQ: [] };
const SET_KEY = 'minifolk-windfall-settings';
let SET = { sfx: true, music: true };
function loadSettings() { try { Object.assign(SET, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) { } AUDIO.on.sfx = SET.sfx; AUDIO.on.music = SET.music; AUDIO.apply(); }
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) { } AUDIO.on.sfx = SET.sfx; AUDIO.on.music = SET.music; AUDIO.apply(); }

function fmt(n) { n = Math.floor(n); if (n < 10000) return n.toLocaleString('en'); if (n < 1e6) return (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'K'; if (n < 1e9) return (n / 1e6).toFixed(n < 1e8 ? 2 : 1) + 'M'; return (n / 1e9).toFixed(2) + 'B'; }
function ico(name, cls) { return `<img class="ico ${cls || ''}" src="${PROD[name] ? produceURL(name) : uiURL(name)}" alt="">`; }
function plural(n, w) { return n + " " + w + (n === 1 ? "" : /(ch|s|x)$/.test(w) ? "es" : "s"); }

// ---------------------------------------------------------------- the bars
function buildHud() {
  $('coinIco').src = uiURL('coin'); $('luckIco').src = uiURL('luck'); $('bellIco').src = uiURL('bell');
  $('menuBtn').innerHTML = ico('gear');
  $('sendBtn').innerHTML = ico('send') + '<span>Send</span><i class="badge hidden" id="sendBadge"></i>';
  $('followBtn').innerHTML = ico('follow') + '<span>Follow</span>';
  $('shedBtn').innerHTML = ico('shed') + '<span>Shed</span><i class="badge hidden" id="shedBadge">!</i>';
  $('mapBtn').innerHTML = ico('map') + '<span>Hill</span>';
  $('backBtn').innerHTML = ico('back') + '<span>Hill</span>';
  $('clearBtn').innerHTML = ico('broom', 'sm') + 'Clear';
  $('hintBtn').innerHTML = ico('hint') + '<span>Hint</span>';
  setMode();
}
// whatever changes when you go between the hill and the bench
function setMode() {
  const build = G.mode === 'build'; document.body.classList.toggle('mode-build', build); document.body.classList.toggle('mode-hill', !build);
  UI.last = {}; FX.sel = null; FX.drag = null; hidePop();
  if (build) buildSlots();
  refit();
}
// the toolbox is the one that belongs to the stretch in the middle of the screen
function buildSlots() {
  const def = B.o.stretches[B.focus], types = TOOL_ORDER.filter(t => toolAllow(def, t) > 0);
  $('slots').innerHTML = types.map(t => `<button class="btn tool slot" data-t="${t}">${ico(t)}<span>${TOOL[t].short || TOOL[t].name}</span><i class="badge" id="slot-${t}"></i></button>`).join('');
  for (const el of $('slots').children) el.addEventListener('pointerdown', slotDown);
  for (const k in UI.last) if (k.slice(0, 5) === 'slot-') delete UI.last[k];
  if (UI.slotFor != null && UI.slotFor !== def.id) { const el = $('slots'); el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }
  UI.slotFor = def.id;
}
function refit() {
  if (!V.cv) return;
  const land = window.innerWidth > window.innerHeight * 1.08; document.body.classList.toggle('land', land);
  const tb = $('topbar').getBoundingClientRect(), bar = $('toolbar').getBoundingClientRect(), safe = $('safe').getBoundingClientRect(), w = window.innerWidth, h = window.innerHeight;
  const ins = land ? { l: tb.right + 8, r: w - bar.left + 8, t: safe.top + 4, b: h - safe.bottom + 4 } : { l: safe.left + 2, r: w - safe.right + 2, t: tb.bottom + 5, b: h - bar.top + 6 };
  resizeView(ins); $('toasts').style.top = (tb.bottom + 6) + 'px';
  const cp = $('coinIco').getBoundingClientRect(); FX.purse = cp.width ? [cp.left + cp.width / 2, cp.top + cp.height / 2] : null;
}
function setText(id, v) { if (UI.last[id] !== v) { UI.last[id] = v; $(id).textContent = v; } }
function setHTML(id, v) { if (UI.last[id] !== v) { UI.last[id] = v; $(id).innerHTML = v; } }
function setWidth(id, f) { const v = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; if (UI.last[id] !== v) { UI.last[id] = v; $(id).style.width = v; } }
function setClass(id, cls, on) { const k = id + '.' + cls; if (UI.last[k] !== on) { UI.last[k] = on; $(id).classList.toggle(cls, on); } }
function ribHTML(def, st, n) {
  let h = `<span class="rib ${st.solved ? '' : 'off'}">${ico('solved')}</span>`;
  if (def.four) h += `<span class="rib ${st.four || (n != null && B.got && B.got.four[def.n] && B.phase !== 'edit') ? '' : 'off'}">${ico('four')}</span>`;
  h += `<span class="rib ${st.thrift ? '' : 'off'} ${n == null ? '' : n <= def.par ? 'ok' : 'no'}">${ico('thrift')}${n == null ? '' : n + '/' + def.par}</span>`;
  return h;
}
function nextState() {
  const f = frontier(); if (f >= STRETCHES.length) return { k: 'done' };
  const def = STRETCHES[f]; if (def.o < S.orch) return { k: 'build', def };
  return { k: 'buy', o: ORCHARDS[def.o], can: S.coins >= ORCHARDS[def.o].cost };
}
function updateHud(dt) {
  UI.coins += (S.coins - UI.coins) * Math.min(1, dt * 10); if (Math.abs(S.coins - UI.coins) < 0.6) UI.coins = S.coins;
  setText('coins', fmt(Math.round(UI.coins))); setText('luck', String(luck()));
  setWidth('bellBar', H.gq > 0 ? 1 : S.bell / bellNeed());
  if (UI.pursePop) { UI.pursePop = 0; const el = $('coinPill'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  if (UI.hintArm > 0) UI.hintArm -= dt;
  if (G.mode === 'build') {
    if (UI.slotFor !== B.o.stretches[B.focus].id) buildSlots();
    const def = B.o.stretches[B.focus], st = stState(def), n = B.lay[B.focus].length, run = B.phase === 'run';
    const sel = B.phase === 'edit' && FX.sel && toolScreen(FX.sel) >= 0 ? FX.sel : null;
    if (sel) setHTML('card', `<div class="nudge">${[['l', '◀'], ['r', '▶'], ['u', '▲'], ['d', '▼']].map(q => `<button class="btn mini" data-nudge="${q[0]}">${q[1]}</button>`).join('')}${TOOL[sel[0]].turn ? '<button class="btn mini" data-nudge="ccw">⟲</button><button class="btn mini" data-nudge="cw">⟳</button>' : ''}<button class="btn mini red" data-nudge="del">✕</button></div>`);
    else setHTML('card', `<div class="ct"><b>${def.label}</b>${def.name}</div><div class="cs">${ribHTML(def, st, n)}<span style="margin-left:auto">${B.o.kinds.map(k => ico(k)).join('')}</span></div>`);
    for (const el of $('slots').children) { const t = el.dataset.t, left = toolAllow(def, t) - toolCount(B.focus, t), key = 'slot-' + t; if (UI.last[key] !== left) { UI.last[key] = left; $(key).textContent = left; el.classList.toggle('empty', left <= 0); } }
    setHTML('goBtn', run ? ico('stop') + '<span>Stop</span>' : ico('go') + '<span>Go</span>'); setClass('goBtn', 'red', run); setClass('goBtn', 'green', !run); setClass('goBtn', 'dis', B.phase === 'won');
    setHTML('fastBtn', ico('fast', 'sm') + (B.speed > 1 ? '3×' : '1×')); setClass('fastBtn', 'on', B.speed > 1);
    setClass('clearBtn', 'dis', run || !n); setClass('hintBtn', 'dis', run || B.st.hints >= B.top.hint.length);
  } else {
    const f = frontier(), at = stretchAt(V.camY + viewH() * 0.5), o = ORCHARDS[STRETCHES[Math.max(0, Math.min(STRETCHES.length - 1, at < 0 ? f : at))].o];
    setHTML('card', `<div class="ct"><b>${o.idx + 1}</b>${o.name}</div><div class="cs">${ico('hills')}${f ? plural(f, 'stretch') + ' long' : 'Nothing built yet'}${S.rate > 0.05 ? ' · ' + (S.rate < 10 ? S.rate.toFixed(1) : fmt(S.rate)) + ' a second' : ''}</div>`);
    const ns = nextState();
    setHTML('nextBtn', ns.k === 'build' ? ico('build') + `<span>Build<i> </i>${ns.def.label}</span>` : ns.k === 'buy' ? ico('tree') + `<span>${ico('coin', 'sm')}${fmt(ns.o.cost)}</span>` : ico('ribbon') + '<span>All built</span>');
    setClass('nextBtn', 'pulse', ns.k === 'build' || (ns.k === 'buy' && ns.can));
    setClass('followBtn', 'on', UI.followOn); setClass('sendBtn', 'dis', !f); setClass('followBtn', 'dis', !f);
    const q = H.q + H.gq; if (UI.last.q !== q) { UI.last.q = q; $('sendBadge').textContent = q; $('sendBadge').classList.toggle('hidden', !q); }
    let can = false; for (const k of UPG_ORDER) if (canBuy(k)) can = true;
    if (UI.last.can !== can) { UI.last.can = can; $('shedBadge').classList.toggle('hidden', !can); }
    // keeping an eye on a batch: pick up the next one when this one reaches the bottom
    if (V.follow && H.tokens.indexOf(V.follow) < 0) V.follow = null;
    if (UI.wantFollow || (UI.followOn && !V.follow)) { let best = null; for (const t of H.tokens) if (!best || t.id > best.id) best = t; if (best && (UI.wantFollow || (best.o === 0 && best.st === 'run'))) { V.follow = best; UI.wantFollow = false; UI.followOn = true; } }
    if (!UI.seenShed && !S.seen.shed && S.coins >= 30 && f >= 2) { S.seen.shed = 1; pipSay('There are coins in the purse. The <b>Shed</b> sells things that last: faster hands, riper fruit, lucky charms.', 9000); }
  }
  if (UI.panel === 'shed') refreshShed();
  if (UI.tipQ.length && !$('toasts').querySelector('.tip')) { const t = UI.tipQ.shift(); toast(`${ico('pip')}<div>${t[0]}</div>`, t[1] || 9000, 'tip'); }
}

// ---------------------------------------------------------------- notes
function toast(html, ms, cls) {
  const el = document.createElement('div'); el.className = 'toast ' + (cls || ''); el.innerHTML = html; $('toasts').appendChild(el);
  const kill = () => { if (!el.parentNode) return; el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  el.addEventListener('pointerdown', kill); setTimeout(kill, ms || 4000);
  while ($('toasts').children.length > 2) $('toasts').firstChild.remove();
  return el;
}
// Pip's tip sits over the spouts on a narrow screen, so it steps aside as soon as you start work.
function tipAway() { if (V.land) return; const t = $('toasts').querySelector('.tip:not(.out)'); if (t) { t.classList.add('out'); setTimeout(() => t.remove(), 300); } }
function clearToasts() { $('toasts').innerHTML = ''; UI.tipQ.length = 0; }
// Pip, the foreman, says something. One at a time.
function pipSay(html, ms) { UI.tipQ.push([html, ms]); }
function stretchHello() {
  const def = B.top, key = 's:' + def.id;
  if (B.fresh && !S.seen[key] && def.tip) { S.seen[key] = 1; pipSay(def.tip, 14000); }
}
function showBanner(html, kind) { const el = $('banner'); el.innerHTML = html; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; UI.banner = kind || 'note'; }
function hideBanner() { $('banner').classList.add('hidden'); UI.banner = null; }
function showWin(res) {
  const o = B.o, def = B.top, st = B.st, last = def.idx === STRETCHES.length - 1, next = STRETCHES[def.idx + 1];
  const rib = (kind, lit, isNew, label) => `<div class="ribbig ${lit ? '' : 'off'} ${isNew ? 'new' : ''}">${ico(kind)}<span>${label}</span></div>`;
  const isNew = (list, sn) => list.indexOf(sn) >= 0, extra = res.fours.filter(sn => sn !== def.n).length + res.thrifts.filter(sn => sn !== def.n).length;
  let h = `<div class="bt">${res.first ? (last ? 'The hill is finished!' : 'It joins the hill!') : res.fours.length || res.thrifts.length ? 'A new ribbon!' : 'It works'}</div><div class="ribrow">` +
    rib('solved', true, res.first, 'Built') + (def.four ? rib('four', st.four, isNew(res.fours, def.n), st.four ? 'Four-leaf' : 'Clover missed') : '') + rib('thrift', st.thrift, isNew(res.thrifts, def.n), st.thrift ? 'Thrifty' : plural(def.par, 'tool') + ' or fewer here') + '</div>';
  if (extra) h += `<div class="bn">${ico('ribbon', 'sm')} And higher up: ${res.fours.filter(sn => sn !== def.n).map(sn => `four-leaf on ${o.stretches[sn].label}`).concat(res.thrifts.filter(sn => sn !== def.n).map(sn => `thrifty on ${o.stretches[sn].label}`)).join(', ')}.</div>`;
  const got = []; if (res.coins) got.push(`${ico('coin', 'sm')} +${fmt(res.coins)}`); if (res.luck) got.push(`${ico('luck', 'sm')} Luck +${res.luck}`);
  if (got.length) h += `<div class="bs">${got.join(' &nbsp; ')}</div>`;
  if (res.note) h += `<div class="bn pipnote">${ico('pip', 'sm')}<span>${res.note}</span></div>`;
  if (res.first) {
    h += `<div class="bn">${last ? 'Every stretch from the top tree to the fair is yours. The fruit will run it for as long as you like.' : def.n === o.count - 1 ? `${o.name} runs all the way to its cooks now.` : `${o.name} is ${plural(def.n + 1, 'stretch')} long now, in one fall.`}</div><div class="row"><button class="btn green" data-act="watch">${ico('follow', 'sm')}Watch it run</button>` +
      (next && next.o < S.orch ? `<button class="btn gold" data-act="buildnext">${ico('build', 'sm')}Build ${next.label}</button>` : '') + `</div><div class="row"><button class="btn mini" data-act="stay">Stay and tinker</button></div>`;
  } else if (res.changed) {
    h += `<div class="bn">This layout is on the hill now. The old one can go back if it earned more.</div><div class="row"><button class="btn green" data-act="stay">Keep this one</button><button class="btn" data-act="putback">Old one back</button></div>`;
  } else h += `<div class="row"><button class="btn green" data-act="stay">Carry on</button></div>`;
  showBanner(h, 'win');
}
function showBuy() {
  const o = nextOrchard(); if (!o) return; const can = S.coins >= o.cost;
  for (const t of $('toasts').querySelectorAll('.tip')) t.remove();
  showBanner(`<div class="bt">${o.name}</div><div class="bn">${o.blurb}</div><div class="bs">${o.kinds.map(k => ico(k)).join('')} &nbsp; ${ico('coin', 'sm')} ${fmt(o.cost)}</div>` +
    `<div class="bn">${can ? plural(o.count, 'new stretch') + ' to build, further down the hill.' : `You need ${fmt(o.cost - S.coins)} more. The hill above keeps earning while you wait, and old stretches can be rebuilt for ribbons.`}</div>` +
    `<div class="row"><button class="btn gold ${can ? '' : 'dis'}" data-act="buyorchard">Open the orchard</button><button class="btn" data-act="hide">Later</button></div>`, 'buy');
}
function showPop(i, px, py) {
  const def = STRETCHES[i], st = stState(def), el = $('pop');
  el.innerHTML = `<div class="pt"><b>${def.label}</b> ${def.name}</div><div>${ribHTML(def, st, null)}</div><div class="row"><button class="btn green" data-act="rebuild" data-arg="${i}">${ico('build', 'sm')}Rework</button></div>`;
  el.classList.remove('hidden'); el.style.left = Math.max(90, Math.min(window.innerWidth - 90, px)) + 'px'; el.style.top = Math.max(110, py - 14) + 'px'; UI.pop = i;
}
function hidePop() { if (UI.pop != null) { $('pop').classList.add('hidden'); UI.pop = null; } }

// ---------------------------------------------------------------- between the hill and the bench
function benchCam(sn, snap) { camGo(buildClamp(orchY(B.oi) + sn * SH - (viewH() - SH) / 2), snap); B.focus = snap ? benchFocus() : B.focus; }
function enterBuild(i) {
  if (!canBuild(i)) return; hideBanner(); closePanel(); clearToasts();
  const def = STRETCHES[i]; UI.followOn = false; V.follow = null; benchEnter(def.o, def.n); benchCam(B.focus, true); setMode(); sndTick(true); stretchHello(); saveGame();
}
function leaveBuild(watch) {
  const oi = B.oi, i = B.o.first + B.focus; hideBanner(); benchLeave(); setMode(); camGo(camClamp(camCentre(i)), true); saveGame();
  if (watch) {
    // a batch comes down the whole orchard, from its tree to the stretch that has just joined
    const tok = hillSendTo(oi); if (tok) { camGo(camClamp(orchY(oi) - 0.2), true); V.follow = tok; UI.followOn = false; }
    if (!S.seen.hill1) { S.seen.hill1 = 1; pipSay('That stretch is part of the hill now. The Shaker sends fruit down by themselves; <b>tap the tree</b> or press <b>Send</b> to send some now.', 10000); }
    else if (!S.seen.rebuild && frontier() >= 4) { S.seen.rebuild = 1; pipSay('Tap any stretch on the hill to <b>rework</b> it: for a four-leaf clover, with fewer tools, or past more wish clovers.', 10000); }
  }
}
function nextAction() {
  const ns = nextState();
  if (ns.k === 'build') enterBuild(ns.def.idx); else if (ns.k === 'buy') { camGo(camCentre(frontier()) - 0.2, false); showBuy(); } else openPanel('map');
}

// ---------------------------------------------------------------- panels
function openPanel(name) { UI.panel = name; $('panel').classList.remove('hidden'); renderPanel(); sndTick(true); }
function closePanel() { UI.panel = null; $('panel').classList.add('hidden'); }
function renderPanel() {
  const p = UI.panel; let title = '', h = '';
  if (p === 'shed') {
    title = ico('shed') + ' The Shed';
    h = UPG_ORDER.map(k => { const u = UPG[k]; return `<div class="rowc"><div class="ri">${ico(u.icon, 'lg')}</div><div class="rt"><b>${u.name}</b> <span class="lv" id="lv-${k}"></span><br><span class="sm">${u.desc}</span></div><button class="btn gold buy" id="buy-${k}" data-act="buy" data-arg="${k}"></button></div>`; }).join('');
    h += `<div class="foot" id="shedFoot"></div>`;
  } else if (p === 'map') {
    title = ico('map') + ' The Hill';
    const f = frontier(), rb = ribbons();
    h = `<div class="foot" style="margin:0 0 .6rem">${ico('ribbon', 'sm')} <b>${rb}</b> of ${STRETCHES.length * 3} ribbons · each adds 2% to every coin (now +${Math.round(rb * RULES.ribbonBonus * 100)}%)</div>`;
    h += ORCHARDS.map(o => {
      const locked = o.idx >= S.orch, isNext = locked && o.idx === S.orch; let built = 0, rib = 0;
      for (let i = o.first; i <= o.last; i++) { const s = S.st[STRETCHES[i].id]; if (s && s.solved) { built++; rib += 1 + (s.four ? 1 : 0) + (s.thrift ? 1 : 0); } }
      const cells = o.stretches.map(d => { const s = S.st[d.id] || {}, shut = locked || d.idx > f; return `<div class="stt ${d.idx === f && !locked ? 'next' : ''} ${shut ? 'shut' : ''}" data-act="goto" data-arg="${d.idx}">${d.label}<div class="dots"><i class="${s.solved ? 's' : ''}"></i><i class="${s.four ? 'f' : ''}"></i><i class="${s.thrift ? 't' : ''}"></i></div></div>`; }).join('');
      return `<div class="orch ${locked ? 'locked' : ''}"><div class="oh">${o.kinds.map(k => ico(k)).join('')}<div class="on">${o.idx + 1}. ${o.name}<small>${locked ? o.blurb : `${built} of ${o.count} built · ${rib} of ${o.count * 3} ribbons`}</small></div>` +
        (isNext ? (orchardReady() ? `<button class="btn gold ${S.coins >= o.cost ? '' : 'dis'}" data-act="buyorchard">${ico('coin', 'sm')}${fmt(o.cost)}</button>` : `<span class="tag">${ico('lock', 'sm')}${ico('coin', 'sm')}${fmt(o.cost)}</span>`) : locked ? ico('lock') : '') + `</div>${locked ? '' : `<div class="os">${cells}</div>`}</div>`;
    }).join('');
    h += `<div class="foot">Dots: built · four-leaf clover found · built with few tools</div>`;
  } else if (p === 'menu') {
    title = ico('gear') + ' Minifolk Windfall';
    h = `<div class="grid2"><button class="btn ${SET.sfx ? 'on' : ''}" data-act="sfx">Sound: ${SET.sfx ? 'On' : 'Off'}</button><button class="btn ${SET.music ? 'on' : ''}" data-act="music">Music: ${SET.music ? 'On' : 'Off'}</button>` +
      `<button class="btn" data-act="panel" data-arg="how">How to play</button><button class="btn" data-act="panel" data-arg="almanac">${ico('book', 'sm')} Almanac</button>` +
      `<button class="btn" data-act="panel" data-arg="save">${ico('text', 'sm')} Move a save</button><button class="btn red" data-act="wipe">Start over</button></div>` +
      `<div class="stats"><div>${ico('hills', 'sm')} The hill <b>${plural(frontier(), 'stretch')} of ${STRETCHES.length}</b></div><div>${ico('ribbon', 'sm')} Ribbons <b>${ribbons()} of ${STRETCHES.length * 3}</b></div><div>${ico('apple', 'sm')} Fruit sent down <b>${fmt(S.stats.fruit)}</b></div><div>${ico('star', 'sm')} Golden ones <b>${fmt(S.stats.gold)}</b></div><div>${ico('star', 'sm')} Cook's tips <b>${fmt(S.stats.lucky)}</b></div><div>${ico('wish', 'sm')} Wish clovers brushed <b>${fmt(S.stats.wishes)}</b></div><div>${ico('bell', 'sm')} Windfalls <b>${fmt(S.stats.windfalls)}</b></div><div>${ico('coin', 'sm')} Coins earned <b>${fmt(S.stats.earned)}</b></div><div>${ico('go', 'sm')} Times you pressed Go <b>${fmt(S.stats.tries)}</b></div></div>` +
      `<div class="foot">v${VERSION} · the physics runs ${Math.round(1 / PHYS.H)} steps a second in real units, and the same layout always plays out the same way</div>`;
  } else if (p === 'how') {
    title = 'How to play';
    h = `<div class="how"><p><b>One long fall.</b> Each orchard is a single fall from its tree to its cooks, built one stretch at a time. Fruit that drops through a gap in the hedge lands in a <b>moss chute</b> underneath, sinks through the deep moss at its mouth and drops out, from rest, into the stretch below. Which gap it came through decides where it starts from.</p>` +
      `<p><b>Build.</b> Drag tools out of the toolbox, tap one to pick it out, drag it to move it, pull the green knob to turn it, and press the red knob (or drag it back to the toolbox) to put it away. Tools stand on a 1 cm grid and turn in steps of 5°. Every stretch has its own toolbox: the one on show belongs to the stretch in the middle of the screen, marked by the gold edges.</p>` +
      `<p><b>Scroll.</b> Drag the hillside up and down, or use the strip at the side. When a new stretch is added the baskets move down to it, and ${ico('thorn', 'sm')} thorns grow up into the gap where a basket used to hang. So the fruit has to leave the stretch above by another gap, and that means going back up and changing something you built before.</p>` +
      `<p><b>Go.</b> Press Go and the fruit drops from the tree. Every kind has to land in a basket with its picture on. The run starts where you made your first change; everything above it plays out exactly as before. The dotted line shows where the fruit went. The same layout always does the same thing.</p>` +
      `<p><b>The hill.</b> The Shaker at the top keeps sending fruit down. It pays coins at every hedge it drops through, more the deeper it goes, and the cooks at the foot of each orchard pay most. When a batch is sold, the next orchard's tree shakes.</p>` +
      `<p><b>Ribbons.</b> ${ico('solved', 'sm')} for building a stretch, ${ico('four', 'sm')} for brushing its four-leaf clover on a run that works, ${ico('thrift', 'sm')} for leaving few tools standing on it. Each ribbon adds 2% to every coin. Tap a stretch on the hill to rework it.</p>` +
      `<p><b>Luck.</b> ${ico('luck', 'sm')} Luck never bends the physics. It weights three draws: how often fruit comes off the tree <b>golden</b> (five times the coins), how often a cook leaves a <b>tip</b> (three times the sale), and how much a ${ico('wish', 'sm')} <b>wish clover</b> pays when fruit brushes past (up to ×10). Every four-leaf clover is +1 Luck, and so is a charm from the Shed.</p>` +
      `<p><b>Windfall.</b> Clover rustles and cook's sales fill the ${ico('bell', 'sm')} bell. When it is full, the next few batches are all golden.</p>` +
      `<p><b>Nothing is lost.</b> There is no timer and no way to fail. If a stretch has you stuck, a hint shows where one piece goes, starting with what has to change higher up.</p></div><button class="btn wide" data-act="panel" data-arg="menu">Back</button>`;
  } else if (p === 'almanac') {
    title = ico('book') + ' Almanac';
    const seen = {}, tools = {}; for (let o = 0; o < S.orch; o++) { for (const k of ORCHARDS[o].kinds) seen[k] = 1; for (const d of ORCHARDS[o].stretches) for (const t in d.tools) tools[t] = 1; }
    h = Object.keys(PROD).filter(k => seen[k]).map(k => {
      const P = PROD[k], bounce = P.e < 0.2 ? 'thuds' : P.e < 0.4 ? 'dull bounce' : P.e < 0.55 ? 'springy' : 'lively';
      return `<div class="rowc"><div class="ri">${ico(k, 'lg')}</div><div class="rt"><b>${P.name}</b> <span class="lv">${ico('coin', 'sm')}${P.val}</span><br><span class="sm">${P.note}</span><br><span class="facts">${Math.round(P.m * 1000)} g · ${Math.round(P.r * 2000)} mm · ${P.rho < 998 ? 'floats' : 'sinks'} · ${bounce}</span></div></div>`;
    }).join('') + TOOL_ORDER.filter(t => tools[t]).map(t => `<div class="rowc"><div class="ri">${ico(t, 'lg')}</div><div class="rt"><b>${TOOL[t].name}</b><br><span class="sm">${TOOL[t].note}</span></div></div>`).join('') +
      (S.orch < ORCHARDS.length ? `<div class="rowc dim"><div class="ri">${ico('lock', 'lg')}</div><div class="rt"><b>More to come</b><br><span class="sm">Each orchard down the hill grows something new.</span></div></div>` : '') + `<button class="btn wide" data-act="panel" data-arg="menu">Back</button>`;
  } else if (p === 'save') {
    title = ico('text') + ' Move a save';
    h = `<div class="how"><p>This block of text is your whole hill. Copy it, and paste it into the game on another phone or browser.</p></div><textarea class="save" id="saveOut" readonly></textarea><button class="btn wide" data-act="copy">Copy it</button>` +
      `<div class="how" style="margin-top:.9rem"><p>To bring a hill in, paste its text here. It replaces the hill on this device.</p></div><textarea class="save" id="saveIn" placeholder="MFW3…"></textarea><button class="btn wide red" data-act="load">Load this hill</button><button class="btn wide" data-act="panel" data-arg="menu">Back</button>`;
  }
  $('panelTitle').innerHTML = title; $('panelBody').innerHTML = h; $('panelBody').scrollTop = 0;
  if (p === 'shed') { UI.last.shed = null; refreshShed(); }
  if (p === 'save') $('saveOut').value = exportSave();
}
function refreshShed() {
  const key = Math.floor(S.coins) + '|' + UPG_ORDER.map(upLvl).join() + '|' + frontier(); if (UI.last.shed === key) return; UI.last.shed = key;
  for (const k of UPG_ORDER) {
    const u = UPG[k], l = upLvl(k), b = $('buy-' + k); if (!b) return;
    $('lv-' + k).textContent = l ? 'level ' + l : '';
    if (l >= u.max) { b.innerHTML = 'Done'; b.classList.add('dis'); } else { b.innerHTML = ico('coin', 'sm') + fmt(upCost(k)); b.classList.toggle('dis', !canBuy(k)); }
  }
  const L = luck();
  $('shedFoot').innerHTML = `A batch leaves the top every <b>${Math.max(shakeInterval(), hillPace()).toFixed(1)} s</b> and earns about <b>${fmt(hillWorth())}</b> on its way down · Luck <b>${L}</b>: ${Math.round(goldChance(L) * 100)}% golden, ${Math.round(tipChance(L) * 100)}% cook's tips · a Windfall is <b>${windfallSize()}</b> golden batches · away for up to <b>${Math.round(awayCap() / 3600)} h</b>`;
}
function act(a, arg) {
  switch (a) {
    case 'buy': if (buy(arg)) { refreshShed(); saveGame(); } break;
    case 'watch': leaveBuild(true); break;
    case 'buildnext': {
      const i = B.top.idx + 1, same = STRETCHES[i] && STRETCHES[i].o === B.oi; if (!canBuild(i)) break;
      if (!same) { leaveBuild(false); enterBuild(i); break; }
      // the same orchard, one stretch longer: stay at the bench and let the window slide down to the new ground
      hideBanner(); clearToasts(); benchEnter(B.oi); V.tiles.clear(); benchCam(B.focus, false); setMode(); stretchHello(); saveGame(); break;
    }
    case 'stay': hideBanner(); benchAgain(); saveGame(); break;
    case 'putback': { const fs = B.focus; benchPutBack(); hideBanner(); benchEnter(B.oi, fs); setMode(); toast('The old layout is back on the hill.'); saveGame(); break; }
    case 'hide': hideBanner(); break;
    case 'buyorchard': if (buyOrchard()) { hideBanner(); closePanel(); saveGame(); } else sndTick(false); break;
    case 'rebuild': hidePop(); enterBuild(+arg); break;
    case 'goto': { const i = +arg; if (i > frontier()) { sndTick(false); break; } closePanel(); if (G.mode === 'build') leaveBuild(false); UI.followOn = false; camGo(camClamp(camCentre(i)), false); break; }
    case 'panel': UI.panel = arg; renderPanel(); sndTick(true); break;
    case 'sfx': SET.sfx = !SET.sfx; saveSettings(); renderPanel(); sndTick(true); break;
    case 'music': SET.music = !SET.music; saveSettings(); renderPanel(); break;
    case 'copy': { const t = $('saveOut'); t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(() => { }, () => { }); toast(ok || navigator.clipboard ? 'Copied.' : 'Select the text and copy it by hand.'); break; }
    case 'load': {
      const txt = $('saveIn').value; if (!/MFW3\./.test(txt)) { toast(/MFW2\./.test(txt) ? 'That hill is from before the orchards became one long fall, and cannot be brought across.' : 'That does not look like a hill. It should start with MFW3.', 5000, 'warn'); break; }
      if (!UI.loadArmed) { UI.loadArmed = true; toast('Press <b>Load this hill</b> again to replace the hill on this device.', 5000, 'warn'); setTimeout(() => { UI.loadArmed = false; }, 5000); break; }
      if (importSave(txt)) location.reload(); else toast('That text could not be read.', 4000, 'warn'); break;
    }
    case 'wipe': if (UI.wipeArmed) { wipeSave(); location.reload(); } else { UI.wipeArmed = true; toast('Press <b>Start over</b> again to give up the whole hill, every coin and every clover.', 5000, 'warn'); setTimeout(() => { UI.wipeArmed = false; }, 5000); } break;
    case 'close': closePanel(); break;
  }
}

// ---------------------------------------------------------------- what the game says happened
const HIT_COL = { wood: '#e8cfa0', stone: '#d8d8e0', cap: '#fbf3df', moss: '#8cc84a', ice: '#e8f8ff', wicker: '#e8cfa0', fruit: '#fff6dc', leaf: '#8cc84a' };
const WHY = { bramble: 'fell in the hedge', wrong: 'landed in the wrong basket', stuck: 'came to a stop', slow: 'never got there', thorn: 'fell into the thorns', pit: 'dropped through a gap with no basket under it' };
function onGameEvent(e) {
  const build = G.mode === 'build';
  if (build && e.oi != null && !e.bench) return;                 // the hill carries on quietly while you are at the bench
  const Y = e.oi != null ? orchY(e.oi) : 0, i = e.i != null ? e.i : e.oi != null ? ORCHARDS[e.oi].first + (e.s || 0) : 0;
  switch (e.t) {
    case 'hit': sndHit(e.m, e.kind, e.v); if (e.v > 1.3) fxBurst(e.x, Y + e.y, Math.min(5, 1 + Math.floor(e.v)), HIT_COL[e.m] || '#fff', 0.2 + e.v * 0.05, 'dot', 0.005); if (e.kind === 'tomato' && e.v > 1.6) fxBurst(e.x, Y + e.y, 4, '#e8392e', 0.3, 'dot', 0.006); break;
    case 'drop': sndDrop(); for (let k = 0; k < 2; k++) fxAdd({ x: e.x + (Math.random() - 0.5) * 0.05, y: Y + BOARD.boughY, vx: (Math.random() - 0.5) * 0.2, vy: 0.05, max: 1.6, type: 'leaf', col: k ? '#5aa335' : '#8cc84a', size: 0.012, g: 0.25, drag: 1, rot: Math.random() * 6, vr: 4 }); break;
    case 'pass': if (build) { sndClover(e.s); fxAdd({ x: e.x, y: Y + e.y + 0.08, max: 0.4, type: 'ring', col: '#fff6dc', size: 0.03 }); } break;
    case 'in': if (build) { sndCoin(true, false, false, i); fxBurst(e.x, Y + e.y, 7, ['#b8f08a', '#fff3a8'], 0.4, 'star', 0.011); fxText(e.x, Y + e.y - 0.05, 'In!', '#b8f08a'); } break;
    case 'out': sndPoof(); fxBurst(e.x, Y + e.y, 8, e.why === 'stuck' ? '#fbf3df' : e.why === 'thorn' ? ['#7a3a5a', '#f6e7c0'] : ['#6a8a3a', '#fbf3df'], 0.3, 'dot', 0.012); break;
    case 'wish': sndClover(e.n + i); fxAdd({ x: e.x, y: Y + e.y, max: 0.5, type: 'ring', col: '#fff3a8', size: 0.03 }); fxBurst(e.x, Y + e.y, 4, ['#8cc84a', '#fff3a8'], 0.3, 'star', 0.008); break;
    case 'four': if (build && !stState(B.o.stretches[e.s]).four) { sndFour(); fxBurst(e.x, Y + e.y, 16, ['#8cc84a', '#fff3a8', '#f2c23a'], 0.6, 'star', 0.013); fxText(e.x, Y + e.y - 0.07, 'Got it!', '#b8f08a'); } break;
    case 'coin': {
      if (build || e.i < H.view0 || e.i > H.view1) break;
      const sell = e.tag === 'sell' || e.tag === 'tip';
      sndCoin(sell, e.gold, false, e.i);
      const big = e.gold || sell || e.mult >= 5 && e.tag !== 'pass';
      fxText(e.x, Y + e.y - 0.03, (e.tag === 'wish' && e.mult > 1 ? '×' + e.mult + ' ' : e.tag === 'tip' ? 'Tip! ' : '') + '+' + fmt(e.n), e.gold || e.tag === 'tip' ? '#ffe48a' : sell ? '#b8f08a' : e.tag === 'wish' ? '#c8f0a0' : '#fff6dc', big);
      fxCoins(e.x, Y + e.y, sell ? 4 : 1 + (e.gold ? 2 : 0));
      if (big) fxBurst(e.x, Y + e.y, 8, ['#fff3a8', '#f2c23a'], 0.5, 'star', 0.012);
      if (e.tag === 'tip' && !S.seen.tip) { S.seen.tip = 1; pipSay('A cook just left a <b>tip</b>: three times the sale. More Luck, more tips.', 9000); }
      break;
    }
    case 'shake': if (!build && ORCHARDS[e.oi].first >= H.view0 - 4 && ORCHARDS[e.oi].first <= H.view1) sndShake(); break;
    case 'windfall': if (!S.seen.wf) { S.seen.wf = 1; pipSay('The bell is full: a <b>Windfall</b>! The next few batches come off the tree all golden, and golden fruit pays five times over.', 10000); }
      sndWindfall(); FX.flash = 1; if (!build) fxText(BOARD.w / 2, V.camY + viewH() * 0.3, 'Windfall!', '#ffe48a', true); toast(`${ico('bell')} <b>Windfall!</b> The next ${e.n} batches are golden.`, 4000); break;
    case 'go': sndGo(); clearToasts(); FX.sel = null; break;
    case 'stop': sndTick(false); break;
    case 'bad': sndTick(false); toast('A tool is standing in the nettles. Nothing can be planted there.', 3500, 'warn'); break;
    case 'fail': {
      sndFail(); const where = e.s < B.J - 1 ? ` on ${B.o.stretches[e.s].label}` : '';
      toast(`The <b>${PROD[e.kind].name.toLowerCase()}</b> ${WHY[e.why] || 'went astray'}${where}. ${ico(e.kind, 'sm')}`, 3800, 'warn');
      if (e.why === 'thorn' && !S.seen.thorn) { S.seen.thorn = 1; pipSay('Those <b>thorns</b> grew up into the gap when the baskets moved down. Scroll back up the hill and move something, so the fruit leaves by another gap.', 12000); }
      else if (B.st.tries === 6 && B.st.hints < B.top.hint.length && !B.st.solved) pipSay(`Stuck? A <b>hint</b> shows where one piece goes. It costs ${fmt(hintCost(B.top))} coins.`, 8000);
      saveGame(); break;
    }
    case 'solved': if (e.res.luck && !S.seen.four) { S.seen.four = 1; e.res.note = 'A <b>four-leaf clover</b> is +1 Luck for good: more golden fruit, more tips from the cooks, bigger wishes.'; }
      else if (e.res.first && !e.res.thrifts.length && !S.seen.thrift) { S.seen.thrift = 1; e.res.note = 'There is a third ribbon for leaving fewer tools standing on a stretch. Come back to it whenever you like.'; }
      sndDone(); FX.flash = 0.6; fxConfetti(V.camY + 0.3, 70); clearToasts(); showWin(e.res); saveGame(); break;
    case 'hint': sndBuy(); break;
    case 'buy': sndBuy(); break;
    case 'orchard': sndWindfall(); FX.flash = 1; V.tiles.clear(); fxConfetti(V.camY + 0.3, 60); toast(`${ico('tree')} <b>${ORCHARDS[e.o].name}</b> is open.`, 5000); break;
    case 'end': break;
  }
}

// ---------------------------------------------------------------- fingers
function segDist(px, py, x1, y1, x2, y2) { const ex = x2 - x1, ey = y2 - y1, l2 = ex * ex + ey * ey; let t = l2 > 0 ? ((px - x1) * ex + (py - y1) * ey) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - x1 - ex * t, py - y1 - ey * t); }
function toolAt(x, Y) {
  let best = null, bd = Math.max(0.035, 18 / V.s);
  for (let sn = 0; sn < B.J; sn++) for (const d of B.lay[sn]) {
    const T = TOOL[d[0]], y = Y - sn * SH; let dist;
    if (T.kind === 'bar' || T.kind === 'seesaw') { const a = T.kind === 'bar' ? d[3] * DEG : 0, c = Math.cos(a) * T.len / 2, s = Math.sin(a) * T.len / 2; dist = segDist(x, y, d[1] - c, d[2] - s, d[1] + c, d[2] + s) - T.r; }
    else dist = Math.hypot(x - d[1], y - d[2]) - (T.kind === 'pin' ? T.len : T.r);
    if (dist < bd) { bd = dist; best = d; }
  }
  return best;
}
function overToolbar(e) { const r = $('toolbar').getBoundingClientRect(); return e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4; }
// a finger on the bench, in metres from the top left of the orchard
function benchPoint(e) { const w = toWorld(e.clientX, e.clientY); return [w[0], w[1] - orchY(B.oi)]; }
// a tool let go close to a hint drops exactly onto it
function ghostSnap(d) {
  const sn = toolScreen(d); if (sn < 0) return false;
  for (const h of hintGhosts()) {
    if (h[5] || h[0] !== sn || h[1] !== d[0] || B.lay[sn].some(q => q !== d && q[0] === h[1] && q[1] === h[2] && q[2] === h[3] && q[3] === h[4])) continue;
    if (Math.hypot(d[1] - h[2], d[2] - h[3]) < 0.06) { toolSet(d, h[2], h[3], h[4]); sndSnap(); fxBurst(h[2], orchY(B.oi) + sn * SH + h[3], 8, ['#fff3a8', '#f2c23a'], 0.35, 'star', 0.009); return true; }
  }
  return false;
}
function panStart(e, onRail) { UI.ptr = { id: e.pointerId, mode: onRail ? 'rail' : 'pan', sx: e.clientX, sy: e.clientY, cam: V.camY, moved: false, ly: e.clientY, lt: performance.now(), vy: 0 }; V.camV = 0; if (onRail) { UI.followOn = false; if (G.mode === 'build') B.free = true; railTo(e.clientY); } }
function canvasDown(e) {
  AUDIO.unlock(); if (!UI.inGame || UI.ptr) return; e.preventDefault();
  if (G.mode === 'build') tipAway();
  const rr = railRect(), onRail = railOn() && e.clientX >= rr[0] - 10 && e.clientX <= rr[0] + rr[2] + 12 && e.clientY >= rr[1] && e.clientY <= rr[1] + rr[3];
  if (G.mode === 'hill') { hidePop(); if (UI.banner === 'buy') hideBanner(); panStart(e, onRail); return; }
  if (onRail || B.phase !== 'edit') { panStart(e, onRail); return; }
  const p = benchPoint(e), x = p[0], y = p[1], touch = e.pointerType !== 'mouse', kr = Math.max(0.04, 20 / V.s);
  const sel = FX.sel, ss = sel ? toolScreen(sel) : -1;
  if (ss >= 0) {
    const k = turnKnob(sel), b = binKnob(sel), ly = y - ss * SH;
    if (k && Math.hypot(x - k[0], ly - k[1]) < kr) { UI.ptr = { id: e.pointerId, mode: 'turn', d: sel, sn: ss }; return; }
    if (Math.hypot(x - b[0], ly - b[1]) < kr) { toolDel(sel); FX.sel = null; sndTick(false); saveGame(); return; }
  }
  const d = toolAt(x, y);
  if (d) { const sn = toolScreen(d); FX.sel = d; UI.ptr = { id: e.pointerId, mode: 'tool', d, sn, ox: x - d[1], oy: y - sn * SH - d[2], sx: e.clientX, sy: e.clientY, moved: false, touch, lift: 0 }; return; }
  panStart(e, false);
}
function slotDown(e) {
  AUDIO.unlock(); if (!UI.inGame || UI.ptr || B.phase !== 'edit') return; e.preventDefault(); tipAway();
  const t = e.currentTarget.dataset.t, sn = B.focus; if (toolCount(sn, t) >= toolAllow(B.o.stretches[sn], t)) { sndTick(false); return; }
  UI.ptr = { id: e.pointerId, mode: 'new', type: t, sn, d: null, ox: 0, oy: 0, sx: e.clientX, sy: e.clientY, moved: false, touch: e.pointerType !== 'mouse', lift: 0 };
}
function railTo(py) { const rr = railRect(), sp = railSpan(); camGo(clampCam(sp[0] + (py - rr[1]) / rr[3] * (sp[1] - sp[0]) - viewH() / 2), true); }
function ptrMove(e) {
  const q = UI.ptr; if (!q || q.id !== e.pointerId) return;
  if (q.mode === 'pan') {
    if (!q.moved && Math.abs(e.clientY - q.sy) < 7) return;
    if (!q.moved) { q.moved = true; UI.followOn = false; V.follow = null; V.camTo = null; if (G.mode === 'build') B.free = true; }
    V.camY = clampCam(q.cam - (e.clientY - q.sy) / V.s);
    const now = performance.now(), dtm = Math.max(1, now - q.lt); q.vy = q.vy * 0.6 + (-(e.clientY - q.ly) / V.s) / (dtm / 1000) * 0.4; q.ly = e.clientY; q.lt = now;
    return;
  }
  if (q.mode === 'rail') { railTo(e.clientY); return; }
  const p = benchPoint(e), x = p[0], y = p[1] - q.sn * SH;
  if (q.mode === 'tool' || q.mode === 'new') {
    if (!q.moved && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) < 7) return;
    q.moved = true; if (q.touch) q.lift = Math.min(0.07, q.lift + 0.012);
    if (!q.d) { if (overToolbar(e)) return; q.d = toolAdd(q.sn, q.type, x, y - q.lift, q.type === 'fan' ? 0 : TOOL[q.type].turn ? 20 : 0); if (!q.d) { UI.ptr = null; return; } FX.sel = q.d; sndTick(true); }
    FX.drag = q.d;
    if (toolSet(q.d, x - q.ox, y - q.oy - q.lift)) sndNotch();
  } else if (q.mode === 'turn') { FX.drag = null; const a = Math.atan2(y - q.d[2], x - q.d[1]) / DEG; if (toolSet(q.d, q.d[1], q.d[2], a)) sndNotch(); }
}
function ptrUp(e) {
  const q = UI.ptr; if (!q || q.id !== e.pointerId) return; UI.ptr = null; FX.drag = null;
  if (q.mode === 'pan') {
    if (q.moved) { if (performance.now() - q.lt < 80) V.camV = Math.max(-6, Math.min(6, q.vy)); return; }
    if (G.mode === 'build') { FX.sel = null; return; }
    if (e.type !== 'pointerup') return;
    const w = toWorld(e.clientX, e.clientY), i = stretchAt(w[1]), f = frontier();
    if (w[0] < -V.mx || w[0] > BOARD.w + V.mx || i < 0) return;
    if (i === 0 && f > 0 && w[1] < HILL.y[0] + 0.3) { if (hillSend()) sndTick(true); }
    else if (i < f) showPop(i, e.clientX, e.clientY);
    else if (i === f) nextAction();
    return;
  }
  if (q.mode === 'rail') return;
  if (q.mode === 'tool' || q.mode === 'new') {
    if (q.d && q.moved && overToolbar(e)) { toolDel(q.d); FX.sel = null; sndTick(false); }
    else if (q.mode === 'new' && !q.d && e.type === 'pointerup') { const d = toolAdd(q.sn, q.type, BOARD.w / 2, V.camY + viewH() * 0.5 - orchY(B.oi) - q.sn * SH, q.type === 'fan' ? 0 : TOOL[q.type].turn ? 20 : 0); if (d) { FX.sel = d; sndTick(true); ghostSnap(d); } }
    else if (q.d && q.moved) ghostSnap(q.d);
    saveGame();
  } else if (q.mode === 'turn') saveGame();
}
function bindInput() {
  V.cv.addEventListener('pointerdown', canvasDown);
  window.addEventListener('pointermove', ptrMove); window.addEventListener('pointerup', ptrUp); window.addEventListener('pointercancel', ptrUp);
  for (const id of ['panel', 'banner', 'pop']) $(id).addEventListener('click', e => { AUDIO.unlock(); const a = e.target.closest('[data-act]'); if (a) { if (a.classList.contains('dis')) { sndTick(false); return; } act(a.dataset.act, a.dataset.arg); } else if (e.target === $('panel')) closePanel(); });
  const tap = (id, fn) => $(id).addEventListener('click', () => { AUDIO.unlock(); if ($(id).classList.contains('dis')) { sndTick(false); return; } fn(); });
  tap('menuBtn', () => openPanel('menu'));
  tap('shedBtn', () => openPanel('shed'));
  tap('mapBtn', () => openPanel('map'));
  $('card').addEventListener('click', e => {
    AUDIO.unlock(); const nb = e.target.closest('[data-nudge]');
    if (nb) {
      const d = FX.sel, k = nb.dataset.nudge; if (!d || B.phase !== 'edit') return;
      if (k === 'del') { toolDel(d); FX.sel = null; sndTick(false); }
      else { const dx = k === 'l' ? -GRID : k === 'r' ? GRID : 0, dy = k === 'u' ? -GRID : k === 'd' ? GRID : 0, da = k === 'cw' ? TURN : k === 'ccw' ? -TURN : 0; if (toolSet(d, d[1] + dx, d[2] + dy, d[3] + da)) sndNotch(); }
      saveGame(); return;
    }
    if (G.mode === 'build') { const d = B.o.stretches[B.focus]; if (d.tip) { clearToasts(); pipSay(d.tip, 12000); } } else openPanel('map');
  });
  tap('sendBtn', () => { if (hillSend()) sndTick(true); else sndTick(false); });
  tap('followBtn', () => { if (UI.followOn) { UI.followOn = false; V.follow = null; } else { if (!H.tokens.length) hillSend(); UI.wantFollow = true; UI.followOn = true; } sndTick(UI.followOn); });
  tap('nextBtn', nextAction);
  tap('backBtn', () => { if (B.phase === 'run') benchStop(); leaveBuild(false); sndTick(false); });
  tap('goBtn', () => { if (B.phase === 'run') benchStop(); else benchGo(Math.min(benchFirstChange(), B.focus)); });
  tap('fastBtn', () => { B.speed = B.speed > 1 ? 1 : 3; sndTick(B.speed > 1); });
  tap('clearBtn', () => { toolsClear(B.focus); FX.sel = null; sndTick(false); saveGame(); });
  tap('hintBtn', () => {
    const c = hintCost(B.top);
    if (S.coins < c) { toast(`A hint here costs ${ico('coin', 'sm')} <b>${fmt(c)}</b>. The hill will earn it for you.`, 4000); sndTick(false); return; }
    if (UI.hintArm <= 0) { UI.hintArm = 4; toast(`Show where one piece goes for ${ico('coin', 'sm')} <b>${fmt(c)}</b>? Press <b>Hint</b> again.`, 4000); sndTick(true); return; }
    UI.hintArm = 0; if (hintBuy()) { clearToasts(); const h = hintGhosts(), g = h[h.length - 1]; toast(g[5] ? `Something has to go. On <b>${B.o.stretches[g[0]].label}</b> the answer has no ${TOOL[g[1]].name.toLowerCase()} where yours stood before: if it is ringed in red, take it away.` : g[0] < B.J - 1 ? `The outline is up on <b>${B.o.stretches[g[0]].label}</b>. Move a piece onto it and it will drop into place.` : 'Put a piece on the outline and it will drop into place.', 6000); if (g[0] !== B.focus) benchCam(g[0], false); saveGame(); }
  });
  tap('coinPill', () => toast(`${ico('coin')} The hill is earning about <b>${S.rate < 10 ? S.rate.toFixed(1) : fmt(S.rate)}</b> coins a second. One batch is worth about <b>${fmt(hillWorth())}</b>.`, 5000));
  tap('luckPill', () => { const L = luck(); toast(`${ico('luck')} <b>Luck ${L}</b>: ${Math.round(goldChance(L) * 100)}% of fruit comes off golden, ${Math.round(tipChance(L) * 100)}% of sales get a cook's tip. ${ico('bell', 'sm')} ${S.bell}/${bellNeed()} to the next Windfall.`, 6000); });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  V.cv.addEventListener('wheel', e => { if (!UI.inGame) return; e.preventDefault(); UI.followOn = false; V.follow = null; V.camTo = null; if (G.mode === 'build') B.free = true; V.camY = clampCam(V.camY + e.deltaY / V.s); }, { passive: false });
}
;(window.__stage = window.__stage || []).push('ui.js loaded');
