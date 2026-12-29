# Риф, вторая часть: известковый бугор, бочка-губка, ярусы пластин, мягкий коралл, актиния, морские прутья. Приёмы те же, что в reef.py.
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
src = open(os.path.join(H, 'reef.py'), encoding='utf8').read(); src = src[:src.rindex('main()')].replace("export('reef'", "export('reef2'").replace("'/reef.jpg'", "'/reef2_look.jpg'")
exec(compile(src, 'reef.py', 'exec'), globals())
def lathe(name, prof, seg=72, f=lambda a, z, r: r):
    V, F = [], []
    for j, (r, z) in enumerate(prof):
        for k in range(seg): a = k / seg * math.tau; q = f(a, z, r); V.append((math.cos(a) * q, math.sin(a) * q, z))
        if j: F += [((j - 1) * seg + k, (j - 1) * seg + (k + 1) % seg, j * seg + (k + 1) % seg, j * seg + k) for k in range(seg)]
    return mesh(name, V, F)
def forms():
    # бугор: старый известняк, изъеденный нишами, с полками
    b = ball('bommie', 1.0, (1.12, .95, .86), 128); mod(b, 'SUBSURF', levels=1)
    def bf(p, n):
        s = .26 * nz(p, 1.5, 4) + .15 * nz(p, 3.4, 9) + .06 * nz(p, 8, 2); led = .07 * math.sin(p.z * 13 + 2.5 * nz(p, 2)); hol = -.30 * max(0, nz(p, 2.3, 31) - .16) * 3
        return s + led * (.5 + .5 * abs(n.x + n.y)) + hol + .02 * abs(nz(p, 20))
    disp(b, bf); vox(b, .03); disp(b, lambda p, n: .014 * nz(p, 30) + .010 * nz(p, 60)); yield b, lambda p, n, h: (.40 + .34 * max(0, n.z) + .28 * nz(p, 9) + .20 * nz(p, 34),) * 3, 1500, .09
    # бочка: толстые рёбра, глубокая чаша
    P = [(.001, -.05), (.30, -.05), (.40, .10), (.50, .34), (.55, .60), (.53, .86), (.47, 1.03), (.42, 1.05), (.37, 1.0), (.34, .80), (.28, .52), (.001, .44)]; P2 = []
    for (r0, z0), (r1, z1) in zip(P, P[1:]): P2 += [(r0 + (r1 - r0) * t / 5, z0 + (z1 - z0) * t / 5) for t in range(5)]
    P2.append(P[-1]); k = lathe('barrel', P2, 160, lambda a, z, r: r * (1 + (.075 * abs(math.sin(a * 11 + .5 * math.sin(z * 5))) ** .7 if r > .36 else 0) + .06 * math.sin(a * 2 + 1))); disp(k, lambda p, n: .03 * nz(p, 3.5) + .016 * nz(p, 12)); vox(k, .015); disp(k, lambda p, n: .010 * nz(p, 32))
    yield k, lambda p, n, h: (.40 + .42 * h + .30 * nz(p, 12),) * 3, 1500, .05
    # ярусы: волнистые пластины одна над другой, как капуста
    e0 = None; R = random.Random(5)
    for i in range(9):
        a0 = i * 2.4; r0 = .46 - .030 * i; z = .06 + i * .075; V, F = [], []; n, m = 34, 9; wd = 2.5
        for j in range(m):
            for s in range(n): a = a0 + (s / (n - 1) - .5) * wd; u = j / (m - 1); r = .05 + r0 * 1.45 * u; w = .055 * u * u * math.sin(a * 9 + i) + .03 * u * math.sin(a * 17 + i * 2); V.append((math.cos(a) * r, math.sin(a) * r, z + .26 * u ** 1.7 + w))
            if j: F += [((j - 1) * n + s, (j - 1) * n + s + 1, j * n + s + 1, j * n + s) for s in range(n - 1)]
        o = mesh('lettuce', V, F); mod(o, 'SOLIDIFY', thickness=.032, offset=0)
        if e0: only(e0, o); bpy.ops.object.join()
        else: e0 = o
    ft = ball('ft', .2, (1.2, 1.2, 1.0), 32); ft.location = (0, 0, .02); only(ft); bpy.ops.object.transform_apply(location=True); only(e0, ft); bpy.ops.object.join(); vox(e0, .0125); disp(e0, lambda p, n: .006 * nz(p, 40)); yield e0, lambda p, n, h: (.36 + .85 * min(1, math.hypot(p.x, p.y) * 1.25) + .12 * nz(p, 30),) * 3, 2600, .03
    # мягкий коралл: толстый ствол и гроздья
    V, E, W = tree(12, 5, .30, .075, 2, .75, .9, .2); s = skin('soft', V, E, W); R = random.Random(3); tips = [v for i, v in enumerate(V) if i > 6 and v[2] > .30]; R.shuffle(tips)
    for t in tips[:46]: q = ball('bb', R.uniform(.045, .085), (1, 1, 1), 16); q.location = (t[0] + R.gauss(0, .02), t[1] + R.gauss(0, .02), t[2] + .02); only(q); bpy.ops.object.transform_apply(location=True); only(s, q); bpy.ops.object.join()
    vox(s, .013); disp(s, lambda p, n: .020 * max(0, nz(p, 34)) + .008 * nz(p, 70)); yield s, lambda p, n, h: (.40 + .60 * h + .45 * max(0, nz(p, 34)),) * 3, 2200, .04
    # актиния: диск и щупальца
    V, E, W = [], [], []; R = random.Random(8)
    for i in range(64):
        a = i * 2.39996; r = .30 * math.sqrt((i + .5) / 64); p = Vector((math.cos(a) * r, math.sin(a) * r, .13)); d = Vector((math.cos(a) * r * 2.6, math.sin(a) * r * 2.6, 1)).normalized(); b0 = len(V); L = .30 + .10 * R.random()
        for j in range(5): V.append(tuple(p)); W.append(.021 * (1 - .10 * j) + (.008 if j == 4 else 0)); (E.append((b0 + j - 1, b0 + j)) if j else 0); d = (d + Vector((R.gauss(0, .16), R.gauss(0, .16), 0))).normalized(); p = p + d * L / 4
    parts = []
    for i in range(64): parts.append(skin('anem', V[i * 5:i * 5 + 5], [(q, q + 1) for q in range(4)], W[i * 5:i * 5 + 5], 0))
    base = ball('bs', .36, (1, 1, .42), 48); base.location = (0, 0, .06); only(base); bpy.ops.object.transform_apply(location=True); only(parts[0], *parts[1:], base); bpy.ops.object.join(); o = bpy.context.object; o.name = 'anem'; vox(o, .010); yield o, lambda p, n, h: (.28 + .95 * max(0, h - .22) ** .8,) * 3, 3200, .025
    # морские прутья
    V, E, W = [(0, 0, -.04)], [], [.05]; R = random.Random(6)
    for i in range(13):
        a = i * 2.4; d = Vector((math.cos(a) * .5, math.sin(a) * .5, 1)).normalized(); p = Vector((0, 0, 0)); pv = 0; L = R.uniform(.9, 1.5)
        for j in range(7): d = (d + Vector((R.gauss(0, .10), R.gauss(0, .10), .22))).normalized(); p = p + d * L / 7; V.append(tuple(p)); W.append(.021 - .0015 * j); E.append((pv, len(V) - 1)); pv = len(V) - 1
    w = skin('whip', V, E, W, 1); disp(w, lambda p, n: .004 * nz(p, 60)); yield w, lambda p, n, h: (.55 + .45 * h + .2 * nz(p, 60),) * 3, 1500, .02
main()
