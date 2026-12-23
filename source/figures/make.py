"""make.py guide <what> <names...>    pictures for the painter, and what it is to be told: work/ai/g/<name>_*.png, work/ai/jobs/<name>.jsonl
make.py lay   <what> <names...>    the painted pictures laid on: models/<name>.fig, art/*.prop
what: hero (heroes/*.py, with what they carry once <name>_w is painted) | arms (what they carry: guide only) | thing (soldiers, beasts: things.py) | keep (towers and
shrines) | rocks. A painted picture is looked for in ../art/painted/<name>.webp, else in work/ai/o/<name>.png. See README.md beside this file.
WORK: another folder to work in than ../work; OUT: another than the page's own (where models/ and art/ are); MH_DATA: MakeHuman's data folder."""
import sys, os, json, time, importlib, importlib.util as iu, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.environ.get('WORK', HERE + '/../work'); OUT = os.environ.get('OUT', HERE + '/../..'); PAINTED = HERE + '/../art/painted'
os.environ.setdefault('NUMBA_CACHE_DIR', WORK + '/nbc'); sys.path[:0] = [HERE, HERE + '/props']; import art, arms, things, props
for d in ('ai/g', 'ai/o', 'ai/jobs', 'beasts'): os.makedirs(f'{WORK}/{d}', exist_ok=True)
for d in ('models', 'art'): os.makedirs(f'{OUT}/{d}', exist_ok=True)
things.SHAPES = WORK + '/beasts/'; LOOKS = json.load(open(HERE + '/looks.json'))
where = lambda n: next((p for p in (f'{PAINTED}/{n}.webp', f'{WORK}/ai/o/{n}.png') if os.path.exists(p)), None)
painted = lambda n: np.asarray(Image.open(where(n)).convert('RGB'), float) / 255
def jobs(k, J): open(f'{WORK}/ai/jobs/{k}.jsonl', 'w').write(''.join(json.dumps(dict(p='5', force=1, **j)) + '\n' for j in J))
def shot(im, n): art.save(im, f'{WORK}/ai/g/{n}.png')
def sheet(name): sp = iu.spec_from_file_location('sheet_' + name, f'{HERE}/props/{name}.py'); m = iu.module_from_spec(sp); sp.loader.exec_module(m); return m


def hero(k, lay):
    m = importlib.import_module('heroes.' + k); f = m.make(); aw = lay and k in arms.ARMS and where(k + '_w'); f = arms.arm(f) if aw else f; D = f.unfold(); look = LOOKS[k]; im, vs = art.pair(D, look); w = vs[0].w
    if not lay: [shot(im[:, i * w:(i + 1) * w], f'{k}_{n}') for i, n in enumerate('fb')]; return jobs(k, [dict(out=f'o/{k}_{n}.png', w=w, h=vs[0].h, seed=getattr(m, 'SEED', 7), refs=[f'g/{k}_{n}.png'], prompt=art.say(m.SAY if n == 'f' else m.BACK, n)) for n in 'fb'])
    pics = [(painted(k + '_f'), vs[0], 1.0), (painted(k + '_b'), vs[1], 1.0)]
    if aw: _, va, A = art.arms_view(D, look); P = painted(k + '_w'); pics += [(P, va, 1.0, 1), (P[:, ::-1], art.fit(A, va.w, va.h, 180, 0, 14), 1.0, 1)]
    art.project(D, look, pics, say=1); f.write(f'{OUT}/models/{k}.fig')


def weapon(k, lay):
    from kit import person
    f = person(k, 'm', 'lean', 2.0); f.key = k; f.pieces = []; arms.arm(f); D = f.unfold(); im, v, A = art.arms_view(D, LOOKS[k]); shot(im, k + '_w'); jobs(k + '_w', [dict(out=f'o/{k}_w.png', w=v.w, h=v.h, seed=7, refs=[f'g/{k}_w.png'], prompt=arms.say(k))])


def thing(k, lay):
    f = things.MAKE[k]() if k in things.MAKE else things.get(k); look = getattr(f, 'look', things.LOOK); D = f.unfold(7000 if k == 'golgoth' else 2000); az = getattr(f, 'views', None) or things.VIEWS.get(k, ((0, 30), (180, 42))); W, H = getattr(f, 'cell', (512, 512)); vs = [art.fit(D, W, H, a, e, 16) for a, e in az]; s = min(v.ppm for v in vs)
    for v in vs: v.ppm = s
    if lay: art.project(D, look, [(painted(f'{k}_{n}'), vs[i], 1.0) for i, n in enumerate('fb')], say=1); return f.write(f'{OUT}/models/{k}.fig')
    sy = getattr(f, 'say', None) or things.SAYT[k]; [shot(art.guide(D, look, vs[i])[0], f'{k}_{n}') for i, n in enumerate('fb')]; jobs(k, [dict(out=f'o/{k}_{n}.png', w=W, h=H, seed=7, refs=[f'g/{k}_{n}.png'], prompt=things.say(sy[i], n, getattr(f, 'thing', 'creature'))) for i, n in enumerate('fb')])


def keep(_, lay):
    m = sheet('keep'); s = m.make(); V = s.single(m.CELLS)
    if not lay: [shot(s.photo(v, i, extra=m.moss), 'k_' + n) for n, (v, i) in V.items()]; return jobs('keep', [dict(out=f'o/k_{n}.png', w=v.w, h=v.h, seed=m.SEED, refs=[f'g/k_{n}.png'], prompt=m.SAY[n]) for n, (v, i) in V.items()])
    s.project([(i, v) for n, (v, i) in V.items()], {i: painted('k_' + n) for n, (v, i) in V.items()}); s.write(f'{OUT}/art/keep0.prop'); s.T = s.turned_to('#2f7fd0', '#c8323a'); open(f'{OUT}/art/keep1.webp', 'wb').write(s.picture())       # (the foes' are the same shapes in the same paint, its blue turned to red)


def rocks(_, lay):
    m = sheet('rocks'); s = m.make(); vs = s.layout(3, 384)
    if lay: s.project(vs, painted('rocks')); return s.write(f'{OUT}/art/rocks.prop')
    G = s.guide(vs, extra=getattr(m, 'moss', None)); shot(G, 'rocks'); jobs('rocks', [dict(out='o/rocks.png', w=G.shape[1], h=G.shape[0], seed=getattr(m, 'SEED', 7), refs=['g/rocks.png'], prompt=m.PROMPT)])


if __name__ == '__main__':
    do, what = sys.argv[1:3]; F = dict(hero=hero, arms=weapon, thing=thing, keep=keep, rocks=rocks)[what]
    names = sys.argv[3:] or (sorted(x[:-3] for x in os.listdir(HERE + '/heroes') if x.endswith('.py')) if what == 'hero' else sorted(arms.ARMS) if what == 'arms' else sorted(things.MAKE) + ['u_' + n for n in things.BEASTS if n != 'golgoth'] + ['golgoth'] if what == 'thing' else [what])
    for k in names: t = time.time(); F(k, do == 'lay'); print(k, '%.0f s' % (time.time() - t), flush=True)
