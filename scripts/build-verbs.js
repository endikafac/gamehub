/* Builds verbMaster-EFC/data/{eu,en,es}.json from the paradigms below.
   Usage: node scripts/build-verbs.js   (also validates: no empty/duplicate forms inside a table) */
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', 'verbMaster-EFC', 'data');
fs.mkdirSync(out, { recursive: true });

/* ───────────── EUSKERA ───────────── */
const NOR = ['Ni (yo)', 'Zu (tú)', 'Hura (él/ella)', 'Gu (nosotros)', 'Zuek (vosotros)', 'Haiek (ellos)'];
const SUBJ = { nik: 'Yo', zuk: 'Tú', hark: 'Él/Ella', guk: 'Nosotros', zuek: 'Vosotros', haiek: 'Ellos' };
const DAT = { niri: 'a mí', zuri: 'a ti', hari: 'a él/ella', guri: 'a nosotros', zuei: 'a vosotros', haiei: 'a ellos' };
const NOK = ['nik', 'zuk', 'hark', 'guk', 'zuek', 'haiek'];

const six = (rows, labels, gloss) => rows.map((f, i) => ({ q: labels[i], f, ...(gloss ? { g: gloss[i] } : {}) }));
const verb6 = (title, hint, present, past, es) => [
  { id: '', title: `${title}: presente`, hint, rows: six(present, NOR, es && es[0]) },
  { id: '', title: `${title}: pasado`, hint, rows: six(past, NOR, es && es[1]) },
];

const eu = { lang: 'eu', speech: 'eu-ES', packs: [] };
let n = 0; const id = t => { t.id = 'eu' + (++n); return t; };

/* Pack 1: NOR (izan, egon, joan, etorri, ibili) */
eu.packs.push({
  id: 'eu-nor', title: 'NOR: izan, egon, joan, etorri, ibili', icon: '🧍',
  intro: 'Verbos que solo dicen QUIÉN (NOR): yo soy, tú estás, él viene. Una sola palabra cambia según la persona. Primero aprende izan y egon.',
  tables: [
    ...verb6('izan (ser)', 'Verbo ser. Es también el auxiliar de los verbos sin objeto.', ['naiz', 'zara', 'da', 'gara', 'zarete', 'dira'], ['nintzen', 'zinen', 'zen', 'ginen', 'zineten', 'ziren'], [['Yo soy', 'Tú eres', 'Él/ella es', 'Nosotros somos', 'Vosotros sois', 'Ellos son'], ['Yo era/fui', 'Tú eras/fuiste', 'Él/ella era/fue', 'Nosotros éramos/fuimos', 'Vosotros erais/fuisteis', 'Ellos eran/fueron']]),
    ...verb6('egon (estar)', 'Verbo estar (lugar, estado).', ['nago', 'zaude', 'dago', 'gaude', 'zaudete', 'daude'], ['nengoen', 'zeunden', 'zegoen', 'geunden', 'zeundeten', 'zeuden'], [['Yo estoy', 'Tú estás', 'Él/ella está', 'Nosotros estamos', 'Vosotros estáis', 'Ellos están'], ['Yo estaba', 'Tú estabas', 'Él/ella estaba', 'Nosotros estábamos', 'Vosotros estabais', 'Ellos estaban']]),
    ...verb6('joan (ir)', 'Verbo ir. Va con NOR.', ['noa', 'zoaz', 'doa', 'goaz', 'zoazte', 'doaz'], ['nindoan', 'zindoazen', 'zihoan', 'gindoazen', 'zindoazten', 'zihoazen']),
    ...verb6('etorri (venir)', 'Verbo venir. Va con NOR.', ['natorr', 'zatoz', 'dator', 'gatoz', 'zatozte', 'datoz'], ['nentorren', 'zentozen', 'zetorren', 'gentozen', 'zentozten', 'zetozen']),
    ...verb6('ibili (andar)', 'Verbo andar, estar en movimiento.', ['nabil', 'zabiltza', 'dabil', 'gabiltza', 'zabiltzate', 'dabiltza'], ['nenbilen', 'zenbiltzan', 'zebilen', 'genbiltzan', 'zenbiltzaten', 'zebiltzan']),
  ].map(id),
});

