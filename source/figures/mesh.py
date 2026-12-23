"""Pieces: what a hero is put together from. Each is a skin of triangles tied to bones, in one or two of the hero's colours, that knows
how far each of its corners is from its hem and how freely it hangs. Cut from the body (shell), or drawn as a sheet, a tube, a lock."""
import numpy as np
from scipy import sparse
from scipy.sparse import csgraph
from scipy.spatial import cKDTree


def norm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F[:, i], n)
    return norm(N)


def tris(Q): Q = np.asarray(Q); return np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])


class Piece:
    """a, b: the colours it is in (a name in the hero's look, or '#hex', each with '+0.2' or '-0.2' after it for lighter or darker); b is where the
    paint puts it (trim, lips, iris). wa, wb: what the two are made of. paint: how it is painted (paint.py), with what is said in opt."""
    def __init__(self, V, F, W, a='body', b=None, wa='cloth', wb=None, paint='cloth', **opt):
        self.V = np.asarray(V, float); self.F = np.asarray(F, int); self.W = np.asarray(W, np.float32); n = len(self.V)
        self.a, self.b, self.wa, self.wb, self.paint, self.opt = a, b or a, wa, wb or wa, paint, opt
        self.at = dict(hd=np.full(n, 9.0), hs=np.zeros(n), fl=np.zeros(n), u=np.zeros(n), v=np.zeros(n)); self.N = None

    def copy(self):
        q = Piece(self.V.copy(), self.F.copy(), self.W.copy(), self.a, self.b, self.wa, self.wb, self.paint, **self.opt); q.at = {k: v.copy() for k, v in self.at.items()}; q.N = None if self.N is None else self.N.copy(); return q

    def compact(self):
        u, inv = np.unique(self.F, return_inverse=True); self.F = inv.reshape(-1, 3); self.V = self.V[u]; self.W = self.W[u]; self.at = {k: v[u] for k, v in self.at.items()}
        if self.N is not None: self.N = self.N[u]
        return self

    def nrm(self): return self.N if self.N is not None else normals(self.V, self.F)

    def flip(self): self.F = self.F[:, ::-1].copy(); return self

    def join(self, *o):
        for q in o:
            n = len(self.V); self.V = np.concatenate([self.V, q.V]); self.F = np.concatenate([self.F, q.F + n]); self.W = np.concatenate([self.W, q.W])
            for k in set(self.at) | set(q.at): self.at[k] = np.concatenate([self.at.get(k, np.zeros(n)), q.at.get(k, np.zeros(len(q.V)))])
        self.N = None; return self


def clip(p, f, iso=0.0):
    """what of a piece lies where the field f (a number for each corner) is above iso, cut clean along the line"""
    s = np.asarray(f, float) - iso; s = np.where(np.abs(s) < 1e-7, 1e-7, s); F = p.F; c = (s[F] > 0).sum(1); out = [F[c == 3]]; new, key = [], {}; n0 = len(p.V)
    def cut(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in key: key[k] = n0 + len(new); t = s[k[0]] / (s[k[0]] - s[k[1]]); new.append((k[0], k[1], t))
        return key[k]
    add = []
    for t in F[(c == 1) | (c == 2)]:
        i = [j for j in range(3) if s[t[j]] > 0]
        if len(i) == 1: a, b, d = t[i[0]], t[(i[0] + 1) % 3], t[(i[0] + 2) % 3]; add.append([a, cut(a, b), cut(a, d)])
        else:
            o = ({0, 1, 2} - set(i)).pop(); a, b, d = t[o], t[(o + 1) % 3], t[(o + 2) % 3]; x, y = cut(a, b), cut(a, d); add += [[x, b, d], [x, d, y]]
    if add: out.append(np.array(add, int))
    F2 = np.concatenate(out)
    if new:
        A = np.array([q[0] for q in new]); B = np.array([q[1] for q in new]); T = np.array([q[2] for q in new])[:, None]; mix = lambda X: np.concatenate([X, X[A] * (1 - T) + X[B] * T]) if X.ndim > 1 else np.concatenate([X, X[A] * (1 - T[:, 0]) + X[B] * T[:, 0]])
        q = Piece(mix(p.V), F2, mix(p.W), p.a, p.b, p.wa, p.wb, p.paint, **p.opt); q.at = {k: mix(v) for k, v in p.at.items()}; q.N = None if p.N is None else norm(mix(p.N))
    else: q = p.copy(); q.F = F2
    return q.compact()


def adj(n, F):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr(); A.data[:] = 1; return A


def weld(V, tol=1e-5):
    _, i, inv = np.unique(np.round(V / tol).astype(np.int64), axis=0, return_index=True, return_inverse=True); return i, inv.reshape(-1)


def smooth(V, F, k=3, lam=.5, pin=None):
    A = adj(len(V), F); d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]; V = V.copy()
    for _ in range(k):
        L = A @ V / d - V
        if pin is not None: L[pin] = 0
        V += lam * L
    return V


