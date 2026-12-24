# Стиль героев: рисованные пропорции (тонкие конечности, крупная голова, большие глаза) и мягкие игрушечные вещи.
# Всё лепится в обычных пропорциях, а потом одна деформация warp() применяется сразу к коже, одежде, волосам и вещам, поэтому ничего не расходится.
from lib import *
import numpy as np, random
from mathutils import Matrix
X = Vector
def ss(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
mix = lambda a, b, t: a + (b - a) * max(0, min(1, t))
def hx(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return Vector([x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c])
SH = {'male': .166, 'female': .150}

def doll(ob, E): # кукольная гладкость: разглаживаем реалистичные складки лица, ноздри и жилы шеи; веки и губы не трогаем
    me = ob.data; n = len(me.vertices); P = np.empty(n * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); ed = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); deg = np.bincount(ed.ravel(), minlength=n)[:, None]; st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); x, y, z = P.T; ax = abs(x)
    W = st(1.14, 1.20, z) * st(1.56, 1.52, z) * st(.068, .060, ax) * st(.03, -.02, y); body = st(.95, 1.0, z) * st(1.24, 1.20, z) * st(.10, .08, ax) * .5; W = np.maximum(W, body)
    for c, r in E: d = np.linalg.norm(P - np.array(c), axis=1); W *= st(r * 1.22, r * 1.75, d)
    lip = np.clip(1.6 * np.exp(-((x / .034) ** 2 + ((z - 1.383) / .0145) ** 2) ** 1.5), 0, 1); W *= 1 - lip * (y < -.07); nose = np.clip(1.7 * np.exp(-(x / .022) ** 2 - ((z - 1.415) / .015) ** 2), 0, 1) * (y < -.10) * st(1.397, 1.403, z); F = P.copy()
    for i in range(190):
        S = np.stack([np.bincount(ed[:, 0], F[ed[:, 1], k], n) + np.bincount(ed[:, 1], F[ed[:, 0], k], n) for k in range(3)], 1); w = W * .5 if i < 16 else W * nose * .9; F += (S / deg - F) * w[:, None]
    me.vertices.foreach_set('co', F.ravel()); me.update()
def warp(obs, E, C):
    s0 = SH[C['sex']]; s1 = C['sh']; HK, EK = C.get('head', 1.24), C.get('eyes', .80); fem = C['sex'] == 'female'; TH = C.get('thin', 1.0); SG = .030
    Z = [.60, .80, .88, 1.00, 1.10, 1.18, 1.24, 1.28, 1.32, 1.35, 1.385]; bw = C.get('wide_b', 1.); KX = [.86, .86, .82, .66 if fem else .68, .68, .70, .70, .60, .56, .68, 1.]; KX = [k * bw if i < 7 else k for i, k in enumerate(KX)]; KY = [.92, .92, .88, .78, .80, .80, .78, .68, .62, .74, 1.]
    AT = [-.1, 0, .06, .16, .28, .42, .52, .565, .62, .75]; AK = [.80, .78, .72, .60, .60, .56, .64, 1.0, 1.12, 1.12]; LZ = [0, .05, .085, .13, .28, .43, .55, .72, .86]; LK = [1.14, 1.12, .92, .70, .66, .66, .66, .74, .84]
    cz = C.get('face', .84); ey = C.get('gap', .0065); NK = C.get('nosek', .46)
    def head(p):
        s = 1 if p.x > 0 else -1; x, y, z = abs(p.x), p.y, p.z
        if y < -.085: # нос пуговкой, рот маленький и пухлый
            w = math.exp(-((x / .022) ** 2) - ((z - 1.424) / .025) ** 2) * ss(-.112, -.128, y); x *= mix(1, NK, w); y = mix(y, -.129 + (y + .129) * NK, w); z = mix(z, 1.428 + (z - 1.428) * NK, w * .8)
            w = math.exp(-((x / .034) ** 2) - ((z - 1.383) / .015) ** 2); x *= mix(1, C.get('mouth', .64), w); z = mix(z, 1.383 + (z - 1.383) * 1.28, w); y -= .0034 * w * math.exp(-(x / .012) ** 2)
        e, r = [(X((abs(c.x), c.y, c.z)), r) for c, r in E][0]; q = X((x, y, z)) - e; d = q.length; g = math.exp(-(d / SG) ** 2); g2 = math.exp(-(d / .040) ** 2)
        x = max(x + q.x * EK * g + ey * g2, x * .70); z = z + q.z * EK * g; y = y + q.y * EK * g + r * EK * .50 * g2
        low = ss(1.430, 1.335, z) * ss(.0, -.05, y); x *= mix(1, C.get('chin_w', .74), low); fz = ss(1.300, 1.345, p.z); z = z if z > 1.45 else mix(z, 1.45 - (1.45 - z) * cz, fz); y -= .003 * low * math.exp(-(x / .02) ** 2)
        w = math.exp(-((x - .048) / .020) ** 2 - ((p.z - 1.405) / .022) ** 2 - ((p.y + .095) / .032) ** 2); x += .0050 * w; y -= .0035 * w
        w = ss(.069, .076, abs(p.x)) * ss(-.050, -.030, p.y) * ss(.05, .03, p.y) * ss(1.385, 1.40, p.z) * ss(1.485, 1.468, p.z); x, y, z = mix(x, .083 + (x - .079) * 1.5, w), mix(y, -.004 + (y + .004) * 1.25, w), mix(z, 1.432 + (z - 1.432) * 1.30, w)
        k = ss(1.47, 1.58, p.z); return X((x * s, y, z)).lerp(X((x * s * 1.05, .004 + (y - .004) * 1.05, 1.47 + (z - 1.47) * 1.0)), k)
    c0 = X((0, 0, 1.345)); up = C.get('neck', .026)
    def body(p, wa, wl):
        q = X((p.x * np.interp(p.z, Z, KX), p.y * np.interp(p.z, Z, KY), p.z)); s = 1 if p.x > 0 else -1
        if wa > 0: ax = X((.8 * s, 0, -.6)); o = X((s * s0, 0, 1.235)); t = (p - o).dot(ax); r = p - o - ax * t; q = q.lerp(X((s * s1, 0, 1.235)) + ax * t + r * mix(1, float(np.interp(t, AT, AK)), TH), ss(.12, .75, wa))
        if wl > 0: k = mix(1, float(np.interp(p.z, LZ, LK)), TH); q = q.lerp(X((s * .084 + (p.x - s * .084) * k, p.y * (k if p.z > .09 else mix(1.06, k, ss(.05, .09, p.z))), p.z)), ss(.15, .85, wl))
        return q
    def f(p, wa=0, wl=0):
        hd = p.z > 1.30 and wa < .3
        if hd: p = p.lerp(head(p), ss(1.30, 1.34, p.z))
        h = ss(1.33, 1.40, p.z) if hd else 0; q = (body(p, wa, wl) if h < 1 else p).lerp(c0 + (p - c0) * HK, h); q.z += up * ss(1.26, 1.35, p.z) if wa < .3 else 0; return q
    for o in obs:
        nm = [g.name for g in o.vertex_groups]; A = {i for i, n in enumerate(nm) if n[:2] in ('ua', 'la', 'hF', 'hB', 'eF', 'eB')}; L = {i for i, n in enumerate(nm) if n[:2] in ('ul', 'll', 'fF', 'fB', 'kF', 'kB')}; sk = bool(o.get('skirt')); W = [(sum(g.weight for g in v.groups if g.group in A), 0 if sk else sum(g.weight for g in v.groups if g.group in L)) for v in o.data.vertices]
        if o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                for d, w in zip(kb.data, W): d.co = f(d.co.copy(), *w)
        for v, w in zip(o.data.vertices, W): v.co = f(v.co.copy(), *w)
        o.data.update()
    return [(f(e), r * (1 + EK * math.exp(-(r * 1.10 / SG) ** 2)) * HK * .985) for e, r in E]