/* Pack 2: NORK (ukan, eduki, jakin) + NOR-NORK */
const ukPres1 = ['dut', 'duzu', 'du', 'dugu', 'duzue', 'dute'], ukPresN = ['ditut', 'dituzu', 'ditu', 'ditugu', 'dituzue', 'dituzte'];
const ukPast1 = ['nuen', 'zenuen', 'zuen', 'genuen', 'zenuten', 'zuten'], ukPastN = ['nituen', 'zenituen', 'zituen', 'genituen', 'zenituzten', 'zituzten'];
const nk = ['Nik', 'Zuk', 'Hark', 'Guk', 'Zuek', 'Haiek'];
const lab = (arr, suf) => arr.map(x => `${x} ${suf}`);
const nornork = [ // [nork, nor, form]
  ['nik', 'zu', 'zaitut'], ['nik', 'hura', 'dut'], ['nik', 'zuek', 'zaituztet'], ['nik', 'haiek', 'ditut'],
  ['zuk', 'ni', 'nauzu'], ['zuk', 'hura', 'duzu'], ['zuk', 'gu', 'gaituzu'], ['zuk', 'haiek', 'dituzu'],
  ['hark', 'ni', 'nau'], ['hark', 'zu', 'zaitu'], ['hark', 'hura', 'du'], ['hark', 'gu', 'gaitu'], ['hark', 'zuek', 'zaituzte'], ['hark', 'haiek', 'ditu'],
  ['guk', 'zu', 'zaitugu'], ['guk', 'hura', 'dugu'], ['guk', 'zuek', 'zaituztegu'], ['guk', 'haiek', 'ditugu'],
  ['zuek', 'ni', 'nauzue'], ['zuek', 'hura', 'duzue'], ['zuek', 'gu', 'gaituzue'], ['zuek', 'haiek', 'dituzue'],
  ['haiek', 'ni', 'naute'], ['haiek', 'zu', 'zaituzte'], ['haiek', 'hura', 'dute'], ['haiek', 'gu', 'gaituzte'], ['haiek', 'zuek', 'zaituztete'], ['haiek', 'haiek', 'dituzte'],
];
const OBJ = { ni: 'me', zu: 'a ti', hura: 'lo/la', gu: 'a nosotros', zuek: 'a vosotros', haiek: 'los/las' };
eu.packs.push({
  id: 'eu-nork', title: 'NORK: ukan, eduki, jakin y NOR-NORK', icon: '🤲',
  intro: 'Verbos con QUIÉN lo hace (NORK) y QUÉ recibe (NOR). "Liburua dut" = tengo el libro. Si hay varias cosas, el auxiliar cambia: "liburuak ditut".',
  tables: [
    { title: 'ukan (haber/tener): 1 cosa, presente', hint: 'dut, duzu, du... para UN objeto.', rows: six(ukPres1, lab(nk, '+ 1 cosa')) },
    { title: 'ukan: varias cosas, presente', hint: 'Con varios objetos aparece -it-: ditut, dituzu...', rows: six(ukPresN, lab(nk, '+ varias cosas')) },
    { title: 'ukan: 1 cosa, pasado', hint: 'Pasado: nuen, zenuen, zuen...', rows: six(ukPast1, lab(nk, '+ 1 cosa (pasado)')) },
    { title: 'ukan: varias cosas, pasado', hint: 'Pasado con varios objetos: nituen, zenituen...', rows: six(ukPastN, lab(nk, '+ varias cosas (pasado)')) },
    ...verb6('eduki (tener)', 'Verbo tener, sinónimo de ukan en el habla.', ['daukat', 'daukazu', 'dauka', 'daukagu', 'daukazue', 'daukate'], ['neukan', 'zeneukan', 'zeukan', 'geneukan', 'zeneukaten', 'zeukaten']).map(t => ({ ...t, rows: t.rows.map((r, i) => ({ ...r, q: NOK[i][0].toUpperCase() + NOK[i].slice(1) })) })),
    ...verb6('jakin (saber)', 'Verbo saber.', ['dakit', 'dakizu', 'daki', 'dakigu', 'dakizue', 'dakite'], ['nekien', 'zenekien', 'zekien', 'genekien', 'zenekiten', 'zekiten']).map(t => ({ ...t, rows: t.rows.map((r, i) => ({ ...r, q: NOK[i][0].toUpperCase() + NOK[i].slice(1) })) })),
    { title: 'NOR-NORK: quién hace y a quién (presente)', hint: 'Combina el que hace (nik, zuk...) con el que recibe la acción (ni, zu, hura...). Ej.: "Nik zu ikusten zaitut" = yo te veo.', rows: nornork.map(([a, b, f]) => ({ q: `${SUBJ[a]} → ${OBJ[b]} (${a} → ${b})`, f })) },
  ].map(id),
});

