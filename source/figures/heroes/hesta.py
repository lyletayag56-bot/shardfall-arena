"""Hesta, the Brazen Herald: a tall broad woman in beaten bronze over teal, a crest of red feathers behind a high knot of hair, a kilt of bronze-shod straps."""
from kit import *

SAY = 'a strong tall bronze warrior woman: dark hair in a high top knot with a bronze ring and a fan of red feathers, proud semi-realistic tanned face with amber eyes and red war paint, shining engraved bronze breastplate and round layered bronze shoulder plates with bright edges, teal cloth tunic and long teal sash, a red cape on one shoulder, skirt of leather straps with bronze plates, big bronze belt with a sun face, bronze greaves and bracers'
BACK = 'a strong tall bronze warrior woman: dark hair in a high top knot with a bronze ring and a fan of red feathers, engraved bronze shoulder plates, a rust red cape with golden border in soft folds, skirt of leather straps with bronze plates over teal cloth, bronze greaves'


def make():
    f = person('hesta', 'f', 'strong', 2.04, (1, 1)); anime.head(f, jaw=1.03, eye=.96); s, P, J, ny, hy, x, g = marks(f); BZ, HI = 'metal', 'trim+0.25'; M_ = dict(wa='metal', wb='gold')
    show(f, arms=(.3, 3.2), chest=.80, legs_=(.4, 1.2)); anime.eyes(f, '#c98a2c', tilt=.14, open_=.95); anime.brows(f, 'hair', tilt=.35, thick=1.3); anime.mouth(f, .038, smile=.4, lip='#a8503a')
    for k in (1, -1): anime.patch(f, f.head, lambda X, Y: np.minimum(.011 - np.abs(Y - .27), np.minimum(X - .10, .21 - X)), .08, .23, .24, .30, 10, 5, .0022, '#b0382a', side=k)
    cut(f, torso(f, -.1, .96, .25), .010, 9, 'body', 'trim', 'cloth', 'gold', trim=.016, fold=.005); breast(f, BZ, HI, .14, .88, .0, .026, .008, (.76, .06), trim=.014, motif=('leaf', .022, .040, 1.8)); collar(f, .060, .55, .020, BZ, HI, back=1.0, front=.7, wa='metal', trim=.010)
    for i, r in enumerate((.050, .030)): tor(f, [0, ny - .21, .150 + .010 * i], r, .007, ['spine'], HI, 'gold', up=(0, .1, 1))
    ball(f, [0, ny - .21, .152], .022, 'spine', 'glow', 'gold', 10, sz=.6)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; pauldron(f, sd, 1.38, 3, BZ, HI, 'metal', 'gold', .022, trimw=.013, step=.058, motif=('wave', .018, .022, 2.2)); bracer(f, sd, BZ, HI, .08, .95, .016, .022, .08); cuff(f, 'arm' + S, .70, .78, .010, HI, None, 'gold', rows=3); c = P['arm' + S] + f.body.R['arm' + S] @ np.array([sd * .125, .035, .045]); tor(f, c, .036, .008, ['arm' + S], HI, 'gold', up=f.body.R['arm' + S] @ np.array([sd * .8, .3, .5])); ball(f, c, .018, 'arm' + S, 'glow', 'gold', 8, sz=.7)
    band(f, hy + .080, .095, .034, BZ, 'metal', HI, 'gold', trim=.010); ball(f, [0, hy + .080, g(hy + .08, 0) + .036], .060, 'hips', HI, 'gold', 14, sz=.35)
    for i in range(10): a = i / 10 * 6.283; at = np.array([np.sin(a) * .056, hy + .08 + np.cos(a) * .056, g(hy + .08, 0) + .040]); cord(f, [at, at + [np.sin(a) * .030, np.cos(a) * .030, -.006]], .009, 'hips', HI, 'gold', 5, 4, flat=.4, taper=lambda t: 1 - .9 * t)
    skirt(f, hy + .05, hy - .34, flare=.075, off=.016, fold=.014, nf=12, a='body', b='trim', wb='gold', trim=.018, legw=.66, seed=3, motif=('key', .028, .036, 1.6))
    skirt(f, hy + .06, lambda A: hy - .29 - .03 * np.cos(A * 9), flare=.10, off=.028, fold=0, nf=1, cols=120, a='pants+0.12', b=BZ, wa='leather', wb='metal', trim=.012, legw=.68, stitch=0, cutf=lambda A, d: .42 - np.abs(((A / (2 * np.pi) * 13) % 1) - .5), motif=('dia', .030, .050, 1.0))
    tabard(f, 'tabF', 1, .072, .56, 'body', 'trim', .025, hem='tail', trim=.014, motif=('wave', .020, .032, 2.2), off=.05); cape(f, 'cape', 'trim', ny - .03, .30, 1.45, 'cape-0.35', .20, .060, .034, 6, trim=.020, motif=('wave', .030, .036, 2.4))
    boots(f, .50, 'boot', .012, trim=.010, b='trim', wb='gold', toe=.3, heel=.016); [greave(f, sd, BZ, HI, .10, .95, .020, 122, .07, .011) for sd in (1, -1)]
    # ---- the knot, the ring, the fan of feathers behind it
    ln = dict(hi=-.05, side=.05); haircap(f, 'hair', .010, **ln); S = scalp(f); kn = np.array([0, S.top + .030, S.c[2] - .035]); R = roots(f, 4, 30, seed=2, u0=.0, u1=.60, **ln); comb(f, R, lambda p, r, t: norm(kn - p) + np.array([0, .35 * (1 - t), 0]), np.linalg.norm(R - kn, axis=1) * 1.08, .024, 9, lambda t: .010 + .008 * np.sin(t * 3.1), 0, seed=5, jit=.02, vary=.05)
    tor(f, kn + [0, .004, 0], .046, .014, ['head'], 'trim', 'gold', up=(0, 1, -.2)); bun(f, kn + [0, .062, -.006], .062, seed=4, sy=1.05)
    for i in range(11): a = (i / 10 * 2 - 1) * 1.25; d = np.array([np.sin(a) * .95, np.cos(a), -.42]); at = kn + [0, .010, -.045]; l = .27 - .05 * abs(a); f.add(lock(f, curve([at, at + d * l * .5 + [0, .01, 0], at + d * l + [0, -.02, -.03]], 8), .052, .14, 'plume' if i % 2 else 'plume-0.2', None, up=[0, .3, 1], W=f.w('head', n=8), seed=i, prof=lambda t: np.interp(t, [0, .3, .75, .95, 1], [.3, .8, 1.0, .75, .2])))
    fringe(f, 'hair', .06, 9, .020, spread=.5, wide=.7, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .04 - .02 * i, S.c[2] + .030])[1]] for i in range(2)]); comb(f, R, lambda p, r, t: np.array([k * .15, -1.0, .15]), .17, .022, 8, .012, .2, seed=8 + k, jit=.03)
    return f
