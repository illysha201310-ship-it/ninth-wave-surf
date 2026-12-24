// Три стёклышка действий: большая сила, ЛКМ, ПКМ. Значок сам меняется на то, что случится сейчас
import { icon, GLASS, mouse } from './icons.js';
import { VERBS } from './kits.js';

const $ = (s, r = document) => r.querySelector(s), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ULT = { elastic: 'u_elastic', thread: 'u_thread', mantis: 'u_mantis', ice: 'u_ice' };
export const fillIcons = (root = document) => { for (const e of root.querySelectorAll('[data-i]')) { const id = e.dataset.i; if (e.dataset.on !== id) { e.innerHTML = icon(id); e.dataset.on = id; } } };
export const key = (k) => `<kbd class="key">${k}</kbd>`;

export function createActs() {
  const box = $('#acts'), mk = (id, n, badge, cls = '') => { const d = document.createElement('div'); d.className = 'act ' + cls; d.id = id; d.innerHTML = `<div class="g"><svg class="peb" viewBox="0 0 80 80"><defs><clipPath id="cp${n}"><path d="${GLASS[n]}"/></clipPath></defs><path class="p0" d="${GLASS[n]}"/>${cls ? `<g clip-path="url(#cp${n})"><path class="lv" d="M-40 0c10-6 20-6 30 0s20 6 30 0 20-6 30 0 20 6 30 0 20-6 30 0 20 6 30 0V96H-40Z"/></g>` : ''}<path class="p1" pathLength="100" d="${GLASS[n]}"/></svg><div class="ic"></div>${badge}<div class="pips"></div></div><b></b>`; box.append(d); return { d, ic: $('.ic', d), b: $('b', d), pips: $('.pips', d), id: null, q: -1 }; };
  const U = mk('ku', 2, key('Shift'), 'ult'), A = mk('ka', 0, mouse(0)), B = mk('kb', 1, mouse(1)), pads = [['#pf', U], ['#pa', A], ['#pb', B]].map(([q, o]) => [$(q), o]); let lv = -1, tt = 0;
  const put = (o, id, name) => { if (o.id === id) return; const first = o.id == null; o.id = id; o.ic.innerHTML = icon(id); o.b.textContent = name; if (!first) { o.d.classList.remove('sw'); void o.d.offsetWidth; o.d.classList.add('sw'); } for (const [p, q] of pads) if (q === o && p) p.innerHTML = icon(id); };
  const cls = (o, c, on) => { const k = '_' + c; if (o[k] !== on) { o[k] = on; o.d.classList.toggle(c, on); } };
  return {
    kit(K) { box.style.setProperty('--c', K.K ? K.K.col : '#7ff0e0'); U.id = null; put(U, ULT[K.id] || 'u_flow', K.K ? K.K.u : 'Поток'); },
    update(dt, g, inp) {
      const K = g.kit, st = g.r.state, foot = st === 'foot' || st === 'dive'; tt += dt; put(A, K.v1.id, VERBS[K.v1.id]); put(B, K.v2.id, VERBS[K.v2.id]);
      cls(A, 'hot', !!K.v1.hot && !inp.a1); cls(A, 'down', !!inp.a1); cls(B, 'down', !!inp.a2); cls(A, 'off', K.rec > 0.15 && !inp.a1);
      const q = foot && K.sc > 0 ? K.sc : clamp(K.v2.q || 0, 0, 1); cls(B, 'load', q > 0.04); if (Math.abs(q - B.q) > 0.01) { B.q = q; B.d.style.setProperty('--q', q.toFixed(3)); }
      const n = K.K && K.K.ch ? K.K.ch : 0; if (A.pn !== n) { A.pn = n; A.pips.innerHTML = '<i></i>'.repeat(n); } if (n) { const c = Math.floor(K.ch + 0.02); if (A.pc !== c) { A.pc = c; [...A.pips.children].forEach((e, i) => e.classList.toggle('on', i < c)); } }
      const f = g.flowT > 0 ? g.flowT / g.flowMax : g.flow, ready = g.flow >= 1 && g.flowT <= 0; cls(U, 'ready', ready); cls(U, 'on', g.flowT > 0); if (Math.abs(f - lv) > 0.004 || f > 0.02) { lv = f; U.lv ||= $('.lv', U.d); U.lv.setAttribute('transform', `translate(${(-20 + 10 * Math.sin(tt * 1.6)).toFixed(1)} ${(82 - 84 * f).toFixed(1)})`); } cls(U, 'off', f < 0.03);
    },
  };
}

// волна-датчик: тихая рябь растёт в вал, пока море откликается
export function waveGauge() {
  const R = $('#res'), w = $('.w', R), b = $('.b', R); let last = -1; b.setAttribute('d', 'M2 66H298');
  return (f, t) => { if (Math.abs(f - last) < 0.004 && Math.abs(f - 0.5) > 0.6) return; last = f; const H = 7 + 50 * f, c = clamp((f - 0.25) / 0.75, 0, 1), x = 40 + 170 * f, by = 66, wob = 1.6 * Math.sin(t * 3); R.classList.toggle('full', f > 0.985);
    w.setAttribute('d', `M8 ${by}C${x * 0.45} ${by} ${x * 0.62} ${by - H * 0.55} ${x} ${by - H + wob}C${x + 16 + 14 * c} ${by - H - 2 + wob} ${x + 20 + 26 * c} ${by - H + 8 * c} ${x + 20 + 24 * c} ${by - H * (1 - 0.42 * c)}C${x + 14 + 10 * c} ${by - H * (1 - 0.18 * c)} ${x + 4} ${by - H * (1 - 0.30 * c)} ${x + 2} ${by - H * 0.45}C${x + 2} ${by - H * 0.18} ${x + 18} ${by} ${x + 60} ${by}Z`); };
}
export function bubbles() { const B = $('#breath'); B.innerHTML = icon('bubble').replace(/^/, '<i>').replace(/$/, '</i>').repeat(7); const L = [...B.children]; let was = -1; return (f) => { const n = Math.ceil(clamp(f, 0, 1) * 7); if (n === was) return; was = n; L.forEach((e, i) => e.classList.toggle('x', i >= n)); B.classList.toggle('low', n <= 2); }; }
