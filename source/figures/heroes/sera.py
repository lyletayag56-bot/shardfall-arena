"""Sera, the Dawn Chorister: copper hair in long waves, a robe of ivory and gold with wide sleeves, a stole, small white wings, a ring of light over her head."""
from kit import *

SAY = 'a holy angelic priestess: long wavy copper red hair, gentle beautiful semi-realistic face with golden eyes, ivory white long robe dress with rich golden embroidery and a golden high collar, golden breastplate with a sun emblem, a white and gold stole hanging in front, very wide bell sleeves with golden lining, two small white feathered wings on her back, golden belt with a sun gem, white shoes'
BACK = 'a holy angelic priestess: long wavy copper red hair falling down the back, two small white feathered wings, an ivory white long robe dress with rich golden embroidery on the hem in soft folds, very wide bell sleeves with golden lining, golden shoulder pieces'


def make():
    f = person('sera', 'f', 'slight', 1.94, (.15, 1), cup=.36); anime.head(f, eye=1.05); s, P, J, ny, hy, x, g = marks(f); V = s.V; GD = 'trim'
    show(f, arms=(1.2, 3.2), chest=.86); anime.eyes(f, '#d39a2c', tilt=.06, open_=1.05); anime.brows(f, 'hair-0.3', tilt=-.05); anime.mouth(f, .032, smile=.7, lip='#d9806a')
    cut(f, torso(f, -.05, .97, .2), .010, 8, 'body', GD, 'silk', 'gold', trim=.010, fold=.004); breast(f, GD, 'trim+0.35', .04, .92, .04, .020, .004, (.80, .10), trim=.008, wa='gold', motif=('leaf', .014, .044, 1.9)); gem(f, [0, ny - .17, .148], .030, 'spine', (0, .1, 1), 'glow', GD)
    for i in range(8): a = i / 8 * 6.283; at = np.array([np.sin(a) * .045, ny - .17 + np.cos(a) * .045, .148]); cord(f, [at, at + [np.sin(a) * .035, np.cos(a) * .035, -.004]], .008, 'spine', GD, 'gold', 5, 4, flat=.4, taper=lambda t: 1 - .9 * t)
    collar(f, .115, .50, .030, 'body', GD, back=1.0, front=.55, point=.02, line='trim-0.1', trim=.014)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cut(f, sleeves(f, -.1, .75, sd), .012, 6, 'body', None, 'silk', fold=.005); pauldron(f, sd, .92, 2, GD, 'trim+0.35', 'gold', 'gold', .014, trimw=.008, point=.03)
        q = cuff(f, 'fore' + S, -.35, .72, .016, 'body', GD, 'silk', 'gold', flare=(0, .095), rows=9, n=30, trim=.022, cut1=lambda A: .34 * np.cos(A - np.pi * .5) ** 2 * (np.sin(A) < 0) + .06, fold=.006, motif=('leaf', .032, .045, 2.4)); f.add(lining(q, .006, GD)); cuff(f, 'fore' + S, .78, .92, .008, GD, 'trim+0.3', 'gold', 'gold', trim=.006)
    skirt(f, hy + .06, .05, flare=.20, off=.012, fold=.022, nf=11, rows=16, cols=64, a='body', b=GD, wa='silk', wb='gold', trim=.024, motif=('leaf', .036, .060, 2.6), legw=.5, seed=3, line='body-0.35')
    cf = lambda A, d: np.where(np.abs(A) < 2.0, np.abs(A) - (.35 + .5 * d), 1.0); skirt(f, hy + .075, lambda A: .26 + .10 * np.cos(A), flare=.21, off=.024, fold=.020, nf=8, rows=14, cols=60, a='cape', b=GD, wa='silk', wb='gold', line='cape-0.35', cutf=cf, trim=.020, back=.10, legw=.45, seed=6)
    band(f, hy + .085, .065, .024, GD, 'gold', 'trim+0.35', 'gold', trim=.007, dy=lambda A: -.03 * np.cos(A / 2) ** 8); gem(f, [0, hy + .058, g(hy + .07, 0) + .030], .028, 'hips', a='glow')
    tabard(f, 'tabF', 1, .062, .78, 'body', GD, .022, hem='point', trim=.014, motif=('dia', .024, .042, 1.4), off=.04)
    # ---- wings: three rows of feathers to a side
    for k in (1, -1):
        B = np.array([k * .055, ny - .12, -.13])
        for row, (n, l, w, o) in enumerate(((7, .40, .050, 0), (6, .27, .044, .012), (5, .17, .038, .022))):
            for i in range(n): t = i / (n - 1); a = np.radians(28 + 92 * t); d = np.array([k * np.sin(a) * .96, np.cos(a) * .9 + .18, -.30]); at = B + np.array([k * .17 * t ** .7, .16 * np.sin(t * 2.2) * .9, -.03]) * 1.0; L_ = l * (1 - .30 * t) * (1.0 if row else 1.1); f.add(lock(f, curve([at + [0, 0, -o], at + d * L_ * .55 + [0, .02, -o], at + d * L_ + [0, -.04, -o]], 8), w, .16, '#ffffff' if row < 2 else '#f1e8d2', None, up=[0, .3, 1], W=f.w('spine', n=8), seed=i + row * 9, prof=lambda t: np.interp(t, [0, .15, .7, .92, 1], [.35, .85, 1.0, .7, .1])))
    boots(f, .35, 'body', .010, trim=.008, b=GD, wb='gold', toe=.8, heel=.03)
    ln = dict(hi=0, side=.05); haircap(f, 'hair-0.1', .010, **ln); S = scalp(f); f.chain('wtail', [0, ny + .06, S.back - .02], .52, 'head')
    R = roots(f, 6, 23, .5, 2 * np.pi - .5, 4, .02, .92, **ln); an = np.abs(np.abs(S.ang(R)) - np.pi); comb(f, R, lambda p, r, t: np.array([np.sign(r[0] + 1e-4) * (.40 - .5 * t) + .34 * np.sin(t * 11 + r[2] * 30), -1.0 - .3 * t, -.5 * (1 - t) * (r[2] < S.c[2] + .02) - .10]), .47 - .10 * np.clip(an, 0, 2) / 2, .036, 14, lambda t: .014 + .034 * t, .35, seed=7, jit=.05, weights=lambda P_: np.where((P_[:, 1] < ny + .05)[:, None], chainw(f, 'wtail', P_), f.w('head', n=len(P_))))
    fringe(f, 'hair', .12, 13, .024, part=-.015, seed=4, spread=.75, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .06 - .02 * i, S.c[2] + .040 - .012 * i])[1]] for i in range(4)]); comb(f, R, lambda p, r, t: np.array([k * (.30 - .35 * t) + .3 * np.sin(t * 9), -1.0, .28 - .1 * t]), .38, .028, 13, lambda t: .012 + .026 * t, .2, seed=8 + k, jit=.04)
    cy = S.line(0, **ln) + .034; A = np.linspace(-np.pi, np.pi, 37); cord(f, [[np.sin(a) * (S.half + .024), cy + .014 - .020 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .024)] for a in A], .008, 'head', GD, 'gold', steps=40, taper=lambda t: 1.0); gem(f, [0, cy - .004, S.front + .028], .015, 'head', a='glow', setting=GD); return f
