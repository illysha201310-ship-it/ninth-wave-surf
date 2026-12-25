# Съёмочная группа и кит: пеликан-оператор, Цыпа, Колибри (assets/crew.glb), горбач (assets/hump.glb).
# Запуск: blender -b -P crew.py -- crew hump [--look]. Смотрят в +Y (в игре это -z). Тела лепятся полями (sdf.py фабрики), перья кладутся по одному.
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE_, os.path.join(HERE_, '..', '..', 'factory', 'cast', 'art')]
from lib import *
import numpy as np, random
import sdf
from sdf import Field, ss, nz
from myth import tint, ao, join, hx
from toon import ball, pipe, bez, X
R = random.Random(7); A = lambda *v: np.array(v, 'f4')
C = lambda h: np.array(hx(h)[:3], 'f4')
mixc = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]
def body(F, name, n, colf, dist=.12, k=.55, alpha=None):
    o = F.mesh(name); mod(o, 'SMOOTH', factor=.4, iterations=2); decimate(o, n); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.update(); p, q = sdf.P(o), sdf.N(o); c = colf(p, q); a = np.array(ao(o, dist, 24), 'f4'); c = c * (1 - k + k * a)[:, None]; c = np.c_[c, alpha(p, q) if alpha else np.ones(len(c))]; sdf.col(o, np.clip(c, 0, 1)); return o
def part(o, f): p, q = None, None; paint(o, lambda i, p, n: (*f(p, n), 1)); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
flat = lambda c: (lambda p, n: tuple(c))
# перо: стержень, выпуклая пластина, скруглённый конец, тонкий тёмный край
def feather(o_, d, n, L, w, c0, c1, bend=.12, m=7, edge=.55):
    d = X(d).normalized(); n = X(n); n = (n - d * n.dot(d)).normalized(); s = d.cross(n); V, F, K = [], [], []
    for i in range(m + 1):
        u = i / m; W = w * (min(1, u * 5) ** .6) * (1 - max(0, (u - .62) / .38) ** 2.4) ** .5 + .0006
        for j, x in enumerate((-1, -.5, 0, .5, 1)):
            V.append(X(o_) + d * L * u + s * W * x - n * (bend * L * u * u + .22 * W * x * x - (.012 * w if j == 2 else 0))); t = u ** 1.4; k = 1.12 if j == 2 else edge if abs(x) == 1 else 1; K.append((*[min(1, (a + (b - a) * t) * k) for a, b in zip(c0, c1)], 1))
        if i: F += [((i - 1) * 5 + j, (i - 1) * 5 + j + 1, i * 5 + j + 1, i * 5 + j) for j in range(4)]
    return mesh('f', V, F, col=K)
def wing(side, outer): # крыло пеликана: рука и три ряда перьев. side 1 = правое (+x)
    W, G, B = C('#f4efe2'), C('#b9c3cc'), C('#20242c'); P = []; r = random.Random(3 + outer)
    if not outer:
        f = Field(A(.1, -.2, -.1), A(.95, .3, .3), .008); f.cap((.16, .10, .08), (.52, .16, .13), .062, .045, .02).cap((.52, .16, .13), (.80, .10, .11), .045, .034, .02); o = body(f, 'w', 1500, lambda p, q: mixc(np.tile(W, (len(p), 1)), G, .25 + .5 * nz(p, 9, 2)), .1); P.append(o)
        for i in range(11): u = i / 10; P.append(feather((.16 + .64 * u, .08, .10 + .015 * u), (.10 + .25 * u, -1, -.02), (0, 0, 1), .36 - .04 * abs(u - .4), .046, W, mixc(G[None], B, np.array([.35 + .3 * u]))[0], .10))
        for row, (L, w, y) in enumerate(((.21, .040, .10), (.13, .034, .13), (.08, .028, .15))):
            for i in range(14): u = i / 13; P.append(feather((.15 + .65 * u, y + .02 * math.sin(u * 3), .118 + .014 * row + .02 * math.sin(u * 3)), (.12 + .1 * r.random(), -1, .02), (0, .1, 1), L * (.9 + .2 * r.random()), w, W * (.97 + .06 * r.random()), W * .92, .06))
    else:
        f = Field(A(.7, -.1, -.05), A(1.4, .3, .3), .008); f.cap((.80, .10, .11), (1.18, .10, .12), .034, .016, .02); o = body(f, 'w', 700, lambda p, q: mixc(np.tile(W, (len(p), 1)), G, .4 + .4 * nz(p, 9, 2)), .1); P.append(o)
        for i in range(10): u = i / 9; a = -1.45 + 1.33 * u ** 1.15; P.append(feather((.80 + .40 * u, .085, .115), (math.cos(a), math.sin(a), 0), (0, 0, 1), .37 + .20 * math.sin(u * 2.2), .040 - .008 * u, mixc(G[None], B, np.array([.45 + .4 * u]))[0], B, .10 + .05 * u, 8))
        for row, (L, w) in enumerate(((.20, .036), (.12, .030))):
            for i in range(9): u = i / 8; a = -1.4 + 1.1 * u; P.append(feather((.80 + .34 * u, .10, .13 + .012 * row), (math.cos(a), math.sin(a), 0), (0, 0, 1), L, w, W, G, .06))
    o = join(P)
    if side < 0:
        for v in o.data.vertices: v.co.x = -v.co.x
        o.data.flip_normals()
    return o
