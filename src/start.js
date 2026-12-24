// Запуск: сперва модели из Blender, потом игра. Полоса показывает настоящую загрузку.
import { model, layers } from './assets.js';
const L = ['lio', 'nita', 'shen', 'oma', 'tik', 'ray', 'fisher', 'colossus', 'ruins', 'palm', 'reef', 'rock_moss_set_01', 'coast_land_rocks_03', 'namaqualand_cliff_02'], box = document.querySelector('#load'), bar = document.createElement('i'); let n = 0;
box.append(bar); bar.style.cssText = 'display:block;height:4px;margin-top:18px;border-radius:2px;background:currentColor;transform-origin:0 50%;transform:scaleX(0);transition:transform .25s';
const jobs = [...L.map((k) => () => model(k)), () => layers('land_col'), () => layers('land_nor')];
Promise.all(jobs.map((f) => f().then(() => { bar.style.transform = `scaleX(${++n / jobs.length})`; }))).then(() => new Promise((r) => setTimeout(r, 40))).then(() => import('./main.js')).catch((e) => { console.error(e); box.textContent = 'Не загрузились модели. Папка «a» должна лежать рядом с игрой. Обнови страницу.'; });
