# Мифы и морские жители: статуи, руины, звери. Мягкие тела из шаров и трубок, цвет и тени в вершинах, без текстур.
# Запуск: blender -b -P myth.py -- colossus horse cyclops ruins hippo whale dolphin octo clam seahorse disc puffer [--look]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np, random
from toon import ball, pipe, bez, hx, ss, mix, X
import people as PP
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
R = random.Random(4); PI = math.pi
def join(P): only(*P); bpy.context.view_layer.objects.active = P[0]; (bpy.ops.object.join() if len(P) > 1 else None); return bpy.context.object
def fuse(P, vox, sm=5, n=4000): o = join(P); mod(o, 'REMESH', mode='VOXEL', voxel_size=vox); (mod(o, 'SMOOTH', factor=.5, iterations=sm) if sm else None); decimate(o, n); return o
def ao(o, dist=.3, n=20):
    t = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()); D = []; r = random.Random(1); out = []
    while len(D) < n: D.append(X((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized())
    for v in o.data.vertices:
        p = v.co + v.normal * dist * .01; h = m = 0
        for d in D:
            c = d.dot(v.normal); d, c = (-d, -c) if c < 0 else (d, c); m += c; q = t.ray_cast(p, d, dist); h += c * (1 - q[3] / dist) if q[0] is not None else 0
        out.append(1 - h / (m or 1))
    return out
def tint(o, f, dist=.3, k=.6): o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.update(); A = ao(o, dist); paint(o, lambda i, p, n: (*[max(0, min(1, c * (1 - k + k * A[i]))) for c in f(p, n)], 1)); return o
def plain(o, c): paint(o, lambda i, p, n: (*c, 1)); return o
nz = lambda p, s: noise.noise(X(p) * s)
def eye(c, r, look=(0, -1, 0), iris='#14100f', white='#f2efe6', pr=.62):
    o = ball(c, r); d = X(look).normalized(); W, I = hx(white), hx(iris); return plain_(o, lambda p, n: I if (p - X(c)).normalized().dot(d) > pr else W)
def plain_(o, f): paint(o, lambda i, p, n: (*f(p, n), 1)); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
STONE = (hx('#d8cfbb'), hx('#8f8a7c'), hx('#5f7f4a'), hx('#c9a24a'))
def stone(p, n, moss=.35, s=1.): c = mix(STONE[0], STONE[1], .5 + .9 * nz(p, 1.6 / s) + .25 * nz(p, 9 / s)); return mix(c, STONE[2], ss(.15, .75, n.z + moss * 2 * nz(p, 2.2 / s) - .25) * .8)
def posed(arms):
    o = PP.load('male'); nm = [g.name for g in o.vertex_groups]; o.data.materials.clear()
    if o.data.shape_keys: o.shape_key_clear()
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    for v in o.data.vertices:
        s = 1 if v.co.x > 0 else -1; w = sum(g.weight for g in v.groups if nm[g.group][:2] in ('ua', 'la', 'hF', 'hB'))
        if w <= 0 or s not in arms: continue
        d1, d2 = X(arms[s][0]).normalized(), X(arms[s][1]).normalized(); ax = X((.8 * s, 0, -.6)); S = X((.166 * s, 0, 1.235)); E = S + ax * .285; t = (v.co - S).dot(ax); q1 = ax.rotation_difference(d1); q2 = ax.rotation_difference(d2); a = S + q1 @ (v.co - S); E2 = S + d1 * .285; b = E2 + q2 @ (v.co - E); v.co = v.co.lerp(a.lerp(b, ss(.245, .325, t)), ss(.10, .75, w))
    o.data.update(); return o
def drape(z0, z1, r0, r1, fold=.02, n=11, back=False): # тяжёлая ткань складками
    V, F = [], []; seg, rows = 72, 22
    for i in range(rows + 1):
        q = i / rows; z = mix(z1, z0, q)
        for j in range(seg): a = j / seg * math.tau; r = 1 + fold * (.4 + q) * 6 * (abs(math.sin(a * n / 2 + .6 * math.sin(q * 3))) - .5); V.append((math.sin(a) * mix(r0[0], r1[0], q ** .8) * r, -math.cos(a) * mix(r0[1], r1[1], q ** .8) * r, z))
        if i: F += [((i - 1) * seg + j, i * seg + j, i * seg + (j + 1) % seg, (i - 1) * seg + (j + 1) % seg) for j in range(seg)]
    F += [tuple(range(seg)), tuple(rows * seg + j for j in range(seg))[::-1]]; m = bpy.data.meshes.new('d'); m.from_pydata(V, [], F); o = bpy.data.objects.new('d', m); bpy.context.collection.objects.link(o); return o
def beard(c, n=26, L=.20, w=.020, s=1.):
    P = []
    for i in range(n): a = (i / (n - 1) - .5) * 2.6; q = abs(a) / 1.3; b = X(c) + X((math.sin(a) * .070, .062 - math.cos(a) * .068, -.004 + .050 * q * q)) * s; l = L * s * (1 - .55 * q) * R.uniform(.85, 1.1); P.append(pipe(bez([b, b + X((math.sin(a) * .02 * s, -.030 * s, -l * .35)), b + X((math.sin(a) * .035 * s + R.uniform(-.01, .01) * s, -.020 * s, -l * .7)), b + X((math.sin(a) * .01 * s, -.034 * s, -l))], 5), [w * s * k for k in np.interp(np.linspace(0, 1, 16), [0, .3, .7, 1], [.6, 1, .85, .2])], 8))
    return P
def mane(c, n=30, L=.26, w=.018, s=1.):
    P = []
    for i in range(n): a = 1.05 + (i / (n - 1)) * (math.tau - 2.1); d = X((math.sin(a), -math.cos(a), 0)); b = X(c) + d * .070 * s + X((0, 0, R.uniform(.03, .10) * s)); l = L * s * R.uniform(.75, 1.1); P.append(pipe(bez([b, b + d * .045 * s + X((0, 0, -l * .25)), b + d * .050 * s + X((R.uniform(-.02, .02) * s, 0, -l * .65)), b + d * .075 * s + X((0, 0, -l))], 5), [w * s * k for k in np.interp(np.linspace(0, 1, 16), [0, .3, .7, 1], [.8, 1, .85, .25])], 8))
    return P

def lock(pts, r, n=9, seg=6): # прядь: толстая у корня, острая на конце
    c = bez([X(q) for q in pts], 4); c = [c[round(i * (len(c) - 1) / (n - 1))] for i in range(n)]; return pipe(c, [r * k for k in np.interp(np.linspace(0, 1, n), [0, .25, .65, 1], [.75, 1, .82, .10])], seg)
def godhead(): # голова Посейдона: свой нос и веки, брови, усы, борода кольцами, грива и золотой венец
    h0, E = head(); t = BVHTree.FromObject(h0, bpy.context.evaluated_depsgraph_get())
    def F(x, z, d=0.): q = t.ray_cast(X((x, -1, z)), X((0, 1, 0)), 2)[0]; return X((x, (q.y if q else -.06) - d, z))
    ez = E[0][0].z; P = []; print('лицо', ez, [round(F(0, 1.32 + .02 * i).y, 3) for i in range(12)])
    for s in (1, -1):
        P.append(lock([F(s * .010, ez + .020, .002), F(s * .034, ez + .031, .007), F(s * .055, ez + .026, .006), F(s * .070, ez + .004, .002)], .0105, 9, 8))
        for k, (w, l) in enumerate(((.0135, .0), (.0110, .018))): P.append(lock([F(s * .004, 1.4085 - k * .004, .000), F(s * .030, 1.408 - k * .004, .010), F(s * .056, 1.374 - k * .01, .020), X((s * (.080 + l), -.118, 1.318 - l)), X((s * (.094 + l), -.122, 1.345 - l))], w, 11, 7))
    for row, (dz, out, L, r, n) in enumerate(((.020, .004, .150, .0150, 13), (.000, .006, .200, .0165, 15), (-.022, -.006, .235, .0170, 13))): # борода: три ряда колец
        for i in range(n):
            a = ((i + .5 * (row % 2)) / (n - 1) - .5) * 2.75; u = abs(a) / 1.37
            if u > 1.02: continue
            S_ = math.sin(a); C = math.cos(a); b = X((S_ * .074, .004 - .122 * C - out, 1.350 + .085 * u * u + dz * (1 - .5 * u))); l = L * (1 - .52 * u) * R.uniform(.88, 1.10); w = R.choice((1, -1)) * .016
            P.append(lock([b, b + X((S_ * .020 + w * .4, -.026 * C - .006, -l * .28)), b + X((S_ * .030 - w, -.030 * C, -l * .60)), b + X((S_ * .020 + w * 1.2, -.040 * C, -l * .90)), b + X((S_ * .016 + w * 2.0, -.066 * C, -l * .86))], r * (1 - .25 * u), 10, 7))
    cap = ball((0, .010, 1.500), (.0905, .1070, .0760)); P.append(cap)
    for row, (z, rr, L, r, n) in enumerate(((1.540, .060, .30, .0190, 17), (1.505, .088, .33, .0200, 21), (1.470, .090, .30, .0190, 19))): # грива
        for i in range(n):
            a = .95 + (i + .5 * (row % 2)) / n * (math.tau - 1.9) if row else i / n * math.tau; d = X((math.sin(a), -math.cos(a), 0)); f = max(0, math.cos(a)); b = X((d.x * rr, .012 + d.y * rr * 1.12, z)); l = L * R.uniform(.82, 1.12); w = R.uniform(-.022, .022); sd = X((-d.y, d.x, 0)) * w
            if row == 0: d2 = X((d.x + math.copysign(.9 * f, d.x or 1), d.y + 1.1 * f, 0)).normalized(); P.append(lock([b, b + d2 * .040 + X((0, 0, .004)), b + d2 * .066 + X((0, 0, -.045)), b + d2 * .075 + sd + X((0, 0, -.11))], r, 9, 7)); continue
            P.append(lock([b, b + d * .034 + X((0, 0, -l * .16)), b + d * .040 + sd + X((0, 0, -l * .45)), b + d * .062 - sd + X((0, 0, -l * .78)), b + d * .098 + sd * 1.5 + X((0, 0, -l * .92))], r, 10, 7))
    G = [pipe([X((math.sin(a) * .110, .008 - math.cos(a) * .134, z + .014 * math.cos(a))) for a in np.linspace(0, math.tau, 44)], w, 8) for z, w in ((1.500, .0095), (1.518, .0120))]
    for i in range(11): a = (i - 5) * .40; d = X((math.sin(a), -math.cos(a) * 1.21, 0)); q = X((0, .008, 1.518 + .014 * math.cos(a))) + d * .110; big = i % 2 == 1; G.append(pipe(bez([q, q + d * .012 + X((0, 0, .035)), q + d * (.020 if big else .012) + X((0, 0, .105 if big else .062))], 5), list(np.interp(np.linspace(0, 1, len(bez([q, q + d, q + d * 2], 5))), [0, .55, 1], [.0135, .0115, .0015])), 8)); (G.append(ball(q + X((0, 0, .004)), .0135)) if not big else None)
    return [h0, *[ball(c, r * 1.0) for c, r in E], *P], G

def colossus(): # Посейдон по пояс в море: поднял трезубец, другой рукой держит чашу-маяк
    o = posed({1: ((.42, -.18, .92), (.05, -.10, 1.)), -1: ((-.80, -.30, -.52), (-.35, -.80, .50))}); P = [o]; h = X((.166, 0, 1.235)) + X((.42, -.18, .92)).normalized() * .285 + X((.05, -.10, 1.)).normalized() * .30; hb = X((-.166, 0, 1.235)) + X((-.80, -.30, -.52)).normalized() * .285 + X((-.35, -.80, .50)).normalized() * .33
    P += [drape(-.05, .98, (.150, .118), (.25, .22), .022, 13)]; P += [pipe(bez([(-.150, -.095, 1.30), (-.02, -.150, 1.18), (.120, -.120, 1.02), (.150, .02, .95)], 8), .030, 10), pipe(bez([(-.160, .04, 1.30), (-.05, .125, 1.18), (.12, .10, 1.0)], 8), .034, 10)]
    body = fuse(P, .0062, 2, 8000); tint(body, lambda p, n: stone(p, n, .35, .35), .16)
    a, b = X((h.x, h.y, .0)), X((h.x, h.y, 2.42)); T = [pipe([a.lerp(b, i / 20) for i in range(21)], .017, 10)]
    for x, z in ((0, .36), (.13, .27), (-.13, .27)): T.append(pipe(bez([b + X((0, 0, -.10)), b + X((x, 0, -.02)), b + X((x, 0, z * .6)), b + X((x, 0, z))], 6), [.018] * 16 + [.014, .008, .002], 8)); T += [pipe([b + X((x, 0, z)), b + X((x - .035, 0, z - .07))], [.004, .012], 6), pipe([b + X((x, 0, z)), b + X((x + .035, 0, z - .07))], [.004, .012], 6)]
    hd, cr = godhead(); hd = join(hd); tint(hd, lambda p, n: stone(p, n, .05, .35), .05, .80); T += cr; t = join(T); G, V = hx('#d6a83f'), hx('#4f9a86'); plain_(t, lambda p, n: mix(G, V, ss(-.1, .5, nz(p, 7)) * .75)); bowl = pipe([hb + X((0, 0, .02)), hb + X((0, 0, .05)), hb + X((0, 0, .11)), hb + X((0, 0, .115))], [.02, .085, .115, .10], 20); plain_(bowl, lambda p, n: mix(G, V, ss(0, .6, nz(p, 9))))
    return {'colossus': join([body, hd, t, bowl])}, {'fire': [float(x) for x in hb + X((0, 0, .15))]}
def horse(): # деревянный конь из обломков кораблей на колёсах
    W = [hx(c) for c in ('#a9794c', '#8a5f3a', '#c0925e', '#6f4c30', '#b98a63')]; blue = hx('#3f8f9f'); red = hx('#c4523c'); P = []
    def plank(a, b, w, t, up, c=None): # доска от a к b
        a, b = X(a), X(b); d = (b - a); L = d.length; d.normalize(); u = X(up); u = (u - d * u.dot(d)).normalized(); s = d.cross(u); bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.matrix_world = Matrix.Translation((a + b) / 2) @ Matrix((s, d, u)).transposed().to_4x4() @ Matrix.Diagonal((w, L, t, 1)); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); mod(o, 'BEVEL', width=min(w, t) * .18, segments=1); cc = c or R.choice(W); k = R.uniform(.75, 1.15); plain_(o, lambda p, n: cc * k * (.85 + .25 * nz((p.x * 2, p.y * 2, p.z * 2), 3))); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)); P.append(o)
    for i in range(18): # бочка тела; лицо коня к −Y
        a = i / 18 * math.tau; c, s = math.cos(a), math.sin(a); pts = [(-1.75, .55), (-1.2, .86), (0, .92), (1.1, .90), (1.75, .62)]
        for (y0, r0), (y1, r1) in zip(pts, pts[1:]): plank((s * r0 * .86, y0, 3.3 + c * r0), (s * r1 * .86, y1 + .04, 3.3 + c * r1), .31 * max(r0, r1) / .9, .07, (s, 0, c), blue if i % 9 == 4 else None)
    for y, r in ((-1.72, .56), (1.72, .62)): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=.10, vertices=18, location=(0, y, 3.3), rotation=(PI / 2, 0, 0)); P.append(plain_(bpy.context.object, lambda p, n: W[1] * (.7 + .5 * (abs(math.sin(p.x * 9)) > .25))))
    for y, r in ((-1.2, .93), (0, .99), (1.1, .97)): P.append(plain_(pipe([X((math.sin(a) * r * .87, y, 3.3 + math.cos(a) * r)) for a in np.linspace(0, math.tau, 28)], .05, 6), lambda p, n: hx('#4a4038')))
    for sx in (1, -1):
        for y, k in ((-1.15, 1), (1.15, -1)):
            for dx in (-.13, .13): plank((sx * .55 + dx, y, 3.0), (sx * .62 + dx, y + .16 * k, 1.75), .24, .16, (0, 1, 0)); plank((sx * .62 + dx * .8, y + .16 * k, 1.85), (sx * .62 + dx * .7, y, .62), .19, .14, (0, 1, 0))
            plank((sx * .62, y - .28, .60), (sx * .62, y + .28, .60), .40, .26, (0, 0, 1), hx('#5a4030'))
    for y in (-1.15, 1.15):
        plank((-1.0, y, .42), (1.0, y, .42), .16, .16, (0, 0, 1))
        for sx in (1, -1): bpy.ops.mesh.primitive_cylinder_add(radius=.46, depth=.17, vertices=22, location=(sx * .98, y, .46), rotation=(0, PI / 2, 0)); o = bpy.context.object; mod(o, 'BEVEL', width=.03, segments=1); plain_(o, lambda p, n, q=X((sx * .98, y, .46)): W[3] if (p - q).length > .40 else W[1]); P.append(o)
    for i in range(7): z = i / 6; plank((-.36 * (1 - .3 * z), -1.55 - .75 * z, 3.65 + 1.55 * z), (.36 * (1 - .3 * z), -1.55 - .75 * z, 3.65 + 1.55 * z), .34, .62 - .16 * z, (0, .72, .69))
    for sx in (1, -1): # морда
        plank((sx * .20, -2.05, 5.35), (sx * .15, -3.15, 4.72), .10, .52, (0, .3, 1)); plank((sx * .15, -1.85, 5.75), (sx * .20, -1.95, 6.15), .16, .08, (0, 1, 0), red); e = eye((sx * .27, -2.32, 5.30), .085, (sx, -.5, 0), '#ffcf5a', '#2a1c14', .55); P.append(e)
    plank((0, -2.0, 5.62), (0, -3.18, 4.98), .34, .10, (0, .5, 1)); plank((0, -2.15, 5.02), (0, -3.05, 4.52), .30, .10, (0, .4, 1)); plank((0, -3.20, 4.98), (0, -3.14, 4.55), .34, .10, (0, 1, 0), W[3])
    for i in range(34): u = i / 33; b = X((R.uniform(-.09, .09), -1.98 + .95 * u + .10, 5.78 - 1.55 * u)); s = R.choice((1, -1)); P.append(plain_(pipe(bez([b, b + X((s * .22, .16, .10)), b + X((s * .42, .24, -.35)), b + X((s * .44, .26, -.80 - R.random() * .4))], 4), [.05, .055, .05, .045, .04, .04, .035, .03, .03, .025, .02, .02, .01], 6), lambda p, n, c=R.choice((hx('#d8c08a'), hx('#b99a62'), blue * 1.2)): c))
    for i in range(12): b = X((R.uniform(-.1, .1), 1.75, 3.9)); s = R.uniform(-.4, .4); P.append(plain_(pipe(bez([b, b + X((s * .5, .45, .05)), b + X((s, .62, -.9)), b + X((s * .8, .5, -1.9))], 4), [.05, .06, .06, .06, .055, .05, .05, .045, .04, .04, .03, .02, .01], 6), lambda p, n: hx('#c9ab70')))
    plank((0, -1.15, 4.18), (0, 1.0, 4.18), .85, .05, (0, 0, 1), red); o = join(P); o.data.update(); A = ao(o, .9, 16); at = o.data.color_attributes['Color']
    for i, d in enumerate(at.data): k = .35 + .65 * A[i]; d.color = (d.color[0] * k, d.color[1] * k, d.color[2] * k, 1)
    return {'horse': o}, {}
