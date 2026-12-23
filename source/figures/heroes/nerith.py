"""Nerith, the Tidebell: a pale blue witch of the deep, hair like weed under water, a mantle of frills, a bodice of violet shell, pearls, fins on her arms. (Her bell,
her veil and the ribbons she floats on are the game's own: HERO_KIT.)"""
from kit import *

SAY = 'an elegant deep sea witch: pale blue skin, long flowing violet hair like seaweed, beautiful mysterious semi-realistic face with big glowing aqua eyes and tiny glowing freckles, a fan shaped lilac coral collar, layered translucent lilac and pink frilled mantle over the shoulders, a necklace of big pearls, fitted dark violet bodice with aqua glowing gems and silver filigree, frilled fins on the forearms, layered ruffled lilac and pink jellyfish skirt with glowing aqua dots'
BACK = 'an elegant deep sea witch: long flowing violet hair like seaweed, a fan shaped lilac coral collar, layered translucent lilac and pink frilled mantle over the shoulders, fitted dark violet bodice, frilled fins on the forearms, layered ruffled lilac and pink jellyfish skirt with glowing aqua dots'


def make():
    f = person('nerith', 'f', 'slight', 1.96, (.2, .6), cup=.36); anime.head(f, eye=1.12, jaw=.94); s, P, J, ny, hy, x, g = marks(f); V = s.V
    show(f, arms=(-.3, 3.2), chest=.66, blush='#c79bff'); anime.eyes(f, 'glow', white='#dff6ff', tilt=.10, open_=1.1, glow=0, round_=.4); anime.brows(f, 'hair-0.3', tilt=-.05, thick=.7); anime.mouth(f, .028, smile=.2, lip='#8f6fd8')
    for k in (1, -1): [anime.patch(f, f.head, lambda X, Y, a=a, b=b: .009 - np.hypot(X - a, Y - b), a - .012, a + .012, b - .012, b + .012, 6, 6, .0022, 'glow', side=k, glow=.9) for a, b in ((.13, .255), (.165, .27), (.195, .295))]
    neck = np.where(V[:, 2] > 0, .80 - s.up - np.maximum(.085 - x, 0) * 2.0, 1.0); cut(f, AND(torso(f, -.02, .80, .0), neck), .012, 10, 'body', 'trim', 'silk', 'gold', trim=.009, motif=('wave', .016, .026, 2.4)); gem(f, [0, ny - .22, .140], .028, 'spine', (0, .1, 1), 'glow', 'trim', tall=1.5); [cord(f, [[k * .02, ny - .245, .148], [k * .075, ny - .30, .135], [k * .10, hy + .12, .105]], .0055, 'spine', 'trim', 'gold') for k in (1, -1)]
    # ---- the mantle of frills, the fan behind her neck, pearls
    def frill(y, r, l, n, a, b, tilt=.55, amp=.020, a0=.32, seed=0):
        A = np.linspace(a0, 2 * np.pi - a0, n * 4 + 1); nz = J['neck01'][2]; G = np.array([np.stack([np.sin(A) * (r + l * u) * (1.42 + .12 * u), ny + y - l * u * tilt - .03 * np.cos(A) * u + amp * u * np.sin(A * n * .5 + seed), nz + np.cos(A) * (r + l * u) * 1.0], 1) for u in np.linspace(0, 1, 6)]); p = sheet(G, f.near(G.reshape(-1, 3)), a=a, b=b, wa='silk', wb='cloth', paint='cloth', trim=.012, fold=0); orient(p, [0, ny - .4, nz]); hem_dist(p, None); p.at['fl'] = np.repeat(np.linspace(0, 1, 6), len(A)) * .35; f.add(lining(p)); lip(p, .004, .002); f.add(p)
    frill(-.050, .105, .150, 13, 'frill-0.18', 'rim', .75, .020); frill(-.020, .090, .120, 12, 'bell2', 'rim', .55, .018, seed=1); frill(.008, .075, .085, 11, 'frill', 'rim', .35, .015, seed=2)
    for i in range(9): a = np.pi + (i - 4) * .30; h_ = .24 - .022 * abs(i - 4); B = np.array([np.sin(a) * .085, ny + .005, J['neck01'][2] + np.cos(a) * .080]); d = np.array([np.sin(a) * .62, 1.0, np.cos(a) * .55]); f.add(lock(f, curve([B, B + d * h_ * .5, B + d * h_ + [0, .01, -.02]], 8), .066, .16, 'frill' if i % 2 else 'bell2', None, up=[np.sin(a), 0, np.cos(a)], W=f.w('spine', n=8), seed=i, prof=lambda t: np.interp(t, [0, .3, .8, 1], [.4, .75, 1.0, .35])))
    for i in range(11): a = (i - 5) * .24; r = .118 + .012 * np.cos(a); ball(f, [np.sin(a) * r * 1.15, ny - .055 - .050 * np.cos(a), J['neck01'][2] + .028 + np.cos(a) * r], .015 + .007 * (i == 5), 'spine', 'pearl', 'bone', 10, paint='bone')
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; L_ = limb(f, 'fore' + S); [cuff(f, 'fore' + S, t, t + .06, .009, 'trim', None, 'gold', rows=3) for t in (.10, .84)]; cuff(f, 'arm' + S, .56, .63, .008, 'trim', None, 'gold', rows=3)
        for i in range(5): t = .16 + i * .15; a = 2.7 if sd > 0 else 2.7; q = L_.at(t, a, -.004); o = norm(L_.at(t, a, .2) - q); l = .15 - .018 * i; f.add(lock(f, curve([q, q + o * l * .6 + f.body.R['fore' + S][:, 1] * .03, q + o * l + f.body.R['fore' + S][:, 1] * .09], 7), .064, .13, 'frill' if i % 2 else 'bell2', None, up=f.body.R['fore' + S][:, 1], W=f.w('fore' + S, n=7), seed=i))
    # ---- her skirts: frill over frill, drawn in toward the foot (she has no use for the ground)
    n0 = len(f.pieces)
    for i in reversed(range(4)): y = hy + .055 - i * .115; skirt(f, y, lambda A, y=y: y - .165 - .022 * np.abs(np.sin(A * 7)), flare=.080 + .012 * i, off=.014 + .012 * i, fold=.016, nf=14, rows=7, cols=84, a=('bell2', 'frill-0.08', 'bell2-0.12', 'ribbon')[i], b='rim', wa='silk', wb='cloth', trim=.012, legw=.25 + .1 * i, seed=i + 2, line='body-0.2', hang=.8)
    hinge(f, 'skirt', 'hips', [0, .03, 0]); q = f.w('skirt')      # (they open and close with the beat of her bell: nerStep)
    for p in f.pieces[n0:]: p.W = np.tile(q, (len(p.V), 1))
    band(f, hy + .075, .046, .020, 'trim', 'gold', 'rim', 'gold', trim=.006, dy=lambda A: -.03 * np.cos(A / 2) ** 8); gem(f, [0, hy + .048, g(hy + .06, 0) + .026], .024, 'hips', a='glow')
    cut(f, legs(f, -1, .9, 0, .05), .006, 6, 'body-0.2', None, 'silk')
    # ---- hair that floats
    ln = dict(hi=0, side=.05); haircap(f, 'hair', .010, **ln); S = scalp(f); f.chain('wtail', [0, ny + .06, S.back - .02], .66, 'head')
    R = roots(f, 6, 22, .5, 2 * np.pi - .5, 4, .02, .92, **ln); an = np.abs(np.abs(S.ang(R)) - np.pi); comb(f, R, lambda p, r, t: np.array([np.sign(r[0] + 1e-4) * (.45 - .3 * t) + .45 * np.sin(t * 8 + r[2] * 40), -1.0 - .2 * t, -.5 * (1 - t) * (r[2] < S.c[2] + .02) - .16 + .25 * np.sin(t * 7 + r[0] * 30)]), .56 - .14 * np.clip(an, 0, 2) / 2, .038, 15, lambda t: .014 + .055 * t, .2, seed=7, jit=.05, weights=lambda P_: np.where((P_[:, 1] < ny + .05)[:, None], chainw(f, 'wtail', P_), f.w('head', n=len(P_))))
    fringe(f, 'hair', .12, 12, .026, part=.0, seed=4, spread=.95, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .06 - .02 * i, S.c[2] + .040 - .012 * i])[1]] for i in range(3)]); comb(f, R, lambda p, r, t: np.array([k * (.35 - .2 * t) + .4 * np.sin(t * 9), -1.0, .25]), .40, .030, 14, lambda t: .012 + .034 * t, .15, seed=8 + k, jit=.04)
    return f
