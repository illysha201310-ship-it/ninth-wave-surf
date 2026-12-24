// assets/*.glb -> dist/a/*.js: сжатие meshopt и упаковка в скрипт, который открывается и с диска, и по ссылке.
// node art/pack.mjs [имена] ; путь к gltfpack: GLTFPACK=~/tools3d/npm/node_modules/gltfpack/library.js
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url'; import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('..', import.meta.url)), GP = process.env.GLTFPACK || homedir() + '/tools3d/npm/node_modules/gltfpack/library.js', pick = process.argv.slice(2); mkdirSync(R + 'dist/a', { recursive: true }); let sum = 0;
const gp = (await import(pathToFileURL(GP).href)), pack = gp.pack || gp.default.pack;
for (const f of readdirSync(R + 'assets')) {
  const k = f.replace(/\.\w+$/, ''); if (pick.length && !pick.includes(k)) continue; let b;
  if (f.endsWith('.glb')) { await pack(['-i', 'in.glb', '-o', 'out.glb', '-cc', '-kn', '-km', '-ke', '-vpf', '-vt', '14', '-vn', '10', '-ce', 'ext'], { read: () => readFileSync(R + 'assets/' + f), write: (_, d) => { b = Buffer.from(d); } }); } else if (/\.jpe?g$/.test(f)) b = readFileSync(R + 'assets/' + f); else continue;
  writeFileSync(`${R}dist/a/${k}.js`, `(window.__A=window.__A||{})["${k}"]="${b.toString('base64')}"`); sum += b.length; console.log(k, (statSync(R + 'assets/' + f).size / 1e6).toFixed(2), '->', (b.length / 1e6).toFixed(2), 'МБ');
}
console.log('всего', (sum / 1e6).toFixed(1), 'МБ');