def cam(): # плёночная камера на шлеме: корпус, две бобины, объектив, рукоятка
    M, D, S, K = hx('#c8402f'), hx('#20222a'), hx('#c9ced6'), hx('#f2c14a'); P = []
    def box(c, s, col, b=.012): bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); mod(o, 'BEVEL', width=b, segments=3); bpy.ops.object.transform_apply(location=True); return part(o, flat(col))
    def cyl(c, r, h, ax, col, n=36, b=.004): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=c, rotation={'x': (0, PI / 2, 0), 'y': (PI / 2, 0, 0), 'z': (0, 0, 0)}[ax]); o = bpy.context.object; mod(o, 'BEVEL', width=b, segments=2, limit_method='ANGLE'); bpy.ops.object.transform_apply(location=True, rotation=True); return part(o, flat(col))
    z = .60; P += [box((0, .55, z), (.11, .22, .13), M), box((0, .55, z), (.116, .12, .05), D, .006), box((0, .55, z - .075), (.07, .12, .03), D)]
    for y in (.485, .605):
        P += [cyl((0, y, z + .125), .068, .05, 'x', D), cyl((0, y, z + .125), .052, .058, 'x', S), cyl((0, y, z + .125), .014, .07, 'x', K)]
        for i in range(5): a = i / 5 * math.tau; P.append(cyl((0, y + math.cos(a) * .032, z + .125 + math.sin(a) * .032), .0095, .061, 'x', D, 16, .001))
    P += [cyl((0, .69, z + .005), .046, .08, 'y', D), cyl((0, .735, z + .005), .053, .035, 'y', S), cyl((0, .775, z + .005), .049, .06, 'y', D), cyl((0, .80, z + .005), .055, .014, 'y', K), cyl((.066, .56, z + .02), .016, .03, 'x', K), box((-.064, .50, z + .02), (.02, .06, .03), D, .004), cyl((0, .43, z + .01), .022, .05, 'y', D)]
    return join(P)
