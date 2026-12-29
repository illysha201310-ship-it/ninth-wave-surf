// Главный экран: куда идти, кто герой, что у него уже есть. Все числа берутся из сохранения, выдуманных нет.
// Сцену рисует hub.js, здесь только страница. Перерисовывается, когда что-то изменилось, а не каждый кадр.
import { icon } from './icons.js';
import { SHAPES } from './hydro.js';
import { ARTF } from './mastery.js';
import { GIFTS } from './dive.js';
import { KITS } from './kits.js';
import { ISLES } from './terrain.js';
import { STEPS } from './world.js';
import { EVENTS, rankOf } from './career.js';

const $ = (s, r = document) => r.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const S = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  map: S('<path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20Z"/><path d="M9 4v13.500M15 6.500V20"/>'), forge: S('<path d="M5 20C3 14 8 5 19 4c1 9-6 16-14 16Z"/><path d="M5 20 15 9"/>'),
  grow: S('<path d="M3 18c4 0 5-3 6-6s3-7 9-7"/><path d="M13.500 4.500 18.500 5l-1 5"/><path d="M3 21h18"/>'), col: S('<path d="M12 20c-6 0-9-4-9-8 0-5 4-8 9-8s9 3 9 8c0 4-3 8-9 8Z"/><path d="M12 20 6 6.500M12 20V4M12 20l6-13.500"/>'),
  set: S('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.400"/><circle cx="8.500" cy="17" r="2.400"/>'), lock: S('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
};
const TABS = [['map', 'Карта'], ['forge', 'Мастерская'], ['grow', 'Прокачка'], ['col', 'Коллекция'], ['set', 'Настройки']], FAM = { board: 'forge', me: 'grow' };
export const HUBP = { forge: 'board', board: 'board', rider: 'rider', grow: 'rider', me: 'rider', map: 'far', place: 'home', col: 'home', set: 'home' };

