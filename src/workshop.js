// Мастерская: своя доска на глазах. Меняешь форму, размеры, хвост, кили, материал, рисунок и цвета, на пляже сразу стоит она.
import { icon } from './icons.js';
import { SHAPES, TAILS, FINS, MATS, ARTS, LIM, KEYS, fresh, stats, word, forge } from './forge.js';
import { paintBoard, DYE } from './paint.js';
import { plan } from './boards.js';

const $ = (s, r = document) => r.querySelector(s), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const C0 = ['#fff1d6', '#ff5a3c', '#12808c'], tmp = document.createElement('canvas'), tmp2 = document.createElement('canvas'); tmp.width = tmp2.width = 1024; tmp.height = tmp2.height = 512;
// образец рисунка: верх доски, вырезанный по центру
export function swatch(art, c, w = 92, h = 46, mat = 'foam') {
  let sd = 11; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), x = tmp.getContext('2d'), e = tmp2.getContext('2d'); x.globalCompositeOperation = 'source-over'; paintBoard({ art, mat, c: c || C0 }, x, e, R);
  const o = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1) + 0.5; o.width = w * k; o.height = h * k; o.style.width = w + 'px'; o.style.height = h + 'px'; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; const sw = Math.min(1024, 256 * w / h); q.drawImage(tmp, (1024 - sw) * 0.62, 0, sw, 256, 0, 0, o.width, o.height); return o;
}
const shapeSvg = (d) => { const L = 92, k = L / 2.9; return `<svg viewBox="0 0 34 100" class="plan"><path d="${plan({ own: true, ...d }, 17, 50, k * (d.len > 2.3 ? 1.06 : 1.2))}"/></svg>`; };
const finSvg = (n) => `<svg viewBox="0 0 48 30" class="fins"><path class="b" d="M4 26C10 20 38 20 44 26"/>${{ 1: [[24, 1]], 2: [[15, 0.85], [33, 0.85]], 3: [[11, 0.8], [24, 1], [37, 0.8]], 4: [[8, 0.75], [19, 0.75], [29, 0.75], [40, 0.75]] }[n].map(([x, s]) => `<path d="M${x - 4 * s} 22C${x - 3 * s} ${22 - 12 * s} ${x} ${22 - 17 * s} ${x + 5 * s} ${22 - 19 * s}C${x + 3 * s} ${22 - 12 * s} ${x + 4 * s} ${22 - 5 * s} ${x + 4 * s} 22Z"/>`).join('')}</svg>`;