/* Pack 3: NOR-NORI (izan) */
const nrSg = ['zait', 'zaizu', 'zaio', 'zaigu', 'zaizue', 'zaie'], nrPl = ['zaizkit', 'zaizkizu', 'zaizkio', 'zaizkigu', 'zaizkizue', 'zaizkie'];
const nrSgP = ['zitzaidan', 'zitzaizun', 'zitzaion', 'zitzaigun', 'zitzaizuen', 'zitzaien'], nrPlP = ['zitzaizkidan', 'zitzaizkizun', 'zitzaizkion', 'zitzaizkigun', 'zitzaizkizuen', 'zitzaizkien'];
const niLab = ['niri (a mí)', 'zuri (a ti)', 'hari (a él/ella)', 'guri (a nosotros)', 'zuei (a vosotros)', 'haiei (a ellos)'];
eu.packs.push({
  id: 'eu-nori', title: 'NOR-NORI: me gusta, me duele, me hace falta', icon: '💌',
  intro: 'Cosas que le pasan a alguien: "Niri gustatzen zait" (me gusta). La cosa es NOR y la persona es NORI. Si la cosa es plural: zaizkit.',
  tables: [
    { title: 'NOR-NORI: 1 cosa, presente', hint: 'zait, zaizu, zaio... (me, te, le...).', rows: six(nrSg, niLab) },
    { title: 'NOR-NORI: varias cosas, presente', hint: 'Con varias cosas: zaizkit, zaizkizu...', rows: six(nrPl, niLab) },
    { title: 'NOR-NORI: 1 cosa, pasado', hint: 'Pasado: zitzaidan, zitzaizun...', rows: six(nrSgP, niLab) },
    { title: 'NOR-NORI: varias cosas, pasado', hint: 'Pasado plural: zitzaizkidan...', rows: six(nrPlP, niLab) },
  ].map(id),
});