def head(): # голова из набора заготовок, сглаженная под камень; сетка остаётся своя, без пересборки
    import toon; o = PP.load('male'); o.data.materials.clear(); E = [(X(o[k][:3]), o[k][3]) for k in ('eyeL', 'eyeR')]; print('глаза', E); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < 1.28 or abs(v.co.x) > .13], context='VERTS'); b.to_mesh(o.data); b.free(); o.vertex_groups.clear(); decimate(o, 5200); return o, E
def stash(P, vox, n): o = fuse(P, vox, 2, n); return o
def cyclops(): # спящий великан: один большой глаз под тяжёлым веком, рог, нос картошкой, борода волнами
    P = [ball((0, 0, 1.05), (.98, .98, 1.12)), ball((0, -.35, .50), (.80, .70, .55)), ball((0, -1.02, .80), (.27, .30, .24)), pipe(bez([(-.78, -.42, 1.50), (-.40, -.90, 1.72), (.40, -.90, 1.72), (.78, -.42, 1.50)], 8), np.interp(np.linspace(0, 1, 25), [0, .25, .75, 1], [.10, .19, .19, .10]), 12), pipe(bez([(-.46, -.90, 1.02), (0, -1.10, .90), (.46, -.90, 1.02)], 6), .10, 10)]
    for s in (1, -1): P += [ball((s * 1.03, .02, 1.0), (.13, .24, .33)), ball((s * .50, -.78, .80), (.28, .22, .22)), ball((s * .17, -1.0, .72), (.15, .17, .12)), pipe(bez([(s * .30, -.93, .38), (s * .34, -1.03, .52), (s * .30, -1.04, .70)], 5), [.085, .08, .075, .07, .065, .055, .045, .035, .025, .015, .006], 8)]
    for row, (rr, z, L, w) in enumerate(((.74, .36, .62, .13), (.62, .20, .85, .13), (.90, .60, .55, .11))):
        for i in range(13): a = (i / 12 - .5) * 2.9 + row * .1; d = X((math.sin(a), -math.cos(a), 0)); q = d * rr + X((0, -.18, z)); P.append(pipe(bez([q, q + d * .20 + X((0, 0, -L * .3)), q + d * .22 + X((.08 * math.sin(i * 2.), 0, -L * .7)), q + d * .10 + X((0, 0, -L))], 5), [w * k for k in np.interp(np.linspace(0, 1, 16), [0, .3, .7, 1], [.8, 1, .75, .12])], 8))
    P += [pipe(bez([(0, -.45, 2.02), (0, -.74, 2.32), (0, -.62, 2.75)], 6), [.21, .205, .195, .185, .17, .155, .135, .115, .095, .075, .05, .03, .012], 10), pipe(bez([(-.34, -.98, .44), (0, -1.08, .36), (.34, -.98, .44)], 6), .075, 8)]
    o = fuse(P, .032, 3, 9000); tint(o, lambda p, n: mix(stone(p, n, .45, .9), hx('#5f8a45'), ss(.5, .95, n.z) * .8), .6, .55); ec = X((0, -.66, 1.26)); eb = ball(ec, .46); mod(eb, 'SUBSURF', levels=1); lk = X((0, -.98, -.10)).normalized()
    def ey(p, n): d = (p - ec).normalized(); a = d.dot(lk); return stone(p, n, .1, .9) * .82 if d.z > .20 else hx('#120c08') if d.z > .13 or a > .955 else mix(hx('#ffe07a'), hx('#e0561c'), ss(.95, .80, a)) if a > .78 else hx('#f1e7cc')
    plain_(eb, ey); bpy.data.objects.remove(eb); return {'cyclops': o}, {}
