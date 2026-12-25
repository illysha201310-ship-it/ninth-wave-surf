// Карьера: начало игры, выбор стихии, лестница Девяти, итог гонки, альбом. Правила и тексты лежат в career.js, здесь только экраны.
import { icon, mouse } from './icons.js';
import { key } from './hud.js';
import { EL, MEET } from './elements.js';
import { FOES, NINE, TEAMS, EVENTS, KINDS, STORY, CREATURES, rankOf, openEvents, evById } from './career.js';
import { SHAPES, TAILS, FINS, MATS, ARTS } from './forge.js';
import { swatch } from './workshop.js';
import { TRACKS } from './track.js';

const $ = (s, r = document) => r.querySelector(s), fmt = (n) => Math.round(n).toLocaleString('ru-RU');
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const pic = (id, cls = '', alt = '') => { const i = el('img', cls); i.src = `pic/${id}.jpg`; i.alt = alt; i.draggable = false; i.onerror = () => i.classList.add('no'); return i; };
const FACE = { 'Ома': 'oma', 'Тик': 'tik', 'Рэй': 'ray', 'Юнь': 'yun', 'Тея': 'thea', 'Нерей': 'nereus' };
const ORD = ['', 'первое', 'второе', 'третье', 'четвёртое', 'пятое'];
const FIRST = ['fire', 'ice', 'wind', 'bolt']; // прилив отдаёт только Тея
export const needOf = (e) => (e.id === 'e1' ? 9 : e.id[0] === 'b' ? 1 : 2); // допуск берут первые двое, вызов только победой

