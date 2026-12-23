/* ============================================================
   What things are made of: tiling textures drawn by the graphics
   card as the game starts (grass, earth, paving, slabs, rock,
   pebbles, water, bark, cloth, leather, metal), leaves, the sky
   that shines in metal, and the materials made of them
   ============================================================ */
/* Nothing here is a picture that has to be fetched. Each surface is a short program that says, for every point of a square that
   repeats without a seam, how light it is and how high it stands; the card works it out once and keeps it. What is kept is
   (how light, slope across, slope down, how high), and the colour itself comes from wherever the surface is laid: one stone
   serves the pale road and the dark ruin. */
const SURF = { ok: false, size: 512, env: null, tex: {} };
const SURF_LIB = `precision highp float; varying vec2 vUv; uniform float uSize;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = h1(mod(i, per)), b = h1(mod(i + vec2(1., 0.), per)), c = h1(mod(i + vec2(0., 1.), per)), d = h1(mod(i + 1., per)); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float fbm(vec2 uv, vec2 per){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(uv * per + float(i) * 7.3, per); per *= 2.; a *= .5; } return s / .96875; }
float ridge(vec2 uv, vec2 per){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { float n = 1. - abs(2. * vn(uv * per + float(i) * 3.7, per) - 1.); s += a * n * n; per *= 2.; a *= .5; } return s / .96875; }
// cells: how far to the nearest border, which cell, how far to its middle
vec4 cells(vec2 p, vec2 per, float jit, float brick){
  vec2 n = floor(p), f = p - n, mg = vec2(0.), mr = vec2(0.); float md = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -2; i <= 2; i++) { vec2 g = vec2(float(i), float(j)), c = mod(n + g, per), o = .5 + (h2(c + 3.1) - .5) * jit; o.x += brick * (mod(c.y, 2.) - .5); vec2 r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float bd = 9.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), c = mod(n + g, per), o = .5 + (h2(c + 3.1) - .5) * jit; o.x += brick * (mod(c.y, 2.) - .5); vec2 r = g + o - f, q = r - mr; if (dot(q, q) > 1e-5) bd = min(bd, dot(.5 * (mr + r), normalize(q))); }
  return vec4(bd, h2(mod(n + mg, per) + 11.7), sqrt(md)); }
`;
const SURF_END = `void main(){ float e = 1. / uSize; vec2 a = S(vUv), b = S(vUv + vec2(e, 0.)), c = S(vUv + vec2(0., e)); vec2 n = vec2(a.y - b.y, a.y - c.y) / e * SLOPE; gl_FragColor = vec4(clamp(a.x, 0., 1.), clamp(n / (1. + abs(n) * .55) * .5 + .5, 0., 1.), clamp(LAST, 0., 1.)); }`;
const SURF_SRC = {
  // blades of grass lying over one another, darker down between them
  grass: [0.022, `vec2 S(vec2 uv){
    float H = .04 + .1 * fbm(uv, vec2(9.)), L = .16 + .2 * H;
    for (int k = 0; k < 7; k++) { float fk = float(k), per = 15. + fk * 3.; vec2 p = uv * per + fk * vec2(.37, .61), i = floor(p);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 c = i + vec2(float(x), float(y)), m = mod(c, per) + fk * 41.; vec2 r = h2(m), q = h2(m + 7.7); float a = q.x * 6.2832, ln = .75 + .45 * r.y;
        vec2 dr = vec2(cos(a), sin(a)), d = p - c - r; float t = dot(d, dr) / ln; if (t < 0. || t > 1.) continue;
        float s = dot(d, vec2(-dr.y, dr.x)) - (q.y - .5) * .7 * t * t, w = .125 * (1. - t * t) + .012, u = abs(s) / w; if (u > 1.) continue;
        float h = (.28 + .72 * t) * (.55 + .1 * fk * .7) * (1. - .3 * u * u); if (h > H) { H = h; L = .26 + .5 * t + (r.x - .5) * .3 + .1 * (1. - u); }
      } }
    return vec2(L, H); }`],
  // trodden earth: lumps, grit, and small stones let into it
  dirt: [0.05, `vec2 S(vec2 uv){
    float n = fbm(uv + .02 * vec2(fbm(uv, vec2(7.)), fbm(uv + .5, vec2(7.))), vec2(5.)), g = fbm(uv, vec2(34.)), m = fbm(uv + .21, vec2(15.)); float H = n * .5 + g * .26 + m * .2, L = .3 + .32 * n + .2 * (g - .5) + .16 * (m - .5);
    vec4 q = cells(uv * 9. + n, vec2(9.), 1., 0.); float cr = smoothstep(.03, .0, q.x) * smoothstep(.52, .66, n); H -= cr * .12; L -= cr * .1;
    vec2 w = vec2(g, m) - .5; vec4 c = cells(uv * 17. + w * .5, vec2(17.), .95, 0.); if (c.y > .8) { float r = .1 + .24 * c.z * c.z, d = c.w + w.x * .35 + w.y * .2, k = smoothstep(r, r * .35, d); H = mix(H, H + .1 + .2 * k, k); L = mix(L, .4 + .24 * c.z + (g - .5) * .3, smoothstep(0., .5, k) * .85); L *= 1. - .25 * smoothstep(r * 1.6, r, d) * (1. - smoothstep(0., .4, k)); }
    return vec2(L, H); }`],
  // broad old flagstones let into the earth, cracked, their edges worn pale; its last sheet: how surely each of them is there (where there are few, those first to go are gone)
  pave: [0.03, `float ps; vec2 S(vec2 uv){
    vec2 w = (vec2(fbm(uv, vec2(5.)), fbm(uv + .37, vec2(5.))) - .5) * .35; vec4 c = cells(uv * vec2(6., 7.) + w, vec2(6., 7.), .95, .5);
    float g = fbm(uv, vec2(44.)), n = fbm(uv + c.yz, vec2(9.)), ed = c.x + (g - .5) * .035 + (n - .5) * .03, k = smoothstep(.022, .05, ed); vec4 q = cells(uv * vec2(9., 7.) + c.yz * 3. + w, vec2(9., 7.), 1., 0.);
    float cr = c.z > .45 ? smoothstep(.014, .003, q.x + (g - .5) * .02) : 0., tilt = dot(fract(uv * vec2(6., 7.)) - .5, c.yz - .5) * .5, pit = smoothstep(.66, .8, fbm(uv + .2, vec2(26.))), scr = smoothstep(.62, .8, fbm(uv * mat2(.8, .6, -.6, .8) + c.yz, vec2(8., 40.)));
    ps = (.10 + .90 * h1(c.yz * 57.3)) * k * (1. - cr * .7); float H = mix(.1 + .14 * g, .6 + tilt + (n - .5) * .14 + (g - .5) * .05 - cr * .22 - pit * .05, k);
    float L = mix(.16 + .1 * g, .42 + (c.y - .5) * .24 + (n - .5) * .34 + (g - .5) * .14 - cr * .26 - pit * .10 - scr * .07 + .24 * smoothstep(.10, .045, ed) * smoothstep(.02, .05, ed) * (.4 + n), k); return vec2(L, H); }`, 1],
  // cut slabs, laid true, their edges worn
  slab: [0.045, `vec2 S(vec2 uv){
    vec2 p = uv * vec2(4., 6.); float row = floor(p.y); p.x += .5 * mod(row, 2.) + .2 * (h1(vec2(row, 4.)) - .5); vec2 i = vec2(mod(floor(p.x), 4.), row), f = fract(p), r = h2(i + 5.5);
    float g = fbm(uv, vec2(40.)), n = fbm(uv + r, vec2(8.)); vec2 d = min(f, 1. - f) * vec2(1., .667); float ed = min(d.x, d.y) + (g - .5) * .022 + (n - .5) * .03, k = smoothstep(.012, .04, ed);
    vec4 q = cells(uv * 5. + .3 * n, vec2(5.), 1., 0.); float cr = r.y > .62 ? smoothstep(.016, .003, q.x) : 0., pit = smoothstep(.7, .82, fbm(uv + .2, vec2(24.)));
    float H = mix(.2 + .12 * g, .66 + (r.x - .5) * .07 + (n - .5) * .1 + .08 * smoothstep(.03, .1, ed) - cr * .16 - pit * .06, k), L = mix(.2 + .1 * g, .54 + (r.x - .5) * .14 + (n - .5) * .24 + (g - .5) * .14 - cr * .2 - pit * .08 + .05 * smoothstep(.08, .04, ed), k); return vec2(L, H); }`],
  // the face of a cliff: beds of rock broken into blocks, cracked and weathered
  rock: [0.09, `vec2 S(vec2 uv){
    vec2 w = vec2(fbm(uv, vec2(4.)), fbm(uv + .43, vec2(4.))) - .5; vec4 a = cells(uv * vec2(4., 6.) + w * 1.5, vec2(4., 6.), .85, .5), b = cells(uv * vec2(9., 13.) + w * 2.6, vec2(9., 13.), .9, .5);
    float r = ridge(uv + w * .1, vec2(5.)), g = fbm(uv, vec2(26.)), ka = smoothstep(0., .16, a.x + (g - .5) * .09), kb = smoothstep(0., .1, b.x + (g - .5) * .08);
    float H = .16 + ka * (.34 + (a.y - .5) * .26) + kb * (.13 + (b.y - .5) * .12) * ka + r * .16 + (g - .5) * .16;
    float L = .2 + ka * (.2 + (a.z - .5) * .1) + kb * .1 + r * .12 + (g - .5) * .24 + (b.z - .5) * .1; return vec2(L, H); }`],
  // a river bed: round stones, large and small
  pebble: [0.06, `vec2 S(vec2 uv){
    float g = fbm(uv, vec2(30.)); vec4 a = cells(uv * 9., vec2(9.), .85, 0.), b = cells(uv * 22., vec2(22.), .9, 0.), c = cells(uv * 47., vec2(47.), .9, 0.);
    float H = .1 + .18 * smoothstep(0., .4, c.x), L = .3 + .2 * c.y, kb = smoothstep(.55, .1, b.w) * smoothstep(0., .1, b.x); if (b.y > .3) { H = max(H, .22 + .28 * sqrt(kb)); L = mix(L, .3 + .4 * b.z + (g - .5) * .2, smoothstep(.0, .12, kb)); }
    float ka = smoothstep(.52, .12, a.w + (g - .5) * .1) * smoothstep(.0, .1, a.x); if (a.y > .52) { float h = .38 + .5 * sqrt(ka); if (ka > .01) { H = mix(H, h, smoothstep(0., .1, ka)); L = mix(L * .6, .34 + .4 * a.z + (g - .5) * .24, smoothstep(0., .1, ka)); } } return vec2(L, H); }`],
  // bark, running up the trunk
  bark: [0.05, `vec2 S(vec2 uv){
    vec2 w = vec2(fbm(uv, vec2(4., 3.)) - .5, 0.); vec4 c = cells(uv * vec2(9., 3.) + w * 3., vec2(9., 3.), .9, .5); float g = fbm(uv, vec2(40., 12.)), k = smoothstep(.0, .22, c.x + (g - .5) * .16);
    return vec2(.2 + k * .34 + (g - .5) * .4 + (c.y - .5) * .12, .15 + k * .55 + (g - .5) * .4); }`],
};
/* the grain of what is worn and held, one to a channel: woven cloth; leather and skin; metal, its scuffs and brushing; wood, stone, bone */
const SURF_WEAR = `void main(){ vec2 uv = vUv; float g = fbm(uv, vec2(30.));
  vec2 q = uv * 40.; float s = mod(floor(q.x) + floor(q.y), 2.); vec2 f = abs(fract(q) - .5) * 2.; float th = s > .5 ? (1. - f.x * f.x) * (.75 + .25 * f.y) : (1. - f.y * f.y) * (.75 + .25 * f.x); float cloth = .3 + .5 * th + (fbm(uv, vec2(12.)) - .5) * .5;
  vec4 c = cells(uv * 26., vec2(26.), .95, 0.), d = cells(uv * 9. + g, vec2(9.), 1., 0.); float lea = .3 + .45 * smoothstep(0., .24, c.x) + (fbm(uv + .3, vec2(7.)) - .5) * .5 - .16 * smoothstep(.04, 0., d.x);
  float br = vn(uv * vec2(6., 190.), vec2(6., 190.)), sc = smoothstep(.02, .0, cells(uv * vec2(3., 7.) + g * .3, vec2(3., 7.), 1., .5).x) * step(.5, fbm(uv + .7, vec2(6.))); float met = .5 + (br - .5) * .28 + (fbm(uv, vec2(8.)) - .5) * .55 - sc * .2;
  float wd = .5 + (fbm(uv, vec2(5., 44.)) - .5) * .7 + (fbm(uv, vec2(11.)) - .5) * .45;
  gl_FragColor = clamp(vec4(cloth, lea, met, wd), 0., 1.); }`;