def ruins(): # колонна, обломок, капитель, арка, лик Нептуна
    out = {}
    def shaft(z0, z1, r0, r1, brk=0):
        V, F = [], []; seg, rows = 60, 10
        for i in range(rows + 1):
            q = i / rows; r = mix(r0, r1, q) * (1 + .03 * math.sin(q * PI))
            for j in range(seg): a = j / seg * math.tau; fl = abs(math.sin(a * 10)); z = mix(z0, z1, q) + (brk * (nz((math.cos(a), math.sin(a), 3), 1.4) + .5 * math.sin(a + 1)) if i == rows else 0); V.append((math.cos(a) * r * (.93 + .07 * fl), math.sin(a) * r * (.93 + .07 * fl), z))
            if i: F += [((i - 1) * seg + j, (i - 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg, i * seg + j) for j in range(seg)]
        V.append((0, 0, z1 - .1 * brk)); F += [(rows * seg + j, rows * seg + (j + 1) % seg, len(V) - 1) for j in range(seg)]; return mesh('s', V, F)
    def slab(z, r, h): bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z + h / 2)); o = bpy.context.object; o.scale = (r * 2, r * 2, h); bpy.ops.object.transform_apply(scale=True); mod(o, 'BEVEL', width=.05, segments=2); return o
    def ring(z, r, w): return pipe([X((math.cos(a) * r, math.sin(a) * r, z)) for a in np.linspace(0, math.tau, 40)], w, 8)
    def cap(z): L = [ring(z, .47, .07), slab(z + .42, .66, .16)]; [L.append(pipe(bez([(math.cos(a) * .44, math.sin(a) * .44, z + .02), (math.cos(a) * .52, math.sin(a) * .52, z + .22), (math.cos(a) * .70, math.sin(a) * .70, z + .38), (math.cos(a) * .72, math.sin(a) * .72, z + .27)], 4), [.07, .08, .08, .08, .08, .08, .07, .07, .06, .06, .05, .04, .03], 6)) for a in np.linspace(0, math.tau, 13)[:-1]]; return L
    st = lambda p, n: stone(p, n, .5, 1.0)
    out['col'] = tint(join([slab(0, .72, .22), ring(.30, .56, .10), shaft(.30, 5.6, .52, .44), *cap(5.6)]), st, .5); decimate(out['col'], 2600)
    out['stump'] = tint(join([slab(0, .72, .22), ring(.30, .56, .10), shaft(.30, 2.3, .52, .49, .55)]), st, .5); decimate(out['stump'], 1100); out['drum'] = tint(join([shaft(0, 1.5, .50, .48, .25)]), st, .5); decimate(out['drum'], 700)
    A = []
    for i in range(13): a = PI * i / 12; b = X((-math.cos(a) * 2.2, 0, 4.2 + math.sin(a) * 2.0)); bpy.ops.mesh.primitive_cube_add(size=1, location=b, rotation=(0, -a + PI / 2, 0)); o = bpy.context.object; o.scale = (.60, 1.0, .72 if i != 6 else .95); bpy.ops.object.transform_apply(scale=True); mod(o, 'BEVEL', width=.06, segments=2); A.append(o)
    for s in (1, -1):
        for i in range(5): bpy.ops.mesh.primitive_cube_add(size=1, location=(s * 2.2, 0, .42 + i * .84), rotation=(0, 0, R.uniform(-.06, .06))); o = bpy.context.object; o.scale = (.95, 1.05, .82); bpy.ops.object.transform_apply(scale=True); mod(o, 'BEVEL', width=.06, segments=2); A.append(o)
    out['arch'] = tint(join(A), st, .8); decimate(out['arch'], 2200)
    hd, cr = godhead(); h = join(hd + cr); decimate(h, 11000)
    for v in h.data.vertices: v.co = (v.co - X((0, 0, 1.22))) * 9
    out['face'] = tint(h, lambda p, n: stone(p, n, .5, 1.4), .5, .72); return out, {}