/* Pack 4: NOR-NORI-NORK (dizut, dizkiozute...) */
const NN = {
  presSg: { nik: { zuri: 'dizut', hari: 'diot', zuei: 'dizuet', haiei: 'diet' }, zuk: { niri: 'didazu', hari: 'diozu', guri: 'diguzu', haiei: 'diezu' }, hark: { niri: 'dit', zuri: 'dizu', hari: 'dio', guri: 'digu', zuei: 'dizue', haiei: 'die' }, guk: { zuri: 'dizugu', hari: 'diogu', zuei: 'dizuegu', haiei: 'diegu' }, zuek: { niri: 'didazue', hari: 'diozue', guri: 'diguzue', haiei: 'diezue' }, haiek: { niri: 'didate', zuri: 'dizute', hari: 'diote', guri: 'digute', zuei: 'dizuete', haiei: 'diete' } },
  presPl: { nik: { zuri: 'dizkizut', hari: 'dizkiot', zuei: 'dizkizuet', haiei: 'dizkiet' }, zuk: { niri: 'dizkidazu', hari: 'dizkiozu', guri: 'dizkiguzu', haiei: 'dizkiezu' }, hark: { niri: 'dizkit', zuri: 'dizkizu', hari: 'dizkio', guri: 'dizkigu', zuei: 'dizkizue', haiei: 'dizkie' }, guk: { zuri: 'dizkizugu', hari: 'dizkiogu', zuei: 'dizkizuegu', haiei: 'dizkiegu' }, zuek: { niri: 'dizkidazue', hari: 'dizkiozue', guri: 'dizkiguzue', haiei: 'dizkiezue' }, haiek: { niri: 'dizkidate', zuri: 'dizkizute', hari: 'dizkiote', guri: 'dizkigute', zuei: 'dizkizuete', haiei: 'dizkiete' } },
  pastSg: { nik: { zuri: 'nizun', hari: 'nion', zuei: 'nizuen', haiei: 'nien' }, zuk: { niri: 'zenidan', hari: 'zenion', guri: 'zeniguen', haiei: 'zenien' }, hark: { niri: 'zidan', zuri: 'zizun', hari: 'zion', guri: 'zigun', zuei: 'zizuen', haiei: 'zien' }, guk: { zuri: 'genizun', hari: 'genion', zuei: 'genizuen', haiei: 'genien' }, zuek: { niri: 'zenidaten', hari: 'zenioten', guri: 'zenigueten', haiei: 'zenieten' }, haiek: { niri: 'zidaten', zuri: 'zizuten', hari: 'zioten', guri: 'ziguten', zuei: 'zizueten', haiei: 'zieten' } },
  pastPl: { nik: { zuri: 'nizkizun', hari: 'nizkion', zuei: 'nizkizuen', haiei: 'nizkien' }, zuk: { niri: 'zenizkidan', hari: 'zenizkion', guri: 'zenizkiguen', haiei: 'zenizkien' }, hark: { niri: 'zizkidan', zuri: 'zizkizun', hari: 'zizkion', guri: 'zizkigun', zuei: 'zizkizuen', haiei: 'zizkien' }, guk: { zuri: 'genizkizun', hari: 'genizkion', zuei: 'genizkizuen', haiei: 'genizkien' }, zuek: { niri: 'zenizkidaten', hari: 'zenizkioten', guri: 'zenizkigueten', haiei: 'zenizkieten' }, haiek: { niri: 'zizkidaten', zuri: 'zizkizuten', hari: 'zizkioten', guri: 'zizkiguten', zuei: 'zizkizueten', haiei: 'zizkieten' } },
};
const nnTable = (key, title, hint, what) => ({
  title, hint,
  rows: Object.entries(NN[key]).flatMap(([a, m]) => Object.entries(m).map(([d, f]) => ({ q: `${a[0].toUpperCase() + a.slice(1)} → ${d} (${what})`, f, g: `${SUBJ[a]} ... ${DAT[d]}` }))),
});
const nnPer = (key, nk2, title, hint) => ({
  title, hint,
  rows: Object.entries(NN[key][nk2]).map(([d, f]) => ({ q: `${nk2[0].toUpperCase() + nk2.slice(1)} → ${d}`, f, g: `${SUBJ[nk2]} ... ${DAT[d]}` })),
});
eu.packs.push({
  id: 'eu-nnk', title: 'NOR-NORI-NORK: dizut, dizkiot, zion...', icon: '🎁',
  intro: 'El auxiliar más grande: alguien (NORK) da algo (NOR) a alguien (NORI). "Nik zuri liburua ematen dizut" = yo te doy el libro. Si das VARIAS cosas aparece -zki-: dizkizut. Empieza por una persona (nik, zuk, hark) y luego mezcla todo.',
  tables: [
    ...['nik', 'zuk', 'hark', 'guk', 'zuek', 'haiek'].map(p => nnPer('presSg', p, `NOR-NORI-NORK presente, 1 cosa: ${p}`, `Solo formas con "${p}" como el que da.`)),
    nnTable('presSg', 'Todos, presente, 1 cosa', 'Mezcla de todos los que dan (presente, un objeto).', '1 cosa'),
    nnTable('presPl', 'Todos, presente, varias cosas', 'Con -zki-: dizkizut, dizkiot...', 'varias cosas'),
    nnTable('pastSg', 'Todos, pasado, 1 cosa', 'Pasado: nion, zidan, zizun...', '1 cosa, pasado'),
    nnTable('pastPl', 'Todos, pasado, varias cosas', 'Pasado plural: zizkidan, nizkion...', 'varias cosas, pasado'),
  ].map(id),
});

