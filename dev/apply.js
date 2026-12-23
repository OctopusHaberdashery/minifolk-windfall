// node dev/apply.js found1.json found2.json ...   writes what dev/work.js found (par, clovers, hint layouts) into levels.js
'use strict';
const fs = require('fs'), path = require('path'), sv = require('./solver');
const file = path.join(__dirname, '..', 'web', 'js', 'levels.js'); let src = fs.readFileSync(file, 'utf8'), n = 0;
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const f of process.argv.slice(2)) {
  const found = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const id in found) {
    const r = found[id]; if (r.fail || !r.sol || (only && only.indexOf(id) < 0 && only.indexOf(r.label) < 0)) continue;
    // one stretch only: its opening line, at most three more, then the par line, the sol line and perhaps a sol4 line
    const re = new RegExp("(\\{ id: '" + id + "',[^\\n]*\\n(?:[^\\n]*\\n){0,3}?[^\\n]*tools: \\{[^}]*\\}), par: [^\\n]*\\n\\s+sol: [^\\n]*?(?:,\\n\\s+sol4: [^\\n]*?)? \\},\\n");
    if (!re.test(src)) { console.log('could not find ' + id); continue; }
    const four = r.four ? `[${r.four[0]}, ${r.four[1]}]` : 'null', wish = '[' + (r.wish || []).map(w => `[${w[0]}, ${w[1]}]`).join(', ') + ']';
    src = src.replace(re, (m, head) => `${head}, par: ${r.par}, four: ${four}, wish: ${wish},\n        sol: ${sv.fmt(r.sol)}${r.sol4 ? `,\n        sol4: ${sv.fmt(r.sol4)}` : ''} },\n`); n++;
  }
}
fs.writeFileSync(file, src); console.log('updated ' + n + ' stretches');