def swimmer(parts, f, vox, n, dist=.25, extra=(), sm=5): o = fuse(parts, vox, sm, n); tint(o, f, dist, .45); return join([o, *extra]) if extra else o
def hippo(): # гиппокамп: конь спереди, рыба сзади. Лицом к −Y, длина ~3.4
    T, B, G = hx('#39b8b0'), hx('#f6e3c0'), hx('#ff8f6b'); P = [ball((0, -.25, 0), (.36, .55, .42)), ball((0, .30, -.02), (.33, .50, .38)), pipe(bez([(0, -.45, .12), (0, -.78, .50), (0, -.86, .88)], 8), np.interp(np.linspace(0, 1, 17), [0, 1], [.32, .19]), 14), ball((0, -.95, 1.0), (.17, .24, .19)), pipe([X((0, -1.0, .98)), X((0, -1.34, .80))], [.155, .105], 12), ball((0, -1.38, .79), (.105, .10, .10))]
    tail = bez([(0, .45, 0), (0, 1.0, -.12), (0, 1.55, .02), (0, 1.95, .20), (0, 2.2, .18)], 8); P.append(pipe(tail, np.interp(np.linspace(0, 1, len(tail)), [0, .5, 1], [.33, .19, .06]), 14))
    for s in (1, -1):
        P += [pipe(bez([(s * .20, -.55, -.12), (s * .30, -.95, -.25), (s * .30, -.92, -.62), (s * .30, -1.12, -.72)], 6), np.interp(np.linspace(0, 1, 19), [0, .4, 1], [.15, .09, .055]), 10), pipe([X((s * .09, -.90, 1.14)), X((s * .13, -.90, 1.34))], [.05, .015], 8)]
    def fin(a, b, c, w): return mesh('f', [X(q) for q in (a, b, c)], [(0, 1, 2)])
    extra = []
    def fan(o_, dirs, L, c): # веерный плавник
        V = [X(o_)]; F = []; m = len(dirs) * 3
        for i in range(m): u = i / (m - 1) * (len(dirs) - 1); a = min(len(dirs) - 2, int(u)); d = X(dirs[a]).lerp(X(dirs[a + 1]), u - a); V += [X(o_) + d * L * .55, X(o_) + d * L * (1 + .09 * math.cos(i * 2.1))]
        for i in range(m - 1): F += [(0, 1 + i * 2, 3 + i * 2), (1 + i * 2, 2 + i * 2, 4 + i * 2, 3 + i * 2)]
        o = mesh('fan', V, F); mod(o, 'SOLIDIFY', thickness=.018, offset=0); extra.append(plain_(o, lambda p, n: mix(c, B, ss(.35, 1.05, (p - X(o_)).length / L)))); return o
    fan((0, 2.10, .18), [(0, .3, 1), (0, .75, .72), (0, 1, .1), (0, .75, -.62), (0, .3, -.95)], .72, G)
    for s in (1, -1): fan((s * .30, .10, .10), [(s * .9, -.1, .75), (s * 1, .45, .35), (s * .85, .8, -.1), (s * .5, 1., -.2)], .80, G)
    for i in range(9): u = i / 8; b = X((0, mix(-.90, -.05, u), mix(1.18, .34, u ** .8))); fan(b, [(0, .15 + .5 * u, 1), (0, .8, .62)], .30, G)
    for s in (1, -1): extra.append(eye((s * .145, -1.03, 1.04), .052, (s, -.45, .1)))
    return {'hippo': swimmer(P, lambda p, n: mix(mix(T, T * .55, .5 + .8 * nz(p, 9)) if abs(math.sin(p.y * 13 + 2 * abs(math.sin(p.x * 16 + p.z * 16)))) > .25 else T * 1.25, B, ss(.1, -.45, n.z) * ss(-1.5, -.9, p.y) if p.y > -1.1 else ss(-1.15, -1.35, p.y)), .026, 5200, .3, extra)}, {}