def crew():
    W, G, O, B = C('#f4efe2'), C('#c4ccd2'), C('#ff9a3c'), C('#20242c'); out = {}
    f = Field(A(-.4, -.7, -.35), A(.4, .5, .4), .009); f.ell((0, .02, 0), (.205, .36, .185), .03).ell((0, .20, .05), (.15, .20, .15), .06).ell((0, -.30, .02), (.12, .20, .09), .06).cap((0, .26, .07), (0, .36, .12), .10, .075, .05)
    for s in (1, -1): f.ell((s * .10, -.12, -.12), (.07, .13, .08), .04)
    P = [body(f, 'b', 7000, lambda p, q: mixc(mixc(np.tile(W, (len(p), 1)), G, .35 * nz(p, 7, 1) + .3 * (q[:, 2] > .2)), C('#ffd9a8'), ss(.05, .34, p[:, 1]) * ss(.0, -.12, p[:, 2]) * .6))]
    for i in range(9): u = i / 8 * 2 - 1; P.append(feather((u * .05, -.42, .03), (u * .45, -1, .02), (0, 0, 1), .26 - .05 * abs(u), .038, W, mixc(G[None], B, np.array([.5]))[0], .08))
    for row in range(4):
        for i in range(9): a = (i / 8 - .5) * 2.0; y = .16 - row * .13; r = .19 - .015 * row; P.append(feather((math.sin(a) * r, y, math.cos(a) * r * .92 + .01), (math.sin(a) * .1, -1, .05), (math.sin(a), .2, math.cos(a)), .17, .040, W * (.94 + .08 * R.random()), W * .9, .10, 6))
    for s in (1, -1): # лапы поджаты, перепонка
        P.append(part(pipe([X((s * .09, -.20, -.14)), X((s * .09, -.33, -.19)), X((s * .09, -.42, -.18))], [.022, .016, .014], 10), flat(O)))
        for a in (-.45, 0, .45): P.append(part(pipe([X((s * .09, -.42, -.18)), X((s * .09 + math.sin(a) * .13, -.42 - math.cos(a) * .13, -.185))], [.013, .008], 8), flat(O * .9)))
        P.append(part(mesh('web', [X((s * .09, -.42, -.182)), X((s * .09 - .055, -.525, -.186)), X((s * .09, -.535, -.186)), X((s * .09 + .055, -.525, -.186))], [(0, 1, 2), (0, 2, 3)]), flat(O * .8)))
    out['op_body'] = join(P)
    f = Field(A(-.25, .2, -.1), A(.25, 1.25, .62), .0075); f.cap((0, .34, .10), (0, .43, .20), .082, .066, .03).cap((0, .43, .20), (0, .45, .34), .066, .066, .05).ell((0, .50, .41), (.098, .118, .098), .05) # шея и голова
    H = body(f, 'h', 5200, lambda p, q: mixc(np.tile(W, (len(p), 1)), C('#ffe2b8'), .5 * ss(.30, .42, p[:, 2])))
    f = Field(A(-.2, .5, .05), A(.2, 1.2, .5), .007); f.cap((0, .58, .405), (0, 1.10, .335), .050, .026, .01, flat=(A(0, 0, 1), 1.9)).ell((0, 1.115, .325), (.022, .026, .030), .02) # клюв
    K1 = body(f, 'k', 2200, lambda p, q: mixc(np.tile(C('#ffb648'), (len(p), 1)), C('#ff6a4a'), ss(.85, 1.12, p[:, 1])))
    f = Field(A(-.2, .5, .0), A(.2, 1.2, .5), .007); f.cap((0, .59, .365), (0, 1.07, .315), .042, .016, .01, flat=(A(0, 0, 1), 1.6)).ell((0, .74, .315), (.046, .185, .072), .05) # мешок: в нём плёнка
    K2 = body(f, 'j', 2600, lambda p, q: mixc(np.tile(C('#ff9a5c'), (len(p), 1)), C('#e8683c'), .5 + .5 * np.sin(p[:, 2] * 210 + 6 * p[:, 1])))
    P = [H, K1]
    for i in range(7): a = (i / 6 - .5) * .9; P.append(feather((math.sin(a) * .05, .43, .47), (math.sin(a) * .7, -.9, .45), (0, .4, 1), .15, .016, W, C('#ffd9a8'), -.10, 6))
    for s in (1, -1): # лётные очки: оправа, ремень; стекло отдельным шаром-глазом в игре
        bpy.ops.mesh.primitive_torus_add(major_radius=.046, minor_radius=.010, major_segments=36, minor_segments=12, location=(s * .092, .553, .432), rotation=(PI / 2 - .10, 0, -s * 1.02)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True); P.append(part(o, flat(hx('#8a5a2c'))))
    P.append(part(pipe([X((.100 * math.sin(a), .492 - .118 * math.cos(a), .435)) for a in np.linspace(-1.9, 1.9, 22)], [.012] * 22, 8), flat(hx('#5a3a22')))); P.append(part(pipe([X((.104 * math.sin(a), .50, .41 + .108 * math.cos(a))) for a in np.linspace(-1.5, 1.5, 20)], [.011] * 20, 8), flat(hx('#3a2c26'))))
    out['op_head'] = join(P); out['op_jaw'] = K2; out['op_cam'] = cam()
    for s, n in ((1, 'R'), (-1, 'L')): out['op_in' + n] = wing(s, 0); out['op_out' + n] = wing(s, 1)
    # Цыпа: пушистый шар (длина пуха в альфе), крылышки, клюв, наушники, микрофон
    Y1, Y2 = C('#ffd23c'), C('#ffe98a'); f = Field(A(-.3, -.3, -.3), A(.3, .3, .4), .006); f.ell((0, 0, 0), (.150, .148, .150), .02).ell((0, .015, .145), (.118, .116, .110), .05).ell((0, -.14, -.01), (.05, .06, .04), .04)
    out['ts_fur'] = body(f, 'c', 3600, lambda p, q: mixc(np.tile(Y1, (len(p), 1)), Y2, ss(-.05, -.16, p[:, 2]) + ss(.08, .14, p[:, 1]) * .5 + .25 * nz(p, 14, 3)), .1, .5, lambda p, q: np.clip(1 - .9 * ss(.075, .02, np.hypot(p[:, 0], p[:, 2] - .135)) * (p[:, 1] > .05), .05, 1))
    P = [part(pipe([X((0, .118, .138)), X((0, .165, .130)), X((0, .182, .122))], [.030, .020, .004], 14), flat(O)), part(pipe([X((0, .118, .120)), X((0, .158, .108))], [.024, .006], 12), flat(O * .82))]
    for s in (1, -1): # ножки
        P.append(part(pipe([X((s * .05, .01, -.13)), X((s * .05, .015, -.19))], [.012, .010], 10), flat(O)))
        for a in (-.5, 0, .5): P.append(part(pipe([X((s * .05, .015, -.19)), X((s * .05 + math.sin(a) * .06, .015 + math.cos(a) * .06, -.193))], [.010, .005], 8), flat(O)))
    D, Rr = hx('#22252e'), hx('#ff5a4a'); P.append(part(pipe([X((.128 * math.sin(a), .0, .150 + .128 * math.cos(a))) for a in np.linspace(-1.55, 1.55, 28)], [.010] * 28, 10), flat(D)))
    for s in (1, -1): bpy.ops.mesh.primitive_cylinder_add(radius=.046, depth=.034, vertices=36, location=(s * .130, 0, .145), rotation=(0, PI / 2, 0)); o = bpy.context.object; mod(o, 'BEVEL', width=.010, segments=3, limit_method='ANGLE'); bpy.ops.object.transform_apply(location=True, rotation=True); P.append(part(o, lambda p, n: hx('#ff5a4a') if abs(n.x) > .8 else D))
    P.append(part(pipe(bez([(.130, .02, .125), (.135, .10, .09), (.09, .165, .085), (.035, .185, .092)], 8), [.005] * 25, 8), flat(D))); P.append(part(ball((.030, .187, .092), .015), flat(D)))
    for i, a in enumerate((-.4, 0, .4)): P.append(feather((math.sin(a) * .01, .02, .262), (math.sin(a), -.25, 1), (0, 1, .2), .075, .014, Y1, Y2, .25, 6, .8))
    out['ts_kit'] = join(P)
    for s, n in ((1, 'R'), (-1, 'L')): out['ts_w' + n] = join([feather((s * .125, .02 - .012 * i, .02 - .004 * i), (s * (.75 - .06 * i), -.25 - .10 * i, -.45), (s * .5, 0, .8), .135 - .012 * i, .034, Y1 * (1 - .06 * i), Y2, .10, 6, .85) for i in range(4)])
    # Колибри: изумруд с переливом, длинный клюв, круглые очки, бабочка
    E, V, T = C('#0fae7c'), C('#e02a6a'), C('#eef2ea'); f = Field(A(-.15, -.25, -.2), A(.15, .3, .2), .0045); f.ell((0, 0, 0), (.058, .105, .062), .02).ell((0, .10, .062), (.050, .056, .048), .035).ell((0, .055, .025), (.045, .055, .050), .03).cap((0, -.08, -.01), (0, -.15, -.02), .035, .016, .03)
    P = [body(f, 'k', 5200, lambda p, q: mixc(mixc(np.tile(E, (len(p), 1)), T, ss(.0, -.03, p[:, 2] - .25 * p[:, 1]) * .95), V, ss(.055, .075, p[:, 1]) * ss(.045, .02, p[:, 2]) * ss(-.03, -.01, p[:, 2])), .06)]
    P.append(part(pipe(bez([(0, .150, .062), (0, .20, .062), (0, .25, .055), (0, .30, .042)], 6), np.interp(np.linspace(0, 1, 19), [0, 1], [.0085, .0028]), 10), flat(hx('#1a1c22'))))
    for i in range(7): u = i / 6 * 2 - 1; P.append(feather((u * .012, -.145, -.02), (u * .42, -1, -.10), (0, 0, 1), .125 - .02 * abs(u), .017, E, C('#0a4a5a'), .06, 6))
    for row in range(3):
        for i in range(7): a = (i / 6 - .5) * 2.2; P.append(feather((math.sin(a) * .056, .045 - row * .045, math.cos(a) * .058), (0, -1, .02), (math.sin(a), .1, math.cos(a)), .062, .017, E * (.8 + .5 * R.random()), C('#1fd0b0'), .10, 5))
    for s in (1, -1): bpy.ops.mesh.primitive_torus_add(major_radius=.022, minor_radius=.0032, major_segments=32, minor_segments=10, location=(s * .040, .132, .074), rotation=(PI / 2, 0, -s * .75)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True); P.append(part(o, flat(hx('#e8c14a'))))
    P.append(part(pipe([X((-.026, .147, .080)), X((0, .156, .084)), X((.026, .147, .080))], [.0028] * 3, 8), flat(hx('#e8c14a'))))
    for s in (1, -1): P.append(part(pipe([X((0, .100, -.004)), X((s * .030, .102, .004))], [.005, .017], 12), flat(hx('#2a3f8f'))))
    P.append(part(ball((0, .104, -.003), .008), flat(hx('#1a2650')))); out['ko_body'] = join(P)
    for s, n in ((1, 'R'), (-1, 'L')): out['ko_w' + n] = join([feather((s * .045, .05 - .010 * i, .045), (s * 1, .28 - .20 * i, .05), (0, 0, 1), .20 - .012 * i, .020, C('#2a5a6a'), C('#9ad8e0'), .05, 6, .8) for i in range(7)])
    return out
