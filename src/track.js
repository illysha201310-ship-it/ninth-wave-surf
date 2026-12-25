// Трассы: какие волны стоят в каждом из трёх направлений. Устройство самой арены лежит в arena.js.
// lanes: l левое (вал позади, выше и быстрее), m центр, r правое (вал впереди, ниже и спокойнее). Виды волн: KIND в arena.js
// H: высота среднего вала, v: его скорость, turns: повороты всей дороги [сдвиг, начало, конец], floor: насколько глубоки седловины
// sky: час старта, сколько часов проходит за гонку, погода в начале и к чему она идёт
import { buildArena, CZ, vOf } from './arena.js';
export { CZ, vOf };
export const TRACKS = {
  lagoon: { name: 'Лагуна', theme: 'bay', H: 7.5, v: 19.5, len: 1720, lanes: { l: ['roll', 'wall', 'giant', 'pipe'], m: ['start', 'roll', 'ripple', 'twin', 'end'], r: ['ripple', 'wall', 'roll', 'comb'] }, turns: [[-34, 620, 860]], sky: { h: 9, span: 3.2, from: 'clear', to: 'clouds' } },
  reef: { name: 'Стеклянный риф', theme: 'glass', H: 9, v: 21, len: 2320, lanes: { l: ['wall', 'reef', 'giant', 'pipe', 'slab'], m: ['start', 'pipe', 'ripple', 'wall', 'end'], r: ['roll', 'twin', 'reef', 'ripple', 'pipe'] }, turns: [[40, 420, 700], [-52, 1250, 1600]], sky: { h: 12, span: 4, from: 'clear', to: 'clouds' } },
  cliffs: { name: 'Закатные клыки', theme: 'ramps', H: 9.5, v: 21, len: 2300, lanes: { l: ['comb', 'giant', 'twin', 'slab'], m: ['start', 'twin', 'ripple', 'comb', 'end'], r: ['ripple', 'roll', 'reef', 'twin'] }, turns: [[-46, 300, 560], [60, 1300, 1700]], sky: { h: 16.6, span: 2.8, from: 'clear', to: 'clear' } },
  neon: { name: 'Светящийся пролив', theme: 'neon', H: 9.5, v: 22, len: 2520, lanes: { l: ['wall', 'giant', 'comb', 'pipe', 'slab'], m: ['start', 'twin', 'pipe', 'ripple', 'end'], r: ['pipe', 'ripple', 'twin', 'reef', 'roll'] }, turns: [[58, 500, 860], [-58, 1500, 1900]], sky: { h: 20.6, span: 5, from: 'clouds', to: 'storm' } },
  grotto: { name: 'Хрустальный грот', theme: 'cave', H: 8, v: 21, len: 2300, lanes: { l: ['frost', 'giant', 'pipe', 'reef'], m: ['start', 'frost', 'ripple', 'boil', 'end'], r: ['pipe', 'reef', 'frost', 'ripple'] }, turns: [], sky: { h: 11, span: 3, from: 'fog', to: 'clear' } },
  forge: { name: 'Кузня', theme: 'lava', H: 9.5, v: 22.5, len: 2620, lanes: { l: ['slab', 'boil', 'giant', 'reef', 'comb'], m: ['start', 'boil', 'ripple', 'slab', 'end'], r: ['reef', 'wall', 'boil', 'ripple', 'pipe'] }, turns: [[-50, 500, 800], [56, 1500, 1850]], sky: { h: 17.5, span: 3, from: 'clouds', to: 'clouds' } },
  ash: { name: 'Пепельный риф', theme: 'ash', H: 10.5, v: 23, len: 2800, lanes: { l: ['reef', 'giant', 'boil', 'comb', 'slab'], m: ['start', 'reef', 'twin', 'boil', 'end'], r: ['wall', 'ripple', 'pipe', 'reef', 'twin'] }, turns: [[54, 400, 700], [-60, 1700, 2050]], sky: { h: 18, span: 4, from: 'clouds', to: 'storm' } },
  ninth: { name: 'Девятый вал', theme: 'ninth', H: 34, v: 30, len: 2500, solo: true, floor: 0.82, lanes: { m: ['start', 'pipe', 'slab', 'pipe', 'end'] }, turns: [[-40, 700, 1100], [60, 1500, 2000]], sky: { h: 3.4, span: 3.2, from: 'storm', to: 'storm' } },
  lesson: { name: 'Первая вода', theme: 'bay', H: 6.4, v: 17, len: 3600, soft: true, floor: 0.62, lanes: { l: ['roll', 'wall', 'roll', 'wall', 'roll'], m: ['start', 'wall', 'roll', 'wall', 'end'], r: ['roll', 'wall', 'roll', 'wall', 'roll'] }, turns: [[26, 900, 1300]], sky: { h: 8, span: 2, from: 'clear', to: 'clear' } },
};
export const buildTrack = buildArena;
