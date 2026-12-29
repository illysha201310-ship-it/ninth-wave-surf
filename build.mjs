// Сборка: node build.mjs → dist/index.html + dist/a (модели, их готовит art/pack.mjs). Открывается двойным кликом, без интернета
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const bin = process.env.ESBUILD ? `"${process.env.ESBUILD}"` : 'npx -y esbuild@0.28.2';
execSync(`${bin} src/start.js --bundle ${process.env.RAW ? '' : '--minify'} --format=iife --target=es2021 --charset=utf8 --legal-comments=none --outfile=dist/_b.js`, { stdio: 'inherit' });
const js = readFileSync('dist/_b.js', 'utf8').replaceAll('</script', '<\\/script');
const OUT = process.env.OUT || 'index.html'; writeFileSync('dist/' + OUT, readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => '/* three.js (MIT), threejs.org/license */\nsetTimeout(() => {' + js + '\n}, 60);'));
rmSync('dist/_b.js'); console.log('dist/' + OUT, (js.length / 1024 | 0) + ' КБ');
