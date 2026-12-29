// Доски: форма, рисунок, характер
import { INLAY } from './forge.js';
import * as THREE from '../vendor/three.module.js';
import { paintBoard, PAINTS } from './paint.js';

// sp скорость, tu поворот, pop прыжок, st устойчивость (1 = обычная). perk читает game.js
export const BOARDS = [
  { id: 'wood', name: 'Щепка', price: 0, sp: 1.0, tu: 1.0, pop: 1.0, st: 1.0, perk: 'Ровная во всём. С неё начинают', len: 1.95, w: 0.27, shape: 'short', trail: '#ffffff' },
  { id: 'fish', name: 'Рыбка', price: 0, sp: 0.98, tu: 1.22, pop: 1.0, st: 0.98, perk: 'Срезы и катбэки дают в 1,5 раза больше', len: 1.75, w: 0.3, shape: 'fish', trail: '#ffb3d1' },
  { id: 'long', name: 'Дедушкин лонг', price: 0, sp: 0.95, tu: 0.82, pop: 0.88, st: 1.35, perk: 'Хэнг-тен ×2, прощает кривые приземления', len: 2.75, w: 0.31, shape: 'long', trail: '#ffe9c9' },
  { id: 'bolt', name: 'Молния', price: 60, sp: 1.16, tu: 1.04, pop: 1.03, st: 0.92, perk: 'Самая быстрая на прямой', len: 1.95, w: 0.25, shape: 'gun', trail: '#ffe14a' },
  { id: 'shark', name: 'Акула', price: 110, sp: 1.08, tu: 1.0, pop: 1.0, st: 1.15, perk: 'Гребёт на четверть быстрее всех', len: 2.05, w: 0.29, shape: 'short', trail: '#cfe3ea', fin: true },
  { id: 'ice', name: 'Ледышка', price: 160, sp: 1.07, tu: 1.12, pop: 1.05, st: 0.9, perk: 'Скользит: не теряет скорость на подъёме', len: 1.9, w: 0.28, shape: 'square', trail: '#d6f6ff', opacity: 0.82 },
  { id: 'neon', name: 'Неон-86', price: 230, sp: 1.08, tu: 1.08, pop: 1.05, st: 1.0, perk: 'Труба заряжает поток вдвое быстрее', len: 1.95, w: 0.27, shape: 'short', trail: '#ff4fd8', emissive: 1.0 },
  { id: 'lava', name: 'Лавовая корка', price: 320, sp: 1.12, tu: 1.0, pop: 1.1, st: 1.0, perk: 'Поток длится на 60% дольше', len: 1.98, w: 0.28, shape: 'gun', trail: '#ff8a3c', emissive: 1.0, pulse: true },
  { id: 'foil', name: 'Парящая', price: 420, sp: 1.1, tu: 0.98, pop: 1.18, st: 1.02, perk: 'Летит над водой: прыжки выше, падение мягче', len: 1.6, w: 0.27, shape: 'square', trail: '#bfe9ff', foil: 0.62 },
  { id: 'galaxy', name: 'Галактика', price: 600, sp: 1.15, tu: 1.15, pop: 1.15, st: 1.1, perk: 'Вращения и сальто на треть быстрее', len: 2.0, w: 0.28, shape: 'fish', trail: '#b79bff', emissive: 0.9, pulse: true },
];

