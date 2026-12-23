"""Senka, the Nightsilk Moth: a face of black velvet with two lamps in it, white fur, broad feathered feelers, a tailor's dusk-coloured coat, wings with an eye on each."""
from kit import *

SAY = 'an elegant moth assassin man: smooth black velvet mask face with two big glowing lavender eyes, fluffy ivory white hair and a huge fluffy white fur collar, two broad feathered cream moth antennae, slim dark violet tailored coat with ivory trim and bone buttons, a leather strap with silver needles across the chest, forearms wrapped in white silk thread, a violet silk sash, dark slim trousers, tall black boots, folded purple and cream moth wings with an orange eye spot behind him'
BACK = 'an elegant moth assassin man: fluffy ivory white hair, a huge fluffy white fur collar, two broad feathered cream moth antennae, two folded velvet purple moth wings with cream bands and a glowing orange eye spot on each, dark violet tailored coat, dark slim trousers, tall black boots'


def make():
    f = person('senka', 'm', 'slight', 2.03, (.3, 1)); anime.head(f, jaw=.90, chin=.95); s, P, J, ny, hy, x, g = marks(f); V = s.V; FU = 'hair'
    f.flesh(np.where(s.wh > .2, 1.0, -1), a='#1b1628', blush='#1b1628'); anime.eyes(f, 'glow', white='glow', tilt=.20, open_=1.05, lash=0, low=0, ink='#1b1628', glow=1.0, crease=False, round_=1.0, pupil=0)
    cut(f, torso(f, -.1, .97, .2), .008, 8, 'body', 'trim', 'silk', 'cloth', trim=0, fold=.003); cut(f, legs(f, -1, 1.2, 0, .06), .008, 7, 'pants', None, 'cloth', fold=.004)
    cut(f, coatbody(f, -.03, .95, 1.10, (.60, .075)), .015, 9, 'body', 'trim', 'silk', 'cloth', trim=.012, fold=.004, motif=('leaf', .018, .032, 2.4)); cut(f, AND(torso(f, .08, .80, .0), np.where(V[:, 2] > 0, .070 - x, -1)), .012, 7, 'body+0.18', 'trim', 'silk', 'cloth', trim=.006, motif=('dia', .010, .030, 1.2))
    for i in range(3): ball(f, [0, ny - .22 - i * .075, g(ny - .22 - i * .075, 0) + .016], .012, 'spine', 'trim', 'bone', 8, sz=.6, paint='bone')
    strap(f, [[.13, ny - .06, .04], [.08, ny - .18, .13], [-.02, ny - .33, .14], [-.12, hy + .10, .10]], .040, .026, 'boot+0.18', 'trim', 'leather', 'cloth', trim=.004); pth = curve([[.10, ny - .12, .12], [.05, ny - .24, .165], [-.05, ny - .36, .155]], 6)
    for i in range(6): cord(f, [pth[i] + [-.035, -.035, .004], pth[i] + [.040, .040, .004]], .0052, 'spine', 'needle', 'metal', 5, 4, taper=lambda t: 1 - .7 * t)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; glove(f, sd, '#241f30', 1.84, .005); cut(f, sleeves(f, .9, 1.2, sd), .009, 5, 'body-0.2', None, 'silk')
        for i in range(9): t = .10 + i * .092; cuff(f, 'fore' + S, t, t + .105, .012 + .003 * (i % 2), 'thread' if i % 2 else 'thread-0.12', None, 'cloth', rows=3, cut0=lambda A: .03 * np.sin(A), cut1=lambda A: .03 * np.sin(A))
    band(f, hy + .080, .075, .022, 'sash', 'silk', 'trim', 'cloth', trim=.006, fold=.007, ff=22); skirt(f, hy + .05, lambda A: hy - .20 - .10 * np.cos(A) ** 2 * (np.cos(A) < 0) - .04 * np.abs(np.sin(A * 3)), flare=.050, off=.022, fold=.010, nf=8, rows=9, a='body', b='trim', wa='silk', wb='cloth', line='sash-0.3', trim=.012, legw=.6, cutf=lambda A, d: np.where(np.abs(A) < 2, np.abs(A) - .10 - .35 * d, 1.0))
    a = -1.2; r = g(hy, a) + .060; c = np.array([np.sin(a) * r, hy - .02, np.cos(a) * r]); cord(f, [c - [0, .045, 0], c + [0, .045, 0]], .032, 'hips', 'thread', 'cloth', 12, 5, taper=lambda t: 1, paint='cloth'); [ball(f, c + [0, q, 0], .042, 'hips', 'trim', 'bone', 12, sy=.25, paint='bone') for q in (-.05, .05)]
    boots(f, 1.12, 'boot', .013, trim=.008, b='trim', wb='cloth', toe=.8, heel=.025); [cuff(f, 'shin' + S, -.02, .14, .024, 'boot+0.16', 'trim', 'leather', 'cloth', flare=(.012, 0), trim=.007) for S in 'LR']
    # ---- fur: the ruff in three rolls, and on his head
    fluff(f, ruff(f, 200, .085, .215, .010, -.095, 1.45), .090, .046, FU, FU + '-0.10', 3); ln = dict(hi=-.15, side=.2, nape=-.6); haircap(f, FU + '-0.06', .014, **ln); S = scalp(f); R = roots(f, 7, 20, seed=5, u0=.0, u1=.96, **ln); comb(f, R, lambda p, r, t: norm(r - S.c) * (1.1 - .5 * t) + np.array([0, .45 - 1.0 * t, -.30]), .085, .038, 7, lambda t: .012 + .028 * t, .1, a=FU, seed=6, jit=.16, flat=.5)
    for i in range(5): a = (i - 2) * .42; q = np.array([0, S.e[1] + .05, S.back - .035]); d = np.array([np.sin(a), np.cos(a), -.25]); cord(f, [q, q + d * .20], .0065, 'head', 'needle', 'metal', 5, 4, taper=lambda t: 1 - .75 * t)
    # ---- the feelers
    for S_, k in (('L', 1), ('R', -1)):
        h = hinge(f, 'an' + S_, 'head', [k * .055, S.top - P['head'][1] - .020, S.front - P['head'][2] - .055], (-.35, 0, -k * .5)); cord(f, [h.put([0, 0, 0]), h.put([0, .17, .01]), h.put([k * .010, .36, -.02])], .009, 'an' + S_, 'wing2-0.35', 'bone', 6, 9, taper=lambda t: 1 - .7 * t, paint='bone')
        for i in range(12):
            t = .10 + i * .075; l = .072 * np.sin(np.pi * (.18 + .78 * i / 11)) ** .7; c0 = np.array([k * .010 * t * t, .36 * t, .01 - .02 * t])
            for q in (1, -1): feather(f, h, [c0, c0 + [q * l * .6, .030, .004], c0 + [q * l, .062, 0]], .024, 'wing2' if i % 2 else 'wing2+0.2', 'an' + S_, seed=i)
    # ---- the wings, folded: a forewing over a hindwing
    for S_, k in (('L', 1), ('R', -1)):
        h = hinge(f, 'mw' + S_, 'spine', [k * .070, ny - P['spine'][1] - .075, -.165], (.16, 0, k * .22))
        for (W0, L0, z, a_, b_, n0) in ((.200, .62, .012, 'wing2', 'wing', 0), (.185, .92, -.010, 'wing', 'wing2', 1)):
            u = np.linspace(0, 1, 15); v = np.linspace(-.35, 1, 11); wd = (lambda t: W0 * np.clip(np.sin(np.pi * np.clip(t, .02, .98) ** .70), 0, 1) ** .62 + .010) if n0 else (lambda t: W0 * np.clip(np.sin(np.pi * np.clip(t, .02, .98) ** .85), 0, 1) ** .6 + .010); G = np.array([[h.put([k * (q * wd(t) + .10 * t * (1 if n0 else .6)), -L0 * t - .035 * np.abs(np.sin(q * 4)) * (t > .9), z - .055 * q * q * wd(t) * 4 - .02 * np.sin(t * 3)]) for q in v] for t in u])
            def eye_(z_, n0=n0, W0=W0): t_, q_ = z_.dep, z_.at['ang']; r_ = np.hypot((t_ - .46) * (3.2 if n0 else 2.6), (q_ - .36) * .85); z_.G = np.maximum(z_.G, PT.sm(.36, .32, r_) * PT.sm(.22, .26, r_) + PT.sm(.80, .84, t_) * PT.sm(.93, .90, t_)); z_.L *= 1 - .75 * PT.sm(.24, .20, r_) * PT.sm(.10, .13, r_); z_.L *= 1 - .25 * PT.sm(.10, .03, np.abs(((q_ + .35) * 5) % 1 - .5))
            p = sheet(G, f.w('mw' + S_, n=165), a=a_, b=b_, wa='cloth', wb='cloth', paint='cloth', trim=.010, fold=0, extra=eye_); p.at['dep'] = np.repeat(u, 11); p.at['ang'] = np.tile(v, 15); orient(p, h.put([0, -.4, 3.0])); hem_dist(p, None); f.add(lining(p, .004)); lip(p, .005, .002); f.add(p)
        c = h.put([k * (.36 * .185 + .046), -.42, -.030]); ball(f, c, .030, 'mw' + S_, 'spot', 'glow', 12, sz=.35, paint='glow', glow=.9)
    return f