def whale(): # кит-созвездие, длина 14
    D, L = hx('#22386f'), hx('#e8edf2'); S = bez([(0, -6.2, .1), (0, -4.2, .25), (0, -1.5, .3), (0, 1.8, .15), (0, 4.6, .1), (0, 7.0, .25)], 8); P = [pipe(S, np.interp(np.linspace(0, 1, len(S)), [0, .08, .25, .45, .7, 1], [.35, 1.15, 1.75, 1.70, .85, .22]), 24), ball((0, -5.0, -.35), (1.35, 1.7, .95)), pipe(bez([(0, 2.2, 1.35), (0, 2.8, 1.85), (0, 3.3, 1.75)], 6), [.28, .27, .26, .24, .22, .2, .18, .16, .14, .12, .1, .08, .05], 10)]
    for s in (1, -1):
        w = bez([(s * 1.3, -2.8, -.5), (s * 2.9, -2.2, -1.0), (s * 4.5, -.9, -1.15), (s * 5.3, .3, -1.0)], 8); o = pipe(w, np.interp(np.linspace(0, 1, len(w)), [0, .3, .8, 1], [.55, .70, .48, .10]), 14); [setattr(v, 'co', X((v.co.x, v.co.y, -.75 + (v.co.z + .75) * .42))) for v in o.data.vertices]; P.append(o)
        w = bez([(0, 6.7, .25), (s * 1.0, 7.3, .3), (s * 2.1, 7.9, .35), (s * 2.7, 8.6, .4)], 8); o = pipe(w, np.interp(np.linspace(0, 1, len(w)), [0, .4, .8, 1], [.36, .62, .42, .06]), 14); [setattr(v, 'co', X((v.co.x, v.co.y, .3 + (v.co.z - .3) * .28))) for v in o.data.vertices]; P.append(o)
    ex = [eye((s * 1.47, -4.35, -.02), .17, (s, -.5, .1), '#0b0a12', '#0b0a12') for s in (1, -1)]; stars = [(X((R.uniform(-2, 2), R.uniform(-5.5, 6), R.uniform(-.2, 2.2))), R.uniform(.05, .12)) for _ in range(60)]
    return {'whale': swimmer(P, lambda p, n: mix(D * (.85 + .4 * nz(p, .8)), L, ss(.02, -.38, n.z - (.25 if p.y < -2 else 0)) * ss(4.8, 2.5, p.y)) * (1 - .32 * (n.z < -.2 and p.y < -1.0 and abs(math.sin(p.x * 11)) < .3)), .13, 7000, 1.6, ex)}, {}
