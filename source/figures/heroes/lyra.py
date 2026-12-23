"""Lyra, the Frostborn Sovereign: a crown of ice, white hair to her waist, a gown of royal blue open over a pale one, fur at her shoulders with
shards of ice standing out of it, a long night-blue mantle."""
from kit import *

SAY = 'a regal ice queen: tall crown of glowing pale blue ice crystals, very long wavy white hair, beautiful cold semi-realistic face with glowing cyan eyes, fitted royal blue bodice with silver filigree and a big ice diamond, white fluffy fur stole on the shoulders with sharp glowing ice crystals growing out of it, long royal blue gown open at the front over a pale icy blue pleated underskirt, silver snowflake embroidery on the hems, long pale gloves, dark navy cape'
BACK = 'a regal ice queen: tall crown of glowing pale blue ice crystals, very long wavy white hair falling down the back, white fluffy fur stole on the shoulders with sharp glowing ice crystals, long dark navy cape with a broad silver snowflake border in soft folds, royal blue gown'


def make():
    f = person('lyra', 'f', 'lean', 2.00, (.15, 1), cup=.40, waist=.86); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V; IC = 'glow'
    show(f, arms=(.0, .62), chest=.70); anime.eyes(f, 'eye', tilt=.16, open_=.95, wing=1.15); anime.brows(f, 'hair-0.35', tilt=.15, thick=.8); anime.mouth(f, .030, smile=.05, lip='#d98aa0')
    neck = np.where(V[:, 2] > 0, .92 - s.up - np.maximum(.09 - x, 0) * 2.2, 1.0)
    cut(f, AND(torso(f, -.05, .84, .0), neck), .012, 9, 'body', 'trim', 'silk', 'metal', trim=.012, motif=('leaf', .024, .034, 2.2), fold=.002); breast(f, 'trim-0.05', 'trim+0.4', .10, .78, .0, .018, .006, None, trim=.008, wb='metal', motif=('leaf', .014, .044, 1.8))
    gem(f, [0, ny - .20, .150], .034, 'spine', (0, .1, 1), IC, 'trim', tall=1.7); collar(f, .055, .5, .008, 'body-0.2', 'trim', back=1, front=.9, wb='metal', trim=.007)
    # ---- fur about the shoulders, ice growing from it
    rg = np.random.default_rng(3); L = []
    for i in range(150):
        a = rg.uniform(-np.pi, np.pi); r = rg.uniform(0, 1); w = 1 + .35 * abs(np.sin(a)); at = np.array([np.sin(a) * (.120 + .085 * r) * w, ny - .045 - .080 * r - .045 * max(0, np.cos(a)) * r, J['neck01'][2] + .006 + np.cos(a) * (.100 + .060 * r)]); o = norm(np.array([np.sin(a), .25 - .9 * r, np.cos(a)])); L.append(lock(f, np.array([at + o * .062 * t + np.array([0, .012 * np.sin(t * 3), 0]) for t in np.linspace(0, 1, 5)]), .036, .7, 'fur' if i % 3 else 'fur-0.08', None, up=[0, 1, 0], W=f.near(np.tile(at, (5, 1))), seed=i))
    for c in ('fur', 'fur-0.08'):
        A = [l for l in L if l.a == c]; q = A[0].join(*A[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q)
    from heroes.caelen import shardp
    for k in (1, -1):
        S = 'L' if k > 0 else 'R'; C = P['arm' + S]
        for dx, dy, dz, l, r, o in ((.02, .055, .0, .20, .030, (.55, 1, 0)), (.055, .035, .045, .14, .023, (.9, .8, .5)), (.055, .035, -.05, .15, .024, (.9, .8, -.5)), (-.03, .055, -.045, .13, .020, (.15, 1, -.5))): f.add(shardp(f, C + [k * dx, dy, dz], [k * o[0], o[1], o[2]], l, r, [('arm' + S, .4), ('spine', .6)], a=IC, glow_=.55))
    # ---- arms: long gloves with a silver top
    for sd in (1, -1): S = 'L' if sd > 0 else 'R'; cut(f, sleeves(f, .64, 3.2, sd), .005, 4, 'boot', 'trim', 'silk', 'metal', trim=.014, keep=.5); bracer(f, sd, 'trim', 'trim+0.4', .30, .92, .012, .012, .07, trim=.007, wb='metal'); gem(f, limb(f, 'fore' + S).at(.42, .5, .020), .015, 'fore' + S, f.body.R['fore' + S] @ np.array([sd * .8, 0, .5]), IC, 'trim')
    # ---- the gowns
    skirt(f, hy + .06, .09, flare=.17, off=.010, fold=.018, nf=13, rows=14, cols=60, a='boot', b='trim', wa='silk', wb='metal', trim=.018, motif=('dia', .03, .04, 1.4), legw=.55, seed=3)
    cf = lambda A, d: np.where(np.abs(A) < 2.0, np.abs(A) - (.20 + .62 * d ** .9), 1.0)
    skirt(f, hy + .075, lambda A: .055 + .05 * np.cos(A), flare=.23, off=.022, fold=.024, nf=8, rows=16, cols=64, a='body', b='trim', wa='silk', wb='metal', line='body-0.45', cutf=cf, trim=.022, motif=('leaf', .032, .050, 2.6), back=.12, legw=.45, seed=6)
    band(f, hy + .075, .050, .026, 'trim', 'metal', 'trim+0.4', 'metal', trim=.007, dy=lambda A: -.045 * np.cos(A / 2) ** 8); gem(f, [0, hy + .040, g(hy + .06, 0) + .034], .028, 'hips', a=IC, setting='trim', tall=1.5)
    for k in (1, -1): cord(f, [[k * .03, hy + .035, g(hy, 0) + .036], [k * .10, hy - .06, g(hy, .8) * .9 + .06], [k * .165, hy + .05, g(hy, 1.4) * .5]], .0055, 'hips', 'trim', 'metal')
    cape(f, 'cape', 'trim', ny - .085, .07, 1.35, 'cape-0.3', .52, .075, .030, 6, trim=.026, wb='metal', motif=('leaf', .036, .060, 2.8))
    boots(f, .8, 'boot', .010, trim=.008, b='trim', wb='metal', toe=.9, heel=.045)
    # ---- hair to the waist, the crown
    ln = dict(hi=0, side=.05); haircap(f, 'hair-0.08', .010, **ln); S = scalp(f); f.chain('wtail', [0, ny + .06, S.back - .02], .74, 'head')
    R = roots(f, 6, 24, .55, 2 * np.pi - .55, 4, .02, .92, **ln); an = np.abs(np.abs(S.ang(R)) - np.pi); comb(f, R, lambda p, r, t: np.array([np.sign(r[0] + 1e-4) * (.35 - .5 * t) + .22 * np.sin(t * 9 + r[2] * 30), -1.0 - .3 * t, -.55 * (1 - t) * (r[2] < S.c[2] + .02) - .10]), .62 - .16 * np.clip(an, 0, 2) / 2, .034, 14, lambda t: .014 + .040 * t, .35, seed=7, jit=.05, weights=lambda P_: np.where((P_[:, 1] < ny + .05)[:, None], chainw(f, 'wtail', P_), f.w('head', n=len(P_))))
    fringe(f, 'hair', .15, 12, .024, part=.0, seed=4, spread=.95, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .06 - .02 * i, S.c[2] + .040 - .012 * i])[1]] for i in range(4)]); comb(f, R, lambda p, r, t: np.array([k * (.35 - .45 * t) + .2 * np.sin(t * 8), -1.0, .28 - .1 * t]), .42, .026, 13, lambda t: .012 + .030 * t, .2, seed=8 + k, jit=.04)
    cy = S.line(0, **ln) + .030; A = np.linspace(-np.pi, np.pi, 37); cord(f, [[np.sin(a) * (S.half + .022), cy + .022 - .022 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .022)] for a in A], .011, 'head', 'trim', 'metal', steps=40, taper=lambda t: 1.0)
    for a, l in ((0, .24), (.42, .17), (-.42, .17), (.84, .13), (-.84, .13), (1.3, .10), (-1.3, .10)): at = np.array([np.sin(a) * (S.half + .020), cy + .024 - .022 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .020)]); f.add(shardp(f, at, [np.sin(a) * .22, 1, np.cos(a) * .10], l, .020 + .010 * (abs(a) < .1), ['head'], a=IC, glow_=.6))
    return f
