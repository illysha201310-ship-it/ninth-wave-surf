# Доска серфера: обводы, вогнутое дно, стрингер, плавники, резинка, накладка под стопу, воск и потёртости -> board.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np
L, W, TH = 1.86, .255, .034
def outline(t): return W * (max(0, 1 - abs((t - .02) / 1.0) ** (2.6 if t > .02 else 3.4))) ** (.62 if t > .02 else .50) * (1 - .10 * max(0, t) ** 2)
def rocker(t): return .115 * max(0, t) ** 2.4 + .045 * max(0, -t) ** 2.2
def deck():
    n, m = 96, 40; V, F, U = [], [], []
    for i in range(n + 1):
        t = -.985 + 1.98 * (.5 - .5 * math.cos(i / n * math.pi)); w = max(.004, outline(t)); th = TH * (1 - .55 * max(0, t) ** 2 - .35 * max(0, -t) ** 3)
        for j in range(m):
            a = j / m * math.tau; c, s = math.cos(a), math.sin(a); y = w * (abs(c) ** .72) * (1 if c > 0 else -1); e = abs(c); z = (th * .62 * (1 - e ** 3.2) + .004 if s >= 0 else -th * .44 * (1 - e ** 9) + .0045 * math.exp(-(y / w / .5) ** 2) * (1 - abs(t))) + rocker(t); V.append((t * L / 2, y, z)); U.append((t * .5 + .5, (.25 + y / W * .23) if s >= 0 else (.75 + y / W * .23)))
        if i < n: F += [(i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m) for j in range(m)]
    F += [tuple(range(m - 1, -1, -1)), tuple(n * m + j for j in range(m))]; return mesh('board', V, F, U)
def fin(x, y, h, cant, name):
    V, F = [], []; K = 14; P = 10
    for k in range(K + 1):
        q = k / K; ch = .115 * (1 - q) ** .55 * (h / .115) + .004; off = -.075 * q ** 1.7 * (h / .115); 
        for i in range(P * 2):
            u = i / P if i < P else (2 * P - i) / P; s = 1 if i < P else -1; tt = .0042 * math.sqrt(max(0, u * (1 - u))) * 2 * (1 - .6 * q); V.append((x + off + ch * (.5 - u), y + s * tt + q * h * cant, -.012 + rocker(2 * x / L) - q * h))
        if k < K: F += [(k * 2 * P + i, k * 2 * P + (i + 1) % (2 * P), (k + 1) * 2 * P + (i + 1) % (2 * P), (k + 1) * 2 * P + i) for i in range(2 * P)]
    F.append(tuple(range(K * 2 * P, (K + 1) * 2 * P))); return mesh(name, V, F)
