// Места. H: высота волны в метрах (серфер ростом 1,5 м), speed: скорость обвала вдоль волны, chop: зыбь, P: секунд между волнами сета
// mix: вес участков на волне { tube: труба, ramp: трамплин, stars: дорожка звёзд }
import { LEGENDS } from './facts.js';
// lvl: с какого уровня открыто. trial: испытание на одной волне, goal: дистанция
export const SPOTS = [
  {
    id: 'world', lvl: 1, world: 1, name: 'Архипелаг', tag: 'Открытый мир: острова, люди, риф и волны, которые приходят на твой зов', sizeTxt: 'открытый мир',
    H: 12, speed: 18, hol: 0.97, tl: 30, chop: 0.8, P: 15, mix: { stars: 2, tube: 3, ramp: 2 },
    c: { deep: '#06486b', mid: '#16a6b4', glow: '#7ff0d8', foam: '#ffffff', top: '#2a7fc4', hor: '#ffd9a8', sun: '#fff3cf', land: '#3f7a4a', rock: '#7d7463', sand: '#ecd8a4' },
    sunDir: [0.55, 0.5, -0.55], fog: 0.0006, light: 2.6, amb: 1.5,
  },
  {
    id: 'bay', lvl: 1, name: 'Ленивая бухта', tag: 'Волны с пятиэтажный дом. Здесь это называется «спокойно»',
    H: 15, speed: 19, hol: 0.95, tl: 34, chop: 0.8, P: 15, mix: { stars: 3, tube: 2, ramp: 2 },
    c: { deep: '#06486b', mid: '#118c9f', glow: '#7ff0d8', foam: '#ffffff', top: '#2a7fc4', hor: '#cfe8f4', sun: '#fff3cf', land: '#3f7a4a', rock: '#7d7463', sand: '#ecd8a4' },
    sunDir: [0.55, 0.5, -0.55], fog: 0.0011, light: 2.6, amb: 1.5,
  },
  {
    id: 'glass', lvl: 3, name: 'Стеклянная труба', tag: 'Длинные тоннели, в которых помещается автобус',
    H: 21, speed: 22.5, hol: 1, tl: 56, chop: 0.6, P: 16, mix: { stars: 1, tube: 6, ramp: 1 },
    c: { deep: '#033c46', mid: '#0b8073', glow: '#a6ffc4', foam: '#fbfffa', top: '#1c6f9e', hor: '#dff2e4', sun: '#fffbe0', land: '#2f6647', rock: '#6a6a5a', sand: '#e4d5a4' },
    sunDir: [0.6, 0.42, -0.62], fog: 0.0012, light: 2.6, amb: 1.4,
  },
  {
    id: 'ramps', lvl: 4, name: 'Трамплины', tag: 'Закат. Волна вздувается и бросает в небо',
    H: 20, speed: 22.5, hol: 0.95, tl: 42, chop: 1, P: 16, mix: { stars: 1, tube: 1, ramp: 6 },
    c: { deep: '#3a2350', mid: '#a94a62', glow: '#ffc37a', foam: '#fff0dc', top: '#51458f', hor: '#ffb46b', sun: '#ffd98a', land: '#5a3a58', rock: '#7a4a55', sand: '#cf9470' },
    sunDir: [0.8, 0.17, -0.5], fog: 0.0012, light: 2.5, amb: 1.4,
  },
  {
    id: 'neon', lvl: 2, name: 'Светящаяся ночь', tag: 'Под доской темнота, вокруг светится планктон',
    H: 22, speed: 23.5, hol: 1, tl: 50, chop: 0.8, P: 16, mix: { stars: 2, tube: 3, ramp: 3 },
    c: { deep: '#020a1c', mid: '#08264a', glow: '#1a86ad', foam: '#5ff6ff', top: '#040817', hor: '#1b2c5a', sun: '#cfe0ff', land: '#0d1a38', rock: '#141f3c', sand: '#26345e' },
    sunDir: [0.62, 0.42, -0.6], fog: 0.0013, light: 2.6, amb: 2.8, night: 1, glow: 1,
  },
  {
    id: 'ash', lvl: 5, name: 'Пепельный риф', tag: 'Чёрная вода под проснувшимся вулканом',
    H: 28, speed: 26, hol: 1, tl: 54, chop: 1.3, P: 17, mix: { stars: 1, tube: 3, ramp: 3 },
    c: { deep: '#0f1019', mid: '#332c38', glow: '#ff7a3a', foam: '#ffe2c8', top: '#231a22', hor: '#c4502e', sun: '#ff9a55', land: '#2a1f22', rock: '#1c1518', sand: '#4a342e' },
    sunDir: [0.8, 0.13, -0.55], fog: 0.0013, light: 2.6, amb: 2.0, volcano: 1,
  },
  {
    id: 'ninth', lvl: 8, name: 'Девятый вал', tag: 'Сорок два метра. Четырнадцать этажей воды идут прямо на тебя',
    H: 42, speed: 32, hol: 1, tl: 84, chop: 2.4, P: 18, mix: { stars: 1, tube: 3, ramp: 3 },
    c: { deep: '#071a20', mid: '#1f4a50', glow: '#7fc2ac', foam: '#e6f1ef', top: '#1f2b33', hor: '#83989a', sun: '#dfe9d8', land: '#2a3b3c', rock: '#2d3838', sand: '#5a635c' },
    sunDir: [0.55, 0.45, -0.6], fog: 0.0015, light: 1.8, amb: 1.6, storm: 1,
  },
  {
    id: 'legends', lvl: 6, name: 'Легенды', tag: 'Восемь записанных волн настоящей высоты. Перед каждой: где, когда и кто её проехал', sizeTxt: 'от 12 до 26 м', legends: LEGENDS,
    H: 24, speed: 24, hol: 1, tl: 50, chop: 1.2, P: 20, mix: { stars: 2, tube: 2, ramp: 2 },
    c: { deep: '#052c44', mid: '#17707f', glow: '#a5f0d2', foam: '#ffffff', top: '#3c74a6', hor: '#f3dcb8', sun: '#ffe9b8', land: '#6d6a45', rock: '#8a7257', sand: '#e2c48c' },
    sunDir: [0.7, 0.24, -0.55], fog: 0.0011, light: 2.6, amb: 1.5,
  },
  {
    id: 'cave', lvl: 4, name: 'Хрустальный грот', tag: 'Испытание: волна идёт сквозь пещеру. Доедь до света, не задев камни', sizeTxt: 'испытание, 1800 м', trial: 1, cave: 1, goal: 1800,
    H: 15, speed: 21, hol: 1, tl: 40, chop: 0.5, P: 16, mix: { stars: 3, tube: 2, ramp: 2 },
    c: { deep: '#0a2a52', mid: '#17809c', glow: '#63f3e6', foam: '#d9fbff', top: '#0a1230', hor: '#1d3f6e', sun: '#bfeaff', land: '#24304f', rock: '#3a3a63', sand: '#6f78a8' },
    sunDir: [0.75, 0.5, 0.35], fog: 0.0042, light: 2.2, amb: 2.6, night: 0.22,
  },
  {
    id: 'lava', lvl: 6, name: 'Лавовый каньон', tag: 'Испытание: волна из лавы между чёрными скалами. Доска огнеупорная, честное слово', sizeTxt: 'испытание, 2000 м', trial: 1, lava: 1, goal: 2000,
    H: 17, speed: 23, hol: 1, tl: 44, chop: 0.5, P: 16, mix: { stars: 2, tube: 2, ramp: 3 },
    c: { deep: '#2a0a08', mid: '#8a1d0c', glow: '#ffb03a', foam: '#ffc24a', top: '#1a0d18', hor: '#c2411c', sun: '#ffb066', land: '#2a1c20', rock: '#2b1f26', sand: '#4d3a3a' },
    sunDir: [0.8, 0.25, 0.3], fog: 0.0024, light: 2.4, amb: 2.2, volcano: 1,
  },
];
