/* Builds lecturas-EFC/data/index.json: { "<lang>-<level>": ["<file>", ...] } */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'lecturas-EFC', 'data'); const parts = {}; let total = 0;
for (const f of fs.readdirSync(dir).sort()) {
  const m = f.match(/^((?:es|en|eu)-\d)(?:-\d+)?\.json$/); if (!m) continue;
  total += JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).items.length;
  (parts[m[1]] = parts[m[1]] || []).push(f.replace('.json', ''));
}
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ total, parts }));
console.log('readings index: ' + total);