def border(F):
    """the open edges of a skin, as loops of corners in order"""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); m = e.max() + 1 if len(e) else 1; k = e[:, 0] * m + e[:, 1]; r = e[:, 1] * m + e[:, 0]; o = e[~np.isin(k, r)]
    nx = {}
    for a, b in o: nx.setdefault(a, []).append(b)
    L = []
    while nx:
        a = next(iter(nx)); l = [a]
        while True:
            t = nx.get(l[-1])
            if not t: break
            b = t.pop();
            if not t: del nx[l[-1]]
            if b == l[0]: break
            l.append(b)
        if len(l) > 2: L.append(np.array(l))
    return L


def hem_dist(p, only=None, step=.004):
    """how far each corner is from the open edge (hd) and how far along the edge that is (hs). only: which of its edges count, told by their middle"""
    pts, arc = [], []
    for l in border(p.F):
        P = p.V[l]
        if only and not only(P.mean(0), P): continue
        P = np.concatenate([P, P[:1]]); d = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(d)]); t = np.arange(0, s[-1], step)
        pts.append(np.stack([np.interp(t, s, P[:, i]) for i in range(3)], 1)); arc.append(t)
    if pts: d, i = cKDTree(np.concatenate(pts)).query(p.V); p.at['hd'] = d; p.at['hs'] = np.concatenate(arc)[i]
    return p


def lip(p, t=.006, deep=.012, only=None):
    """turns the open edges in, so that cloth and plate show a thickness"""
    N = p.nrm()
    for l in border(p.F):
        if only and not only(p.V[l].mean(0), p.V[l]): continue
        n0 = len(p.V); P = p.V[l]; n = N[l]; fwd = np.roll(P, -1, 0) - np.roll(P, 1, 0); inn = norm(np.cross(n, fwd)); m = len(l)       # (into the piece from its edge)
        R1 = P - n * t; R2 = P - n * t * 1.1 + inn * deep; i = np.arange(m); j = (i + 1) % m
        p.V = np.concatenate([p.V, P, R1, R1, R2]); a, b = n0 + i, n0 + j; F = [np.stack([l[j] * 0 + b, a, n0 + m + i], 1), np.stack([b, n0 + m + i, n0 + m + j], 1), np.stack([n0 + 2 * m + j, n0 + 2 * m + i, n0 + 3 * m + i], 1), np.stack([n0 + 2 * m + j, n0 + 3 * m + i, n0 + 3 * m + j], 1)]
        p.F = np.concatenate([p.F] + F)
        for _ in range(4): p.W = np.concatenate([p.W, p.W[l]])
        for k, v in p.at.items(): p.at[k] = np.concatenate([v, v[l], v[l], v[l], v[l]])
        if p.N is not None: p.N = None
        N = np.concatenate([N, -inn, -inn, -n, -n])
    p.N = N; return p


def lining(p, t=.005, a=None, dark=-.35):
    """the inside of something open (a coat, a cloak), turned the other way and a little darker"""
    q = p.copy(); N = p.nrm(); q.V = p.V - N * t; q.F = p.F[:, ::-1].copy(); q.N = -N; q.a = a or shade(p.a, dark); q.b = q.a; q.at['hd'] = np.full(len(q.V), 9.0); q.opt = dict(p.opt, inside=1); return q


def shade(c, k):
    i = max(c.rfind('+'), c.rfind('-')); base, s = (c[:i], float(c[i:])) if i > 0 else (c, 0.0); s = round(s + k, 3); return base + (f'{s:+g}' if s else '')


