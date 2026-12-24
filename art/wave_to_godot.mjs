// Переводит GLSL волны из игры в шейдер Godot: формулы те же, меняется только синтаксис.
import { writeFileSync } from 'node:fs';
import { GLSL_SEA, GLSL_WAVE, MAXS } from '../src/wave.js';
let s = (GLSL_SEA + GLSL_WAVE).replace(/#define PI .*/g, '').replace(/uniform sampler2D uHM; float hm\(vec2 w\)\{.*?return t\.r\+t\.g;\}/s, 'uniform sampler2D uHM:filter_linear,repeat_disable; float hm(vec2 w){vec2 q=(w-vec2(-225.,-520.))/450.;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return -18.;return textureLod(uHM,q,0.).r;}');
s = s.replace(/uniform sampler2D uDM; uniform float uDx;\s*float dmf[^\n]*/, 'float dmf(float x){return 1.;}').replace(/\bwp\(/g, 'wpt(');
const glob = ['gH', 'gW', 'gh', 'gh2', 'gk', 'gst', 'gb'];
s = s.replace(/float gH,gW,gh,gh2,gk,gst,gb;/, ''); // глобальных переменных в Godot нет: собираем структуру
s = s.replace('void col(float x){', 'struct C{float gH;float gW;float gh;float gh2;float gk;float gst;float gb;};\nC col(float x){C c;').replace(/(gk=\(1\.-ss\(-uTl-12\.[^\n]*)\n\}/, '$1\nreturn c;\n}').replace('vec2 bk(float z0', 'vec2 bk(C c,float z0').replace('vec2 prof(float v){', 'vec2 prof(C c,float v){').replace(/bk\((-?\.)/g, 'bk(c,$1').replace('vec3 wpt(float x,float v){col(x);vec2 q=prof(v);', 'vec3 wpt(float x,float v){C c=col(x);vec2 q=prof(c,v);');
for (const g of glob) s = s.replace(new RegExp(`(?<![\\w.])${g}(?![\\w])(?!;float|;\\})`, 'g'), `c.${g}`);
s = s.replace(/struct C\{.*?\};/, 'struct C{float gH;float gW;float gh;float gh2;float gk;float gst;float gb;};').replace(/vec2 A,B,C;/, 'vec2 A,B,D;').replace(/;C=vec2/g, ';D=vec2').replace(/\n\s*C=vec2/g, '\nD=vec2').replace(/mix\(mix\(A,B,min\(c\.gh,1\.\)\),C,c\.gk\)/, 'mix(mix(A,B,min(c.gh,1.)),D,c.gk)').replace(/;C=bk/g, ';D=bk');
s = s.replace(/uniform vec2 uTubes\[\d\]; uniform vec2 uRamps\[\d\];/, `uniform vec2 uTubes[${MAXS}]; uniform vec2 uRamps[${MAXS}];`);
const num = (t) => t.replace(/(?<![\w.])(\d+)\.(?![\d\w])/g, '$1.0').replace(/(?<![\w.\d])\.(\d+)/g, '0.$1').replace(/(\d)e-(\d)/g, '$1e-$2');
s = num(s).replace(/uniform (float|vec4) ([\w,]+);/g, (_, t, l) => l.split(',').map((n) => `uniform ${t} ${n};`).join(' '));
writeFileSync(process.argv[2], s); console.log(s.length);
