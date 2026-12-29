// Серферы: один скелет, три зверя. Позы заданы точками, руки и ноги гнутся сами (IK).
// Локальные оси доски: +x нос, +y вверх, -z лицом к стене волны.
import * as THREE from '../vendor/three.module.js';
import { sculpt, ell, cone, torus, fn, mir, clay, field, SC } from './sculpt.js';
import { POSES, KEYS, REST } from './poses.js';
import { makeHuman } from './human.js';
import { makeApe } from './ape.js';

// Играют только обезьяны. Остальные герои оставлены в коде: чтобы вернуть, убрать filter.
const ALL = [
  { id: 'lio', body: 'human', name: 'Лио', kit: 'elastic', kind: 'Дар Упругости', fur: '#d99a6c', belly: '#f2b48a', dark: '#2a3f5f', hair: '#3fd0b4', suit: '#ff6b3d', suit2: '#ffe9c4', iris: '#2c8f7a', cut: 'spike', line: 'Тянется, как жгут. Плавать не может' },
  { id: 'nita', body: 'human', name: 'Нита', kit: 'thread', kind: 'Дар Нити', fur: '#8f5a3c', belly: '#b0714c', dark: '#5b2147', hair: '#3a1f3d', suit: '#e8487f', suit2: '#ffd27a', iris: '#7a4630', cut: 'braid', line: 'Шьёт дорогу прямо в воздухе. Плавать не может' },
  { id: 'shen', body: 'human', name: 'Шэн', kit: 'mantis', kind: 'Школа Богомола', fur: '#e3b088', belly: '#f3c8a4', dark: '#23422f', hair: '#1c1a20', suit: '#6fae3c', suit2: '#f6e7b8', iris: '#5a3a20', cut: 'knot', line: 'Без дара. Зато ныряет глубже всех' },
  { id: 'mo', body: 'ape', model: 'mo', name: 'Мо', kind: 'Капуцин, правая рука', fur: '#6a4a32', belly: '#d8b48a', dark: '#2c1d14', suit: '#23a6b8', suit2: '#ffd94a', len: 0.026, line: 'Не говорит ни слова. Хвост говорит за него' },
  { id: 'piksi', body: 'ape', model: 'piksi', name: 'Пикси', kind: 'Капуцин, учит трюкам', fur: '#b8824a', belly: '#f0d8b0', dark: '#4a2f1a', suit: '#8a5ac8', suit2: '#ffe05c', len: 0.028, line: 'Сначала прыгает, потом объясняет' },
  { id: 'gvozd', body: 'ape', model: 'gvozd', name: 'Гвоздь', kind: 'Горилла, мастер досок', fur: '#3a3f4a', belly: '#8a8f98', dark: '#1c1f26', suit: '#c06a2c', suit2: '#ffe9c4', len: 0.02, line: 'Тяжёлый. Волна под ним прогибается' },
  { id: 'baron', body: 'ape', model: 'baron', name: 'Барон', kind: 'Шимпанзе, директор', fur: '#2e2420', belly: '#a87a5c', dark: '#17110f', suit: '#28324a', suit2: '#d8a030', len: 0.02, line: 'Вышел на воду прямо с совещания' },
  { id: 'capy', name: 'Капи', kind: 'Капибара', fur: '#9a6236', belly: '#b98350', dark: '#4a2c1a', suit: '#f2503a', suit2: '#ffe9c4', line: 'Спокоен даже под обвалом' },
  { id: 'peng', name: 'Льдинка', kit: 'ice', kind: 'Пингвин, дыхание льда', fur: '#17506b', belly: '#fdf6e8', dark: '#0e2f41', suit: '#ffc02e', suit2: '#ff8a2b', line: 'Холодная голова, быстрые лапы' },
  { id: 'otter', name: 'Шторм', kind: 'Выдра', fur: '#6b4634', belly: '#e9cfae', dark: '#3a241b', suit: '#12a79b', suit2: '#ffd94a', line: 'Родилась в воде и не вылезает' },
];
export const RIDERS = ALL.filter((r) => r.body === 'ape');
// любой другой облик (соперники, жители) становится обезьяной: своя модель по имени, свои цвета костюма
const APES = ['mo', 'piksi', 'gvozd', 'baron'];
// у каждого своё: тело, цвет шерсти, две краски одежды, глаза
const FACE9 = { Ома: ['gvozd', '#c9c6d4', '#7a4fb8', '#ffd98a', '#8a5a2a'], Тик: ['mo', '#d89a4a', '#1fa3b5', '#fff1d6', '#3f8f9a'], Рэй: ['baron', '#26304f', '#22357f', '#8fe6ff', '#4f9fe0'], Бруно: ['gvozd', '#7a4a2a', '#d8402a', '#ffe9c4', '#6a4020'], Мила: ['piksi', '#c08448', '#12a57c', '#ffe05c', '#4a9a5a'], Гус: ['baron', '#1c2128', '#dfe8ee', '#ffb12b', '#8a94a0'], Уголёк: ['mo', '#2c282c', '#f0602a', '#ffd27a', '#e08030'], Вольт: ['mo', '#4a4f8f', '#f7cf2a', '#5a78f0', '#c8a020'],
  'Дон Педро': ['gvozd', '#c9954e', '#2f9e44', '#ffe066', '#7a5a20'], Фрида: ['piksi', '#8a2e38', '#18b0c8', '#ffb12b', '#3a9ab0'], Аура: ['piksi', '#efe0bc', '#7fe0b4', '#fff6dc', '#58b08a'], Зефа: ['mo', '#efe0bc', '#4fb8a0', '#fff6dc', '#58b08a'], Мако: ['gvozd', '#3a363c', '#e8351f', '#ffe05c', '#d0a020'], Кора: ['piksi', '#c84a20', '#4a2228', '#ff9a3c', '#d08030'], Юнь: ['baron', '#e2e8ee', '#a9d6ee', '#ffffff', '#6fb7e6'], Тея: ['piksi', '#6a4aa8', '#8a5ae0', '#ffd98a', '#a070e0'], Нерей: ['gvozd', '#8fb4c0', '#163a58', '#ffd98a', '#4fc0d0'], Рыбак: ['gvozd', '#7a6a5a', '#e8e0cc', '#5b7fa3', '#5a7a8a'] };