/* ───────────── ENGLISH ───────────── */
const src = fs.readFileSync(path.join(__dirname, '..', 'englishVerbs-EFC', 'data.js'), 'utf8');
const IRR = new Function(src + ';return IRREGULAR_VERBS')();
const groups = {};
IRR.forEach(v => (groups[v.group] = groups[v.group] || []).push(v));
const GL = { 'A-A-A': 'iguales los tres', 'A-B-A': 'infinitivo = participio', 'A-B-B': 'pasado = participio', 'A-B-C': 'los tres distintos' };
const en = { lang: 'en', speech: 'en-GB', packs: [] };
let m = 0; const eid = t => { t.id = 'en' + (++m); return t; };
const PER = ['I', 'you', 'he / she', 'we', 'you (plural)', 'they'];
const conj = (title, hint, forms) => ({ title, hint, rows: six(forms, PER) });
en.packs.push({
  id: 'en-irregular', title: 'Irregular verbs (pasado y participio)', icon: '🇬🇧',
  intro: 'Los verbos irregulares no añaden -ed. Se aprenden en tres formas: infinitivo, pasado simple (yesterday I went) y participio (I have gone). Practica por grupos de parecido.',
  tables: Object.keys(groups).flatMap(g => {
    const vs = groups[g];
    return [
      { title: `Pasado simple (${GL[g] || g})`, hint: `Grupo ${g}`, rows: vs.map(v => ({ q: `${v.infinitive} (${v.meaning_es}) → pasado`, f: v.past_simple })) },
      { title: `Participio (${GL[g] || g})`, hint: `Grupo ${g}`, rows: vs.map(v => ({ q: `${v.infinitive} (${v.meaning_es}) → participio`, f: v.past_participle })) },
    ];
  }).map(eid),
});
en.packs.push({
  id: 'en-tenses', title: 'To be, to have, to do: presente, pasado, futuro', icon: '⏳',
  intro: 'Los tres verbos más usados y que más cambian. Los usarás como ayuda de todos los demás: I am working, she has finished, they did not come.',
  tables: [
    conj('to be: presente', 'am / are / is', ['am', 'are', 'is', 'are', 'are', 'are']),
    conj('to be: pasado', 'was / were', ['was', 'were', 'was', 'were', 'were', 'were']),
    conj('to be: futuro (will)', 'will + be para todos', ['will be', 'will be', 'will be', 'will be', 'will be', 'will be']),
    conj('to have: presente', 'have / has (has solo con he, she, it)', ['have', 'have', 'has', 'have', 'have', 'have']),
    conj('to have: pasado', 'had para todos', ['had', 'had', 'had', 'had', 'had', 'had']),
    conj('to do: presente', 'do / does', ['do', 'do', 'does', 'do', 'do', 'do']),
    conj('to do: pasado', 'did para todos', ['did', 'did', 'did', 'did', 'did', 'did']),
    conj('to go: presente perfecto', 'have/has gone', ['have gone', 'have gone', 'has gone', 'have gone', 'have gone', 'have gone']),
    conj('can / could (poder)', 'can en presente, could en pasado: mismo para todos', ['can', 'can', 'can', 'can', 'can', 'can']),
  ].map(eid),
});

