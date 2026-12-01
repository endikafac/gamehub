/* Verbos - learn and practice verb forms (eu / en / es). Data: data/<lang>.json built by scripts/build-verbs.js */
const VerbMaster = (() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const LANGS = [
        { id: 'eu', icon: '🏔️', name: 'Euskera', sub: 'izan, ukan, dizkiot...' },
        { id: 'en', icon: '🇬🇧', name: 'English', sub: 'irregular verbs, to be/have/do' },
        { id: 'es', icon: '🇪🇸', name: 'Castellano', sub: 'verbos irregulares' },
    ];
    const LS = { lang: 'vm_lang', pack: 'vm_pack', prog: 'vm_prog' };
    const ROUND = 10;
    const cache = {};
    const st = { lang: 'eu', packId: null, data: null, round: null };

    const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
    const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } };
    const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const norm = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
    const strip = s => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
    const stars = p => (p >= 90 ? '★★★' : p >= 70 ? '★★☆' : p >= 50 ? '★☆☆' : '☆☆☆');

    function show(id) {
        document.querySelectorAll('.vm-screen').forEach(s => s.classList.toggle('active', s.id === id));
        window.scrollTo(0, 0);
    }

    async function loadLang(l) {
        if (!cache[l]) {
            const r = await fetch(`data/${l}.json`);
            if (!r.ok) throw new Error('No se pudo cargar ' + l);
            cache[l] = await r.json();
        }
        return cache[l];
    }
    const pack = () => st.data.packs.find(p => p.id === st.packId);
    const findTable = id => { for (const p of st.data.packs) { const t = p.tables.find(x => x.id === id); if (t) return t; } return null; };

    /* ── Home ───────────────────────────────────────────────── */
    function radio(container, items, current, onPick, build) {
        container.replaceChildren();
        items.forEach(it => {
            const b = el('button', 'vm-chip');
            b.type = 'button'; b.setAttribute('role', 'radio');
            b.setAttribute('aria-checked', String(it.id === current));
            build(b, it);
            b.addEventListener('click', () => onPick(it.id));
            container.appendChild(b);
        });
    }

    async function renderHome() {
        radio($('vm-langs'), LANGS, st.lang, pickLang, (b, l) => {
            b.appendChild(el('span', 'vm-ico', l.icon));
            const s = el('span'); s.appendChild(el('strong', null, l.name)); s.appendChild(el('br')); s.appendChild(el('small', null, l.sub)); b.appendChild(s);
        });
        try { st.data = await loadLang(st.lang); } catch (e) { $('vm-tables').textContent = 'No se pudieron cargar los verbos. Revisa tu conexión.'; return; }
        if (!pack()) st.packId = st.data.packs[0].id;
        radio($('vm-packs'), st.data.packs, st.packId, pickPack, (b, p) => {
            b.appendChild(el('span', 'vm-ico', p.icon)); b.appendChild(el('span', null, p.title));
        });
        $('vm-intro').textContent = pack().intro;
        const prog = load(LS.prog, {});
        const box = $('vm-tables'); box.replaceChildren();
        pack().tables.forEach(t => {
            const row = el('div', 'vm-trow');
            const top = el('div'); top.appendChild(el('strong', null, t.title)); top.appendChild(el('small', null, `${t.rows.length} formas`)); row.appendChild(top);
            const best = prog[t.id];
            const bs = el('span', 'vm-best', best == null ? 'Sin probar' : `${stars(best)} ${best}%`);
            bs.setAttribute('aria-label', best == null ? 'Sin probar' : `Mejor resultado ${best} por ciento`);
            row.appendChild(bs);
            const a = el('div', 'vm-trow-actions');
            [['Ver tabla', 'learn', 'vm-btn-primary'], ['Elegir', 'choose', 'vm-btn-ghost'], ['Escribir', 'type', 'vm-btn-ghost']].forEach(([lbl, act, cls]) => {
                const b = el('button', `vm-btn vm-small ${cls}`, lbl); b.type = 'button';
                b.addEventListener('click', () => (act === 'learn' ? openLearn(t.id) : startRound([t], act, t.id)));
                a.appendChild(b);
            });
            row.appendChild(a); box.appendChild(row);
        });
    }
    function pickLang(id) { st.lang = id; st.packId = null; save(LS.lang, id); renderHome(); }
    function pickPack(id) { st.packId = id; save(LS.pack, id); renderHome(); }

    /* ── Learn (table) ──────────────────────────────────────── */
    function say(text) {
        if (!('speechSynthesis' in window)) return;
        try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = st.data.speech; u.rate = 0.85; speechSynthesis.speak(u); } catch (_) { /* no voice */ }
    }
    function openLearn(tableId) {
        const t = findTable(tableId); st.learnId = tableId;
        $('vm-l-title').textContent = t.title; $('vm-l-hint').textContent = t.hint || '';
        const tb = $('vm-l-table'); tb.replaceChildren();
        const hasG = t.rows.some(r => r.g);
        const head = el('tr'); [hasG ? 'Quién / significado' : 'Quién', 'Forma', ''].forEach((h, i) => { const th = el('th', null, h); th.scope = 'col'; if (i === 2) th.setAttribute('aria-label', 'Escuchar'); head.appendChild(th); });
        const thead = el('thead'); thead.appendChild(head); tb.appendChild(thead);
        const body = el('tbody');
        t.rows.forEach(r => {
            const tr = el('tr');
            const c1 = el('td', null, r.q); if (r.g) { c1.appendChild(el('br')); c1.appendChild(el('small', null, r.g)); }
            tr.appendChild(c1); tr.appendChild(el('td', 'vm-form-cell', r.f));
            const c3 = el('td'); const b = el('button', 'vm-btn vm-btn-ghost vm-say', '🔊'); b.type = 'button'; b.setAttribute('aria-label', 'Escuchar ' + r.f);
            b.addEventListener('click', () => say(r.f)); c3.appendChild(b); tr.appendChild(c3); body.appendChild(tr);
        });
        tb.appendChild(body); show('vm-learn'); $('vm-l-title').focus();
    }

    /* ── Practice ───────────────────────────────────────────── */
    function startRound(tables, mode, progressId) {
        const rows = tables.flatMap(t => t.rows.map(r => ({ ...r, tt: t.title, tid: t.id })));
        const picked = shuffle(rows).slice(0, ROUND);
        st.round = { tables, mode, progressId, items: picked, i: 0, ok: 0, fails: [], streak: 0, best: 0, t0: Date.now(), done: false, pool: pack().tables.flatMap(t => t.rows.map(r => r.f)) };
        show('vm-play'); nextQ();
    }

    function options(item) {
        const r = st.round;
        const own = [...new Set(r.tables.flatMap(t => t.rows.map(x => x.f)))].filter(f => f !== item.f);
        let d = shuffle(own).slice(0, 3);
        if (d.length < 3) d = d.concat(shuffle([...new Set(r.pool)].filter(f => f !== item.f && !d.includes(f))).slice(0, 3 - d.length));
        return shuffle([item.f, ...d]);
    }

    function nextQ() {
        const r = st.round; const it = r.items[r.i];
        $('vm-p-count').textContent = `Pregunta ${r.i + 1} de ${r.items.length}`;
        $('vm-p-table').textContent = it.tt;
        $('vm-p-q').textContent = it.q;
        $('vm-p-gloss').textContent = it.g || '';
        const fb = $('vm-p-fb'); fb.hidden = true; fb.className = 'vm-feedback'; fb.textContent = '';
        $('vm-p-next').hidden = true;
        const opts = $('vm-p-opts'), form = $('vm-p-form'); opts.replaceChildren();
        if (r.mode === 'choose') {
            form.hidden = true; opts.hidden = false;
            options(it).forEach(f => {
                const b = el('button', 'vm-opt', f); b.type = 'button';
                b.addEventListener('click', () => answer(f, b));
                opts.appendChild(b);
            });
        } else {
            opts.hidden = true; form.hidden = false;
            const inp = $('vm-p-input'); inp.value = ''; inp.disabled = false; inp.lang = st.data.lang === 'eu' ? 'eu' : st.data.lang;
            form.querySelector('button').disabled = false;
        }
        $('vm-p-q').focus();
        if (r.mode === 'type') setTimeout(() => $('vm-p-input').focus(), 50);
    }

    function answer(given, btn) {
        const r = st.round; if (r.done) return;
        const it = r.items[r.i]; let ok = false, note = '';
        if (norm(given) === norm(it.f)) ok = true;
        else if (st.lang === 'es' && strip(given) === strip(it.f)) { ok = false; note = ' Ojo con la tilde.'; }
        const fb = $('vm-p-fb'); fb.hidden = false;
        if (ok) { r.ok++; r.streak++; r.best = Math.max(r.best, r.streak); fb.className = 'vm-feedback ok'; fb.textContent = '¡Correcto! ' + it.f; }
        else { r.streak = 0; r.fails.push(it); fb.className = 'vm-feedback bad'; fb.textContent = `Era: ${it.f}.${note}`; }
        if (r.mode === 'choose') {
            $('vm-p-opts').querySelectorAll('button').forEach(b => { b.disabled = true; if (norm(b.textContent) === norm(it.f)) b.classList.add('correct'); });
            if (!ok && btn) btn.classList.add('wrong');
        } else { $('vm-p-input').disabled = true; $('vm-p-form').querySelector('button').disabled = true; }
        const last = r.i === r.items.length - 1;
        const nx = $('vm-p-next'); nx.textContent = last ? 'Ver resultado' : 'Siguiente'; nx.hidden = false; nx.focus();
    }

    function advance() {
        const r = st.round; r.i++;
        if (r.i >= r.items.length) finish(); else nextQ();
    }

    function finish() {
        const r = st.round; r.done = true;
        const total = r.items.length, pct = Math.round(r.ok / total * 100);
        const prog = load(LS.prog, {});
        if (r.progressId && (prog[r.progressId] == null || pct > prog[r.progressId])) { prog[r.progressId] = pct; save(LS.prog, prog); }
        $('vm-res-stars').textContent = stars(pct);
        $('vm-res-msg').textContent = `${r.ok} de ${total} (${pct}%). Mejor racha: ${r.best}.`;
        const fails = $('vm-res-fails'); fails.replaceChildren();
        if (r.fails.length) {
            fails.appendChild(el('h3', null, 'Para repasar'));
            r.fails.forEach(f => fails.appendChild(el('p', null, `${f.q}: ${f.f}`)));
        }
        r.learnId = r.progressId; $('vm-res-learn').hidden = !r.progressId;
        show('vm-result'); $('vm-res-title').focus();
        try {
            const uid = window.PlatformAuth && PlatformAuth.currentUser ? PlatformAuth.currentUser.uid : null;
            if (uid && window.PlatformFirestore) {
                PlatformFirestore.updateGameStats(uid, 'verbMaster', {
                    correctAnswers: r.ok, totalQuestions: total, totalAttempts: total, bestStreak: r.best,
                    elapsedSeconds: Math.round((Date.now() - r.t0) / 1000), level: 1, operation: 'verbs',
                }).catch(() => {});
            }
        } catch (_) { /* guest mode */ }
    }

    /* ── Wiring ─────────────────────────────────────────────── */
    function init() {
        st.lang = load(LS.lang, 'eu'); st.packId = load(LS.pack, null);
        if (!LANGS.some(l => l.id === st.lang)) st.lang = 'eu';
        renderHome();
        $('vm-mix').addEventListener('click', () => startRound(pack().tables, 'choose', null));
        $('vm-l-back').addEventListener('click', () => { show('vm-home'); renderHome(); });
        $('vm-l-choose').addEventListener('click', () => startRound([findTable(st.learnId)], 'choose', st.learnId));
        $('vm-l-type').addEventListener('click', () => startRound([findTable(st.learnId)], 'type', st.learnId));
        $('vm-p-back').addEventListener('click', () => { st.round && (st.round.done = true); show('vm-home'); renderHome(); });
        $('vm-p-next').addEventListener('click', advance);
        $('vm-p-form').addEventListener('submit', e => { e.preventDefault(); const v = $('vm-p-input').value; if (v.trim()) answer(v); });
        $('vm-res-again').addEventListener('click', () => startRound(st.round.tables, st.round.mode, st.round.progressId));
        $('vm-res-learn').addEventListener('click', () => openLearn(st.round.learnId));
        $('vm-res-home').addEventListener('click', () => { show('vm-home'); renderHome(); });
    }
    return { init };
})();
