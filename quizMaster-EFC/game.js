/* QuizMaster: age-banded learning quiz. Question banks load lazily per category+level. */
const QuizMaster = (() => {
    const BANDS = [
        { l: 0, name: '5 a 7 años',   sub: 'Peques',          ico: '🧒' },
        { l: 1, name: '8 a 10 años',  sub: 'Primaria',        ico: '🎒' },
        { l: 2, name: '11 a 13 años', sub: 'Secundaria',      ico: '📚' },
        { l: 3, name: '14 a 17 años', sub: 'Bachillerato',    ico: '🎓' },
        { l: 4, name: '18 a 64 años', sub: 'Adultos',         ico: '🧑' },
        { l: 5, name: '65 o más',     sub: 'Mayores',         ico: '👵' },
    ];
    const CATS = [
        { id: 'general',   name: 'Cultura general', ico: '🌍' },
        { id: 'history',   name: 'Historia',        ico: '🏛️' },
        { id: 'geography', name: 'Geografía',       ico: '🗺️' },
        { id: 'science',   name: 'Ciencia',         ico: '🔬' },
        { id: 'nature',    name: 'Naturaleza',      ico: '🌿' },
        { id: 'math',      name: 'Matemáticas',     ico: '➗' },
        { id: 'astronomy', name: 'Astronomía',      ico: '🔭' },
        { id: 'tech',      name: 'Tecnología',      ico: '💻' },
        { id: 'language',  name: 'Lengua',          ico: '📖' },
        { id: 'arts',      name: 'Arte y música',   ico: '🎨' },
        { id: 'sports',    name: 'Deportes',        ico: '⚽' },
        { id: 'news',      name: 'Actualidad',      ico: '📰' },
    ];
    const LS = { band: 'qm_band', cats: 'qm_cats', len: 'qm_len', missed: 'qm_missed', seen: 'qm_seen', streak: 'qm_streak' };
    const $ = id => document.getElementById(id);
    const st = { band: 2, cats: new Set(['all']), len: 10, run: null, available: CATS.filter(c => c.id !== 'news') };
    const cache = new Map();

    const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
    const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } };
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const today = () => new Date().toISOString().slice(0, 10);

    /* ── Data (lazy, in parts) ─────────────────────────────── */
    let index = null;
    async function getIndex() {
        if (index) return index;
        try { const r = await fetch('data/index.json'); index = r.ok ? (await r.json()).parts : {}; }
        catch (_) { index = {}; }
        return index;
    }
    // Loads one part file (e.g. "history-3" or "history-3-2")
    async function loadPart(name) {
        if (cache.has(name)) return cache.get(name);
        let items = [];
        try {
            const r = await fetch('data/' + name + '.json');
            if (r.ok) {
                const d = await r.json(), now = today(), cat = name.split('-')[0];
                items = (d.items || []).map((it, i) => ({ ...it, id: name + '#' + i, cat })).filter(it => !it.x || it.x >= now);
            }
        } catch (_) { /* offline or missing: treated as empty */ }
        cache.set(name, items);
        return items;
    }
    const levelsFor = band => band >= 2 ? [band, band - 1] : [band];

    // One random part per category+level first; the rest only if more questions are needed.
    async function poolFor(cat, band, need) {
        const idx = await getIndex();
        const groups = levelsFor(band).map(l => shuffle([...(idx[cat + '-' + l] || [])]));
        const pool = [];
        let round = 0;
        while (pool.length < need && groups.some(g => g.length > round)) {
            const names = groups.map(g => g[round]).filter(Boolean);
            (await Promise.all(names.map(loadPart))).forEach(l => pool.push(...l));
            round++;
        }
        return pool;
    }

    async function buildQuiz(cats, band, len) {
        const seen = new Set(load(LS.seen, []));
        const need = Math.ceil(len / cats.length) + 10;
        const per = await Promise.all(cats.map(async c => {
            const all = await poolFor(c, band, need);
            return shuffle(all.filter(q => !seen.has(q.id))).concat(shuffle(all.filter(q => seen.has(q.id))));
        }));
        // Round-robin across categories so topics are mixed
        const out = [];
        let i = 0;
        while (out.length < len && per.some(p => p.length > i)) {
            for (const p of per) { if (p[i] && out.length < len) out.push(p[i]); }
            i++;
        }
        return shuffle(out);
    }

    /* ── Screens ────────────────────────────────────────────── */
    function show(id) {
        document.querySelectorAll('.qm-screen').forEach(s => s.classList.toggle('active', s.id === id));
        window.scrollTo({ top: 0 });
    }
    function renderHome() {
        $('qm-bands').innerHTML = BANDS.map(b =>
            `<button type="button" class="qm-band" role="radio" aria-checked="${b.l === st.band}" data-l="${b.l}"><span class="qm-ico" aria-hidden="true">${b.ico}</span><span>${b.name}<small>${b.sub}</small></span></button>`).join('');
        $('qm-cats').innerHTML =
            `<button type="button" class="qm-chip" aria-pressed="${st.cats.has('all')}" data-c="all"><span class="qm-ico" aria-hidden="true">✨</span>Todos</button>` +
            st.available.map(c => `<button type="button" class="qm-chip" aria-pressed="${st.cats.has(c.id)}" data-c="${c.id}"><span class="qm-ico" aria-hidden="true">${c.ico}</span>${c.name}</button>`).join('');
        document.querySelectorAll('#qm-lens .qm-chip').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.len === st.len)));
        const s = load(LS.streak, { n: 0, last: '' });
        const alive = s.last === today() || s.last === daysAgo(1);
        $('qm-streak').textContent = alive && s.n > 0 ? `🔥 Racha: ${s.n} ${s.n === 1 ? 'día' : 'días'} seguidos` : 'Juega hoy para empezar tu racha 🔥';
        const missed = load(LS.missed, []);
        $('qm-review').hidden = missed.length === 0;
        $('qm-review').textContent = `Repasar falladas (${missed.length})`;
    }
    function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }

    function selectedCats() {
        return st.cats.has('all') ? st.available.map(c => c.id) : [...st.cats];
    }

    async function start(review) {
        const err = $('qm-error'); err.hidden = true;
        const btn = $('qm-start'); btn.disabled = true; btn.textContent = 'Cargando…';
        try {
            let questions;
            if (review) {
                const ids = load(LS.missed, []);
                const byFile = {};
                ids.forEach(id => { const [f] = id.split('#'); (byFile[f] = byFile[f] || []).push(id); });
                const lists = await Promise.all(Object.keys(byFile).map(loadPart));
                questions = shuffle(lists.flat().filter(q => ids.includes(q.id))).slice(0, st.len);
            } else {
                questions = await buildQuiz(selectedCats(), st.band, st.len);
            }
            if (!questions.length) { err.textContent = 'No hay preguntas disponibles para esta selección todavía. Prueba con otros temas.'; err.hidden = false; return; }
            st.run = { qs: questions, i: 0, correct: 0, wrong: [], t0: Date.now(), review: !!review, streak: 0, best: 0 };
            show('qm-play');
            renderQuestion();
        } finally { btn.disabled = false; btn.textContent = 'Empezar'; }
    }

    function renderQuestion() {
        const r = st.run, q = r.qs[r.i];
        const order = shuffle([0, 1, 2, 3]);
        r.cur = { q, order, answered: false };
        const c = CATS.find(x => x.id === q.cat);
        $('qm-q-cat').textContent = c ? `${c.ico} ${c.name}` : '';
        $('qm-question').textContent = q.q;
        $('qm-options').innerHTML = order.map((oi, pos) =>
            `<button type="button" class="qm-opt" data-oi="${oi}"><span class="k" aria-hidden="true">${pos + 1}</span><span>${esc(q.o[oi])}</span></button>`).join('');
        $('qm-feedback').hidden = true; $('qm-next').hidden = true;
        $('qm-counter').textContent = `${r.i + 1}/${r.qs.length}`;
        const pct = Math.round(r.i / r.qs.length * 100);
        $('qm-progress-bar').style.width = pct + '%'; $('qm-progress').setAttribute('aria-valuenow', pct);
        $('qm-question').focus({ preventScroll: true });
    }

    function answer(oi) {
        const r = st.run, cur = r.cur; if (!cur || cur.answered) return;
        cur.answered = true;
        const q = cur.q, ok = oi === q.a;
        document.querySelectorAll('.qm-opt').forEach(b => {
            b.disabled = true;
            const i = +b.dataset.oi;
            if (i === q.a) b.classList.add('correct'); else if (i === oi) b.classList.add('wrong');
        });
        const missed = new Set(load(LS.missed, []));
        const seen = load(LS.seen, []); seen.push(q.id);
        save(LS.seen, seen.slice(-3000));
        if (ok) { r.correct++; r.streak++; r.best = Math.max(r.best, r.streak); missed.delete(q.id); }
        else { r.streak = 0; r.wrong.push(q); missed.add(q.id); }
        save(LS.missed, [...missed].slice(-200));
        const fb = $('qm-feedback');
        fb.innerHTML = `<strong>${ok ? '¡Correcto! 🎉' : 'Casi. La respuesta es: ' + esc(q.o[q.a])}</strong>${esc(q.e)}`;
        fb.hidden = false;
        const next = $('qm-next'); next.hidden = false;
        next.textContent = r.i + 1 >= r.qs.length ? 'Ver resultado' : 'Siguiente';
        next.focus();
    }

    function next() {
        const r = st.run;
        if (r.i + 1 >= r.qs.length) return finish();
        r.i++; renderQuestion();
    }

    function finish() {
        const r = st.run, total = r.qs.length, elapsed = Math.round((Date.now() - r.t0) / 1000);
        const pct = r.correct / total;
        const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
        $('qm-r-stars').textContent = '⭐'.repeat(stars) || '💪';
        $('qm-r-score').textContent = `${r.correct} de ${total} correctas`;
        $('qm-r-msg').textContent = ['¡Sigue practicando, cada fallo enseña!', 'Buen comienzo, vas por buen camino.', '¡Muy bien!', '¡Excelente!'][stars];
        $('qm-r-missed').innerHTML = r.wrong.length
            ? '<h3>Para repasar</h3>' + r.wrong.map(q => `<div class="qm-missed"><p><strong>${esc(q.q)}</strong></p><p class="ans">✔ ${esc(q.o[q.a])}</p><p>${esc(q.e)}</p></div>`).join('')
            : '';
        // daily streak
        const s = load(LS.streak, { n: 0, last: '' });
        if (s.last !== today()) { s.n = s.last === daysAgo(1) ? s.n + 1 : 1; s.last = today(); save(LS.streak, s); }
        $('qm-progress-bar').style.width = '100%';
        show('qm-results');
        $('qm-r-title').focus?.();
        try {
            const uid = window.PlatformAuth && PlatformAuth.currentUser ? PlatformAuth.currentUser.uid : null;
            if (uid && window.PlatformFirestore) {
                PlatformFirestore.updateGameStats(uid, 'quizMaster', {
                    correctAnswers: r.correct, totalQuestions: total, totalAttempts: total,
                    bestStreak: r.best, elapsedSeconds: elapsed, level: st.band + 1, operation: 'quiz',
                }).catch(() => {});
            }
        } catch (_) { /* guest mode */ }
    }

    /* ── Wiring ─────────────────────────────────────────────── */
    function init() {
        st.band = load(LS.band, 2); st.len = load(LS.len, 10);
        const c = load(LS.cats, ['all']); st.cats = new Set(c.length ? c : ['all']);
        renderHome();
        $('qm-bands').addEventListener('click', e => { const b = e.target.closest('.qm-band'); if (!b) return; st.band = +b.dataset.l; save(LS.band, st.band); renderHome(); });
        $('qm-cats').addEventListener('click', e => {
            const b = e.target.closest('.qm-chip'); if (!b) return;
            const id = b.dataset.c;
            if (id === 'all') st.cats = new Set(['all']);
            else { st.cats.delete('all'); st.cats.has(id) ? st.cats.delete(id) : st.cats.add(id); if (!st.cats.size) st.cats = new Set(['all']); }
            save(LS.cats, [...st.cats]); renderHome();
        });
        $('qm-lens').addEventListener('click', e => { const b = e.target.closest('.qm-chip'); if (!b) return; st.len = +b.dataset.len; save(LS.len, st.len); renderHome(); });
        $('qm-start').addEventListener('click', () => start(false));
        $('qm-review').addEventListener('click', () => start(true));
        $('qm-options').addEventListener('click', e => { const b = e.target.closest('.qm-opt'); if (b) answer(+b.dataset.oi); });
        $('qm-next').addEventListener('click', next);
        $('qm-quit').addEventListener('click', () => { if (confirm('¿Salir del quiz? Se perderá el progreso actual.')) { show('qm-home'); renderHome(); } });
        $('qm-again').addEventListener('click', () => start(st.run && st.run.review));
        $('qm-home-btn').addEventListener('click', () => { show('qm-home'); renderHome(); });
        document.addEventListener('keydown', e => {
            if (!$('qm-play').classList.contains('active')) return;
            if (e.key >= '1' && e.key <= '4' && st.run && !st.run.cur.answered) {
                const b = document.querySelectorAll('.qm-opt')[+e.key - 1]; if (b) answer(+b.dataset.oi);
            }
        });
        // hide categories with no data (checked lazily on first start; news stays hidden until it has files)
    }

    return { init };
})();