def dolphin():
    D, L = hx('#5a86b8'), hx('#f3efe6'); S = bez([(0, -1.05, .02), (0, -.6, .06), (0, 0, .08), (0, .6, .04), (0, 1.15, .02)], 8); P = [pipe(S, np.interp(np.linspace(0, 1, len(S)), [0, .1, .4, .7, 1], [.13, .22, .28, .17, .045]), 16), pipe([X((0, -1.0, .0)), X((0, -1.42, -.05))], [.10, .05], 10), pipe(bez([(0, -.02, .28), (0, .18, .52), (0, .36, .56)], 5), [.10, .095, .09, .08, .07, .06, .05, .04, .03, .02, .01], 8)]
    for s in (1, -1): P += [pipe(bez([(s * .20, -.45, -.06), (s * .45, -.25, -.16), (s * .62, .02, -.2)], 5), [.10, .10, .095, .09, .08, .07, .06, .05, .04, .03, .015], 8), pipe(bez([(0, 1.1, .02), (s * .22, 1.26, .02), (s * .42, 1.48, .03)], 5), [.06, .08, .09, .09, .085, .08, .07, .055, .04, .03, .012], 8)]
    return {'dolphin': swimmer(P, lambda p, n: mix(D * (.9 + .2 * nz(p, 4)), L, ss(.05, -.35, n.z)), .020, 2600, .2, [eye((s * .175, -.86, .08), .030, (s, -.4, .1), '#14100f', '#14100f') for s in (1, -1)])}, {}
