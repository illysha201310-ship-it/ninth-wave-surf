# Земля: пять слоёв из сканов Poly Haven (CC0) в две полосы jpg. Цвет подтянут к палитре игры, в нормали синий канал = высота.
# python -X utf8 -I land.py <папка tex> <папка assets>
import sys, numpy as np
from PIL import Image
T, A = sys.argv[1:3]; S = 1024
L = [('coast_sand_01', (.90, .80, .62), .75), ('leafy_grass', (.31, .47, .17), 1.7), ('rock_face_03', (.53, .485, .43), 1.15), ('grass_path_2', (.66, .54, .38), .9), ('coral_ground_02', (.55, .47, .46), 1.1)]
C, N = [], []
for n, t, k in L:
    im = lambda s, m='RGB': np.asarray(Image.open(f'{T}/{n}_{s}.jpg').convert(m).resize((S, S), Image.LANCZOS)).astype(np.float32) / 255
    c, nn, h = im('col'), im('nor'), im('disp', 'L'); m = c.mean((0, 1)); t = np.array(t); g = c.mean(2, keepdims=True); ao = np.asarray(Image.open(f'{T}/{n}_arm.jpg').convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float32)[..., :1] / 255
    c = t * (c / m) ** k; c = np.clip(c * (.55 + .45 * ao / ao.mean()), 0, 1); h = (h - np.percentile(h, 2)) / max(1e-3, np.percentile(h, 98) - np.percentile(h, 2)); C.append(c); N.append(np.dstack([nn[..., 0], nn[..., 1], np.clip(h, 0, 1)])); print(n, m.round(2), c.mean((0, 1)).round(2))
for k, a, q in (('land_col', C, 80), ('land_nor', N, 84)): Image.fromarray((np.clip(np.vstack(a), 0, 1) * 255).astype(np.uint8)).save(f'{A}/{k}.jpg', quality=q, subsampling=0 if k == 'land_nor' else 2)
