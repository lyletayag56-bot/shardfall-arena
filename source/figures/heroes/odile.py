"""Odile, the Silverglass Duelist: a slim officer's coat of midnight blue with silver, a mantle of mirror shards on one shoulder, a rose sash, plum hair in a low knot."""
from kit import *

SAY = 'an elegant fencer duelist: plum purple hair in a low bun with long side strands and a silver hairpin, beautiful aloof semi-realistic face with pink eyes, slim midnight blue officer tailcoat with silver embroidery, silver buttons and a white ruffled cravat with a pink gem, a mantle of sharp silver mirror shards on the left shoulder, silver epaulette on the right, a rose pink silk sash at the waist with long ends, white gloves, slim dark trousers, tall polished black boots with silver edges'
BACK = 'an elegant fencer duelist: plum purple hair in a low bun with a silver hairpin, slim midnight blue officer tailcoat with silver embroidery and two long pointed coat tails lined in pink, a mantle of sharp silver mirror shards on the left shoulder, a rose pink silk sash with a bow at the back, slim dark trousers, tall polished black boots'


def make():
    f = person('odile', 'f', 'slight', 1.98, (.1, 1), legs=1.11); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V; SV = 'mirror'; M_ = 'metal'
    show(f, chest=.92); anime.eyes(f, '#e0679c', tilt=.18, open_=.86, sleepy=.25, wing=1.2); anime.brows(f, 'hair-0.25', tilt=.15, thick=.8); anime.mouth(f, .028, smile=.05, lip='#c8607c')
    cut(f, torso(f, -.05, .97, .1), .006, 6, '#eef1f6', None, 'cloth'); cut(f, legs(f, -1, 1.2, 0, .05), .007, 6, 'pants', 'trim-0.2', 'cloth', 'metal', trim=0, fold=.003)
    cut(f, coatbody(f, -.02, .94, 1.80, (.62, .085)), .015, 8, 'body', 'trim', 'silk', M_, trim=.012, fold=.004, gather=1.0, motif=('leaf', .018, .030, 2.4)); collar(f, .085, .55, .018, 'body-0.1', 'trim', back=1.0, front=.8, line='sash', wb=M_, trim=.009)
    for i in range(5):
        for k in (1, -1): ball(f, [k * (.075 - .006 * i), ny - .19 - i * .055, g(ny - .19 - i * .055, .5) * .93 + .018], .0095, 'spine', 'trim', M_, 8, sz=.6)
    rg = np.random.default_rng(4)
    for i in range(7): t = i / 6; w = .030 + .026 * t; f.add(lock(f, np.array([[(-1) ** i * w * (q - .5) * 2, ny - .02 - .125 * t - .012 * np.sin(q * 3.14), .080 + .055 * t + .020 * np.sin(q * 3.14)] for q in np.linspace(0, 1, 6)]), .040, .55, '#ffffff', None, up=[0, 1, .4], W=f.w('spine', n=6), seed=i, prof=lambda t: np.interp(t, [0, .3, .7, 1], [.6, 1, 1, .6])))
    gem(f, [0, ny - .045, .118], .017, 'spine', (0, .1, 1), 'glow', 'trim')
    from heroes.caelen import shardp
    R = f.body.R['armL']; C = P['armL']; pauldron(f, 1, 1.02, 1, SV, 'trim', M_, M_, .014, trimw=.008)
    for row, (n, h, o, l) in enumerate(((6, -.075, .080, .17), (5, -.015, .098, .16), (4, .040, .085, .15))):
        for i in range(n): a = ((i + .5) / n * 2 - 1) * 1.4; D = np.cos(a) * R[:, 0] + np.sin(a) * R[:, 2]; d = D * (.65 + .3 * row) - R[:, 1] * (.9 - .55 * row); at = C + R[:, 1] * h + D * o; nl = l * rg.uniform(.8, 1.2); T = norm(d); U = norm(np.cross(T, np.cross(D + R[:, 1] * .4, T))); X_ = np.cross(T, U); w = .046 * rg.uniform(.8, 1.2); G = np.array([[at + T * nl * q + X_ * w * k * (1 - q) ** .8 * (1.0 if q < .75 else .8) + U * .010 * (1 - abs(k)) for k in (-1, 0, 1)] for q in (0, .35, .7, 1.0)]); p = sheet(G, f.w(('armL', .8), ('spine', .2), n=12), a=SV if (i + row) % 2 else SV + '-0.18', b='sash', wa=M_, paint='metal'); orient(p, at - U * .2); hem_dist(p, None); f.add(lining(p, .004)); lip(p, .004, .001); f.add(p)
    pauldron(f, -1, .88, 1, SV, 'trim', M_, M_, .012, trimw=.010)
    for i in range(9): a = (i / 8 * 2 - 1) * 1.3; Rr = f.body.R['armR']; D = -np.cos(a) * Rr[:, 0] + np.sin(a) * Rr[:, 2]; c = P['armR'] + D * .100 - Rr[:, 1] * .005; cord(f, [c, c - Rr[:, 1] * .055 + D * .006], .0075, 'armR', SV, M_, 5, 4, taper=lambda t: 1)
    for sd in (1, -1): S = 'L' if sd > 0 else 'R'; cuff(f, 'fore' + S, .62, .94, .018, 'body-0.12', 'trim', 'silk', M_, flare=(.010, 0), trim=.010, motif=('leaf', .014, .024, 2.2)); glove(f, sd, '#eef1f6', 1.80, .006, 'cloth')
    f.chain('tails', [0, hy + .04, -.09], .80, 'hips'); skirt(f, hy + .070, lambda A: hy - .80 + .30 * np.abs(np.abs(A - np.pi) - .45), .95, 2 * np.pi - .95, .11, .020, .012, 6, 14, 54, 'body', 'trim', 'silk', M_, line='sash', trim=.012, motif=('leaf', .018, .032, 2.4), cutf=lambda A, d: np.maximum(np.abs(np.pi - A) - .03 - .30 * np.maximum(d - .12, 0), .12 - d), back=.10, legw=.35, seed=5)
    band(f, hy + .080, .100, .026, 'sash', 'silk', 'trim', M_, trim=.006, fold=.008, ff=24); g0 = -g(hy + .09, np.pi)
    for k in (1, -1): sheetq(f, [[k * .010, hy + .13, g0 - .035], [k * .12, hy + .18, g0 - .040], [k * .13, hy + .05, g0 - .050], [k * .010, hy + .06, g0 - .035]][::k], ['hips'], 'sash', 'trim', 'silk', M_, bulge=.026 * -k * k, trim=.006); sheetq(f, [[k * .005, hy + .09, g0 - .034], [k * .06, hy + .09, g0 - .034], [k * .10, hy - .36, g0 - .17], [k * .025, hy - .32, g0 - .17]][::k], ['hips'], 'sash', 'trim', 'silk', M_, trim=.006, n=(8, 4))
    boots(f, 1.18, 'boot', .012, trim=.009, b='trim', wb=M_, toe=.7, heel=.035, k=6); [cop(f, sd, SV, 'trim', .80, wb='metal') for sd in (1, -1)]
    ln = dict(hi=-.05, side=.05); haircap(f, 'hair', .010, **ln); S = scalp(f); kn = np.array([0, S.e[1] + .005, S.back - .010]); R_ = roots(f, 5, 28, .35, 2 * np.pi - .35, 2, .0, .86, **ln); comb(f, R_, lambda p, r, t: norm(kn - p) + np.array([r[0] * 2 * (1 - t), .25 * (1 - t), 0]), np.linalg.norm(R_ - kn, axis=1) * 1.08, .025, 10, lambda t: .011 + .008 * np.sin(t * 3.1), 0, seed=5, jit=.02, vary=.05); bun(f, kn + [0, -.012, -.040], .060, seed=4); cord(f, [kn + [-.11, .05, -.045], kn + [.11, -.07, -.045]], .006, 'head', 'trim', M_, 6, 4, taper=lambda t: 1); ball(f, kn + [-.115, .053, -.045], .014, 'head', 'glow', 'crystal', 8, glow=.5)
    fringe(f, 'hair', .095, 12, .024, part=.030, seed=4, spread=.95, **ln)
    for k in (1, -1): R2 = np.array([S.V[S.t.query([k * S.half, S.e[1] + .055 - .02 * i, S.c[2] + .045 - .010 * i])[1]] for i in range(3)]); comb(f, R2, lambda p, r, t: np.array([k * (.18 - .30 * t), -1.0, .22 - .1 * t]), .22, .022, 11, lambda t: .010 + .012 * t, .2, seed=8 + k, jit=.03)
    return f