def octo(): # осьминог-мудрец
    C, B = hx('#e0607a'), hx('#ffd9c0'); P = [ball((0, .25, .75), (.62, .72, .62)), ball((0, -.10, .28), (.50, .46, .36))]
    for i in range(8): a = (i + .5) / 8 * math.tau; d = X((math.sin(a), -math.cos(a), 0)); s = d.cross(X((0, 0, 1))); L = 1.5 + .35 * (i % 3); w = bez([d * .32 + X((0, 0, .18)), d * L * .45 + X((0, 0, -.10)), d * L * .80 + s * .22 + X((0, 0, .02)), d * L + s * .05 + X((0, 0, .22)), d * L * .92 - s * .10 + X((0, 0, .34))], 6); P.append(pipe(w, np.interp(np.linspace(0, 1, len(w)), [0, .3, 1], [.21, .16, .035]), 10))
    ex = [eye((s * .30, -.40, .52), .13, (s * .3, -1, .1), '#1a120c', '#ffe08a', .55) for s in (1, -1)]
    return {'octo': swimmer(P, lambda p, n: mix(mix(C, C * .55, ss(.15, .45, nz(p, 4.5))), B, ss(-.05, -.5, n.z)), .040, 5000, .4, ex)}, {}
def clam(): # раковина-великан, внутри свет
    out = []
    for up in (1, -1):
        V, F = [], []; nr, na = 12, 44
        for i in range(nr + 1):
            for j in range(na + 1): a = (j / na - .5) * PI * .98; r = i / nr; w = 1 + .10 * abs(math.sin(a * 5.5)); x = math.sin(a) * r * 1.0 * w; y = -math.cos(a) * r * .85 * w; z = up * (.42 * math.sin(min(1, r * 1.0) * PI * .62) * (1 - .35 * r) + .07 * r * math.cos(a * 11)); q = X((x, y, z)); t = -.52 if up > 0 else .10; c, s = math.cos(t), math.sin(t); V.append((q.x, q.y * c - q.z * s, q.y * s + q.z * c))
            if i: F += [((i - 1) * (na + 1) + j, (i - 1) * (na + 1) + j + 1, i * (na + 1) + j + 1, i * (na + 1) + j) for j in range(na)]
        o = mesh('c', V, F); mod(o, 'SOLIDIFY', thickness=.045); out.append(plain_(o, lambda p, n: mix(hx('#c9b8d8'), hx('#6f7fb0'), .5 + .5 * math.sin((X(p)).length * 26)) if n.z * up > 0 else hx('#ffd6e0')))
    out.append(plain_(ball((0, -.36, .02), (.62, .34, .10)), lambda p, n: mix(hx('#3fd0d8'), hx('#8a5ae0'), .5 + .7 * nz(p, 6)))); o = join(out); decimate(o, 3600); return {'clam': o}, {}