/* water: the slope of its small waves, two sorts of them, and the net of light (caustics) under it */
const SURF_WATER = `float wv(vec2 uv){ return fbm(uv + .03 * vec2(vn(uv * 5., vec2(5.)), vn(uv * 5. + 3., vec2(5.))), vec2(6.)); }
  float ca(vec2 uv){ vec4 c = cells(uv * 7. + .5 * vec2(fbm(uv, vec2(5.)), fbm(uv + .4, vec2(5.))), vec2(7.), 1., 0.); return c.x; }
  void main(){ float e = 1.5 / uSize, a = wv(vUv), b = wv(vUv + vec2(e, 0.)), c = wv(vUv + vec2(0., e)); vec2 n = vec2(a - b, a - c) / e * .16; gl_FragColor = vec4(clamp(n * .5 + .5, 0., 1.), pow(1. - smoothstep(0., .16, ca(vUv)), 2.), a); }`;

function surfBake(src, size, slope, last) {       // a surface, worked out by the card into a texture that repeats
  const r = GX.r, rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, generateMipmaps: true, depthBuffer: false, stencilBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(2, GX.maxAniso || 1) });       // (seen from above, a surface is never very slanted)
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SURF_LIB + (slope ? '#define SLOPE ' + slope.toFixed(4) + '\n' + src + SURF_END.replace('void main(){', last ? 'void main(){ S(vUv); float p0 = ps; ' : 'void main(){ ').replace('LAST', last ? 'p0' : 'a.y') : src), uniforms: { uSize: { value: size } }, depthTest: false, depthWrite: false });
  const P = SURF.quad || (SURF.quad = (() => { const s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const q = new THREE.Mesh(g, null); q.frustumCulled = false; s.add(q); return { s, q, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; })());
  P.q.material = m; r.setRenderTarget(rt); r.render(P.s, P.c); r.setRenderTarget(null); m.dispose(); return rt.texture;
}
/* A sprig of leaves, drawn: k 'leaf' (broad leaves round a twig), 'pine' (needles down a bough), 'fern' (a frond). White and grey, the
   tree gives it its colour; what is clear in it is clear in the tree. */
