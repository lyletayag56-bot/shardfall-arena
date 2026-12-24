/* ============================================================
   3D graphics core (three.js): renderer, lights, the builder of
   shapes, shared materials, procedural textures
   ============================================================ */
const S3 = 0.01, WM = W * S3, TILT = 0.8;      // metres per sim unit · world size in metres · sin(camera pitch)
const TIME = { value: 0 };
const GX = { ok: false, r: null, scene: null, cam: null, sun: null, hemi: null, tex: {}, mat: {}, shadows: true, maxAniso: 1 };

function hash2(a, b, k) { let h = (a * 374761393 + b * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const SHADE_OF = new Map();       // which colour a shade was made from: what a thing is made of goes with its colour, and with every shade of it (wearOf)
function shade(hex, f) {       // f<0 darker, f>0 lighter
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  const q = '#' + ((1 << 24) | (r << 16) | (g << 8) | (b | 0)).toString(16).slice(1); if (q !== hex && !SHADE_OF.has(q)) SHADE_OF.set(q, hex); return q;
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function vnoise(x, y, k) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, k), b = hash2(xi + 1, yi, k), c = hash2(xi, yi + 1, k), d = hash2(xi + 1, yi + 1, k);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const seg01 = (u, a, b) => u <= a ? 0 : u >= b ? 1 : (u - a) / (b - a);
function angLerp(a, b, t) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return a + d * t; }

/* colours are authored in sRGB; three r128 lights in linear space */
const _linC = new Map();
function lin(c) { let v = _linC.get(c); if (!v) { v = new THREE.Color(c); v.convertSRGBToLinear(); _linC.set(c, v); } return v; }

/* ---------- what a thing is made of ----------
   Every corner of what PB builds carries, beside its colour, what it is there: how rough, how much of a metal, which grain it has
   (0: woven, 1: leather and skin, 2: metal, 3: wood, bone, hair: SURF_WEAR in 05aa_surf; 4: hewn stone: the rock of the walls) and how plainly that shows. It is said
   by name (o.m on a part, or PB.wear for all the parts of one colour while a thing is being built), and where nobody said, it is told
   from the colour: a grey that is neither dark nor white is steel, a full warm yellow is gold, the rest is cloth. */
const WEAR = { plain: [0.72, 0, 0, 0.12], cloth: [0.88, 0, 0, 0.6], silk: [0.46, 0, 0, 0.25], skin: [0.56, 0, 1, 0.1], leather: [0.58, 0, 1, 0.62], hide: [0.7, 0, 1, 0.8], steel: [0.36, 0.86, 2, 0.6], iron: [0.52, 0.8, 2, 0.8], gold: [0.3, 0.9, 2, 0.45], wood: [0.74, 0, 3, 0.85], stone: [0.9, 0, 4, 0.85], cut: [0.84, 0, 4, 0.4], bone: [0.5, 0, 3, 0.3], hair: [0.46, 0, 3, 0.6], fur: [0.95, 0, 3, 0.7], gem: [0.08, 0.1, 1, 0], shell: [0.24, 0.1, 1, 0.35], eye: [0.12, 0, 0, 0], paper: [0.92, 0, 3, 0.15] };
const _wearC = new Map();
function wearGuess(hex) {
  let v = _wearC.get(hex); if (v) return v; const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), s = mx ? d / mx : 0; let h = 0; if (d) h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  v = h >= 33 && h <= 53 && s > 0.45 && s < 0.92 && mx > 0.6 ? 'gold' : s < 0.24 && mx > 0.36 && mx < 0.9 && (s < 0.07 || h > 180 && h < 245) ? 'steel' : mx < 0.2 ? 'leather' : 'cloth'; _wearC.set(hex, v); return v;
}
function wearArms(hex) { const w = wearGuess(hex); if (w !== 'cloth') return w; const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx > 190 && mx - mn < 60 ? 'steel' : r > g && g > b && mx < 170 ? 'wood' : 'leather'; }
function wearOf(hex) { const W0 = PB.wear; if (W0) for (let h = hex, i = 0; h && i < 6; i++, h = SHADE_OF.get(h)) if (W0[h]) return W0[h]; return PB.base || wearGuess(hex); }

/* ---------- shapes: rounded, with the edges taken off ----------
   Nothing made is sharp to the last hair: every box and every end of a cylinder has its edges taken off a little (lit across, they
   round the whole thing), and what is round has as many sides as its size asks for (sidesOf; PB.k: fewer on a phone). */