def hump(): # горбач, 16 м: полосы на горле, бугорки, длинные плавники с волнистым краем, ракушки
    D, L, S = C('#24384f'), C('#eef1ee'), C('#5f7f92'); f = Field(A(-6.2, -9.2, -2.6), A(6.2, 8.8, 2.6), .062)
    ys = np.array([7.6, 6.6, 5.0, 3.0, .8, -1.6, -3.8, -5.8, -7.2], 'f4'); rs = np.array([.45, 1.05, 1.55, 1.80, 1.82, 1.50, 1.0, .55, .32], 'f4'); zs = np.array([.15, .12, .1, .1, .12, .18, .24, .26, .26], 'f4')
    for i in range(8): f.cap((0, ys[i], zs[i]), (0, ys[i + 1], zs[i + 1]), rs[i], rs[i + 1], .5, flat=(A(0, 0, 1), 1.10))
    f.ell((0, 5.2, -.75), (1.42, 2.6, .85), .5).cap((0, 6.0, .55), (0, 7.75, .42), .85, .34, .4, flat=(A(0, 0, 1), 1.7)).ell((0, -1.9, 1.55), (.22, .75, .42), .35)
    for i in range(6): f.ell((0, -2.9 - i * .62, 1.22 - i * .17), (.12, .20, .16), .15)
    for s in (1, -1):
        w = [(s * 1.35, 3.4, -.55), (s * 2.8, 2.7, -1.05), (s * 4.3, 1.4, -1.35), (s * 5.4, -.1, -1.40)]; rr = [.52, .50, .40, .12]
        for i in range(3): f.cap(w[i], w[i + 1], rr[i], rr[i + 1], .15, flat=(A(0, .25, 1) / 1.031, 3.0))
        for i in range(9): u = i / 8; q = [np.interp(u, [0, .33, .66, 1], [w[k][j] for k in range(4)]) for j in range(3)]; f.ell((q[0] + s * .12, q[1] + .42 - .30 * u, q[2] + .02), (.13, .13, .10), .12)
        t = [(0, -7.0, .26), (s * .9, -7.5, .28), (s * 1.9, -8.2, .30), (s * 2.65, -8.95, .30)]; tr = [.34, .52, .38, .06]
        for i in range(3): f.cap(t[i], t[i + 1], tr[i], tr[i + 1], .16, flat=(A(0, 0, 1), 3.4))
        for i in range(7): f.ell((s * (.42 + .05 * (i % 3)), 6.0 + .26 * i, .80 - .07 * i), (.085, .085, .075), .08)
        for i in range(5): f.ell((s * (1.05 - .09 * i), 5.2 + .5 * i, -.02 - .02 * i), (.085, .085, .075), .08)
        f.ell((s * 1.46, 4.35, -.05), (.20, .26, .20), .15)
    X_, Y_, Z_ = np.meshgrid(*f.ax, indexing='ij', sparse=True); a = np.arctan2(X_, -(Z_ - .1)); m = ss(1.25, .9, np.abs(a)) * ss(-1.2, .6, Y_) * ss(7.4, 6.6, Y_); f.d = f.d + (.055 * m * ss(.55, .95, np.abs(np.sin(a * 11.)))).astype('f4') # борозды на горле
    X2 = ss(.10, .0, np.abs(Z_ + .12 + .06 * (Y_ - 5.5) - .02 * X_ * X_)) * ss(4.2, 4.9, Y_); f.d = f.d + (.06 * X2 * (np.abs(f.d) < .3)).astype('f4') # линия рта
    def c(p, q):
        g = ss(-.25, -.75, q[:, 2] + .25 * nz(p, 1.1, 4)); fl = ss(1.7, 2.3, np.abs(p[:, 0])) * (p[:, 1] > -5); g = np.maximum(g * ss(-6.8, -3.5, p[:, 1]), fl * ss(.1, -.4, q[:, 2] + .3 * nz(p, 2.2, 5)) + fl * .35 * (nz(p, 2.8, 6) > .25)); k = mixc(np.tile(D, (len(p), 1)), S, .28 + .5 * nz(p, 1.6, 7) + .3 * nz(p, 6, 8)); k = mixc(k, L, g); sp = ss(.42, .75, nz(p, 2.6, 9) * nz(p, 3.4, 10)) * (q[:, 2] > -.3); k = mixc(k, C('#a9bcc0'), .38 * sp); a_ = np.arctan2(p[:, 0], -(p[:, 2] - .1)); gr = ss(.62, .97, np.abs(np.sin(a_ * 11.))) * ss(1.25, .9, np.abs(a_)) * ss(-1.2, .6, p[:, 1]); return k * (1 - .42 * gr)[:, None]
    o = body(f, 'w', 30000, c, 1.3, .5); P = [o]; t = sdf.P(o); q = sdf.N(o); r = np.random.RandomState(5); pick = r.permutation(np.where((t[:, 1] > 2) & (q[:, 2] > -.2) & (np.abs(t[:, 0]) < 1.7))[0]); cen = t[pick[:7]]
    for ce in cen: # ракушки кучками
        near = np.where(np.linalg.norm(t - ce, axis=1) < .42)[0]
        for i in r.permutation(near)[:9]: a0 = X(t[i]); n0 = X(q[i]); P.append(part(pipe([a0 - n0 * .02, a0 + n0 * .02, a0 + n0 * .034], [.042, .030, .010], 8), flat(hx('#cfc8b4'))))
    for s in (1, -1): e = ball((s * 1.60, 4.42, -.02), .115); P.append(part(e, lambda p, n: hx('#0a0c12') if abs(n.x) > .35 else hx('#24384f')))
    return {'hump': join(P)}
