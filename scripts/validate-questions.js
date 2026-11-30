/* Validates quizMaster-EFC/data/*.json. Usage: node scripts/validate-questions.js [file...]
   Exit code 1 on any error. */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'quizMaster-EFC', 'data');
const CATS = ['general','history','science','nature','math','geography','astronomy','language','arts','sports','tech','news'];
const files = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => /^[a-z]+-\d+(-\d+)?\.json$/.test(f)).map(f => path.join(dir, f));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const seen = new Map(); let errors = 0, total = 0; const perCatLvl = {}; const pos = [0,0,0,0];
const err = (f, i, m) => { errors++; if (errors <= 60) console.log(`ERR ${path.basename(f)}#${i}: ${m}`); };
for (const f of files) {
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { err(f, 0, 'invalid JSON ' + e.message); continue; }
  if (!CATS.includes(d.cat)) err(f, 0, 'bad cat ' + d.cat);
  if (!Array.isArray(d.items)) { err(f, 0, 'no items'); continue; }
  d.items.forEach((it, i) => {
    total++;
    const k = `${d.cat}:${it.l}`; perCatLvl[k] = (perCatLvl[k] || 0) + 1;
    if (typeof it.q !== 'string' || it.q.length < 8 || it.q.length > 240) err(f, i, 'q length');
    if (!Array.isArray(it.o) || it.o.length !== 4 || it.o.some(o => typeof o !== 'string' || !o.trim() || o.length > 90)) return err(f, i, 'options');
    if (new Set(it.o.map(norm)).size !== 4) err(f, i, 'duplicate options');
    if (!Number.isInteger(it.a) || it.a < 0 || it.a > 3) return err(f, i, 'answer index'); else pos[it.a]++;
    if (!Number.isInteger(it.l) || it.l < 0 || it.l > 5) err(f, i, 'level');
    if (typeof it.e !== 'string' || it.e.length < 12 || it.e.length > 320) err(f, i, 'explanation length');
    if (it.o.some(o => /todas las anteriores|ninguna de las anteriores/i.test(o))) err(f, i, 'all/none of the above');
    if (it.x && !/^\d{4}-\d{2}-\d{2}$/.test(it.x)) err(f, i, 'bad expiry');
    if (d.cat === 'news' && !it.x) err(f, i, 'news needs expiry x');
    const n = norm(it.q); if (seen.has(n)) err(f, i, 'duplicate question (also ' + seen.get(n) + ')'); else seen.set(n, path.basename(f) + '#' + i);
  });
}
console.log(`files=${files.length} questions=${total} errors=${errors} answerPos=${pos.join('/')}`);
console.log('per cat:level', JSON.stringify(perCatLvl));
process.exit(errors ? 1 : 0);