def thin(p, keep, lock=None):
    """the same piece in fewer triangles (keep: what part of them), its edges held; everything its corners know is read off the first one again"""
    if keep >= .98 or len(p.F) < 60: return p
    import bpy
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    p.compact(); i, inv = weld(p.V, 1e-6); F = inv[p.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]; me = bpy.data.meshes.new('t'); me.from_pydata(p.V[i].tolist(), [], F.tolist()); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = keep; m.use_collapse_triangulate = True
    if lock is not None: g = ob.vertex_groups.new(name='k'); [g.add([j], float(v), 'REPLACE') for j, v in enumerate(np.asarray(lock)[i]) if v > 0]; m.vertex_group = 'k'; m.vertex_group_factor = 1.0; m.invert_vertex_group = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); d = ev.to_mesh(); V = np.zeros(len(d.vertices) * 3); d.vertices.foreach_get('co', V); V = V.reshape(-1, 3); d.calc_loop_triangles(); T = np.zeros(len(d.loop_triangles) * 3, int); d.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    t = BVHTree.FromPolygons([Vector(v) for v in p.V], [tuple(map(int, f)) for f in p.F]); fi = np.zeros(len(V), int); q = np.zeros_like(V)
    for j, v in enumerate(V): h = t.find_nearest(Vector(v)); fi[j] = h[2]; q[j] = h[0]
    A, B, C = (p.V[p.F[fi, k]] for k in range(3)); v0, v1, v2 = B - A, C - A, q - A; d00, d01, d11, d20, d21 = (np.einsum('ij,ij->i', a, b) for a, b in ((v0, v0), (v0, v1), (v1, v1), (v2, v0), (v2, v1))); dn = np.maximum(d00 * d11 - d01 * d01, 1e-18); v = np.clip((d11 * d20 - d01 * d21) / dn, 0, 1); w = np.clip((d00 * d21 - d01 * d20) / dn, 0, 1 - v); b = np.stack([1 - v - w, v, w], 1)
    mix = lambda X: (X[p.F[fi]] * (b[..., None] if X.ndim > 1 else b)).sum(1); N = norm(mix(p.nrm())); r = Piece(V, T, mix(p.W), p.a, p.b, p.wa, p.wb, p.paint, **p.opt); r.at = {k: mix(x) for k, x in p.at.items()}; r.N = N; return r


class Skin:
    """the body as something to cut from"""
    def __init__(self, body, nb):
        self.b = body; Q = body.B.groups['body']; self.F = tris(Q); used = np.unique(self.F); self.used = used
        try:       # (the chest is one smooth form under whatever is worn)
            i, d = body.B.target('breast/nipple-point-incr'); m = np.zeros(len(body.V), bool); m[i] = True
            for _ in range(5): m[np.unique(self.F[m[self.F].any(1)])] = True
            m &= np.isin(np.arange(len(m)), used); body.V[used] = smooth(body.V, self.F, 160, .5, ~m)[used]
        except FileNotFoundError: pass
        W = np.zeros((len(body.V), nb), np.float32); W[:, :body.W.shape[1]] = body.W; self.W = W; self.V = body.V; self.N = np.zeros_like(self.V); self.N[used] = normals(self.V, self.F)[used]; self._s = {}
        self._fields()

    def _fields(self):
        """where on the body each corner is: arm (0 shoulder .. 1 elbow .. 2 wrist .. 3 past the knuckles), leg (0 hip .. 1 knee .. 2 ankle .. 3 toes),
        up (0 the hips .. 1 the neck, past 1 the head), ang (round the trunk or the limb: 0 in front, + to its left), side"""
        P, V = self.b.P, self.V; W = self.b.W; from body import BI
        def along(a, b): d = P[b] - P[a]; return (V - P[a]) @ d / (d @ d)
        self.arm = np.full(len(V), -1.0); self.leg = np.full(len(V), -1.0); self.side = np.sign(V[:, 0] + 1e-9)
        for s, k in (('L', 1), ('R', -1)):
            wa = W[:, BI['arm' + s]] + W[:, BI['fore' + s]] + W[:, BI['hand' + s]]; q = along('arm' + s, 'fore' + s); d = P['fore' + s] - P['arm' + s]; ds = np.linalg.norm(V - P['arm' + s] - np.clip(q, 0, 9)[:, None] * d, axis=1); t = np.where(along('fore' + s, 'hand' + s) > 0, 1 + along('fore' + s, 'hand' + s), q); t = np.where(wa > .5, t, np.minimum(t, 1.0) - np.maximum(ds - .075, 0) * 9 * np.clip(1 - wa * 2, 0, 1)); m = V[:, 0] * k > 0; self.arm[m] = t[m]       # (it runs on smoothly over the shoulder, below 0)
            wl = W[:, BI['leg' + s]] + W[:, BI['shin' + s]]; t = np.where(along('shin' + s, 'foot' + s) > 0, 1 + along('shin' + s, 'foot' + s), along('leg' + s, 'shin' + s)); m = (wl > .02) & (V[:, 0] * k > -.02); self.leg[m] = t[m]
        self.wa = sum(W[:, BI[x + s]] for x in ('arm', 'fore', 'hand') for s in 'LR'); self.wl = sum(W[:, BI[x + s]] for x in ('leg', 'shin') for s in 'LR'); self.wh = W[:, BI['head']]
        y0, y1 = P['hips'][1], self.b.J['neck01'][1]; self.up = (V[:, 1] - y0) / (y1 - y0); self.ang = np.arctan2(V[:, 0], V[:, 2] - .0)

    def sm(self, k):
        if k not in self._s:
            V = self.V.copy(); u = self.used; inv = np.zeros(len(V), int); inv[u] = np.arange(len(u)); V[u] = smooth(V[u], inv[self.F], k); self._s[k] = V
        return self._s[k]

    def cut(self, field, off=.008, k=3, post=0, **kw):
        """a garment: what of the body the field is above 0 on, smoothed k times over and standing off it"""
        V = self.sm(k).copy(); N = np.zeros_like(V); N[self.used] = normals(V, self.F)[self.used]; o = off(self) if callable(off) else off
        d = np.einsum('ij,ij->i', V - self.V, N); V += N * np.maximum(o - d, 0)[:, None] if np.isscalar(o) or np.ndim(o) else 0
        if post: u = self.used; inv = np.zeros(len(V), int); inv[u] = np.arange(len(u)); V[u] = smooth(V[u], inv[self.F], post)       # (plate is even, whatever is under it)
        p = Piece(V, self.F, self.W, **kw); p.N = None; p.at['arm'] = self.arm.copy(); p.at['leg'] = self.leg.copy(); p.at['up'] = self.up.copy(); p.at['ang'] = self.ang.copy()
        q = clip(p, field); return q


