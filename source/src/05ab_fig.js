/* ---------- figures: the heroes' bodies ----------
   A hero's body, its clothes and its hair are made ahead of time (figures/*.py) and come as one file each, models/<key>.fig: a skin of
   triangles tied to the bones the game moves, and a sheet of paint, light and shade painted in, as an artist's brush left it. With it
   comes a plan of the sheet: which of the look's colours each spot was painted in, and where it shines or is alight. By that plan the
   sheet is painted over for the hero's other skins (figSheet): the brushwork stays, the colours go where the skin's look has them.
   What a hero carries, and what floats or burns about it, is still built here on its bones (HERO_KIT, 05c_models.js).
   Files come in as they are wanted; until one is here the hero is drawn as it was before there were any (HERO_BUILD). */
const FIG = { got: {}, want: {}, on: true, at: null, seen: 0, cb: [] };
function figUrl(k) { return (FIG.at != null ? FIG.at : typeof FIG_AT === 'string' ? FIG_AT : 'models/') + k + '.fig'; }
function inflateRaw(src) {       // for browsers that cannot do it themselves
  const out = []; let p = 0, bit = 0, buf = 0; const bits = n => { while (bit < n) { buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v; };
  const mk = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i; }); return { c, s }; };
  const sym = h => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const n = h.c[l]; if (code - n < first) return h.s[idx + (code - first)]; idx += n; first = (first + n) << 1; code <<= 1; } return -1; };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let end = 0; !end;) {
    end = bits(1); const ty = bits(2); if (ty === 0) { bit = buf = 0; let n = src[p] | src[p + 1] << 8; p += 4; while (n--) out.push(src[p++]); continue; }
    let lh, dh; if (ty === 1) { const L = []; for (let i = 0; i < 288; i++) L.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lh = mk(L); dh = mk(new Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, C = new Array(19).fill(0); for (let i = 0; i < nc; i++) C[OR[i]] = bits(3); const ch = mk(C), L = []; while (L.length < nl + nd) { const s = sym(ch); if (s < 16) L.push(s); else { let v = 0, n; if (s === 16) { v = L[L.length - 1]; n = 3 + bits(2); } else n = s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) L.push(v); } } lh = mk(L.slice(0, nl)); dh = mk(L.slice(nl)); }
    for (;;) { const s = sym(lh); if (s === 256) break; if (s < 256) out.push(s); else { const n = LB[s - 257] + bits(LE[s - 257]), d = sym(dh), o = DB[d] + bits(DE[d]); for (let i = 0, b = out.length - o; i < n; i++) out.push(out[b + i]); } }
  }
  return Uint8Array.from(out);
}
async function figBytes(z) { if (typeof DecompressionStream === 'function') { try { return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { /* (a browser that has it, but not of this kind) */ } } return inflateRaw(z); }
function figRead(H, b) {       // the shape out of its bytes: each row of numbers was written as the steps from one to the next
  const n = H.n, f = H.f; let p = 0; const r8 = (m, sg) => { const a = sg ? new Int8Array(m) : new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) { v = (v + b[p + i]) & 255; a[i] = v; } p += m; return a; }, r16 = m => { const a = new Uint16Array(m); let v = 0; for (let i = 0; i < m; i++) { v = (v + (b[p + i] | b[p + m + i] << 8)) & 65535; a[i] = v; } p += 2 * m; return a; };
  const weave = (rows, k, C) => { const a = new C(n * k); rows.forEach((r, j) => { for (let i = 0; i < n; i++) a[i * k + j] = r[i]; }); return a; };
  const q = [r16(n), r16(n), r16(n)], pos = new Float32Array(n * 3); for (let j = 0; j < 3; j++) { const lo = H.lo[j], s = (H.hi[j] - lo) / 8191; for (let i = 0; i < n; i++) pos[i * 3 + j] = lo + q[j][i] * s; }
  const nr = weave([r8(n, 1), r8(n, 1), r8(n, 1)], 4, Int8Array), uv = weave([r16(n), r16(n)].map(a => a.map(v => v * 16)), 2, Uint16Array), wi = weave([r8(n), r8(n), r8(n), r8(n)], 4, Uint8Array), ww = weave([r8(n), r8(n), r8(n), r8(n)], 4, Uint8Array), sl = weave([r8(n), r8(n), r8(n)], 4, Uint8Array), ix = r16(f * 3), ix1 = H.f1 ? r16(H.f1 * 3) : null, ix2 = H.f2 ? r16(H.f2 * 3) : null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(wi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(ww, 4, true)); g.setAttribute('slot', new THREE.BufferAttribute(sl, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  { const M = new Map(), id = new Int32Array(n), sx = [], on = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const k = q[0][i] + q[1][i] * 65536 + q[2][i] * 4294967296; let j = M.get(k); if (j === undefined) { j = sx.length / 3; M.set(k, j); sx.push(0, 0, 0); } id[i] = j; for (let e = 0; e < 3; e++) sx[j * 3 + e] += nr[i * 4 + e]; }
    for (let i = 0; i < n; i++) { const j = id[i] * 3, l = Math.hypot(sx[j], sx[j + 1], sx[j + 2]) || 1; for (let e = 0; e < 3; e++) on[i * 4 + e] = Math.round(sx[j + e] / l * 127); } g.setAttribute('aOut', new THREE.BufferAttribute(on, 4, true)); }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.6); g.boundingBox = new THREE.Box3(new THREE.Vector3(...H.lo), new THREE.Vector3(...H.hi));
  H.gl = g; if (ix1) { const l = H.gl = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(new THREE.BufferAttribute(ix1, 1)); l.boundingSphere = g.boundingSphere; l.boundingBox = g.boundingBox; } H.gs = H.gl; if (ix2) { const l = H.gs = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(new THREE.BufferAttribute(ix2, 1)); l.boundingSphere = g.boundingSphere; l.boundingBox = g.boundingBox; } return g;       // (gl: as it is seen from the height of a match; gs: the same on the Low setting)
}
/* a picture out of the file as the card wants it: its numbers untouched by any notion of colour, its first row at the top */
async function figPic(bytes, type, S, exact) {
  const bl = new Blob([bytes], { type }), t = new THREE.Texture(); let im = null;
  if (typeof createImageBitmap === 'function') { try { im = await createImageBitmap(bl, Object.assign({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, S ? { resizeWidth: S, resizeHeight: S, resizeQuality: exact ? 'pixelated' : 'high' } : {})); } catch (e) { im = null; } }
  if (!im) { im = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(bl); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; }); if (S && im.width !== S) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.imageSmoothingEnabled = !exact; x.drawImage(im, 0, 0, S, S); im = c; } }
  t.image = im; t.format = THREE.RGBAFormat; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = exact ? THREE.NearestFilter : THREE.LinearFilter; t.needsUpdate = true; return t;
}
/* The sheet of one skin, painted by the card: the picture as it came, each spot moved from the colour it was painted in to the one this
   skin has there, as the eye measures colours (oklab), so that light stays light and shade stays shade. Its fourth number is where it
   shines (below a half) and where it is alight (above). */