function leafTex(k) {
  const S = 256, t = canvasTex(S, S, g => {
    let s = 7; const R = () => hash2(s++, 17, 471);
    const leaf = (x, y, a, L, w, v) => {
      g.save(); g.translate(x, y); g.rotate(a); const q = Math.round(v * 255), gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, `rgb(${q},${q},${q})`); gr.addColorStop(0.49, `rgb(${q * 0.86 | 0},${q * 0.88 | 0},${q * 0.86 | 0})`); gr.addColorStop(0.51, `rgb(${q * 0.68 | 0},${q * 0.72 | 0},${q * 0.68 | 0})`); gr.addColorStop(1, `rgb(${q * 0.8 | 0},${q * 0.83 | 0},${q * 0.8 | 0})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.22, -w * 1.25, L * 0.62, -w * 1.05, L, 0); g.bezierCurveTo(L * 0.62, w * 1.05, L * 0.22, w * 1.25, 0, 0); g.fill();
      g.strokeStyle = `rgba(255,255,255,${0.32 * v})`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.94, 0); g.stroke(); g.restore();
    };
    if (k === 'leaf') {
      for (let l = 0; l < 3; l++) for (let i = 0; i < 34 - l * 7; i++) { const a = i * 2.39996 + l, d = Math.sqrt((i + 0.5) / (34 - l * 7)) * (106 - l * 20), x = S / 2 + Math.cos(a) * d * 0.84, y = S / 2 + Math.sin(a) * d * 0.84; leaf(x, y, a + (R() - 0.5) * 1.7, 25 + R() * 15, 7 + R() * 4, 0.56 + l * 0.15 + R() * 0.14); }
    } else if (k === 'pine') {
      g.lineCap = 'round'; const bough = (x0, y0, a, L, v) => { const n = Math.round(L / 3.4); for (let i = 0; i < n; i++) { const t = i / n, x = x0 + Math.cos(a) * L * t, y = y0 + Math.sin(a) * L * t, l = (20 - 9 * t) * (0.8 + R() * 0.4); for (const sd of [-1, 1]) { const q = Math.round((v + R() * 0.26) * 255); g.strokeStyle = `rgb(${q},${q},${q})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + sd * (0.75 + R() * 0.3)) * l, y + Math.sin(a + sd * (0.75 + R() * 0.3)) * l); g.stroke(); } } g.strokeStyle = 'rgb(120,104,88)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); g.stroke(); };
      for (const [f, a, L] of [[0.16, 0.62, 80], [0.16, -0.62, 80], [0.36, 0.6, 74], [0.36, -0.6, 74], [0.56, 0.55, 58], [0.56, -0.55, 58]]) bough(8 + f * 240, S / 2, a, L, 0.5); bough(8, S / 2, 0, 236, 0.66);
    } else {
      g.lineCap = 'round'; const n = 24; for (let i = 0; i < n; i++) { const t = i / n, x = 8 + t * 236, w = 92 * Math.sin(Math.PI * Math.pow(0.12 + t * 0.88, 0.75)); for (const sd of [-1, 1]) leaf(x, S / 2, sd * (1.28 - t * 0.5), w, 6.4 * (1 - t * 0.5), 0.6 + R() * 0.3); } g.strokeStyle = 'rgb(200,205,170)'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, S / 2); g.lineTo(246, S / 2); g.stroke();
    }
  }, { anisotropy: Math.min(4, GX.maxAniso), premultiplyAlpha: true });
  return t;
}
/* The sky as polished things see it: bright and cool above, warm at the horizon, green and dim below, and the sun. */
function surfEnv() {
  const sc = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 24), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ vec3 d = normalize(vP); float y = d.y; vec3 c = mix(vec3(.62, .66, .66), vec3(.26, .42, .66), smoothstep(0., .7, y)); c = mix(c, mix(vec3(.17, .19, .13), vec3(.08, .1, .07), smoothstep(0., -.8, y)), smoothstep(.04, -.1, y));
      float s = max(0., dot(d, normalize(vec3(-6.5, 14., 7.5)))); c += vec3(1., .9, .7) * (pow(s, 60.) * 7. + pow(s, 7.) * .55); float w = max(0., dot(d, normalize(vec3(.6, .35, .7)))); c += vec3(.75, .85, 1.) * smoothstep(.86, .95, w) * .85; gl_FragColor = vec4(c, 1.);
