/* Lecturas: short readings by level in es / en / eu. Data loads lazily per language+level. */
const Lecturas = (() => {
    const LANGS = [
        { id: 'es', name: 'Castellano', ico: '🇪🇸', speak: 'es-ES' },
        { id: 'en', name: 'English',    ico: '🇬🇧', speak: 'en-GB' },
        { id: 'eu', name: 'Euskara',    ico: '🏴',  speak: 'eu-ES' },
    ];
    const BANDS = [
        { l: 0, name: '5 a 7 años',   sub: 'Primeras lecturas', ico: '🧒' },
        { l: 1, name: '8 a 10 años',  sub: 'Primaria',          ico: '🎒' },
        { l: 2, name: '11 a 13 años', sub: 'Secundaria',        ico: '📚' },
        { l: 3, name: '14 a 17 años', sub: 'Bachillerato',      ico: '🎓' },
        { l: 4, name: '18 a 64 años', sub: 'Adultos',           ico: '🧑' },
        { l: 5, name: '65 o más',     sub: 'Mayores',           ico: '👵' },
    ];
    const CATS = {
        curiosity: ['Curiosidades', '🤔'], history: ['Historia', '🏛️'], sports: ['Deporte', '⚽'], astronomy: ['Astronomía', '🔭'],
        geography: ['Geografía', '🗺️'], nature: ['Naturaleza', '🌿'], science: ['Ciencia', '🔬'], culture: ['Cultura', '🎭'],
        food: ['Comida', '🍽️'], tech: ['Tecnología', '💻'], euskadi: ['Euskadi', '🏔️'], people: ['Personajes', '🧑‍🎓'],
    };
    const LS = { lang: 'lc_lang', band: 'lc_band', cats: 'lc_cats', mode: 'lc_mode', font: 'lc_font', read: 'lc_read' };
    const $ = id => document.getElementById(id);
    const st = { lang: 'es', band: 1, cats: new Set(['all']), mode: 'new', cur: null, qi: 0, score: 0, order: [] };
    const cache = new Map();
    let indexPromise = null;

    const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
    const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } };
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const rid = (lang, title) => lang + '|' + title;

    /* ── Data ─────────────────────────────────────────────── */
    function getIndex() {
        if (!indexPromise) indexPromise = fetch('data/index.json').then(r => r.ok ? r.json() : { parts: {} }).then(j => j.parts || {}).catch(() => ({}));
        return indexPromise;
    }
    async function loadPart(name) {
        if (cache.has(name)) return cache.get(name);
        let items = [];
        try {
            const r = await fetch('data/' + name + '.json');
            if (r.ok) { const d = await r.json(); items = (d.items || []).map(it => ({ ...it, lang: d.lang, level: +name.split('-')[1] })); }
        } catch (_) { /* offline/missing */ }
        cache.set(name, items);
        return items;
    }
    async function readings(lang, band) {
        const parts = (await getIndex())[lang + '-' + band] || [];
        return (await Promise.all(parts.map(loadPart))).flat();
    }

    /* ── Helpers ────────────────────────────────────────────── */
    const history = () => load(LS.read, {});
    function show(id) { document.querySelectorAll('.lc-screen').forEach(s => s.classList.toggle('active', s.id === id)); window.scrollTo({ top: 0 }); }
    const selCats = () => st.cats.has('all') ? null : st.cats;

    async function poolNow() {
        const h = history(), cats = selCats();
        const all = (await readings(st.lang, st.band)).filter(r => !cats || cats.has(r.c));
        const isRead = r => !!h[rid(r.lang, r.t)];
        return { all, fresh: all.filter(r => !isRead(r)), done: all.filter(isRead) };
    }

    /* ── Home ───────────────────────────────────────────────── */
    async function renderHome() {
        $('lc-langs').innerHTML = LANGS.map(l => `<button type="button" class="lc-chip" role="radio" aria-checked="${l.id === st.lang}" data-v="${l.id}"><span class="lc-ico" aria-hidden="true">${l.ico}</span>${l.name}</button>`).join('');
        $('lc-bands').innerHTML = BANDS.map(b => `<button type="button" class="lc-chip" role="radio" aria-checked="${b.l === st.band}" data-v="${b.l}"><span class="lc-ico" aria-hidden="true">${b.ico}</span><span>${b.name}<small>${b.sub}</small></span></button>`).join('');
        $('lc-cats').innerHTML = `<button type="button" class="lc-chip" aria-pressed="${st.cats.has('all')}" data-v="all"><span class="lc-ico" aria-hidden="true">✨</span>Todos</button>` +
            Object.entries(CATS).map(([id, [n, i]]) => `<button type="button" class="lc-chip" aria-pressed="${st.cats.has(id)}" data-v="${id}"><span class="lc-ico" aria-hidden="true">${i}</span>${n}</button>`).join('');
        document.querySelectorAll('#lc-modes .lc-chip').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === st.mode)));
        const p = await poolNow();
        $('lc-progress').textContent = p.all.length
            ? `Has leído ${p.done.length} de ${p.all.length} lecturas con esta selección.`
            : 'Todavía no hay lecturas para esta selección. Prueba con otros temas o niveles.';
    }

    async function startRead(forceTitle) {
        const err = $('lc-error'); err.hidden = true;
        const btn = $('lc-start'); btn.disabled = true;
        try {
            const p = await poolNow();
            let list = st.mode === 'new' ? p.fresh : st.mode === 'done' ? p.done : p.all;
            if (forceTitle) list = p.all.filter(r => r.t === forceTitle);
            if (st.cur && list.length > 1) list = list.filter(r => r.t !== st.cur.t);
            if (!list.length) {
                err.textContent = st.mode === 'new' && p.all.length
                    ? '¡Has leído todas las de esta selección! Elige «Ya leídas» o «Todas» para volver a leer.'
                    : st.mode === 'done' ? 'Aún no has leído ninguna con esta selección.' : 'No hay lecturas para esta selección todavía.';
                err.hidden = false; return false;
            }
            openReading(list[Math.floor(Math.random() * list.length)]);
            return true;
        } finally { btn.disabled = false; }
    }

    /* ── Reading ────────────────────────────────────────────── */
    function openReading(r) {
        stopSpeak();
        st.cur = r; st.qi = 0; st.score = 0;
        const c = CATS[r.c];
        $('lc-r-cat').textContent = c ? `${c[1]} ${c[0]}` : '';
        $('lc-r-title').textContent = r.t;
        const box = $('lc-r-text'); box.lang = r.lang;
        box.innerHTML = r.p.map(p => `<p>${esc(p)}</p>`).join('');
        applyFont();
        show('lc-read');
        $('lc-r-title').focus({ preventScroll: true });
    }
    function applyFont() { const f = load(LS.font, 1.35); document.documentElement.style.setProperty('--lc-font', f + 'rem'); }
    function bumpFont(d) { const f = Math.min(2.4, Math.max(1, +(load(LS.font, 1.35) + d).toFixed(2))); save(LS.font, f); applyFont(); }

    let speaking = false;
    function stopSpeak() { if ('speechSynthesis' in window) speechSynthesis.cancel(); speaking = false; $('lc-speak')?.setAttribute('aria-pressed', 'false'); }
    function toggleSpeak() {
        if (!('speechSynthesis' in window)) { flash('Tu navegador no puede leer en voz alta.'); return; }
        if (speaking) return stopSpeak();
        const lang = LANGS.find(l => l.id === st.cur.lang).speak;
        const voice = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
        if (!voice && st.cur.lang === 'eu') { flash('Tu dispositivo no tiene voz en euskera. Puedes instalar una en los ajustes del sistema.'); return; }
        const u = new SpeechSynthesisUtterance(st.cur.p.join('. ')); u.lang = lang; if (voice) u.voice = voice; u.rate = 0.9;
        u.onend = u.onerror = () => { speaking = false; $('lc-speak').setAttribute('aria-pressed', 'false'); };
        speaking = true; $('lc-speak').setAttribute('aria-pressed', 'true'); speechSynthesis.speak(u);
    }
    function flash(msg) { alertInline(msg); }
    function alertInline(msg) { let n = document.getElementById('lc-toast'); if (!n) { n = document.createElement('p'); n.id = 'lc-toast'; n.setAttribute('role', 'status'); n.className = 'lc-feedback'; $('lc-read').appendChild(n); } n.textContent = msg; setTimeout(() => { n.textContent = ''; }, 5000); }

    /* ── Questions ─────────────────────────────────────────── */
    function startQuiz() {
        stopSpeak();
        st.qi = 0; st.score = 0; show('lc-quiz'); renderQ();
    }
    function renderQ() {
        const q = st.cur.q[st.qi];
        st.order = shuffle([0, 1, 2, 3]); st.answered = false;
        $('lc-q-count').textContent = `Pregunta ${st.qi + 1} de ${st.cur.q.length}`;
        $('lc-q-text').textContent = q.q; $('lc-q-text').lang = st.cur.lang;
        $('lc-q-opts').innerHTML = st.order.map(oi => `<button type="button" class="lc-opt" data-oi="${oi}" lang="${st.cur.lang}">${esc(q.o[oi])}</button>`).join('');
        $('lc-q-fb').hidden = true; $('lc-q-next').hidden = true;
        $('lc-q-text').focus({ preventScroll: true });
    }
    function answerQ(oi) {
        if (st.answered) return; st.answered = true;
        const q = st.cur.q[st.qi], ok = oi === q.a;
        document.querySelectorAll('.lc-opt').forEach(b => { b.disabled = true; const i = +b.dataset.oi; if (i === q.a) b.classList.add('correct'); else if (i === oi) b.classList.add('wrong'); });
        if (ok) st.score++;
        const fb = $('lc-q-fb'); fb.textContent = ok ? '¡Correcto! 🎉' : 'Casi. Vuelve a mirar el texto: la respuesta es «' + q.o[q.a] + '».'; fb.hidden = false;
        const n = $('lc-q-next'); n.hidden = false; n.textContent = st.qi + 1 >= st.cur.q.length ? 'Ver resultado' : 'Siguiente'; n.focus();
    }
    function nextQ() { if (st.qi + 1 >= st.cur.q.length) return finish(); st.qi++; renderQ(); }

    function finish() {
        const n = st.cur.q.length, stars = st.score === n ? 3 : st.score >= n / 2 ? 2 : 1;
        const h = history(); const k = rid(st.cur.lang, st.cur.t);
        h[k] = { t: st.cur.t, l: st.cur.lang, b: st.cur.level, c: st.cur.c, d: new Date().toISOString().slice(0, 10), s: st.score, n, r: ((h[k] && h[k].r) || 0) + 1 };
        save(LS.read, h);
        $('lc-res-stars').textContent = '⭐'.repeat(stars);
        $('lc-res-msg').textContent = `Has acertado ${st.score} de ${n}. ` + ['', 'Léela otra vez y fíjate en los detalles.', '¡Muy bien!', '¡Lectura perfecta!'][stars];
        show('lc-result'); $('lc-res-title').focus({ preventScroll: true });
    }

    /* ── Library ───────────────────────────────────────────── */
    function renderLibrary() {
        const items = Object.values(history()).filter(r => r.l === st.lang).sort((a, b) => b.d.localeCompare(a.d));
        const lang = LANGS.find(l => l.id === st.lang).name;
        $('lc-lib-info').textContent = items.length ? `${items.length} lecturas leídas en ${lang}. Pulsa «Leer otra vez» para repetir una.` : `Todavía no has leído ninguna lectura en ${lang}.`;
        $('lc-lib-list').innerHTML = items.map(r => `<div class="lc-lib-item"><span>${esc(r.t)}<small>${CATS[r.c] ? CATS[r.c][1] + ' ' + CATS[r.c][0] : ''} · ${BANDS[r.b] ? BANDS[r.b].name : ''} · ${r.d} · ${r.s}/${r.n} · leída ${r.r} ${r.r === 1 ? 'vez' : 'veces'}</small></span><button type="button" class="lc-btn lc-btn-ghost lc-small" data-t="${esc(r.t)}" data-b="${r.b}">Leer otra vez</button></div>`).join('');
        $('lc-reset').hidden = !items.length;
        show('lc-lib');
    }
    async function rereadFromLibrary(title, band) {
        const all = await readings(st.lang, band);
        const r = all.find(x => x.t === title); if (r) openReading(r);
    }

    /* ── Wiring ────────────────────────────────────────────── */
    function platformLang() {
        const pl = (window.PlatformI18n && PlatformI18n.currentLanguage) || 'es-ES';
        return pl.startsWith('en') ? 'en' : pl.startsWith('eu') ? 'eu' : 'es';
    }
    function init() {
        st.lang = load(LS.lang, null) || platformLang(); st.band = load(LS.band, 1); st.mode = load(LS.mode, 'new');
        const c = load(LS.cats, ['all']); st.cats = new Set(c.length ? c : ['all']);
        renderHome();
        $('lc-langs').addEventListener('click', e => { const b = e.target.closest('.lc-chip'); if (!b) return; st.lang = b.dataset.v; save(LS.lang, st.lang); renderHome(); });
        $('lc-bands').addEventListener('click', e => { const b = e.target.closest('.lc-chip'); if (!b) return; st.band = +b.dataset.v; save(LS.band, st.band); renderHome(); });
        $('lc-cats').addEventListener('click', e => {
            const b = e.target.closest('.lc-chip'); if (!b) return; const id = b.dataset.v;
            if (id === 'all') st.cats = new Set(['all']); else { st.cats.delete('all'); st.cats.has(id) ? st.cats.delete(id) : st.cats.add(id); if (!st.cats.size) st.cats = new Set(['all']); }
            save(LS.cats, [...st.cats]); renderHome();
        });
        $('lc-modes').addEventListener('click', e => { const b = e.target.closest('.lc-chip'); if (!b) return; st.mode = b.dataset.mode; save(LS.mode, st.mode); renderHome(); });
        $('lc-start').addEventListener('click', () => startRead());
        $('lc-library').addEventListener('click', renderLibrary);
        $('lc-lib-back').addEventListener('click', () => { show('lc-home'); renderHome(); });
        $('lc-lib-list').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) rereadFromLibrary(b.dataset.t, +b.dataset.b); });
        $('lc-reset').addEventListener('click', () => {
            if (!confirm('¿Borrar tu historial de lecturas en este idioma?')) return;
            const h = history(); Object.keys(h).forEach(k => { if (h[k].l === st.lang) delete h[k]; }); save(LS.read, h); renderLibrary();
        });
        $('lc-read-back').addEventListener('click', () => { stopSpeak(); show('lc-home'); renderHome(); });
        $('lc-smaller').addEventListener('click', () => bumpFont(-0.15));
        $('lc-bigger').addEventListener('click', () => bumpFont(0.15));
        $('lc-speak').addEventListener('click', toggleSpeak);
        $('lc-done').addEventListener('click', startQuiz);
        $('lc-q-opts').addEventListener('click', e => { const b = e.target.closest('.lc-opt'); if (b) answerQ(+b.dataset.oi); });
        $('lc-q-next').addEventListener('click', nextQ);
        $('lc-next-read').addEventListener('click', async () => { if (!(await startRead())) { show('lc-home'); renderHome(); $('lc-error').hidden = false; } });
        $('lc-again').addEventListener('click', () => openReading(st.cur));
        $('lc-res-home').addEventListener('click', () => { show('lc-home'); renderHome(); });
        window.addEventListener('pagehide', stopSpeak);
    }
    return { init };
})();
