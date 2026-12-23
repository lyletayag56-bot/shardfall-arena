"""Bram, the Oathbound Warden: full plate of blue steel edged in gold, great shoulders, a helm with a red crest, a tabard and a cloak of deep blue."""
from kit import *

SAY = 'full heavy plate armour of polished blue-grey steel with engraved gold edges, bright worn metal edges and dark recesses, huge layered shoulder plates, a knight helm with gold cross guard and a tall red feather crest, dark brown beard and stern eyes in the opening of the helm, a deep blue cloth tabard with a golden sunburst emblem, blue cloak, heavy steel gauntlets and boots'
BACK = 'a long deep blue cloak with gold border falling from the shoulders in heavy folds, huge layered blue-grey steel shoulder plates with engraved gold edges, a round steel helm with a tall red feather crest, steel gauntlets and boots'


def make():
    f = person('bram', 'm', 'huge', 2.16, (1, 1)); anime.head(f, jaw=1.12, chin=1.1, eye=.84); s, P, J, ny, hy, x, g = marks(f)
    show(f); anime.eyes(f, '#5b87a8', tilt=.05, open_=.72, lash=.5); anime.brows(f, 'hair-0.3', tilt=.5, thick=1.6); anime.mouth(f, .044, smile=-.2)
    # ---- plate over dark cloth
    cut(f, torso(f, -.1, .98, .6), .008, 8, 'body-0.6', None, 'leather'); cut(f, legs(f, -1, 1.2, 0, .06), .010, 8, 'body-0.6', None, 'leather')
    breast(f, 'body', 'trim', .12, .93, .02, .040, .022, (.88, .05), k=18, trim=.018); band(f, ny - .10, .050, .070, 'trim', 'gold', a0=-1.0, a1=1.0, n=16)
    collar(f, .100, .36, .038, 'body-0.08', 'trim', back=1.0, front=.85, wa='metal', trim=.014, line='body-0.5')
    faulds(f, 3, hy + .075, .075, 'body', 'trim', .034, .016); tasset(f, 'body', 'trim', .78, .40, hy - .02, .30, .060, .055)
    tabard(f, 'tabF', 1, .115, .62, 'cape', 'trim', hem='point', trim=.018, off=.075); tabard(f, 'tabB', -1, .12, .58, 'cape', 'trim', hem='point', trim=.018, off=.06)
    band(f, hy + .095, .070, .050, 'leather', 'leather', 'trim', 'gold', trim=.010); ball(f, [0, hy + .095, g(hy + .09, 0) + .055], .048, 'hips', sz=.45, n=12); gem(f, [0, hy + .095, g(hy + .09, 0) + .070], .020, 'hips', a='#7fc4ff')
    # ---- arms
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; pauldron(f, sd, 1.62, 3, 'body', 'trim', 'metal', 'gold', .026, trimw=.016, point=.035, step=.060, cup=(1.02, 1.05, 1.0)); cuff(f, 'arm' + S, .55, .98, .020, 'body', 'trim', trim=.010, rows=5, **MET); bracer(f, sd, 'body', 'trim', .02, .96, .024, .030, .09, trim=.013); glove(f, sd, 'body-0.35', 1.84, .014, 'metal')
        ball(f, P['fore' + S] + f.body.R['fore' + S] @ np.array([.0, .0, -.062]), .046, 'fore' + S, 'body', 'metal', 10, sz=.8)
        for i in range(3): a = .5 - i * .5; ball(f, P['arm' + S] + f.body.R['arm' + S] @ np.array([sd * (.165 - .03 * abs(i - 1)), .055, .10 * (1 - i)]), .014, 'arm' + S)
    # ---- legs
    for sd in (1, -1): S = 'L' if sd > 0 else 'R'; cuff(f, 'leg' + S, .28, .86, .022, 'body', 'trim', half=140, turn=70, rows=6, trim=.011, cut1=lambda A: .05 * np.cos(A), **MET); greave(f, sd, 'body', 'trim', .02, .95, .026, 180, .06, .013, k=1.15)
    boots(f, .45, 'body-0.12', .022, 'body-0.6', trim=.010, b='trim', wb='gold', toe=.45, heel=.02, w=1.12, paint='metal', wa='metal')
    cape(f, 'cape', 'trim', ny - .02, .16, 1.75, 'cape-0.35', .20, .085, .036, 6, trim=.026)
    for sd in (1, -1): ball(f, [sd * .150, ny - .085, .135], .030, 'spine', sz=.5, n=10)
    # ---- head: the helm, his beard below it
    beard(f, 'hair', .15, 27, .026); S = helm(f, 'body', 'trim', .030, 't', k=16); plume(f, S, '#b8321f', .17, 30, .22, .13, .045, .030)
    for k in (1, -1): tor(f, [k * (S.half + .030), S.e[1] + .02, S.c[2]], .026, .010, ['head'], up=(1, 0, 0)); ball(f, [k * (S.half + .034), S.e[1] + .02, S.c[2]], .018, 'head', sx=.6)
    return f