#include <encodings_fragment>
}` });
  sc.add(new THREE.Mesh(g, m)); const pm = new THREE.PMREMGenerator(GX.r), rt = pm.fromScene(sc, 0.02); pm.dispose(); g.dispose(); m.dispose(); return rt.texture;
}
function surfInit(size) {
  const T = SURF.tex; SURF.size = size;
  for (const k in SURF_SRC) T[k] = surfBake(SURF_SRC[k][1], k === 'bark' ? size >> 1 : size, SURF_SRC[k][0], SURF_SRC[k][2]);
  T.wear = surfBake(SURF_WEAR, 512); T.water = surfBake(SURF_WATER, 512); for (const k of ['leaf', 'pine', 'fern']) T[k] = leafTex(k);
  try { SURF.env = surfEnv(); } catch (e) { SURF.env = null; }
  SURF.ok = true;
}

/* ---------- the materials ---------- */
const SURF_DN = 'vec2 dn(vec2 e) { vec2 v = e * 2.0 - 1.0; return v / (1.001 - 0.55 * abs(v)); }\n';
/* Light that would come out whiter than white is bent over instead of cut off, so that a sunlit stone keeps its colour and its grain. */
const SURF_SHOULDER = '{ vec3 hc = gl_FragColor.rgb; float hm = max(hc.r, max(hc.g, hc.b)); if (hm > 0.62) gl_FragColor.rgb = hc * ((0.62 + 0.38 * (1.0 - exp((0.62 - hm) / 0.38))) / hm); }\n';
/* The ground. What lies where is told by a mask painted with the map (05b_world: red: the roads' paving; green: bare earth; blue: cut
   slabs; the fourth: the river's bed); the rest is grass, and wherever the land is steep the rock comes through. Each lies over
   the one below by how high its own surface stands there, so earth fills the joints of the paving before it covers the stones, and
   grass ends in blades and not in a line. The painting itself (map) only tints: shade under the walls, a side's colours, wear.
   q: 0 is the plain one for Low: the same surfaces, looked up once each and lit without their slopes. */
const GROUND_C = {
  day: { g0: [0.008, 0.018, 0.008], g1: [0.098, 0.158, 0.034], g2: [0.168, 0.172, 0.046], d0: [0.022, 0.019, 0.013], d1: [0.205, 0.166, 0.106], p0: [0.018, 0.020, 0.018], p1: [0.215, 0.222, 0.176], s0: [0.018, 0.021, 0.023], s1: [0.215, 0.226, 0.212], r0: [0.012, 0.016, 0.018], r1: [0.255, 0.250, 0.215], b0: [0.014, 0.028, 0.032], b1: [0.180, 0.195, 0.165] },
  gloom: { g0: [0.012, 0.024, 0.016], g1: [0.120, 0.160, 0.085], g2: [0.170, 0.155, 0.090], d0: [0.030, 0.024, 0.024], d1: [0.220, 0.185, 0.155], p0: [0.034, 0.034, 0.036], p1: [0.420, 0.385, 0.350], s0: [0.036, 0.040, 0.050], s1: [0.400, 0.410, 0.440], r0: [0.020, 0.020, 0.024], r1: [0.290, 0.280, 0.285], b0: [0.020, 0.030, 0.030], b1: [0.240, 0.250, 0.230] },
};
function groundMat(q, tint, mask, gloom) {
  const T = SURF.tex, C = GROUND_C[gloom ? 'gloom' : 'day'], full = q > 0 && GX.r.capabilities.isWebGL2, M = full ? new THREE.MeshStandardMaterial({ map: tint, roughness: 0.92, metalness: 0 }) : new THREE.MeshLambertMaterial({ map: tint });
  const col = k => 'vec3(' + C[k].map(v => v.toFixed(3)).join(', ') + ')';
  const lod = (t, uv, k) => GX.r.capabilities.isWebGL2 ? `texture2DLodEXT(${t}, ${uv}, Lp + log2(${k}))` : `texture2D(${t}, ${uv})`;       // (the level of detail is worked out once for the whole pixel, so what does not show need not be read)
  M.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uMask: { value: mask }, tG: { value: T.grass }, tD: { value: T.dirt }, tP: { value: T.pave }, tS: { value: T.slab }, tR: { value: T.rock }, tB: { value: T.pebble } });
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.0)).xyz; vWn = normal;');
    let fs = 'varying vec3 vWp; varying vec3 vWn; uniform sampler2D uMask, tG, tD, tP, tS, tR, tB;\n' + SURF_DN + sh.fragmentShader;
    if (full) fs = fs.replace('#include <map_fragment>', `
      vec3 tint = mapTexelToLinear(texture2D(map, vUv)).rgb * 2.0, Ng = normalize(vWn), alb; vec2 P = vWp.xz, px = dFdx(P), py = dFdy(P); vec3 wx = dFdx(vWp), wy = dFdy(vWp); float Lp = 0.25 * log2(dot(px, px) * dot(py, py) + 1e-20) + ${Math.log2(SURF.size).toFixed(1)}, Lw = 0.25 * log2(dot(wx, wx) * dot(wy, wy) + 1e-20) + ${(Math.log2(SURF.size) + Math.log2(0.34)).toFixed(2)}; float rgh = 0.95, hg;
      vec4 mk = texture2D(uMask, P / ${WM.toFixed(2)}); float lo = texture2D(tD, P * 0.031).w, lo2 = texture2D(tD, P.yx * 0.083 + 0.3).w; vec2 nn;
      vec4 g = vec4(0.5); float cov = max(max(mk.r * 0.95, mk.b), mk.g); if (true) { float gs = smoothstep(0.44, 0.52, lo2); if (gs < 0.99) g = texture2DLodEXT(tG, P * 0.30, Lp + log2(0.30)); if (gs > 0.01) { mat2 gr = mat2(0.168, 0.126, -0.126, 0.168); g = mix(g, texture2DLodEXT(tG, gr * P, Lp - 2.25), gs); } }
      vec3 lush = mix(${col('g1')}, ${col('g2')}, smoothstep(0.34, 0.66, lo * 0.6 + lo2 * 0.4)); alb = mix(${col('g0')}, lush, g.x * g.x * 0.55 + g.x * 0.62) * (0.72 + 0.56 * lo2); nn = dn(g.yz) * 0.62; hg = g.w;
      float lb = texture2D(tD, P * 0.019 + 0.6).w; float bare = mk.g * (0.52 + 0.14 * mk.r) + (lo2 - 0.5) * 0.9 + (lo - 0.5) * 1.05 - 0.02, wd = smoothstep(0.3, 0.62, bare + (0.45 - g.w) * 0.5);
      if (wd > 0.01 && mk.b < 0.97) { vec4 t = texture2DLodEXT(tD, P * 0.27, Lp + log2(0.27)); vec3 c = mix(${col('d0')}, ${col('d1')}, t.x) * (0.8 + 0.4 * lo); alb = mix(alb, c, wd); nn = mix(nn, dn(t.yz) * 0.9, wd); hg = mix(hg, t.w, wd); }
      if (mk.a > 0.01) { vec4 t = texture2DLodEXT(tB, P * 0.31, Lp + log2(0.31)); float w = smoothstep(0.3, 0.6, mk.a + (t.w - hg) * 0.5); alb = mix(alb, mix(${col('b0')}, ${col('b1')}, t.x), w); nn = mix(nn, dn(t.yz), w); hg = mix(hg, t.w, w); rgh = mix(rgh, 0.45, w); alb *= 1.0 - 0.45 * smoothstep(0.02, 0.3, mk.a) * (1.0 - w); }
      float pr = max(mk.r, mk.g * 0.52); if (pr > 0.01) { vec4 t = texture2DLodEXT(tP, P * 0.125, Lp + log2(0.125)); float cv = clamp(pr * (0.07 + 1.10 * smoothstep(0.43, 0.63, lb * 0.65 + lo2 * 0.35)), 0.0, 0.94), w = smoothstep(1.0 - cv, 1.035 - cv, t.w); vec3 c = mix(${col('p0')}, ${col('p1')}, t.x) * (0.82 + 0.36 * lo2);
        c = mix(c, lush * (0.30 + 0.6 * g.x), 0.62 * smoothstep(0.52, 0.80, lo2 + (0.45 - t.x) * 0.5)); alb = mix(alb * (1.0 - 0.45 * smoothstep(0.90 - cv, 1.0 - cv, t.w) * (1.0 - w)), c, w); nn = mix(nn, dn(t.yz) * 0.95, w); hg = mix(hg, 0.62, w); rgh = mix(rgh, 0.80, w); }
      if (mk.b > 0.01) { vec4 t = texture2DLodEXT(tS, P * 0.21, Lp + log2(0.21)); float w = smoothstep(0.4, 0.6, mk.b + (t.w - 0.5) * 0.5); vec3 c = mix(${col('s0')}, ${col('s1')}, t.x) * (0.82 + 0.36 * lo2); alb = mix(alb, c, w); nn = mix(nn, dn(t.yz) * 1.1, w); rgh = mix(rgh, 0.74 - 0.24 * t.x, w); }
      vec3 Nw = normalize(Ng + vec3(nn.x, 0.0, nn.y)); float st = 1.0 - Ng.y, wr = smoothstep(0.05, 0.16, st + (0.5 - hg) * 0.1 + (lo2 - 0.5) * 0.08);
      if (wr > 0.01) { vec3 aw = pow(abs(Ng), vec3(3.0)); aw.xz += 0.02; float ks = 0.34; aw /= aw.x + aw.y + aw.z; vec4 t1 = vec4(0.5), t2 = t1, t3 = t1; if (aw.x > 0.06) t1 = texture2DLodEXT(tR, vWp.zy * ks, Lw); if (aw.z > 0.06) t2 = texture2DLodEXT(tR, vWp.xy * ks + 0.37, Lw); if (aw.y > 0.06) t3 = texture2DLodEXT(tR, vWp.xz * ks + 0.71, Lw);
        vec4 t = t1 * aw.x + t2 * aw.z + t3 * aw.y; vec2 n1 = dn(t1.yz) * aw.x, n2 = dn(t2.yz) * aw.z, n3 = dn(t3.yz) * aw.y; vec3 Nr = normalize(Ng + (vec3(n2.x, n1.y + n2.y, n1.x) + vec3(n3.x, 0.0, n3.y)) * 1.25), c = mix(${col('r0')}, ${col('r1')}, t.x * 1.15) * (0.75 + 0.5 * lo);
        float ms = smoothstep(0.62, 0.95, Nr.y + (lo2 - 0.5) * 0.5 + (t.w - 0.5) * 0.3); c = mix(c, lush * (0.35 + 0.5 * t.x), ms * 0.75); float e = smoothstep(0.25, 0.75, wr + (t.w - 0.5) * 0.6); alb = mix(alb, c, e); Nw = normalize(mix(Nw, Nr, e)); rgh = mix(rgh, 0.88, e); }
      diffuseColor.rgb = alb * tint;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(Nw, 0.0)).xyz);');
    else fs = fs.replace('#include <map_fragment>', `
      vec3 tint = mapTexelToLinear(texture2D(map, vUv)).rgb * 2.0, alb; vec2 P = vWp.xz; vec4 mk = texture2D(uMask, P / ${WM.toFixed(2)}); float lo = texture2D(tD, P * 0.031).w;
      ${GX.r.capabilities.isWebGL2 ? `vec2 px = dFdx(P), py = dFdy(P); float Lp = 0.25 * log2(dot(px, px) * dot(py, py) + 1e-20) + ${Math.log2(SURF.size).toFixed(1)};` : ''}
      float wd = smoothstep(0.35, 0.6, mk.g * 0.8 + (lo - 0.5) * 1.3); alb = vec3(0.0); if (mk.b < 0.97) { if (wd < 0.99) { vec4 g = ${lod('tG', 'P * 0.30', '0.30')}; alb = mix(${col('g0')}, mix(${col('g1')}, ${col('g2')}, smoothstep(0.4, 0.6, lo)), g.x * g.x * 0.55 + g.x * 0.62); } if (max(wd, mk.a) > 0.01) { vec4 d = ${lod('tD', 'P * 0.27', '0.27')}; alb = mix(alb, mix(${col('d0')}, ${col('d1')}, d.x), wd); alb = mix(alb, mix(${col('b0')}, ${col('b1')}, d.x), smoothstep(0.35, 0.6, mk.a)); } }
      if (mk.r > 0.01) { vec4 t = ${lod('tP', 'P * 0.125', '0.125')}; float cv = clamp(mk.r * (0.07 + 1.10 * smoothstep(0.44, 0.60, texture2D(tD, P * 0.019 + 0.6).w)), 0.0, 0.94); alb = mix(alb, mix(${col('p0')}, ${col('p1')}, t.x), smoothstep(1.0 - cv, 1.04 - cv, t.w)); } if (mk.b > 0.01) { vec4 s = ${lod('tS', 'P * 0.21', '0.21')}; alb = mix(alb, mix(${col('s0')}, ${col('s1')}, s.x), smoothstep(0.4, 0.6, mk.b)); }
      float st = 1.0 - normalize(vWn).y; if (st > 0.05) { vec4 r = ${lod('tR', 'vec2(P.x + P.y, vWp.y * 1.4 + (P.x - P.y) * 0.4) * 0.34', '0.4')}; alb = mix(alb, mix(${col('r0')}, ${col('r1')}, r.x * 1.15), smoothstep(0.05, 0.16, st)); }
      diffuseColor.rgb = alb * tint;`);
    sh.fragmentShader = fs.replace('#include <tonemapping_fragment>', SURF_SHOULDER);
  };
  M.customProgramCacheKey = () => 'ground' + (full ? 1 : 0) + (gloom ? 'g' : 'd'); return M;
}
/* Stone that stands by itself: boulders, and whatever is built of rough stone. The rock's own surface is laid on it from three sides in
   the world's measure, and moss on what looks up (moss: how much). Its colour comes from the corners and from each stone of a scatter. */
