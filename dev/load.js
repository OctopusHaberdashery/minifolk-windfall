// Loads the game's rules into node, with no page: const game = require('./load');
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'web', 'js');
let src = '';
for (const f of ['phys.js', 'data.js', 'levels.js', 'sim.js']) src += fs.readFileSync(path.join(dir, f), 'utf8').replace("'use strict';", '') + '\n';
src += '\n;({ PHYS, BOARD, SH, GRID, TURN, DEG, PROD, MAT, TOOL, TOOL_ORDER, UPG, UPG_ORDER, RULES, ORCHARDS, STRETCHES, G, B, H, get S() { return S; }, set S(v) { S = v; },' +
  ' physAddBall, makeRun, runStep, runAdvance, runToEnd, runPace, testLayout, toolFit, inZone, gateAt, newGame, benchEnter, benchLeave, benchGo, benchStop, benchUpdate, benchPutBack, benchAgain, benchFirstChange, toolAdd, toolSet, toolDel, toolsClear, hintBuy, hintGhosts,' +
  ' hillUpdate, hillSend, hillSendTo, hillIdle, hillWorth, hillRate, hillPace, orPace, orBuilt, orLive, orOpen, hillChanged, bellNeed, frontier, canBuild, luck, ribbons, valueMult, shakeInterval, upCost, canBuy, buy, buyOrchard, nextOrchard, orchardReady, solveReward, hintCost, stState,' +
  ' saveGame, loadGame, exportSave, importSave, adoptState, adoptOld, freshState, mulberry32, goldChance, tipChance, dipDraw, depthPay, physWorld, physStep })';
module.exports = vm.runInThisContext(src, { filename: 'game.js' });
