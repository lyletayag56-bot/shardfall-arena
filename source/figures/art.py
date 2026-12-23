"""The colours of a figure. It is photographed flat, from the front and the back (guide); a painter (ai/painter.py: an open image model)
paints over those pictures in the hand the game is drawn in; what comes back is laid on the figure's own sheet (project), every spot of it
taken from the picture that sees it best."""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
import paint as PT
from view import View, bilinear, lin, srgb, hexc, oklab, colour

BG = np.array([.72, .74, .77])


def pals(D, look):
    c = np.array([lin(hexc(colour(look, s))) for s, _ in D['slots']]); return c[D['sa']], c[D['sb']]


def guide(D, look, v, flat=.0):
    """the figure as view v sees it, its colours laid in and lit softly from above"""
    E = D['G']; tid, zb, bar = v.raster(E['V'], E['F']); m = tid >= 0; f = E['F'][tid[m]]; b = bar[m]; I = lambda A: (A[f] * b[..., None]).sum(1); uv = I(E['UV']); n = I(E['N']); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    sz = D['S'].shape[1]; L, G, sh, B = (bilinear(D['S'][k], uv[:, 0] * sz, uv[:, 1] * sz) for k in range(4)); ca, cb = pals(D, look); p = E['PI'][tid[m]]; G = np.clip((G - .35) / .3, 0, 1)[:, None]; c = ca[p] * (1 - G) + cb[p] * G if E.get('VC') is None else I(E['VC'])
    key = v.d * .62 + v.u * .74 - v.r * .30; key /= np.linalg.norm(key); q = np.clip(n @ key, 0, 1); sh = (sh - .5) * 2; lit = (.44 + .66 * q) * (1 + np.clip(sh, -.7, .3) * .7) * (1 - flat) + flat; c = c * ((L * 2) ** 2)[:, None] * (lit[:, None] * [1.0, .985, .96] + (1 - np.minimum(lit, 1))[:, None] * [.02, .04, .10]) + B[:, None] * cb[p] * .5
    out = np.tile(lin(BG), (v.h, v.w, 1)); out[m] = c
    z = np.where(m, zb, -9.0); mx = ndimage.maximum_filter(z, 3); e = (mx - z > .035) & m; out[e] *= .45       # a dark line where one thing passes before another
    return srgb(out), tid, zb


def part(D, arm):
    """only the body, or only what it carries (arms.py), as a figure of its own"""
    if not np.any(D.get('arm', 0)): return D
    E = dict(D); q = D['arm'][D['PI']] == bool(arm); E['F'], E['PI'] = D['F'][q], D['PI'][q]; g = dict(D['G']); q = D['arm'][g['PI']] == bool(arm); g['F'], g['PI'] = g['F'][q], g['PI'][q]; E['G'] = g; return E


def fit(D, w, h, az, el=0, pad=22, head=None):
    """a view that holds all of the figure (or its head)"""
    V = D['G']['V'][np.unique(D['G']['F'])]; v = View(az, el, w, h, 1.0, [0, 0, 0]); X, Y, _ = v.put(V); x0, x1, y0, y1 = X.min(), X.max(), Y.min(), Y.max(); k = min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0)); at = v.r * ((x0 + x1) / 2 - w / 2) + v.u * (h / 2 - (y0 + y1) / 2); return View(az, el, w, h, k, at)


def arms_view(D, look):
    """what it carries, seen flat from the front, on a picture that suits its shape"""
    A = part(D, 1); V = A['G']['V'][np.unique(A['G']['F'])]; x, y = np.ptp(V[:, 0]), np.ptp(V[:, 1]); r = x / y; w, h = min(((256, 768), (320, 768), (384, 768), (512, 768), (640, 640), (768, 512), (768, 384), (768, 320)), key=lambda q: abs(np.log(q[0] / q[1] / (r * 1.04)))); v = fit(A, w, h, 0, pad=14); return guide(A, look, v)[0], v, A


def pair(D, look, w=512, h=768, az=((0, 8), (180, 24)), k=None):       # (the back from higher up: that is how it is mostly seen)
    D = part(D, 0); vs = [fit(D, w, h, a, e) for a, e in az]; s = min(v.ppm for v in vs); im = []
    for v in vs: v.ppm = s; im.append(guide(D, look, v)[0])
    return np.concatenate(im, 1), vs


def save(im, p): os.makedirs(os.path.dirname(p) or '.', exist_ok=True); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(p)


