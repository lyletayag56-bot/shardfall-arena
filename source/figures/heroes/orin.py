"""Orin, the Ironleaf Warden: a ranger of the deep wood in dark leather, leaves of beaten copper laid over his shoulders and thighs, a wreath with twigs like
antlers, a green cloak."""
from kit import *

SAY = 'a forest ranger warrior: tousled brown hair, wreath of copper leaves with small antler twigs, handsome semi-realistic face with green glowing war paint and green eyes, dark brown leather armour, overlapping leaf-shaped plates of beaten copper on the shoulders and thighs with engraved veins and bright edges, deep green cloak and scarf, belts with green glowing potion bottles, dark green trousers, leather bracers with copper leaves, tall laced leather boots'
BACK = 'a forest ranger warrior: tousled brown hair with a wreath of copper leaves and small antler twigs, a deep green cloak with leaf embroidery along the hem in soft folds, overlapping leaf-shaped copper plates on the shoulders, tall laced leather boots'


def leafp(f, at, d, u, l, w, bone, a='trim', b='trim+0.3', cup=.25, n=7):
    """a leaf of metal: from `at` along d, l long, w across, its face turned to u"""
    d = norm(np.asarray(d, float)); u = norm(np.asarray(u, float) - d * (np.asarray(u, float) @ d)); r = np.cross(d, u); t = np.linspace(0, 1, n + 2); v = np.linspace(-1, 1, 7); wd = lambda q: w * np.sin(np.pi * np.clip(q, 0, 1) ** .75) ** .8 * (1 - .15 * q) + .002
    G = np.array([[np.asarray(at) + d * l * q + r * wd(q) * k + u * (l * .16 * np.sin(q * 2.6) - cup * abs(k) * wd(q) - l * .10 * q * q) for k in v] for q in t]); W = f.near(G.reshape(-1, 3)) if bone is None else f.w(*(bone if isinstance(bone, list) else [bone]), n=len(t) * 7); p = sheet(G, W, a=a, b=b, wa='metal', wb='gold', paint='metal', trim=.005); orient(p, np.asarray(at) - u * .2 + d * l * .5); hem_dist(p, None); f.add(lining(p, .004, dark=-.4)); lip(p, .005, .002); return f.add(p)