const FIG_LAB = `vec3 dec(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); } vec3 enc(vec3 c) { return max(1.055 * pow(max(c, 0.0), vec3(0.416666667)) - 0.055, 0.0); }
vec3 toLab(vec3 c) { vec3 q = pow(max(vec3(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)), dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)), dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005))), 0.0), vec3(0.33333333)); return vec3(dot(q, vec3(0.2104542553, 0.7936177850, -0.0040720468)), dot(q, vec3(1.9779984951, -2.4285922050, 0.4505937099)), dot(q, vec3(0.0259040371, 0.7827717662, -0.8086757660))); }
vec3 ofLab(vec3 c) { vec3 q = vec3(c.x + 0.3963377774 * c.y + 0.2158037573 * c.z, c.x - 0.1055613458 * c.y - 0.0638541728 * c.z, c.x - 0.0894841775 * c.y - 1.2914855480 * c.z); q = q * q * q; return vec3(dot(q, vec3(4.0767416621, -3.3077115913, 0.2309699292)), dot(q, vec3(-1.2684380046, 2.6097574011, -0.3413193965)), dot(q, vec3(-0.0041960863, -0.7034186147, 1.7076147010))); }`;
const _lab = h => { const c = lin(h), l = Math.cbrt(c.r * 0.4122214708 + c.g * 0.5363325363 + c.b * 0.0514459929), m = Math.cbrt(c.r * 0.2119034982 + c.g * 0.6806995451 + c.b * 0.1073969566), s = Math.cbrt(c.r * 0.0883024619 + c.g * 0.2817188376 + c.b * 0.6299787005); return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s]; };
function figSheet(H, key, skin, A0, A1) {       // (A0, A1: for what is no hero: the look it was painted in, and the one it is to have)
  skin = A0 ? skin : skin | 0; if (H.sheets[skin]) return H.sheets[skin].texture; const S = H.S, L0 = H.looks ? H.looks[0] : A0 || heroLook(key, 0), L1 = H.looks ? H.looks[skin | 0] || H.looks[0] : A1 || heroLook(key, skin), P = new Float32Array(FIG_MAXS * 4 * 2);
  H.slots.forEach(([n, w], i) => { const p = H.pal[i] ? _lab(H.pal[i]) : [0.5, 0, 0], a = _lab(figCol(L0, n)), b = _lab(figCol(L1, n)), k = b[0] / Math.max(a[0], 0.04), same = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.004; P.set([p[0], p[1], p[2], FIG_WEAR[w] || 0], i * 4); const far = Math.hypot(b[1] - a[1], b[2] - a[2]), w1 = Math.max(clamp((far - 0.05) / 0.09, 0, 1), clamp((Math.hypot(p[1] - a[1], p[2] - a[2]) - 0.045) / 0.05, 0, 1) * clamp((far + Math.abs(b[0] - a[0]) * 0.5) / 0.04, 0, 1)), kc = clamp(Math.hypot(p[1], p[2]) / Math.max(Math.hypot(a[1], a[2]), 0.02), 0.62, 1.08), hue = j => lerp(p[j] + b[j] - a[j], b[j] * kc, w1);       // (a little change goes along with the painter's own hue; a great one, or any where the painter went its own way, takes the new colour, as strong as the paint was beside its look)
    P.set([same ? p[0] : clamp(p[0] * k, 0.02, 1), same ? p[1] : hue(1), same ? p[2] : hue(2), same ? 1 : 0.62], (FIG_MAXS + i) * 4); });
  const pt = new THREE.DataTexture(P, FIG_MAXS, 2, THREE.RGBAFormat, THREE.FloatType); pt.minFilter = pt.magFilter = THREE.NearestFilter; pt.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); rt.texture.anisotropy = Math.min(4, GX.maxAniso || 1);
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: H.tc }, tI: { value: H.ti }, tP: { value: pt } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tC, tI, tP; varying vec2 vUv;\n${FIG_LAB}
      vec4 plan(float i, float r) { return texture2D(tP, vec2((i + 0.5) / ${FIG_MAXS}.0, r)); } float off(vec3 l, vec3 a) { return length((l - a) * vec3(0.55, 1.0, 1.0)); }
      void main(){ vec3 c = texture2D(tC, vUv).rgb; vec4 q = texture2D(tI, vUv); float i = floor(q.r * 255.0 / 5.0 + 0.5), gl = q.g; vec3 l = toLab(dec(c)); vec4 a = plan(i, 0.25);
        { float bd = off(l, a.xyz) - 0.015, j = i; for (int k = 0; k < 8; k++) { float w = float(k) * 0.7854, n = floor(texture2D(tI, vUv + vec2(cos(w), sin(w)) * ${(1.6 / S).toFixed(6)}).r * 255.0 / 5.0 + 0.5); if (n != i) { float d = off(l, plan(n, 0.25).xyz); if (d < bd) { bd = d; j = n; } } } if (j != i) { i = j; a = plan(i, 0.25); } }       // (on the border of two colours a spot goes with the one it is nearer to)
        vec4 b = plan(i, 0.75); if (b.w < 0.99) { float t = l.x / max(a.x, 0.05); vec3 o; o.x = b.x * t; o.x = min(o.x, 1.0 - (1.0 - b.x) * exp(-max(0.0, t - 1.0) * b.x / max(1.0 - b.x, 0.03))); float la = length(a.yz), kn = smoothstep(0.03, 0.07, la), e0 = t < 1.0 ? t : 1.0 / (1.0 + (t - 1.0) * 1.3), er = mix(e0, dot(l.yz, a.yz) / max(la * la, 1e-5), kn); o.yz = b.yz * clamp(er, 0.0, 1.35) * (1.0 - 0.7 * smoothstep(0.86, 1.0, o.x)) + (l.yz - a.yz * er) * b.w;       // (er: how much of its colour the spot has, beside the plain of it: a gloss on red cloth is a paler red, and becomes a paler blue)
          float ll = length(l.yz), cs = dot(l.yz, a.yz) / max(la * ll, 1e-4), or = max(smoothstep(0.45, -0.05, cs) * smoothstep(0.028, 0.052, ll) * smoothstep(0.030, 0.050, la), smoothstep(0.060, 0.095, ll) * (1.0 - smoothstep(0.030, 0.050, la))); o = mix(o, l, or);       // (gold stitched on a purple coat is no part of the purple: ornament keeps its own colour)
          c = enc(clamp(ofLab(o), 0.0, 1.0)); }
        float gs = a.w > 1.5 && a.w < 2.5 ? 0.80 : a.w > 3.5 && a.w < 4.5 ? 0.9 : a.w > 4.5 && a.w < 5.5 ? 0.22 : a.w > 2.5 && a.w < 3.5 ? 0.30 : 0.0; gl_FragColor = vec4(c, 0.5 + 0.5 * gl - 0.5 * gs * (1.0 - gl)); }` });
  const sc = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const r = GX.r, o = r.getRenderTarget(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.render(sc, cam); r.setRenderTarget(o); r.shadowMap.autoUpdate = sh; q.geometry.dispose(); m.dispose(); pt.dispose(); H.tc.dispose(); H.ti.dispose(); H.sheets[skin] = rt; return rt.texture;
}
function figTell(key, ok) { for (const f of FIG.cb) { try { f(key, ok); } catch (e) { console.error(e); } } }
/* asks for a hero's file; what is waiting for it (FIG.cb: called with the key, and whether it came) is told when it is here */
const FIG_TWO = { kiri: 'kiri1' }, FIG_PET = { lyra: 'u_pup' };       // (a hero of two forms: the second is a file of its own, asked for with the first and there before the hero is said to be; and so is an animal that goes with one)
function figWant(key) {
  if (!FIG.on || !FIG_KEYS.has(key)) return null; if (FIG.got[key]) return Promise.resolve(FIG.got[key]); if (FIG.want[key]) return FIG.want[key];
  return FIG.want[key] = (async () => {
    const r = await fetch(figUrl(key) + (typeof FIG_V === 'string' ? '?' + FIG_V : '')); if (!r.ok) throw new Error('no figure: ' + key); const a = await r.arrayBuffer(), u = new Uint8Array(a), hl = new DataView(a).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + hl))), z = u.subarray(8 + hl, 8 + hl + H.geo);
    const o = 8 + hl + H.geo, S = H.S = Math.min(H.tex, FIG.max || 1024), rs = S < H.tex ? S : 0, [b, tc, ti] = await Promise.all([figBytes(z), figPic(u.subarray(o, o + H.img), 'image/webp', rs, false), figPic(u.subarray(o + H.img, o + H.img + H.plan), 'image/png', rs, true)]); H.g = figRead(H, b); H.tc = tc; H.ti = ti; H.sheets = {}; H.inv = H.bind.map(q => new THREE.Matrix4().set(q[0], q[1], q[2], -(q[0] * q[9] + q[1] * q[10] + q[2] * q[11]), q[3], q[4], q[5], -(q[3] * q[9] + q[4] * q[10] + q[5] * q[11]), q[6], q[7], q[8], -(q[6] * q[9] + q[7] * q[10] + q[8] * q[11]), 0, 0, 0, 1));
    if (H.rig.top == null) H.rig.top = H.hi[1]; H.legK = H.rig.th ? (H.rig.th + H.rig.sh) / 0.78 : 1; FIG.got[key] = H; if (FIG_TWO[key]) { delete FIG.got[key]; H.two = await figWant(FIG_TWO[key]); if (!H.two) throw new Error('no second form: ' + key); FIG.got[key] = H; } if (FIG_PET[key]) { delete FIG.got[key]; await figWant(FIG_PET[key]); FIG.got[key] = H; } figTell(key, true); return H;
  })().catch(e => { delete FIG.want[key]; figTell(key, false); if (!FIG.told) { FIG.told = 1; console.warn(String(e)); } return null; });
}
const figWaits = key => FIG.on && FIG_KEYS.has(key) && !FIG.got[key] && !!FIG.want[key];       // it is on its way: whoever draws a picture of the hero had better wait for it
/* the colour a slot is in: a name out of the look (with what stands in for it when the look has none), lighter or darker by what is after it */
const FIG_ELSE = { hair: '#2a2320', pants: 'body-0.35', boot: '#2b2622', cape: 'body-0.2', metal: '#aab2bb', eye: '#6b4526', glow: 'trim', acc: 'trim', under: 'body-0.4', sash: 'trim', leather: '#5a4030', brow: 'hair', lip: 'skin-0.22', lining: 'body-0.45', beard: 'hair', dark: '#26222b', wood: '#6b4a30', crystal: 'glow', leaf: '#6fae4e', blade: 'metal', brass: 'trim', steel: 'metal', plate: '#2a2833', under1: '#4a1f33', skin1: '#75688a', hair1: '#1b1526', hair1b: '#4a3470', horn: '#4a3d4a', tiger: 'glow', blade1: 'tiger' };
function figCol(L, s) { let n = 0; for (;;) { const m = /^(.*?)([+-]\d*\.?\d+)?$/.exec(s), b = m[1], k = m[2] ? +m[2] : 0, c = b[0] === '#' ? b : typeof L[b] === 'string' ? L[b] : null; if (c) return k ? shade(c, k) : c; const e = FIG_ELSE[b]; if (!e || ++n > 4) return '#888888'; s = k ? (e[0] === '#' || !/[+-]/.test(e.slice(1)) ? e + m[2] : e) : e; } }
/* The light on painted things. What is painted has its own light and shade in it, so the lamp only leans on it: warm where it falls, a cool
   dusk where it does not, one running softly into the other; metal and glass glint as they turn; a paler edge toward the sky, and a line of
   dark round it (figLine) that lifts it off the ground.
   FIG_WEAR: what kind of stuff: 0 cloth, 1 skin, 2 metal, 3 hair, 4 crystal and glass, 5 leather, 6 flat (eyes, faces' drawing) */
const FIG_WEAR = { cloth: 0, silk: 0, leather: 5, metal: 2, gold: 2, skin: 1, hair: 3, fur: 0, wood: 5, bone: 0, eye: 6, crystal: 4, glow: 6, plain: 6 };
const FIG_MAXS = 52;
/* the lamp for any material that has the sun in it: put in place of three's own toon ramp */
const CEL_K = 'vec3 kL = vec3(0.0); \n#if NUM_HEMI_LIGHTS > 0\n kL += (hemisphereLights[0].skyColor + hemisphereLights[0].groundColor) * 0.5;\n#endif\n#if NUM_DIR_LIGHTS > 0\n kL += directionalLights[0].color;\n#endif\n material.diffuseColor *= 1.04 / max(0.05, dot(kL, vec3(0.33333)));\n';       // (a painting's colours are what they are whatever the lamp: only its tint, and where it falls, come from the light)
const CEL = `vec3 celTone = vec3(0.50, 0.55, 0.66); float celBias = 0.0, celLo = -0.55, celHi = 0.75;
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) { float l = dot(normal, lightDirection) + celBias; return mix(celTone, vec3(1.0), smoothstep(celLo, celHi, l)); }
`;
function celInto(fs) { return fs.replace(/#include <gradientmap_pars_fragment>/, CEL); }
function figMat(H, L, key, skin, L0) {
  const pal = [], wr = []; for (let i = 0; i < FIG_MAXS; i++) { const s = H.slots[i]; if (!s) { pal.push(new THREE.Vector3()); wr.push(0); continue; } const c = lin(figCol(H.looks ? H.looks[skin | 0] || H.looks[0] : L, s[0])); pal.push(new THREE.Vector3(c.r, c.g, c.b)); wr.push(FIG_WEAR[s[1]] || 0); }
  const m = new THREE.MeshToonMaterial({ skinning: true });
  m.userData.U = { uPal: { value: pal }, uWr: { value: wr }, tPaint: { value: L0 ? figSheet(H, key, skin, L0, L) : figSheet(H, key, skin) }, uFT: TIME, uBlow: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.onBeforeCompile = figInject; m.customProgramCacheKey = () => 'fig'; return m;
}
const FIG_VS = `attribute vec4 slot; uniform vec3 uPal[${FIG_MAXS}]; uniform float uWr[${FIG_MAXS}]; uniform float uFT; uniform vec4 uBlow; varying vec3 vCa; varying vec2 vWr; varying vec2 vFuv;\n`, FIG_SWAY = `vFuv = uv; int ia = int(slot.x + 0.5); vCa = uPal[ia]; vWr = vec2(uWr[ia], 0.0);
      float fl = slot.z / 255.0; if (fl > 0.002) { fl *= fl; float ph = uFT * (2.0 + uBlow.w * 4.0) + position.y * 5.0; transformed += fl * (vec3(sin(ph + position.x * 6.0), 0.35 * sin(ph * 1.3), cos(ph * 0.8 + position.x * 4.0 + position.z * 5.0)) * (0.022 + 0.05 * uBlow.w) + uBlow.xyz); }`;
const PAINT_DEC = 'vec3 pdec(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }\n';
function figInject(sh) {
  Object.assign(sh.uniforms, this.userData.U); sh.vertexShader = FIG_VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ' + FIG_SWAY);
  sh.fragmentShader = 'uniform sampler2D tPaint; varying vec3 vCa; varying vec2 vWr; varying vec2 vFuv;\n' + PAINT_DEC + celInto(sh.fragmentShader)
    .replace('#include <color_fragment>', 'vec4 pt = texture2D(tPaint, vFuv, -0.6); vec3 pc = pdec(pt.rgb); float pGl = max(0.0, pt.a * 2.0 - 1.0), pGs = max(0.0, 1.0 - pt.a * 2.0); diffuseColor.rgb *= pc;')
    .replace('#include <lights_toon_fragment>', `#include <lights_toon_fragment>
      vec3 fV = normalize(vViewPosition), fU = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float gR = dot(normal, fU), gF = max(dot(normal, fV), 0.0); celTone = vec3(0.56, 0.58, 0.74); celBias = 0.10; ${CEL_K}`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += pc * pGl * 0.9;')
    .replace('#include <tonemapping_fragment>', `vec3 gH = normalize(fV + normalize(fU * 0.9 + vec3(-0.45, 0.0, 0.35))); float gS = pow(max(dot(normal, gH), 0.0), 26.0); gl_FragColor.rgb += gS * pGs * (pc * 1.1 + 0.10); float rk = pow(1.0 - gF, 3.0); gl_FragColor.rgb += rk * smoothstep(-0.3, 0.6, gR) * (pc * 0.55 + vec3(0.02, 0.028, 0.04)) * (1.0 - pGl);\n` + '#include <tonemapping_fragment>');
}
/* the same figure turned to stone: every fold and line of it as it was painted, and no colour (Petrify) */
function figStone(m0) {
  const m = new THREE.MeshToonMaterial({ skinning: true }); m.userData.U = m0.userData.U; m.customProgramCacheKey = () => 'figstone';
  m.onBeforeCompile = function (sh) { figInject.call(this, sh); sh.fragmentShader = sh.fragmentShader.replace('vec3 pc = pdec(pt.rgb);', 'float pq = dot(pt.rgb, vec3(0.32, 0.52, 0.16)); vec3 pc = pdec((0.26 + 0.62 * smoothstep(0.02, 0.92, pq)) * vec3(0.95, 0.99, 1.06));').replace('float pGl = max(0.0, pt.a * 2.0 - 1.0), pGs = max(0.0, 1.0 - pt.a * 2.0);', 'float pGl = 0.0, pGs = 0.0;'); };
  return m;
}
/* the line round a figure: its own skin again, turned inside out and a little larger, in ink that has a breath of the colour it goes round */
const FIG_LINE = { w: { value: 1.0 } };
function figLine(H, L, mat) {
  const m = new THREE.MeshBasicMaterial({ skinning: true, side: THREE.BackSide }); m.userData.U = Object.assign({ uLw: FIG_LINE.w }, mat.userData.U);
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, m.userData.U); sh.vertexShader = 'attribute vec4 aOut; uniform float uLw;\n' + FIG_VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ' + FIG_SWAY).replace('#include <project_vertex>', `#include <project_vertex>
      vec3 oN = aOut.xyz;
      #ifdef USE_SKINNING
        oN = (bindMatrixInverse * (skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * bindMatrix * vec4(oN, 0.0)).xyz;
      #endif
      vec3 oE = normalize(normalMatrix * oN); float oD = -mvPosition.z; mvPosition.xyz += oE * uLw * clamp(oD * 0.00115, 0.0020, 0.016) * (vWr.x == 6.0 ? 0.0 : 1.0); mvPosition.z -= vWr.x == 1.0 ? 0.024 : 0.004; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'varying vec3 vCa; varying vec2 vWr;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'if (vWr.x == 6.0) discard; diffuseColor.rgb *= vCa * vec3(0.05, 0.04, 0.05) + vec3(0.004, 0.004, 0.006);'); };
  m.customProgramCacheKey = () => 'figline'; m.color = mat.color; for (const p of ['opacity', 'transparent']) Object.defineProperty(m, p, { get: () => mat[p], set() {} }); return m;
}
/* The soldiers of the lanes and the beasts of the woods (figures/things.py): their bones are built and moved as they have always been
   (buildMinion, buildMonster), and in place of the shapes that hung on them there is one painted skin. THING_LOOK: what they were painted in. */
