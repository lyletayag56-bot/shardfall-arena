/* ============================================================
   3D graphics core (three.js): renderer, lights, baked low-poly
   geometry, shared materials, procedural textures
   ============================================================ */
const S3 = 0.01, WM = W * S3, TILT = 0.8;      // metres per sim unit · world size in metres · sin(camera pitch)
const TIME = { value: 0 };
const GX = { ok: false, r: null, scene: null, cam: null, sun: null, hemi: null, tex: {}, mat: {}, shadows: true, maxAniso: 1 };

function hash2(a, b, k) { let h = (a * 374761393 + b * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function shade(hex, f) {       // f<0 darker, f>0 lighter
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | (b | 0)).toString(16).slice(1);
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

/* ---------- geometry baking: many primitives -> one vertex-coloured mesh ---------- */
let _M4, _Q4, _E3, _P3, _S3v;
class PB {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, c, o) {
    o = o || {};
    if (g.index) { const t = g.toNonIndexed(); g.dispose(); g = t; }
    const s = o.s || 1;
    _E3.set(o.rx || 0, o.ry || 0, o.rz || 0); _Q4.setFromEuler(_E3);
    _M4.compose(_P3.set(o.x || 0, o.y || 0, o.z || 0), _Q4, _S3v.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
    g.applyMatrix4(_M4);
    if (o.flat) g.computeVertexNormals();
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { if (P[i] < y0) y0 = P[i]; if (P[i] > y1) y1 = P[i]; }
    const a = lin(c), b = o.c2 ? lin(o.c2) : a, sh = o.sh == null ? 0.8 : o.sh, dy = (y1 - y0) || 1, cf = o.cf, GV = g.attributes.gv ? g.attributes.gv.array : null;
    for (let i = 0; i < P.length; i += 3) {
      const t = (P[i + 1] - y0) / dy, k = sh + (1 - sh) * t;
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]);
      if (cf) { const q = cf(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2], GV ? GV[i / 3] : 0); this.c.push(q.r * k, q.g * k, q.b * k); continue; }       // (o.cf: the colour of each corner from where it is, which way it faces and how deep in a groove it lies (rootGeo, flutedBall), linear: moss on what looks up, say)
      this.c.push((a.r + (b.r - a.r) * t) * k, (a.g + (b.g - a.g) * t) * k, (a.b + (b.b - a.b) * t) * k);
    }
    g.dispose(); return this;
  }
  root(pts, r0, r1, c, o, n, seg) { return this.add(rootGeo(pts, r0, r1, n, seg, o), c, o); }       // a root, a branch, a finger, a fang: rootGeo
  fball(c, o, fl, ws, hs) { return this.add(flutedBall(ws || 12, hs || 9, fl[0], fl[1], fl[2], fl[3] || 0), c, o); }       // a ball with grooves down it: flutedBall (fl: [how many, how deep, how far round they turn, where they start])
  box(w, h, d, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, o); }
  cyl(rt, rb, h, c, o, n) { return this.add(new THREE.CylinderGeometry(rt, rb, h, n || 8, 1), c, o); }
  tube(rt, rb, h, c, o, n) { return this.add(new THREE.CylinderGeometry(rt, rb, h, n || 8, 1, true), c, o); }
  sph(r, c, o, ws, hs) { return this.add(new THREE.SphereGeometry(r, ws || 10, hs || 8), c, o); }
  dome(r, c, o, th, ws, hs) { return this.add(new THREE.SphereGeometry(r, ws || 12, hs || 6, 0, TAU, 0, th || Math.PI / 2), c, o); }
  cone(r, h, c, o, n) { return this.add(new THREE.ConeGeometry(r, h, n || 7, 1), c, o); }
  ico(r, c, o, det) { return this.add(new THREE.IcosahedronGeometry(r, det || 0), c, Object.assign({ flat: true }, o)); }
  oct(r, c, o) { return this.add(new THREE.OctahedronGeometry(r, 0), c, Object.assign({ flat: true }, o)); }
  dod(r, c, o) { return this.add(new THREE.DodecahedronGeometry(r, 0), c, Object.assign({ flat: true }, o)); }
  tor(R, t, c, o, rs, ts, arc) { return this.add(new THREE.TorusGeometry(R, t, rs || 5, ts || 12, arc || TAU), c, o); }
  get empty() { return this.p.length === 0; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
  mesh(mat, shadow) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow !== false; return m; }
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
function rimInject(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>',
    'float rimK = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);\n\tgl_FragColor.rgb += vec3(0.5, 0.58, 0.7) * pow(rimK, 3.0) * 0.45;\n\t#include <tonemapping_fragment>');
}
function charMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.06 });
  m.onBeforeCompile = rimInject; return m;
}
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
function glowMat(hex) {
  const k = 'g' + hex; let m = GX.mat[k];
  if (!m) m = GX.mat[k] = new THREE.MeshBasicMaterial({ color: lin(hex), toneMapped: false, opacity: 0 });       // (opacity 0 on a thing that is not see-through changes nothing of how it is drawn: it marks it as alight, for the glow: POST)
  return m;
}
function fxMat(hex, opacity, o) {      // additive, one per effect so opacity can animate
  return new THREE.MeshBasicMaterial(Object.assign({ color: lin(hex), transparent: true, opacity: opacity == null ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }, o));
}
function halo(hex, size, opacity) {
  const k = 's' + hex + (opacity || 1); let m = GX.mat[k];
  if (!m) m = GX.mat[k] = new THREE.SpriteMaterial({ map: GX.tex.glow, color: lin(hex), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: (opacity || 1) * HALO_K, toneMapped: false });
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
  // four-point sparkle
  GX.tex.star = canvasTex(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? 3.5 : 31; g[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * q, 32 + Math.sin(a) * q); } g.closePath(); g.fill();
  });
}

