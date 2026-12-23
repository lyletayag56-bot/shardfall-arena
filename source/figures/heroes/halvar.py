"""Halvar, the Lantern-Heart: a fist fighter, wild dark hair, a torn orange coat open over his bare chest where a lantern burns, rope and jade at his waist."""
from kit import *

SAY = 'a young fist fighter monk: wild spiky dark brown hair with a red headband, confident semi-realistic face with orange eyes and a scar, torn bright orange sleeveless long coat with golden trim open over a muscular bare chest, a round brass lantern with a glowing orange flame strapped over the heart with rope, thick wraps of brown cloth around big forearms and fists with brass knuckle plates, thick rope belt with green jade beads and a small lantern, loose dark trousers, wrapped shins and sandals'
BACK = 'a young fist fighter monk: wild spiky dark brown hair, torn bright orange sleeveless long coat with golden trim and a big round golden flame emblem on the back, two ragged coat tails, thick rope belt, thick wraps of brown cloth around big forearms, loose dark trousers, wrapped shins and sandals'


def make():
    f = person('halvar', 'm', 'lean', 2.05, (1, 1), muscle=.78, shoulders=1.06, hand=1.14); anime.head(f, jaw=1.0); s, P, J, ny, hy, x, g = marks(f); V = s.V
    show(f, arms=(-.5, 1.3), chest=.0, belly=True); anime.eyes(f, '#e08a2a', tilt=.12, open_=.9); anime.brows(f, 'hair', tilt=.5, thick=1.5); anime.mouth(f, .042, smile=.7, side=.3)
    cut(f, AND(torso(f, .02, .97, .16), np.where(V[:, 2] > 0, x - .080 - .02 * np.sin(s.up * 3), 1.0)), .016, 9, 'body', 'trim', 'cloth', 'gold', trim=.018, fold=.006, motif=('wave', .028, .032, 2.2))
    cut(f, legs(f, -1, 1.30, 0, .04), lambda k: .014 + .058 * bump(.80, .50, k.leg) * (k.wl > .3) + .012 * (k.leg > .1), 16, 'pants', None, 'cloth', fold=.012, ff=11, gather=1.6, keep=.5)
    cf = lambda A, d: np.minimum(np.where(np.abs(A) < 2.0, np.abs(A) - (.60 + .30 * d), np.maximum(np.abs(np.abs(A) - np.pi) - .03 - .20 * np.maximum(d - .2, 0), .2 - d)), 1.0 - d - .10 * np.abs(np.sin(A * 9)) - .06 * np.abs(np.sin(A * 21)) + .02)
    skirt(f, hy + .06, lambda A: .40 + .04 * np.cos(A), flare=.17, off=.024, fold=.022, nf=7, rows=14, cols=90, a='body', b='trim', wa='cloth', wb='gold', line='body-0.4', cutf=cf, trim=.012, back=.10, legw=.55, seed=6)
    collar(f, .075, .85, .035, 'body', 'trim', back=1.0, front=.5, line='body-0.4', trim=.012)
    # ---- the lantern over his heart, on rope
    z = .165; C = np.array([.035, ny - .235, z]); tor(f, C, .064, .013, ['spine'], 'trim', 'gold', up=(0, 0, 1)); ball(f, C, .056, 'spine', 'ember', 'glow', 14, sz=.6, paint='glow', glow=1.0); tor(f, C + [0, 0, .026], .030, .007, ['spine'], 'trim', 'gold', up=(0, 0, 1))
    for i in range(6): a = i / 6 * 6.283; q = np.array([np.cos(a), np.sin(a), 0]); cord(f, [C + q * .064, C + q * .046 + [0, 0, .030], C + q * .030 + [0, 0, .028]], .006, 'spine', 'trim', 'gold', 5, 6, taper=lambda t: 1)
    for pts in ([[.155, ny - .045, .05], [.10, ny - .15, .135], [.080, ny - .195, .155]], [[-.15, ny - .05, .05], [-.08, ny - .15, .14], [-.015, ny - .205, .160]], [[-.14, hy + .20, .115], [-.06, ny - .315, .150], [.0, ny - .275, .160]], [[.15, hy + .22, .11], [.10, ny - .31, .148], [.065, ny - .28, .160]]): strap(f, pts, .024, .014, 'rope', None, 'leather', stitch=0)
    # ---- fists
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; glove(f, sd, 'wrap', 1.86, .012, 'cloth')
        for i in range(7): t = .06 + i * .128; cuff(f, 'fore' + S, t, t + .15, .022 + .005 * (i % 2) + .006 * np.sin(i), 'wrap' if i % 2 else 'wrap+0.12', None, 'cloth', rows=3, cut0=lambda A: .035 * np.sin(A), cut1=lambda A: .035 * np.sin(A))
        cuff(f, 'fore' + S, .30, .42, .040, 'trim', None, 'gold', rows=3, half=85); H = P['hand' + S]; R = f.body.R['hand' + S] if 'hand' + S in f.body.R else f.body.R['fore' + S]; cuff(f, 'arm' + S, .60, .66, .008, 'rope', None, 'leather', rows=3)
        for i in range(4): ball(f, H + R @ np.array([sd * .040, -.030 + .0 * i, .036 - .024 * i]), .017, 'hand' + S, 'trim', 'gold', 8)
    # ---- rope and jade
    for y, r, t in ((.095, .020, .01), (.055, .020, -.012)): A = np.linspace(-np.pi, np.pi, 41); rr = g(np.full(41, hy + y), A) + .020; cord(f, np.stack([np.sin(A) * rr, hy + y + t * np.sin(A) + .004 * np.sin(A * 20), np.cos(A) * rr], 1), r, 'hips', 'rope', 'leather', 7, 44, taper=lambda q: 1 + .12 * np.sin(q * 120), paint='leather', stitch=0)
    for i in range(9): a = -.35 + i * .15; r = g(hy, a) + .050; ball(f, [np.sin(a) * r, hy - .010 - .045 * np.sin(i / 8 * 3.14), np.cos(a) * r], .017, 'hips', 'jade', 'crystal', 8, paint='crystal', glow=.15)
    for k in (1, -1): cord(f, [[k * .012, hy + .06, g(hy, 0) + .045], [k * .03, hy - .08, g(hy, 0) + .07], [k * .045, hy - .22, g(hy, 0) + .09]], .011, 'hips', 'rope', 'leather', 6, 9, taper=lambda t: 1, paint='leather', stitch=0); ball(f, [k * .045, hy - .235, g(hy, 0) + .092], .018, 'hips', 'jade', 'crystal', 8, paint='crystal')
    a = -1.15; r = g(hy, a) + .075; c = np.array([np.sin(a) * r, hy - .085, np.cos(a) * r]); ball(f, c, .036, 'hips', 'ember', 'glow', 12, sy=1.15, paint='glow', glow=.9); [tor(f, c + [0, q, 0], .032, .008, ['hips'], 'trim', 'gold') for q in (-.030, .030)]; cord(f, [c + [0, .035, 0], c + [0, .09, -.01]], .006, 'hips', 'rope', 'leather', 5, 3, taper=lambda t: 1)
    # ---- shins, sandals
    boots(f, .28, 'boot', .010, trim=0, toe=.2, heel=.012)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'
        for i in range(7): t = .28 + i * .092; cuff(f, 'shin' + S, t, t + .105, .012 + .003 * (i % 2), 'wrap' if i % 2 else 'wrap+0.10', None, 'cloth', rows=3, cut0=lambda A: .02 * np.sin(A), cut1=lambda A: .02 * np.sin(A))
        cuff(f, 'shin' + S, .30, .36, .020, 'rope', None, 'leather', rows=3)
    ln = dict(hi=.05, side=.1); haircap(f, 'hair-0.1', .010, **ln); S = scalp(f); spikes(f, 'hair', .19, 6, 16, .040, 5, .95, .75, .20, **ln); swept(f, 'hair', -.7, .12, 9, .030, 4, lift=.03, **ln)
    cy = S.line(0, **ln) - .002; A = np.linspace(-np.pi, np.pi, 37); cord(f, [[np.sin(a) * (S.half + .018), cy + .006 - .014 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .018)] for a in A], .018, 'head', '#b5342a', 'cloth', steps=40, flat=.35, up=[0, 1, 0], taper=lambda t: 1.0, paint='cloth'); return f