const sidesOf = (r, n, a, b) => Math.max(Math.round(n) || 0, Math.round((a + b * Math.sqrt(Math.max(0, r))) * PB.k));
function boxGeo(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2, b = Math.min(Math.min(w, h, d) * 0.24, 0.035), P = [], N = [], I = [], id = {}, put = (sx, sy, sz, a) => { const k = sx + ',' + sy + ',' + sz + a; if (id[k] != null) return id[k]; P.push(sx * (a === 0 ? x : x - b), sy * (a === 1 ? y : y - b), sz * (a === 2 ? z : z - b)); N.push(a === 0 ? sx : 0, a === 1 ? sy : 0, a === 2 ? sz : 0); return id[k] = P.length / 3 - 1; };
  const tri = (a, b2, c) => { const q = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = q(a), B = q(b2), C = q(c), nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (nx * (A[0] + B[0] + C[0]) + ny * (A[1] + B[1] + C[1]) + nz * (A[2] + B[2] + C[2]) >= 0) I.push(a, b2, c); else I.push(a, c, b2); }, quad = (a, b2, c, e) => { tri(a, b2, c); tri(a, c, e); };
  for (const s of [-1, 1]) { quad(put(s, -1, -1, 0), put(s, 1, -1, 0), put(s, 1, 1, 0), put(s, -1, 1, 0)); quad(put(-1, s, -1, 1), put(1, s, -1, 1), put(1, s, 1, 1), put(-1, s, 1, 1)); quad(put(-1, -1, s, 2), put(1, -1, s, 2), put(1, 1, s, 2), put(-1, 1, s, 2)); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { quad(put(s, t, -1, 0), put(s, t, 1, 0), put(s, t, 1, 1), put(s, t, -1, 1)); quad(put(s, -1, t, 0), put(s, 1, t, 0), put(s, 1, t, 2), put(s, -1, t, 2)); quad(put(-1, s, t, 1), put(1, s, t, 1), put(1, s, t, 2), put(-1, s, t, 2)); for (const u of [-1, 1]) tri(put(s, t, u, 0), put(s, t, u, 1), put(s, t, u, 2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
function cylGeo(rt, rb, h, n) {       // closed at both ends, its rims taken off
  const P = [], N = [], I = [], y = h / 2, bt = Math.min(rt * 0.3, h * 0.2, 0.022), bb = Math.min(rb * 0.3, h * 0.2, 0.022), sl = (rb - rt) / h, l = Math.hypot(1, sl), sx = 1 / l, sy = sl / l, rows = [];
  if (rt > 0.012) rows.push([rt - bt, y, 0, 1]); rows.push([rt > 0.012 ? rt : rt, rt > 0.012 ? y - bt : y, sx, sy], [rb, rb > 0.012 ? -y + bb : -y, sx, sy]); if (rb > 0.012) rows.push([rb - bb, -y, 0, -1]);
  const w = n + 1; for (const [r, yy, nr, ny] of rows) for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a); P.push(s * r, yy, c * r); N.push(s * nr, ny, c * nr); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + w; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const cap = (j, yy, ny) => { const c = P.length / 3; P.push(0, yy, 0); N.push(0, ny, 0); for (let i = 0; i < n; i++) if (ny > 0) I.push(c, j * w + i, j * w + i + 1); else I.push(c, j * w + i + 1, j * w + i); };
  if (rt > 0.012) cap(0, y, 1); if (rb > 0.012) cap(rows.length - 1, -y, -1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

/* ---------- geometry baking: many primitives -> one vertex-coloured mesh ---------- */
let _M4, _Q4, _E3, _P3, _S3v;
class PB {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.i = []; }       // corners (place, facing, colour, what it is made of) and the triangles between them
  add(g, c, o) {
    o = o || {};
    if (o.flat && g.index) { const t = g.toNonIndexed(); g.dispose(); g = t; }
    const s = o.s || 1;
    _E3.set(o.rx || 0, o.ry || 0, o.rz || 0); _Q4.setFromEuler(_E3);
    _M4.compose(_P3.set(o.x || 0, o.y || 0, o.z || 0), _Q4, _S3v.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
    g.applyMatrix4(_M4);
    if (o.flat) g.computeVertexNormals();
    const P = g.attributes.position.array, N = g.attributes.normal.array, base = this.p.length / 3, m = WEAR[o.m || (this.arms ? wearArms(c) : wearOf(c))] || WEAR.plain, s0 = m[0] * 255, s1 = m[1] * 255, s2 = m[2] * 51, s3 = m[3] * 255;
    let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { if (P[i] < y0) y0 = P[i]; if (P[i] > y1) y1 = P[i]; }
    const a = lin(c), b = o.c2 ? lin(o.c2) : a, sh = o.sh == null ? 0.8 : o.sh, dy = (y1 - y0) || 1, cf = o.cf, GV = g.attributes.gv ? g.attributes.gv.array : null, GS = g.attributes.gs ? g.attributes.gs.array : null;
    for (let i = 0; i < P.length; i += 3) {
      const t = (P[i + 1] - y0) / dy, k = (sh + (1 - sh) * t) * (GS ? GS[i / 3] : 1);
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.s.push(s0, s1, s2, s3);
      if (cf) { const q = cf(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2], GV ? GV[i / 3] : 0); this.c.push(q.r * k, q.g * k, q.b * k); continue; }       // (o.cf: the colour of each corner from where it is, which way it faces and how deep in a groove it lies (rootGeo, flutedBall), linear: moss on what looks up, say)
      this.c.push((a.r + (b.r - a.r) * t) * k, (a.g + (b.g - a.g) * t) * k, (a.b + (b.b - a.b) * t) * k);
    }
    if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) this.i.push(base + I[i]); } else for (let i = 0; i < P.length / 3; i++) this.i.push(base + i);
    g.dispose(); return this;
  }
  join(q, c) {       // another's parts taken in, in one colour if one is given
    const b = this.p.length / 3; for (let i = 0; i < q.p.length; i++) { this.p.push(q.p[i]); this.n.push(q.n[i]); this.c.push(c ? (i % 3 === 0 ? c.r : i % 3 === 1 ? c.g : c.b) : q.c[i]); } for (const v of q.s) this.s.push(v); for (const v of q.i) this.i.push(b + v); return this;
  }
  root(pts, r0, r1, c, o, n, seg) { return this.add(rootGeo(pts, r0, r1, sidesOf(r0, n || 6, 6, 12), seg, o), c, o); }       // a root, a branch, a finger, a fang: rootGeo
  fball(c, o, fl, ws, hs) { return this.add(flutedBall(ws || 12, hs || 9, fl[0], fl[1], fl[2], fl[3] || 0), c, o); }       // a ball with grooves down it: flutedBall (fl: [how many, how deep, how far round they turn, where they start])
  box(w, h, d, c, o) {
    if (this.arms && h > w * 2.4 && d < w * 0.6 && w > 0.03 && WEAR[(o && o.m) || wearArms(c)][1] > 0.5) return this.add(new THREE.CylinderGeometry(0.5, 0.5, h, 4, 1).scale(w, 1, d * 1.35), c, Object.assign({ flat: true }, o));       // (a blade: thick down its middle, thin at its edges)
    return this.add(boxGeo(w, h, d), c, o);
  }
  cyl(rt, rb, h, c, o, n) { if (rt > 0.12 && rb > rt * 1.25 && h > 0.18 && n > 8 && !(o && o.flat) && WEAR[(o && o.m) || wearOf(c)][1] < 0.5) return this.add(skirtGeo(rt, rb, h), c, o); return this.add(n && n <= 4 || o && o.flat ? new THREE.CylinderGeometry(rt, rb, h, n || 8, 1) : cylGeo(rt, rb, h, sidesOf(Math.max(rt, rb), n > 8 ? n * PB.k : 0, 6, 21)), c, o); }
  tube(rt, rb, h, c, o, n) { return this.add(new THREE.CylinderGeometry(rt, rb, h, sidesOf(Math.max(rt, rb), n || 0, 6, 21), 1, true), c, o); }
  loft(rings, c, o, n, sub) { let m = 0; for (const q of rings) m = Math.max(m, q[1], q[2]); return this.add(loftGeo(rings, sidesOf(m, PB.k < 1 ? 0 : n || 0, 7, 24), sub || (PB.k < 1 ? 1 : 2)), c, o); }       // a limb, a body, a boot: loftGeo
  sph(r, c, o, ws, hs) { if (r > 0.07 && !(o && o.m) && wearOf(c) === 'hair') return this.add(hairGeo(r, Math.PI, (r * 991 + this.p.length) % 17), c, o); const k = Math.max(Math.abs((o && o.sx) || 1), Math.abs((o && o.sy) || 1), Math.abs((o && o.sz) || 1)) * r * ((o && o.s) || 1), a = k < 0.032 ? 7 : sidesOf(k, 0, 7, 25); return this.add(new THREE.SphereGeometry(r, a, Math.max(5, Math.round(a * 0.62))), c, o); }
  dome(r, c, o, th, ws, hs) { const a = sidesOf(r, ws > 14 ? ws : 0, 8, 26); return this.add(new THREE.SphereGeometry(r, a, Math.max(hs || 0, Math.round(a * 0.36)), 0, TAU, 0, th || Math.PI / 2), c, o); }
  cone(r, h, c, o, n) { const f = n && n <= 4 || o && o.flat; return this.add(new THREE.ConeGeometry(r, h, f ? n || 7 : sidesOf(r, n > 9 ? n : 0, 6, 19), f ? 1 : 2), c, o); }
  ico(r, c, o, det) { return this.add(o && o.flat ? new THREE.IcosahedronGeometry(r, det || 0) : lumpGeo(r, 0.06, 5), c, o); }
  /* a ring of n hewn blocks, h high, standing d deep in from r out, no two quite of a size or a colour (a wall that is built, not turned) */
  course(y, r, h, n, d, c, seed, o) {
    const w = 2 * r * Math.tan(Math.PI / n) * 0.985; for (let i = 0; i < n; i++) { const a = (i + (seed & 1) * 0.5) / n * TAU, q = hash2(i, seed, 611), e = hash2(i, seed, 612), rr = r - d / 2 + (q - 0.5) * 0.018; this.add(boxGeo(w * (0.965 + 0.02 * e), h * 0.965, d), shade(c, (e - 0.55) * 0.24), Object.assign({ x: Math.sin(a) * rr, y, z: Math.cos(a) * rr, ry: a + (q - 0.5) * 0.025, sh: 0.92, m: 'cut' }, o)); } return this;
  }
  rock(r, c, o, seed) { const a = sidesOf(r, 0, 9, 15); return this.add(stoneGeo(seed || 1, a, Math.round(a * 0.62), 1).scale(r, r, r), c, Object.assign({ m: 'stone' }, o)); }       // a boulder, and what is made of boulders
  gem(r, c, o, seed) { return this.add(gemGeo(r, seed || 1), c, Object.assign({ m: 'gem', sh: 0.7 }, o)); }
  oct(r, c, o) { return this.add(new THREE.OctahedronGeometry(r, 0), c, Object.assign({ flat: true, m: 'gem' }, o)); }       // a cut stone: this alone keeps its faces
  dod(r, c, o) { const st = (o && o.m || wearOf(c)) === 'stone'; return this.add(st ? stoneGeo((r * 97 + this.p.length) % 13 | 0, sidesOf(r, 0, 9, 14), Math.round(sidesOf(r, 0, 9, 14) * 0.6), 1).scale(r, r, r) : lumpGeo(r, 0.09, (r * 97 + this.p.length) % 13 | 0), c, o); }
  tor(R, t, c, o, rs, ts, arc) { return this.add(new THREE.TorusGeometry(R, t, t < 0.016 ? 5 : t < 0.05 ? (PB.k < 1 ? 5 : 6) : Math.round(Math.max(rs || 0, 9) * PB.k), Math.max(Math.round((ts || 0) * PB.k), Math.round(sidesOf(R, 0, 9, 25) * Math.min(1, 0.35 + (arc || TAU) / TAU * 0.65))), arc || TAU), c, o); }
  /* a strap across a trunk (this.trunk: its rings), lying along the round of it: as a box would be given, w wide and l long and turned by rz */
  strap(w, l, t, c, o) {
    if (!this.trunk) return this.box(w, l, t, c, o); const Q = this.trunk, z0 = o.z || 0, bk = z0 < 0 ? -1 : 1, ca = Math.cos(o.rz || 0), sa = Math.sin(o.rz || 0), x0 = o.x || 0, y0 = o.y || 0, n = 14, P = [], I = [];
    const dep = (x, y) => { let i = 0; while (i < Q.length - 2 && y > Q[i + 1][0]) i++; const a = Q[i], b = Q[i + 1], u = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), rx = lerp(a[1], b[1], u), rz = lerp(a[2], b[2], u); return rz * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / rx), 2.2))); }, m = dep(x0, y0), cs = [[-0.5, -2.2], [-0.5, -0.1], [-0.36, 0.5], [0.36, 0.5], [0.5, -0.1], [0.5, -2.2]];
    for (let i = 0; i <= n; i++) { const q = (i / n - 0.5) * l; for (const [u, h] of cs) { const x = x0 - sa * q + ca * u * w, y = y0 + ca * q + sa * u * w; P.push(x, y, z0 + bk * (Math.min(0, dep(x, y) - m) * 0.92 + h * t)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j, b = a + 1, d = a + 6, e = d + 1; if (bk > 0) I.push(a, b, d, b, e, d); else I.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.add(g, c, { c2: o.c2, m: o.m || 'leather', sh: 0.85 });
  }
  get empty() { return this.p.length === 0; }
  geo() {
    const g = new THREE.BufferGeometry(), nv = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.s.length === nv * 4) g.setAttribute('sf', new THREE.BufferAttribute(new Uint8Array(this.s), 4, true));
    g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); return g;
  }
  mesh(mat, shadow) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow !== false; return m; }
  /* the same, cut up by where on the map it stands into squares of so many metres: what is not in the picture is not drawn */
  strew(mat, shadow, cell) {
    const B = new Map(), I = this.i, P = this.p, st = this.s.length === P.length / 3 * 4, out = [];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, k = Math.floor((P[a] + P[b] + P[c]) / 3 / cell) * 1000 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / cell); let q = B.get(k); if (!q) B.set(k, q = { pb: new PB(), m: new Map() });
      for (let j = 0; j < 3; j++) { const v = I[t + j]; let w = q.m.get(v); if (w === undefined) { const o = q.pb; w = o.p.length / 3; q.m.set(v, w); for (let e = 0; e < 3; e++) { o.p.push(P[v * 3 + e]); o.n.push(this.n[v * 3 + e]); o.c.push(this.c[v * 3 + e]); } if (st) for (let e = 0; e < 4; e++) o.s.push(this.s[v * 4 + e]); } q.pb.i.push(w); }
    }
    for (const q of B.values()) { const m = q.pb.mesh(mat, shadow); m.matrixAutoUpdate = false; out.push(m); } return out;
  }
}
/* A round thing drawn out along y through rings: [y, half across, half deep, how far forward its middle is, how square (2: an
   ellipse), how far to the side]. A smooth curve goes through them, sub steps from one to the next; both ends are closed. */
