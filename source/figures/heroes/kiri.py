"""Kiri, the Eclipse Weaver, as the Mystic Mage: silver hair to her waist, a coat of violet and gold open over a white bodice, gold on her brow, tall boots.
(Her other form is kiri1.py, on the same body; the orb, the crystal and the butterflies about her are the game's own: HERO_KIT.)"""
from kit import *

SAY = 'an elegant elven moon sorceress: very long flowing silver-white hair, pointed ears, beautiful calm semi-realistic face with glowing violet eyes, golden circlet with a violet gem, violet and gold ornate long coat dress with deep violet lining and engraved golden trim, fitted bodice with golden filigree and a glowing violet gem, elegant golden shoulder plates with violet enamel, long violet sleeves with golden cuffs, dark violet tabard with golden moon embroidery, tall violet boots with golden trim'
BACK = 'an elegant elven moon sorceress: very long flowing silver-white hair down to the waist, violet and gold ornate long coat dress with golden trim and golden moon embroidery, elegant golden shoulder plates with violet enamel, tall violet boots with golden trim'


def body(key): return person(key, 'f', 'lean', 1.98, (.6, 1), cup=.42)


def make():
    f = body('kiri'); anime.head(f, eye=1.05, jaw=.92); s, P, J, ny, hy, x, g = marks(f); V = s.V; GD = 'trim'
    show(f, arms=(-.3, .9), chest=.76, legs_=(.1, .6)); anime.eyes(f, 'glow', tilt=.16, open_=.98); anime.brows(f, 'hair-0.35', tilt=.10, thick=.8); anime.mouth(f, .028, smile=.25, lip='#c06a7c')
    for k in (1, -1): e = f.face['eye']; b = np.array([k * (abs(e[0]) + .046), e[1] - .012, e[2] - .085]); f.add(lock(f, curve([b, b + [k * .050, .018, -.030], b + [k * .105, .052, -.070]], 7), .034, .30, 'skin', None, up=[0, 0, 1], W=f.w('head', n=7), prof=lambda t: np.interp(t, [0, .3, .8, 1], [1, .85, .35, .05]))); f.pieces[-1].paint = 'skin'; f.pieces[-1].wa = 'skin'; ball(f, b + [k * .012, -.045, .012], .011, 'head', 'glow', 'crystal', 8, sy=1.9, paint='crystal', glow=.8)
    cut(f, legs(f, -1, .55, 0, .05), .006, 6, 'under', None, 'silk'); neck = np.where(V[:, 2] > 0, .80 - s.up - np.maximum(.075 - x, 0) * 2.2, 1.0); cut(f, AND(torso(f, .0, .82, .0), neck), .011, 10, 'body+0.12', GD, 'silk', 'gold', trim=.010, motif=('leaf', .018, .028, 2.4)); gem(f, [0, ny - .235, .150], .026, 'spine', (0, .1, 1), 'glow', GD, tall=1.6)
    [cord(f, [[k * .02, ny - .255, .150], [k * .065, ny - .32, .130], [k * .055, hy + .12, .120]], .0065, 'spine', GD, 'gold') for k in (1, -1)]; [cord(f, [[k * .025, ny - .22, .152], [k * .085, ny - .175, .140], [k * .140, ny - .10, .075]], .0075, 'spine', GD, 'gold') for k in (1, -1)]
    # ---- the coat: open before, long behind, its collar high
    cut(f, coatbody(f, -.03, .90, 1.88, (.42, .10)), .018, 9, 'body', GD, 'silk', 'gold', trim=.018, fold=.004, gather=1.1, motif=('wave', .026, .032, 2.4)); collar(f, .115, .62, .050, 'body', GD, back=1.0, front=.5, point=.04, line='under', wa='silk', trim=.014)
    cf = lambda A, d: np.maximum(np.where(np.abs(A) < 2, np.abs(A) - (.36 + .42 * d), 1.0), -1); skirt(f, hy + .055, lambda A: .15 + .07 * np.cos(A), flare=.26, off=.022, fold=.022, nf=9, rows=14, cols=84, a='body', b=GD, wa='silk', wb='gold', line='under', cutf=cf, trim=.022, motif=('wave', .040, .046, 2.6), back=.14, legw=.5, seed=4)
    tabard(f, 'tabF', 1, .085, .62, 'under', GD, .030, hem='point', trim=.014, motif=('rays', .030, .050, 1.4), off=.040); band(f, hy + .080, .058, .030, GD, 'gold', 'trim+0.3', 'gold', trim=.006, dy=lambda A: -.02 * np.cos(A / 2) ** 8); gem(f, [0, hy + .066, g(hy + .07, 0) + .036], .026, 'hips', a='glow')
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; R = f.body.R['arm' + S]; C = P['arm' + S]; pauldron(f, sd, 1.02, 2, 'body', GD, 'metal', 'gold', .020, trimw=.013, point=.035); cord(f, [C + R @ np.array([sd * .07, .075, .01]), C + R @ np.array([sd * .14, .135, 0]), C + R @ np.array([sd * .17, .235, -.03])], .022, [('arm' + S, .7), ('spine', .3)], GD, 'gold', 7, 9, flat=.4, taper=lambda t: 1 - .96 * t); gem(f, C + R @ np.array([sd * .095, .028, .060]), .017, 'arm' + S, R @ np.array([sd * .5, .3, .8]), 'glow', GD)
        cuff(f, 'fore' + S, .50, 1.02, .016, 'body+0.08', GD, 'silk', 'gold', flare=(0, .030), trim=.014); cuff(f, 'arm' + S, .66, .74, .014, GD, None, 'gold', rows=3); cuff(f, 'leg' + S, .44, .50, .008, GD, None, 'gold', rows=3)
    boots(f, 1.36, 'boot', .012, trim=.012, b=GD, wb='gold', toe=.9, heel=.045)
    for sd in (1, -1): S = 'L' if sd > 0 else 'R'; q = limb(f, 'shin' + S).at(.03, 0, .020); gem(f, q, .017, 'shin' + S, (0, .1, 1), 'glow', GD, tall=1.4)
    # ---- a moon of gold on her brow, the hair to her waist
    ln = dict(hi=0, side=.02); haircap(f, 'hair', .010, **ln); S = scalp(f); f.chain('pony', [0, ny + .07, S.back - .02], .78, 'spine')
    R = roots(f, 6, 24, .45, 2 * np.pi - .45, 4, .02, .92, **ln); an = np.abs(np.abs(S.ang(R)) - np.pi); comb(f, R, lambda p, r, t: np.array([np.sign(r[0] + 1e-4) * (.20 - .14 * t), -1.0 - .3 * t, -.45 * (1 - t) * (r[2] < S.c[2] + .02) - .08]), .72 - .26 * np.clip(an, 0, 2) / 2, .036, 15, lambda t: .013 + .030 * t, .3, seed=7, jit=.035, weights=lambda P_: np.where((P_[:, 1] < ny + .06)[:, None], chainw(f, 'pony', P_), f.w('head', n=len(P_))))
    fringe(f, 'hair', .115, 13, .024, part=.05, seed=4, spread=.8, **ln)
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] + .06 - .02 * i, S.c[2] + .045 - .010 * i])[1]] for i in range(3)]); comb(f, R, lambda p, r, t: np.array([k * (.16 - .1 * t), -1.0, .20 * (1 - t)]), .38, .028, 12, lambda t: .012 + .022 * t, .2, seed=8 + k, jit=.03)
    A = np.linspace(-1.9, 1.9, 21); y0 = S.e[1] + S.u * 2.9; cord(f, [[np.sin(a) * (S.half + .016), y0 + .016 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .020)] for a in A], .0075, 'head', GD, 'gold', 7, 24); gem(f, [0, y0 + .020, S.front + .026], .016, 'head', (0, .15, 1), 'glow', GD, tall=1.5)
    for k in (1, -1): cord(f, [[k * .012, y0 + .030, S.front + .018], [k * .050, y0 + .065, S.front + .004], [k * .042, y0 + .115, S.front - .012]], .0105, 'head', GD, 'gold', 7, 10, flat=.5, taper=lambda t: 1 - .93 * t)
    return f
