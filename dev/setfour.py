# python3 dev/setfour.py <id> "[x, y]" "[[...]]"   writes a four-leaf spot and the layout that reaches it into levels.js
import re, sys
p = __import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'web', 'js', 'levels.js'); s = open(p).read()
sid, four, sol4 = sys.argv[1:4]
m = re.search(r"(\{ id: '" + sid + r"',[^\n]*\n(?:[^\n]*\n){0,3}?[^\n]*tools: \{[^}]*\}, par: \d+, four: )(?:null|\[[^\]]*\])(, wish: [^\n]*\n\s+sol: [^\n]*?)(?:,\n\s+sol4: [^\n]*?)?( \},\n)", s)
assert m, 'stretch not found'
s = s[:m.start()] + m.group(1) + four + m.group(2) + ',\n        sol4: ' + sol4 + m.group(3) + s[m.end():]
open(p, 'w').write(s); print('set four-leaf on', sid)