const asApe = (R) => { if (R.body === 'ape') return R; const q = FACE9[R.name]; let h = 0; for (const c of String(R.id) + String(R.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const base = ALL.find((z) => z.id === (q ? q[0] : APES[h % 4])); return { ...base, id: R.id + '_ape', name: R.name, suit: q ? q[2] : R.suit || base.suit, suit2: q ? q[3] : R.suit2 || base.suit2, own: q ? { fur: q[1], was: base.fur, a: q[2], b: q[3], iris: q[4] } : null }; };

// соперники: те же звери, другой характер
export const RIVALS = [
  { id: 'otter', name: 'Мако', fur: '#4d4a52', belly: '#cfd3d6', dark: '#26252b', suit: '#8a2be2', suit2: '#ffe05c', shades: 1, board: 'bolt', skill: 1.0 },
  { id: 'peng', name: 'Фрида', fur: '#7a2e3b', belly: '#fff1e4', dark: '#4a1a24', suit: '#22b8cf', suit2: '#ffb12b', board: 'long', skill: 0.8 },
  { id: 'capy', name: 'Дон Педро', fur: '#c08a4e', belly: '#e0b57e', dark: '#5f3d1f', suit: '#2f9e44', suit2: '#ffe066', fruit: '#f3d63a', board: 'fish', skill: 0.62 },
];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0), XX = V(1, 0, 0), hq = new THREE.Quaternion(), q0 = new THREE.Quaternion(), d0 = V(), m0 = V();
function stretch(mesh, a, b) { d0.subVectors(b, a); const L = d0.length() || 0.001; mesh.position.copy(a).addScaledVector(d0, 0.5); mesh.quaternion.setFromUnitVectors(Y, d0.divideScalar(L)); mesh.scale.y = L; }
function bend(a, b, l1, l2, pole, out) { // сустав между a и b
  d0.subVectors(b, a); const L = Math.min(d0.length(), (l1 + l2) * 0.999) || 0.001; d0.normalize();
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  m0.copy(pole).addScaledVector(d0, -pole.dot(d0)).normalize();
  return out.copy(a).addScaledVector(d0, x).addScaledVector(m0, h);
}

// ткань: рисунок на холсте, поэтому остаётся чётким вблизи
function cloth(kind, c1, c2) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 1024, 1024);
  if (kind === 'aloha') { const fl = (X, Y, s, r, col) => { x.save(); x.translate(X, Y); x.rotate(r); x.fillStyle = col; for (let i = 0; i < 5; i++) { x.rotate(TAU / 5); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-s * 0.75, -s * 0.5, -s * 0.5, -s * 1.15, 0, -s * 0.95); x.bezierCurveTo(s * 0.5, -s * 1.15, s * 0.75, -s * 0.5, 0, 0); x.fill(); } x.fillStyle = '#ffb52e'; x.beginPath(); x.arc(0, 0, s * 0.2, 0, 7); x.fill(); x.restore(); };
    const leaf = (X, Y, s, r) => { x.save(); x.translate(X, Y); x.rotate(r); x.fillStyle = '#0d6b63'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 0.45, -s * 0.6, 0, -s * 1.5); x.quadraticCurveTo(-s * 0.45, -s * 0.6, 0, 0); x.fill(); x.restore(); };
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) [[190, 230, 130, 0.3], [660, 130, 100, 1.1], [470, 540, 135, 2.0], [880, 480, 110, 0.7], [170, 800, 105, 2.6], [700, 880, 130, 1.6]].forEach(([X, Y, q, r]) => { for (let i = 0; i < 3; i++) leaf(X + ox, Y + oy, q * 1.15, r + i * 2.1); fl(X + ox, Y + oy, q, r, c2); }); }
  else if (kind === 'stripe') { x.fillStyle = c2; for (let i = 0; i < 6; i++) x.fillRect(0, i * 170.67, 1024, 60); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const TAU = Math.PI * 2, HR = (a, b, n = 20, len = 0.33) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; if (t < 0.25) { const q = t / 0.25 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0.0005, Math.sin(q) * a), -len / 2 - Math.cos(q) * a * 0.9)); } else if (t > 0.75) { const q = (t - 0.75) / 0.25 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0.0005, Math.cos(q) * b), len / 2 + Math.sin(q) * b * 0.9)); } else { const q = (t - 0.25) / 0.5; p.push(new THREE.Vector2(a + (b - a) * q + Math.sin(q * Math.PI) * (a + b) * 0.06, -len / 2 + len * q)); } } const g = new THREE.LatheGeometry(p, 28); g.scale(1, 1 / len, 1); return g; };

