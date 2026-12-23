"""Kaela, the Crimson Duelist: a red coat cut for fighting over a black corset, plate on one shoulder, tall red boots shod with black
steel, a long crimson tail of hair in a gold ring."""
from kit import *

SAY = 'crimson red long coat open at the front with ivory and gold edges, black leather corset with gold filigree, a big layered crimson and gold shoulder plate on her left shoulder and a small one on the right, black steel gauntlets with gold rims, short black pleated skirt with ivory hem, thigh-high crimson boots with black and gold knee and shin plates, long flowing crimson ponytail and side-swept fringe, beautiful fierce semi-realistic face with orange eyes and red lips'
BACK = 'crimson red long coat with two long tails with ivory and gold edges and soft folds, black corset laced with gold, a big layered crimson and gold shoulder plate, black steel gauntlets with gold rims, thigh-high crimson boots with black and gold plates, long flowing crimson ponytail in a gold ring'


def make():
    f = person('kaela', 'f', 'lean', 1.98, (.2, 1), cup=.46); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V
    show(f, arms=(.05, .75), chest=.72, legs_=(.10, .55)); anime.eyes(f, '#e0681f', tilt=.20, open_=.98, wing=1.2); anime.brows(f, 'hair-0.35', tilt=.35); anime.mouth(f, .032, smile=.35, lip='#c8323c')
    neck = np.where(V[:, 2] > 0, x - np.maximum(s.up - .60, 0) * .30, 1.0)
    cut(f, AND(torso(f, -.10, .72, .0)), .010, 9, 'dark', 'trim', 'leather', 'gold', trim=.010, stitch=0, motif=('leaf', .030, .040, 2.2))
    cut(f, AND(torso(f, .10, .93, .22), np.where(V[:, 2] > 0, x - .055 - .10 * np.abs(s.up - .52), 1.0)), .020, 9, 'body', 'ivory', 'cloth', 'cloth', trim=.020, fold=.004)
    collar(f, .105, .62, .040, 'body-0.1', 'ivory', back=1.0, front=.55, point=.03, line='cape', wb='cloth', trim=.014)
    # ---- arms: bare above, black steel below
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cut(f, sleeves(f, .85, 1.95, sd), .008, 6, 'dark', None, 'leather'); bracer(f, sd, 'dark+0.08', 'trim', .06, .95, .016, .030, .10); glove(f, sd, 'dark'); cuff(f, 'fore' + S, .50, .60, .026, 'trim', None, 'gold', rows=3)
        cuff(f, 'arm' + S, .74, .86, .012, 'dark', 'trim', 'leather', 'gold', trim=.006, stitch=0)
    pauldron(f, 1, 1.34, 3, 'body', 'trim', 'metal', 'gold', .022, trimw=.013, point=.040, step=.056); pauldron(f, -1, .96, 1, 'body', 'trim', 'metal', 'gold', .016, trimw=.011, point=.03)
    gem(f, P['armL'] + f.body.R['armL'] @ np.array([.115, .0, .06]), .022, 'armL', (.6, .2, .8), a='glow')
    # ---- the waist, a short skirt, the coat's long tails
    band(f, hy + .070, .060, .026, 'dark', 'leather', 'trim', 'gold', trim=.008); gem(f, [0, hy + .070, g(hy + .07, 0) + .030], .026, 'hips', a='glow', tall=1.2)
    skirt(f, hy + .045, lambda A: hy - .21 - .03 * np.cos(2 * A), flare=.075, off=.010, fold=.005, nf=20, cols=80, rows=8, a='dark', b='ivory', wb='cloth', trim=.016, legw=.6, seed=3)
    f.chain('tails', [0, hy + .05, -.10], .86, 'hips')
    skirt(f, hy + .075, lambda A: hy - .84 + .16 * np.cos(A * 2) + .05 * np.abs(np.sin(A)), .62, 2 * np.pi - .62, .16, .062, .018, 7, 14, 54, 'body', 'ivory', 'cloth', 'cloth', line='cape', trim=.022, cutf=lambda A, d: OR(np.abs(np.pi - A) - .06 - .26 * np.maximum(d - .25, 0), .22 - d), back=.12, legw=.55, seed=5)
    for k in (1, -1): cord(f, [[k * .10, hy + .06, g(hy, .8) + .02], [k * .13, hy - .02, g(hy, .8) + .05], [k * .165, hy + .06, g(hy, 1.4) + .0]], .006, 'hips')
    # ---- legs
    boots(f, 1.46, 'pants', .012, trim=.016, b='trim', wb='gold', toe=.75, heel=.035, k=7)
    for sd in (1, -1): greave(f, sd, 'dark+0.06', 'trim', .16, .94, .020, 100); cuff(f, 'leg' + ('L' if sd > 0 else 'R'), .60, .66, .020, 'trim', None, 'gold', rows=3)
    # ---- hair
    ln = dict(hi=-.05, side=.1); haircap(f, 'hair-0.1', .010, **ln); S = scalp(f); kn = np.array([0, S.top - .012, S.back + .012])
    R = roots(f, 5, 26, seed=2, u0=.0, u1=.80, **ln); comb(f, R, lambda p, r, t: norm(kn - p) + np.array([0, .45 * (1 - t), 0]), np.linalg.norm(R - kn, axis=1) * 1.10, .026, 9, lambda t: .012 + .012 * np.sin(t * 3.1), 0, seed=5, jit=.03, vary=.05)
    tor(f, kn + [0, .012, -.026], .034, .012, ['head'], up=(0, .5, -1)); tail(f, 'pony', kn + [0, .02, -.05], .78, .066, 18, a='hair', spread=.7, wave=.030, dirn=(0, -1, -.16), w=.60, curl=.10)
    swept(f, 'hair', .8, .125, 10, .026, 4, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .045 - .012 * i, S.c[2] + .045])[1]] for i in range(3)]); comb(f, R, lambda p, r, t: np.array([k * (.45 - .7 * t), -1.0, .30 - .3 * t]), .20, .020, 10, lambda t: .010 + .016 * np.sin(t * 3), .2, seed=8 + k, jit=.05)
    for k in (-1, 0, 1): cord(f, [[k * .030 - .02, S.top - .020 - abs(k) * .008, S.front - .045], [k * .042 - .02, S.top + .050 - abs(k) * .02, S.front - .050]], .012, 'head', steps=6, flat=.45, taper=lambda t: 1 - t * .95)
    return f
