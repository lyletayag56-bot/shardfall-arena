"""Zephyr, the Stormcaller: a young lord of the winds, white hair blown upward, a crown of golden points, a teal robe with a great pointed mantle, a white
sash that never lies still, barefoot above the ground."""
from kit import *

SAY = 'a young storm mage lord: white hair blown upward, golden spiked crown with a teal gem, confident semi-realistic face with glowing turquoise eyes, long flowing teal and white silk robe with golden wind swirl embroidery, big pointed golden shoulder mantle with teal enamel, wide white sash with a golden buckle, wide bell sleeves with white lining, golden bracelets, bare feet with golden anklets'
BACK = 'a young storm mage lord: white hair blown upward, golden spiked crown, a long flowing teal silk robe with golden wind swirl embroidery and white hem in soft folds, big pointed golden shoulder mantle with teal enamel, wide white sash tied at the back, wide bell sleeves'


def make():
    f = person('zephyr', 'm', 'slight', 2.02, (.2, .2)); anime.head(f, jaw=.94); s, P, J, ny, hy, x, g = marks(f); V = s.V
    show(f, arms=(.9, 3.2), chest=.74, legs_=(1.3, 2.6)); anime.eyes(f, 'glow', tilt=.14, open_=.95); anime.brows(f, 'hair-0.25', tilt=.3); anime.mouth(f, .040, smile=.5)
    cut(f, AND(torso(f, -.05, .95, .20), np.where(V[:, 2] > 0, x - np.maximum(s.up - .62, 0) * .22, 1.0)), .012, 7, 'body', 'trim', 'silk', 'cloth', trim=.016, fold=.005, motif=('wave', .024, .034, 2.4))
    cut(f, AND(torso(f, .3, .92, .0), np.where(V[:, 2] > 0, .055 + .02 - x, -1)), .006, 5, 'trim', None, 'cloth')
    # ---- wide sleeves
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cut(f, sleeves(f, -.1, .80, sd), .013, 6, 'body', None, 'silk', fold=.005); q = cuff(f, 'fore' + S, -.30, .66, .016, 'body', 'trim', 'silk', 'cloth', flare=(0, .080), rows=8, n=28, trim=.020, cut1=lambda A: .26 * np.cos(A - np.pi * .5) ** 2 * (np.sin(A) < 0) + .06, fold=.006, motif=('wave', .028, .034, 2.4)); f.add(lining(q, .006, 'trim-0.1'))
        for t in (.74, .84): cuff(f, 'fore' + S, t, t + .06, .009, '#d9b04a', None, 'gold', rows=3)
        cuff(f, 'shin' + S, .86, .93, .012, '#d9b04a', None, 'gold', rows=3)
    # ---- the mantle: three points of gold to a side, the longest over the arm
    collar(f, .11, .55, .055, 'body-0.15', '#d9b04a', back=1.0, front=.5, point=.05, line='trim', trim=.012)
    for sd in (1, -1): pauldron(f, sd, 1.35, 2, 'body-0.1', '#d9b04a', 'metal', 'gold', .020, trimw=.018, point=.075, step=.050); S = 'L' if sd > 0 else 'R'; R = f.body.R['arm' + S]; c = P['arm' + S]; cord(f, [c + R @ np.array([sd * .05, .075, 0]), c + R @ np.array([sd * .20, .10, 0]), c + R @ np.array([sd * .33, .20, -.02])], .038, 'arm' + S, '#d9b04a', 'gold', 8, 10, flat=.4, taper=lambda t: 1 - t * .97)
    cut(f, AND(torso(f, .72, 1.0, .10), np.where(V[:, 2] > 0, x - .03, 1)), .026, 12, '#d9b04a', '#f2dc92', 'gold', 'gold', trim=.010); gem(f, [0, ny - .155, .150], .026, 'spine', (0, .1, 1), 'glow', '#d9b04a', tall=1.3)
    # ---- the robe below, blown back; the sash
    cf = lambda A, d: np.where(np.abs(A) < 2.0, np.abs(A) - (.10 + .55 * d), 1.0)
    skirt(f, hy + .06, .16, flare=.11, off=.010, fold=.014, nf=11, rows=12, cols=54, a='trim', b='body', wa='silk', wb='cloth', trim=.016, legw=.6, seed=2)
    skirt(f, hy + .075, lambda A: .10 + .08 * np.cos(A) + .03 * np.cos(5 * A), flare=.22, off=.022, fold=.026, nf=7, rows=14, cols=60, a='body', b='trim', wa='silk', wb='cloth', line='body-0.45', cutf=cf, trim=.024, motif=('wave', .034, .050, 2.6), back=.12, legw=.45, seed=6)
    band(f, hy + .085, .130, .028, 'trim', 'silk', '#d9b04a', 'gold', trim=.008, fold=.008, ff=22); gem(f, [0, hy + .085, g(hy + .08, 0) + .030], .034, 'hips', a='glow', setting='#d9b04a')
    tabard(f, 'tabF', 1, .070, .62, 'trim', '#d9b04a', .035, hem='tail', trim=.012, motif=('wave', .018, .030, 2.4), off=.05); cape(f, 'cape', 'trim', ny - .05, .22, 1.05, 'cape-0.3', .50, .085, .030, 5, trim=.020, wb='cloth')
    # ---- hair, crown
    ln = dict(hi=.05, side=.1); haircap(f, 'hair-0.1', .010, **ln); S = scalp(f); spikes(f, 'hair', .20, 6, 17, .034, 5, .55, 1.25, .16, **ln)
    cy = S.line(0, **ln) + .012; A = np.linspace(-np.pi, np.pi, 37); cord(f, [[np.sin(a) * (S.half + .024), cy + .018 - .018 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .026)] for a in A], .012, 'head', '#d9b04a', 'gold', steps=40, taper=lambda t: 1.0)
    for a in np.linspace(-1.5, 1.5, 7): at = np.array([np.sin(a) * (S.half + .026), cy + .020 - .018 * np.cos(a), S.c[2] + np.cos(a) * (S.front - S.c[2] + .028)]); l = .115 - .05 * abs(a) / 1.5; cord(f, [at, at + [np.sin(a) * .02, l * .6, np.cos(a) * .02], at + [np.sin(a) * .015, l, np.cos(a) * .010]], .016, 'head', '#d9b04a', 'gold', 6, 7, flat=.4, taper=lambda t: 1 - .95 * t)
    gem(f, [0, cy + .008, S.front + .030], .020, 'head', a='glow', setting='#d9b04a'); return f