// Чертежи зверей: голова смотрит в -z, туловище стоит вдоль y, живот в -z
const HEAD = {
  capy: (R) => [[ // тяжёлая прямоугольная морда, глаза высоко, уши маленькие
    ell(0, 0.015, 0.05, 0.165, 0.158, 0.19), ell(0, -0.02, -0.14, 0.128, 0.122, 0.18, 0.09), ell(0, -0.012, -0.285, 0.112, 0.103, 0.085, 0.06), ell(0, 0.065, -0.13, 0.088, 0.066, 0.19, 0.07),
    ...mir(ell(0.088, -0.07, -0.03, 0.09, 0.085, 0.13, 0.06)), ell(0, -0.115, -0.16, 0.088, 0.045, 0.14, 0.04), ell(0, -0.17, 0.06, 0.135, 0.17, 0.13, 0.1), ...mir(cone(0.07, 0.125, -0.09, 0.15, 0.115, 0.0, 0.03, 0.034, 0.045)),
    ...mir(ell(0.128, 0.18, 0.115, 0.044, 0.056, 0.03, 0.025)), ...mir(ell(0.134, 0.188, 0.088, 0.026, 0.036, 0.02, 0.015, { cut: 1 })), ...mir(ell(0.05, 0.035, -0.362, 0.017, 0.012, 0.024, 0.014, { cut: 1 })),
    fn((x, y, z) => Math.max(Math.abs(y + 0.082 + x * x * 1.6) - 0.003, z + 0.19), 0.03, { cut: 1 }), fn((x, y, z) => Math.max(Math.abs(x) - 0.0025, Math.abs(y + 0.045) - 0.035, z + 0.33), 0.01, { cut: 1 })], R.fur,
  [[ell(0, -0.13, -0.1, 0.13, 0.07, 0.2), R.belly, 0.05], [ell(0, 0.012, -0.375, 0.105, 0.075, 0.085), R.dark, 0.035], [(x, y, z) => Math.max(Math.abs(y + 0.082 + x * x * 1.6) - 0.004, z + 0.2), '#2b150d', 0.006], ...mir(ell(0.134, 0.19, 0.085, 0.034, 0.044, 0.03)).map((e) => [e, R.dark, 0.015])]],
  peng: (R) => [[ // круглая голова с пухлыми щеками
    ell(0, 0.02, 0.01, 0.198, 0.188, 0.19), ...mir(ell(0.09, -0.045, -0.06, 0.105, 0.1, 0.105, 0.08)), ell(0, -0.16, 0.03, 0.15, 0.17, 0.14, 0.12)], R.fur,
  [...mir(ell(0.078, 0.012, -0.15, 0.092, 0.112, 0.14)).map((e) => [e, R.belly, 0.012]), [ell(0, -0.1, -0.13, 0.15, 0.095, 0.16), R.belly, 0.012], ...mir(ell(0.125, -0.055, -0.15, 0.036, 0.026, 0.05)).map((e) => [e, '#ff9d86', 0.022])]],
  otter: (R) => [[ // плоская широкая голова, пышные подушечки усов
    ell(0, 0.02, 0.03, 0.188, 0.152, 0.18), ell(0, 0.03, -0.1, 0.13, 0.1, 0.11, 0.07), ...mir(ell(0.056, -0.05, -0.16, 0.078, 0.062, 0.075, 0.035)), ell(0, -0.108, -0.125, 0.07, 0.042, 0.075, 0.035), ...mir(ell(0.11, -0.06, -0.03, 0.09, 0.085, 0.11, 0.06)),
    ...mir(ell(0.172, 0.095, 0.06, 0.042, 0.046, 0.026, 0.018)), ...mir(ell(0.176, 0.098, 0.036, 0.024, 0.028, 0.016, 0.01, { cut: 1 })), ell(0, -0.17, 0.05, 0.145, 0.18, 0.14, 0.11), ...mir(cone(0.05, 0.1, -0.13, 0.13, 0.095, -0.08, 0.022, 0.026, 0.04)),
    fn((x, y, z) => Math.max(Math.abs(x) - 0.003, Math.abs(y + 0.065) - 0.03, z + 0.14), 0.012, { cut: 1 })], R.fur,
  [[ell(0, -0.12, -0.12, 0.17, 0.105, 0.2), R.belly, 0.03], ...mir(ell(0.06, -0.055, -0.19, 0.085, 0.058, 0.08)).map((e) => [e, R.belly, 0.02]), ...mir(ell(0.176, 0.1, 0.03, 0.03, 0.034, 0.03)).map((e) => [e, R.dark, 0.01])]],
};
const TORSO = {
  capy: [ell(0, 0.17, 0.0, 0.2, 0.19, 0.185), ell(0, -0.09, -0.025, 0.245, 0.24, 0.235, 0.14), ell(0, -0.26, 0.02, 0.2, 0.13, 0.19, 0.1), ...mir(ell(0.17, 0.215, 0, 0.085, 0.085, 0.085, 0.08))],
  peng: [ell(0, -0.08, -0.012, 0.255, 0.3, 0.245), ell(0, 0.17, 0, 0.19, 0.2, 0.178, 0.16), ...mir(ell(0.165, 0.2, 0, 0.07, 0.08, 0.07, 0.08)), cone(0, -0.27, 0.15, 0, -0.35, 0.31, 0.085, 0.02, 0.08)],
  otter: [ell(0, 0.17, 0, 0.19, 0.18, 0.172), ell(0, -0.04, 0, 0.168, 0.2, 0.162, 0.14), ell(0, -0.23, 0.02, 0.188, 0.14, 0.182, 0.12), ...mir(ell(0.165, 0.215, 0, 0.078, 0.08, 0.078, 0.08))],
};
const geoCache = {};
export function makeRider(R) {
  R = asApe(R); return makeApe(R);
  const G = new THREE.Group(), id = R.body || R.id, body = new THREE.Group(), head = new THREE.Group(), key = R.name; G.add(body, head);
  const skin = clay({ rough: id === 'otter' ? 0.55 : 0.8 }), std = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), flat = clay({ rough: 0.7 }), M = { white: std('#ffffff', 0.25), black: std('#0a0a0c', 0.12) };
  const C = geoCache[key] ||= {}, geo = (n, f) => { if (!C[n]) { SC.key = id + n; C[n] = f(); SC.key = null; } return C[n]; }, add = (g, m, p = G) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
  const tint = (g, c) => { const q = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  add(geo('head', () => sculpt(...HEAD[id](R))), skin, head);
  const T = TORSO[id], tf = field(T);
  add(geo('body', () => sculpt(T, R.fur, [[id === 'peng' ? ell(0, -0.06, -0.24, 0.2, 0.34, 0.2) : ell(0, -0.02, -0.22, 0.16, 0.34, 0.16), R.belly, id === 'peng' ? 0.012 : 0.05]], 0.012)), skin, body);
  const shell = (d, cuts, base, paint) => sculpt([{ f: (x, y, z) => tf(x, y, z) - d, k: 0.01, bb: [-0.32, -0.4, -0.32, 0.32, 0.4, 0.32] }, ...cuts], base, paint, 0.011);
  if (id === 'capy') add(geo('shirt', () => shell(0.016, [fn((x, y) => -0.2 + Math.sin(x * 26) * 0.008 - y, 0.014, { and: 1 }), fn((x, y) => y - 0.3, 0.02, { and: 1 }), fn((x, y, z) => Math.max(Math.abs(x) - 0.012 - Math.max(0, y + 0.02) * 0.42 - Math.max(0, -y - 0.12) * 0.5, z + 0.02), 0.012, { cut: 1 })], R.suit)), clay({ rough: 0.85, tex: cloth('aloha', R.suit, R.suit2), scale: 2.1 }), body);
  else if (id === 'otter') add(geo('vest', () => shell(0.022, [fn((x, y) => Math.max(-0.17 - y, y - 0.235), 0.03, { and: 1 }), ...mir(ell(0.25, 0.17, 0, 0.1, 0.13, 0.16, 0.03, { cut: 1 })), ell(0, 0.27, -0.12, 0.085, 0.12, 0.12, 0.03, { cut: 1 })], R.suit, [[(x, y) => Math.abs(Math.abs(y + 0.035) - 0.075) - 0.017, R.suit2, 0.005], [(x, y, z) => Math.max(Math.abs(x) - 0.009, z), '#23313a', 0.004], ...[0.04, -0.11].map((Y) => [ell(0, Y, -0.2, 0.035, 0.022, 0.08), '#23313a', 0.005])])), clay({ rough: 0.55 }), body);
  else { add(geo('scarf', () => sculpt([torus(0, 0.255, 0, 0.155, 0.052, 0.95, 0.03), ell(-0.1, 0.235, -0.165, 0.055, 0.05, 0.045, 0.03)], R.suit, [[(x, y, z) => Math.sin(Math.atan2(x, z) * 9) * 0.03 - 0.012, R.suit2, 0.006]])), flat, body);
    const t = add(geo('stail', () => { const g = sculpt([{ f: (x, y, z) => Math.hypot(Math.max(Math.abs(x) - 0.04, 0), Math.max(Math.abs(y + 0.16) - 0.14, 0), Math.max(Math.abs(z) - 0.006, 0)) - 0.014, k: 0.01, bb: [-0.06, -0.32, -0.03, 0.06, 0, 0.03] }], R.suit, [[(x, y) => Math.abs(y + 0.25) - 0.022, R.suit2, 0.005], [(x, y) => Math.abs(y + 0.17) - 0.022, R.suit2, 0.005]], 0.008); return g; }), flat, body); t.position.set(-0.11, 0.21, -0.19); t.rotation.set(0.1, 0, -0.25); G.userData.scarf = t; }

  // глаза: белок, радужка, зрачок, веко
  const eyeG = geo('eye', () => { const g = new THREE.SphereGeometry(1, 40, 40), p = g.attributes.position, a = new Float32Array(p.count * 3), I = new THREE.Color(R.iris || id === 'capy' && 1 ? R.iris || '#5a3417' : id === 'capy' ? '#5a3417' : id === 'peng' ? '#1c7fa8' : '#6a4a1e'); for (let i = 0; i < p.count; i++) { const t = Math.acos(Math.max(-1, Math.min(1, p.getY(i)))); a.set(t < 0.40 ? [0.004, 0.004, 0.006] : t < 0.78 ? [I.r, I.g, I.b] : [0.95, 0.94, 0.9], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.rotateX(-Math.PI / 2); return g; });
  const eyeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 }), lids = [], lidG = geo('lid', () => tint(new THREE.SphereGeometry(1.1, 36, 18, 0, TAU, 0, Math.PI / 2), id === 'peng' ? R.belly : R.fur));
  const eye = (x, y, z, s, yaw, open, slant) => { for (const g of [1, -1]) { const E = new THREE.Group(); E.position.set(g * x, y, z); E.rotation.y = -g * yaw; head.add(E); const e = add(eyeG, eyeM, E); e.scale.setScalar(s); const h = add(new THREE.SphereGeometry(s * 0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), E); h.position.set(s * 0.26, s * 0.32, -s * 0.9); const l = add(lidG, skin, E); l.scale.setScalar(s); l.rotation.z = g * slant; l.userData.o = open; lids.push(l); } };
  if (id === 'capy') { eye(0.126, 0.07, -0.088, 0.047, 0.55, 0.22, -0.16); const o = add(geo('orange', () => sculpt([ell(0, 0, 0, 0.088, 0.078, 0.088), ell(0, 0.085, 0, 0.02, 0.022, 0.02, 0.03, { cut: 1 })], R.fruit || '#ff9417', [[(x, y, z) => 0.002 + 0.02 * Math.sin(x * 260) * Math.sin(y * 260) * Math.sin(z * 260) + 0.012, R.fruit || '#f07f08', 0.01]])), flat, head); o.position.set(0, 0.238, 0.05); const lf = add(geo('leaf', () => sculpt([{ f: (x, y, z) => Math.max(Math.hypot(x - 0.05, z) / 1 - 0.055 + Math.abs(z) * 0.6, Math.abs(y - x * x * 3) - 0.004), k: 0.01, bb: [-0.01, -0.01, -0.04, 0.11, 0.05, 0.04] }], '#3f9a42', [], 0.005)), flat, head); lf.position.set(0.0, 0.312, 0.05); }
  else if (id === 'peng') {
    eye(0.077, 0.045, -0.148, 0.054, 0.22, 0.75, 0.12); add(geo('beak', () => sculpt([cone(0, -0.03, -0.17, 0, -0.052, -0.315, 0.05, 0.014, 0.03), ...mir(cone(0.03, -0.045, -0.17, 0.004, -0.058, -0.29, 0.034, 0.01, 0.03)), fn((x, y, z) => Math.abs(y + 0.058 + (z + 0.17) * -0.05) - 0.003, 0.006, { cut: 1 })], R.suit2, [[(x, y) => y + 0.062, '#e56a14', 0.006]], 0.006)), clay({ rough: 0.35 }), head);
    add(geo('crest', () => sculpt([0, 1, 2, 3].flatMap((i) => mir(cone(0.055 + i * 0.012, 0.115 + i * 0.012, -0.15 + i * 0.03, 0.17 + i * 0.022, 0.14 + i * 0.045, 0.05 + i * 0.035, 0.02, 0.005, 0.018))), R.suit, [], 0.007)), flat, head);
  } else {
    eye(0.086, 0.045, -0.134, 0.048, 0.36, 0.62, 0.14); add(geo('nose', () => sculpt([ell(0, 0.0, -0.225, 0.04, 0.026, 0.028), ell(0, -0.02, -0.228, 0.018, 0.018, 0.02, 0.02), ...mir(ell(0.02, -0.004, -0.255, 0.01, 0.007, 0.012, 0.006, { cut: 1 }))], '#17100e', [], 0.005)), clay({ rough: 0.2 }), head);
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const c = new THREE.QuadraticBezierCurve3(V(s * 0.09, -0.045 - k * 0.012, -0.205), V(s * 0.19, -0.04 - k * 0.025, -0.23), V(s * 0.28, -0.075 - k * 0.04, -0.17)), w = add(new THREE.TubeGeometry(c, 14, 0.0022, 6), M.white, head); w.castShadow = false; }
    const hf = field(HEAD.otter(R)[0].filter((e, i) => ![6, 7, 8, 9].includes(i))); add(geo('band', () => sculpt([{ f: (x, y, z) => Math.max(hf(x, y, z) - 0.012, Math.abs(y - 0.142 - z * 0.3) - 0.022), k: 0.01, bb: [-0.22, 0, -0.22, 0.22, 0.22, 0.24] }, ...mir(cone(0.01, 0.17, 0.17, 0.05, 0.1, 0.29, 0.02, 0.012, 0.02))], R.suit2, [[(x, y, z) => Math.abs(y - 0.142 - z * 0.3) - 0.007, R.suit, 0.004]], 0.008)), flat, head);
  }
  if (R.shades && id !== 'capy') { const y0 = id === 'capy' ? 0.068 : 0.045, z0 = id === 'capy' ? -0.13 : -0.185, g = geo('shades', () => sculpt([...mir({ f: (x, y, z) => Math.hypot(Math.max(Math.abs(x - 0.085) - 0.038, 0), Math.max(Math.abs(y) - 0.018, 0), Math.max(Math.abs(z - x * x * 2.2) - 0.004, 0)) - 0.02, k: 0.01, bb: [0, -0.045, -0.03, 0.15, 0.045, 0.08] }), cone(-0.04, 0.012, 0, 0.04, 0.012, 0, 0.008, 0.008, 0.01), ...mir(cone(0.14, 0.012, 0.03, id === 'capy' ? 0.17 : 0.185, 0.03, 0.2, 0.008, 0.008, 0.01))], '#0b0c12', [], 0.006)); const o = add(g, clay({ rough: 0.08, rim: 0.9 }), head); o.position.set(0, y0, z0); }

  // руки и ноги: сужающиеся валики со скруглением, суставы не видны
  const L = {}, limb = (n, a, b, c, m = skin) => add(geo(n, () => tint(HR(a, b), c)), m), legC = id === 'peng' ? R.suit2 : R.fur, armC = R.fur;
  const paw = () => sculpt([ell(0, 0, 0, 0.056, 0.044, 0.06), ell(0.045, -0.004, -0.018, 0.024, 0.02, 0.03, 0.02), ...[-0.03, 0, 0.03].map((x) => ell(x * 0.9, -0.006, -0.052, 0.02, 0.02, 0.028, 0.014))], id === 'capy' ? R.dark : R.fur, [], 0.008);
  const flip = () => sculpt([{ f: (x, y, z) => { const q = Math.hypot(x / 0.075, y / 0.02, z / 0.11); return (q - 1) * 0.02; }, k: 0.02, bb: [-0.08, -0.03, -0.12, 0.08, 0.03, 0.12] }], R.fur, [], 0.008);
  const foot = () => (id === 'peng' ? sculpt([ell(0, 0, 0.03, 0.05, 0.035, 0.06), ...[-1, 0, 1].map((i) => cone(0, 0, 0.0, i * 0.07, -0.012, -0.15 + Math.abs(i) * 0.02, 0.036, 0.022, 0.045))], R.suit2, [], 0.009) : sculpt([ell(0, 0, 0.02, 0.06, 0.042, 0.085), ...[-0.042, 0, 0.042].map((x) => ell(x, -0.008, -0.085 + Math.abs(x) * 0.5, 0.027, 0.028, 0.042, 0.022))], id === 'capy' ? R.dark : R.fur, [], 0.009));
  const sleeve = id === 'capy' ? clay({ rough: 0.85, tex: cloth('aloha', R.suit, R.suit2), scale: 2.1, sy: 0.33 }) : null, shorts = clay({ rough: 0.8 });
  for (const k of ['F', 'B']) {
    L['ua' + k] = limb('ua', id === 'peng' ? 0.062 : 0.07, 0.055, armC); L['la' + k] = limb('la', 0.054, 0.042, armC); L['h' + k] = add(geo('paw', id === 'peng' ? flip : paw), skin);
    L['ul' + k] = limb('ul', id === 'capy' ? 0.112 : 0.1, 0.075, id === 'peng' ? R.fur : legC); L['ll' + k] = limb('ll', id === 'peng' ? 0.05 : 0.074, id === 'peng' ? 0.04 : 0.05, legC); L['f' + k] = add(geo('foot', foot), skin);
    if (sleeve) { const q = add(geo('slv', () => { const g = HR(0.09, 0.084, 20, 0.33); g.scale(1, 0.62, 1); g.translate(0, -0.17, 0); return tint(g, R.suit); }), sleeve, L['ua' + k]); q.castShadow = false; }
    if (id !== 'peng') { const c = id === 'capy' ? '#1d5f7a' : R.dark; add(geo('sh', () => { const g = HR(0.13, 0.108, 20, 0.33); g.scale(1, 0.72, 1); g.translate(0, -0.12, 0); return tint(g, c); }), shorts, L['ul' + k]); }
    if (id === 'peng') { L['la' + k].scale.set(1.45, 1, 0.55); L['ua' + k].scale.set(1.3, 1, 0.75); }
  }
  if (id !== 'peng') add(geo('hip', () => shell(0.014, [fn((x, y) => y + 0.2, 0.012, { and: 1 })], id === 'capy' ? '#1d5f7a' : R.dark)), shorts, body);
  const tail = id === 'otter' ? [limb('t1', 0.088, 0.066, R.fur), limb('t2', 0.066, 0.03, R.fur)] : null;

  const cur = {}; for (const k of KEYS) cur[k] = V(...(POSES.ride[k] || REST[k])); let look = 0.8, roll = 0, sup = 0, blink = 2, t = 0, comp = 0, compV = 0;
  const P = {}; for (const k of KEYS) P[k] = V(); const chest = V(), kn = V(), el = V(), side = V(), sh = V(), hip = V(), hp = V(), up = V(), tmp = V(), pole = V();

  return {
    group: G, head, hit(v) { compV += v; },
    // lean: наклон тела в поворот (к -z отрицательный), tilt: где настоящий верх относительно доски
    reset() { look = 0.8; roll = 0; }, update(dt, pose, { lean = 0, tiltZ = 0, tiltX = 0, deck = 0, wind = 0, stroke = null, turn = 0, run = null, add = null, mix = null, grip = null, look: lk9 = null } = {}) {
      t += dt; const T = POSES[pose] || POSES.ride, k = 1 - Math.exp(-dt * (pose === 'fall' ? 7 : 11));
      for (const n of KEYS) { let a = T[n] || REST[n]; if (mix && mix.length) { a = [...a]; for (const [n9, w9] of mix) { const b9 = POSES[n9][n] || REST[n]; for (let i = 0; i < 3; i++) a[i] += (b9[i] - a[i]) * w9; } } cur[n].x += (a[0] - cur[n].x) * k; cur[n].y += (a[1] - cur[n].y) * k; cur[n].z += (a[2] - cur[n].z) * k; }
      look += ((lk9 ?? (T.look ?? 0.75) + turn) - look) * k; roll += ((T.roll || 0) - roll) * k; sup += ((T.sup || 0) - sup) * k; blink -= dt; if (blink < 0) blink = 1.6 + Math.random() * 3.5; const bl = blink < 0.14 ? 1 : 0; for (const l of lids) { const w = bl ? -1.25 : sup > 0.5 ? l.userData.o - 0.3 : l.userData.o; l.rotation.x += (w - l.rotation.x) * Math.min(1, dt * 26); } const up1 = 1 + roll / 1.571;
      compV += (-comp * 160 - compV * 15) * dt; comp += compV * dt; comp = Math.max(-0.2, Math.min(0.5, comp));
      const br = Math.sin(t * 3.1) * 0.008;
      for (const n of KEYS) {
        P[n].copy(cur[n]); if (n[0] === 'f') { P[n].y += deck; continue; }
        P[n].y = P[n].y * (1 - comp * 0.8) + br; P[n].z += P[n].y * (lean * 0.55 + tiltZ * 0.35); P[n].x += P[n].y * tiltX * 0.3; P[n].y += deck;
      }
      P.hF.y += Math.sin(t * 5.3) * 0.025; P.hB.y += Math.sin(t * 4.6 + 1) * 0.03;
      if (stroke !== null) for (const [n, s] of [['hF', 1], ['hB', -1]]) { const a = stroke + (s > 0 ? 0 : Math.PI); P[n].set(0.42 + 0.5 * Math.cos(a), deck + 0.04 + (Math.sin(a) > 0 ? 0.34 : 0.3) * Math.sin(a), s * (0.4 + 0.05 * Math.sin(a))); }
      if (run !== null) { const c = Math.cos(run), q = Math.sin(run); P.pel.y += Math.abs(q) * 0.06; P.ch.y += Math.abs(q) * 0.06; P.fF.set(0.42 * c, 0.06 + 0.3 * Math.max(0, -q), 0.1); P.fB.set(-0.42 * c, 0.06 + 0.3 * Math.max(0, q), -0.1); P.hF.set(0.1 - 0.4 * c, 0.78, 0.3); P.hB.set(0.1 + 0.1 * c, 0.62, -0.36); }
      if (add) for (const n of KEYS) P[n].add(add[n]);
      if (grip) P.hF.copy(grip);
      up.subVectors(P.ch, P.pel); const sl = up.length(); up.normalize();
      body.position.copy(P.pel).lerp(P.ch, 0.56); body.quaternion.setFromUnitVectors(Y, up).multiply(q0.setFromAxisAngle(Y, roll)); side.set(1, 0, 0).applyQuaternion(body.quaternion); if (Math.abs(roll) < 0.4) side.set(1, 0, 0); body.scale.y = 0.72 + 0.68 * Math.min(0.5, Math.max(0.3, sl));
      chest.copy(P.ch).addScaledVector(up, 0.05);
      head.position.copy(P.ch).addScaledVector(up, id === 'capy' ? 0.36 : 0.35); head.position.x += 0.03;
      head.quaternion.setFromUnitVectors(Y, tmp.copy(up).lerp(Y, 0.6).normalize()).multiply(q0.setFromAxisAngle(Y, -look * 1.35)); // к +x
      if (sup > 0.01) { hq.copy(body.quaternion).multiply(q0.setFromAxisAngle(XX, -0.55)).multiply(q0.setFromAxisAngle(Y, turn)); head.quaternion.slerp(hq, sup); head.position.y += 0.05 * sup; }
      for (const s of ['F', 'B']) {
        const sg = s === 'F' ? 1 : -1;
        sh.copy(P.ch).addScaledVector(up, 0.06).addScaledVector(side, sg * 0.2); hp.copy(P['h' + s]);
        bend(sh, hp, 0.33, 0.33, pole.set(-0.2 * sg, -1, 0.5), el);
        stretch(L['ua' + s], sh, el); stretch(L['la' + s], el, hp); L['h' + s].position.copy(hp); L['h' + s].quaternion.copy(L['la' + s].quaternion).multiply(q0.setFromAxisAngle(XX, Math.PI / 2));
        hip.copy(P.pel).addScaledVector(side, sg * 0.11); hip.y -= 0.05 * up1; const ft = P['f' + s]; tmp.copy(ft); tmp.y += 0.05;
        bend(hip, tmp, 0.33, 0.33, sup > 0.5 ? pole.set(0, 1, sg * 0.15) : roll < -0.8 ? pole.set(0.7, 0.5, sg * 0.7) : pole.set(sg * 0.75, 0.15, -1), kn);
        stretch(L['ul' + s], hip, kn); stretch(L['ll' + s], kn, tmp); const fo = L['f' + s]; fo.position.copy(ft); fo.position.z -= 0.04 * up1 * (1 - sup); fo.rotation.set(0, roll < -0.4 ? -Math.PI / 2 * Math.min(1, -roll / 1.5) : 0, 0); if (sup > 0.5) fo.rotation.set(-0.2, Math.PI / 2, s === 'F' ? 1.2 : 0.1, 'YXZ');
      }
      if (tail) { hip.copy(P.pel); hip.z += 0.17; hip.y -= 0.1; kn.copy(hip).add(tmp.set(-0.12 + Math.sin(t * 4) * 0.05, -0.02, 0.24)); stretch(tail[0], hip, kn); tmp.copy(kn).add(m0.set(-0.16 + Math.sin(t * 4 - 0.8) * 0.1, 0.14, 0.16)); stretch(tail[1], kn, tmp); }
      if (G.userData.scarf) G.userData.scarf.rotation.set(0.25 - wind * 0.3 + Math.sin(t * 13) * 0.12 * wind, 0, -0.35 - wind * 0.9 + Math.sin(t * 9) * 0.14 * wind);
    },
  };
}
