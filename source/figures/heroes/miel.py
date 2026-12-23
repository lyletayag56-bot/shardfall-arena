"""Miel, the Amber Hivekeeper: a broad straw hat banded in honeycomb with a veil behind, a cream coat over amber, quilted like a hive, big gloves."""
from kit import *

SAY = 'a cheerful beekeeper heroine: wide straw hat with a golden honeycomb band and a translucent white veil behind, long dark brown hair, sweet semi-realistic face with amber eyes and a smile, cream white keeper coat with golden honeycomb embroidery, puffed sleeves, amber orange corset with honey drops, big glowing amber gem, long brown leather gloves, a golden honeycomb patterned apron skirt in layers like a beehive, belt with honey jars, brown boots'
BACK = 'a beekeeper heroine: wide straw hat with a golden honeycomb band and a translucent white veil falling down the back, cream white keeper coat with golden honeycomb embroidery, a big amber bow at the back, layered skirt like a beehive, long brown leather gloves, brown boots'


def make():
    f = person('miel', 'f', 'slight', 1.93, (1, .2), cup=.36); anime.head(f, eye=1.06); s, P, J, ny, hy, x, g = marks(f); V = s.V; GD = 'trim'
    show(f, arms=(.9, 3.2), chest=.86); anime.eyes(f, '#c9822a', tilt=.02, open_=1.05, round_=.5); anime.brows(f, 'hair-0.2', tilt=-.05); anime.mouth(f, .036, smile=1.0)
    def comb_(z): u, v = z.ang * 1.6, z.P[:, 1] * 11; q = np.minimum(np.abs(((u + (np.floor(v) % 2) * .5) % 1) - .5), np.abs((v % 1) - .5)); z.G = np.maximum(z.G, PT.sm(.07, .03, q))
    cut(f, torso(f, -.05, .97, .2), .011, 8, 'body', GD, 'cloth', 'gold', trim=.010, fold=.004); cut(f, AND(torso(f, .02, .66, .0), .175 - np.maximum(x - .03, 0) * .2 - 0 * x), .020, 12, GD, 'band', 'leather', 'leather', trim=.010, stitch=0, extra=comb_)
    collar(f, .075, .42, .020, 'body', GD, back=1.0, front=.75, trim=.010, line='trim'); gem(f, [0, ny - .15, .135], .030, 'spine', (0, .15, 1), 'glow', GD, tall=1.25)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cut(f, sleeves(f, -.05, .88, sd), lambda k: .012 + .036 * bump(.45, .32, k.arm), 10, 'body', GD, 'cloth', 'gold', trim=.018, fold=.008, ff=14); cut(f, sleeves(f, 1.05, 3.2, sd), .010, 5, 'cape', None, 'leather', keep=.45); cuff(f, 'fore' + S, -.02, .16, .026, 'cape-0.1', GD, 'leather', 'gold', flare=(.016, 0), trim=.010); cuff(f, 'fore' + S, .60, .68, .018, GD, None, 'gold', rows=3)
    # ---- the skirt: hoops of it one under another, as a skep is wound
    for i in reversed(range(4)): y = hy + .05 - i * .112; skirt(f, y, y - .135, flare=.050 + .034 * i, off=.018 + .034 * i, fold=.008, nf=12, rows=6, cols=64, a='body' if i % 2 else 'straw', b=GD, wa='cloth', wb='gold', trim=.014, legw=.30 + .12 * i, seed=i + 2, line='cape-0.2', extra=None if i % 2 else comb_)
    band(f, hy + .078, .062, .026, 'cape-0.15', 'leather', GD, 'gold', trim=.008); gem(f, [0, hy + .078, g(hy + .08, 0) + .030], .028, 'hips', a='glow')
    for a in (.75, 1.05, -.85): r = g(hy, a) + .062; c = np.array([np.sin(a) * r, hy + .010, np.cos(a) * r]); ball(f, c, .032, 'hips', 'glow', 'crystal', 10, sy=1.15, paint='crystal', glow=.55); cord(f, [c + [0, .028, 0], c + [0, .046, 0]], .020, 'hips', '#8a6a44', 'wood', 8, 3, taper=lambda t: 1)
    g0 = -girth(f)(hy + .10, np.pi)
    for k in (1, -1): sheetq(f, [[k * .012, hy + .14, g0 - .035], [k * .15, hy + .20, g0 - .040], [k * .16, hy + .05, g0 - .050], [k * .012, hy + .06, g0 - .035]][::k], ['hips'], GD, 'band', 'silk', 'cloth', bulge=.03 * -k * k, trim=.007); sheetq(f, [[k * .005, hy + .09, g0 - .030], [k * .07, hy + .09, g0 - .030], [k * .12, hy - .34, g0 - .20], [k * .03, hy - .30, g0 - .20]][::k], ['hips'], GD, 'band', 'silk', 'cloth', trim=.007, n=(8, 4))
    ball(f, [0, hy + .10, g0 - .045], .030, 'hips', 'band', 'cloth', sx=.8, sy=1.2, sz=.7)
    boots(f, .92, 'boot', .013, trim=.010, b=GD, wb='gold', toe=.4, heel=.022); [cuff(f, 'shin' + S, .12, .24, .024, 'cape', GD, 'leather', 'gold', flare=(.010, 0), trim=.008) for S in 'LR']
    # ---- hair, the hat, the veil
    ln = dict(hi=-.05, side=.05); haircap(f, 'hair', .010, **ln); S = scalp(f); mane(f, 'hair', .34, 5, 22, .034, 5, .02, .10, .10, .026, a0=.55, a1=2 * np.pi - .55, u1=.6, **ln); fringe(f, 'hair', .072, 13, .022, spread=.5, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .05 - .02 * i, S.c[2] + .040 - .012 * i])[1]] for i in range(3)]); comb(f, R, lambda p, r, t: np.array([k * (.25 - .3 * t) + .15 * np.sin(t * 8), -1.0, .20]), .26, .026, 11, lambda t: .012 + .018 * t, .2, seed=8 + k, jit=.04)
    c = np.array([0, S.line(0, **ln) + .038, S.c[2]]); rx, rz = S.half + .030, (S.front - S.back) / 2 + .030; A = np.linspace(-np.pi, np.pi, 41)[:-1]; pr = [(.02, .125), (.45, .122), (.78, .100), (.94, .060), (1.0, .012), (1.05, .004), (1.55, -.006), (2.05, -.030), (2.12, -.040), (2.05, -.044), (1.5, -.018), (1.0, -.006)]
    G = np.array([np.stack([np.sin(A) * rx * r, c[1] + h - (.030 * np.cos(A * 2) * max(0, r - 1)), c[2] + np.cos(A) * rz * r], 1) for r, h in pr]); p = sheet(G, f.w('head', n=G.shape[0] * 40), wrap=True, a='straw', b=GD, wa='cloth', paint='cloth', fold=.002, ff=60); orient(p, c - [0, .02, 0]); hem_dist(p, None); f.add(p)
    hb = np.array([np.stack([np.sin(A) * (rx * r + .008), np.full(40, c[1] + h), c[2] + np.cos(A) * (rz * r + .008)], 1) for r, h in ((.92, .074), (1.0, .046), (1.02, .012))]); p = sheet(hb, f.w('head', n=120), wrap=True, a=GD, b='band', wa='gold', wb='leather', paint='metal', trim=.006, motif=('dia', .012, .024, 1.1)); orient(p, c); hem_dist(p, None); f.add(p); gem(f, [0, c[1] + .036, c[2] + rz + .012], .022, 'head', a='glow', setting=GD)
    f.chain('veil', [0, c[1] - .02, c[2] - rz * 1.7], .54, 'head'); u = np.linspace(0, 1, 13); v = np.linspace(-1.35, 1.35, 27); G = np.array([[[np.sin(np.pi + q) * rx * (1.95 - .25 * t) + .010 * np.sin(q * 9) * t, c[1] - .036 - .55 * t, c[2] + np.cos(np.pi + q) * rz * (1.95 - .25 * t) - .05 * t] for q in v] for t in u]); p = sheet(G, chainw(f, 'veil', G.reshape(-1, 3)), a='#fbf6ea', b=GD, wa='silk', wb='gold', paint='cloth', trim=.010, fold=.004, ff=20); orient(p, c - [0, .3, 0]); hem_dist(p, None); p.at['fl'] = np.repeat(u, 27) * .8; f.add(lining(p)); lip(p, .004, .002); f.add(p)
    return f