// a: { save, levelOf, dev, rider(), board(), owned(b), boards, stats(), hub, open(p), go(k), pickHero }
export function createHome(a) {
  const c = () => a.save.career, w = () => a.save.world, W = innerWidth; void W; let wait = '', prog = 0, ready = false, form = -1, sig = '';
  const tabs = $('#tabs'); for (const [k, n] of TABS) { const b = el('button'); b.dataset.p = k; b.innerHTML = IC[k]; b.append(el('span', '', n)); b.onclick = () => a.open(document.body.dataset.panel === k || FAM[document.body.dataset.panel] === k ? null : k); tabs.append(b); }
  $('#go').onclick = () => a.go('isle'); $('#gSurf').onclick = () => a.open('place'); $('#gDive').onclick = () => a.go('dive'); $('#hName').onclick = () => a.open('rider'); $('#hMe').onclick = () => a.open('me'); $('#tagB').onclick = () => a.open('forge'); $('#mapGo').onclick = () => a.go('isle');
  const nf = (n) => Math.round(n).toLocaleString('ru-RU'), left = () => EVENTS.filter((e) => e.id[0] === 'b' && c().won[e.id]).length;
  const line = (t, n, all, p) => { const b = el('button', 'cnt'); b.append(el('span', '', t), el('b', '', `${n}`), el('small', '', `из ${all}`)); b.style.setProperty('--k', all ? n / all : 0); b.onclick = () => a.open(p); return b; };

  function forms() { const F = $('#forms'); if (!F.children.length) { SHAPES.forEach((q, i) => { const b = el('button'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${q.d}"/></svg>`; b.title = q.name; b.setAttribute('aria-label', q.name); b.onclick = () => { form = form === i ? -1 : i; forms(); }; F.append(b); }); } [...F.children].forEach((b, i) => b.classList.toggle('sel', i === form)); const q = SHAPES[form]; $('#formT').textContent = q ? `${q.name}: ${q.how}` : 'Семь форм воды. На берегу зажигаются клавишей V'; }
  function draw() {
    const L = a.levelOf(a.save.xp), R = a.rider(), B = a.board(), G = (w().deep9 && w().deep9.r) || [], arts = Object.keys(ARTF).filter((k) => (c().arts || {})[k]), seen = w().seen || [], bl = a.boards.filter((b) => a.save.boards.includes(b.id) || b.own).length, step = STEPS[Math.min(w().step || 0, STEPS.length - 1)];
    const s = JSON.stringify([L, R.id, B.id, B.name, G, arts, seen, bl, w().step, a.save.stars, a.save.up, a.save.legends, c().won, a.save.gems, w().gift, ready]); if (s === sig) return; sig = s;
    $('#hName b').textContent = $('#hMeN').textContent = R.name; const kt = KITS[(w().gift || {})[R.id] || R.kit]; $('#hName small').textContent = [R.kind, kt && kt.name].filter(Boolean).join(', ');
    for (const e of document.querySelectorAll('.lvN')) e.textContent = L.l; for (const e of document.querySelectorAll('.lvBar')) e.style.transform = `scaleX(${Math.min(1, L.xp / L.need)})`; for (const e of document.querySelectorAll('.lvTxt')) e.textContent = `до ${L.l + 1}-го ещё ${nf(L.need - L.xp)}`;
    for (const [k, v] of Object.entries(a.stats())) $('#hs-' + k).style.transform = `scaleX(${v})`;
    $('#tagB b').textContent = B.name; $('#goSub').textContent = step && step.goal ? step.goal : `Рассветная и ещё ${ISLES.length - 1} островов`;
    $('#gSurf small').textContent = left() ? `Побеждено ${left()} из 9` : 'Заплыв, гонки, места'; $('#gDive small').textContent = `Находок ${G.length} из ${Object.keys(GIFTS).length}`;
    const C = $('#cnts'); C.innerHTML = ''; C.append(line('Доски', bl + (c().bd ? 1 : 0) + (c().shelf || []).length, a.boards.length + 1 + (c().shelf || []).length, 'board'), line('Реликвии', arts.length, Object.keys(ARTF).length, 'col'), line('Находки', G.length, Object.keys(GIFTS).length, 'col'), line('Острова', seen.length, ISLES.length, 'map'), line('Легенды', a.save.legends.length, 8, 'col'), line('Номера', left(), 9, 'col'));
    forms();
  }
  // коллекция: что найдено, что можно найти и как
  function col() {
    const B = $('#colB'); B.innerHTML = ''; const G = (w().deep9 && w().deep9.r) || [], row = (on, ic, n, t, col, k) => { const d = el('div', 'it' + (on ? '' : ' lk')); const i = el('i'); i.innerHTML = ic; if (col) i.style.setProperty('--c', col); const x = el('div'); x.append(el('b', '', n), el('p', '', t)); if (k != null && !on) { const p = el('u'); p.style.setProperty('--k', k); x.append(p); } d.append(i, x); return d; };
    const sec = (t, n, all) => { const h = el('h4', '', t); h.append(el('span', '', `${n} из ${all}`)); B.append(h); };
    { const K = Object.entries(ARTF), on = K.filter(([k]) => (c().arts || {})[k]); sec('Реликвии', on.length, K.length); for (const [k, q] of K) { const ok = !!(c().arts || {})[k], n = (c().artN || {})[k] || 0; B.append(row(ok, icon(q.ic), q.name, ok ? q.txt : `${q.how}. Сейчас ${n} из ${q.n}`, null, n / q.n)); } }
    { const K = Object.entries(GIFTS); sec('Находки глубин', G.length, K.length); for (const [k, q] of K) { const ok = G.includes(k); B.append(row(ok, IC.col, q.name, ok ? q.use || 'Вставка для своей доски' : `Ищи: ${q.where}`, q.c)); } }
    { sec('Легендарные волны', a.save.legends.length, 8); B.append(el('p', 'say', a.save.legends.length ? a.save.legends.join(', ') : 'Проезжай записанные волны в месте «Легенды» целиком, без падения')); }
    { const r = rankOf(c()); sec('Девять', left(), 9); B.append(el('p', 'say', r > 9 ? 'Пока без номера. Обойди девятого в гонках' : `Твой номер: ${r}`)); }
  }
  function map() { const s = w().seen || [], O = $('#isles'); O.innerHTML = ''; for (const I of ISLES) { const ok = s.includes(I.id), li = el('li', ok ? '' : 'lk'); li.append(el('b', '', ok ? I.name : 'Неоткрытый остров'), el('span', '', ok ? I.say : 'Доплыви, и он появится здесь')); O.append(li); } a.drawMap($('#mapC')); }

  // свободное место для героя: страница сама говорит сцене, где пусто
  const small = matchMedia('(max-width:860px) and (orientation:portrait),(max-height:520px) and (orientation:landscape)'); $('#devAt').append($('#devRow'));
  function layout() {
    const to = small.matches ? $('#meIn') : $('#prof'), pr = $('#profIn'); if (pr.parentNode !== to) to.append(pr);
    const p = document.body.dataset.panel, r = $('#hole').getBoundingClientRect(), W = innerWidth, H = innerHeight; let q = { x: r.x, y: r.y, w: r.width, h: r.height };
    if (p) { const P = $('#panel').getBoundingClientRect(), por = P.width > W * 0.8; q = por ? { x: 0, y: 0, w: W, h: P.top } : { x: P.right, y: 0, w: W - P.right, h: H * 0.92 }; } if (!a.hub) return; a.hub.hole(q); a.hub.focus = HUBP[p] || 'home';
  }
  const tag = $('#tagB'), v = a.v3(); let tx = -1, ty = -1;
  return {
    draw, col, map, layout, get wait() { return wait; },
    panel(p) { for (const b of tabs.children) { const on = b.dataset.p === p || FAM[p] === b.dataset.p; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); } if (p === 'col') col(); if (p === 'map' && ready) map(); layout(); },
    // честная готовность мира: доля собранных кусков
    progress(k, on) { prog = Math.max(prog, k); const g = $('#go'); if (on) { ready = true; prog = 1; g.classList.remove('wait'); $('#gDive').classList.remove('wait'); sig = ''; draw(); return; } g.classList.add('wait'); $('#gDive').classList.add('wait'); g.style.setProperty('--p', prog.toFixed(3)); if (wait) { const t = `Остров строится: ${Math.round(prog * 100)}%`; if (document.body.dataset.panel) a.say(t); else $('#goSub').textContent = t; } },
    hold(k) { wait = k; this.progress(prog); $('#go').classList.add('asked'); }, done() { wait = ''; $('#go').classList.remove('asked'); },
    tick() { if (document.body.dataset.panel) return; a.hub.at('board', v); const x = Math.round((v.x + 1) / 2 * innerWidth), y = Math.round((1 - v.y) / 2 * innerHeight); if (Math.abs(x - tx) + Math.abs(y - ty) < 2) return; tx = x; ty = y; tag.style.transform = `translate(${Math.min(x, innerWidth - tag.offsetWidth / 2 - 8)}px,${y}px) translate(-50%,-100%)`; },
  };
}