const OUT = { // полуширина от хвоста (0) к носу (1)
  short: [[0, 0.42], [0.06, 0.62], [0.25, 0.92], [0.5, 1], [0.72, 0.86], [0.88, 0.5], [0.96, 0.22], [1, 0.02]],
  fish: [[0, 0.62], [0.06, 0.74], [0.25, 0.96], [0.5, 1], [0.72, 0.9], [0.88, 0.58], [0.96, 0.28], [1, 0.02]],
  long: [[0, 0.5], [0.05, 0.68], [0.25, 0.94], [0.5, 1], [0.75, 0.95], [0.9, 0.74], [0.97, 0.42], [1, 0.04]],
  gun: [[0, 0.06], [0.06, 0.36], [0.25, 0.82], [0.48, 1], [0.7, 0.82], [0.88, 0.42], [0.96, 0.16], [1, 0.01]],
  square: [[0, 0.7], [0.03, 0.78], [0.25, 0.95], [0.5, 1], [0.75, 0.92], [0.92, 0.7], [0.98, 0.5], [1, 0.4]],
};
OUT.needle = [[0, 0.08], [0.06, 0.32], [0.25, 0.78], [0.45, 1], [0.66, 0.84], [0.84, 0.46], [0.94, 0.17], [1, 0.005]];
const TAIL = { squash: [[0, 0.42], [0.06, 0.62]], pin: [[0, 0.04], [0.06, 0.34]], swallow: [[0, 0.62], [0.06, 0.74]], square: [[0, 0.7], [0.05, 0.78]] };
const outline = (b) => (b.own ? [...(TAIL[b.tail] || TAIL.squash), ...OUT[b.shape].slice(2)] : OUT[b.shape]), swal = (b) => (b.own ? b.tail === 'swallow' : b.shape === 'fish');
function width(p, t) {
  for (let i = 1; i < p.length; i++) if (t <= p[i][0]) {
    const [a, wa] = p[i - 1], [b, wb] = p[i], k = (t - a) / (b - a);
    const wp = p[Math.max(0, i - 2)][1], wn = p[Math.min(p.length - 1, i + 1)][1];
    const r = 0.5 * (2 * wa + (wb - wp) * k + (2 * wp - 5 * wa + 4 * wb - wn) * k * k + (3 * wa - wp - 3 * wb + wn) * k ** 3);
    return Math.max(0.01, r);
  }
  return 0.01;
}
export const rocker = (b, x) => { const t = x / b.len + 0.5; return (t > 0.55 ? 0.17 * ((t - 0.55) / 0.45) ** 2.2 : 0) + (t < 0.2 ? 0.05 * ((0.2 - t) / 0.2) ** 2 : 0); };