/* ───────────── CASTELLANO ───────────── */
const ES_PER = ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos'];
const S = s => s.split(' ');
const V = [ // name, present, indefinido, (imperfecto), (futuro)
  ['ser', 'soy eres es somos sois son', 'fui fuiste fue fuimos fuisteis fueron', 'era eras era éramos erais eran', null],
  ['estar', 'estoy estás está estamos estáis están', 'estuve estuviste estuvo estuvimos estuvisteis estuvieron', null, null],
  ['ir', 'voy vas va vamos vais van', 'fui fuiste fue fuimos fuisteis fueron', 'iba ibas iba íbamos ibais iban', null],
  ['tener', 'tengo tienes tiene tenemos tenéis tienen', 'tuve tuviste tuvo tuvimos tuvisteis tuvieron', null, 'tendré tendrás tendrá tendremos tendréis tendrán'],
  ['hacer', 'hago haces hace hacemos hacéis hacen', 'hice hiciste hizo hicimos hicisteis hicieron', null, 'haré harás hará haremos haréis harán'],
  ['poder', 'puedo puedes puede podemos podéis pueden', 'pude pudiste pudo pudimos pudisteis pudieron', null, null],
  ['querer', 'quiero quieres quiere queremos queréis quieren', 'quise quisiste quiso quisimos quisisteis quisieron', null, null],
  ['decir', 'digo dices dice decimos decís dicen', 'dije dijiste dijo dijimos dijisteis dijeron', null, null],
  ['venir', 'vengo vienes viene venimos venís vienen', 'vine viniste vino vinimos vinisteis vinieron', null, null],
  ['saber', 'sé sabes sabe sabemos sabéis saben', 'supe supiste supo supimos supisteis supieron', null, null],
  ['dar', 'doy das da damos dais dan', 'di diste dio dimos disteis dieron', null, null],
  ['ver', 'veo ves ve vemos veis ven', 'vi viste vio vimos visteis vieron', 'veía veías veía veíamos veíais veían', null],
  ['poner', 'pongo pones pone ponemos ponéis ponen', 'puse pusiste puso pusimos pusisteis pusieron', null, null],
  ['salir', 'salgo sales sale salimos salís salen', 'salí saliste salió salimos salisteis salieron', null, null],
  ['traer', 'traigo traes trae traemos traéis traen', 'traje trajiste trajo trajimos trajisteis trajeron', null, null],
  ['oír', 'oigo oyes oye oímos oís oyen', 'oí oíste oyó oímos oísteis oyeron', null, null],
];
const es = { lang: 'es', speech: 'es-ES', packs: [] };
let k = 0; const sid = t => { t.id = 'es' + (++k); return t; };
const esT = [];
V.forEach(([v, p, i, im, fu]) => {
  esT.push({ title: `${v}: presente`, hint: 'Presente de indicativo.', rows: six(S(p), ES_PER) });
  esT.push({ title: `${v}: pretérito (ayer)`, hint: 'Pretérito indefinido: "ayer ...".', rows: six(S(i), ES_PER) });
  if (im) esT.push({ title: `${v}: imperfecto`, hint: 'Pretérito imperfecto: "antes ...".', rows: six(S(im), ES_PER) });
  if (fu) esT.push({ title: `${v}: futuro`, hint: 'Futuro: "mañana ...".', rows: six(S(fu), ES_PER) });
});
es.packs.push({
  id: 'es-irregular', title: 'Verbos irregulares en castellano', icon: '🇪🇸',
  intro: 'Los verbos irregulares cambian la raíz (tener: tengo, tuve) o son totalmente distintos (ir: voy, fui). Practica los más usados en presente, pretérito, imperfecto y futuro. Cuidado con las tildes.',
  tables: esT.map(sid),
});

/* ───────────── validate + write ───────────── */
let errors = 0, tables = 0, rows = 0;
for (const lang of [eu, en, es]) {
  for (const p of lang.packs) for (const t of p.tables) {
    tables++; rows += t.rows.length;
    const seen = new Set();
    t.rows.forEach(r => { if (!r.q || !r.f) { errors++; console.log('empty', t.title); } if (seen.has(r.q)) { errors++; console.log('dup q', t.title, r.q); } seen.add(r.q); });
    if (t.rows.length < 3) { errors++; console.log('too few rows', t.title); }
  }
  fs.writeFileSync(path.join(out, lang.lang + '.json'), JSON.stringify(lang));
}
console.log(`tables=${tables} rows=${rows} errors=${errors}`);
process.exit(errors ? 1 : 0);