function loftGeo(R, n, sub) {
  const Q = [], cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), at = (i, j) => { const q = R[Math.max(0, Math.min(R.length - 1, i))]; return q[j] == null ? (j === 4 ? 2 : 0) : q[j]; };
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, q = []; for (let j = 0; j < 6; j++) q.push(cr(at(i - 1, j), at(i, j), at(i + 1, j), at(i + 2, j), t)); Q.push(q); } Q.push([0, 1, 2, 3, 4, 5].map(j => at(R.length - 1, j)));
  const P = [], I = [], m = Q.length; for (const [y, rx, rz, cz, sq, cx] of Q) for (let i = 0; i < n; i++) { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a), e = 2 / sq, x = Math.sign(s) * Math.pow(Math.abs(s), e), z = Math.sign(c) * Math.pow(Math.abs(c), e); P.push(cx + x * Math.max(0.001, rx), y, cz + z * Math.max(0.001, rz)); }
  const up = Q[m - 1][0] > Q[0][0]; for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; if (up) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
  for (const [j, w] of [[0, !up], [m - 1, up]]) { const c = P.length / 3, q = Q[j]; P.push(q[5], q[0], q[3]); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (w) I.push(c, a, b); else I.push(c, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* Hair: a ball (or the cap of one, down to th from its crown) combed from the crown down: locks side by side, each a little proud of
   the hollow between it and the next, and darker in the hollow. */
function hairGeo(r, th, seed) {
  const n = Math.max(22, Math.round((r > 0.2 ? 60 : 36) * PB.k)), m = Math.max(7, Math.round((r > 0.2 ? 15 : 11) * PB.k * Math.min(1, 0.35 + th / Math.PI * 0.8))), P = [], S = [], I = [], full = th > 3.1;
  const lk = (a, f) => { const w = a + 0.22 * Math.sin(f * 2.3 + seed), x = Math.sin(w * 7 + seed) * 0.5 + Math.sin(w * 13 + seed * 2.1 + f) * 0.32 + Math.sin(w * 19 - seed) * 0.18; return x; };
  for (let j = 0; j <= m; j++) { const f = j / m * th, sf = Math.sin(f), cf = Math.cos(f), k = Math.min(1, f * 1.6) * (full ? Math.min(1, (Math.PI - f) * 1.6) : 1); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = lk(a, f) * k, rim = !full && j === m, R = r * (1 + 0.034 * q) * (rim ? 0.93 : 1), g = full ? f : f + (j / m) * (j / m) * 0.16 * (Math.abs(((a * 10 / TAU + 0.35 * Math.sin(a * 3 + seed)) % 1 + 1) % 1 - 0.5) * 2 - 0.6), sg = full ? sf : Math.sin(g), cg = full ? cf : Math.cos(g); P.push(Math.sin(a) * sg * R, cg * R, Math.cos(a) * sg * R); S.push((0.92 + 0.26 * q) * (rim ? 0.6 : 1)); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; if (j) I.push(a, c, b); if (!full || j < m - 1) I.push(b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('gs', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < n; i++) N.setXYZ(i, 0, 1, 0); return g;
}
/* A skirt or a robe: it falls in folds, deeper toward its hem, and never beyond the round of rt to rb (what is trimmed round it still fits). */
function skirtGeo(rt, rb, h) {
  const n = Math.max(36, Math.round(64 * PB.k)), m = 6, P = [], S = [], I = []; for (let j = 0; j <= m; j++) { const t = j / m, R = rt + (rb - rt) * (t * 0.86 + 0.14 * t * t); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = Math.sin(a * 11 + 0.6 * Math.sin(a * 3)) * 0.6 + Math.sin(a * 5 + 1.7) * 0.4, k = t * (0.4 + 0.6 * t), q = 1 - 0.075 * k * (1 - w); P.push(Math.sin(a) * R * q, h / 2 - h * t, Math.cos(a) * R * q); S.push(1 - 0.2 * k * (1 - w)); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  const c = P.length / 3; P.push(0, -h / 2 + 0.02, 0); S.push(0.35); const o = P.length / 3; for (let i = 0; i < n; i++) { const q = (m * n + i) * 3; P.push(P[q], P[q + 1], P[q + 2]); S.push(0.45); } for (let i = 0; i < n; i++) I.push(c, o + (i + 1) % n, o + i);       // (its underside, in shade)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('gs', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* A length of cloth w wide and h long, hanging, in upright folds that are the same all the way down (so that one length joins the next). */
function clothGeo(w, h, d) {
  const n = Math.max(3, Math.round(Math.min(18, 3 + w * 28) * PB.k)), am = Math.min(0.016, w * 0.05), P = [], N = [], S = [], I = [], f = x => am * Math.sin(x / w * 5.2 * Math.max(1, w * 4.4) + 0.8) - 0.05 * w * (4 * x * x / (w * w)) * (w > 0.25 ? -1 : 0), ds = (x, e) => (f(x + e) - f(x - e)) / (2 * e);
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * w, z = f(x) + s * d / 2, dz = ds(x, 0.004), l = Math.hypot(dz, 1), sd = 0.9 + 0.22 * f(x) / (am || 1) * s * 0.5; for (const y of [h / 2, -h / 2]) { P.push(x, y, z); N.push(-dz / l * s, 0, s / l); S.push(sd); } }
  const o = (n + 1) * 2; for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, o + a, o + a + 2, o + a + 1, o + a + 1, o + a + 2, o + a + 3, a, a + 2, o + a, a + 2, o + a + 2, o + a, a + 1, o + a + 1, a + 3, a + 3, o + a + 1, o + a + 3); }
  for (const [i, s] of [[0, 1], [n * 2, -1]]) { const T = [i, o + i, i + 1, o + i, o + i + 1, i + 1]; if (s < 0) T.reverse(); I.push(...T); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('gs', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
}
PB.k = 1; PB.wear = null; PB.base = null;       // wear: colour -> what it is, for what is being built; base: what everything unnamed is
/* A crystal as it grows: six-sided, no side like the next, drawn to a point at either end, the upper one the longer. r: how far it
   reaches across, and up and down. Every face is flat. */
function gemGeo(r, seed) {
  const P = [], R = k => hash2(k, seed || 1, 631), rg = [[-0.42, 0.74], [0.3, 0.94], [0.56, 0.66]].map(([y, w], j) => { const q = []; for (let i = 0; i < 6; i++) { const a = (i + (R(i) - 0.5) * 0.5) / 6 * TAU, k = w * (0.84 + 0.3 * R(i + 10)); q.push([Math.sin(a) * k, y + (R(i + 20 + j * 7) - 0.5) * 0.2, Math.cos(a) * k]); } return q; }), t = [(R(40) - 0.5) * 0.16, 1, (R(41) - 0.5) * 0.16], b = [0, -1, 0], f = (...v) => { for (const q of v) P.push(q[0] * r, q[1] * r, q[2] * r); };
  for (let i = 0; i < 6; i++) { const n = (i + 1) % 6; f(b, rg[0][n], rg[0][i]); for (let j = 0; j < 2; j++) f(rg[j][i], rg[j][n], rg[j + 1][n], rg[j][i], rg[j + 1][n], rg[j + 1][i]); f(rg[2][i], rg[2][n], t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/* What a crystal is made of: clear, coloured through, each face with its own light in it as a cut stone has, the sky in what is smooth. */
function gemMat(o) {       // (drawn: every face in one of four flat tones of its colour, white where it catches the light)
  const M = new THREE.MeshToonMaterial(o);
  M.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vGn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGn = normal;');
    sh.fragmentShader = 'varying vec3 vGn;\n' + sh.fragmentShader.replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `vec3 gb = ${o.vertexColors ? 'vColor * emissive' : 'emissive'}, gu = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float gq = dot(normal, normalize(gu * 0.8 + vec3(-0.45, 0.0, 0.5))) + 0.28 * sin(dot(vGn, vec3(3.7, 5.9, 2.3)) * 3.1);
      vec3 outgoingLight = gb * (gq > 0.55 ? 1.25 : gq > 0.10 ? 0.95 : gq > -0.35 ? 0.66 : 0.44) + (gq > 0.55 ? 0.20 : 0.03) + (gq > 0.93 ? 0.40 : 0.0);`);
  };
  M.customProgramCacheKey = () => 'gem' + (o.vertexColors ? 1 : 0); return M;
}
function lumpGeo(r, k, seed) {       // a ball that is not quite one
  const a = sidesOf(r, 0, 8, 22), g = new THREE.SphereGeometry(r, a, Math.max(6, Math.round(a * 0.64))), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r, q = 1 + k * (Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 + seed * 1.7) + Math.sin(z * 3.7 - y * 1.9 + seed * 0.7)); P.setXYZ(i, x * r * q, y * r * q, z * r * q); }
  g.computeVertexNormals(); return g;
}
/* A leaf of metal: flat, a point at either end, widest a third of the way up, a ridge down the middle. It runs along +Y from the origin,
   `len` long, `wid` across (X) and `th` thick at the ridge (Z). Flat-shaded, ready for PB.add or a mesh of its own. */
function leafGeo(len, wid, th, n) {
  n = n || 9; const P = [], W = t => wid / 2 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85), Hh = t => th / 2 * (0.3 + 0.7 * Math.sin(Math.PI * Math.pow(t, 0.8)));
  const quad = (a, b, c, d) => P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, y0 = t0 * len, y1 = t1 * len, w0 = W(t0), w1 = W(t1), h0 = Hh(t0), h1 = Hh(t1);
    quad([-w0, y0, 0], [0, y0, h0], [0, y1, h1], [-w1, y1, 0]); quad([0, y0, h0], [w0, y0, 0], [w1, y1, 0], [0, y1, h1]);
    quad([w0, y0, 0], [0, y0, -h0], [0, y1, -h1], [w1, y1, 0]); quad([0, y0, -h0], [-w0, y0, 0], [-w1, y1, 0], [0, y1, -h1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/* A root, a branch, a finger or a fang: a round tube along a smooth curve through pts ([x, y, z] each), r0 across at the first point
   and r1 at the last (0: it comes to a point), closed at both ends; n round and seg along. o.pw: how the taper goes (1: evenly; more:
   thick for longer); o.kn: knots along it, [t, how much fatter] each; o.en: how much of it at either end narrows (a fibre); o.fl: grooves
   down it like the grain of a trunk, [how many, how deep, how far round they turn along it, where they start], how deep each corner
   lies in one kept as the attribute gv (0 to 1) for the colour. Smooth-shaded, ready for PB.add. */
function rootGeo(pts, r0, r1, n, seg, o) {
  o = o || {}; n = n || 6; seg = seg || 8;
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), fr = cv.computeFrenetFrames(seg, false), P = [], G = [], I = [], pw = o.pw || 1, fl = o.fl, en = o.en || 0;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = cv.getPointAt(t), N = fr.normals[i], B = fr.binormals[i]; let r = r0 + (r1 - r0) * Math.pow(t, pw);
    if (o.kn) for (const [kt, kk] of o.kn) r *= 1 + kk * Math.exp(-(t - kt) * (t - kt) / 0.006);
    if (en) r *= 0.3 + 0.7 * Math.min(1, t / en, (1 - t) / en);
    for (let j = 0; j < n; j++) {
      const a = j / n * TAU; let q = r, gv = 0;
      if (fl) { const ph = fl[3] || 0, u = fl[0] * (a - fl[2] * t) + ph + 0.35 * Math.sin(t * 6 + a * 2 + ph); gv = Math.pow(0.5 + 0.5 * Math.cos(u), 2.5) * (0.6 + 0.4 * Math.sin((((Math.round(u / TAU) % fl[0]) + fl[0]) % fl[0]) * 2.7 + ph * 1.3)); q *= 1 - fl[1] * gv; }       // (each groove its own depth, so that they read as strands of root twisted together and not as the flutes of a column)
      const ca = Math.cos(a) * q, sa = Math.sin(a) * q; P.push(c.x + ca * N.x + sa * B.x, c.y + ca * N.y + sa * B.y, c.z + ca * N.z + sa * B.z); G.push(gv);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, b, d, a, d, c); }
  const e = P.length / 3, p0 = cv.getPointAt(0), p1 = cv.getPointAt(1); P.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); G.push(0, 0);
  for (let j = 0; j < n; j++) I.push(e, (j + 1) % n, j, e + 1, seg * n + j, seg * n + (j + 1) % n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('gv', new THREE.Float32BufferAttribute(G, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* A ball (1 across, to be stretched by PB.add's sx, sy, sz) with grooves down it like the bark of a tree: k of them round it, d deep,
   turning tw round from its foot to its top, ph where they start; shallow toward the poles, where they would crowd. gv: rootGeo. */
function flutedBall(ws, hs, k, d, tw, ph) {
  const g = new THREE.SphereGeometry(1, ws, hs), P = g.attributes.position, G = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), pole = 1 - Math.pow(Math.abs(y), 3), u = k * (Math.atan2(x, z) - tw * (y + 1) / 2) + ph + 0.5 * Math.sin(y * 6 + ph), gv = pole * Math.pow(0.5 + 0.5 * Math.cos(u), 2.5) * (0.6 + 0.4 * Math.sin((((Math.round(u / TAU) % k) + k) % k) * 2.7 + ph * 1.3)), s = 1 - d * gv;       // (the strand counted round from the seam, so that the depth of each is the same on both sides of it)
    P.setXYZ(i, x * s, y * s, z * s); G.push(gv);
  }
  g.setAttribute('gv', new THREE.Float32BufferAttribute(G, 1)); g.computeVertexNormals(); return g;
}
function bone(name, x, y, z, parent) { const g = new THREE.Group(); g.name = name; g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; }

/* ---------- materials ---------- */
/* The material of everything PB builds: each corner says what it is made of (WEAR). rim: with an edge of light, as heroes have. */
function wearMat(o, rim) { const m = new THREE.MeshToonMaterial(Object.assign({ vertexColors: true }, o)); m.onBeforeCompile = celWear(rim); m.customProgramCacheKey = () => 'cel' + (rim ? 1 : 0); return m; }
function charMat() { return wearMat(null, true); }
function swayInject(amp, base) {
  return sh => {
    sh.uniforms.uTime = TIME;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 swp = (instanceMatrix * vec4(position, 1.0)).xyz;
      #else
        vec3 swp = (modelMatrix * vec4(position, 1.0)).xyz;
      #endif
      float swv = sin(uTime * 1.6 + swp.x * 0.9 + swp.z * 0.7) * 0.6 + sin(uTime * 2.7 + swp.x * 1.9 - swp.z * 0.4) * 0.4;
      float swh = max(0.0, position.y - ${base.toFixed(3)});
      transformed.x += swv * ${amp.toFixed(3)} * swh; transformed.z += swv * ${(amp * 0.6).toFixed(3)} * swh;`);
  };
}
const glowHeart = sh => {       // a thing alight has a white heart and its colour toward its edge: a ball of light is a ball and no disc
  sh.vertexShader = 'varying vec3 vGn; varying vec3 vGp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGn = normalMatrix * normal; vGp = (modelViewMatrix * vec4(position, 1.0)).xyz;');
  sh.fragmentShader = 'varying vec3 vGn; varying vec3 vGp;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float gl = dot(vGn, vGn), gq = gl > 0.0001 ? abs(dot(vGn, normalize(vGp))) / sqrt(gl) : 0.6; diffuseColor.rgb = mix(diffuseColor.rgb * 0.62, min(diffuseColor.rgb * 1.1 + 0.50, vec3(1.0)), smoothstep(0.30, 1.0, gq)); }');
};
function glowMat(hex) {
  const k = 'g' + hex; let m = GX.mat[k];
  if (!m) { m = GX.mat[k] = new THREE.MeshBasicMaterial({ color: lin(hex), toneMapped: false, opacity: 0 }); m.onBeforeCompile = glowHeart; m.customProgramCacheKey = () => 'glowheart'; }       // (opacity 0 on a thing that is not see-through changes nothing of how it is drawn: it marks it as alight, for the glow: POST)
  return m;
}
/* Painted light. A picture for an effect is painted once, in shades of grey, and how light a spot of it is says what becomes of it in the colour of the skill:
   its thin places are the colour at its deepest, its body the colour itself, and where it is brightest it is all but white. And it does not go out all over
   at once: as its opacity falls the thin places go first, so that a slash or a wave burns away from its edges. */
const PAINT_FX = `#include <map_fragment>
  #define pY1 (0.35 + 0.65 * pO)
  { float pL = texture2D(map, vUv).a, pO = opacity, pY = dot(diffuse, vec3(0.30, 0.55, 0.15)); vec3 pC = max(vec3(0.0), pY + (diffuse - pY) * 1.45), pD = pC * pC * 0.80 + pC * 0.12; float pW = smoothstep(0.05, 0.6, diffuse.r - diffuse.b); pD.g *= 1.0 - 0.42 * pW; pC.g *= 1.0 - 0.13 * pW; vec3 pc = mix(pD, pC, smoothstep(0.10, 0.52, pL)); pc = mix(pc, mix(pC, vec3(1.0), 0.72), smoothstep(0.70, 1.0, pL) * pY1);
    diffuseColor = vec4(pc * 1.12, min(1.0, pL * 1.35) * min(1.0, pO * 1.45) * smoothstep(0.0, 0.40, pL + pO * 1.25 - 0.55)); }`;
const PAINT_VC = '#ifdef USE_COLOR\n diffuseColor.a *= max(vColor.r, max(vColor.g, vColor.b));\n#endif';       // (corners of a painted thing that are dark are gone, not black)
function painted(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', PAINT_FX).replace('#include <color_fragment>', PAINT_VC); }; m.customProgramCacheKey = () => 'paintfx'; return m; }
function fxMat(hex, opacity, o) {      // additive, one per effect so opacity can animate
  if (o && o.map && !o.blending && o.map !== GX.tex.hex) { o = Object.assign({}, o); return painted(new THREE.MeshBasicMaterial(Object.assign({ color: lin(hex), transparent: true, opacity: opacity == null ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }, o))); }
  return new THREE.MeshBasicMaterial(Object.assign({ color: lin(hex), transparent: true, opacity: opacity == null ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }, o));
}
const HALOS = [];
function halo(hex, size, opacity) {
  const k = 's' + hex + (opacity || 1); let m = GX.mat[k];
  if (!m) m = GX.mat[k] = new THREE.SpriteMaterial({ map: GX.tex.glow, color: lin(hex), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: (opacity || 1) * HALO_K, toneMapped: false }), HALOS.push(m);
  const s = new THREE.Sprite(m); s.scale.set(size, size, 1); return s;
}

/* ---------- bees ----------
   One bee, nose along +x and about a unit long: a striped abdomen, a furred thorax, a dark head with two feelers, a sting. Its wings
   are a mesh of their own, raised in a V, so that turning them over (scale.y between 1 and -1) beats them. pal: [body, bands] for a
   hive of another colour. The meshes share their geometry and materials (own: 0, so that nothing that drops them disposes of those). */
function beeParts(pal) {
  const key = pal ? pal.join() : 'd', C = GX.bees || (GX.bees = {}); if (C[key]) return C[key];
  const amber = pal ? pal[0] : '#ffc233', dark = pal ? pal[1] : '#2a1a0e', B = new PB(), W = new PB();
  B.sph(0.5, amber, { x: -0.16, sx: 0.66, sy: 0.44, sz: 0.44, c2: shade(amber, 0.35), sh: 0.72 }, 10, 8)
    .tor(0.196, 0.052, dark, { x: -0.31, ry: HP2 }, 5, 12).tor(0.218, 0.052, dark, { x: -0.11, ry: HP2 }, 5, 12)
    .sph(0.2, shade(amber, -0.1), { x: 0.2, c2: shade(amber, 0.22), sh: 0.75 }, 8, 6)
    .sph(0.15, dark, { x: 0.43, sx: 0.95 }, 8, 6)
    .cone(0.05, 0.2, dark, { x: -0.56, rz: HP2 }, 5);
  for (const k of [-1, 1]) { B.cyl(0.012, 0.012, 0.18, dark, { x: 0.53, y: 0.12, z: k * 0.07, rz: -0.9, rx: k * 0.4 }, 4); W.sph(0.5, '#f4fbff', { x: 0.02, y: 0.21, z: k * 0.3, sx: 0.36, sy: 0.02, sz: 0.62, rx: k * -0.55, ry: k * 0.3, sh: 1 }, 8, 4); }
  const mb = GX.mat.beeB || (GX.mat.beeB = new THREE.MeshBasicMaterial({ vertexColors: true })), mw = GX.mat.beeW || (GX.mat.beeW = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }));
  const K = new PB(), gold = '#ffd76a';       // a crown for the queen: a band and three points, over her head
  K.tor(0.115, 0.028, gold, { x: 0.43, y: 0.15, rx: HP2 }, 4, 10); for (const a of [0, 2.094, 4.189]) K.cone(0.04, 0.13, gold, { x: 0.43 + Math.cos(a) * 0.1, y: 0.23, z: Math.sin(a) * 0.1, c2: '#fff4c8' }, 4);
  return C[key] = { body: B.geo(), wing: W.geo(), crown: K.geo(), mat: mb, wmat: mw };
}
function beeMesh(s, pal, queen) {
  const P = beeParts(pal), g = new THREE.Group(), b = new THREE.Mesh(P.body, P.mat), w = new THREE.Mesh(P.wing, P.wmat);
  b.userData.own = 0; w.userData.own = 0; w.userData.beeWing = 1; w.renderOrder = 3; g.add(b); g.add(w);
  if (queen) { const k = new THREE.Mesh(P.crown, P.mat); k.userData.own = 0; g.add(k); }
  g.rotation.order = 'YXZ'; g.scale.setScalar(s); return g;
}

/* ---------- procedural textures ---------- */
function canvasTex(w, h, draw, o) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); Object.assign(t, o || {}); t.needsUpdate = true; return t;
}
function makeFxTextures() {
  GX.tex.glow = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(0.6, 'rgba(255,255,255,0.13)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  // soft band: bright centre line fading to both edges (beams, slashes)
  GX.tex.band = canvasTex(8, 64, (g) => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 64); });
  // pillar: opaque at the bottom, gone at the top
  GX.tex.pillar = canvasTex(8, 64, (g) => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.55, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = r; g.fillRect(0, 0, 8, 64); });
  // ground disc with a bright rim
  GX.tex.disc = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.10)'); r.addColorStop(0.7, 'rgba(255,255,255,0.22)'); r.addColorStop(0.93, 'rgba(255,255,255,0.75)'); r.addColorStop(0.985, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  // soft dark blob (fallback shadows)
  GX.tex.blob = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(0.6, 'rgba(0,0,0,0.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  /* ---- skill-effect textures: white on transparent, tinted by the material ---- */
  const HPI = Math.PI / 2, circ = (g, r, w, a) => { g.globalAlpha = a == null ? 1 : a; g.lineWidth = w; g.beginPath(); g.arc(128, 128, r, 0, TAU); g.stroke(); g.globalAlpha = 1; };
  // arcane circle: rings, tick marks, a hexagram and six small seals
  // a star chart: rings, ticks and a few constellations
  GX.tex.starmap = canvasTex(256, 256, g => {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; let s = 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const [r, w, a] of [[122, 2.5, 1], [112, 1, 0.6], [78, 1.2, 0.5], [40, 1, 0.45]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(128, 128, r, 0, TAU); g.stroke(); }
    g.globalAlpha = 0.8; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r0 = i % 4 ? 114 : 108; g.lineWidth = i % 4 ? 1 : 2.2; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * 121, 128 + Math.sin(a) * 121); g.stroke(); }
    for (let c = 0; c < 5; c++) { const a0 = c / 5 * TAU + R(), pts = []; let a = a0, r = 50 + R() * 40; for (let i = 0; i < 4; i++) { pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); a += 0.18 + R() * 0.3; r = clamp(r + (R() - .5) * 46, 22, 104); }
      g.globalAlpha = 0.55; g.lineWidth = 1.2; g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke();
      g.globalAlpha = 1; pts.forEach((q, i) => { const k = i === 1 ? 4.6 : 2.4; g.beginPath(); g.moveTo(q[0], q[1] - k * 1.8); g.lineTo(q[0] + k * 0.45, q[1] - k * 0.45); g.lineTo(q[0] + k * 1.8, q[1]); g.lineTo(q[0] + k * 0.45, q[1] + k * 0.45); g.lineTo(q[0], q[1] + k * 1.8); g.lineTo(q[0] - k * 0.45, q[1] + k * 0.45); g.lineTo(q[0] - k * 1.8, q[1]); g.lineTo(q[0] - k * 0.45, q[1] - k * 0.45); g.closePath(); g.fill(); }); }
    g.globalAlpha = 0.7; for (let i = 0; i < 40; i++) { const a = R() * TAU, r = R() * 118; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 0.6 + R() * 1.1, 0, TAU); g.fill(); }
    g.globalAlpha = 1; const rg = g.createRadialGradient(128, 128, 0, 128, 128, 124); rg.addColorStop(0, 'rgba(255,255,255,0.16)'); rg.addColorStop(1, 'rgba(255,255,255,0.03)'); g.fillStyle = rg; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill();
  });
  GX.tex.rune = canvasTex(256, 256, g => {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
    circ(g, 122, 5); circ(g, 107, 2, 0.8); circ(g, 68, 3, 0.9); circ(g, 30, 2, 0.8);
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); g.lineTo(128 + Math.cos(a) * 119, 128 + Math.sin(a) * 119); g.stroke(); }
    g.lineWidth = 3; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = k * Math.PI / 3 + i * TAU / 3 - HPI; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); } g.closePath(); g.stroke(); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = 128 + Math.cos(a) * 87, y = 128 + Math.sin(a) * 87; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 124); r.addColorStop(0, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0.05)'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill();
  });
  // radial ground cracks
  GX.tex.crack = canvasTex(256, 256, g => {
    g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    let s = 7; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 11; i++) {
      let a = i / 11 * TAU + R() * 0.4, x = 128, y = 128; const len = 62 + R() * 62;
      g.beginPath(); g.moveTo(x, y);
      for (let d = 0; d < len; d += 13) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); if (R() < 0.38) { const b = a + (R() < .5 ? 1 : -1) * (0.5 + R() * 0.5), l = 10 + R() * 22; g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.moveTo(x, y); } }
      g.lineWidth = 2.2 + R() * 3.6; g.stroke();
    }
    g.globalCompositeOperation = 'destination-in'; const r = g.createRadialGradient(128, 128, 10, 128, 128, 126); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.72, 'rgba(0,0,0,0.9)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  });
  // four spiral arms
  GX.tex.swirl = canvasTex(256, 256, g => {
    g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 64; i++) {
      const t = i / 64, a = arm * HPI + t * 4.2, r = 12 + t * 110, a2 = a + 0.085, r2 = r + 1.8, e = Math.sin(t * Math.PI);
      g.globalAlpha = 0.12 + e * 0.8; g.lineWidth = 1.5 + e * 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.lineTo(128 + Math.cos(a2) * r2, 128 + Math.sin(a2) * r2); g.stroke();
    }
  });
  // snowflake seal
  GX.tex.frost = canvasTex(256, 256, g => {
    g.strokeStyle = '#fff'; g.lineCap = 'round'; g.translate(128, 128);
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -114); g.stroke(); g.lineWidth = 3.5; for (const [d, l] of [[38, 26], [68, 32], [94, 18]]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, -d); g.lineTo(k * l, -d - l * 0.8); g.stroke(); } g.restore(); }
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.stroke();
    g.lineWidth = 2; g.globalAlpha = 0.75; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + TAU / 12; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 58, Math.sin(a) * 58); } g.closePath(); g.stroke();
    g.globalAlpha = 0.1; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.fill();
  });
  // crosshair seal (marks and focus effects)
  GX.tex.mark = canvasTex(128, 128, g => {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 54, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 35, 0, TAU); g.stroke();
    g.lineWidth = 6; for (let i = 0; i < 4; i++) { const a = i * HPI; g.beginPath(); g.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); g.lineTo(64 + Math.cos(a) * 63, 64 + Math.sin(a) * 63); g.stroke(); }
    g.beginPath(); g.moveTo(64, 49); g.lineTo(75, 64); g.lineTo(64, 79); g.lineTo(53, 64); g.closePath(); g.fill();
  });
  // honeycomb for shields (tiles)
  GX.tex.hex = canvasTex(128, 128, g => {
    g.strokeStyle = '#fff'; g.lineWidth = 2.4; const w = 32, rr = w / Math.sqrt(3), sy = 32 / (rr * 1.5);
    for (let row = -1; row < 6; row++) for (let col = -1; col < 6; col++) { const cx = col * w + (row & 1 ? w / 2 : 0), cy = row * 32; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * sy); } g.closePath(); g.stroke(); }
    g.globalAlpha = 0.14; g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  GX.tex.hex.repeat.set(10, 3);
  // a round of honeycomb: cells out to the rim, some of them full
  GX.tex.rings = canvasTex(256, 256, g => {       // a sound going out: rings, closer and fainter toward the middle
    g.strokeStyle = '#fff'; for (let i = 1; i <= 6; i++) { g.globalAlpha = 0.12 + i * 0.13; g.lineWidth = 1.5 + i * 0.9; g.beginPath(); g.arc(128, 128, 14 + i * 18, 0, TAU); g.stroke(); }
    g.globalAlpha = 1; const r = g.createRadialGradient(128, 128, 0, 128, 128, 126); r.addColorStop(0, 'rgba(255,255,255,0.3)'); r.addColorStop(0.5, 'rgba(255,255,255,0.06)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  });
  GX.tex.comb = canvasTex(256, 256, g => {
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineJoin = 'round'; const rr = 21, w = rr * Math.sqrt(3);
    let s = 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let row = -5; row <= 5; row++) for (let col = -5; col <= 5; col++) {
      const cx = 128 + col * w + (row & 1 ? w / 2 : 0), cy = 128 + row * rr * 1.5, d = Math.hypot(cx - 128, cy - 128); if (d > 110) continue;
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * (rr - 1.5), cy + Math.sin(a) * (rr - 1.5)); } g.closePath();
      g.globalAlpha = R() < 0.3 ? 0.42 : 0.1; g.fill(); g.globalAlpha = 0.95 - d / 110 * 0.35; g.lineWidth = 3; g.stroke();
    }
  });
  // chain links (tiles along its length)
  GX.tex.chain = canvasTex(64, 16, g => { g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 3.2; for (let i = 0; i < 2; i++) { g.beginPath(); g.ellipse(16 + i * 32, 8, 11, 5, 0, 0, TAU); g.stroke(); g.fillRect(27 + i * 32, 6, 10, 4); } g.fillRect(-5, 6, 10, 4); }, { wrapS: THREE.RepeatWrapping });
  // streak: fades in along its length, soft across
  const grad = (w, h, fn) => canvasTex(w, h, g => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * clamp(fn(x / (w - 1), Math.abs(y - (h - 1) / 2) / ((h - 1) / 2)), 0, 1); } g.putImageData(im, 0, 0); });
  const grad2 = (n, fn) => canvasTex(n, n, g => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * clamp(fn(x / (n - 1) * 2 - 1, y / (n - 1) * 2 - 1), 0, 1); } g.putImageData(im, 0, 0); });
  GX.tex.streak = grad(128, 32, (u, v) => Math.pow(u, 1.6) * Math.pow(1 - v, 1.5));
  // plume: a feather of light, root to tip along its length: a bright quill, soft vanes with a grain to them, gone by the tip
  GX.tex.plume = grad(128, 32, (u, v) => { const quill = Math.max(0, 1 - v * 7) * 0.3 * (1 - u * 0.5), vane = (1 - Math.pow(v, 2.4)) * (0.84 + 0.16 * Math.sin(u * 52 + v * 7)); return Math.min(1, u * 18) * Math.pow(1 - u, 0.3) * Math.min(1, vane * 0.95 + quill); });
  // cut: a lens that tapers to a point at both ends
  GX.tex.cut = grad(128, 32, (u, v) => { const e = 1 - Math.pow(Math.abs(u * 2 - 1), 1.5), k = v / Math.max(0.02, e); return k >= 1 ? 0 : Math.pow(1 - k, 1.3) * (0.4 + 0.6 * e); });
  // eclipse: a corona (a ring of fire with flares) and the dark disc that sits in it; shatter: straight cracks, as in glass
  GX.tex.corona = canvasTex(256, 256, g => {
    g.translate(128, 128);
    for (let i = 0; i < 44; i++) {
      const a = i / 44 * TAU + (hash2(i, 3, 7) - .5) * 0.2, len = 18 + hash2(i, 5, 9) * hash2(i, 8, 1) * 60, w = 0.035 + hash2(i, 9, 2) * 0.05;
      const gr = g.createRadialGradient(0, 0, 50, 0, 0, 50 + len); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(Math.cos(a - w) * 50, Math.sin(a - w) * 50); g.lineTo(Math.cos(a) * (50 + len), Math.sin(a) * (50 + len)); g.lineTo(Math.cos(a + w) * 50, Math.sin(a + w) * 50); g.closePath(); g.fill();
    }
    const r = g.createRadialGradient(0, 0, 44, 0, 0, 86); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.14, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 86, 0, TAU); g.fill();
  });
  GX.tex.moon = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.72, 'rgba(0,0,0,1)'); r.addColorStop(0.8, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  GX.tex.shatter = canvasTex(256, 256, g => {
    g.translate(128, 128); g.strokeStyle = '#fff'; g.lineCap = 'round'; const N = 13, A = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU + (hash2(i, 1, 4) - .5) * 0.3; A.push(a); g.lineWidth = 1.2 + hash2(i, 2, 5) * 2.4; g.beginPath(); g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      for (let r = 8, k = 0; r < 118; k++) { r += 14 + hash2(i, k, 6) * 22; const b = a + (hash2(i, k, 3) - .5) * 0.16, q = Math.min(r, 122); g.lineTo(Math.cos(b) * q, Math.sin(b) * q); }
      g.stroke();
    }
    g.lineWidth = 1.4;
    for (const rr of [34, 62, 95]) for (let i = 0; i < N; i++) { if (hash2(i, rr, 8) < 0.35) continue; const a = A[i], b = A[(i + 1) % N] + (i === N - 1 ? TAU : 0), q = rr * (0.85 + hash2(i, rr, 2) * 0.3), q2 = q * (0.9 + hash2(i, rr, 5) * 0.2); g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(b) * q2, Math.sin(b) * q2); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; const r = g.createRadialGradient(0, 0, 30, 0, 0, 126); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-128, -128, 256, 256);
  });
  /* what the painted pictures stand in for until they are here (fxPics, 05d_fx) */
  GX.tex.wave = grad2(128, (x, y) => { const r = Math.hypot(x, y); return Math.max(0, 1 - Math.abs(r - 0.86) * 8); }); GX.tex.waveT = grad2(128, (x, y) => { const r = Math.hypot(x, y); return Math.max(0, 1 - Math.abs(r - 0.92) * 16); });
  GX.tex.burst = grad2(128, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return Math.max(0, 1 - r * (1.1 + 0.9 * Math.abs(Math.sin(a * 5)))); }); GX.tex.flame = grad2(64, (x, y) => Math.max(0, 1 - Math.hypot(x * 1.8, y * 1.05))); GX.tex.puff = grad2(64, (x, y) => clamp((1 - Math.hypot(x, y)) * 2.4, 0, 1));
  GX.tex.swipe = canvasTex(256, 64, g => { const im = g.createImageData(256, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, u = x / 255, v = 1 - y / 63, e = Math.pow(Math.sin(Math.PI * u), 0.6); im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * clamp(Math.pow(v, 2.2) * e, 0, 1); } g.putImageData(im, 0, 0); });
  GX.tex.rise = canvasTex(128, 128, g => { for (let i = 0; i < 40; i++) { g.globalAlpha = 0.1 + hash2(i, 1, 5) * 0.4; g.fillStyle = '#fff'; g.fillRect(hash2(i, 2, 5) * 128, 128 - (0.4 + hash2(i, 3, 5) * 0.6) * 128, 1 + hash2(i, 4, 5) * 5, 128); } }); GX.tex.splash = GX.tex.wave;
  // four-point sparkle
  GX.tex.star = canvasTex(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? 3.5 : 31; g[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } g.closePath(); g.fill();
  });
}

/* ---------- renderer ---------- */
/* How a glow is laid over the picture. Light only added to light ends up white, and a dozen skills in one place were a white hole with nobody to
   be seen in it. So whatever is drawn as light (every material with additive blending) also covers a part of what is under it, FX_COVER of its own
   strength: a gold flash over grass is gold. And it empties the picture's fourth channel by as much as it covers, which is how the glow (POST) knows
   what is alight; on the screen itself that channel is not there. */
const FX_COVER = 0.6;
function glowBlend(r) {
  const gl = r.getContext(), bf = gl.blendFunc.bind(gl); gl.blendFunc = (s, d) => { if (s === gl.ONE && d === gl.ONE) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else if (s === gl.SRC_ALPHA && d === gl.ONE) gl.blendFuncSeparate(s, d, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else bf(s, d); };
  if (THREE.sfGlow) return; THREE.sfGlow = 1; THREE.ShaderChunk.premultiplied_alpha_fragment = `#ifdef PREMULTIPLIED_ALPHA\n gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= ${FX_COVER.toFixed(2)};\n#endif`;
  { const S = THREE.ShaderLib.sprite; if (!S.fragmentShader.includes('premultiplied_alpha_fragment')) S.fragmentShader = S.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n #include <premultiplied_alpha_fragment>'); }       // (sprites have no such step of their own)
  const P = THREE.Material.prototype, sv = P.setValues; P.setValues = function (v) { sv.call(this, v); if (v && v.blending === THREE.AdditiveBlending && !this.isShaderMaterial) this.premultipliedAlpha = true; };
}
/* Shaders are kept. The library throws one away when the last thing drawn with it is gone, which for an effect is as soon as it has faded: the next cast
   had it built again, and the picture stood still while it was. Each is counted once more than it is used, so that it is never let go. (There are some
   dozens of them, and no more come however long is played.) checkShaderErrors is off for the same reason: asking makes the processor wait for the card. */
function keepPrograms(r) { const L = r.info.programs; if (!L || L.kept) return; L.kept = 1; for (const p of L) p.usedTimes++; L.push = function (p) { p.usedTimes++; return Array.prototype.push.call(this, p); }; }
function gfxInit(cv) {
  if (typeof THREE === 'undefined') return false;
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }); } catch (e) { return false; }
  if (!r.getContext()) return false;
  _M4 = new THREE.Matrix4(); _Q4 = new THREE.Quaternion(); _E3 = new THREE.Euler(); _P3 = new THREE.Vector3(); _S3v = new THREE.Vector3();
  GX.r = r; GX.ok = true; glowBlend(r); r.debug.checkShaderErrors = false; keepPrograms(r); cv.addEventListener('webglcontextrestored', () => keepPrograms(r));
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(new THREE.Color('#1e4a30'), 1);
  GX.maxAniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  makeFxTextures();
  const sc = GX.scene = new THREE.Scene();
  GX.hemi = new THREE.HemisphereLight(lin('#dfeaff'), lin('#6c8a5c'), 0.63); sc.add(GX.hemi);       // (Version 68: less of the sky's even light and more of the sun's, so that what faces the sun is warm and bright and what is turned from it is cool and deep)
  const sun = GX.sun = new THREE.DirectionalLight(lin('#fff0d2'), 0.98);       // (Version 69: 1.07 bleached the pale paths)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc2 = sun.shadow.camera; sc2.left = -13; sc2.right = 13; sc2.top = 13; sc2.bottom = -13; sc2.near = 2; sc2.far = 60;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  sc.add(sun); sc.add(sun.target);
  GX.cam = new THREE.PerspectiveCamera(32, 1, 0.5, 140);
  GX.mat.vcGhost = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false });
  { const o = { vertexColors: true, emissive: lin('#8a5c12'), emissiveIntensity: 0.6 }, mk = q => { const m = new THREE.MeshToonMaterial(Object.assign({}, o, q)); m.onBeforeCompile = celWear(false, 'vec4(0.3, 0.9, 0.0, 0.0)'); m.customProgramCacheKey = () => 'celgold'; return m; };       // turret plating: gold that glows a little of itself
    GX.mat.gold = mk(); GX.mat.goldGhost = mk({ transparent: true, opacity: 0.3, depthWrite: false }); }
  try { postInit(); } catch (e) { POST.ok = false; }
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches; PB.k = coarse ? 0.64 : 1; surfInit(coarse ? 512 : 1024);
  GX.mat.vc = wearMat(); GX.mat.vcFlat = wearMat(); GX.mat.gemv = gemMat({ vertexColors: true, emissive: new THREE.Color(1, 1, 1) }); 
  return true;
}
/* ---------- the picture, after it is drawn (Version 68) ----------
   On Medium and High the battlefield is not drawn straight to the screen. It is drawn into a picture of its own (POST.rt, with the
   same smoothing of edges the screen has), and from that picture three things are made:
   - the glow: what is alight in it is taken out small, made smaller and softer a step at a time (dn), and gathered up again (up),
     so that it has light round it, close and wide at once. What is alight is told from what is only pale (sunlit stone, water)
     by the fourth channel of the picture, which the screen has no use for: everything solid leaves it full, and two kinds of thing
     empty it: what is drawn with a glow material (glowMat, glowParts: opacity 0), and whatever is added to the picture as light
     (every additive effect, spark and halo: postInit sees to that where the blending is set, for all of them at once);
   - the grade: the colours a little fuller and the darks a little deeper (uSat, uCon), cool in the shade and warm in the light;
   - the vignette: the corners a little darker, which keeps the eye on the middle of the screen where the fight is.
   On Low nothing of this is done, and the picture goes to the screen as it always did. Where a device cannot make such a picture
   (no WebGL 2, or the frame is not whole: postCheck), it is not tried again and the game draws as on Low. */
const GLOW_K = [0, 0.3, 0.5], GLOW_NAMES = ['Off', 'Soft', 'Full'], HALO_K = 0.7;       // (Version 70) how much of the glow is laid over the picture at each setting of Glow in the pause menu (POST.glow; Soft unless the player chose otherwise); and how much of its light every halo on a hero or a thing gives, of what it gave before
const POST = { glow: 1, ok: false, w: 0, h: 0, lv: 0, rt: null, dn: [], up: [] };
function postInit() {
  const r = GX.r; if (!r.capabilities.isWebGL2 || typeof THREE.WebGLMultisampleRenderTarget !== 'function') return;
  const P = POST, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  P.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); P.scene = new THREE.Scene(); P.quad = new THREE.Mesh(tri, null); P.quad.frustumCulled = false; P.scene.add(P.quad); P.v2 = new THREE.Vector2();
  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', HD = 'precision highp float; varying vec2 vUv; uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uPx;\n';
  const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: HD + fs, uniforms: Object.assign({ tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() } }, u), depthTest: false, depthWrite: false });
  P.mBright = mk(`uniform float uAll;
    vec3 br(vec2 o) { vec4 c = texture2D(tA, vUv + o * uPx); float m = max(c.r, max(c.g, c.b)), k = 1.0 - c.a; return max(c.rgb - 0.3, 0.0) * 1.43 * max(k * k, uAll * smoothstep(0.86, 1.0, m)); }
    void main() { gl_FragColor = vec4((br(vec2(-1.0, -1.0)) + br(vec2(1.0, -1.0)) + br(vec2(-1.0, 1.0)) + br(vec2(1.0, 1.0))) * 0.25, 1.0); }`, { uAll: { value: 0.08 } });       // (uAll: a little of the glow for whatever is nearly white, alight or not: the sun on water. Version 69: the mark of what is alight is squared, so that a thin wash of light over the ground, which is most of what a skill's effect is, gives next to nothing to the glow and only what is fully alight gives all of itself; and only what a colour has above a third counts, so that pale ground under an effect is not what glows)
  P.mDown = mk(`void main() { vec3 c = texture2D(tA, vUv).rgb * 4.0; c += texture2D(tA, vUv + uPx).rgb + texture2D(tA, vUv - uPx).rgb + texture2D(tA, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tA, vUv + vec2(-uPx.x, uPx.y)).rgb; gl_FragColor = vec4(c * 0.125, 1.0); }`);
  P.mUp = mk(`uniform float uK;
    void main() { vec2 h = uPx; vec3 c = texture2D(tB, vUv + vec2(-2.0 * h.x, 0.0)).rgb + texture2D(tB, vUv + vec2(2.0 * h.x, 0.0)).rgb + texture2D(tB, vUv + vec2(0.0, 2.0 * h.y)).rgb + texture2D(tB, vUv + vec2(0.0, -2.0 * h.y)).rgb;
      c += (texture2D(tB, vUv + h).rgb + texture2D(tB, vUv - h).rgb + texture2D(tB, vUv + vec2(h.x, -h.y)).rgb + texture2D(tB, vUv + vec2(-h.x, h.y)).rgb) * 2.0;
      gl_FragColor = vec4(texture2D(tA, vUv).rgb + c * (uK / 12.0), 1.0); }`, { uK: { value: 1 } });
  P.mOut = mk(`uniform float uBloom; uniform float uSat; uniform float uCon; uniform float uVig; uniform vec3 uCool; uniform vec3 uWarm;
    void main() { vec3 c = texture2D(tA, vUv).rgb, b = texture2D(tB, vUv).rgb * uBloom;
      b = b / (1.0 + 3.0 * b);       // (however much is alight in one place, the glow adds less than half a white: a hero standing in the middle of a fight is still to be seen)
      c = c + b * (1.0 - 0.8 * c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
      c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), uCon);
      c *= mix(uCool, uWarm, smoothstep(0.1, 0.8, l));
      vec2 q = vUv - 0.5; c *= 1.0 - uVig * smoothstep(0.16, 0.62, dot(q, q) * 1.6);
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0); }`, { uBloom: { value: 0.5 }, uSat: { value: 1.12 }, uCon: { value: 0.26 }, uVig: { value: 0.26 }, uCool: { value: new THREE.Vector3(0.95, 0.98, 1.06) }, uWarm: { value: new THREE.Vector3(1.04, 1.01, 0.96) } });
  P.ok = true;
}
function postSize(W, H, lv) {
  const P = POST, n = lv === 2 ? 5 : 4, o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false };
  if (P.rt) P.rt.dispose(); for (const t of P.dn) t.dispose(); for (const t of P.up) t.dispose(); P.dn = []; P.up = [];
  P.rt = new THREE.WebGLMultisampleRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, stencilBuffer: false }); P.rt.samples = Math.min(4, GX.r.capabilities.maxSamples || 4); P.rt.texture.encoding = THREE.sRGBEncoding;       // (sRGB: what is drawn into it is as it would be on the screen, and no step of the dark colours is lost in eight bits)
  for (let i = 0; i < n; i++) { const w = Math.max(2, Math.round(W / (lv << i))), h = Math.max(2, Math.round(H / (lv << i))); P.dn.push(new THREE.WebGLRenderTarget(w, h, o)); if (i < n - 1) P.up.push(new THREE.WebGLRenderTarget(w, h, o)); }
  P.w = W; P.h = H; P.lv = lv; P.fresh = true;
}
function postCheck() { const gl = GX.r.getContext(); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; }
function postRender(scene, cam, lv) {       // lv: how small the glow begins (2: at half the picture, High; 4: at a quarter, Medium). False if it could not be done: then nothing was drawn and the caller draws as on Low
  const r = GX.r, P = POST; r.getDrawingBufferSize(P.v2); const W = P.v2.x, H = P.v2.y; if (W < 8 || H < 8) return false;
  if (P.w !== W || P.h !== H || P.lv !== lv) postSize(W, H, lv);
  r.setRenderTarget(P.rt); if (P.fresh && !postCheck()) { r.setRenderTarget(null); P.ok = false; return false; }
  r.render(scene, cam);
  const n = P.dn.length, pass = (m, a, b, px, py, to) => { m.uniforms.tA.value = a; m.uniforms.tB.value = b; m.uniforms.uPx.value.set(px, py); P.quad.material = m; r.setRenderTarget(to); r.render(P.scene, P.cam); };
  const gk = PACE.ec > 1 ? 0 : GLOW_K[P.glow] || 0;       // (Glow off: the glow is not made at all, which is also less to draw; the colours, the shade and the corners stay)
  if (gk > 0 || P.fresh) { pass(P.mBright, P.rt.texture, null, 1 / W, 1 / H, P.dn[0]); if (P.fresh && !postCheck()) { r.setRenderTarget(null); P.ok = false; return false; }
    for (let i = 1; i < n; i++) pass(P.mDown, P.dn[i - 1].texture, null, 1 / P.dn[i - 1].width, 1 / P.dn[i - 1].height, P.dn[i]);
    for (let i = n - 2; i >= 0; i--) { const b = i === n - 2 ? P.dn[n - 1] : P.up[i + 1]; pass(P.mUp, P.dn[i].texture, b.texture, 0.5 / b.width, 0.5 / b.height, P.up[i]); } }
  P.mOut.uniforms.uBloom.value = gk; pass(P.mOut, P.rt.texture, P.up[0].texture, 1 / W, 1 / H, null);
  P.fresh = false; return true;
}
const SUN_OFF = { x: -6.5, y: 14, z: 7.5 };
function sunFollow(tx, tz) {
  // keep the shadow frustum centred on the view, snapped to shadow texels so edges do not crawl
  const sun = GX.sun, L = Math.hypot(SUN_OFF.x, SUN_OFF.y, SUN_OFF.z), tex = 26 / sun.shadow.mapSize.x;
  const dx = -SUN_OFF.x / L, dy = -SUN_OFF.y / L, dz = -SUN_OFF.z / L;                 // light direction
  let rx = dz, rz = -dx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;            // right = dir x up(0,1,0) flattened
  const ux = -dy * rz, uy = rx * dz - rz * dx, uz = dy * rx;                           // up = right x dir (unit, since both are)
  const pr = Math.round((tx * rx + tz * rz) / tex) * tex, pu = Math.round((tx * ux + tz * uz) / tex) * tex;
  // rebuild a point on the ground plane with those snapped light-space coordinates
  const det = rx * uz - rz * ux; const sx2 = (pr * uz - rz * pu) / det, sz2 = (rx * pu - pr * ux) / det;
  sun.target.position.set(sx2, 0, sz2); sun.position.set(sx2 + SUN_OFF.x, SUN_OFF.y, sz2 + SUN_OFF.z);
  sun.target.updateMatrixWorld();
}