// a: { save, store, audio, show(board), has(kind, id), lock(kind, id) }
export function createWorkshop(a) {
  const S = $('#panel section[data-p=forge] .body'), c = () => a.save.career; let own = null, wait = 0, more = false, slot = 0, built = false; const bars = {};
  const d = () => (c().bd ||= fresh()); { const x = c().bd; if (x) for (const [k, T, z] of [['shape', SHAPES, 'short'], ['tail', TAILS, 'squash'], ['fins', FINS, 3], ['mat', MATS, 'wood'], ['art', ARTS, 'stripe']]) if (!T[x[k]]) x[k] = z; }
  const board = () => (own ||= forge(d()));
  const touchUp = () => { own = null; if (wait) return; wait = requestAnimationFrame(() => { wait = 0; a.show(board()); a.store(); meter(); }); };
  function meter() { const v = stats(d()); KEYS.forEach((k, i) => { if (bars[k]) bars[k].style.width = clamp((v[i] - 0.8) / 0.42 * 100, 6, 100) + '%'; }); const w = $('.word', S); if (w) { const t = word(d()); w.textContent = t[0].toUpperCase() + t.slice(1); } }
  const group = (t, cls) => { const h = el('h4', '', t), g = el('div', 'opts ' + cls); return [h, g]; };
  function tiles(kind, list, draw, cls, val) {
    const g = el('div', 'opts ' + cls); for (const k of list) { const ok = a.has(kind, kind === 'fins' ? +k : k), b = el('button', (String(d()[kind]) === String(k) ? 'sel' : '') + (ok ? '' : ' lk')), q = draw(k); if (typeof q === 'string') b.innerHTML = q; else b.append(q); b.append(el('small', '', ok ? val(k) : a.lock(kind, kind === 'fins' ? +k : k) || 'награда')); b.title = ok ? val(k) : 'Награда: ' + a.lock(kind, kind === 'fins' ? +k : k); b.setAttribute('aria-pressed', String(d()[kind]) === String(k)); if (!ok) { const i = el('i', 'lock'); i.innerHTML = icon('crown'); b.append(i); }
      b.onclick = () => { if (!ok) { a.audio.tone(150, 0.1, 0.1, 'square'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } const x = d(); x[kind] = kind === 'fins' ? +k : k; if (kind === 'shape') { const s = SHAPES[k]; x.len = s.len; x.w = s.w; x.th = s.th; } a.audio.star(Object.keys(list).length + (kind.length % 5)); touchUp(); render(); }; g.append(b); } return g;
  }
  function slider(k, name, unit, f) { const r = el('label', 'sl'), i = el('input'), v = el('b'); i.type = 'range'; [i.min, i.max] = LIM[k]; i.step = (LIM[k][1] - LIM[k][0]) / 100; i.value = d()[k]; const put = () => { v.textContent = f(d()[k]) + unit; i.style.setProperty('--f', ((d()[k] - LIM[k][0]) / (LIM[k][1] - LIM[k][0]) * 100).toFixed(1) + '%'); }; i.oninput = () => { d()[k] = +i.value; put(); touchUp(); }; put(); r.append(el('span', '', name), i, v); return r; }
  function render() {
    built = true; const y = $('#panel').scrollTop, x = d(); S.innerHTML = ''; const st = el('div', 'st'); for (const [k, n] of [['sp', 'скорость'], ['tu', 'поворот'], ['pop', 'прыжок'], ['st', 'баланс']]) { const s = el('span'); s.innerHTML = icon(k); s.append(n); const w = el('div'); bars[k] = el('b'); w.append(bars[k]); st.append(s, w); } S.append(el('p', 'word'), st);
    { const [h] = group('Форма', ''); S.append(h, tiles('shape', Object.keys(SHAPES), (k) => shapeSvg({ ...x, shape: k, len: SHAPES[k].len, w: SHAPES[k].w }), 'shp', (k) => SHAPES[k].name)); }
    { const [h] = group('Рисунок', ''); S.append(h, tiles('art', Object.keys(ARTS), (k) => swatch(k, x.c, 82, 44), 'art', (k) => ARTS[k])); }
    { const [h] = group('Краски', ''); const p = el('div', 'dye'), tabs = el('div', 'slots'); ['Основа', 'Главный', 'Второй'].forEach((n, i) => { const b = el('button', i === slot ? 'sel' : ''); const s = el('i'); s.style.background = x.c[i]; b.append(s, n); b.onclick = () => { slot = i; render(); }; tabs.append(b); }); for (const q of DYE) { const b = el('button', x.c[slot] === q ? 'sel' : ''); b.style.background = q; b.setAttribute('aria-label', q); b.onclick = () => { x.c = x.c.map((v, i) => (i === slot ? q : v)); a.audio.star(2); touchUp(); render(); }; p.append(b); } S.append(h, tabs, p); }
    const m = el('button', 'btn more', more ? 'Спрятать точную настройку' : 'Точная настройка'); m.onclick = () => { more = !more; render(); }; S.append(m);
    if (more) { S.append(slider('len', 'Длина', ' м', (v) => v.toFixed(2).replace('.', ',')), slider('w', 'Ширина', ' см', (v) => Math.round(v * 200)), slider('th', 'Толщина', ' см', (v) => (v * 6.8).toFixed(1).replace('.', ',')));
      { const [h] = group('Хвост', ''); S.append(h, tiles('tail', Object.keys(TAILS), (k) => shapeSvg({ ...x, tail: k }).replace('0 0 34 100', '3 56 28 44'), 'tl4', (k) => TAILS[k][0])); } { const [h] = group('Кили', ''); S.append(h, tiles('fins', [1, 2, 3, 4], finSvg, 'fn4', (k) => FINS[k][0])); } { const [h] = group('Материал', ''); S.append(h, tiles('mat', Object.keys(MATS), (k) => swatch('none', [x.c[0], x.c[0], x.c[0]], 82, 40, k), 'mt4', (k) => MATS[k][0])); S.append(el('p', 'mline', MATS[x.mat][0] + ': ' + MATS[x.mat][2])); } }
    { const l = el('label', 'nm'), i = el('input'); i.type = 'text'; i.maxLength = 16; i.value = x.name; i.setAttribute('aria-label', 'Имя доски'); i.oninput = () => { x.name = i.value.trim() || 'Моя'; own = null; a.store(); }; l.append(el('span', '', 'Имя доски'), i); S.append(l); }
    meter(); $('#panel').scrollTop = y;
  }
  return { board, render, get built() { return built; }, reset() { own = null; } };
}
