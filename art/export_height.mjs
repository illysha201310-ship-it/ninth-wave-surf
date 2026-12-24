// Высоты домашнего острова из игры → файл для любого другого движка: node art/export_height.mjs <куда>
import { writeFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { createTerrain } from '../src/terrain.js';
import { noiseTexture } from '../src/noise.js';
const T = createTerrain({ uHM: { value: null } }, noiseTexture()), N = 301, S = 1.5, X0 = -225, Z0 = -520, a = new Float32Array(N * N); void THREE;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[j * N + i] = T.at(X0 + i * S, Z0 + j * S);
writeFileSync(process.argv[2], Buffer.from(a.buffer)); console.log(N, S, X0, Z0, Math.min(...a), Math.max(...a));