def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def spots(D):
    """every spot of the figure's sheet: where on it, which triangle, its place and the way it faces"""
    if 'spots' not in D:
        sz = D['S'].shape[1]; tid = np.full((sz, sz), -1, np.int32); bar = np.zeros((sz, sz, 3)); PT.raster(D['UV'].astype(np.float64), D['F'].astype(np.int64), sz, tid, bar); yy, xx = np.nonzero(tid >= 0); t = tid[yy, xx]; b = bar[yy, xx]; f = D['F'][t]
        from scipy.spatial import cKDTree       # (which way a spot faces is taken from all that is about it: a sliver of a triangle knows no better)
        d, j = cKDTree(D['V']).query(D['V'], 14, workers=-1); w = ((D['vp'][j] == D['vp'][:, None]) & (d < .022))[..., None]; Ns = (D['N'][j] * w).sum(1); Ns = np.where((Ns * D['N']).sum(1)[:, None] < 0, D['N'], Ns)
        I = lambda A: (A[f] * b[..., None]).sum(1); P, N = I(D['V']), I(Ns); D['spotc'] = None if D.get('VC') is None else I(D['VC']); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; D['spots'] = yy, xx, t, P, N
    return D['spots']


def undercoat(D, look):
    """the colour each spot has before anyone has painted it, softly shaded"""
    yy, xx, t, P, N = spots(D); L, G, sh, B = (D['S'][k][yy, xx] for k in range(4)); ca, cb = pals(D, look); p = D['PI'][t]; fl = np.array([q in ('face', 'skin', 'hair') for q in D['paints']])[p]; L = np.where(fl, .5, L); G = np.where(fl, 0, np.clip((G - .35) / .3, 0, 1)); c = ca[p] * (1 - G[:, None]) + cb[p] * G[:, None] if D.get('spotc') is None else D['spotc']
    q = np.clip(N @ [0, .8, .6], -.3, 1); c = c * ((L * 2) ** 2 * (.62 + .42 * q) * (1 + np.clip((sh - .5) * 2, -.7, .3) * .7))[:, None]; slot = np.where(G > .5, D['sb'][p], D['sa'][p]); return c, slot, G, B


def shifts(D, look, pic, v):
    """how far each part's colour (not its lightness) has gone in this picture: part -> (how far, over how many dots)"""
    from view import oklab as lab
    g, tid, _ = guide(D, look, v); m = tid >= 0; d = (lab(lin(pic)) - lab(lin(g)))[..., 1:]; p = np.where(m, D['sa'][D['G']['PI'][np.maximum(tid, 0)]], -1); return {int(q): (float(np.linalg.norm(np.median(d[p == q], 0))), int((p == q).sum())) for q in np.unique(p[p >= 0])}


def true_to(D, look, pic, v, m, s=9, lo=.050, hi=.088, no=()):
    """where the painter has kept a part's colour (1) and where it has made something else of it (0): not spot by spot, for ornament is welcome, but
    by the tone of each neighbourhood, against what that colour has mostly become"""
    from view import oklab as lab
    g, tid, _ = guide(D, look, v); a, b = lab(lin(pic))[..., 1:], lab(lin(g))[..., 1:]; w = ndimage.gaussian_filter(m.astype(float), s) + 1e-6; bl = lambda x: ndimage.gaussian_filter(np.where(m, x, 0), s) / w; d = np.stack([bl(a[..., i] - b[..., i]) for i in (0, 1)], -1); g0 = tid >= 0; p = np.where(m & g0, D['sa'][D['G']['PI'][np.maximum(tid, 0)]], -1); out = np.ones(m.shape)
    if D.get('VC') is not None:       # (coloured corner by corner: only what is plainly another colour is refused, and thin things (thorns, claws) where the empty background lies on them)
        out = 1 - sstep(.13, .21, np.linalg.norm(d, axis=-1)); e = np.concatenate([pic[:, :10], pic[:, -10:]], 1); bg = ndimage.gaussian_filter1d(np.median(e, 1), 12, axis=0)[:, None]; bare = (np.abs(pic - bg).max(-1) < .11) & (np.abs(lab(lin(pic))[..., 0] - lab(lin(g))[..., 0]) > .14); out = np.where(ndimage.binary_dilation(bare, iterations=2), 0, out); return np.where(m, out, 0)
    for q in np.unique(p[p >= 0]): u = p == q; c = np.median(d[u], 0); out[u] = (1 - sstep(lo, hi, np.linalg.norm(d[u] - c, axis=1))) * (0 if q in no else 1)
    # where the painter has let the empty background show through (a hole in a cloak that is none): flat, and of the background's own grey
    e = np.concatenate([pic[:12].reshape(-1, 3), pic[:, :10].reshape(-1, 3), pic[:, -10:].reshape(-1, 3)]); bg = np.median(e, 0); gy = pic.mean(-1); mu = ndimage.uniform_filter(gy, 5); sd = np.sqrt(np.maximum(ndimage.uniform_filter(gy * gy, 5) - mu * mu, 0)); hole = (np.abs(pic - bg).max(-1) < .085) & (sd < .022); hole = ndimage.binary_dilation(ndimage.binary_opening(hole, iterations=1), iterations=4); out = np.where(hole, 0, out)
    return np.where(m, out, 0)