/* ---------- renderer ---------- */
function gfxInit(cv) {
  if (typeof THREE === 'undefined') return false;
  let r;
  try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }); } catch (e) { return false; }
  if (!r.getContext()) return false;
  _M4 = new THREE.Matrix4(); _Q4 = new THREE.Quaternion(); _E3 = new THREE.Euler(); _P3 = new THREE.Vector3(); _S3v = new THREE.Vector3();
  GX.r = r; GX.ok = true;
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
  GX.mat.vc = new THREE.MeshLambertMaterial({ vertexColors: true }); GX.mat.vc.onBeforeCompile = fowInject;       // (the rocks and posts of the world wear these two: under the jungle's fog they are dimmed with the ground, 05b_world)
  GX.mat.vcFlat = new THREE.MeshLambertMaterial({ vertexColors: true }); GX.mat.vcFlat.onBeforeCompile = fowInject;
  GX.mat.vcGhost = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false });
  { const o = { vertexColors: true, roughness: 0.4, metalness: 0.15, emissive: lin('#8a5c12'), emissiveIntensity: 0.6 };       // turret plating: gold that glows a little of itself
    GX.mat.gold = new THREE.MeshStandardMaterial(o); GX.mat.goldGhost = new THREE.MeshStandardMaterial(Object.assign({ transparent: true, opacity: 0.3, depthWrite: false }, o)); }
  try { postInit(); } catch (e) { POST.ok = false; }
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
  { const gl = r.getContext(), bf = gl.blendFunc.bind(gl); gl.blendFunc = (s, d) => { if (s === gl.SRC_ALPHA && d === gl.ONE) gl.blendFuncSeparate(s, d, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else bf(s, d); }; }       // (light added to the picture empties its fourth channel by as much as it adds: see above. On the screen itself that channel is not there, and nothing changes)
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
  const gk = GLOW_K[P.glow] || 0;       // (Glow off: the glow is not made at all, which is also less to draw; the colours, the shade and the corners stay)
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