const THING_LOOK = { team: '#8a2a2e', glow: '#ff9a3c', steel: '#98a2b3', gold: '#c9a050', dark: '#2a2630', leather: '#5a4030', wood: '#6b4a30', bone: '#d9cfb4', main: '#8a8a8a' };
const THING_GLOW = { sprite: '#ffd76a', skitter: '#7dffb0', azure: '#4f9dff', warden: '#e9c46a', turtle0: '#bfeaff', turtle1: '#ffc45a', turtle2: '#ff8ac0', turtle3: '#ffe08a', lord: '#c070ff', burster: '#c8ff4a', crawler: '#ff4a3c', brood: '#ff5a3c', hoard: '#ffe08a', wraith: '#8fe8ff', shaman: '#7dffa0', ward: '#7fd0ff' };
const THINGS = ['melee', 'ranged', 'siege', ...Object.keys(THING_GLOW)];
function thingOf(n) { const H = FIG.got['u_' + n]; if (!H) figWant('u_' + n); return H || null; }
function thingDress(root, n, vid, L1) {       // n: whose file; vid, L1: which of its colourings, and what it has there
  const H = thingOf(n); if (!H) return root; const L0 = Object.assign({}, THING_LOOK, THING_GLOW[n] ? { glow: THING_GLOW[n] } : null), L = Object.assign({}, L0, L1), mk = 'th' + n + (vid || ''), M = GX.mat[mk] || (GX.mat[mk] = figMat(H, L, n, vid || 0, L0)), Q = GX.mat[mk + 'l'] || (GX.mat[mk + 'l'] = figLine(H, L, M)), old = []; M.userData.keep = 1;
  root.traverse(x => { if (x.isMesh && x.material.blending !== THREE.AdditiveBlending) old.push(x); }); for (const x of old) x.parent.remove(x);
  const B = {}; root.traverse(x => { if (x.name && !x.isMesh) B[x.name] = x; }); const sk = new THREE.Skeleton(H.bones.map(b => B[b] || root), H.inv);
  root.userData.painted = 1; for (const [mat, line] of [[M, 0], [Q, 1]]) { const m = new THREE.SkinnedMesh(V.q === 0 ? H.gs : H.gl, mat); m.name = line ? 'outline' : 'skinned'; if (line) m.visible = V.q > 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = !line; if (line) m.userData.line = 1; root.add(m); m.bind(sk, new THREE.Matrix4()); } return root;
}
/* the bones, where this hero has them (mkRig's names) */
function figRig(H) {
  const R = { pb: {}, b: 1, B: {}, H }, r = H.rig, nb = (n, x, y, z, p) => (R.B[n] = bone(n, x, y, z, p)); R.root = new THREE.Group();
  nb('body', 0, 0, 0, R.root); nb('hips', 0, r.hip, 0, R.B.body); nb('spine', 0, 0.05, 0, R.B.hips); nb('head', 0, r.head[0], r.head[1], R.B.spine);
  for (const [s, k] of [['L', 1], ['R', -1]]) { nb('arm' + s, k * r.arm[0], r.arm[1], r.arm[2], R.B.spine); nb('fore' + s, 0, -r.ua, 0, R.B['arm' + s]); nb('hand' + s, 0, -r.fa, 0, R.B['fore' + s]); nb('wpn' + s, 0, 0, 0, R.B['hand' + s]).rotation.x = HP2; nb('leg' + s, k * r.leg[0], r.leg[1], r.leg[2], R.B.hips); nb('shin' + s, 0, -r.th, 0, R.B['leg' + s]); }
  for (const [n, p, at] of H.extra) nb(n, at[0], at[1], at[2], R.B[p]); if (!R.B.cape) nb('cape', 0, r.arm[1], -0.13, R.B.spine);
  R.nb = nb; R.P = n => { let q = R.pb[n]; if (!q) { q = R.pb[n] = new PB(); q.arms = /^wpn/.test(n); } return q; }; return R;
}
function figSkin(R, far, H2, tag) { const H = H2 || R.H, g = far ? far > 1 ? H.gs : H.gl : H.g, m = new THREE.SkinnedMesh(g, GX.mat.vc); m.name = tag ? 'skin_' + tag : 'skinned'; m.frustumCulled = false; m.userData.cm = 1; m.userData.fig = 1; m.userData.ownGeo = 0; m.castShadow = m.receiveShadow = true; R.root.add(m); const sk = new THREE.Skeleton(H.bones.map(n => R.B[n]), H.inv); m.bind(sk, new THREE.Matrix4()); const o = new THREE.SkinnedMesh(g, GX.mat.vc); o.name = tag ? 'line_' + tag : 'outline'; if (H2) { m.userData.two = o.userData.two = 1; } o.frustumCulled = false; o.userData.line = 1; o.castShadow = false; R.root.add(o); o.bind(sk, new THREE.Matrix4()); return m; }
/* a hero's figure, copied: the copy's skin is tied to the copy's own bones */
function figClone(o) {
  const c = o.clone(true); let sk = null; c.traverse(x => { if (x.isSkinnedMesh) (sk || (sk = [])).push(x); }); if (!sk) return c;
  const B = {}; c.traverse(x => { if (x.name && !x.isMesh) B[x.name] = x; }); const K = new Map(); for (const x of sk) { const s = x.skeleton; if (!K.has(s)) K.set(s, new THREE.Skeleton(s.bones.map(b => B[b.name]), s.boneInverses)); x.bind(K.get(s), x.bindMatrix); } return c;
}