// a: { save, store, audio, race(ev), openPanel, home(), sea(), board(), faces, rider(), refresh() }
export function createClub(a) {
  const box = $('#club'), say = $('#say'), S = a.save; let view = '', sel = null, talkQ = null, res9 = null;
  const C = () => S.career;
  const has = (k, v) => C().parts[k].includes(v);
  const show = (v) => { view = v; box.hidden = !v; box.dataset.v = v || ''; document.body.classList.toggle('club', !!v); box.scrollTop = 0; if (!v) box.innerHTML = ''; };
  const cta = (t, f, cls = 'cta') => { const b = el('button', cls, t); b.onclick = f; return b; };

  // ---------- разговор на берегу ----------
  function talk(id, then) { const L = STORY[id]; if (!L || C().seen['s_' + id]) { then(); return; } talkQ = { L, i: 0, id, then }; line(); }
  function line() {
    const q = talkQ, [who, txt] = q.L[q.i]; say.hidden = false; say.innerHTML = ''; const f = FACE[who]; say.classList.toggle('bare', !f && who !== 'Ты'); if (f) say.append(pic(f)); else if (who === 'Ты') { const i = el('img'); i.src = a.faces[S.rider] || ''; i.alt = ''; say.append(i); }
    say.append(el('b', '', who), el('p', '', txt)); const d = el('div'), b = el('button'); b.innerHTML = a.touch ? '' : key('E'); b.append(q.i < q.L.length - 1 ? 'Дальше' : 'Понятно'); b.onclick = nextLine; d.append(b); say.append(d); a.audio.tone(330 + 40 * (q.i % 3), 0.08, 0.05, 'triangle');
  }
  function nextLine() { const q = talkQ; if (!q) return; if (++q.i < q.L.length) { line(); return; } talkQ = null; say.hidden = true; C().seen['s_' + q.id] = 1; a.store(); q.then(); }

  // ---------- начало: герой, доска, урок, стихия, первая гонка ----------
  const lesson = () => a.race({ id: 'les', kind: 'lesson', name: 'Заводь', track: 'lesson', foes: [], el: null, les: 'water', seed: 2 });
  function go() { // главная кнопка меню: продолжает с того места, где остановились
    a.audio.start(); const c = C(); c.on = true; a.store(); if (c.tut <= 0) { ob('rider'); return; } if (c.tut === 1) { ob('forge'); return; } if (c.tut === 2) { lesson(); return; } if (c.tut === 3) { talk('water', pickEl); return; } if (c.tut === 4) { start('e1'); return; } if (c.tut === 5) { talk('e1', () => { c.tut = 6; a.store(); ladder(9); }); return; } ladder();
  }
  function ob(p) { document.body.classList.add('ob'); $('#obN').textContent = p === 'rider' ? 'Шаг 1 из 2' : 'Шаг 2 из 2'; $('#obT').textContent = p === 'rider' ? 'Кто поедет?' : 'Собери доску'; $('#obGo').textContent = p === 'rider' ? 'Дальше: доска' : 'В воду'; $('#obGo').onclick = () => { const c = C(); a.audio.tone(660, 0.12, 0.1); if (p === 'rider') { c.tut = 1; a.store(); ob('forge'); } else { c.tut = 2; a.store(); document.body.classList.remove('ob'); a.useOwn(); lesson(); } }; a.openPanel(p); }
  function pickEl() {
    show('el'); const w = el('div', 'pick'), h = el('header'); h.append(el('h2', '', 'Как море отвечает тебе?'), el('p', '', 'Одна сила сейчас. Остальные отдадут соперники, когда ты их обойдёшь')); w.append(h); const row = el('div', 'cards');
    for (const k of FIRST) { const E = EL[k], b = el('button', 'ecard'); b.style.setProperty('--c', E.col); b.innerHTML = `<i class="big">${icon('el_' + k)}</i>`; b.append(el('b', '', E.name)); const d = el('dl'); const tch = document.body.classList.contains('touch'); for (const [m, q] of [[tch ? icon(E.a[0]) : mouse(0), E.a], [tch ? icon(E.b[0]) : mouse(1), E.b], [tch ? icon(E.u[0]) : key('Shift'), E.u]]) { const t = el('dt'), v = el('dd'); t.innerHTML = m; v.append(el('strong', '', q[1]), ' ', q[q.length - 1]); d.append(t, v); } b.append(d); b.onclick = () => { const c = C(); c.el = k; if (!c.els.includes(k)) c.els.push(k); c.tut = 4; a.store(); a.audio.flow(); show(''); start('e1'); }; row.append(b); }
    w.append(row); box.innerHTML = ''; box.append(w); $('.ecard', box).focus({ preventScroll: true });
  }

  // ---------- старт события ----------
  function start(id) {
    const e = typeof id === 'string' ? evById(id) : id, c = C(), first = !c.seen['l_' + e.id], les = first ? { e1: 'lmb', e2: 'rmb', e3: 'ult' }[e.id] : null; c.seen['l_' + e.id] = 1; for (const f of e.foes) c.seen[f] = 1; c.seen['t_' + e.track] = 1; a.store(); show('');
    const ez = 1 - 0.015 * Math.min(4, c.lost[e.id] || 0); // проиграл: в следующий раз соперник чуть медленнее
    a.race({ ...e, pace: (e.pace || 1) * ez, goal9: e.goal9 && e.goal9 * ez ** 5, foes: e.foes.map((f) => FOES[f]), el: c.el, les, best: e.kind === 'speed' || e.kind === 'boss' ? c.best[e.id] : 0 });
  }

  // ---------- лестница ----------
  const nextRank = () => { const e = EVENTS.find((q) => !C().won[q.id]); return e ? e.rank || 9 : 1; };
  function badge(kind, v) { const d = el('span', 'gift'), T = { shape: ['boards', 'Чертёж', SHAPES[v] && SHAPES[v].name], mat: ['forge', 'Материал', MATS[v] && MATS[v][0]], fins: ['boards', 'Кили', FINS[v] && FINS[v][0]], tail: ['boards', 'Хвост', TAILS[v] && TAILS[v][0]], art: ['', 'Рисунок', ARTS[v]], el: ['el_' + v, 'Стихия', EL[v] && EL[v].name], rep: ['crown', 'Уважение', '+' + v], stars: ['star', 'Звёзды', '+' + v] }[kind]; if (kind === 'art') d.append(swatch(v, null, 64, 40)); else { const i = el('i'); i.innerHTML = icon(T[0]); if (kind === 'el') i.style.color = EL[v].col; d.append(i); } const t = el('span'); t.append(el('small', '', T[1]), el('b', '', T[2])); d.append(t); return d; }
  function elems() { const c = C(), d = el('div', 'elems'); if (!c.els.length) return d; d.append(el('small', '', 'Твоя стихия')); for (const k of Object.keys(EL)) { const own = c.els.includes(k), b = el('button', (k === c.el ? 'sel' : '') + (own ? '' : ' lk')); b.style.setProperty('--c', EL[k].col); b.innerHTML = icon('el_' + k); b.title = EL[k].name; b.setAttribute('aria-label', EL[k].name); b.disabled = !own; b.onclick = () => { c.el = k; a.store(); a.audio.star(3); ladder(sel); }; d.append(b); } d.append(el('b', '', EL[c.el].name)); return d; }
  function ladder(r) {
    const c = C(), my = rankOf(c); sel = r || sel || nextRank(); if (typeof r !== 'number' && !r) sel = nextRank(); show('ladder'); box.innerHTML = ''; const op = Object.fromEntries(openEvents(c).map((q) => [q.e.id, q]));
    const L = el('div', 'nine'), hd = el('header'); hd.append(el('h2', '', 'Девять'), el('p', '', my > 9 ? 'Ты пока без номера' : my === 1 ? 'Море слушает тебя' : `Твой номер: ${my}`)); L.append(hd); const ol = el('ol'); ol.style.setProperty('--w', Math.max(0.02, (10 - Math.min(10, my)) / 9));
    for (let n = 1; n <= 9; n++) { const F = FOES[NINE[9 - n]], T = TEAMS[F.team], beat = c.won['b' + n], li = el('li'), b = el('button', (n === sel ? 'sel ' : '') + (beat ? 'beat ' : '') + (op['b' + n].open || (n < 9 && op['e' + (11 - n)]?.open) ? '' : 'far')); b.style.setProperty('--t', T.col); b.append(el('u', '', String(n)), pic(F.id)); const t = el('span'); t.append(el('b', '', F.name + (F.id === 'aura' ? ' и Зефа' : '')), el('small', '', F.title)); b.append(t); if (beat) { const i = el('i'); i.innerHTML = icon('check'); b.append(i); } b.setAttribute('aria-pressed', n === sel); b.onclick = () => { a.audio.star(9 - n); ladder(n); }; li.append(b); ol.append(li); }
    L.append(ol); const back = cta('На берег', () => { show(''); a.home(); }, 'btn'); L.append(back);
    const F = FOES[NINE[9 - sel]], T = TEAMS[F.team], evs = EVENTS.filter((e) => e.rank === sel), cur = evs.find((e) => !c.won[e.id]) || evs[evs.length - 1], R = el('div', 'card9'); R.style.setProperty('--t', T.col);
    const hero = el('div', 'top9'); hero.append(pic('t_' + cur.track, 'bg'), pic(F.id, 'who')); const h = el('div', 'ttl'); h.append(el('small', '', `Команда «${T.name}»`), el('h2', '', F.name + (F.id === 'aura' ? ' и Зефа' : '')), el('p', '', F.bio)); hero.append(h); R.append(hero);
    const list = el('div', 'evs'); for (const e of evs) { const q = op[e.id], b = el('button', 'ev' + (e === cur ? ' cur' : '') + (q.won ? ' won' : '') + (q.open ? '' : ' lk')); const i = el('i'); i.innerHTML = icon(q.won ? 'check' : KINDS[e.kind][1]); const t = el('span'), bt = c.best[e.id]; t.append(el('small', '', `${e.id[0] === 'b' ? 'Вызов' : 'Допуск, ' + KINDS[e.kind][0].toLowerCase()}. ${TRACKS[e.track].name}`), el('b', '', e.name), el('em', '', q.won ? (bt ? `Лучшее время ${a.tc(bt)}` : 'Пройдено') : !q.open ? (e.id[0] === 'b' && evs[0] !== e && op[evs[0].id].open ? 'Сначала допуск' : 'Сначала те, кто ниже') : e.id[0] === 'b' ? 'Нужна победа' : 'Войди в первую двойку')); b.append(i, t); b.disabled = !q.open; b.onclick = () => start(e.id); list.append(b); } R.append(list);
    if (F.tell && cur.kind === 'boss') { const d = el('p', 'tell'); d.innerHTML = icon('help'); d.append(F.tell); R.append(d); } else if (cur.say) { const d = el('p', 'tell'); d.append(pic(cur.foes[0]), `${cur.say[0]}: «${cur.say[1]}»`); R.append(d); }
    const g = el('div', 'gifts'); if (!c.won[cur.id]) { for (const k in cur.give || {}) g.append(badge(k, cur.give[k])); g.append(badge('rep', cur.rep), badge('stars', cur.stars)); } R.append(g); const ft = el('div', 'foot9'); ft.append(elems()); if (op[cur.id].open) { const b = cta(c.won[cur.id] ? 'Ещё раз' : 'На старт', () => start(cur.id)); ft.append(b); } R.append(ft);
    const top = el('div', 'purse9'); top.innerHTML = `<span>${icon('crown')}${fmt(c.rep)}</span><span>${icon('star')}${fmt(S.stars)}</span>`; box.append(L, R, top); const f = $('.foot9 .cta', box); if (f) f.focus({ preventScroll: true });
  }

  // ---------- итог ----------
  function award(e, r) { // что получил игрок; возвращает список для экрана
    const c = C(), win = r.place <= needOf(e), first = win && !c.won[e.id], out = []; if (r.time && r.place && (e.kind === 'speed' || e.kind === 'boss') && (!c.best[e.id] || r.time < c.best[e.id])) { r.rec = !!c.best[e.id]; c.best[e.id] = r.time; }
    if (first) { c.won[e.id] = 1; c.rep += e.rep; S.stars += e.stars; out.push(['rep', e.rep], ['stars', e.stars]); for (const k in e.give || {}) { const v = e.give[k]; if (k === 'el') { if (c.els.includes(v)) { S.stars += 120; out.push(['stars', 120]); } else { c.els.push(v); out.unshift(['el', v]); } } else if (!c.parts[k].includes(v)) { c.parts[k].push(v); out.unshift([k, v]); } } }
    else if (win) { const n = Math.round(e.stars / 3); S.stars += n; out.push(['stars', n]); } else { c.rep += 10; out.push(['rep', 10]); } if (e.id === 'e1' && c.tut < 5) c.tut = 5; a.addXP(Math.min(9000, r.score || 0)); a.store(); return { win, first, out };
  }
  function done(r, e) { // r = null: вышел сам
    if (e.id === 'les') { const c = C(); if (c.tut < 3) c.tut = 3; a.store(); talk('water', pickEl); return; }
    if (!e.id) { a.home(); return; } if (!r) { if (C().tut >= 6) ladder(e.rank || 9); else a.home(); return; }
    const A = award(e, r); { const c = C(); if (A.win) delete c.lost[e.id]; else c.lost[e.id] = (c.lost[e.id] || 0) + 1; a.store(); } const F = FOES[e.foes[0].id || e.foes[0]], boss = e.kind === 'boss'; res9 = [r, e, A]; show('res'); box.innerHTML = ''; const P = el('div', 'res'); P.classList.toggle('win', A.win); const st = Math.min(5, r.place);
    P.append(el('small', '', `${KINDS[e.kind][0]}. ${e.name}`), el('h2', '', boss ? (A.win ? 'Номер твой' : 'Не сегодня') : r.place === 1 ? 'Победа' : `${ORD[st][0].toUpperCase() + ORD[st].slice(1)} место`));
    const ol = el('ol'); r.list.forEach((q, i) => { const li = el('li', q.me ? 'me' : ''); li.style.setProperty('--i', i); const im = q.me ? el('img') : pic(q.id); if (q.me) { im.src = a.faces[S.rider] || ''; im.alt = ''; } li.append(el('u', '', String(i + 1)), im, el('span', '', q.name), el('b', '', q.t ? a.tc(q.t) : e.kind === 'survive' ? (i === 0 ? 'устоял' : 'в воде') : fmt(q.p || 0))); ol.append(li); }); P.append(ol);
    if (boss && (A.win ? e.win : e.lose)) { const d = el('p', 'tell'); d.append(pic(F.id), `${F.name}: «${A.win ? e.win : e.lose}»`); P.append(d); }
    const g = el('div', 'gifts'); A.out.forEach(([k, v], i) => { const b = badge(k, v); b.style.setProperty('--i', i); g.append(b); }); P.append(g); const dl = el('dl'), bs = r.best || {}; for (const [k, v] of [r.rec && ['Новый рекорд', a.tc(r.time)], ['Перелётов', r.hops], ['Обгонов', r.passed], bs.name && ['Лучший трюк', bs.name], ['Падений', r.hits]].filter(Boolean)) dl.append(el('dt', '', k), el('dd', '', String(v))); P.append(dl);
    const row = el('div', 'foot9'); if (!A.win) row.append(cta('Ещё раз', () => start(e.id)), cta('К списку', next, 'btn')); else row.append(cta('Дальше', next), cta('Ещё раз', () => start(e.id), 'btn')); P.append(row); box.append(P); $('.cta', P).focus({ preventScroll: true }); if (A.win && A.out.length > 2) setTimeout(() => a.audio.ring(), 500);
  }
  function next() { const [, e, A] = res9, c = C(); show(''); if (e.id === 'e1') { talk('e1', () => { c.tut = 6; a.store(); ladder(9); }); return; } const L = () => { sel = null; ladder(); }; if (A.first && STORY[e.id]) talk(e.id, L); else if (A.win) L(); else ladder(e.rank); }

  // ---------- альбом ----------
  function album() {
    show('album'); box.innerHTML = ''; const c = C(), W = el('div', 'alb'), hd = el('header'); hd.append(el('h2', '', 'Альбом'), cta('На берег', () => { show(''); a.home(); }, 'btn')); W.append(hd);
    const sec = (t, n, all) => { const s = el('section'), h = el('h3', '', t); if (all) h.append(el('small', '', `${n} из ${all}`)); s.append(h); const g = el('div', 'grid'); s.append(g); W.append(s); return g; };
    { const K = Object.keys(EL), g = sec('Стихии', c.els.length, K.length); g.className = 'grid el'; for (const k of K) { const own = c.els.includes(k), E = EL[k], d = el('div', 'e' + (own ? '' : ' lk')); d.style.setProperty('--c', E.col); d.innerHTML = `<i>${icon('el_' + k)}</i>`; const t = el('div'); t.append(el('b', '', E.name)); for (const q of [E.a, E.b, E.u]) { const p = el('p'); p.innerHTML = icon(q[0]); p.append(el('span', '', `${q[1]}. ${q[q.length - 1]}`)); t.append(p); } d.append(t); g.append(d); } const m = el('ul', 'meet'); for (const [x, y, t] of MEET) { const li = el('li'); li.innerHTML = `<i style="color:${EL[x].col}">${icon('el_' + x)}</i><i style="color:${EL[y].col}">${icon('el_' + y)}</i>`; li.append(t); m.append(li); } g.after(m); }
    { const K = Object.keys(FOES), n = K.filter((k) => c.seen[k]).length, g = sec('Соперники', n, K.length); for (const k of K) { const F = FOES[k], ok = c.seen[k], d = el('figure', ok ? '' : 'lk'); d.style.setProperty('--t', TEAMS[F.team].col); d.append(pic(k)); const t = el('figcaption'); t.append(el('b', '', ok ? F.name : 'Не встречен'), el('small', '', ok ? (F.title || TEAMS[F.team].name) : TEAMS[F.team].name)); d.append(t); g.append(d); } }
    { const K = [...new Set(EVENTS.map((e) => e.track))], n = K.filter((k) => c.seen['t_' + k]).length, g = sec('Трассы', n, K.length); g.className = 'grid wide'; for (const k of K) { const ok = c.seen['t_' + k], d = el('figure', ok ? '' : 'lk'); d.append(pic('t_' + k)); const t = el('figcaption'); t.append(el('b', '', ok ? TRACKS[k].name : 'Закрыто')); d.append(t); g.append(d); } }
    { const P = [...Object.keys(SHAPES).map((k) => ['shape', k]), ...Object.keys(MATS).map((k) => ['mat', k]), ...Object.keys(ARTS).map((k) => ['art', k])], ok = P.filter(([k, v]) => has(k, v)); const g = sec('Чертежи, материалы, рисунки', ok.length, P.length); g.className = 'gifts'; for (const [k, v] of P) { const b = badge(k, v); if (!has(k, v)) b.classList.add('lk'); g.append(b); } }
    { const g = sec('Живность и мифы'); for (const [k, n, t] of CREATURES) { const d = el('figure'); d.append(pic('c_' + k)); const f = el('figcaption'); f.append(el('b', '', n), el('small', '', t)); d.append(f); g.append(d); } } box.append(W);
  }
  addEventListener('keydown', (e) => { if (talkQ && ['KeyE', 'Space', 'Enter'].includes(e.code) && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); nextLine(); return; } if (view && e.code === 'Escape' && (view === 'ladder' || view === 'album')) { e.stopImmediatePropagation(); show(''); a.home(); } }, true);
  return { go, ladder, album, done, start, pickEl, talk, close() { show(''); talkQ = null; say.hidden = true; document.body.classList.remove('ob'); }, get busy() { return !!view || !!talkQ; }, get talking() { return !!talkQ; }, get view() { return view; }, has, lock: (k, v) => { const e = EVENTS.find((q) => q.give && q.give[k] === v); return e ? FOES[NINE[9 - e.rank]].name : ''; },
    label() { const c = C(), r = rankOf(c); return c.tut === 0 ? 'Начать' : 'Продолжить'; void r; }, rank() { const r = rankOf(C()); return r > 9 ? 'без номера' : `номер ${r}`; } };
}