def project(D, look, pics, say=None):
    """pics: [(picture as shown, its view, how much it counts)]: the paint laid on the sheet; the rest filled out from what lies next to it"""
    from scipy.spatial import cKDTree
    yy, xx, t, P, N = spots(D); base, slot, G, B = undercoat(D, look); pics = [(*q, 0) if len(q) == 3 else q for q in pics]; ar = np.asarray(D.get('arm', np.zeros(len(D['paints']), bool)))[D['PI'][t]]; sh = [shifts(part(D, q[3]), look, q[0], q[1]) for q in pics]; hd = np.array([q == 'face' for q in D['paints']])[D['PI'][t]]; acc = np.zeros((len(t), 3)); ws = np.zeros(len(t)); says = []
    for i, (pic, v, k, arm) in enumerate(pics):
        E = part(D, arm); no = [q for q, (c, n) in sh[i].items() if c > .075 and any(o is not sh[i] and q in o and o[q][1] > 150 and o[q][0] < .6 * c for o in sh)]; gt, zb, _ = v.raster(E['V'], E['F']); m = gt >= 0; tr = true_to(E, look, pic, v, m, no=no); k = k * tr; tell = f"{'arms' if arm else 'fbxyz'[i]} {100 * (tr[m] > .5).mean():.0f}% true" + (' (not: ' + ', '.join(D['slots'][q][0] for q in no) + ')' if no else ''); says.append(tell); z = np.where(m, zb, -9.0); inn = ndimage.binary_erosion(m, iterations=4); ix = ndimage.distance_transform_edt(~inn, return_distances=False, return_indices=True); I = lin(pic)[ix[0], ix[1]]
        far = sstep(.09, .02, ndimage.maximum_filter(z, 9) - z); X, Y, Z = v.put(P); xi, yi = np.clip(X.astype(int), 0, v.w - 1), np.clip(Y.astype(int), 0, v.h - 1); see = Z >= z[yi, xi] - .012 - .02 * (1 - np.clip(N @ v.d, 0, 1)); fc = np.clip(N @ v.d, 0, 1)
        w = see * np.where(hd, sstep(.24, .56, fc), sstep(.22, .70, fc)) ** 1.5 * (.04 + .96 * far[yi, xi]) * k[yi, xi]; inside = (X > 1) & (X < v.w - 2) & (Y > 1) & (Y < v.h - 2); w = w * inside * (ar == bool(arm)); acc += w[:, None] * bilinear(I, X, Y); ws += w
    best = np.zeros(len(t)); [np.maximum(best, np.clip(N @ v.d, 0, 1) * (ws > .1), out=best) for _, v, *_ in pics]; got = ws > .06; col = np.where(got[:, None], acc / np.maximum(ws, 1e-6)[:, None], 0)
    # what no picture saw well: its own undercoat, moved to where the paint next to it (of the same colour) went
    lb = np.log(base + .004); lc = np.log(col + .004); out = np.where(got[:, None], col, 0.0)
    for s in np.unique(slot):
        a = (slot == s) & got; u = (slot == s) & (ws < .5)
        if not u.any(): continue
        if a.sum() < 20: out[u & ~got] = base[u & ~got]; continue
        ia = np.nonzero(a & (ws > .3) & (best > .62))[0]; ia = ia if len(ia) > 60 else np.nonzero(a & (ws > .15))[0]; ia = ia if len(ia) > 20 else np.nonzero(a)[0]
        # (from its plain paint, not from the ornament on it)
        la = oklab(np.clip(col[ia], 0, 1)); c0 = np.median(la, 0); d0 = np.hypot(la[:, 1] - c0[1], la[:, 2] - c0[2]) + .35 * np.abs(la[:, 0] - c0[0]); pl = d0 < max(.055, np.percentile(d0, 40)); ia = ia[pl] if pl.sum() > 60 else ia
        if len(ia) > 60000: ia = np.random.default_rng(1).choice(ia, 60000, replace=False)
        iu = np.nonzero(u)[0]; d, j = cKDTree(np.concatenate([P[ia], N[ia] * .10], 1)).query(np.concatenate([P[iu], N[iu] * .10], 1), min(24, len(ia)), workers=-1); q = 1 / (d + .012) ** 1.5; q /= q.sum(1, keepdims=True); mv = ((lc[ia] - lb[ia])[j] * q[..., None]).sum(1); sk = np.array([q_ in ('face', 'skin') for q_ in D['paints']])[D['PI'][t[iu]]][:, None]; mv = np.where(sk, .25 * mv + .75 * np.median((lc[ia] - lb[ia])[best[ia] > .8] if (best[ia] > .8).sum() > 50 else lc[ia] - lb[ia], 0), mv); fill = np.exp(lb[iu] + np.clip(mv, -1.6, 1.6)) - .004; Y = [.2126, .7152, .0722]; nb = (col[ia][j] * q[..., None]).sum(1); lr = (base[iu] @ Y + .01) / ((base[ia] @ Y)[j] * q).sum(1).__add__(.01); fill = np.where(sk, fill, nb * np.clip(lr, .5, 1.5)[:, None])       # (the paint beside it, as light or dark as its own undercoat is beside theirs)
        k = sstep(.02, .45, ws[iu])[:, None]; out[iu] = np.where(got[iu][:, None], out[iu], 0) * k + fill * (1 - k)
    own = np.asarray(D.get('own', np.zeros(len(D['paints']), bool)))[D['PI'][t]] & (ws < .5); out[own] = base[own]       # (a dark face in a hood is dark all round)
    out = np.clip(out, 0, 1.5); sz = D['S'].shape[1]; T = np.zeros((sz, sz, 3)); mk = np.zeros((sz, sz), bool); T[yy, xx] = out; mk[yy, xx] = True; ix = ndimage.distance_transform_edt(~mk, return_distances=False, return_indices=True); T = T[ix[0], ix[1]]
    # where the brush went over an edge (a fringe on a brow, a rim on a plate), a spot belongs to the thing whose colour it has
    if D.get('VC') is None: slot = strayed(D, out, slot, G, got & (ws > .25), P, (yy, xx), sz)
    elif D.get('dye'):       # (a beast the game shows in another colour as well: the runes painted on it burn in the colour of its crystals)
        L = oklab(np.clip(out, 0, 1)); lit = [s for s in np.unique(slot) if D['slots'][s][1] == 'glow']; rest = np.isin(slot, lit, invert=True); mid = np.median(L[rest & got], 0)
        for s in lit: c = np.median(L[(slot == s) & got], 0)[1:]; u = c / max(np.linalg.norm(c), 1e-6); al = (L[:, 1:] - mid[1:]) @ u; ac = np.abs((L[:, 1:] - mid[1:]) @ np.array([-u[1], u[0]])); slot = np.where(rest & (al > .045) & (al > ac) & (L[:, 0] > mid[0] - .02), s, slot)
    # what colour each of its colours came out as, for painting it over in another's
    pal = {}
    for s in np.unique(slot): a = (slot == s) & (np.abs(G - .5) > .4); a = a if a.sum() > 30 else slot == s; pal[int(s)] = np.median(out[a], 0)
    D['slot'] = slot; D['ws'] = ws
    if say: print('  painted from life: %d%%;' % (100 * got.mean()), ', '.join(says))
    D['T'], D['pal'] = T, pal; return T


