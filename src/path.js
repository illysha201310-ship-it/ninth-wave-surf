// Путь героя: что растёт между заплывами. Чистые данные и правила, без экрана и воды: их легко проверить отдельно.
// Приём открывается только практикой: не очками, а тем, что ты это сделал. Каждый приём меняет езду: ход, полёт, посадку, воду в руках.
// Новая стихия позже = свой список веток с тем же видом записи, остальной код о воде ничего не знает.
export const TECH = {
  water: [
    { id: 'arc', name: 'Дуга', ic: '⌒', t: [
      { id: 'ar1', name: 'Память дуги', n: 25, k: 'arc', how: 'Проложи 25 гладких дуг', txt: 'каждая гладкая дуга разгоняет доску' },
      { id: 'ar2', name: 'Серп', n: 120, k: 'arc', how: 'Проложи 120 гладких дуг', txt: 'каждая третья дуга возвращает воду в руки' }] },
    { id: 'air', name: 'Полёт', ic: '↑', t: [
      { id: 'ai1', name: 'Мягкая вода', n: 15, k: 'air', how: 'Приземлись 15 раз', txt: 'вода ловит доску: посадка прощает больше' },
      { id: 'ai2', name: 'Второе крыло', n: 60, k: 'air', how: 'Приземлись 60 раз', txt: 'водяные крылья раскрываются дважды за полёт' }] },
    { id: 'crest', name: 'Гребень', ic: '⌃', t: [
      { id: 'cr1', name: 'Через спину', n: 12, k: 'cross', how: 'Переедь гребень 12 раз', txt: 'после гребня доска получает ход' },
      { id: 'cr2', name: 'Соль на губах', n: 50, k: 'cross', how: 'Переедь гребень 50 раз', txt: 'каждый гребень добавляет потока' }] },
    { id: 'tube', name: 'Труба', ic: '◎', t: [
      { id: 'tu1', name: 'Дыхание трубы', n: 15, k: 'tube', how: 'Проведи в трубе 15 секунд', txt: 'в трубе вода сама набирается в руки' },
      { id: 'tu2', name: 'Свет в конце', n: 60, k: 'tube', how: 'Проведи в трубе минуту', txt: 'труба выстреливает тебя дальше' }] },
    { id: 'dash', name: 'Рывок', ic: '»', t: [
      { id: 'd1', name: 'Попутный толчок', n: 20, k: 'dash', how: 'Сделай 20 рывков в вольном море', txt: 'рывок несёт вдвое дольше' },
      { id: 'd2', name: 'Двойной рывок', n: 60, k: 'dash', how: 'Сделай 60 рывков', txt: 'два рывка подряд' }] },
  ],
};
const KNOWN = new Set(TECH.water.flatMap((B) => B.t.map((t) => t.id)));
export const LV = (xp) => { let l = 1, n = 200, a = 0; while (xp - a >= n) { a += n; l++; n = Math.round(n * 1.28); } return { l, xp: xp - a, need: n }; };

// люди острова: у каждого свои поручения и свои дары за доверие
export const FOLK = {
  oma: { name: 'Ома', care: 'море и равновесие', gift: ['море прощает первое падение', 'вода набирается быстрее'] },
  tik: { name: 'Тик', care: 'трюки и смелость', gift: ['выходишь с полной водой', 'рывок копится быстрее'] },
  ray: { name: 'Рэй', care: 'риск и добыча', gift: ['раковины богаче', 'при падении море забирает вдвое меньше'] },
};
export const TRUST = [3, 8];
const JOBS = [
  ['oma', 'arc', 12, 'Проложи 12 гладких дуг', 25], ['oma', 'line', 2, 'Собери 2 чистые линии жемчуга', 30], ['oma', 'pal', 3, 'Подружись с 3 морскими зверями', 30], ['oma', 'form', 6, 'Помоги себе водой 6 раз', 25], ['oma', 'giant', 1, 'Проедь Девятый вал до конца', 90],
  ['tik', 'air', 5, 'Приземлись 5 раз', 25], ['tik', 'spin', 3, 'Сделай 3 оборота на 360', 25], ['tik', 'ask', 2, 'Выполни 2 просьбы осьминога', 35], ['tik', 'conch', 1, 'Догони золотого конька', 45], ['tik', 'big', 2, 'Продержись в воздухе две секунды, дважды', 35],
  ['ray', 'shell', 2, 'Открой 2 раковины', 25], ['ray', 'dist', 3000, 'Пройди 3 км за один заплыв', 30], ['ray', 'cross', 4, 'Переедь гребень 4 раза', 25], ['ray', 'bag', 60, 'Принеси на берег 60 жемчужин за раз', 35], ['ray', 'tube', 6, 'Проведи в трубе 6 секунд', 30],
];
export const fresh = () => ({ xp: 0, n: {}, got: [], rep: { oma: 0, tik: 0, ray: 0 }, jobs: [], ji: { oma: 0, tik: 0, ray: 0 }, best: { dist: 0, bag: 0 }, kills: {}, giants: 0, trips: 0 });

export class Path {
  constructor(save, keep) { const f = fresh(), w = save.wild || {}; this.keep = keep; this.w = save.wild = { ...f, ...w, rep: { ...f.rep, ...w.rep }, ji: { ...f.ji, ...w.ji }, best: { ...f.best, ...w.best } }; this.news = []; /* старые боевые приёмы и поручения из прежних версий уходят, опыт остаётся */ this.w.got = this.w.got.filter((id) => KNOWN.has(id)); this.w.jobs = this.w.jobs.filter((j) => JOBS.some((q) => q[0] === j.who && q[1] === j.k && q[3] === j.txt)); this.fill(); }
  has(id) { return this.w.got.includes(id); }
  get lv() { return LV(this.w.xp).l; }
  trust(k) { return TRUST.filter((n) => this.w.rep[k] >= n).length; }
  fill() { for (const who of Object.keys(FOLK)) if (!this.w.jobs.some((j) => j.who === who)) { const L = JOBS.filter((j) => j[0] === who), q = L[this.w.ji[who]++ % L.length]; this.w.jobs.push({ who, k: q[1], n: q[2], txt: q[3], pay: q[4], c: 0 }); } }
  // событие из моря: копится и в приёмы, и в поручения. Возвращает новости для экрана
  note(k, v = 1, set) {
    const w = this.w, out = []; w.n[k] = set ? Math.max(w.n[k] || 0, v) : (w.n[k] || 0) + v;
    for (const B of TECH.water) for (let i = 0; i < B.t.length; i++) { const t = B.t[i]; if (t.k === k && !this.has(t.id) && w.n[k] >= t.n && (!i || this.has(B.t[i - 1].id))) { w.got.push(t.id); w.xp += 40; out.push({ type: 'tech', t, B }); } }
    for (const j of [...w.jobs]) if (j.k === k) { j.c = Math.min(j.n, set ? Math.max(j.c, v) : j.c + v); if (j.c >= j.n) { const a = this.trust(j.who); w.rep[j.who]++; w.xp += 35; w.jobs.splice(w.jobs.indexOf(j), 1); out.push({ type: 'job', j, gift: this.trust(j.who) > a ? FOLK[j.who].gift[a] : null }); } }
    if (out.length) { this.fill(); this.keep(); } return out;
  }
  gain(xp) { const a = this.lv; this.w.xp += Math.round(xp); return this.lv > a ? this.lv : 0; }
}
