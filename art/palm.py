# Кокосовая пальма: ствол с рубцами, 18 листьев с настоящими листочками, кокосы. LOD0 вблизи, LOD1 вдали.
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
T = LIB + '/ph/tex/'
def trunk(seed, rings, seg, H, bend):
    R = random.Random(seed); V, F, U = [], [], []
    def c(t): return Vector((bend * t ** 1.8, 0.25 * math.sin(t * 3 + seed) * t, H * t))
    n = int(rings)
    for i in range(n + 1):
        t = i / n; p = c(t); d = (c(min(1, t + .01)) - c(max(0, t - .01))).normalized(); x = d.cross(Vector((0, 1, 0))).normalized(); y = d.cross(x)
        r = .115 + .055 * (1 - t) + .16 * math.exp(-t * 16) + .035 * math.exp(-(1 - t) * 18); k = (i % 3 == 0) * .016 - (i % 3 == 1) * .006
        for j in range(seg + 1):
            a = j / seg * math.tau; q = r + k + .010 * math.sin(a * 5 + i * 1.7) + .03 * math.exp(-t * 16) * math.sin(a * 7 + 1); V.append(p + x * math.cos(a) * q + y * math.sin(a) * q); U.append((j / seg * 2, t * H * .9))
            if i < n and j < seg: a0 = i * (seg + 1) + j; F.append((a0, a0 + 1, a0 + seg + 2, a0 + seg + 1))
    return V, F, U, c(1)
P_top = None
def frond(P, az, el, L, pairs, droop, age, seed, fine):
    V, F, U, C = P; R = random.Random(seed); top = P_top; out = Vector((math.cos(az), math.sin(az), 0)); side = Vector((-math.sin(az), math.cos(az), 0)); N = 14 if fine else 6
    def rc(t): return top + out * (L * t * math.cos(el) * (1 - .10 * t * t)) + Vector((0, 0, L * (t * math.sin(el) - droop * t * t * .62 - .10 * t ** 4)))
    def fr(t): d = (rc(min(1, t + .01)) - rc(max(0, t - .01))).normalized(); return d, d.cross(side).normalized() * -1
    g0 = Vector((.085, .20, .035)); g1 = Vector((.21, .36, .075)); dry = Vector((.42, .30, .11)); mixc = lambda a, b, t: a + (b - a) * t
    b0 = len(V)
    for i in range(N + 1): # черешок
        t = i / N; p = rc(t); d, u = fr(t); w = .034 * (1 - t) ** .8 + .004
        for q in ((side * w), (u * w * .8), (-side * w), (-u * w * .7)): V.append(p + q); U.append((.5, t)); C.append((*mixc(Vector((.30, .36, .10)), dry, age * .7), t))
        if i < N:
            for j in range(4): a = b0 + i * 4 + j; e = b0 + i * 4 + (j + 1) % 4; F.append((a, e, e + 4, a + 4))
    for i in range(pairs):
        t = .13 + .86 * (i + .5) / pairs; p = rc(t); d, u = fr(t); ln = L * .235 * math.sin(min(1, t * 1.08 + .13) * math.pi * .93) ** .55 * (1 if fine else 1.05); wd = (.036 if fine else .085) * L / 3.6
        for s in (1, -1):
            j = R.random; ang = math.radians(62 - 34 * t + 8 * (j() - .5)); dr = d * math.cos(ang) + side * s * math.sin(ang); lift = .20 - .15 * t + .12 * (j() - .5); dr = (dr + u * lift).normalized(); hang = Vector((0, 0, -1)) * ln * (.32 + .30 * age + .22 * j()); nn = dr.cross(d * s).normalized(); nn = nn if nn.z > 0 else -nn; wv = nn.cross(dr).normalized()
            tip = max(0, (j() - .72)) * 2 + age * .55; base = mixc(g0, g1, .35 + .5 * j()); K = 2 if fine else 1; b = len(V)
            for k in range(K + 1):
                q = k / K; c = p + dr * ln * q + hang * q * q; w = wd * (math.sin(min(1, q * .86 + .16) * math.pi) ** .8 if K > 1 else (1 - q)) + .0015; col = mixc(base, mixc(g1, dry, min(1, tip)), q); fold = nn * w * .45
                V.append(c + wv * w + fold); V.append(c); V.append(c - wv * w + fold); U += [(0, q), (.5, q), (1, q)]; C += [(*col, t), (*(col * .72), t), (*col, t)]
                if k < K: a = b + k * 3; F += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
def make(name, seed, fine, H=8.2, bend=2.1):
    global P_top; V, F, U, P_top = trunk(seed, 42 if fine else 14, 11 if fine else 7, H, bend); tr = mesh(name + '_trunk', V, F, U); tr.data.materials.append(mat('palm_bark', T + 'palm_tree_bark_col.jpg', T + 'palm_tree_bark_nor.jpg', T + 'palm_tree_bark_arm.jpg')); paint(tr, lambda i, p, n: (1, 1, 1, max(0, p.z / H) ** 2 * .25))
    P = ([], [], [], []); R = random.Random(seed + 5); n = 17 if fine else 13
    for i in range(n):
        q = i / (n - 1); el = math.radians(74 - 96 * q ** .85); frond(P, i * 2.39996 + R.random() * .25, el, 3.5 + .5 * R.random() - .5 * (q < .15), 32 if fine else 13, .42 + .30 * q + .08 * R.random(), max(0, (q - .72) / .28) ** 1.4, seed * 31 + i, fine)
    lf = mesh(name + '_leaf', *P[:3], col=P[3]); m = mat('palm_leaf', rough=.52, two=True, vcol=True); lf.data.materials.append(m)
    V, F, C = [], [], []
    if fine:
        for i in range(6):
            a = i * 1.05 + .3; c = P_top + Vector((math.cos(a) * .22, math.sin(a) * .22, -.24 - .08 * (i % 2))); b = len(V)
            for y in range(9):
                f = y / 8 * math.pi
                for x in range(13): g = x / 12 * math.tau; V.append(c + Vector((math.sin(f) * math.cos(g) * .115, math.sin(f) * math.sin(g) * .115, math.cos(f) * .145))); C.append((.23, .27, .07, .2) if i % 3 else (.26, .16, .07, .2)); 
                if y < 8: F += [(b + y * 13 + x, b + (y + 1) * 13 + x, b + (y + 1) * 13 + x + 1, b + y * 13 + x + 1) for x in range(12)]
        nt = mesh(name + '_nut', V, F, [(0, 0)] * len(V), C); nt.data.materials.append(m); only(lf, nt); bpy.ops.object.join()
    return [tr, lf]
clean(); a = make('palm0', 3, True); b = make('palm1', 3, False)
if '--look' in sys.argv:
    for o in b: o.hide_render = True
    look(os.environ['SHOT'] + '/palm.jpg', cam=(9, -13, 3), at=(1.2, 0, 5.2), fov=42, size=(760, 760))
shrink(512); export('palm', a + b, q=80)