/* The same light on what is built here (PB), which has no picture of its own: its corners say what it is made of (sf), and the brushwork comes
   out of the wall's stone and the ground's unevenness; metal is painted as metal is, bright toward the sky and dark beneath. */
function celWear(rim, as) {       // as: for what has no such corners: what all of it is made of
  return sh => {
    sh.uniforms.tRock = { value: SURF.tex.rock || null }; sh.uniforms.tN = { value: SURF.tex.dirt || null }; sh.vertexShader = (as ? '' : 'attribute vec4 sf; ') + 'varying vec4 vSf; varying vec3 vOp; varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSf = ' + (as || 'sf.x < 0.01 ? vec4(0.7, 0.0, 0.0, 0.0) : sf') + '; vOp = position; vOn = normal;');
    sh.fragmentShader = 'uniform sampler2D tRock, tN; varying vec4 vSf; varying vec3 vOp; varying vec3 vOn;\n' + PAINT_DEC + ROCK3 + celInto(sh.fragmentShader)
      .replace('#include <lights_toon_fragment>', `#include <lights_toon_fragment>
        vec3 fV = normalize(vViewPosition), fU = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float gR = dot(normal, fU), gF = max(dot(normal, fV), 0.0); ${CEL_K}
        bool isMet = vSf.y > 0.5, isSt = vSf.z > 0.7; celTone = vec3(0.54, 0.57, 0.72); celLo = -0.55; celHi = 0.65; vec3 wn = abs(vOn); vec2 wuv = wn.y > max(wn.x, wn.z) ? vOp.xz : wn.x > wn.z ? vOp.zy : vOp.xy; float bn = (texture2D(tN, wuv * 0.9 + 0.23).w - 0.5) * 0.7 + (texture2D(tN, wuv * 3.4 + 0.61).w - 0.5) * 0.9, fd = texture2D(tN, vec2(dot(vOp.xz, vec2(3.9, 3.1)) + vOp.y * 0.35, vOp.y * 0.6 + 0.4)).w - 0.5;       // (brushwork; and the streaks of cloth that hangs)
        if (isMet) { float q = gR * 0.62 - normal.x * 0.34 + gF * 0.12 + bn * 0.22; vec3 b = material.diffuseColor; float hi = smoothstep(0.30, 0.95, q), lo = smoothstep(0.12, -0.70, q); material.diffuseColor = b * (1.0 - 0.60 * lo) * (0.92 + 0.3 * hi) + (b * 0.75 + vec3(0.085, 0.085, 0.08)) * hi * hi; }
        else if (isSt) material.diffuseColor *= pdec(rock3(tRock, vOp * 0.55, normalize(vOn))) * 4.4 * (0.86 + 0.2 * gR);
        else { float v = (0.82 + 0.32 * smoothstep(-0.8, 0.9, gR + fd * 0.9)) * (1.0 + bn * 0.40 + fd * 0.75); material.diffuseColor *= mix(vec3(0.90, 0.92, 1.04), vec3(1.03, 1.01, 0.96), clamp(v, 0.0, 1.3)) * v; }`)
      .replace('#include <tonemapping_fragment>', `${rim ? 'float rk = pow(1.0 - gF, 3.0); gl_FragColor.rgb += rk * smoothstep(-0.3, 0.6, gR) * (diffuseColor.rgb * 0.55 + vec3(0.02, 0.028, 0.04));' : ''} { vec3 gH = normalize(fV + normalize(fU * 0.9 + vec3(-0.45, 0.0, 0.35))); gl_FragColor.rgb += pow(max(dot(normal, gH), 0.0), 30.0) * (vSf.y > 0.5 ? 0.85 : 0.0) * (diffuseColor.rgb + 0.10); }\n` + '#include <tonemapping_fragment>');
  };
}
/* a line of ink round a thing that does not bend */
function lineMat() {
  if (GX.mat.line) return GX.mat.line; const m = GX.mat.line = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.uniforms.uLw = FIG_LINE.w; sh.vertexShader = 'attribute vec3 aOut; uniform float uLw;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 oL = aOut;
      #ifdef USE_INSTANCING
        oL = mat3(instanceMatrix) * oL;
      #endif
      vec3 oE = normalize(normalMatrix * oL); mvPosition.xyz += oE * uLw * clamp(-mvPosition.z * 0.00115, 0.0020, 0.018); gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = diffuseColor.rgb * vec3(0.05, 0.04, 0.05) + vec3(0.004, 0.004, 0.006);'); }; m.customProgramCacheKey = () => 'line'; return m;
}
function outAttr(g) {       // which way the line goes at each corner: one way for all the corners at a place
  if (g.attributes.aOut) return g; const P = g.attributes.position, N = g.attributes.normal, n = P.count, M = new Map(), id = new Int32Array(n), S = [], o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); let j = M.get(k); if (j === undefined) { j = S.length / 3; M.set(k, j); S.push(0, 0, 0); } id[i] = j; S[j * 3] += N.getX(i); S[j * 3 + 1] += N.getY(i); S[j * 3 + 2] += N.getZ(i); }
  for (let i = 0; i < n; i++) { const j = id[i] * 3, l = Math.hypot(S[j], S[j + 1], S[j + 2]) || 1; o[i * 3] = S[j] / l; o[i * 3 + 1] = S[j + 1] / l; o[i * 3 + 2] = S[j + 2] / l; } g.setAttribute('aOut', new THREE.BufferAttribute(o, 3)); return g;
}
function lineOf(m, mat) { outAttr(m.geometry); const o = new THREE.Mesh(m.geometry, mat || lineMat()); o.userData.line = 1; o.castShadow = false; o.name = ''; o.frustumCulled = m.frustumCulled; m.add(o); return m; }