/* the ground of the lobby's glade: grass, giving way to old paving about the dais (its corners' colours: how light it is there) */
function gladeMat() {
  const T = SURF.tex, C = GROUND_C.day, col = k => 'vec3(' + C[k].map(v => v.toFixed(3)).join(', ') + ')', M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  M.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tG: { value: T.grass }, tD: { value: T.dirt }, tP: { value: T.pave } });
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = position; vWn = normal;');
    sh.fragmentShader = 'varying vec3 vWp; varying vec3 vWn; uniform sampler2D tG, tD, tP;\n' + SURF_DN + sh.fragmentShader.replace('#include <color_fragment>', `
      vec2 P = vWp.xz; float r = length(P), lo = texture2D(tD, P * 0.031).w, lo2 = texture2D(tD, P.yx * 0.083 + 0.3).w; vec4 g = texture2D(tG, P * 0.42), d = texture2D(tD, P * 0.3), t = texture2D(tP, P * 0.4 + 0.13);
      vec3 alb = mix(${col('g0')}, mix(${col('g1')}, ${col('g2')}, smoothstep(0.34, 0.66, lo * 0.6 + lo2 * 0.4)), g.x * g.x * 0.55 + g.x * 0.62) * (0.72 + 0.56 * lo2); vec2 nn = dn(g.yz) * 0.7;
      float wd = smoothstep(0.35, 0.65, smoothstep(4.6, 2.4, r) + (lo2 - 0.5) * 1.1 + (0.45 - g.w) * 0.6); alb = mix(alb, mix(${col('d0')}, ${col('d1')}, d.x) * 0.8, wd); nn = mix(nn, dn(d.yz) * 0.9, wd);
      float wp = smoothstep(0.42, 0.6, smoothstep(3.9, 2.2, r) + (lo2 - 0.5) * 0.7 + (t.w - 0.5) * 0.7 - 0.08); alb = mix(alb, mix(${col('s0')}, ${col('p1')}, t.x) * 0.72, wp); nn = mix(nn, dn(t.yz) * 1.1, wp);
      diffuseColor.rgb = alb * vColor;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(normalize(vWn) + vec3(nn.x, 0.0, nn.y)), 0.0)).xyz);');
  };
  M.customProgramCacheKey = () => 'glade'; return M;
}
/* Stone of one colour for what has no colours at its corners (statues, rubble, spikes): the rock's own grain, held to the thing itself. */
function plainStone(hex, rough) {
  const k = 'ps' + hex; if (GX.mat[k]) return GX.mat[k]; const M = GX.mat[k] = new THREE.MeshStandardMaterial({ color: lin(hex), roughness: rough || 0.9, metalness: 0 });
  M.onBeforeCompile = sh => {
    sh.uniforms.tR = { value: SURF.tex.rock }; sh.vertexShader = 'varying vec3 vOp; varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOp = position; vOn = normal;');
    sh.fragmentShader = 'varying vec3 vOp; varying vec3 vOn; uniform sampler2D tR;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
      vec3 aw = pow(abs(normalize(vOn)), vec3(4.0)); aw /= aw.x + aw.y + aw.z; float ps = 0.9; vec4 t = texture2D(tR, vOp.zy * ps) * aw.x + texture2D(tR, vOp.xy * ps + 0.37) * aw.z + texture2D(tR, vOp.xz * ps + 0.71) * aw.y; diffuseColor.rgb *= 0.35 + 1.0 * t.x;`);
  };
  M.customProgramCacheKey = () => 'pstone'; return M;
}
function rockMat(moss) {
  const k = 'rock' + moss; if (GX.mat[k]) return GX.mat[k]; const M = GX.mat[k] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  M.onBeforeCompile = sh => {
    sh.uniforms.tR = { value: SURF.tex.rock };
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vWp = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; vWn = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
      #else
        vWp = (modelMatrix * vec4(position, 1.0)).xyz; vWn = mat3(modelMatrix) * normal;
      #endif`);
    sh.fragmentShader = 'varying vec3 vWp; varying vec3 vWn; uniform sampler2D tR;\n' + SURF_DN + sh.fragmentShader.replace('#include <color_fragment>', `
      vec3 Ng = normalize(vWn), aw = pow(abs(Ng), vec3(4.0)); aw /= aw.x + aw.y + aw.z; vec4 t1 = texture2D(tR, vWp.zy * 0.42), t2 = texture2D(tR, vWp.xy * 0.42 + 0.37), t3 = texture2D(tR, vWp.xz * 0.42 + 0.71), t = t1 * aw.x + t2 * aw.z + t3 * aw.y;
      vec2 n1 = dn(t1.yz) * aw.x, n2 = dn(t2.yz) * aw.z, n3 = dn(t3.yz) * aw.y; vec3 Nr = normalize(Ng + vec3(n2.x + n3.x, n1.y + n2.y, n1.x + n3.y) * 0.95);
      vec3 rc = vColor * (0.12 + 1.45 * t.x); rc = mix(rc, vec3(0.085, 0.14, 0.035) * (0.4 + 1.3 * t.x), smoothstep(0.55, 0.95, Nr.y + (t.w - 0.5) * 0.7) * ${moss.toFixed(2)}); diffuseColor.rgb *= rc;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(Nr, 0.0)).xyz);').replace('#include <tonemapping_fragment>', SURF_SHOULDER);
  };
  M.customProgramCacheKey = () => k; return M;
}
/* Leaves. A tree's crown is a few dozen cards with a sprig drawn on each (leafTex); they are lit as the round crown they make up, not as
   the flat cards they are. The trunk is of the same mesh: its corners have a texture place left of -1, and wear bark. sway: how much
   the wind moves them. Whatever is drawn is solid (its fourth channel full: what is not is taken for alight, POST). */
const LEAF_CUT = `float lA = tl.a * (1.0 + max(0.0, 0.5 * log2(max(dot(dFdx(vLuv * 256.0), dFdx(vLuv * 256.0)), dot(dFdy(vLuv * 256.0), dFdy(vLuv * 256.0))))) * 0.3);`;
function leafMat(k, sway) {
  const key = 'lf' + k; if (GX.mat[key]) return GX.mat[key]; const M = GX.mat[key] = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  M.onBeforeCompile = sh => {
    swayInject(sway, 0.25)(sh); sh.uniforms.tL = { value: SURF.tex[k] }; sh.uniforms.tK = { value: SURF.tex.bark };
    sh.vertexShader = 'attribute vec2 luv; varying vec2 vLuv; varying vec3 vBk;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vLuv = luv; vBk = color;');
    sh.fragmentShader = 'uniform sampler2D tL, tK; varying vec2 vLuv; varying vec3 vBk;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
      vec4 tl = texture2D(tL, vLuv), tk = texture2D(tK, vLuv); ${LEAF_CUT}
      if (vLuv.x < -0.9) diffuseColor.rgb = vBk * (0.2 + 1.5 * tk.x); else { if (lA < 0.42) discard; diffuseColor.rgb = vColor * (tl.rgb / max(tl.a, 0.05)) * 1.5; }`)
      .replace(/gl_FrontFacing/g, 'true').replace('#include <tonemapping_fragment>', SURF_SHOULDER);
  };
  M.customProgramCacheKey = () => key; return M;
}
function leafDepth(k) {       // the shade the leaves throw: with the same holes in it
  const key = 'ld' + k; if (GX.mat[key]) return GX.mat[key]; const M = GX.mat[key] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  M.onBeforeCompile = sh => { sh.uniforms.tL = { value: SURF.tex[k] }; sh.vertexShader = 'attribute vec2 luv; varying vec2 vLuv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLuv = luv;'); sh.fragmentShader = 'uniform sampler2D tL; varying vec2 vLuv;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'if (vLuv.x > -0.9 && texture2D(tL, vLuv).a < 0.4) discard;'); };
  M.customProgramCacheKey = () => key; return M;
}
/* Blades of grass: lit from both sides alike, a little of the sun coming through them toward their tips (their corners' colours say
   how light). near: leans away from whoever walks through (uFoot: where the player's hero stands). */