# ---------- волосы: гладкая шапка и крупные пряди по заданным линиям, как у фигурок ----------
def hairdo(ob, C, scalp, tree, strands_tex, E):
    st = C['style']; R = random.Random(5); H, T = hx(C['hair']), hx(C['tip']); V, F, U, K = [], [], [], []; O = X((0, .004, 1.500)); rad = math.radians
    def dr(a, t): a, t = rad(a), rad(t); return X((math.sin(t) * math.sin(a), -math.sin(t) * math.cos(a), math.cos(t)))
    def S(a, t, l=.006): d = dr(a, t); h = tree.ray_cast(O + d * .4, -d); return (h[0] if h[0] is not None else O + d * .10) + d * l
    def lock(P, w, thick=.42, col=None, tip=None, sharp=1., n=5, sides=7, tw=0., root=.62, wave=0.):
        P = [X(p) for p in P]; Q = bez(P, n); m = len(Q) - 1; b = len(V); c0 = R.uniform(.90, 1.10); h_, t_ = (col or H), (tip or T); up = None; ph = R.random() * 6
        for i, q in enumerate(Q):
            u = i / m; tn = (Q[min(m, i + 1)] - Q[max(0, i - 1)]).normalized(); out = (q - O); out.z *= .35; up = (out - tn * out.dot(tn)).normalized(); sd = tn.cross(up); q = q + sd * wave * math.sin(u * 9 + ph) * u; an = tw * u; sd, up_ = sd * math.cos(an) + up * math.sin(an), up * math.cos(an) - sd * math.sin(an); pr = (root + (1 - root) * ss(0, .30, u)) * (1 - ss(.42, 1.0, u) ** 1.25 * sharp) + .012; c = mix(mix(h_ * .50, h_, u * 3.4), t_, max(0, u - .45) * 1.1) * c0
            for j in range(sides + 1): a = j / sides * math.tau; V.append(q + sd * math.cos(a) * w * pr + up_ * math.sin(a) * w * pr * thick); U.append((j / sides * 2., u * 2)); K.append((*(c * (.84 + .24 * max(-.5, math.sin(a)))), 1))
            if i: F.extend((b + (i - 1) * (sides + 1) + j, b + (i - 1) * (sides + 1) + j + 1, b + i * (sides + 1) + j + 1, b + i * (sides + 1) + j) for j in range(sides))
    j_ = lambda k: R.uniform(-k, k); dn = lambda p, *q: [p + X(k) for k in q]
    def back(T0, lift, n, w, lay=3): # все волосы собраны в точку T0
        for L_ in range(lay):
            for i in range(n):
                a = (i + .5 * (L_ % 2)) / n * 360 - 180; te = float(np.interp(abs(a), [0, 40, 75, 110, 150, 180], [58, 62, 88, 112, 122, 126])) - L_ * 21 + j_(3)
                if te < 12: continue
                p0 = S(a, te, -.002); p1 = X(T0); d = (p1 - p0); P = [p0]
                for k in (.33, .66): m = p0 + d * k; v = (m - O).normalized(); h = tree.ray_cast(O + v * .4, -v); P.append((h[0] if h[0] is not None else m) + v * (lift * (1 + .5 * math.sin(k * 3.1)) + L_ * .0025))
                lock(P + [p1], w * R.uniform(.9, 1.15) * (1.25 if L_ == 0 else 1), .40, sharp=.45, n=4, root=.9)
    if st == 'spike': # Лио: копна из-под шапки, кончики вверх
        for i in range(11): a = -62 + i * 12 + j_(3); q = 13 + 6 * (i % 2); lock([S(a - 6, 36, .002), S(a, 56, .017), S(a + q, 74 + 6 * (i % 3), .018), S(a + q * 1.7, 84 + 7 * (i % 3), .030 + .008 * (i % 2))], .0175 + .003 * (i % 2), .46)
        for r_ in range(2):
            for i in range(14): a = 66 + i * 17.6 + r_ * 8 + j_(4); s = 1 if a < 180 else -1; te = float(np.interp(abs(a - 180), [0, 60, 114], [122, 112, 86])) - r_ * 14; lock([S(a, 48, .002), S(a, te - 24, .017), S(a + s * 5, te, .022), S(a + s * 9, te + 5, .052 + j_(.006)), S(a + s * 11, te + 1, .074)], .0190, .46)
    elif st == 'short': # Тик: вихры вокруг маски
        for i in range(9): a = -56 + i * 14 + j_(3); lock([S(a - 5, 62, .004), S(a, 74, .016), S(a + 10, 86 + 5 * (i % 3), .018), S(a + 17, 92 + 5 * (i % 3), .028)], .0165, .46)
        for r_ in range(4):
            for i in range(15): a = i * 24 + r_ * 11 + j_(6); front = abs((a + 180) % 360 - 180) < 66; te = 26 + r_ * 24 + j_(5); te = min(te, 44) if front else te; q = 24 * (1 if i % 2 else -1); lock([S(a, te - 16, .002), S(a + q * .3, te, .024), S(a + q * .8, te + 12, .044), S(a + q * 1.3, te + 12, .064)], .0175, .48, tw=.5)
    elif st == 'crop': # Рыбак: борода и усы
        for r_ in range(3):
            for i in range(13): a = -78 + i * 13 + r_ * 6 + j_(3); q = abs(a) / 78; p = S(a, mix(128, 104, q ** 1.6) + r_ * 6, .001); o = dr(a, 90); lock([p, p + o * .016 + X((0, 0, -.014)), p + o * .024 + X((0, 0, -.040 + .010 * q)), p + o * (.012 + .008 * (i % 2)) + X((0, 0, -.066 + .028 * q))], .0195, .6, sharp=.85)
        for s in (1, -1):
            for k in range(3): lock([X((s * .001, -.147, 1.399 + k * .003)), X((s * .022, -.150, 1.403 + k * .003)), X((s * .046, -.138, 1.392 + k * .004)), X((s * .066, -.118, 1.388 + k * .010))], .0105, .75)
        for i in range(16): a = 70 + i * 14.6; s = 1 if a < 180 else -1; te = float(np.interp(abs(a - 180), [0, 60, 110], [124, 114, 96])); lock([S(a, 60, .002), S(a, te - 18, .012), S(a + s * 6, te, .016), S(a + s * 9, te + 6, .030)], .0160, .46)
    elif st == 'braid': # Нита: прямой пробор, длинные боковые пряди, волосы убраны к косе
        T0 = (0, .078, 1.452)
        for s in (1, -1):
            for i in range(9): t0 = 60 - i * 9; lock([S(-s * 7, t0, .002 + .0012 * (s > 0)), S(s * 10, t0 - 1, .010), S(s * (34 + i * 5), 52 + i * .5, .013 + i * .0010), S(s * (82 + i * 5), 74 + i * 2, .014 + i * .0012), S(s * (128 + i * 4), 94, .014 + i * .001), T0], .0185, .40, sharp=.45, n=4)
            for i in range(6): lock([S(s * (95 + i * 15), 118, -.001), S(s * (120 + i * 11), 108, .010), T0], .0170, .4, sharp=.4)
            for i in range(3): p = S(s * (72 - i * 7), 104, .020); lock([S(s * (8 + i * 5), 58, .003), S(s * (38 - i * 2), 70, .018), S(s * (62 - i * 6), 88, .020), p, p + X((s * .004, -.004, -.050)), p + X((-s * .004, -.006, -.105 + .012 * i))], .0135, .42, sharp=.8)
            for i in range(3): lock([S(s * (3 + i * 2), 60, .004), S(s * (15 + i * 6), 76, .015), S(s * (28 + i * 9), 88 - i * 2, .020), S(s * (40 + i * 11), 93 - i * 2, .030)], .0110, .42)
    elif st == 'knot': # Шен: высокий хвост и две длинные пряди у лица
        T0 = X((0, .034, 1.612)); back(T0, .007, 20, .0185)
        for i in range(9): a = i / 9 * math.tau; c = X((math.cos(a), math.sin(a) * .8, 0)) * .013; P = [T0 + c * .8 + X((0, 0, -.004)), T0 + c * 1.6 + X((0, .012, .045)), T0 + c * 2.6 + X((0, .060, .052)), T0 + c * 2.8 + X((0, .100, -.010)), T0 + c * 2.2 + X((j_(.01), .112, -.10)), T0 + c + X((j_(.02), .104, -.19 - .02 * (i % 3)))]; lock(P, .0165, .5, n=5)
        for s in (1, -1):
            for k in range(2): p = S(s * (58 + k * 8), 104, .022); lock([S(s * (10 + k * 6), 57, .002), S(s * (30 + k * 6), 72, .022), S(s * (48 + k * 7), 90, .022), p, p + X((s * .002, -.006, -.05)), p + X((s * .008, -.004, -.095 + k * .03))], .0088, .5)
    elif st == 'bun': # Ома: пышная волна и большой узел
        T0 = X((0, .066, 1.560)); back(T0, .015, 18, .0215)
        for i in range(18): a = i * 2.4; e = 1 - (i + .5) / 9; r = math.sqrt(max(0, 1 - e * e)); c = T0 + X((0, .012, .022)); d = X((math.cos(a) * r, math.sin(a) * r, e)); q = d.cross(X((.35, .2, 1))).normalized(); lock([c + (d - q * .9).normalized() * .040, c + d * .049, c + (d + q * .9).normalized() * .046, c + (d + q * 1.9).normalized() * .034], .0195, .5, sharp=.7)
        for s, L in ((1, .085), (-1, .065)): p = S(s * 66, 104, .020); lock([S(s * 12, 58, .004), S(s * 34, 74, .020), S(s * 52, 92, .020), p, p + X((s * .012, -.004, -L * .55)), p + X((s * .002, -.002, -L))], .0092, .5)
    elif st == 'swept': # Рэй: длинные прямые волосы, чёлка закрывает часть глаза, белая прядь молнии
        W_ = hx('#eef6ff'); pt = -22
        for r_ in range(2):
            for i in range(17):
                a = pt + 26 + r_ * 9 + i * 18.4; s = 1 if ((a - pt) % 360) < 180 else -1; f_ = abs(((a + 180) % 360) - 180); te = 98; p = S(a, te, .017 - r_ * .006); o = dr(a, 90); L = .165 - .05 * ss(120, 60, f_) - r_ * .02 + j_(.012); lock([S(pt + s * 4, 46 - i % 9 * 5, .001), S(a, 58, .016 - r_ * .004), p, p + o * .004 + X((0, 0, -L * .5)), p - o * .002 + X((0, 0, -L))], .0190, .36, sharp=.72, n=5)
        for i in range(6): s = 1; lock([S(pt + 2, 58 - i * 4, .003), S(pt + 14 + i * 6, 66, .020), S(pt + 26 + i * 10, 84, .021), S(pt + 35 + i * 13, 100, .022), S(pt + 40 + i * 14, 112 + i, .026)], .0135, .42, col=W_ if i == 2 else None, tip=W_ if i == 2 else None)
        for i in range(4): lock([S(pt - 2, 58 - i * 5, .003), S(pt - 16 - i * 8, 68, .018), S(pt - 32 - i * 11, 86, .020), S(pt - 42 - i * 12, 102, .024)], .0130, .42)
    bw, bt, bc = {'spike': (.0040, 5, .005), 'braid': (.0030, 6, .0055), 'knot': (.0034, -3, -.003), 'bun': (.0032, 5, .002), 'short': (.0042, 6, .002), 'swept': (.0028, -2, -.002), 'crop': (.0062, 0, -.002)}[st] # брови одним мазком
    for s in (1, -1):
        P = []
        for q in (0, .3, .65, 1): x = .0135 + .043 * q; z = 1.4835 + .0065 * math.sin(q * 2.4) + bc * (1 - q) + bt * .0009 * (.5 - abs(q - .5)); h = tree.ray_cast(X((s * x, -.3, z)), X((0, 1, 0))); P.append(h[0] + X((0, -.0010, 0)))
        lock(P, bw, .40, col=H * .34, tip=H * .30, sharp=.9, sides=6, root=.75)
    me = ob.data; keep = [p for p in me.polygons if scalp(p.center) > -.001 and (abs(p.center.x) < .0735 or p.center.z > 1.50 or p.center.y > .016) and 1.38 < p.center.z < (1.560 if st == 'spike' else 1.535 if st == 'crop' else 9)]; ix = {}; b0 = len(V)
    for p in keep:
        q = []
        for i in p.vertices:
            if i not in ix: v = me.vertices[i]; ix[i] = len(V); V.append(v.co + v.normal * .0050 * ss(-.002, .010, scalp(v.co))); U.append((math.atan2(v.co.x, -v.co.y) * 3, v.co.z * 9)); K.append((*(H * .46), 1))
            q.append(ix[i])
        F.append(tuple(q))
    o = mesh('hair', V, F, U, K); m = mat('hair_m', rough=.42, vcol=True, two=True); nt = m.node_tree; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = strands_tex(); q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tx.outputs[0], q.inputs[1]); nt.links.new(q.outputs[0], nt.nodes['Principled BSDF'].inputs['Normal']); o.data.materials.append(m); print('волосы', st, tris(o), flush=True); return o

