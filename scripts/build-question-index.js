/* Builds quizMaster-EFC/data/index.json: { "<cat>-<level>": ["<cat>-<level>", "<cat>-<level>-2", ...] } plus counts. */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'quizMaster-EFC', 'data');
const parts = {}; let total = 0;
for (const f of fs.readdirSync(dir).sort()) {
  const m = f.match(/^([a-z]+-\d+)(?:-\d+)?\.json$/); if (!m) continue;
  const n = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).items.length;
  (parts[m[1]] = parts[m[1]] || []).push(f.replace('.json', '')); total += n;
}
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ total, parts }));
console.log('index: ' + Object.keys(parts).length + ' groups, ' + total + ' questions');