def tube(path, r, n=8, W=None, cap=True, flat=1.0, up=None, **kw):
    """a round thing along a path: r its thickness at each step (or one for all); flat: how flat it is across"""
    P = np.asarray(path, float); m = len(P); r = np.broadcast_to(np.asarray(r, float), (m,)) if np.ndim(r) < 2 else np.asarray(r); T = norm(np.gradient(P, axis=0)); u = np.asarray(up if up is not None else ([0, 0, 1] if abs(T[0][2]) < .9 else [0, 1, 0]), float); X = []
    a = np.arange(n) / n * 2 * np.pi; V = []; prev = None
    for i in range(m):
        x = np.cross(u if prev is None else np.cross(T[i], prev), T[i]) if prev is None else np.cross(np.cross(T[i], prev), T[i]); x = x / max(np.linalg.norm(x), 1e-9)
        if prev is not None and x @ prev < 0: x = -x
        prev = x; y = np.cross(T[i], x); V.append(P[i] + r[i] * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y * flat))
    V = np.concatenate(V); F = []
    for i in range(m - 1):
        q = i * n + np.arange(n); s = i * n + (np.arange(n) + 1) % n; F += [np.stack([q, s, q + n], 1), np.stack([s, s + n, q + n], 1)]
    uu = np.repeat(np.linspace(0, 1, m), n); vv = np.tile(np.arange(n) / n, m)
    if cap:
        for i, o in ((0, 1), (m - 1, 0)):
            c = len(V); V = np.concatenate([V, P[i:i + 1]]); q = i * n + np.arange(n); s = i * n + (np.arange(n) + 1) % n; F.append(np.stack([np.full(n, c), s, q] if o else [np.full(n, c), q, s], 1)); uu = np.append(uu, i / (m - 1)); vv = np.append(vv, 0)
    W2 = W if np.ndim(W) == 2 and len(W) == len(V) else np.tile(np.atleast_2d(W)[0], (len(V), 1)) if np.ndim(W) == 1 else np.concatenate([np.repeat(W, n, 0)] + ([W[:1], W[-1:]] if cap else []))
    p = Piece(V, np.concatenate(F), W2, **kw); p.at['u'] = uu; p.at['v'] = vv; return p


def sheet(G, W, wrap=False, **kw):
    """a sheet of corners G[row][column] (rows run down from where it hangs)"""
    G = np.asarray(G, float); m, n = G.shape[:2]; V = G.reshape(-1, 3); F = []; c = np.arange(n if wrap else n - 1); d = (c + 1) % n
    for i in range(m - 1): a, b = i * n + c, i * n + d; F += [np.stack([a, a + n, b], 1), np.stack([b, a + n, b + n], 1)]
    p = Piece(V, np.concatenate(F), np.asarray(W).reshape(m * n, -1), **kw); p.at['u'] = np.repeat(np.linspace(0, 1, m), n); p.at['v'] = np.tile(np.linspace(0, 1, n, endpoint=not wrap), m); return p


def curve(P, n):
    """a smooth line of n steps through a few points"""
    P = np.asarray(P, float); m = len(P); Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); t = np.linspace(0, m - 1, n); i = np.minimum(t.astype(int), m - 2); f = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