# ---------- мягкие вещи: набор шаров и трубок сливается в одно гладкое тело ----------
def ball(c, r, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=1, location=c, rotation=rot); o = bpy.context.object; o.scale = r if hasattr(r, '__len__') else (r, r, r); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def pipe(P, R, seg=12):
    V, F = [], []; n = len(P); R = R if hasattr(R, '__len__') else [R] * n; u = None
    for i, p in enumerate(P):
        t = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); u = (t.orthogonal() if u is None else (u - t * u.dot(t))).normalized(); v = t.cross(u); V += [p + (u * math.cos(j / seg * math.tau) + v * math.sin(j / seg * math.tau)) * R[i] for j in range(seg)]
        if i: F += [((i - 1) * seg + j, (i - 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg, i * seg + j) for j in range(seg)]
    F += [tuple(range(seg))[::-1], tuple((n - 1) * seg + j for j in range(seg))]; m = bpy.data.meshes.new('p'); m.from_pydata(V, [], F); o = bpy.data.objects.new('p', m); bpy.context.collection.objects.link(o); return o
def bez(P, n=24): # плавная линия через точки
    P = [X(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []
    for i in range(len(P) - 1):
        a, b, c, d = Q[i:i + 4]; o += [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in [j / n for j in range(n)]]
    return o + [P[-1]]
def soft(parts, col, bone, vox=.0045, sm=5, n=2400, wts=None):
    for o in parts: o.select_set(True)
    only(*parts); bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join() if len(parts) > 1 else None; o = bpy.context.object
    if vox: mod(o, 'REMESH', mode='VOXEL', voxel_size=vox); mod(o, 'SMOOTH', factor=.5, iterations=sm)
    decimate(o, n) if tris(o) > n else None; done(o, col, bone, wts); return o
def done(o, col, bone, wts=None):
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.update(); paint(o, lambda i, p, n_: (*[max(0, min(1, x)) for x in col(p, n_)], 1)); o.vertex_groups.clear()
    for v in o.data.vertices:
        for b, w in (wts(v.co) if wts else {bone: 1}).items():
            if w > 0: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
def fuzz(S, col, bone, R, L=.012, w=.0032, n=500, grav=.35, out=None, wts=None, src=None): # пух: короткие пряди от точек S = [(точка, нормаль)]
    V, F, K = [], [], []
    for _ in range(n):
        p, nn = R.choice(S); d = (nn + X((R.gauss(0, .35), R.gauss(0, .35), R.gauss(0, .35)))).normalized(); l = L * R.uniform(.6, 1.35); u = d.orthogonal().normalized(); u = Matrix.Rotation(R.random() * 6.3, 3, d) @ u; v = d.cross(u); b = len(V); c = col(p, nn) * R.uniform(.80, 1.18); q1 = p + d * l * .5; q2 = q1 + (d + X((0, 0, -grav))).normalized() * l * .5
        for q, k, s in ((p - nn * .002, 1, .62), (q1, .8, .95)):
            for a in (0, 2.09, 4.19): V.append(q + (u * math.cos(a) + v * math.sin(a)) * w * k); K.append((*[min(1, x * s) for x in c], 1))
        V.append(q2); K.append((*[min(1, x * 1.18) for x in c], 1)); F += [(b + j, b + (j + 1) % 3, b + 3 + (j + 1) % 3, b + 3 + j) for j in range(3)] + [(b + 3 + j, b + 3 + (j + 1) % 3, b + 6) for j in range(3)]
    o = mesh('fz', V, F, [(0, 0)] * len(V), K)
    if src is not None: copyw(o, src)
    else: done(o, lambda p, n_: (0, 0, 0), bone, wts) if False else setw(o, bone, wts)
    return o
def setw(o, bone, wts=None):
    for v in o.data.vertices:
        for b, w in (wts(v.co) if wts else {bone: 1}).items():
            if w > 0: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
def copyw(o, src):
    from mathutils.kdtree import KDTree; kd = KDTree(len(src.data.vertices)); [kd.insert(v.co, v.index) for v in src.data.vertices]; kd.balance(); nm = [g.name for g in src.vertex_groups]
    for v in o.data.vertices:
        _, i, _ = kd.find(v.co)
        for g in src.data.vertices[i].groups: (o.vertex_groups.get(nm[g.group]) or o.vertex_groups.new(name=nm[g.group])).add([v.index], g.weight, 'REPLACE')
def edge(o, z0, z1, xr=9): # точки у края ткани для пуховой оторочки
    return [(v.co.copy(), v.normal.copy()) for v in o.data.vertices if z0 < v.co.z < z1 and abs(v.co.x) < xr and v.normal.length > .5]

def toys(k, ob, C, cl):
    R = random.Random(7); S, S2, D = hx(C['suit']), hx(C['suit2']), hx(C['dark']); ink = hx('#14100f'); white = X((.86, .84, .80)); gold = hx('#e0a83c'); out = []; add = out.append; spk = lambda p, a=.10, f=90: 1 + a * noise.noise(p * f)
    G = {o.name: o for o in cl}
    def eyes_(c, r, dx, look=(0, 0), lid=None): # игрушечные глаза
        for s in (1, -1):
            q = c + X((s * dx, 0, 0)); add(soft([ball(q, r)], lambda p, n: ink if (p - q - X((look[0], -r, look[1]))).length < r * .92 else white, 'hd', vox=0, n=600))
    if k == 'lio': # осьминог-шапка: тянется, как и он сам
        o_ = X((0, .010, 1.612)); parts = [ball(o_ + X((0, .006, .030)), (.082, .084, .074)), ball(o_ + X((0, .0, -.014)), (.084, .090, .040))]
        for i in range(8):
            a = (i + .5) / 8 * math.tau; d = X((math.sin(a), -math.cos(a), 0)); fr = ss(-.2, -1, d.y); L = .062 + .016 * (i % 3); q = o_ + d * .066 + X((0, 0, -.022)); lift = .030 * fr
            P = bez([q, q + d * L * .55 + X((0, 0, .002 + lift * .4)), q + d * L * .95 + X((0, 0, -.026 + lift)), q + d * L * 1.05 + X((0, 0, -.060 + lift * 1.6)), q + d * L * .72 + X((0, 0, -.074 + lift * 1.8))], 8); parts.append(pipe(P, [mix(.021, .006, i_ / (len(P) - 1)) for i_ in range(len(P))]))
        belly = mix(S, X((1, .72, .50)), .62); add(soft(parts, lambda p, n: (mix(S, belly, ss(-.1, -.55, n.z)) * (.86 + .14 * ss(1.55, 1.66, p.z)) if (p - o_ - X((.0, .0, .03))).length > .0 else S) * spk(p) * (1 - .22 * (noise.noise(p * 34) > .30) * ss(1.62, 1.66, p.z)), 'hd', vox=.0042, sm=4, n=5200))
        eyes_(o_ + X((0, -.066, .034)), .0165, .031, (.002, -.001))
        for s in (1, -1): add(soft([ball(o_ + X((s * .052, -.060, .008)), (.010, .004, .006))], lambda p, n: hx('#ff8f9a'), 'hd', vox=0, n=200))
        P = bez([(-.010, -.079, 1.628), (0, -.0815, 1.624), (.010, -.079, 1.628)], 8); add(soft([pipe(P, .0016, 6)], lambda p, n: ink, 'hd', vox=0, n=300))
    if k == 'nita': # игла с красной нитью в волосах, помпоны, пуховые манжеты
        a, b = X((-.115, .020, 1.60)), X((.115, .052, 1.655)); add(soft([pipe([a.lerp(b, i / 14) for i in range(15)], [mix(.0008, .0046, min(1, i / 6)) for i in range(15)], 10)], lambda p, n: X((.72, .74, .78)), 'hd', vox=0, n=500)); red = hx('#e2263f')
        P = bez([b, b + X((.018, .006, -.012)), b + X((.026, .012, -.10)), b + X((.020, .016, -.21)), b + X((.030, .010, -.33))], 10); add(soft([pipe(P, .0022, 6)], lambda p, n: red, 'hd', vox=0, n=700)); add(soft([ball((0, .070, 1.560), (.040, .036, .036))], lambda p, n: hx(C['hair']) * (.7 + .5 * abs(math.sin(p.x * 190 + p.z * 60))), 'hd', vox=0, n=500))
        for s in (1, -1): c = X((s * .088, -.012, 1.372)); add(fuzz([(c + d * .008, d) for d in [X((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() for _ in range(200)]], lambda p, n: red, 'hd', R, L=.010, w=.0030, n=330, grav=0))
    if k == 'shen': # змея-шарф спит на плечах, соломенная шляпа за спиной
        P = bez([(.050, -.150, .985), (.062, -.146, 1.09), (.088, -.108, 1.215), (.108, .010, 1.268), (.030, .098, 1.300), (-.080, .066, 1.296), (-.104, -.030, 1.268), (-.062, -.112, 1.248), (.020, -.128, 1.236), (.086, -.092, 1.262), (.112, -.012, 1.302), (.050, .092, 1.334), (-.064, .080, 1.336), (-.112, .0, 1.316), (-.106, -.070, 1.300), (-.072, -.122, 1.285)], 7); n = len(P); Rr = [mix(.004, .0225, ss(0, .35, i / n)) for i in range(n)]
        g1, g2 = S * 1.05, hx('#dff0a8'); parts = [pipe(P, Rr, 14), ball((-.062, -.142, 1.283), (.030, .040, .020), (.12, 0, -.35))]; kd = [(p, i) for i, p in enumerate(P)]
        def cs(p, n_): i = min(kd, key=lambda q: (q[0] - p).length_squared)[1]; w = abs(math.sin(i * .30)); return mix(mix(g1, g1 * .42, ss(.72, .92, w) * ss(-.2, .3, n_.z)), g2, ss(-.25, -.6, n_.z)) * spk(p, .14, 120)
        add(soft(parts, cs, 'ch', vox=.0045, sm=3, n=4600)); 
        for s in (1, -1): q = X((-.062 + s * .017 - .010, -.166, 1.294)); add(soft([pipe(bez([q + X((-.007, .001, 0)), q + X((0, -.003, -.004)), q + X((.007, .001, 0))], 6), .0013, 6)], lambda p, n: ink, 'ch', vox=0, n=200))
        V, F = [], []; seg, rows = 40, 9; c, ax = X((0, .150, 1.150)), X((0, .96, .28)).normalized(); u = X((1, 0, 0)); v = ax.cross(u)
        for i in range(rows + 1): r = .185 * (i / rows); h = .075 * (1 - i / rows) ** 1.15; V += [c + ax * h + (u * math.cos(j / seg * math.tau) + v * math.sin(j / seg * math.tau)) * max(.002, r) for j in range(seg)]; F += [((i - 1) * seg + j, (i - 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg, i * seg + j) for j in range(seg)] if i else []
        o = mesh('hat', V, F); mod(o, 'SOLIDIFY', thickness=.006); st = hx('#d9b46a'); add((done(o, lambda p, n: st * (.62 + .30 * abs(math.sin((p - c).cross(ax).length * 330)) + .22 * abs(math.sin(math.atan2((p - c).dot(v), (p - c).dot(u)) * 40))) * (1 if (p - c).cross(ax).length < .176 else .55), 'ch'), o)[1])
    if k == 'oma': # серьги-ракушки, коралловая заколка, бусы из жемчуга
        co = hx('#ff6a55'); parts = []; q = X((.036, .070, 1.600))
        for a, l, e in ((.2, .075, 1.2), (.9, .055, .9), (-.5, .060, 1.0), (.5, .045, .5), (-.1, .05, .7)): d = X((math.sin(a) * math.cos(e), .10, math.sin(e))).normalized(); P = bez([q, q + d * l * .5 + X((.006, 0, 0)), q + d * l + X((.004, 0, .008))], 6); parts.append(pipe(P, [mix(.0085, .0045, i / (len(P) - 1)) for i in range(len(P))])); parts.append(ball(P[-1], .0062)); t = P[len(P) // 2]; parts.append(pipe([t, t + X((d.z, 0, -d.x)) * l * .35], [.0055, .0036])); parts.append(ball(t + X((d.z, 0, -d.x)) * l * .35, .0046))
        add(soft(parts, lambda p, n: co * (.85 + .35 * ss(1.60, 1.68, p.z)) * spk(p, .1, 200), 'hd', vox=.0024, sm=2, n=1800))
        for s in (1, -1):
            V, F = [], []; seg, rows = 28, 7; c = X((s * .090, -.012, 1.392))
            for i in range(rows + 1):
                for j in range(seg + 1): a = (j / seg - .5) * 2.5; r = .046 * (i / rows) * (1 - .10 * abs(a) + .035 * abs(math.sin(a * 5.6))); V.append(c + X((s * (.010 * math.sin(i / rows * 3.0) + .0022 * math.cos(a * 11.2)), math.sin(a) * r, -math.cos(a) * r)))
                if i: F += [((i - 1) * (seg + 1) + j, (i - 1) * (seg + 1) + j + 1, i * (seg + 1) + j + 1, i * (seg + 1) + j) for j in range(seg)]
            o = mesh('sh', V, F); mod(o, 'SOLIDIFY', thickness=.0025); add((done(o, lambda p, n: mix(hx('#ffb9a3'), X((.95, .86, .78)), abs(math.sin((p - c).length * 210))) * (.8 + .3 * abs(math.sin(math.atan2(p.y - c.y, c.z - p.z) * 5.6))), 'hd'), o)[1])
        for i in range(30): a = i / 30 * math.tau; add(soft([ball((math.sin(a) * .088, .004 - math.cos(a) * .096, 1.258 - .040 * ss(.2, 1, math.cos(a))), .0078)], lambda p, n: X((.92, .86, .80)) * (.85 + .2 * n.z), 'ch', vox=0, n=90))
    if k == 'tik': # маска для ныряния на лбу, трубка, надувные нарукавники
        V, F = [], []; 
        def ring(cf, r, seg=44, m=10, sq=1.): return [cf(i / seg * math.tau) for i in range(seg + 1)]
        fr = lambda a, k=1.: X((math.copysign(abs(math.cos(a)) ** .72, math.cos(a)) * .062 * k, -.128 + .030 * (math.cos(a) ** 2) * k, 1.545 + math.copysign(abs(math.sin(a)) ** .8, math.sin(a)) * .031 * k)); add(soft([pipe(ring(fr, 1), .0085, 10)], lambda p, n: hx('#ff7a2f') * spk(p, .05), 'hd', vox=0, n=1100))
        n, rr = 28, 6; V = [fr(j / n * math.tau, max(.02, i / rr)) + X((0, -.004 * (1 - (i / rr) ** 2), 0)) for i in range(rr + 1) for j in range(n)]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(rr) for j in range(n)]; o = mesh('gl', V, F); add((done(o, lambda p, n: mix(hx('#9fe8ff'), hx('#1c6fa8'), ss(-.02, .035, p.z - 1.545 + p.x * .5)) + X((.5, .5, .5)) * (abs(p.x + p.z - 1.525) < .007), 'hd'), o)[1])
        add(soft([pipe([X((math.sin(a) * .094, .006 - math.cos(a) * .104, 1.540 + .012 * math.cos(a))) for a in [math.pi * (.36 + 1.28 * i / 40) for i in range(41)]], .0065, 8)], lambda p, n: hx('#23303f'), 'hd', vox=0, n=900)); add(soft([pipe(bez([(.104, -.070, 1.44), (.110, -.030, 1.50), (.112, .0, 1.60), (.108, .010, 1.70)], 8), .0085, 12), ball((.108, .010, 1.70), .0105)], lambda p, n: hx('#ffd23f') if p.z < 1.665 else hx('#ff7a2f'), 'hd', vox=0, n=900))
        for s in (1, -1):
            ax = X((.8 * s, 0, -.6)); o_ = X((s * .166, 0, 1.235)); u, v = X((0, 1, 0)), ax.cross(X((0, 1, 0))); b = {1: 'uaF', -1: 'uaB'}[s]
            for t, r, cc in ((.150, .025, hx('#ffd23f')), (.196, .025, hx('#ff7a2f'))): add(soft([pipe([o_ + ax * t + (u * math.cos(a) + v * math.sin(a)) * .060 for a in [i / 36 * math.tau for i in range(37)]], r, 14)], (lambda cc: lambda p, n: cc * (1 + .10 * n.z))(cc), b, vox=0, n=1500))
    if k == 'ray': # плащ-скат: крылья лежат на плечах, хвост тянется по спине
        V, F = [], []; nu, nv = 44, 14
        for i in range(nu + 1):
            u = i / nu * 2 - 1; au = abs(u); sg = 1 if u > 0 else -1
            for j in range(nv + 1): v = j / nv; ch_ = .33 * (1 - au ** 1.7) + .03; x = u * .345; back = mix(-.045 - .045 * math.exp(-((au - .42) / .2) ** 2), .125, ss(0, .42, v)) * (1 - .25 * au) + .030 * v; z = 1.305 - .055 * au - .20 * au ** 2.2 + .035 * math.sin(v * 3.1) * (1 - au) - ch_ * max(0, v - .22) * 1.25 - .012 * math.cos(u * 14) * v; V.append(X((x, back, z)))
            if i: F += [((i - 1) * (nv + 1) + j, i * (nv + 1) + j, i * (nv + 1) + j + 1, (i - 1) * (nv + 1) + j + 1) for j in range(nv)]
        o = mesh('cape', V, F); mod(o, 'SOLIDIFY', thickness=.009, offset=0); mod(o, 'SUBSURF', levels=1); w_ = lambda p: (lambda q: {'ch': 1 - q, ('uaF' if p.x > 0 else 'uaB'): q})(.55 * ss(.17, .33, abs(p.x))); top = hx('#1b2350'); spots = [(X((R.uniform(-.27, .27), 0, R.uniform(1.02, 1.27))), R.uniform(.006, .017)) for _ in range(26)]
        add((done(o, lambda p, n: (S2 * .9 if any((X((p.x, 0, p.z)) - c).length < r for c, r in spots) and n.y > .15 else mix(top, X((.80, .86, .92)), ss(.05, -.4, n.y) * ss(1.27, 1.22, p.z))) * spk(p, .08), 'ch', w_), o)[1])
        P = bez([(0, .150, .985), (.010, .185, .86), (-.020, .215, .70), (.015, .235, .54)], 10); add(soft([pipe(P, [mix(.016, .002, i / (len(P) - 1)) for i in range(len(P))], 10)], lambda p, n: top, 'pel', vox=0, n=700, wts=lambda p: {'ch': ss(.84, 1.0, p.z), 'pel': 1 - ss(.84, 1.0, p.z)}))
        for s in (1, -1): P = bez([(s * .050, -.070, 1.275), (s * .078, -.094, 1.325), (s * .096, -.085, 1.375), (s * .092, -.070, 1.415)], 7); add(soft([pipe(P, [mix(.022, .005, (i / (len(P) - 1)) ** 1.4) for i in range(len(P))], 12)], lambda p, n: mix(top, S2, ss(1.375, 1.41, p.z)), 'ch', vox=0, n=700)); add(soft([ball((s * .098, -.066, 1.300), .0085)], lambda p, n: ink if n.y > -.75 else S2, 'ch', vox=0, n=160))
    if k == 'fisher': # зюйдвестка
        V, F = [], []; seg, rows = 48, 14; Y_ = hx('#f2b632')
        for i in range(rows + 1):
            for j in range(seg):
                a = j / seg * math.tau; d = X((math.sin(a), -math.cos(a), 0)); q = i / rows
                if q < .62: t = q / .62 * 1.50; r = X((.092, .108, 0)); V.append(X((d.x * math.sin(t) * .093, .010 + d.y * math.sin(t) * .110, 1.530 + math.cos(t) * .108)))
                else: t = (q - .62) / .38; L = .040 + .055 * ss(-.2, .9, d.y); V.append(X((d.x * (.093 + L * t), .010 + d.y * (.110 + L * t), 1.538 - .010 * t - .055 * t * ss(-.1, 1, d.y) + .010 * math.sin(a * 3) * t + .012 * t * ss(-.5, -1, d.y))))
            if i: F += [((i - 1) * seg + j, i * seg + j, i * seg + (j + 1) % seg, (i - 1) * seg + (j + 1) % seg) for j in range(seg)]
        o = mesh('sou', V, F); weld_ = bmesh.new(); weld_.from_mesh(o.data); bmesh.ops.remove_doubles(weld_, verts=weld_.verts, dist=.0008); weld_.to_mesh(o.data); weld_.free(); mod(o, 'SOLIDIFY', thickness=.006); add((done(o, lambda p, n: Y_ * (.80 + .22 * max(0, n.z)) * (1 if abs(abs(math.sin(math.atan2(p.x, -p.y) * 3)) - 0) > .05 or p.z < 1.55 else .72) * spk(p, .06), 'hd'), o)[1])
    for o in out:
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
        for u in o.data.uv_layers: u.name = 'UVMap'
    only(*out); bpy.context.view_layer.objects.active = out[0]
    if len(out) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = 'toy'; o.data.materials.clear(); o.data.materials.append(mat('toy_m', rough=.62, vcol=True)); print('вещи', k, tris(o), flush=True); return o
