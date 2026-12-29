// Мастерская: доска из размеров и материалов. Числа выводятся из геометрии, случайных прибавок нет.
import { PAINTS } from './paint.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const SHAPES = {
  short: { name: 'Шорт', len: 1.95, w: 0.27, th: 1, line: 'Ровная во всём' }, fish: { name: 'Фиш', len: 1.78, w: 0.30, th: 1.1, line: 'Широкая, живая в поворотах', add: [-0.01, 0.05, 0, 0] },
  long: { name: 'Лонг', len: 2.6, w: 0.31, th: 1.1, line: 'Длинная линия, спокойная вода', add: [0.02, -0.04, -0.03, 0.08] }, gun: { name: 'Ган', len: 2.2, w: 0.255, th: 0.95, line: 'Острый нос для больших валов', add: [0.05, -0.02, -0.02, -0.02] },
  square: { name: 'Плоскарь', len: 1.72, w: 0.29, th: 1, line: 'Плоский нос, лёгкий вылет', add: [-0.02, 0.02, 0.07, -0.02] }, needle: { name: 'Игла', len: 2.05, w: 0.245, th: 0.85, line: 'Режет воду, не прощает ошибок', add: [0.07, 0.04, 0, -0.08] },
};
export const TAILS = { squash: ['Скруглённый', [0, 0, 0, 0]], pin: ['Острый', [0.02, -0.02, -0.04, 0.02]], swallow: ['Ласточка', [-0.02, 0.04, 0.01, -0.01]], square: ['Прямой', [0, -0.04, 0.04, 0]] };
export const FINS = { 1: ['Один киль', [0.02, -0.04, 0, 0]], 2: ['Два', [0.03, 0.02, -0.02, -0.06]], 3: ['Три', [0, 0, 0, 0]], 4: ['Четыре, огненные', [0.01, 0.02, 0, -0.04]] };
export const MATS = { glass: ['Вулканическое стекло', [0.01, 0.02, 0.02, 0], 'не теряет ход на подъёме'], wood: ['Дерево', [-0.02, 0, -0.02, 0.06], 'мягко гасит ошибки'], foam: ['Пена', [-0.03, 0, 0.03, 0.03], 'прощает падения'], carbon: ['Карбон', [0.02, 0.01, 0, -0.05], 'быстро набирает ход'] };
// дерево заготовки и работа руками: рубанок, камень, воск. Работа добавляет немного, но её видно на воде
export const CORE = { cedar: { name: 'Кедр', c: '#c0764a', add: [0.03, 0, 0, 0.03], txt: 'держит ход и прощает' }, olive: { name: 'Олива', c: '#c2b285', add: [0, 0.05, -0.02, 0.03], txt: 'плотная, цепко режет дугу' }, raft: { name: 'Бальза', c: '#ecd9ac', add: [-0.01, 0.01, 0.07, -0.01], txt: 'лёгкая, высоко летит' } };
export const WORK = { shape: [0, 0, 0.03, 0.03], edge: [0.015, 0.045, 0, 0], wax: [0.02, 0, 0, 0.03], fix: [0.01, 0.01, 0.01, 0.02] };
// изъяны доски (d.df): k вид, a место от хвоста к носу 0..1, y поперёк -1..1, f качество починки. Открытый изъян портит ход, починенный нет
export const FLAW = {
  chip: { name: 'Скол', add: [-0.012, -0.018, 0, -0.01], how: 'Держи кнопку: смола заполняет яму. Отпусти на светлой полосе, потом зашлифуй вровень.' },
  crack: { name: 'Трещина', add: [-0.01, 0, -0.015, -0.03], how: 'Дерево плыло издалека и треснуло. Проведи клеем точно по линии, мимо не лей.' },
  burn: { name: 'Прижог', add: [0, -0.02, 0, -0.012], how: 'Камень перегрел кромку. Сними тёмное шкуркой, но не спеши: от спешки дерево греется.' },
};
// вставки из находок глубины: одна на доску, меняются у верстака
export const INLAY = {
  coral: { name: 'Чёрный коралл', c: '#e0405a', add: [0, 0.05, 0, 0.01], txt: 'Доска цепче режет дугу и крепче держит удары', tough: 0.14 }, amber: { name: 'Янтарь', c: '#ffa62e', add: [0.05, 0, 0, 0], txt: 'Доска быстрее на прямой' },
  nacre: { name: 'Перламутр', c: '#ffc4f0', add: [0, 0.01, 0.06, 0], txt: 'Доска выше прыгает' }, moon: { name: 'Лунный камень', c: '#a9c8ff', add: [0.01, 0, 0.01, 0.06], txt: 'Доска прощает кривые посадки и светится ночью' },
};
export const flaws = (d) => ((d && d.df) || []).filter((q) => !(q.f >= 0.5));
// прочность: сколько ударов доска держит до изъяна. 1 = обычная работа. Аккуратно сделанная и ровно починенная живёт вдвое дольше небрежной
export function tough(d) {
  const w = d.wk || {}, q = (k) => w[k] ?? 0.55, seams = (d.df || []).filter((o) => o.f >= 0.85).length;
  return clamp(0.52 + 0.3 * q('shape') + 0.18 * q('edge') + 0.12 * q('wax') + 0.26 * q('fix') + 0.5 * ((d.th || 1) - 1) + ({ olive: 0.12, cedar: 0.05, raft: -0.08 }[d.core] || 0) + ({ carbon: 0.12, glass: -0.1 }[d.mat] || 0) + ((INLAY[d.inl] || {}).tough || 0) + Math.min(0.16, 0.04 * seams), 0.6, 1.7);
}
export const grade = (d) => { const t = tough(d); return t > 1.3 ? 'очень крепкая' : t > 1.08 ? 'крепкая' : t > 0.86 ? 'обычная' : 'хрупкая'; };
export const LIM = { len: [1.6, 2.9], w: [0.24, 0.34], th: [0.8, 1.3] };
export const KEYS = ['sp', 'tu', 'pop', 'st'];
export const fresh = (o = {}) => ({ shape: 'short', len: 1.95, w: 0.27, th: 1, tail: 'squash', fins: 3, mat: 'wood', art: 'stripe', c: ['#f4e3c1', '#ff5a3c', '#12808c'], name: 'Моя', ...o });
export function stats(d) {
  const S = SHAPES[d.shape] || SHAPES.short, L = (d.len - 2.25) / 0.65, W = (d.w - 0.29) / 0.05, T = (d.th - 1.05) / 0.25, v = [1.02, 1.02, 1.02, 1.0], add = (a, k = 1) => a.forEach((q, i) => (v[i] += q * k));
  add([0.03, -0.07, -0.02, 0.03], L); add([-0.02, -0.02, 0.03, 0.05], W); add([0.01, -0.03, 0.02, -0.01], T); if (S.add) add(S.add); add((TAILS[d.tail] || TAILS.squash)[1]); add((FINS[d.fins] || FINS[3])[1]); add((MATS[d.mat] || MATS.wood)[1]); if (CORE[d.core]) add(CORE[d.core].add); if (INLAY[d.inl]) add(INLAY[d.inl].add); for (const k in d.wk || {}) if (WORK[k]) add(WORK[k], d.wk[k]); for (const q of flaws(d)) add(FLAW[q.k].add); return v.map((q) => clamp(q, 0.86, 1.18));
}
// как доска ведёт себя на большом валу и сколько прощает: словами, из тех же чисел
export function word(d) { const [sp, tu, pop, st] = stats(d), o = []; o.push(sp > 1.06 ? 'быстрая на прямой' : sp < 0.98 ? 'неспешная' : 'ровный ход'); o.push(tu > 1.07 ? 'вёрткая' : tu < 0.97 ? 'тяжёлая в повороте' : 'послушная'); if (pop > 1.06) o.push('высоко прыгает'); o.push(st > 1.08 ? 'прощает ошибки' : st < 0.95 ? 'строгая' : 'устойчивая'); if (d.len > 2.15) o.push('спокойна на больших валах'); { const n = flaws(d).length; if (n) o.push(`изъянов: ${n}, просит ремонта`); } return o.join(', '); }
let n = 0;
// доска в виде, который понимают игра и makeBoard
export function forge(d) { const [sp, tu, pop, st] = stats(d); return { id: 'own' + (++n), own: true, d, name: d.name || 'Моя', price: 0, sp, tu, pop, st, perk: word(d), len: d.len, w: d.w, th: d.th, shape: d.shape, tail: d.tail, fins: d.fins, mat: d.mat, trail: d.c[1], ice9: d.mat === 'glass', soft: d.mat === 'foam' || d.mat === 'wood' ? 1 : 0, opacity: d.mat === 'glass' ? 0.9 : 0 }; }
export const ARTS = Object.fromEntries(Object.entries(PAINTS).map(([k, v]) => [k, v.name]));