def seahorse():
    Y, O = hx('#ffc23f'), hx('#ff7a4a'); P = [pipe(bez([(0, -.02, .42), (0, .10, .22), (0, .03, 0), (0, -.02, -.22), (0, .08, -.42), (0, .0, -.56), (0, -.10, -.48), (0, -.05, -.40)], 6), np.interp(np.linspace(0, 1, 43), [0, .2, .4, .7, 1], [.085, .11, .15, .055, .02]), 12), ball((0, -.06, .50), (.095, .12, .095)), pipe([X((0, -.12, .48)), X((0, -.30, .43))], [.045, .035], 8)] + [pipe([X((0, .02 + .03 * i, .58 - .02 * i)), X((0, .05 + .06 * i, .68 - .05 * i))], [.03, .008], 6) for i in range(3)]
    V = [(0, .12, .20), (0, .32, .26), (0, .36, .12), (0, .30, -.02), (0, .12, .0)]; f = mesh('f', V, [(0, 1, 2), (0, 2, 4), (2, 3, 4)]); mod(f, 'SOLIDIFY', thickness=.012, offset=0); return {'seahorse': swimmer(P, lambda p, n: mix(Y, O, ss(.0, .35, abs(math.sin(p.z * 34)) - .62) + ss(.2, .6, nz(p, 12)) * .5), .013, 1500, .1, [plain_(f, lambda p, n: O)] + [eye((s * .082, -.095, .515), .026, (s, -.3, 0)) for s in (1, -1)], sm=3)}, {}
def disc(): # рыба-бабочка: плоский диск с узором
    P = [ball((0, 0, 0), (.09, .42, .40)), pipe([X((0, -.38, -.02)), X((0, -.56, -.05))], [.07, .03], 8), ball((0, .46, 0), (.03, .10, .10)), ball((0, .62, 0), (.018, .12, .19)), pipe(bez([(0, -.10, .38), (0, .25, .62), (0, .62, .80)], 5), [.05, .05, .045, .04, .035, .03, .025, .02, .015, .01, .006], 6), ball((0, .22, .34), (.022, .26, .14)), ball((0, .20, -.34), (.022, .24, .14))]
    Y, W, B = hx('#ffd21f'), hx('#fbfaf2'), hx('#15131c'); return {'disc': swimmer(P, lambda p, n: B if abs(p.y + .30 - .1 * p.z) < .045 or abs(p.y - .10 - .25 * p.z) < .06 else (Y if p.y > .20 or p.y < -.42 else W), .017, 900, .1, [eye((s * .070, -.30, .06), .030, (s, 0, 0), '#050508', '#15131c') for s in (1, -1)], sm=2)}, {}
def puffer():
    P = [ball((0, 0, 0), (.36, .40, .34)), ball((0, -.36, -.02), (.13, .09, .08)), ball((0, .46, 0), (.05, .14, .13))] + [pipe([d * .32, d * .47], [.030, .004], 6) for d in [X((math.cos(i * 2.4) * math.sqrt(1 - z * z), math.sin(i * 2.4) * math.sqrt(1 - z * z) * 1.0, z)) for i, z in [(i, 1 - (i + .5) / 22) for i in range(44)]] if d.y > -.72]
    return {'puffer': swimmer(P, lambda p, n: mix(hx('#ffb52e') if nz(p, 7) < .22 else hx('#a85a1a'), hx('#fff3d8'), ss(.05, -.3, n.z)), .022, 1300, .15, [eye((s * .235, -.27, .10), .075, (s * .6, -1, .1)) for s in (1, -1)], sm=2)}, {}
ALL = dict(colossus=colossus, horse=horse, cyclops=cyclops, ruins=ruins, hippo=hippo, whale=whale, dolphin=dolphin, octo=octo, clam=clam, seahorse=seahorse, disc=disc, puffer=puffer)
if __name__ == '__main__':
    S = os.environ.get('SHOT', '')
    for k in [a for a in sys.argv if a in ALL]:
        clean(); R.seed(4); D, ex = ALL[k](); obs = []
        for n, o in D.items():
            for a in list(o.data.color_attributes):
                if a.name != 'Color': o.data.color_attributes.remove(a)
            o.name = n; o.vertex_groups.clear(); o.data.materials.clear(); o.data.materials.append(mat('m_' + n, rough=.75, vcol=True)); obs.append(o)
            q = o.copy(); q.data = o.data.copy(); q.name = n + '_far'; bpy.context.collection.objects.link(q); decimate(q, max(160, tris(o) // 7)); obs.append(q)
        if '--look' in sys.argv:
            v = [p for o in obs[::2] for p in (o.matrix_world @ X(c) for c in o.bound_box)]
            for i, o in enumerate(obs[::2]): o.location.x = i * 5.2 if len(D) > 2 else 0
            if k == 'ruins' and 'face' in D: [setattr(o, 'hide_render', True) for o in obs[:-2]]; v = [q for q in v[-8:]]; D = {'face': 1}; obs[-2].location.x = 0
            for o in obs[1::2]: o.hide_render = True
            z0, z1 = min(p.z for p in v), max(p.z for p in v); W_ = 5.2 * (len(D) - 1); r = max(z1 - z0, max(p.y for p in v) - min(p.y for p in v), W_ * .8) * 1.15; c = X((W_ / 2, sum(p.y for p in v) / len(v), (z0 + z1) / 2)); look(f'{S}/my_{k}.jpg', cam=c + X((1.0, -1.25, .35)) * r * 1.05, at=c, fov=36, size=(560, 560), sun=(.6, -.7, .8), bg=(.55, .62, .70), samples=16)
            if k == 'colossus': look(f'{S}/my_head.jpg', cam=X((.55, -1.5, 1.42)), at=X((0, 0, 1.40)), fov=26, size=(760, 760), sun=(-.7, -.7, .6), bg=(.55, .62, .70), samples=24)
            for o in obs: o.location.x = 0
        r = bpy.data.objects.new('rig', None); bpy.context.collection.objects.link(r); [setattr(o, 'parent', r) for o in obs]
        for a, b in ex.items(): r[a] = b
        only(r, *obs); p = f'{OUT}/{k}.glb'; bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=True); print('GLB', k, round(os.path.getsize(p) / 1e6, 2), {o.name: tris(o) for o in obs}, flush=True)