def strayed(D, out, slot, G, ok, P, at, sz):
    """which of its colours each spot is really in: its own, or that of something within a few centimetres, if its paint is plainly that one's"""
    from scipy.spatial import cKDTree
    L = oklab(np.clip(out, 0, 1)); L = L * [.55, 1, 1]; own = np.abs(G - .5) > .4; S = np.unique(slot); C = np.zeros((S.max() + 1, 3)); have = np.zeros(S.max() + 1, bool)
    for s in S:
        a = (slot == s) & ok & own
        if a.sum() > 60: C[s] = np.median(L[a], 0); have[s] = True
    ix = np.nonzero(ok & own & have[slot])[0]
    if len(ix) < 100: return slot
    d0 = np.linalg.norm(L[ix] - C[slot[ix]], axis=1); best = slot[ix].copy(); bd = d0 * .50; hair = np.array([w == 'hair' for _, w in D['slots']]); face = np.array([p in ('face', 'skin') for p in D['paints']])[D['PI'][D['spots'][2]]][ix]
    if 'eyes' in D: e0, e1, ew = D['eyes']; eye = np.minimum(np.linalg.norm((P[ix] - e0) * [1, 1.5, 1], axis=1), np.linalg.norm((P[ix] - e1) * [1, 1.5, 1], axis=1)) < ew * 1.75; d0 = np.where(eye & face, 0, d0)       # (eyes are left as they are)
    for s in S:
        if not have[s]: continue
        dc = np.linalg.norm(L[ix] - C[s], axis=1); q = np.nonzero((dc < bd) & (d0 > .085) & (slot[ix] != s))[0]
        if not len(q): continue
        # (locks painted on a brow, not the shade under a chin)
        t = ix[slot[ix] == s]; t = t[np.random.default_rng(2).permutation(len(t))[:9000]]; far = np.where(face[q] & hair[s], np.where(P[ix[q], 1] > (D['eyes'][0][1] - .050 if 'eyes' in D else -9), .10, 0.0), .035); d, _ = cKDTree(P[t]).query(P[ix[q]], workers=-1); q = q[d < far]; best[q] = s; bd[q] = dc[q]
    # ornament the painter added of its own accord (gold thread on a coat, runes on a blade) goes with whatever else is of that colour, wherever it is: the trim, the glow
    fine = np.array([w in ('gold', 'metal', 'glow', 'crystal', 'silk', 'cloth') for _, w in D['slots']]); lit = np.array([w in ('glow', 'crystal') for _, w in D['slots']]); turn = np.linalg.norm(L[ix, 1:] - C[slot[ix], 1:], axis=1); cr = np.linalg.norm(L[ix, 1:], axis=1); orn = (turn > .075) & (cr > .050) & ~face & ~hair[slot[ix]] & (best == slot[ix]); od = np.full(len(ix), 9.0); ob = best.copy()
    for s in S:
        if not have[s] or not fine[s] or np.linalg.norm(C[s, 1:]) < .045: continue
        dc = np.linalg.norm((L[ix] - C[s]) * ([.40, 1, 1] if lit[s] else 1), axis=1); lim = .125 if lit[s] else .060 if D['slots'][s][1] == 'gold' else .040; q = orn & (dc < lim) & (dc < od) & (dc < .6 * d0) & (slot[ix] != s); ob[q] = s; od[q] = dc[q]
    og = od < 9; best[og] = ob[og]; go = np.zeros(len(slot), bool); go[ix[og]] = True
    new = slot.copy(); new[ix] = best; ch = new != slot
    # only in patches, not in specks
    M = np.zeros((sz, sz), np.float32); M[at] = ch; M = ndimage.uniform_filter(M, 5)[at]; return np.where(ch & (M > np.where(go, .20, .45)), new, slot)


def look3(D, T, v, bg=BG):
    """the painted figure as a view sees it, as a check"""
    tid, zb, bar = v.raster(D['V'], D['F']); m = tid >= 0; f = D['F'][tid[m]]; uv = (D['UV'][f] * bar[m][..., None]).sum(1); sz = T.shape[0]; out = np.tile(lin(bg), (v.h, v.w, 1)); out[m] = bilinear(T, uv[:, 0] * sz, uv[:, 1] * sz); return srgb(out)


def say(who, side):
    """what the painter is told: the front with the face, the back with only what can be seen from there"""
    if side == 'f': return f'Repaint this character as a finished high quality hero from a mobile MOBA game. Keep exactly the same pose, proportions, outline, position and outfit. Rich hand-painted textures with painted light and shade: {who}. Crisp clean details, soft even studio light, same plain grey background.'
    return f'Repaint this character, seen from behind and a little from above, as a finished high quality hero from a mobile MOBA game. Keep exactly the same pose, proportions, outline, position, seams and edges, and the colour every part has now. Add no new parts and no openings. Rich hand-painted textures with painted light and shade: {who}. Crisp clean details, soft even studio light, same plain grey background.'