export const half = (b, t) => width(outline(b), t) * b.w; // половина ширины доски, t от хвоста к носу
// контур сверху для значков: cx, cy центр, k точек на метр, нос вверх
export function plan(b, cx, cy, k) { const ol = outline(b), sw = swal(b), P = [], N = 34; for (const m of [1, -1]) for (let i = 0; i <= N; i++) { const t = m > 0 ? i / N : 1 - i / N; P.push([cx + m * width(ol, t) * b.w * k, cy - (t - 0.5) * b.len * k]); } if (sw) P.push([cx, cy + (0.5 * b.len - 0.24) * k]); return 'M' + P.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z'; }
function shell(b) {
  const NI = 72, NJ = 40, pos = [], uv = [], idx = [], ol = outline(b), sw = swal(b), bite = ((b.d && b.d.df) || []).filter((q) => q.k === 'chip' && !(q.f >= 0.5)); // открытый скол выгрызает кант
  for (let i = 0; i <= NI; i++) {
    const t = i / NI, w = width(ol, t) * b.w, th = 0.034 * (b.th || 1) * Math.min(1, 0.35 + 3 * Math.min(t + 0.1, 1 - t));
    for (let j = 0; j <= NJ; j++) {
      const a = j / NJ * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      let x = (t - 0.5) * b.len;
      if (sw) x += 0.24 * Math.max(0, 1 - t / 0.16) * (1 - Math.min(1, Math.abs(c) * 1.25)); // хвост ласточкой
      let cut = 1; if (Math.abs(c) > 0.45) for (const q of bite) if (c * q.y < 0) cut -= 0.2 * Math.exp(-(((t - q.a) * b.len / 0.05) ** 2)) * (Math.abs(c) - 0.45) / 0.55;
      pos.push(x, rocker(b, x) + Math.sign(s) * Math.pow(Math.abs(s), 0.6) * th, c * w * cut);
      const top = j <= NJ / 2; uv.push(t, top ? 0.505 + 0.49 * (c + 1) / 2 : 0.005 + 0.49 * (c + 1) / 2);
      if (i < NI && j < NJ) { const p = i * (NJ + 1) + j, q = p + NJ + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
    }
  }
  const cap = pos.length / 3; pos.push(-b.len / 2 + (sw ? 0.24 : 0), rocker(b, -b.len / 2), 0); uv.push(0.01, 0.75);
  for (let j = 0; j < NJ; j++) idx.push(cap, j, j + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Рисунки. Полотно 1024×512: верхняя половина = дека, нижняя = дно. Нос справа.
const PAINT = {
  wood(c, e, R) {
    for (const y of [0, 256]) {
      c.fillStyle = y ? '#b9763e' : '#d99a57'; c.fillRect(0, y, 1024, 256);
      for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(110,58,22,${0.08 + R() * 0.2})`; c.lineWidth = 1 + R() * 2.5; c.beginPath(); const Y = y + R() * 256; c.moveTo(0, Y); c.bezierCurveTo(340, Y + R() * 26 - 13, 680, Y + R() * 26 - 13, 1024, Y + R() * 14 - 7); c.stroke(); }
      c.fillStyle = '#6e3516'; for (let k = 1; k < 5; k++) c.fillRect(0, y + k * 51, 1024, 2);
    }
    c.fillStyle = '#e6452e'; c.fillRect(640, 0, 70, 512); c.fillStyle = '#fff1d6'; c.fillRect(718, 0, 16, 512);
    c.fillStyle = '#fff1d6'; c.beginPath(); c.arc(480, 128, 46, 0, 7); c.fill(); c.fillStyle = '#e6452e'; c.beginPath(); c.arc(480, 128, 36, 0, 7); c.fill();
  },
  fish(c) {
    c.fillStyle = '#ff5d8f'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#12b5b0'; c.fillRect(0, 128, 1024, 128); c.fillStyle = '#ffd84d'; c.fillRect(0, 256, 1024, 256);
    c.save(); c.translate(560, 128); for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.fillStyle = i % 2 ? '#fff6dc' : '#ffd84d'; c.beginPath(); c.moveTo(0, 0); c.lineTo(210, -26); c.lineTo(210, 26); c.fill(); } c.fillStyle = '#ff5d8f'; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fill(); c.restore();
  },
  long(c) {
    const s = ['#5b2a5e', '#a8325c', '#e4553f', '#f58b3c', '#fcc04d', '#ffe9b0']; s.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 171, 0, 172, 512); });
    c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(700, 128, 70, 0, 7); c.fill();
    c.strokeStyle = c.fillStyle = '#2b1030'; c.lineWidth = 12; c.beginPath(); c.moveTo(120, 150); c.quadraticCurveTo(330, 110, 470, 132); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; c.lineWidth = 9; c.beginPath(); c.moveTo(470, 132); c.quadraticCurveTo(470 + Math.cos(a) * 60, 132 + Math.sin(a) * 60, 470 + Math.cos(a + 0.35) * 105, 132 + Math.sin(a + 0.35) * 95); c.stroke(); }
    c.fillStyle = '#fff1d6'; c.fillRect(0, 126, 1024, 4);
  },
  bolt(c) {
    c.fillStyle = '#15161c'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#ffd400';
    for (const y of [0, 256]) { c.beginPath(); [[120, 60], [470, 60], [420, 112], [760, 96], [640, 142], [980, 128], [560, 206], [620, 156], [330, 176], [400, 126]].forEach(([a, b], i) => (i ? c.lineTo(a, b + y) : c.moveTo(a, b + y))); c.fill(); }
    c.fillStyle = '#ffd400'; for (let i = 0; i < 6; i++) { c.save(); c.translate(20 + i * 30, 0); c.transform(1, 0, 0.35, 1, 0, 0); c.fillRect(0, 0, 13, 512); c.restore(); }
  },
  shark(c) {
    const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#e9f0f2'); g.addColorStop(0.16, '#5e7886'); g.addColorStop(0.5, '#3d5563'); g.addColorStop(0.84, '#5e7886'); g.addColorStop(1, '#e9f0f2');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 256); c.fillStyle = '#eef4f5'; c.fillRect(0, 256, 1024, 256);
    for (const m of [1, -1]) { c.save(); c.translate(0, 128); c.scale(1, m); c.fillStyle = '#fff'; c.beginPath(); c.arc(850, 48, 17, 0, 7); c.fill(); c.fillStyle = '#11181c'; c.beginPath(); c.arc(855, 48, 9, 0, 7); c.fill(); c.strokeStyle = '#22333d'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(690 - i * 24, 62, 34, -0.9, 0.9); c.stroke(); } c.restore(); }
    c.fillStyle = '#b3263a'; c.fillRect(820, 330, 150, 108); c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(822 + i * 21, 330); c.lineTo(843 + i * 21, 330); c.lineTo(832 + i * 21, 362); c.fill(); c.beginPath(); c.moveTo(822 + i * 21, 438); c.lineTo(843 + i * 21, 438); c.lineTo(832 + i * 21, 406); c.fill(); }
  },
  ice(c, e, R) {
    const g = c.createLinearGradient(0, 0, 1024, 512); g.addColorStop(0, '#8fdcff'); g.addColorStop(0.5, '#eefcff'); g.addColorStop(1, '#6cc3f2'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 34; i++) { let x = R() * 1024, y = R() * 512; c.strokeStyle = `rgba(255,255,255,${0.4 + R() * 0.6})`; c.lineWidth = 1 + R() * 5; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += R() * 110 - 45; y += R() * 80 - 40; c.lineTo(x, y); } c.stroke(); }
    e.fillStyle = '#0c3040'; e.fillRect(0, 0, 1024, 512);
  },
  neon(c, e) {
    c.fillStyle = '#0d0620'; c.fillRect(0, 0, 1024, 512);
    for (const q of [c, e]) {
      for (const y of [0, 256]) {
        q.lineWidth = 3; q.strokeStyle = '#7a2cff'; for (let i = 0; i < 20; i++) { q.beginPath(); q.moveTo(i * 54, y); q.lineTo(i * 54, y + 256); q.stroke(); } for (let i = 0; i < 6; i++) { q.beginPath(); q.moveTo(0, y + 25 + i * 41); q.lineTo(1024, y + 25 + i * 41); q.stroke(); }
        const g = q.createLinearGradient(420, 0, 760, 0); g.addColorStop(0, '#ff2bd1'); g.addColorStop(1, '#ffd23f'); q.fillStyle = g;
        for (let i = 0; i < 9; i++) { const X = 430 + i * 36, h = Math.sqrt(Math.max(0, 1 - ((X - 590) / 172) ** 2)) * 92; q.fillRect(X, y + 128 - h, 12 + i * 2.2, h * 2); }
        q.fillStyle = '#23f0ff'; q.fillRect(0, y, 1024, 15); q.fillRect(0, y + 241, 1024, 15);
      }
    }
  },
  lava(c, e, R) {
    c.fillStyle = '#1d1210'; c.fillRect(0, 0, 1024, 512); const P = Array.from({ length: 64 }, () => [R() * 1024, R() * 512]);
    const im = c.getImageData(0, 0, 1024, 512), ie = e.getImageData(0, 0, 1024, 512);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) { let a = 1e9, b = 1e9; for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < a) { b = a; a = d; } else if (d < b) b = d; } const k = Math.max(0, 1 - (Math.sqrt(b) - Math.sqrt(a)) / 17), i = (y * 1024 + x) * 4; if (k > 0) { im.data[i] = ie.data[i] = 255 * Math.min(1, k * 1.6); im.data[i + 1] = ie.data[i + 1] = 190 * k * k; im.data[i + 2] = ie.data[i + 2] = 50 * k ** 4; } }
    c.putImageData(im, 0, 0); e.putImageData(ie, 0, 0);
  },
  foil(c) {
    c.fillStyle = '#f4f7f8'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#1b2a33'; c.fillRect(0, 0, 330, 256); c.fillStyle = '#ff5a3c'; c.fillRect(340, 0, 14, 256);
    c.fillStyle = '#1b2a33'; for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) { c.beginPath(); c.arc(410 + i * 30, 16 + j * 28, 3 + i * 0.9, 0, 7); c.fill(); }
    c.fillStyle = '#ff5a3c'; c.beginPath(); c.moveTo(1024, 40); c.lineTo(800, 128); c.lineTo(1024, 216); c.fill();
  },
  galaxy(c, e, R) {
    c.fillStyle = '#0b0726'; c.fillRect(0, 0, 1024, 512); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const x = 60 + R() * 900, y = 256 * (R() < 0.5 ? 0 : 1) + 128 + Math.sin(x * 0.009) * 60 + R() * 60 - 30, r = 50 + R() * 110, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, ['rgba(255,80,190,.35)', 'rgba(80,120,255,.4)', 'rgba(120,255,240,.22)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${R()})`; const s = 1 + R() * 3.2; c.fillRect(R() * 1024, R() * 512, s, s); }
    c.globalCompositeOperation = 'source-over'; e.drawImage(c.canvas, 0, 0, 1024, 512);
    for (const q of [c, e]) { q.strokeStyle = '#ffd76a'; q.lineWidth = 6; q.beginPath(); q.ellipse(610, 128, 130, 30, -0.25, 0, 7); q.stroke(); q.fillStyle = '#ff9d5c'; q.beginPath(); q.arc(610, 128, 52, 0, 7); q.fill(); }
  },
};
const cv = (k = 2) => { const c = document.createElement('canvas'); c.width = 1024 * k; c.height = 512 * k; const x = c.getContext('2d', { willReadFrequently: k === 1 }); x.scale(k, k); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); return x; };

const cache = {}, skins = {};
// материал прячем от перечисления: clone() копирует userData через JSON и иначе кодирует весь холст доски в картинку
const own9 = (G, m) => Object.defineProperty(G.userData, 'mat', { value: m, enumerable: false, configurable: true });
// краска своей доски: одно полотно на рисунок, пока меняются только размеры, оно не перерисовывается
// изъяны видны на самой доске: открытый тёмный, починенный с янтарной латкой
// царапины и потёртости: только вид. [место, поперёк, 0 палуба / 1 дно, сила, зерно]
function scuffs(c, L) { for (const [a, y, side, s, seed] of L || []) { let z = seed * 97 + 13; const R = () => ((z = (z * 16807) % 2147483647) / 2147483647), X = a * 1024, Y = (side ? 384 : 128) + y * 112, n = 3 + Math.round(5 * s); c.save(); c.beginPath(); c.rect(0, side ? 256 : 0, 1024, 256); c.clip(); c.lineCap = 'round'; R(); const tilt = (R() - 0.5) * 0.7; for (let i = 0; i < n; i++) { const l = (26 + 90 * s) * (0.4 + 0.6 * R()), x = X + (R() - 0.5) * 60 * s - l / 2, yy = Y + (R() - 0.5) * 46 * s, t = tilt + (R() - 0.5) * 0.16; for (const [o, w, col] of [[1.4, 2.6, `rgba(52,28,14,${0.22 + 0.2 * s})`], [0, 1.3 + 1.6 * s * R(), `rgba(255,246,226,${0.4 + 0.35 * s})`]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, yy + o); c.quadraticCurveTo(x + l / 2, yy + l * t / 2 + o + 3 * (R() - 0.5), x + l, yy + l * t + o); c.stroke(); } } c.restore(); } }
function marks(c, L, R) { for (const q of L || []) { for (const mid of q.k === 'chip' ? [128, 384] : [128]) { const x = q.a * 1024, y = mid + q.y * 112, ok = q.f >= 0.5; c.lineCap = 'round'; if (q.k === 'crack') { for (const [w, col] of ok ? [[13, '#8a5218'], [8, '#e8a640']] : [[11, '#3a1c0c'], [5, '#0e0502']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = -8; i <= 8; i++) c.lineTo(x + i * 14, y + 9 * Math.sin(i * 0.9 + q.a * 40) + 5 * Math.sin(i * 2.3)); c.stroke(); } } else { const r = q.k === 'burn' ? 40 : 27, P = Array.from({ length: 22 }, (_, i) => [Math.cos(i / 22 * 6.283) * r * (0.85 + 0.35 * R()) * 1.3, Math.sin(i / 22 * 6.283) * r * (0.8 + 0.35 * R()) * 0.7]), b = (s, col) => { c.fillStyle = col; c.beginPath(); for (const p of P) c.lineTo(x + p[0] * s, y + p[1] * s); c.fill(); }; if (q.k === 'burn') { b(1.1, ok ? 'rgba(90,48,20,.16)' : 'rgba(40,18,8,.75)'); if (!ok) b(0.6, 'rgba(14,6,2,.8)'); } else { b(1.15, ok ? '#8a5218' : '#4a2410'); b(0.92, ok ? '#e8a640' : '#1c0b04'); } } } } }
const keyOf = (d) => d.art + d.mat + d.c.join() + JSON.stringify([d.df || 0, d.sc || 0]);
function skin(d) { const k = keyOf(d); if (skins[k]) return skins[k]; let sd = 11; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), c = cv(2), e = cv(1); paintBoard(d, c, e, R); scuffs(c, d.sc); marks(c, d.df, R); const t = new THREE.CanvasTexture(c.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const em = PAINTS[d.art] && PAINTS[d.art].em; let et = null; if (em) { et = new THREE.CanvasTexture(e.canvas); et.colorSpace = THREE.SRGBColorSpace; } const L = Object.keys(skins); if (L.length > 6) { const o = skins[L[0]]; o.t.dispose(); if (o.et) o.et.dispose(); delete skins[L[0]]; } return (skins[k] = { t, et, c }); }
// полотно доски для окон: верхняя половина палуба, нос справа
export const face = (d) => skin(d).c.canvas;
// новый след на уже стоящей доске: дорисовываем поверх, не собирая её заново. deep: появился изъян, меняется и форма
export function scar(b, deep) {
  const G = cache[b.id], m = G && G.userData.mat; if (!m || !b.own) return; const k = Object.keys(skins).find((q) => skins[q].t === m.map); if (!k) return; const s = skins[k], d = b.d; delete skins[k]; skins[keyOf(d)] = s;
  if (deep) { marks(s.c, d.df.slice(-1), Math.random); const o = G.children[0]; o.geometry.dispose(); o.geometry = shell(b); } else scuffs(s.c, (d.sc || []).slice(-1)); s.t.needsUpdate = true;
}
const FIN = { 1: [[-0.32, 0, 1.45]], 2: [[-0.28, 0.5, 1.1], [-0.28, -0.5, 1.1]], 3: [[-0.36, 0, 1], [-0.26, 0.55, 1], [-0.26, -0.55, 1]], 4: [[-0.25, 0.58, 1], [-0.25, -0.58, 1], [-0.35, 0.34, 0.85], [-0.35, -0.34, 0.85]] };
let finG = null; const finGeo = () => finG ||= (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-0.05, -0.12, -0.17, -0.2); s.quadraticCurveTo(-0.13, -0.08, -0.15, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 24 }); })();
function ownBoard(b) { const G = new THREE.Group(), s = skin(b.d), M = { wood: [0.62, 0], foam: [0.85, 0], carbon: [0.24, 0.35], glass: [0.08, 0.05] }[b.mat] || [0.5, 0], m = new THREE.MeshPhysicalMaterial({ map: s.t, roughness: M[0], metalness: M[1], clearcoat: b.mat === 'foam' ? 0 : 0.7, clearcoatRoughness: 0.12 }); if (s.et) { m.emissiveMap = s.et; m.emissive.set(0xffffff); m.emissiveIntensity = 0.9; } if (b.opacity) { m.transparent = true; m.opacity = b.opacity; } G.add(new THREE.Mesh(shell(b), m)); own9(G, m); { const I = b.d && INLAY[b.d.inl]; if (I) { const X = b.len * 0.20, y = rocker(b, X) + 0.034 * (b.th || 1) + 0.002, q = new THREE.Mesh(new THREE.SphereGeometry(0.052, 24, 12), new THREE.MeshPhysicalMaterial({ color: I.c, roughness: 0.1, clearcoat: 1, emissive: I.c, emissiveIntensity: b.d.inl === 'moon' ? 0.9 : 0.4 })), o = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 10, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.3, metalness: 0.7 })); q.scale.y = 0.26; q.position.set(X, y, 0); o.position.set(X, y, 0); G.add(q, o); } } const fm = new THREE.MeshPhysicalMaterial({ color: b.d.c[1], roughness: 0.3, clearcoat: 0.6 }); for (const [x, z, k] of FIN[b.fins] || FIN[3]) { const f = new THREE.Mesh(finGeo(), fm); f.scale.setScalar(k); f.position.set(x * b.len + 0.08, rocker(b, x * b.len) - 0.02, z * b.w); G.add(f); } return G; }
export function makeBoard(b) {
  if (cache[b.id]) return cache[b.id];
  if (b.own) { for (const k in cache) if (k.startsWith('own') && +k.slice(3) < +b.id.slice(3) - 6) { cache[k].children[0].geometry.dispose(); delete cache[k]; } return (cache[b.id] = ownBoard(b)); }
  const G = new THREE.Group(); let sd = 11; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const c = cv(b.id === 'lava' ? 1 : 2), e = cv(b.id === 'lava' ? 1 : 2); PAINT[b.id](c, e, R);
  const tex = new THREE.CanvasTexture(c.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: b.id === 'wood' ? 0.7 : 0.45, metalness: 0.05 });
  if (b.emissive || b.id === 'ice') { const et = new THREE.CanvasTexture(e.canvas); et.colorSpace = THREE.SRGBColorSpace; m.emissiveMap = et; m.emissive.set(0xffffff); m.emissiveIntensity = b.emissive || 1; }
  if (b.opacity) { m.transparent = true; m.opacity = b.opacity; }
  G.add(new THREE.Mesh(shell(b), m)); own9(G, m);
  // плавники
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.quadraticCurveTo(-0.05, -0.12, -0.17, -0.2); fs.quadraticCurveTo(-0.13, -0.08, -0.15, 0);
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.012, bevelEnabled: false, curveSegments: 24 }), fm = new THREE.MeshStandardMaterial({ color: b.trail, roughness: 0.4 });
  if (!b.foil) for (const [x, z] of [[-0.36, 0], [-0.26, 0.55], [-0.26, -0.55]]) { const f = new THREE.Mesh(fg, fm); f.position.set(x * b.len + 0.08, rocker(b, x * b.len) - 0.02, z * b.w); G.add(f); }
  if (b.fin) { const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x3d5563, roughness: 0.5 })); f.scale.set(1.5, -1.5, 2.4); f.position.set(-0.66, rocker(b, -0.66) + 0.03, -0.012); G.add(f); }
  if (b.foil) {
    const cm = new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.25, metalness: 0.5 }), rm = new THREE.MeshStandardMaterial({ color: 0xff5a3c, roughness: 0.35 });
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.13, b.foil + 0.1, 0.022), cm); mast.position.set(-0.3, -(b.foil + 0.1) / 2 - 0.03, 0);
    const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.75, 8, 24), cm); fuse.rotation.z = Math.PI / 2; fuse.position.set(-0.25, -b.foil - 0.1, 0);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), rm); wing.scale.set(0.11, 0.016, 0.46); wing.position.set(0.05, -b.foil - 0.1, 0);
    const tail = wing.clone(); tail.scale.set(0.07, 0.012, 0.22); tail.position.x = -0.6; G.add(mast, fuse, wing, tail);
  }
  return (cache[b.id] = G);
}
