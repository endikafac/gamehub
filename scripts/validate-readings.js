/* Validates lecturas-EFC/data/<lang>-<level>[-N].json. Usage: node scripts/validate-readings.js [file...] */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'lecturas-EFC', 'data');
const LANGS = ['es', 'en', 'eu'];
const CATS = ['curiosity','history','sports','astronomy','geography','nature','science','culture','food','tech','euskadi','people'];
const WORDS = [[15, 70], [45, 140], [80, 200], [120, 290], [150, 380], [150, 380]]; // per level 0..5
const files = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => /^(es|en|eu)-\d(-\d+)?\.json$/.test(f)).map(f => path.join(dir, f));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let errors = 0, total = 0; const seen = new Map(); const count = {};
const err = (f, i, m) => { errors++; if (errors <= 60) console.log(`ERR ${path.basename(f)}#${i}: ${m}`); };
for (const f of files) {
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { err(f, 0, 'invalid JSON'); continue; }
  const m = path.basename(f).match(/^(es|en|eu)-(\d)/);
  if (!m || d.lang !== m[1]) err(f, 0, 'lang mismatch');
  const lvl = m ? +m[2] : 0;
  (d.items || []).forEach((it, i) => {
    total++; count[d.lang + ':' + lvl] = (count[d.lang + ':' + lvl] || 0) + 1;
    if (typeof it.t !== 'string' || it.t.length < 3 || it.t.length > 80) err(f, i, 'title');
    if (!CATS.includes(it.c)) err(f, i, 'category ' + it.c);
    if (!Array.isArray(it.p) || it.p.length < 1 || it.p.length > 6 || it.p.some(p => typeof p !== 'string' || p.length < 10)) return err(f, i, 'paragraphs');
    const w = it.p.join(' ').split(/\s+/).length;
    if (w < WORDS[lvl][0] || w > WORDS[lvl][1]) err(f, i, `words ${w} outside ${WORDS[lvl]} for level ${lvl}`);
    if (!Array.isArray(it.q) || it.q.length < 2 || it.q.length > 3) return err(f, i, 'needs 2-3 questions');
    it.q.forEach((q, j) => {
      if (typeof q.q !== 'string' || q.q.length < 8 || !Array.isArray(q.o) || q.o.length !== 4 || new Set(q.o.map(norm)).size !== 4 || !Number.isInteger(q.a) || q.a < 0 || q.a > 3) err(f, i, 'question ' + j);
    });
    const k = norm(it.t); if (seen.has(k)) err(f, i, 'duplicate title (also ' + seen.get(k) + ')'); else seen.set(k, path.basename(f) + '#' + i);
  });
}
console.log(`files=${files.length} readings=${total} errors=${errors}`); console.log(JSON.stringify(count));
process.exit(errors ? 1 : 0);