def make():
    f = person('orin', 'm', 'lean', 2.06, (.4, 1), muscle=.60); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V; LE = 'body+0.10'
    show(f, arms=(1.75, 3.2), chest=.86); anime.eyes(f, '#6fae3a', tilt=.10, open_=.88); anime.brows(f, 'hair-0.2', tilt=.35, thick=1.4); anime.mouth(f, .040, smile=.25)
    for k in (1, -1): anime.patch(f, f.head, lambda X, Y: np.minimum(.012 - np.abs(Y - .285 - (X - .15) * .25), np.minimum(X - .09, .22 - X)), .06, .25, .20, .36, 14, 9, .0022, 'glow', side=k, glow=.6)
    cut(f, torso(f, -.1, .97, .2), .010, 8, LE, 'trim-0.2', 'leather', 'leather', trim=.012); cut(f, sleeves(f, -.1, 1.9), .008, 6, 'cape-0.15', None, 'cloth', fold=.005); cut(f, legs(f, -1, 1.2, 0, .06), .008, 7, 'pants', None, 'cloth', fold=.005)
    cut(f, AND(torso(f, .28, .90, .0), np.where(V[:, 2] > 0, .135 - x + .10 * s.up, 1)), .022, 10, 'body', 'trim', 'leather', 'gold', trim=.010, motif=('leaf', .022, .036, 2.2)); 
    for i, (k, y, w) in enumerate(((0, -.17, .055), (1, -.20, .045), (-1, -.20, .045))): leafp(f, [k * .055, ny + y + .06, .135], [k * .35, -1, .10], [0, .1, 1], .17, w, 'spine')
    # ---- leaves of copper over his shoulders: three rows, the left the greater
    for sd, K in ((1, 1.25), (-1, .95)):
        S = 'L' if sd > 0 else 'R'; R = f.body.R['arm' + S]; C = P['arm' + S]; X, Y, Z = R[:, 0] * sd, R[:, 1], R[:, 2]; pauldron(f, sd, .95 * K, 1, 'trim-0.25', 'trim', 'metal', 'gold', .014, trimw=.008)
        for row, (n, h, o, l, w) in enumerate(((5, -.10, .080, .17, .050), (4, -.03, .105, .16, .052), (3, .045, .095, .15, .050))):
            for i in range(n): a = ((i + .5) / n * 2 - 1) * 1.35; D = np.cos(a) * X + np.sin(a) * Z; leafp(f, C + Y * h * K + D * o * K, D * (.55 + .25 * row) - Y * (1.0 - .32 * row), D + Y * .5, l * K, w * K, [('arm' + S, .85), ('spine', .15)], 'trim' if (i + row) % 2 else 'trim-0.18')
        bracer(f, sd, LE, 'trim', .10, .95, .014, .018, .05, wa='leather'); leafp(f, limb(f, 'fore' + S).at(.80, .3, .020), f.body.R['fore' + S][:, 1], limb(f, 'fore' + S).at(.5, .3, .2) - limb(f, 'fore' + S).at(.5, .3, .0), .24, .036, 'fore' + S); glove(f, sd, 'boot', 1.86)
    # ---- belts, bottles, leaves over the thighs
    band(f, hy + .075, .070, .030, 'body-0.25', 'leather', 'trim', 'gold', trim=.008); band(f, hy + .02, .036, .036, 'body-0.35', 'leather', tilt=-.030); gem(f, [0, hy + .075, g(hy + .07, 0) + .034], .026, 'hips', a='glow')
    skirt(f, hy + .05, hy - .26, flare=.055, off=.018, fold=.010, nf=9, a='cape', b='trim-0.2', wb='cloth', trim=.012, legw=.7, line='cape-0.4')
    for i in range(7): a = (i / 6 * 2 - 1) * 1.95; r = g(hy, a) + .034; at = [np.sin(a) * r, hy + .045, np.cos(a) * r]; leafp(f, at, [np.sin(a) * .32, -1, np.cos(a) * .32], [np.sin(a), .2, np.cos(a)], .29 if i % 2 else .24, .056, [('hips', .55), ('legL' if np.sin(a) > 0 else 'legR', .45)], 'trim' if i % 2 else 'trim-0.2')
    for a in (.95, 1.25, -1.1): r = g(hy - .02, a) + .060; c = np.array([np.sin(a) * r, hy - .045, np.cos(a) * r]); ball(f, c, .030, 'hips', 'glow', 'crystal', 10, sy=1.1, paint='crystal', glow=.6); cord(f, [c + [0, .026, 0], c + [0, .056, 0]], .012, 'hips', '#8a6a44', 'wood', 7, 3, taper=lambda t: 1)
    boots(f, .95, 'boot', .014, trim=.012, b='trim', wb='gold', toe=.4, heel=.02)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; leafp(f, limb(f, 'shin' + S).at(.42, 1.57, .022), f.body.R['shin' + S][:, 1], [0, 0, 1], .24, .050, 'shin' + S)
        for t in (.50, .68): cuff(f, 'shin' + S, t, t + .05, .020, 'body-0.2', None, 'leather', rows=3)
    # ---- the cloak and its cowl
    cape(f, 'cape', 'trim-0.1', ny - .02, .24, 1.55, 'cape-0.4', .18, .050, .032, 6, trim=.014, motif=('leaf', .022, .045, 2.4), hem=lambda A: .05 * np.abs(np.sin(A * 6)))
    nz = J['neck01'][2]
    for i, (y, R_, r) in enumerate([(-.045, .125, .042), (-.005, .108, .038)]):
        A = np.linspace(0, 2 * np.pi, 34) + np.pi; pth = np.stack([np.sin(A) * R_ * 1.08, ny + y + .012 * np.sin(A * 2 + i) - .035 * np.cos(A), nz + .008 + np.cos(A) * R_], 1); p = tube(pth, r * (1 + .13 * np.sin(A * 3 + i * 2)), 12, f.w(('spine', .85), ('head', .15), n=34), cap=False, flat=.86, a='cape+0.05', wa='cloth', paint='cloth', fold=.007, ff=20, stretch=.6, seed=i + 2); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 33).round().astype(int)])).sum() > 0 else p.flip())
    # ---- hair, the wreath with its twigs
    ln = dict(hi=0, side=.1); haircap(f, 'hair-0.1', .010, **ln); S = scalp(f); mane(f, 'hair', .125, 6, 19, .030, 5, .35, .35, 0, .026, jit=.10, **ln); swept(f, 'hair', .6, .10, 9, .024, 4, **ln)
    cy = S.line(0, **ln) + .030
    for i in range(18): a = (i + .5) / 18 * 2 * np.pi; at = np.array([np.sin(a) * (S.half + .034), cy + .010 - .022 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .034)]); leafp(f, at, [np.cos(a) * (1 if a < np.pi else -1), .55, -np.sin(a) * (1 if a < np.pi else -1)], [np.sin(a), .3, np.cos(a)], .085, .022, 'head', 'trim' if i % 2 else 'trim-0.2', n=5)
    for k in (1, -1):
        B = np.array([k * (S.half + .010), cy + .040, S.c[2] + .03]); cord(f, [B, B + [k * .05, .08, .01], B + [k * .10, .19, -.02]], .012, 'head', '#6b4a2e', 'wood', 6, 9, taper=lambda t: 1 - .85 * t)
        for t, d in ((.45, (.09, .05, .05)), (.72, (.01, .09, .03))): q = B + np.array([k * .05 * t * 1.8, .19 * t, 0]); cord(f, [q, q + np.array([k * d[0], d[1], d[2]])], .008, 'head', '#6b4a2e', 'wood', 5, 5, taper=lambda t: 1 - .85 * t)
    return f