if __name__ == '__main__':
    PI = math.pi
    for k in [a for a in sys.argv if a in ('crew', 'hump')]:
        clean(); D = globals()[k](); obs = []; m = mat('v', vcol=True, two=True)
        for n, o in D.items(): o.name = n; o.data.materials.clear(); o.data.materials.append(m); obs.append(o); print(n, tris(o), flush=True)
        if k == 'hump': q = obs[0].copy(); q.data = obs[0].data.copy(); q.name = 'hump_far'; bpy.context.collection.objects.link(q); decimate(q, 3500); q.hide_render = True; obs.append(q)
        if '--look' in sys.argv:
            S = os.environ['SHOT']; kw = dict(sun=(.6, .7, .8), bg=(.55, .66, .74), samples=24)
            if k == 'crew':
                for o in obs: o.location.x += 0 if o.name[:2] == 'op' else 1.9 if o.name[:2] == 'ts' else 2.5
                look(f'{S}/crew_a.jpg', cam=X((1.6, 2.8, 1.3)), at=X((0, .2, .15)), fov=44, size=(900, 640), **kw); look(f'{S}/crew_b.jpg', cam=X((2.62, 1.35, .32)), at=X((2.18, 0, .06)), fov=40, size=(900, 640), **kw); look(f'{S}/crew_c.jpg', cam=X((.9, 1.7, .72)), at=X((0, .62, .42)), fov=34, size=(900, 640), **kw)
                for o in obs: o.location.x = 0
            else: look(f'{S}/hump_a.jpg', cam=X((13, 14, 5)), at=X((0, 0, -.2)), fov=42, size=(1100, 640), **kw); look(f'{S}/hump_b.jpg', cam=X((6, 11, -2.2)), at=X((0, 4.2, -.3)), fov=44, size=(1100, 640), **kw)
        only(*obs); p = f'{OUT}/{k}.glb'; [setattr(o, 'hide_render', False) for o in obs]; bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('GLB', k, round(os.path.getsize(p) / 1e6, 2), sum(tris(o) for o in obs), flush=True)