function bladeMat(sway) {
  const key = 'bl' + sway; if (GX.mat[key]) return GX.mat[key]; const M = GX.mat[key] = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  M.onBeforeCompile = sh => { swayInject(sway, 0.0)(sh); sh.fragmentShader = sh.fragmentShader.replace(/gl_FrontFacing/g, 'true').replace('#include <tonemapping_fragment>', SURF_SHOULDER); };
  M.customProgramCacheKey = () => key; return M;
}

/* ---------- shapes ---------- */
/* Many-cornered things put together by hand: cards of leaves, blades, trunks. Corners are [place, which way they are lit, colour, place in
   the texture]. */
class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  v(x, y, z, nx, ny, nz, r, g, b, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.u.push(u == null ? -2 : u, v || 0); return this.p.length / 3 - 1; }
  add(g, col, bark, sh) {       // a plain shape laid in; bark: how its surface goes up it (across, along) for the trunk's texture
    const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, c = lin(col), s = sh == null ? 0.7 : sh; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.count; i++) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    for (let i = 0; i < P.count; i++) { const k = s + (1 - s) * (P.getY(i) - y0) / (y1 - y0 || 1), a = Math.atan2(N.getX(i), N.getZ(i)); this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), c.r * k, c.g * k, c.b * k, -3 + Math.abs(a) / Math.PI * (bark || 1), P.getY(i) * 1.6); }
    if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) this.i.push(b + I[i]); } else for (let i = 0; i < P.count; i++) this.i.push(b + i); g.dispose(); return this;
  }
  blade(x, z, y, h, w, ry, bend, c0, c1, n) {       // one blade of grass, from its foot to its point, bent over
    const a = lin(c0), b = lin(c1), s = Math.sin(ry), c = Math.cos(ry), o = this.p.length / 3; n = n || 4;
    for (let i = 0; i <= n; i++) { const t = i / n, q = w * (1 - t * t * 0.92) * (0.72 + 0.6 * t * (1 - t) * 2), d = bend * t * t, yy = y + h * t * (1 - 0.22 * Math.abs(bend) / (h || 1) * t), X = x + s * d, Z = z + c * d, k = 0.35 + 0.65 * t, R = (a.r + (b.r - a.r) * t) * k, G = (a.g + (b.g - a.g) * t) * k, B = (a.b + (b.b - a.b) * t) * k, ny = 0.86, nx = s * 0.35, nz = c * 0.35;
      if (i === n) this.v(X, yy, Z, nx, ny, nz, R, G, B); else { this.v(X + c * q, yy, Z - s * q, nx + c * 0.3, ny, nz - s * 0.3, R, G, B); this.v(X - c * q, yy, Z + s * q, nx - c * 0.3, ny, nz + s * 0.3, R, G, B); } }
    for (let i = 0; i < n - 1; i++) { const k = o + i * 2; this.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } this.i.push(o + (n - 1) * 2, o + (n - 1) * 2 + 1, o + n * 2); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('luv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
/* A stone: a ball pushed in and out by a few broad bumps and cut flat here and there, as a boulder is. */
function stoneGeo(seed, ws, hs, flat) {
  const g = new THREE.SphereGeometry(1, ws, hs), P = g.attributes.position, cuts = []; for (let i = 0; i < 9; i++) { const a = hash2(i, seed, 401) * TAU, y = hash2(i, seed, 402) * 1.7 - 0.7, r = Math.sqrt(Math.max(0, 1 - y * y)); cuts.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.62 + hash2(i, seed, 403) * 0.24]); }
  const n3 = (x, y, z) => vnoise(x + 7, y + z * 1.7 + 3, seed) + vnoise(z + 11, x * 0.8 + y + 5, seed + 9) - 1;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = 1 + 0.26 * n3(x * 1.4, y * 1.4, z * 1.4) + 0.1 * n3(x * 3.4, y * 3.4, z * 3.4);
    for (const c of cuts) { const d = x * c[0] + y * c[1] + z * c[2]; if (d * r > c[3]) r += (c[3] / d - r) * 0.86; }
    P.setXYZ(i, x * r, y * r * (flat || 0.8), z * r);
  }
  g.deleteAttribute('uv'); g.computeVertexNormals(); { const N = g.attributes.normal, w = ws + 1; for (let j = 0; j <= hs; j++) { const a = j * w, b = a + ws, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
  const C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const k = 0.42 + 0.58 * smooth((P.getY(i) + 0.7) / 1.1); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}

/* ---------- fire ----------
   Flames that turn to whoever looks at them, drawn by the card out of the same noise the ground is made of: any number of them in one
   piece. F: [x, y, z, how high, its own start] of each. */
function fireMesh(F) {
  const n = F.length, c = new Float32Array(n * 12), u = new Float32Array(n * 16), ix = []; F.forEach(([x, y, z, h, sd], i) => { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([a, b], j) => { c.set([x, y, z], (i * 4 + j) * 3); u.set([a, b, h, sd], (i * 4 + j) * 4); }); const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.BufferAttribute(u, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const m = GX.mat.fire || (GX.mat.fire = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, tN: { value: SURF.tex.dirt } },
    vertexShader: 'attribute vec4 aF; varying vec3 vU; void main(){ vU = vec3(aF.xy, aF.w); vec4 v = viewMatrix * modelMatrix * vec4(position, 1.0); vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * vec3(1.0, 1.0, 0.35)); v.xyz += vec3(aF.x * aF.z * 0.46, 0.0, 0.0) + up * aF.y * aF.z * 1.12 + vec3(0.0, 0.0, 0.1); gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float uT; uniform sampler2D tN; varying vec3 vU; void main(){ float y = vU.y, t = uT + vU.z * 7.0; vec2 q = vec2(vU.x * 0.16 + vU.z, y * 0.20 - t * 0.34); float a = texture2D(tN, q).w, b = texture2D(tN, q * 2.3 + vec2(0.3, -t * 0.22)).w, n = a * 0.62 + b * 0.38;
      float x = vU.x + (n - 0.5) * (0.5 + 1.5 * y), w = 0.62 * pow(max(0.0, 1.0 - y), 0.62) * smoothstep(-0.12, 0.16, y); float d = 1.0 - abs(x) / max(w, 0.001); d = clamp(d + (n - 0.52) * 1.3 * y, 0.0, 1.0); float f = smoothstep(0.0, 0.42, d) * smoothstep(1.0, 0.62, y);
      vec3 c = mix(vec3(0.75, 0.10, 0.02), vec3(1.0, 0.42, 0.07), smoothstep(0.1, 0.5, d)); c = mix(c, vec3(1.0, 0.86, 0.42), smoothstep(0.42, 0.95, d * (1.1 - 0.5 * y))); gl_FragColor = vec4(c * f * 1.25, 1.0); }` }));
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; o.matrixAutoUpdate = false; return o;
}