def tex(size=1024): # рисунок палубы и дна: белым и чёрным задаём маски, цвет даёт игра
    n = size; u, v = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); t = u * 2 - 1; deckv = v < .5; y = np.where(deckv, (v - .25) / .23, (v - .75) / .23) * W; w = W * np.maximum(1e-4, 1 - np.abs((t - .02)) ** np.where(t > .02, 2.6, 3.4)) ** np.where(t > .02, .62, .5) * (1 - .10 * np.maximum(0, t) ** 2); r = np.random.RandomState(4); e = np.clip(y / w, -1.2, 1.2); st = lambda d, s=.004: np.clip(.5 - d / s, 0, 1)
    A = np.array([.93, .905, .84]); S = np.array([.05, .30, .42]); O = np.array([.95, .33, .12]); D = np.array([.03, .08, .14]); c = np.ones((n, n, 3)) * A; mixn = lambda c, k, m: c * (1 - m[..., None]) + np.array(k) * m[..., None]
    wv = y + .055 * np.sin(t * 5.2 + .6) + .030 * np.sin(t * 9.0) - .02; m = st(-(wv - .02), .004); c = np.where(deckv[..., None], mixn(c, S, m), c); c = np.where(deckv[..., None], mixn(c, O, st(np.abs(wv - .008) - .011)), c); c = np.where(deckv[..., None], mixn(c, A * .98, st(np.abs(wv - .046) - .0045)), c); c = np.where(deckv[..., None], mixn(c, A * .98, st(np.abs(wv - .066) - .0025)), c)
    sun = np.hypot((t - .50) * L / 2, y + .012); c = np.where(deckv[..., None], mixn(c, O, st(sun - .060)), c); c = np.where(deckv[..., None], mixn(c, A, st(np.abs(sun - .074) - .0035)), c); c = np.where(~deckv[..., None], mixn(c, S, st(np.abs(y) - .10 + .10 * np.maximum(0, t) ** 2)), c); c = np.where(~deckv[..., None], mixn(c, O, st(np.abs(np.abs(y) - .115 + .10 * np.maximum(0, t) ** 2) - .006)), c)
    c = mixn(c, [.30, .17, .08], st(np.abs(y) - .0022, .0015)); c = mixn(c, D, st(np.abs(np.abs(e) - .93) - .004, .006) * .8)
    f = lambda k: np.kron(r.rand(k, k), np.ones((n // k, n // k))); g = lambda k: (lambda a: sum(np.roll(np.roll(a, i, 0), j, 1) for i in (-n // k // 2, 0, n // k // 2) for j in (-n // k // 2, 0, n // k // 2)) / 9)(f(k)); dirt = .55 * g(16) + .3 * g(64) + .15 * g(128)
    pad = deckv & (t < -.52) & (t > -.90) & (np.abs(e) < .84); h = np.zeros((n, n)); gr = np.maximum(np.abs(np.sin(t * L * 260)), np.abs(np.sin(y * 520))); c = np.where(pad[..., None], D * (.7 + .5 * gr[..., None]), c); h += np.where(pad, .5 + .35 * (gr > .55), 0); wax = deckv & (t > -.50) & (t < .55); bump = np.clip((g(256) - .5) * 5, 0, 1) * np.clip((g(32) - .38) * 5, 0, 1); k = np.where(wax & (np.abs(e) < .86), bump, 0); c = c * (1 - .10 * dirt[..., None]) ; c = c * (1 - .30 * k[..., None]) + np.array([.92, .90, .84]) * .30 * k[..., None]; h += k * .5; ro = np.where(pad, .85, np.where(wax, .20 + .50 * k, .14)) + .12 * dirt
    sc = np.zeros((n, n)); 
    for _ in range(60): x0, y0, a, ln = r.rand() * n, r.rand() * n, r.randn() * .35, r.randint(20, 120); xs = (x0 + np.arange(ln) * math.cos(a)).astype(int) % n; ys = (y0 + np.arange(ln) * math.sin(a)).astype(int) % n; sc[ys, xs] = 1
    c = c * (1 - .22 * sc[..., None]); ro += .25 * sc; h -= .25 * sc; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 1.1; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 1.1; nn = np.stack([-dx, -dy, np.ones_like(h)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    def im(name, a, data):
        i = bpy.data.images.new(name, n, n); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; q = np.ones((n, n, 4), np.float32); q[..., :3] = a if data else np.where(a < .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055); i.pixels = q.ravel(); i.pack(); return i
    return im('board_c', np.clip(c, 0, 1), False), im('board_n', nn * .5 + .5, True), im('board_arm', np.stack([np.ones_like(ro), np.clip(ro, .05, 1), np.zeros_like(ro)], 2), True)
clean(); b = deck(); C, N, R = tex(); m = mat('board_m', C, N, R); b.data.materials.append(m); fs = [fin(-.66, .0, .105, 0, 'f0'), fin(-.52, .135, .095, .16, 'f1'), fin(-.52, -.135, .095, -.16, 'f2')]; fm = mat('fin_m', base=(.02, .10, .15), rough=.22)
for f in fs: f.data.materials.append(fm)
only(*fs); bpy.ops.object.join(); f = bpy.context.object; f.name = 'fins'
lb = bpy.data.objects.new('x', None); V, F = [], []; pts = [Vector((-.86 - .02 * k, .012 * math.sin(k * .9), rocker(-.95) + .026 + .010 * math.sin(k * .5))) for k in range(8)]
for i, p in enumerate(pts):
    for j in range(8): a = j / 8 * math.tau; V.append(p + Vector((0, math.cos(a), math.sin(a))) * .0045)
    if i < 7: F += [(i * 8 + j, i * 8 + (j + 1) % 8, (i + 1) * 8 + (j + 1) % 8, (i + 1) * 8 + j) for j in range(8)]
l = mesh('leash', V, F); l.data.materials.append(mat('leash_m', base=(.02, .02, .025), rough=.5)); only(b); mod(b, 'WEIGHTED_NORMAL', keep_sharp=True) if False else None
if '--look' in sys.argv: look(os.environ['SHOT'] + '/board.jpg', cam=(-1.0, -1.5, 1.15), at=(0, 0, 0), fov=44, size=(1000, 640), sun=(.3, -.4, .8), samples=24); b.rotation_euler = f.rotation_euler = l.rotation_euler = (math.pi, 0, 0); look(os.environ['SHOT'] + '/board2.jpg', cam=(-1.0, -1.5, 1.15), at=(0, 0, 0), fov=44, size=(1000, 640), sun=(.3, -.4, .8), samples=16); b.rotation_euler = f.rotation_euler = l.rotation_euler = (0, 0, 0)
export('board', [b, f, l], q=88)
