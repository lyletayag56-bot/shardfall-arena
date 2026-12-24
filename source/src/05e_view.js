/* ============================================================
   view: camera, unit views, overlay bars, aiming markers,
   minimap, rendered portraits, hero showcase, quality control
   ============================================================ */
const V = { cv: null, ov: null, og: null, odpr: 1, vw: 800, vh: 600, z: 0.7, cam: { x: W / 2, y: W / 2 }, dist: 17, t: 0, tick: 0, G: null,
  aim: null, team: -1, me: null, peek: null, showRange: false, mm: null, mmBg: null, views: new Map(), structs: new Map(), ug: null,
  q: 2, auto: true, zoomK: 1, replay: false, cut: false, slayer: 0 };       // replay: the view is being shown a recording; cut: the picture has just jumped, nothing should animate across it
const PORT = {}, PORT_CV = {}, AIM = {}, MK = {}, SHOW = { key: null, v: null, t: 0, el: null };
const COL = { ally: '#46b4ff', enemy: '#ff5d5d', self: '#5fe08a', gold: '#f2c14e' };
const tcol = (team, viewer) => viewer < 0 ? (team === BLUE ? COL.ally : team === NEUTRAL ? '#e8b55a' : COL.enemy) : team === viewer ? COL.ally : team === NEUTRAL ? '#e8b55a' : COL.enemy;
let _v3, _sp = { x: 0, y: 0 }, _sp2 = { x: 0, y: 0 };
const reachOf = (s, h) => (s.reach ? s.reach(h) : s.range) || 0;       // how far a skill reaches now (Vance's Siege Blast: further on a full gauge)
const _st = { moving: false, speed: 2, atk: -1, cast: 0, dash: false, leap: false, spin: false, stun: false, air: 0, recall: false, dead: 0, kneel: 0, siege: 0 }, _ss = { kind: '', dead: false, windT: 0, ghost: false };

function viewInit(cv) {
  if (!gfxInit(cv)) return false;
  _v3 = new THREE.Vector3(); V.cv = cv; V.ov = document.getElementById('ov'); V.og = V.ov.getContext('2d');
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches; if (coarse) WORLD.N = 320;
  fxInit(); V.ug = new THREE.Group(); GX.scene.add(V.ug); V.ug.updateMatrixWorld = function () { for (const c of this.children) if (c.visible) c.updateMatrixWorld(false); };       // (whoever is not in the picture is not worked out)
  V.q = weakDevice() ? 0 : coarse ? 1 : 2;
  if (coarse && (navigator.deviceMemory || 4) < 4) FIG.max = 512; buildWorld(coarse ? 1024 : 2048); markersInit(); if (!facesLay()) makePortraits(); showcaseInit(); FIG.cb.push(figHere);
  return true;
}
/* ---------- sixty pictures a second ----------
   The game is to run at the pace of the screen, sixty a second, whatever it runs on. How long the pictures take is looked at every half
   second or so (keepUp), and where they come late something is taken off, a step at a time, till they do not: the sharpness (ri: RES) where
   it is the card that is late, the extras (ec) where it is the script. ec 1: outlines on the player's own hero only, shadows drawn every
   other picture, fewer sparks; 2: no outlines, no glow, no small growth, none of the small bits of gear on the others, half the sparks; 3: no halos, a third of them. Nothing the game is
   played by goes: figures, danger zones, bars and shots stay as they are. After a good while without a late one a step is given back, and
   if that was too much the next try waits longer. Last of all, where the level of quality was not chosen by hand, the level itself.
   A screen that gives no more than thirty (a phone saving its battery) cannot be helped by any of it: when nothing taken off has made the
   least difference, everything is given back. What was found is kept for next time (UI.aq). */
const RES = [1, 0.88, 0.77, 0.67, 0.58, 0.5], PACE = { ec: 0, ri: 0, lob: 0, ft: [], wk: [], last: 0, late: 0, good: 0, st: [], wait: 30, up: -1e9, cap: 0, base: null, end: 0, lnT: 0, ln: 0, was: '' };
function weakDevice() {       // one that is known to be slow: begun low, so that its first match is not the one in which that is found out
  if (PACE.weak != null) return PACE.weak; let n = ''; try { const gl = GX.r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* it does not say */ }
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  return PACE.weak = /Mali-(4|T\d|G31|G5[127])|Adreno[^\d]*([345]\d\d|6[01]\d)\b|PowerVR|VideoCore|SwiftShader|llvmpipe|Basic Render/i.test(n) || (navigator.deviceMemory || 8) <= 3 || (coarse && (navigator.hardwareConcurrency || 8) <= 4 && !/Apple/.test(n));
}
const resMin = () => 250 / Math.min(V.vw, V.vh);       // no coarser than this many points across the short side
function resOf(pr) { return Math.max(pr * RES[PACE.ri], Math.min(pr, resMin())); }
function keepSet(what, d) { PACE[what] += d; if (what === 'ri') applyQuality(); else econ(); PACE.ft.length = PACE.wk.length = 0; }
function econ() {       // what goes with ec, beside what looks at it for itself (fxAdd, emit, drawMinimap)
  const e = PACE.ec, r = GX.r; r.shadowMap.autoUpdate = e < 1; r.shadowMap.needsUpdate = true; for (const m of WORLD.deco) m.visible = V.q >= m.userData.lv && e < 2; for (const m of HALOS) m.visible = e < 3; if (!e) PACE.ln = 1; econLines(); ovSize();
}
function econLines() {       // (hidden by layer: whether a thing is to be seen at all is its figure's own affair)
  const e = SCV.on || UI.state === 'menu' ? 0 : PACE.ec; if (!e && !PACE.ln) return; PACE.ln = e;
  for (const v of V.views.values()) { const own = v.u === V.me, k = own ? e - 1 : e; if (!v.o || v.ecK === k) continue; v.ecK = k; const small = v.root.scale.x * 0.17; v.o.traverse(x => { if (x.isMesh || x.isSprite) x.layers.mask = (x.userData.line && k > 0) || (k > 1 && (x.isSprite || (!x.isSkinnedMesh && x.geometry.boundingSphere && x.geometry.boundingSphere.radius * x.scale.x < small))) ? 2 : 1; }); }
}
function ovSize() { V.ovDue = 1; }
function ovDo() {       // the bars and names over the figures: as sharp as the screen, less so where that is too much (done as they are drawn: see sizeDo)
  V.ovDue = 0;
  const d = Math.min(window.devicePixelRatio || 1, PACE.ec > 2 ? 1 : PACE.ec > 1 ? 1.25 : PACE.ec > 0 || V.q === 0 ? 1.5 : 2, Math.sqrt(3.7e6 / (V.vw * V.vh))), w = Math.round(V.vw * d), h = Math.round(V.vh * d);
  if (V.odpr !== d || V.ov.width !== w || V.ov.height !== h) { V.odpr = d; V.ov.width = w; V.ov.height = h; }
}
function keepSave() { UI.aq = [V.q, PACE.ec, PACE.ri, Date.now()]; prefs(true); }
function keepUp(t0) {       // at the end of every picture; t0: when it was begun
  const K = PACE, now = performance.now(), ft = t0 - K.last, lob = SCV.on, busy = LD.on || (UI.paused && !NET.M) || document.hidden || (WARM.q.length && WARM.gap < 100), was = (lob ? 'l' : UI.state) + V.q; K.last = t0; if (!GX.ok) return;
  if (was !== K.was) { K.was = was; K.ft.length = K.wk.length = 0; K.late = K.good = 0; K.hold = now + 700; econLines(); }
  if (busy || ft > 400) { K.ft.length = K.wk.length = 0; K.hold = now + 300; return; } if (now < K.hold) return;
  if (!lob && K.ec && now - K.lnT > 1000) { K.lnT = now; econLines(); }
  K.ft.push(ft); K.wk.push(now - t0); let sum = 0; for (const f of K.ft) sum += f; if (K.ft.length < 24 || sum < 550) return;
  const s = K.ft.slice().sort((a, b) => a - b), n = s.length, cut = Math.max(1, Math.round(n * 0.05)), md = s[n >> 1], wk = K.wk.sort((a, b) => a - b)[n >> 1], T = 1000 / 60; let av = 0; for (let i = 0; i < n - cut; i++) av += s[i]; av /= n - cut; K.ft = []; K.wk = [];       // (the longest of them, one in twenty, are left out: a hitch is no reason to draw less)
  K.av = av; K.work = wk; if (K.cap) { if (md < K.cap * 0.8) K.cap = 0; else if (av < K.cap * 1.12) return; }
  const over = s.filter(f => f > T * 1.55).length / n, late = av > T * 1.1 || over > 0.12, steady = s.filter(f => Math.abs(f - md) < 2.5).length > n * 0.85;
  if (lob) { if (late) { if (++K.late >= 2 && K.lob < 4) { K.late = 0; K.lob++; } } else K.late = 0; return; }       // (the lobby has nothing but its sharpness)
  if (UI.state === 'menu') return;
  if (!late) { K.late = 0; K.base = null; if (++K.good * 0.6 > K.wait && K.st.length) { K.good = 0; K.up = now; K.try = K.st.pop(); keepSet(K.try, -1); } else if (K.good === 20) keepSave(); return; }
  K.good = 0; if (++K.late < 2 && av < T * 1.5) return; K.late = 0; if (now - K.up < 25000) { K.wait = Math.min(1200, K.wait * 4); K.up = -1e9; }       // (a step given back too soon: the next try is a long way off, for each try is a stumble and a picture that changes)
  if (!K.base) K.base = { md, ec: K.ec, ri: K.ri, st: K.st.slice() };
  const canR = K.ri < RES.length - 1 && RES[K.ri] * prMost() > resMin() * 1.01, canE = K.ec < 3, script = wk > 10, what = script ? (canE ? 'ec' : canR ? 'ri' : '') : canR && (K.ri < 2 || !canE || K.ri <= K.ec + 1) ? 'ri' : canE ? 'ec' : canR ? 'ri' : '';
  if (what) { for (let i = av > T * 2.2 ? 2 : 1; i > 0; i--) { if (what === 'ec' ? K.ec > 2 : K.ri > RES.length - 2) break; K.st.push(what); keepSet(what, 1); } return; }
  if (steady && wk < md * 0.4 && Math.abs(md - K.base.md) < 1.2) { K.cap = md; const b = K.base; K.ec = b.ec; K.ri = b.ri; K.st = b.st; K.base = null; applyQuality(); econ(); return; }       // the screen gives no more
  if (V.auto && V.q > 0 && ((V.me && V.me.dead) || av > T * 1.6 || ++K.end > 8)) { K.end = 0; K.ec = 1; K.ri = 1; K.st = ['ec', 'ri']; K.base = null; setQuality(V.q - 1); econ(); keepSave(); }
}
function prMost() { const q = V.q; return Math.max(0.7, Math.min(window.devicePixelRatio || 1, q === 2 ? 2 : q === 1 ? 1.5 : 1, Math.sqrt((q === 2 ? 3.7e6 : q === 1 ? 2.2e6 : 1.3e6) / (V.vw * V.vh)))); }
/* A canvas that is given a size is wiped, and a size changed after the picture was drawn leaves the screen black until the next one (it did, up to
   Version 73, at every step of the keeper's: the picture flickered). So it is only said here what the size is to be (V.pr: applyQuality; V.ovDue: ovSize),
   and it is given at the last moment before something is drawn on it, and not at all when it has it already. */
const _sz = { v: null };
function sizeDo() {
  const pr = V.pr, r = GX.r; if (pr == null) return; V.pr = null; const s = r.getSize(_sz.v || (_sz.v = new THREE.Vector2()));
  if (Math.abs(r.getPixelRatio() - pr) > 1e-4) r.setPixelRatio(pr); if (s.x !== V.vw || s.y !== V.vh) r.setSize(V.vw, V.vh, false);
}
function applyQuality() {
  const q = V.q;
  const pr = resOf(prMost());
  V.pr = pr; groundQuality(q); const sun = GX.sun, sh = q > 0, ms = q === 2 ? 2048 : 1024;
  if (sun.castShadow !== sh) sun.castShadow = sh;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  GX.cam.aspect = V.vw / V.vh; GX.cam.updateProjectionMatrix();
  const sc = V.vh * pr / (2 * Math.tan(GX.cam.fov * Math.PI / 360)); FX.add.mat.uniforms.uScale.value = sc; FX.alpha.mat.uniforms.uScale.value = sc;
}
function viewResize(cv) {
  if (!GX.ok) return;
  V.vw = Math.max(200, cv.clientWidth); V.vh = Math.max(200, cv.clientHeight);      // layout size: unaffected by the frame being turned
  applyQuality();
  const asp = V.vw / V.vh, tv = Math.tan(GX.cam.fov * Math.PI / 360), span = 19.6 * V.zoomK;
  V.dist = clamp(span / (2 * tv * Math.max(asp, 1)), 14, 34);
  V.z = V.vw / (2 * V.dist * tv * asp / S3);
  ovSize();
  camPlace(0);
}
function setQuality(q, manual) { V.q = clamp(q, 0, 2); if (manual) V.auto = false; applyQuality(); ovSize(); }
/* ---------- the showcase camera in a match ----------
   The match's own camera, taken down beside whoever it follows (V.cam: the player's hero, or the hero being watched): close, low,
   and about the hero at an angle the player gives it (yaw: 0 looks the way the usual camera does, so that up on the stick is still
   away from the eye). k goes from 0 (the usual view from above) to 1 (the showcase) over most of a second, and back; it is the usual
   view whenever a death is being played again, a match is over, or the minimap is held to look elsewhere. Seen from so low there
   is a sky, which the usual view never sees: a dome about the camera, there only while this is. The camera keeps over the ground
   and over the trees of the walls it is taken across (lift). */
const CINE = { on: false, k: 0, yaw: 0, pit: 0.36, gy: 0, gp: 0.36, d: 7.6, z: 1, zk: 1, lift: 0, auto: false, sky: null }, CINE_P = [0.1, 1.05], CINE_Z = [0.45, 1.5];       // z: how far off, as a share of d (zk: where it is going)
function cineZoom(f) { CINE.zk = clamp(CINE.zk * f, CINE_Z[0], CINE_Z[1]); }       // nearer (f < 1) or further off (f > 1)
const _co = { x: 0, z: 0, v: 0 };
function cineOff(tx, tz, o) {       // where the showcase camera stands from what it looks at: as far off as it is zoomed, but zoomed out near the edge of the map it climbs rather than going on back over the bare ground beyond it
  const C = CINE, dd = C.d * C.z, sy = Math.sin(C.yaw), cy = Math.cos(C.yaw); let h = Math.cos(C.pit) * dd, room = 1e9;
  if (sy > 1e-3) room = (WM - 2 - tx) / sy; else if (sy < -1e-3) room = (2 - tx) / sy;
  if (cy > 1e-3) room = Math.min(room, (WM - 2 - tz) / cy); else if (cy < -1e-3) room = Math.min(room, (2 - tz) / cy);
  room = Math.max(room, Math.cos(C.pit) * C.d);       // (as far back as it stands unzoomed it may always go, as before)
  if (h > room) { o.v = Math.max(Math.sin(C.pit) * dd, Math.min(Math.sqrt(Math.max(0, dd * dd - room * room)), room * 1.56)); h = room; } else o.v = Math.sin(C.pit) * dd;       // (it climbs no steeper than about 57 degrees: past that it comes nearer)
  o.x = sy * h; o.z = cy * h; return o;
}
function cineSet(on, auto) { const C = CINE; C.on = !!on; if (on) { C.auto = !!auto; if (C.k <= 0) { C.yaw = C.gy = 0; C.pit = C.gp = 0.36; C.lift = 0; } } }
function cineSky() {
  const g = new THREE.SphereGeometry(125, 32, 16), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color();
  const zen = new THREE.Color('#4f93d2'), mid = new THREE.Color('#9fd0e6'), hor = new THREE.Color('#dff0e6'), low = new THREE.Color('#1e4a30');
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 125; if (y < 0) c.copy(hor).lerp(low, smooth(-y * 9)); else c.copy(hor).lerp(mid, smooth(y * 5)).lerp(zen, smooth(y * 1.5)); c.convertSRGBToLinear(); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); m.renderOrder = -10; m.frustumCulled = false; m.visible = false; GX.scene.add(m); return m;
}
function camPlace(dt) {
  const d = V.dist, C = CINE; let ox = 0, oy = 0;
  if (FX.shake > 0.004) { ox = (Math.random() - .5) * FX.shake; oy = (Math.random() - .5) * FX.shake; FX.shake *= Math.pow(0.002, dt); } else FX.shake = 0;
  const tx = V.cam.x * S3 + ox, tz = V.cam.y * S3, px = tx, py = 0.8 + d * 0.8 + oy, pz = tz + d * 0.6;
  const rdt = (typeof UI !== 'undefined' && UI.fdt) || dt, live = typeof UI !== 'undefined' && (UI.state === 'play' || UI.state === 'watch') && !UI.ended;       // (the camera moves by the clock of the screen, also while what it shows is held)
  const want = C.on && live && !RP.on && !V.peek ? 1 : 0;
  if (C.k !== want) C.k = clamp(C.k + (want ? rdt : -rdt) / 0.75, 0, 1);
  if (C.k > 0) {
    if (C.auto && want) C.gy += rdt * 0.07;
    const e = 1 - Math.exp(-rdt * 10); C.yaw += (C.gy - C.yaw) * e; C.pit += (C.gp - C.pit) * e; C.z += (C.zk - C.z) * e;
    const s = smooth(C.k), f = V.focus || V.me, hy = 1.5 + (f && f.def && f.def.hover ? 0.3 : 0), o = cineOff(tx, tz, _co);
    const cx = tx + o.x, cz = tz + o.z, gh = hAt(cx, cz); let cy = hy + o.v;
    C.lift += (Math.max(0, gh + (gh > 0.3 ? 3.0 : 0.9) - cy) - C.lift) * (1 - Math.exp(-rdt * 5)); cy += C.lift + oy;
    GX.cam.position.set(px + (cx - px) * s, py + (cy - py) * s, pz + (cz - pz) * s); GX.cam.lookAt(tx, 0.8 + oy + (hy - 0.8) * s, tz);
    const sky = C.sky || (C.sky = cineSky()); sky.visible = true; sky.position.copy(GX.cam.position);
  } else { GX.cam.position.set(px, py, pz); GX.cam.lookAt(tx, 0.8 + oy, tz); if (C.sky) C.sky.visible = false; }
  GX.cam.updateMatrixWorld();
  sunFollow(tx, tz - 1.2);
}
function s2w(px, py) {
  const c = GX.cam; _v3.set(px / V.vw * 2 - 1, -(py / V.vh) * 2 + 1, 0.5).unproject(c);
  const o = c.position, dx = _v3.x - o.x, dz = _v3.z - o.z, dy = Math.min(_v3.y - o.y, -0.03 * Math.hypot(dx, _v3.y - o.y, dz)), k = dy < -1e-6 ? -o.y / dy : 0;       // (a point of the screen that looks over the horizon, as the showcase camera's can, is taken for the ground far off that way)
  return { x: (o.x + dx * k) / S3, y: (o.z + dz * k) / S3 };
}
function w2s(x, h, z, out) { _v3.set(x, h, z).project(GX.cam); out.x = (_v3.x * 0.5 + 0.5) * V.vw; out.y = (-_v3.y * 0.5 + 0.5) * V.vh; return _v3.z < 1; }
function pickTarget(px, py, maxPx) {
  const me = G.player; let best = null, bd = maxPx;
  for (const u of G.units) {
    if (!canTarget(me, u)) continue;
    const h = u.kind === 'turret' ? 1.8 : u.kind === 'crystal' ? 1.6 : u.kind === 'hero' || u.kind === 'clone' ? 1.0 : 0.5;
    if (!w2s(u.x * S3, h, u.y * S3, _sp)) continue;
    const d = Math.hypot(_sp.x - px, (_sp.y - py) * 0.7) - u.r * V.z * 0.7; if (d < bd) { bd = d; best = u; }
  }
  return best;
}
/* Whether the side the screen belongs to sees a unit. With that side's lamps out (V.dark: Senka's Snuff the Lamps), nothing further
   from its player's own hero than he can make out is seen, friend or foe; turrets and crystals stand where they stand. */
function seen(u) { if (V.team < 0) return true; if (V.dark && u !== V.me && nightHid(u)) return false; return u.team === V.team || (u.team === NEUTRAL ? !fowDark(u.x, u.y) : u.vis[V.team]); }       // (a monster: not where the jungle hides it, 05b_world)
function nightHid(u) { const me = V.me; if (u.kind === 'turret' || u.kind === 'crystal') return false; const dx = u.x - me.x, dy = u.y - me.y; return dx * dx + dy * dy > NIGHT_R * NIGHT_R; }

/* ---------- unit views ---------- */
/* A hero in tall grass is drawn see-through and the grass is left as it is. A body made of many parts, simply blended, shows its parts
   through one another; so while he is in the grass his shape is first laid down in the depth buffer alone (one colourless twin per part,
   a hair behind it), and the parts are then blended over that: each pixel of him is blended once. What glows on him is dimmed to match. */
const BUSH_OP = 0.58, CAMO_OP = 0.36;       // (CAMO_OP: a hero under her own cape, as her own side sees her)
/* Under her cape she is not shown to the other side. But the air where she stands is not quite still, and whoever is watching for it can
   tell: a faint ring opening on the ground now and then, a wisp or two above it. */
function camoNear(u, T) {       // but for the cape she would be in plain sight of that side: one of theirs is near enough, and no grass hides her from him
  for (const w of G.units) { if (w.team !== T || w.dead || w.kind === 'monster') continue; const sr = w.kind === 'hero' ? 980 : w.kind === 'minion' ? 720 : 900, dx = w.x - u.x, dy = w.y - u.y; if (dx * dx + dy * dy <= sr * sr && (u.bush < 0 || w.bush === u.bush)) return true; }
  return false;
}
function camoHint(v, u, dt) {
  v.chT = (v.chT || 0) - dt; if (v.chT > 0) return; v.chT = 0.34 + Math.random() * 0.12; if (!camoNear(u, V.team)) return;       // (out of everybody's sight anyway, she gives nothing away)
  const x = u.x * S3, z = u.y * S3; ring3(x, z, 0.25, 0.85, 0.5, '#dfeee8', 0.22, true, 0.06);
  for (let i = 0; i < 2; i++) FX.add.emit(x + (Math.random() - .5) * 0.5, 0.3 + Math.random() * 1.1, z + (Math.random() - .5) * 0.5, 0, 0.5, 0, 0.5, 0.2, 0.05, '#cfe6e0', 0.16, 0, 0);
}
/* The long gun fires: a flash at its mouth, a wisp of smoke; a Long Shot flashes in the shard's own colour, with a ring thrown forward. */
function rifleFlash(v, u) {
  const m = muzzleOf(v), ls = G.t - (u.pv.shot == null ? -9 : u.pv.shot) < 0.3, c = ls ? skinColor(u.key, u.skin, 2) : '#ffe2b0';
  flash3(m.x, m.y, m.z, ls ? 2.4 : 1.3, 0.12, '#ffffff'); flash3(m.x, m.y, m.z, ls ? 3.2 : 1.8, 0.16, c); if (ls) vring3(m.x, m.y, m.z, u.face, 0.1, 0.6, 0.2, c, 0.85);
  sparks(m.x, m.y, m.z, ls ? 6 : 3, '#ffe9b0', 3.5, 0.11, 0.22, 0.5); smoke(m.x, m.y, m.z, 2, '#dfe6ea', 0.3, 0.45, 0.15);
}
/* Vance's cannon fires from the hip: fire at its two mouths, a ring of it thrown forward, and its smoke. (A shell from his anchor has
   its own, and an Overpressure Round more on top of this: SKFX vance2s, vanceP.) */
function cannonFlash(v, u) {
  if (u.siege) return;
  const m = muzzleOf(v), c = skinColor(u.key, u.skin, 0), hot = lite(c, 0.55);
  flash3(m.x, m.y, m.z, 1.8, 0.14, c); flash3(m.x, m.y, m.z, 0.9, 0.1, hot); vring3(m.x, m.y, m.z, u.face, 0.08, 0.42, 0.18, c, 0.7); vnFire(m.x, m.y - 0.08, m.z, 3, c, 0.08, 0.5, 0.36, 0.2);
  sparks(m.x, m.y, m.z, 4, c, 3.2, 0.11, 0.24, 0.5); smoke(m.x, m.y, m.z, 2, u.look.smoke || '#8a8580', 0.3, 0.5, 0.15);
}
function dimOf(m) { if (!m._dim) { const c = m._dim = m.clone(); c.transparent = true; c.opacity = (m.opacity == null ? 1 : m.opacity) * BUSH_OP * 0.9; c.depthWrite = false; } return m._dim; }
function heroBush(v, on) {
  v.gh = on;
  if (!v.pre) {
    if (!on) return; v.pre = []; v.o.traverse(x => { if (x.isMesh && (x.material === v.mat || x.material === v.mat2)) v.pre.push(x); });
    depthMat();
    for (const x of v.pre) { const p = x.isSkinnedMesh ? new THREE.SkinnedMesh(x.geometry, GX.mat.depthOnly) : new THREE.Mesh(x.geometry, GX.mat.depthOnly); if (x.isSkinnedMesh) { p.bind(x.skeleton, x.bindMatrix); p.frustumCulled = false; } p.renderOrder = 8; p.castShadow = false; p.userData.dz = 1; x.add(p); x._pre = p; }       // (kept off userData: cloning a view copies userData as JSON)
  }
  for (const x of v.pre) { x._pre.visible = on; x.renderOrder = on ? 9 : 0; }
  v.o.traverse(x => {
    if (!(x.isMesh || x.isSprite) || x.material === v.mat || x.material === v.mat2 || x.userData.dz) return; if (x.userData.line) { x.visible = !on; return; }
    if (on) { if (!x._m0) { x._m0 = x.material; x.material = dimOf(x.material); } } else if (x._m0) { x.material = x._m0; x._m0 = null; }
  });
}
const _white = new THREE.Color(1, 1, 1);
/* A press answered at once. In a networked match what the player presses is done a moment later, on every machine at
   the same step. This player's own hero does not wait for that to move: it begins the skill's movement, or draws back for the blow,
   the instant the press is made, and is held at the top of the wind-up until the match does it; from there the movement goes on. It
   is a picture only. Nothing lands, costs or cools down before the match has it so, and a press that comes to nothing (stunned in
   that moment) is let go of. v.preC: the skill begun ({ ci: which movement, t }) · v.preA: the blow ({ ang: towards whom, t }). */
const TURN_HOLD = 0.4, TURN_RUN = 0.22;       // for how long a hero stays turned to where it has just cast: standing, and on the run
const PRE_HOLD = 0.2, PRE_MAX = 900;       // how far into a skill's movement it is held · ms after which a press that came to nothing is given up
function swingOn(v, u, t, windup) { v.clipT = 0; v.clipDur = clamp(windup / 0.6, 0.2, 0.8); v.alt ^= 1; v.av = t - (v.avT == null ? -9 : v.avT) > Math.max(ATK_STR, 1.8 / (u.asp || 1)) ? 0 : ((v.av || 0) + 1) % 3; v.avT = t; }
function netFeelCast(v, u, dt) {
  const N = G.net, p = N && N.cast, now = performance.now();
  if (p && p !== v.preP) {
    v.preP = p; const i = p.i;
    if (i !== 3 && !u.dead && !(u.castLock > 0) && !u.dash && !u.leap) {
      const s0 = skDef(u, i), re = recastOf(u, i), s = stageDef(s0, re);
      if (!s.quiet && !(s.noRoot && u.rootT > 0)) { const k = i === 2 && u.st ? 6 : i === SK_W ? (re ? 14 : 13) : re ? i + (s.stage === 3 ? 10 : 4) : u.form && u.def.skills[i].alt ? i + 7 : i, ci = k > 3 ? k - 1 : k; v.preA = null; startClip(v, ci); v.preC = { ci, t: now }; }       // (which movement: as castSkill will say)
    }
  }
  const c = v.preC; if (!c) return;
  if (u.dead || u.stunT > 0 || now - c.t > PRE_MAX) { v.preC = null; if (v.castN === u.castN) v.clip = null; } else if (v.clip) v.clipU = Math.min(v.clipU, PRE_HOLD - dt / v.clipD);
}
function netFeelAtk(v, u, t) {
  const now = performance.now(), M = NET.M, I = G.input, a = v.preA;
  const want = M && !u.dead && !(u.stunT > 0) && !(u.tauntT > 0) && !I.mx && !I.my && !AH.moving && !u.siege && !u.snipe && !(u.castLock > 0) && !u.dash && !u.leap && !v.preC;
  if (a) { if (!want || now - a.t > PRE_MAX || !(G.input.atk || now - a.t < 500)) { v.preA = null; v.clipT = 9; v.preAT = now; } return; }
  if (!want || !(I.atk || I.fresh || (M.lastF && M.lastF.bits & 3)) || u.atkTarget || u.windT > 0 || u.atkCd > 0.02 || G.pre > 0 || now - (v.preAT || 0) < 600) return;       // (one who has a target already is attacking: the match has it in hand)
  const h = I.tgtHint && canTarget(u, I.tgtHint) ? I.tgtHint : acquire(u, I.atkMode, false); if (!h || hyp(h.x - u.x, h.y - u.y) > reachTo(u, h) + h.r) return;       // (out of reach: he will walk first)
  v.preA = { ang: fatan2(h.y - u.y, h.x - u.x), t: now }; swingOn(v, u, t, 0.26 / (u.asp || 1));
}
/* A Lantern Echo is his shape in smoke: it throws no shadow, and of him it has only the body, without what hangs and swings from it or is alight on it (the braids, the flame in the lantern, the cracks, the Sovereign's fire). Two or three of them stand at once, and each was as much to draw as a hero. */
function lanLite(v) {
  v.o.traverse(x => { if (x.isMesh) { x.castShadow = false; if (!x.userData.cm) x.visible = false; } else if (x.isSprite) x.visible = false; });
  for (const n of ['pony', 'scarf', 'wtail', 'lcore']) if (v.b[n]) v.b[n].visible = false;
}
/* A fallen hero of Wave Defense is the hero as he was with the colour gone out of him: horns on his head, spines on his shoulders, a
   light in his eyes that was not there; what is left of him smokes, and the ground under him is dark (fallenExtras, every frame). */
const FALLEN_C = '#b04aff';
function fallenDress(v, u) {
  v.fallen = 1; v.mat.color.copy(lin('#8a7fa0'));
  if (!GX.fallenG) {
    const h = new PB(), s = new PB(), e = new PB();
    for (const k of [-1, 1]) { spikeOn(h, 0.07, '#1b1522', [k * 0.17, 0.4, 0.0], [k * 0.44, 0.66, -0.08], { c2: '#3a2b4a' }, 5); spikeOn(h, 0.055, '#3a2b4a', [k * 0.41, 0.62, -0.07], [k * 0.36, 0.98, 0.08], { c2: '#cfc0e0' }, 5); e.box(0.075, 0.03, 0.02, '#ffffff', { x: k * 0.09, y: 0.27, z: 0.27, rz: k * 0.3 }); }
    for (const [x, y, z, l] of [[0.3, 0.42, -0.1, 0.42], [0.2, 0.46, -0.2, 0.52], [0.38, 0.32, -0.16, 0.32]]) for (const k of [-1, 1]) spikeOn(s, 0.06, '#1b1522', [k * x, y, z], [k * (x + l * 0.55), y + l * 0.75, z - l * 0.45], { c2: '#8a6ab0' }, 4);
    GX.fallenG = [h.geo(), s.geo(), e.geo()];
  }
  const put = (b, g, m, s, y) => { if (!b) return; const q = new THREE.Mesh(g, m); q.userData.own = 0; if (v.fig) { q.scale.setScalar(s); q.position.y = y; } q.castShadow = m === GX.mat.vcFlat; b.add(q); };
  put(v.b.head, GX.fallenG[0], GX.mat.vcFlat, 0.55, -0.03); put(v.b.head, GX.fallenG[2], glowMat('#ff5ad0'), 0.46, -0.005); put(v.b.spine, GX.fallenG[1], GX.mat.vcFlat, 0.82, 0.1);
}
function fallenExtras(v, u, t, dt) {
  const m = lazyFx(v, 'flG', () => { const g = new THREE.Group(), a = new THREE.Mesh(FG.plane, fxMat('#000000', 0.75, { map: GX.tex.moon, blending: THREE.NormalBlending })), b = new THREE.Mesh(FG.plane, fxMat(FALLEN_C, 0.55, { map: GX.tex.rune })); a.scale.set(2.6, 1, 2.6); b.scale.set(2.7, 1, 2.7); a.position.y = 0.04; b.position.y = 0.055; g.add(a); g.add(b); return g; });
  m.visible = true; m.position.y = -(u.z || 0) * S3; m.children[1].rotation.y = -t * 0.5; m.children[1].material.opacity = 0.4 + 0.12 * Math.sin(t * 2.3);
  const x = u.x * S3, z = u.y * S3, y = (u.z || 0) * S3; if (V.q === 0 && Math.random() < 0.5) return;
  if (Math.random() < dt * 20) FX.alpha.emit(x + (Math.random() - .5) * 0.7, y + 0.4 + Math.random() * 1.8, z + (Math.random() - .5) * 0.7, -u.vx * S3 * 0.15, 0.7, -u.vy * S3 * 0.15, 0.9, 0.3, 0.8, '#0d0a14', 0.5, -0.2, 1);
  if (Math.random() < dt * 9) FX.add.emit(x + (Math.random() - .5) * 0.8, y + 0.2 + Math.random() * 1.6, z + (Math.random() - .5) * 0.8, 0, 0.9, 0, 0.8, 0.13, 0.02, Math.random() < 0.3 ? '#ff7ad9' : FALLEN_C, 0.9, -0.2, 0.4);
}
function relHex(u) { return u === V.me ? COL.self : tcol(u.team, V.team); }
function makeView(u) {
  let v;
  if (u.kind === 'hero' || u.kind === 'clone') {       // (clone: one of Halvar's Lantern Echoes: his own shape in smoke and fire, the colour of his lantern, seen through, and plainly not him to either side. In a recording of an older match, an echo as it was then: to the other side him to the life, to his own a shade paler)
    v = heroInstance(u.key, u.skin, true); if (u.lan) { v.lan = 1; v.mat.color.copy(lin(u.look.glow)).lerp(_white, 0.2); lanLite(v); } else if (u.kind === 'clone' && (V.team < 0 || u.team === V.team)) { v.mat.color.copy(lin(u.look.glow)).lerp(_white, 0.5); v.echo = 1; } v.sc = 1.16 * v.size * (u.vs || 1); v.top = v.top0 = (2.78 + v.hover) * (u.vs || 1); if (u.fk) fallenDress(v, u); v.big = 1; v.bigV = 0; v.castN = u.castN; v.gT = 0; v.lx = u.x; v.ly = u.y;       // bars clear a crest or a hovering head
    v.ring = new THREE.Mesh(FG.ring, new THREE.MeshBasicMaterial({ color: lin(relHex(u)), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    v.ring.scale.set(0.58, 1, 0.58); v.ring.position.y = 0.05; v.ring.renderOrder = 2;
  } else { v = unitInstance(u); v.sc = (u.kind === 'minion' && u.mtype !== 'lord' && !v.mob ? 1.12 : 1) * (u.vs || 1); v.top *= v.sc; }       // (vs: a foe of Wave Defense that stands larger or smaller than its shape does)
  v.o.scale.setScalar(v.sc); v.root = new THREE.Group(); v.root.add(v.o);
  v.blob = new THREE.Mesh(FG.disc, GX.mat.blob || (GX.mat.blob = new THREE.MeshBasicMaterial({ map: GX.tex.blob, transparent: true, depthWrite: false, toneMapped: false })));
  v.blob.scale.set(u.r * S3 * 1.5, 1, u.r * S3 * 1.5); v.blob.position.y = 0.04; v.blob.renderOrder = 1;
  V.ug.add(v.root); return v;
}
function lazyFx(v, key, make) { let m = v[key]; if (!m) { m = v[key] = make(); m.renderOrder = 3; v.root.add(m); } return m; }
/* What the Eclipse skin does all the time: a black sun turns under its feet, embers lift off the corona at its back, and when it moves
   it trails shadow and afterimages. */
function eclipseExtras(v, u, t, dt, ux, uz, c) {
  const g = lazyFx(v, 'ecl', () => { const q = new THREE.Group(), m = new THREE.Mesh(FG.plane, fxMat('#000000', 0.8, { map: GX.tex.moon, blending: THREE.NormalBlending })), k = new THREE.Mesh(FG.plane, fxMat(c, 0.8, { map: GX.tex.corona })); m.scale.set(1.5, 1, 1.5); k.scale.set(2.9, 1, 2.9); m.position.y = 0.045; k.position.y = 0.048; m.renderOrder = 2; m.userData.own = 1; q.add(m); q.add(k); return q; });
  g.visible = true; g.children[1].rotation.y = t * 0.9; const s = 1 + Math.sin(t * 2.6) * 0.05; g.scale.set(s, 1, s); g.position.y = -(u.z || 0) * S3;
  if (Math.random() < dt * 9) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * 0.42, 2.0 + Math.sin(a) * 0.42, uz - 0.15, Math.cos(a) * 0.3, 0.9 + Math.random(), 0, 0.8, 0.11, 0.02, Math.random() < 0.3 ? '#ffffff' : c, 0.9, -0.3, 0.6); }
  if (u.moving) {
    if (Math.random() < dt * 14) FX.alpha.emit(ux + (Math.random() - .5) * 0.4, 0.2 + Math.random() * 1.2, uz + (Math.random() - .5) * 0.4, -u.vx * S3 * 0.2, 0.3, -u.vy * S3 * 0.2, 0.55, 0.3, 0.55, '#0a0712', 0.55, -0.2, 1);
    v.eT = (v.eT || 0) - dt; if (v.eT <= 0 && !u.dash && !u.leap) { v.eT = 0.2; ghost3(v, c, 0.3, 0.2); }
  }
}
/* Each hero's recall has its own colour and its own small weather, to go with the way they wait. */
const RECALL_C = { ravel: '#7dffb0', sable: '#6fe6ec', nerith: '#7fe9ff', zarek: '#7fe6ff', bram: '#ffd27a', thorn: '#8fe07a', kaela: '#ff7a2a', rook: '#e0b890', vex: '#b48cff', tavi: '#ffd76a', kiri: '#b48cff', lyra: '#9fe8ff', zephyr: '#9ff0e0', orin: '#ffb35c', mira: '#c8f08a', sera: '#fff0b0', miel: '#ffc94a', hesta: '#ffcf7a', sorrel: '#9fe0c8', senka: '#c9b6ff', zephyrus: '#9ff3e6', caelen: '#ffd9f4', sari: '#ffd76a', hana: '#ff6a5a', vance: '#ffb35c', golgoth: '#8dff8a' };
function recallAccent(u, k, t, dt, c) {
  const x = u.x * S3, z = u.y * S3, E = FX.add, rnd = Math.random, a = rnd() * TAU, T = k * 6;
  switch (u.key) {
    case 'ravel': if (rnd() < dt * (14 + k * 30)) { const r = 1.05 - k * 0.35, q = t * 3.4 + (rnd() < 0.5 ? 0 : Math.PI); E.emit(x + Math.cos(q) * r, 0.1 + k * 2.4 * rnd(), z + Math.sin(q) * r, 0, 0.9 + k * 2, 0, 0.8, 0.1, 0.02, rnd() < 0.35 ? '#f0ffdc' : c, 0.95, 0, 0.3); } break;       // threads of it wound up round him
    case 'sable': if (rnd() < dt * (10 + k * 24)) { const r = 1.3 - k * 0.7 + rnd() * 0.3; E.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, -Math.sin(a) * 1.6, 1.2 + rnd() * 1.2 + k * 2.4, Math.cos(a) * 1.6, 0.9, 0.11, 0.03, rnd() < 0.5 ? '#ffd76a' : c, 0.95, 0, 0.4); } if (rnd() < dt * 4) FX.alpha.emit(x + Math.cos(a) * 0.8, 1.6 + rnd(), z + Math.sin(a) * 0.8, 0.2, -0.3, 0.1, 1.6, 0.1, 0.06, '#d9a94c', 0.95, 0.2, 0.6); break;       // sparks of aether wound up round her, and a feather falling now and then
    case 'nerith': if (rnd() < dt * (14 + k * 26)) { const r = 1.5 - k * 0.9 + rnd() * 0.3; E.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, -Math.sin(a) * 1.2, 1.0 + rnd() * 1.2 + k * 2, Math.cos(a) * 1.2, 1.0, 0.12, 0.05, rnd() < 0.3 ? (u.look.bell2 || '#ff8fd8') : c, 0.95, -0.1, 0.3); } if (rnd() < dt * 1.6) ring3(x, z, 0.4, 1.7, 1.0, c, 0.45, true); break;       // bubbles going up round her, a ripple now and then
    case 'bram': if (Math.pow(Math.max(0, Math.sin(T * 4.4)), 6) > 0.8 && rnd() < dt * 60) E.emit(x + (rnd() - .5) * 0.3, 1.25, z + (rnd() - .5) * 0.3, Math.cos(a) * 1.6, 1 + rnd(), Math.sin(a) * 1.6, 0.4, 0.11, 0.02, c, 1, 3, 1); if (rnd() < dt * 8) E.emit(x, 2.7, z, Math.cos(a) * 0.5, 1.2, Math.sin(a) * 0.5, 0.6, 0.12, 0.02, '#ffffff', 0.9, 0.5, 0.5); break;       // sparks off the breastplate, a glint on the raised head of the hammer
    case 'thorn': if (rnd() < dt * 22) { const r = 0.4 + rnd() * 0.9; E.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, 0, 0.7 + rnd() * 0.9, 0, 1.3, 0.13, 0.04, rnd() < 0.3 ? '#e6d36a' : c, 0.9, -0.1, 0.3); } break;       // green rising out of the ground he touches
    case 'kaela': if (rnd() < dt * 18) { const r = 0.3 + rnd() * 1.0; E.emit(x + Math.cos(a) * r, 0.15 + rnd() * 0.4, z + Math.sin(a) * r, 0, 1.3 + rnd() * 0.9, 0, 1.3, 0.11, 0.02, rnd() < 0.3 ? '#fff0c0' : c, 0.95, -0.15, 0.8); } break;       // embers going up
    case 'rook': if (rnd() < dt * 14) { const r = 0.3 + rnd() * 0.6; E.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, Math.cos(a) * 0.8, 1.6 + rnd() * 1.6, Math.sin(a) * 0.8, 0.7, 0.16, 0.08, rnd() < 0.5 ? '#8a7a66' : c, 0.9, 4.5, 0.6); } break;       // grit shaken off the ground
    case 'vex': if (rnd() < dt * 26) { const r = 1.5 - rnd() * 0.3; E.emit(x + Math.cos(a) * r, 0.1 + rnd() * 0.4, z + Math.sin(a) * r, -Math.cos(a) * 1.6 - Math.sin(a) * 1.2, 0.3, -Math.sin(a) * 1.6 + Math.cos(a) * 1.2, 0.8, 0.2, 0.03, rnd() < 0.5 ? '#3a2a5a' : c, 0.8, 0, 0.5); } break;       // dark drawn in along the ground
    case 'tavi': if (rnd() < dt * (16 + k * 50)) { const r = 0.7 + rnd() * 0.5, w = 2.4 + k * 4; E.emit(x + Math.cos(a) * r, 0.1 + rnd() * 1.3, z + Math.sin(a) * r, -Math.sin(a) * w, 0.3 + rnd() * 0.6, Math.cos(a) * w, 0.55, 0.11, 0.03, rnd() < 0.6 ? '#ecd9a6' : c, 0.9, 0.4, 0.5); } break;       // a dust devil, picking up with him
    case 'kiri': if (rnd() < dt * 14) { const r = 0.8 + rnd() * 0.5; E.emit(x + Math.cos(a) * r, 0.3 + rnd() * 1.6, z + Math.sin(a) * r, -Math.sin(a) * 1.3, 0.25, Math.cos(a) * 1.3, 1.2, 0.12, 0.03, rnd() < 0.3 ? '#ffffff' : c, 0.9, -0.1, 0.3); } break;       // motes of her light circling
    case 'zarek': if (rnd() < dt * 16) { const r = 0.4 + rnd() * 0.9; E.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, 0, 1.4 + rnd() * 1.4 + k * 2, 0, 0.9, 0.1, 0.02, rnd() < 0.35 ? (u.look.bolt2 || '#ffd25a') : c, 0.95, 0, 0.3); } if (rnd() < dt * (1.5 + k * 5) && FX.list.length < 150) { const r = 0.7 + rnd() * 0.4, a2 = a + 0.8 + rnd() * 1.5; bolt3(x + Math.cos(a) * r, 0.1 + rnd() * 1.6, z + Math.sin(a) * r, x + Math.cos(a2) * r, 0.1 + rnd() * 1.6, z + Math.sin(a2) * r, rnd() < 0.5 ? c : (u.look.bolt2 || '#ffd25a'), 0.025, 0.12, 0.3, 3); } break;       // sparks going up, and lightning crawling round him
    case 'lyra': if (rnd() < dt * 6) glint3(x + Math.cos(a) * (0.5 + rnd()), 0.6 + rnd() * 2, z + Math.sin(a) * (0.5 + rnd()), 0.5 + rnd() * 0.6, 0.35, rnd() < 0.5 ? '#ffffff' : c); if (rnd() < dt * 16) { const r = 0.4 + rnd() * 1.0; FX.alpha.emit(x + Math.cos(a) * r, 2.2 + rnd() * 1.2, z + Math.sin(a) * r, 0.2, -0.9, 0.05, 2.4, 0.08, 0.07, '#f4fbff', 0.9, 0, 0); } if (rnd() < dt * 10) E.emit(x + Math.cos(a) * 0.9, 0.2 + rnd() * 1.8, z + Math.sin(a) * 0.9, -Math.sin(a) * 0.7, 0.1, Math.cos(a) * 0.7, 1.1, 0.1, 0.01, c, 0.9, 0, 0); break;       // snow coming down about her, and ice glinting in it
    case 'zephyr': if (rnd() < dt * (24 + k * 50)) { const r = 0.9 - k * 0.4, w = 3 + k * 5; E.emit(x + Math.cos(a) * r, rnd() * (1 + k * 2), z + Math.sin(a) * r, -Math.sin(a) * w, 1.6 + k * 3, Math.cos(a) * w, 0.5, 0.12, 0.02, rnd() < 0.5 ? '#ffffff' : c, 0.8, 0, 0.3); } break;       // the whirlwind that lifts him
    case 'orin': if (rnd() < dt * 12) E.emit(x + Math.cos(a) * rnd() * 0.9, 0.05, z + Math.sin(a) * rnd() * 0.9, (rnd() - .5) * 0.5, 0.9 + rnd() * 1.1, (rnd() - .5) * 0.5, 1.3, 0.09, 0.01, rnd() < 0.4 ? '#ffe9a0' : c, 1, -0.2, 0.3); break;       // embers, as from a camp fire
    case 'mira': if (rnd() < dt * 12) { const r = rnd() * 1.2; E.emit(x + Math.cos(a) * r, 2.4 + rnd() * 0.8, z + Math.sin(a) * r, Math.cos(t * 2) * 0.6, -0.7, Math.sin(t * 2) * 0.6, 2.2, 0.15, 0.09, rnd() < 0.4 ? '#ffffff' : c, 0.95, 0.1, 1); } break;       // feathers coming down
    case 'miel': if (rnd() < dt * (10 + k * 26)) { const r = 1.7 - k * 1.1 + rnd() * 0.3, w = 1.8 + k * 2.4; E.emit(x + Math.cos(a) * r, 0.5 + rnd() * 1.5, z + Math.sin(a) * r, -Math.sin(a) * w - Math.cos(a) * 0.9, (rnd() - .5) * 0.8, Math.cos(a) * w - Math.sin(a) * 0.9, 0.7, 0.1, 0.02, rnd() < 0.3 ? '#ffffff' : c, 0.95, 0, 0.2); } break;       // the hive coming home: bees circling in, closer and faster
    case 'hesta': if (Math.pow(Math.max(0, Math.sin(T * 3.2)), 5) > 0.9 && k < 0.8 && rnd() < dt * 26) ring3(x, z, 0.35, 1.5 + k, 0.7, c, 0.45, true, 0.5); if (rnd() < dt * 8) E.emit(x + Math.cos(a) * 0.9, 0.3 + rnd() * 1.4, z + Math.sin(a) * 0.9, Math.cos(a) * 0.6, 0.3, Math.sin(a) * 0.6, 0.7, 0.1, 0.02, rnd() < 0.4 ? '#ffffff' : c, 0.9, 0, 0.2); break;       // each stroke of the beater sends a ring out
    case 'sorrel': if (rnd() < dt * 9) { const r = 0.6 + rnd() * 1.3; FX.alpha.emit(x + Math.cos(a) * r, 0.05 + rnd() * 0.5, z + Math.sin(a) * r, 0.5, 0.25 + rnd() * 0.4, 0.2, 2.0, 0.1, 0.05, rnd() < 0.5 ? '#c9b8d8' : '#e8e2c8', 0.85, 0.05, 0.6); } if (rnd() < dt * (1 + k * 5)) glint3(x + Math.cos(a) * 1.2, 0.4 + rnd() * 1.4, z + Math.sin(a) * 1.2, 0.5, 0.35, c); break;       // heather and grass seed on the wind off the moor
    case 'vance': if (rnd() < dt * (8 + k * 24)) FX.alpha.emit(x + (rnd() - .5) * 0.5, 1.9 + rnd() * 0.3, z + (rnd() - .5) * 0.5, (rnd() - .5) * 0.4, 0.9 + rnd() * 0.8 + k, (rnd() - .5) * 0.4, 1.0, 0.16, 0.6, '#e9e4dc', 0.38, -0.3, 0.8); if (rnd() < dt * 9) E.emit(x + Math.cos(a) * 0.4, 1.7 + rnd() * 0.4, z + Math.sin(a) * 0.4, Math.cos(a) * 0.8, 1 + rnd(), Math.sin(a) * 0.8, 0.5, 0.1, 0.02, rnd() < 0.4 ? '#ffe28a' : c, 1, 2.5, 0.6); break;       // the boiler let off: its steam going up, and a spark or two
    case 'golgoth': if (rnd() < dt * 18) { const r = 0.5 + rnd() * 1.1; E.emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, (rnd() - .5) * 0.3, 0.5 + rnd() * 0.9 + k, (rnd() - .5) * 0.3, 1.5, 0.12, 0.04, rnd() < 0.35 ? (u.look.cap || c) : c, 0.9, -0.1, 0.4); } if (rnd() < dt * 4) FX.alpha.emit(x + Math.cos(a) * 0.8, 0.1, z + Math.sin(a) * 0.8, 0, 0.3, 0, 1.6, 0.3, 0.9, '#4f6a34', 0.3, -0.05, 0.5); break;       // spores going up out of the ground round him, as the rot takes him home
    case 'sera': if (rnd() < dt * 20) { const r = rnd() * 0.9; E.emit(x + Math.cos(a) * r, 0.1 + rnd() * 0.6, z + Math.sin(a) * r, 0, 1.1 + rnd() * 1.4 + k * 2, 0, 1.2, 0.12, 0.02, rnd() < 0.4 ? '#ffffff' : c, 0.95, 0, 0); } if (rnd() < dt * (1 + k * 6)) glint3(x + (rnd() - .5) * 1.2, 1.6 + rnd() * 1.6, z + (rnd() - .5) * 1.2, 0.6 + rnd() * 0.8, 0.4, '#ffffff'); break;       // light rising round her
  }
}
/* What the Starfall skin does all the time: a star chart turns under him, three small stars orbit him, he trails dust and afterimages
   when he runs, and the blades he has left hanging are joined up into a constellation. */
function cometExtras(v, u, t, dt, ux, uz, c) {
  const g = lazyFx(v, 'cmt', () => { const q = new THREE.Group(), m = new THREE.Mesh(FG.plane, fxMat(c, 0.6, { map: GX.tex.starmap })); m.scale.set(2.5, 1, 2.5); m.position.y = 0.05; q.add(m);
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(FG.oct, fxMat(i === 1 ? STAR2 : '#ffffff', 0.95)); s.scale.set(0.05, 0.13, 0.05); q.add(s); const h = halo(i === 1 ? STAR2 : c, 0.5, 0.8); q.add(h); } return q; });
  g.visible = true; const C = g.children; C[0].rotation.y = -t * 0.7; C[0].position.y = 0.05 - (u.z || 0) * S3; C[0].material.opacity = 0.42 + Math.sin(t * 2.2) * 0.12;
  for (let i = 0; i < 3; i++) { const a = t * (1.7 + i * 0.35) + i * 2.1, r = 0.62 + Math.sin(t * 1.3 + i) * 0.08, y = 0.75 + i * 0.42 + Math.sin(t * 2 + i * 1.7) * 0.18, x = Math.cos(a) * r, z = Math.sin(a) * r; C[1 + i * 2].position.set(x, y, z); C[1 + i * 2].rotation.y = t * 5; C[2 + i * 2].position.set(x, y, z);
    if (Math.random() < dt * 9) FX.add.emit(ux + x, y + (u.z || 0) * S3, uz + z, 0, 0.1, 0, 0.5, 0.09, 0.01, i === 1 ? STAR2 : c, 0.8, 0, 0); }
  if (u.moving || u.leap) {
    if (Math.random() < dt * 26) FX.add.emit(ux + (Math.random() - .5) * 0.5, 0.2 + Math.random() * 1.4, uz + (Math.random() - .5) * 0.5, -u.vx * S3 * 0.25, 0.2, -u.vy * S3 * 0.25, 0.6, 0.15, 0.02, Math.random() < 0.3 ? STAR2 : Math.random() < 0.5 ? '#ffffff' : c, 0.9, -0.1, 0.6);
    v.eT = (v.eT || 0) - dt; if (v.eT <= 0 && !u.dash) { v.eT = u.leap ? 0.05 : 0.17; ghost3(v, (v.gi ^= 1) ? c : STAR2, 0.32, u.leap ? 0.4 : 0.22); }
  }
  const r1 = u.re && u.re[1];       // the constellation: every hanging blade joined to the next, and the last to him
  if (r1 && r1.until > G.t && r1.pts) { v.cT = (v.cT || 0) - dt; if (v.cT <= 0) { v.cT = 0.11; let px = ux, pz = uz, n = 0;
    for (const q of r1.pts) { if (!q.prop || q.prop.t <= 0) continue; const x = q.x * S3, z = q.y * S3; if (n++ < 12) streak3(px, pz, x, z, 0.05, 0.16, n % 2 ? c : STAR2, 0.62, 0.55); px = x; pz = z; } } }
}
/* its recall: the chart widens, a shaft of starlight stands on him and stars spiral up it */
function starherdExtras(v, u, t, dt, ux, uz, c) {       // the Starlit Wanderer: a patch of the night sky turns under his feet (a wider one under the Sovereign), star dust falls from him as he goes, and now and then one glints beside him
  if (u.lan) return;
  const m = lazyFx(v, 'shd', () => { const q = new THREE.Mesh(FG.plane, fxMat(c, 0.5, { map: GX.tex.starmap })); q.position.y = 0.05; return q; }), big = u.form ? 1.3 : 1;
  m.visible = true; m.scale.set(2.3 * big, 1, 2.3 * big); m.rotation.y = -t * 0.5; m.position.y = 0.05 - (u.z || 0) * S3; m.material.opacity = 0.34 + Math.sin(t * 1.9) * 0.1;
  if ((u.moving || u.leap || u.dash) && Math.random() < dt * (u.form ? 28 : 18)) FX.add.emit(ux + (Math.random() - .5) * 0.6 * big, 0.15 + Math.random() * 1.2, uz + (Math.random() - .5) * 0.6 * big, -(u.vx || 0) * S3 * 0.2, 0.3, -(u.vy || 0) * S3 * 0.2, 0.7, 0.13, 0.02, Math.random() < 0.3 ? '#ffffff' : Math.random() < 0.5 ? STAR_S : c, 0.9, -0.1, 0.6);
  if (Math.random() < dt * 1.6) glint3(ux + (Math.random() - .5) * 1.1 * big, 0.5 + Math.random() * 1.6, uz + (Math.random() - .5) * 1.1 * big, 0.45 + Math.random() * 0.4, 0.4, '#ffffff');
}
/* Halvar. Embers lift from the lantern in his chest, more of them the lower his life (Stoked Flame: it burns hardest when he is nearly
   out). A Lantern Echo is smoke and sparks from head to foot. Kindled Momentum shows as sparks going round his feet, the more the
   more of it he has; Tempered Focus as a white flame at each fist. And while the Sovereign is out a sun turns on the ground under
   him, and fire comes off his shoulders and his tails. */
const LAN_OP = 0.6;
function halvarExtras(v, u, t, dt, ux, uz) {
  const c = u.look.glow, em = u.look.ember || c, y0 = (u.z || 0) * S3, fx = Math.cos(u.face), fz = Math.sin(u.face), big = v.big || 1;
  if (u.lan) {
    if (Math.random() < dt * 16) FX.add.emit(ux + (Math.random() - .5) * 0.5, y0 + 0.2 + Math.random() * 1.6, uz + (Math.random() - .5) * 0.5, 0, 0.7, 0, 0.55, 0.13, 0.02, Math.random() < 0.3 ? '#ffffff' : c, 0.8, -0.2, 0.5);
    if (Math.random() < dt * 8) FX.alpha.emit(ux + (Math.random() - .5) * 0.4, y0 + 0.3 + Math.random() * 1.2, uz + (Math.random() - .5) * 0.4, 0, 0.5, 0, 0.8, 0.2, 0.55, lite(c, 0.35), 0.28, -0.2, 1);
    return; }
  const low = u.kind === 'hero' ? clamp(1 - (u.hp / u.maxHp - WICK_AT) / (1 - WICK_AT), 0, 1) : 0;
  if (Math.random() < dt * (2.5 + 14 * low + (u.form ? 8 : 0))) FX.add.emit(ux + fx * 0.22 + (Math.random() - .5) * 0.12, y0 + 1.36 * big, uz + fz * 0.22 + (Math.random() - .5) * 0.12, fx * 0.3 + (Math.random() - .5) * 0.4, 0.9 + Math.random() * 0.6, fz * 0.3 + (Math.random() - .5) * 0.4, 0.6 + Math.random() * 0.3, 0.09, 0.02, Math.random() < 0.25 ? '#ffffff' : em, 0.9, -0.3, 0.6);
  const kb = hasBuff(u, 'kindled'); if (kb && Math.random() < dt * 9 * (kb.n || 1)) { const a = t * 6 + Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * 0.55, y0 + 0.12 + Math.random() * 0.25, uz + Math.sin(a) * 0.55, -Math.sin(a) * 2.6, 0.5, Math.cos(a) * 2.6, 0.4, 0.12, 0.02, Math.random() < 0.3 ? '#ffffff' : em, 0.9, 0, 0.6); }
  if (hasBuff(u, 'tempered')) for (const n of ['handL', 'handR']) if (Math.random() < dt * 16) { v.b[n].getWorldPosition(_ov); FX.add.emit(_ov.x + (Math.random() - .5) * 0.1, _ov.y, _ov.z + (Math.random() - .5) * 0.1, 0, 0.9, 0, 0.3, 0.14, 0.02, Math.random() < 0.6 ? '#ffffff' : c, 0.95, 0, 0.4); }
  if (u.form || v.sovG) { const m = lazyFx(v, 'sovG', () => { const q = new THREE.Mesh(FG.plane, fxMat(c, 0.5, { map: GX.tex.corona })); q.position.y = 0.05; return q; }); m.visible = !!u.form;
    if (u.form) { const s = 3.3 + Math.sin(t * 4) * 0.15; m.scale.set(s, 1, s); m.rotation.y = t * 1.3; m.position.y = 0.05 - y0; m.material.opacity = 0.42 + 0.1 * Math.sin(t * 6);
      if (Math.random() < dt * 26) { const a = Math.random() * TAU, d = 0.15 + Math.random() * 0.4, k2 = u.look.core || c; FX.add.emit(ux - fx * 0.25 + Math.cos(a) * d, y0 + 1.1 + Math.random() * 1.1, uz - fz * 0.25 + Math.sin(a) * d, -fx * 0.8 - (u.vx || 0) * S3 * 0.15, 1.3 + Math.random(), -fz * 0.8 - (u.vy || 0) * S3 * 0.15, 0.5 + Math.random() * 0.3, 0.17, 0.02, Math.random() < 0.2 ? k2 : Math.random() < 0.3 ? '#ffffff' : c, 0.9, -0.4, 0.6); } } }
}
function bloomExtras(v, u, t, dt, ux, uz, c) {       // the Nightbloom: a petal falls by her now and then, more as she runs and most while Quicksilver is on her; while she kneels they circle her and warm lights rise like lanterns let go
  if (u.gw) return;       // (in the glass there is nobody there)
  const qk = hasBuff(u, 'quick'), rate = u.med ? 5 : qk ? (u.moving ? 9 : 4) : u.moving ? 3.5 : 1.2;
  if (Math.random() < dt * rate) { const a = u.med ? t * 2.4 + Math.random() * 0.8 : Math.random() * TAU, d = u.med ? 1.25 : 0.2 + Math.random() * 0.5; petals3(ux + Math.cos(a) * d, u.med ? 0.5 : 1.3 + Math.random() * 0.5, uz + Math.sin(a) * d, 1, u.med ? 1.1 : 1.5, Math.random() < 0.7 ? BLOOM_P : BLOOM_L, BLOOM_L, 0.5, u.med); }
  if (u.med && Math.random() < dt * 5) { const a = Math.random() * TAU, d = 0.5 + Math.random() * 1.0; FX.add.emit(ux + Math.cos(a) * d, 0.2, uz + Math.sin(a) * d, 0, 0.7 + Math.random() * 0.5, 0, 1.6, 0.2, 0.05, Math.random() < 0.5 ? '#ffc37a' : '#ffe2a8', 0.95, 0, 0.2); }
  if (qk && u.moving && Math.random() < dt * 20) FX.add.emit(ux + (Math.random() - .5) * 0.5, 0.2 + Math.random() * 1.3, uz + (Math.random() - .5) * 0.5, -(u.vx || 0) * S3 * 0.3, 0.3, -(u.vy || 0) * S3 * 0.3, 0.45, 0.13, 0.02, Math.random() < 0.5 ? BLOOM_G : c, 0.9, 0, 0.4);
}
function cometRecall(v, u, t, dt, on, c, c2) {       // (c2: the second colour of whichever skin of the stars this is)
  c2 = c2 || STAR2;
  const g = lazyFx(v, 'rc', () => { const q = new THREE.Group(), m = new THREE.Mesh(FG.plane, fxMat(c, 0.9, { map: GX.tex.starmap })), b = new THREE.Mesh(FG.cyl, fxMat(c, 0.3, { map: GX.tex.pillar })), r = new THREE.Mesh(FG.ringThin, fxMat(c2, 0.8)); m.position.y = 0.056; r.position.y = 0.06; q.add(m); q.add(b); q.add(r); return q; });
  g.visible = on; if (!on) return;
  const k = 1 - u.recallT / 6, C = g.children, ux = u.x * S3, uz = u.y * S3, r = 1.6 + k * 1.6; C[0].scale.set(r * 2, 1, r * 2); C[0].rotation.y = t * (0.8 + k * 3); C[1].scale.set(0.5 + k * 0.3, 4 + k * 5, 0.5 + k * 0.3); C[1].material.opacity = 0.12 + k * 0.45; C[2].scale.set(r * 0.9, 1, r * 0.9); C[2].rotation.y = -t * 2;
  if (Math.random() < dt * (18 + k * 50)) { const a = t * 6 + Math.random() * 0.6, d = 0.7 - k * 0.3; FX.add.emit(ux + Math.cos(a) * d, 0.1, uz + Math.sin(a) * d, -Math.sin(a) * 1.6, 2.6 + k * 3, Math.cos(a) * 1.6, 0.8, 0.15, 0.02, Math.random() < 0.3 ? c2 : Math.random() < 0.5 ? '#ffffff' : c, 0.95, 0, 0.4); }
  if (Math.random() < dt * (2 + k * 7)) { const a = Math.random() * TAU, d = Math.random() * r; glint3(ux + Math.cos(a) * d, 0.3 + Math.random() * 2.6, uz + Math.sin(a) * d, 0.6 + Math.random() * 0.7, 0.3, '#ffffff'); }
}
/* its recall: no pillar of light. An eclipse gathers overhead and widens underfoot while everything bright nearby is drawn up into it. */
function eclipseRecall(v, u, t, dt, on, c) {
  const g = lazyFx(v, 'rc', () => {
    const q = new THREE.Group(), m = new THREE.Mesh(FG.plane, fxMat('#000000', 0.9, { map: GX.tex.moon, blending: THREE.NormalBlending })), k = new THREE.Mesh(FG.plane, fxMat(c, 0.95, { map: GX.tex.corona }));
    const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.corona, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.moon, color: 0x000000, depthWrite: false, transparent: true, toneMapped: false }));
    m.position.y = 0.05; k.position.y = 0.054; m.renderOrder = 2; cor.renderOrder = 5; moon.renderOrder = 6; m.userData.own = cor.userData.own = moon.userData.own = 1; q.add(m); q.add(k); q.add(cor); q.add(moon); return q;
  });
  g.visible = on; if (!on) return;
  const k = 1 - u.recallT / 6, r = 0.7 + k * 1.1, q = 0.9 + k * 2.6, y = 3.7, ux = u.x * S3, uz = u.y * S3, C = g.children;
  C[0].scale.set(r * 2.64, 1, r * 2.64); C[1].scale.set(r * 5.12, 1, r * 5.12); C[1].rotation.y = -t * (1 + k * 3);
  C[2].position.y = C[3].position.y = y; C[2].scale.set(q, q, 1); C[3].scale.set(q * 0.5, q * 0.5, 1); C[2].material.rotation = t * (1 + k * 4);
  if (Math.random() < dt * (20 + k * 50)) { const a = Math.random() * TAU, d = 0.5 + Math.random() * 1.3, tt = 0.45 + Math.random() * 0.3; FX.add.emit(ux + Math.cos(a) * d, 0.1 + Math.random() * 0.6, uz + Math.sin(a) * d, -Math.cos(a) * d / tt, (y - 0.4) / tt, -Math.sin(a) * d / tt, tt, 0.15, 0.03, Math.random() < 0.3 ? '#ffffff' : c, 0.9, 0, 0); }
}
/* The Ironwill Totem at work: four standing stones circle their bearer, runes lit, over a rune ring on the ground. They rise out of
   the ground when it is pressed and sink back as its time runs out. */
function totemShell(v, u, im, t, dt, ux, uz) {
  const c = (im && im.shell) || v.twC || '#c4b5ff'; v.twC = c;
  const g = lazyFx(v, 'tw', () => {
    const q = new THREE.Group(), slab = FG.slab || (FG.slab = new THREE.BoxGeometry(0.26, 0.74, 0.1)), stone = new THREE.MeshLambertMaterial({ color: lin('#3b3658'), emissive: lin(c), emissiveIntensity: 0.22 }), rune = fxMat(c, 0.95);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(), m = new THREE.Mesh(slab, stone), r1 = new THREE.Mesh(FG.plane, rune), r2 = new THREE.Mesh(FG.plane, rune), gl = halo(c, 0.7, 0.5);
      m.userData.own = 1; m.castShadow = true; r1.rotation.x = HP2; r1.scale.set(0.035, 1, 0.5); r1.position.z = 0.056; r2.rotation.x = HP2; r2.scale.set(0.16, 1, 0.035); r2.position.set(0, 0.1, 0.056); gl.position.z = 0.1; p.add(m); p.add(r1); p.add(r2); p.add(gl); q.add(p); }
    const rn = new THREE.Mesh(FG.plane, fxMat(c, 0.8, { map: GX.tex.rune })), rg = new THREE.Mesh(FG.ringThin, fxMat(c, 0.9)); rn.position.y = 0.06; rn.scale.set(2.5, 1, 2.5); rg.position.y = 0.065; rg.scale.set(1.2, 1, 1.2); q.add(rn); q.add(rg); return q;
  });
  g.visible = !!im; if (!im) return;
  const left = im.t, age = im.dur - im.t, up = Math.min(1, age / 0.25) * Math.min(1, left / 0.5), C = g.children, last = left < 1.5 ? 0.6 + 0.4 * Math.sin(t * 22) : 1;
  const big = v.big || 1, rr = 0.82 * (0.55 + 0.45 * big) * 1.22;       // the stones keep clear of a bearer grown large
  g.position.y = -(u.z || 0) * S3;
  for (let i = 0; i < 4; i++) { const a = t * 1.9 + i * HP2, p = C[i]; p.position.set(Math.cos(a) * rr, (0.62 * up + Math.sin(t * 3 + i * 1.7) * 0.05 - 0.4 * (1 - up)) * big, Math.sin(a) * rr); p.rotation.y = HP2 - a; p.scale.setScalar((0.4 + 0.6 * up) * (0.6 + 0.4 * big)); p.children[1].material.opacity = 0.95 * last; }
  C[4].rotation.y = -t * 1.4; C[4].material.opacity = 0.8 * up * last; C[4].scale.set(2.5 * big, 1, 2.5 * big); C[5].material.opacity = 0.9 * up; const s = (1.2 + Math.sin(t * 5) * 0.04) * big; C[5].scale.set(s, 1, s);
  if (Math.random() < dt * 16) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * rr * 1.03, 0.1 + Math.random() * 0.3, uz + Math.sin(a) * rr * 1.03, 0, 1.9, 0, 0.6, 0.12, 0.02, Math.random() < 0.3 ? '#ffffff' : c, 0.9, 0, 0); }
}
/* Bloodrage's wings on a hero's back, from the eruption to the end of the rage. They snap open in the first third of a second, beat
   slowly while she stands and harder as she runs or strikes, stream back in a dash, gutter through the last second and fold away with
   it. Each skin sheds something of its own from them. */
function rageWings(v, u, rg, t, dt, ux, uz) {
  if (!rg) { if (v.wg) v.wg.g.visible = false; v.wgAge = -1; return; }
  const c = skinColor(u.key, u.skin, rg.ci == null ? 2 : rg.ci);
  if (v.wg && v.wg.c !== c) { wingsDrop(v.wg); v.wg = null; }
  const W = v.wg || (v.wg = wingsMake(c)); if (!W.g.parent) v.b.spine.add(W.g);
  const dur = rg.dur || 7, age = dur - rg.t, opening = Math.min(1, age / 0.36), closing = Math.min(1, rg.t / 0.45);
  const snap = 1 + 2.4 * Math.pow(opening - 1, 3) + 1.4 * Math.pow(opening - 1, 2), open = snap * smooth(closing);       // out past full and back, like something let go
  const A = v.clipT < v.clipDur ? v.clipT / v.clipDur : -1, beat = A >= 0 ? Math.max(0, 1 - Math.abs(A - 0.6) * 4.5) : 0, gutter = rg.t < 1.2 && rg.t > 0.45 ? 0.72 + 0.28 * Math.sin(t * 24) : 1;
  W.g.visible = true; wingsPose(W, open, t, { run: v.runK || 0, beat, dash: !!u.dash, dim: (v.bk == null ? 1 : v.bk) * gutter, face: v.face == null ? u.face : HP2 - v.face });
  const f = u.face, bx = -Math.cos(f), bz = -Math.sin(f), sx = -Math.sin(f), sz = Math.cos(f), big = v.big || 1, y0 = (u.z || 0) * S3, kind = SKINS[u.key][u.skin].wing || 'ember';
  if (age < 0.5 && (v.wgAge == null || v.wgAge < 0 || age < v.wgAge - 0.3)) {       // just cast: a burst of it out to either side as they open
    for (const k of [-1, 1]) for (let i = 0; i < 12; i++) { const d = 0.3 + Math.random() * 1.1; FX.add.emit(ux + bx * 0.3 + sx * k * d * 0.4, y0 + 1.2 + Math.random() * 0.9, uz + bz * 0.3 + sz * k * d * 0.4, sx * k * (2.5 + Math.random() * 3) + bx, 0.6 + Math.random() * 1.6, sz * k * (2.5 + Math.random() * 3) + bz, 0.45 + Math.random() * 0.25, 0.15, 0.03, i % 3 ? c : '#ffffff', 1, 1.5, 1.6); }
  }
  v.wgAge = age;
  if (open > 0.5 && Math.random() < dt * (kind === 'petal' ? 9 : 13)) {       // what they shed
    const k = Math.random() < 0.5 ? -1 : 1, d = 0.35 + Math.random() * 1.15, px = ux + (bx * (0.3 + d * 0.35) + sx * k * d) * big, pz = uz + (bz * (0.3 + d * 0.35) + sz * k * d) * big, py = y0 + (1.0 + Math.random() * 1.3) * big;
    if (kind === 'petal') FX.alpha.emit(px, py, pz, bx * 0.5 + (Math.random() - .5) * 0.6, -0.5 - Math.random() * 0.4, bz * 0.5 + (Math.random() - .5) * 0.6, 1.5, 0.12, 0.07, Math.random() < 0.35 ? '#ffe3ec' : c, 0.95, 0.2, 0.9);
    else if (kind === 'mote') FX.add.emit(px, py, pz, bx * 0.3, 0.15 + Math.random() * 0.3, bz * 0.3, 1.0, 0.1, 0.01, Math.random() < 0.4 ? '#ffffff' : c, 0.9, 0, 0.2);
    else FX.add.emit(px, py, pz, bx * 0.6 + (Math.random() - .5) * 0.5, 0.7 + Math.random() * 1.1, bz * 0.6 + (Math.random() - .5) * 0.5, 0.75, 0.12, 0.02, Math.random() < 0.3 ? '#ffd9a8' : c, 0.95, -0.4, 0.5);
  }
}
/* A passive with two tempers shows which it is in. Miel's bees: pale and unhurried while she has someone to tend, hot, quick and wide while she has not. */
function moodExtras(v, u, ps, t, dt, ux, uz) {
  const m = ps.mood(u), c = heroLook(u.key, u.skin)[ps.moods[m].look] || ps.c;
  v.sting = (v.sting || 0) + (m - (v.sting || 0)) * Math.min(1, dt * 5);
  if (v.mood !== m) {
    if (!v.beeM) { v.beeM = []; v.o.traverse(x => { if (x.userData.bee) v.beeM.push(x); }); }
    const gm = glowMat(c), hm = v.beeM.some(b => b.userData.bee === 2) ? halo(c, 0.34, 0.7).material : null; for (const b of v.beeM) b.material = b.userData.bee === 2 ? hm : gm;
    if (v.mood != null && nearCam(u.x, u.y, 200)) { ring3(ux, uz, 0.3, 1.1, 0.35, c, 0.6, true); sparks(ux, 1.3, uz, 8, c, 2.4, 0.1, 0.4, 1);       // the turn itself; and for the player's own hero, the word for it (not more often than every few seconds)
      if (u === V.me && t - (v.moodT || -9) > 2.5) { v.moodT = t; text3(ux, (v.top || 2.8) + 0.5, uz, ps.moods[m].name.toUpperCase(), c, false, 0.9); } }
    v.mood = m;
  }
  if (Math.random() < dt * (m ? 11 : 5)) { const a = Math.random() * TAU, r = m ? 0.75 : 0.5, w = m ? 3.2 : 0.7; FX.add.emit(ux + Math.cos(a) * r, 0.7 + Math.random() * 0.9, uz + Math.sin(a) * r, -Math.sin(a) * w, m ? (Math.random() - .5) * 1.2 : 0.35, Math.cos(a) * w, m ? 0.3 : 0.8, 0.09, 0.02, c, 0.9, 0, m ? 1 : 0.2); }
}
const WITHER_C = '#b9a6ee';       // the colour of a withered hero's mark, and of everything that shows it
/* Alight (the Cinderbrand's Sear): embers off whatever burns, hero or not. */
function searExtras(v, u, dt) { if (Math.random() < dt * (u.kind === 'hero' ? 16 : 9)) { const ux = u.x * S3, uz = u.y * S3, top = (v.top || 1.6) * 0.75; FX.add.emit(ux + (Math.random() - .5) * 0.6, 0.3 + Math.random() * top, uz + (Math.random() - .5) * 0.6, (Math.random() - .5) * 0.5, 1.4 + Math.random(), (Math.random() - .5) * 0.5, 0.5, 0.15, 0.02, Math.random() < 0.3 ? '#ffe28a' : ITEMS.cinderbrand.c, 0.95, 0, 0.6); } }
/* ---------- Riverback's kinds, and the blessings they leave (TURTLES) ----------
   BOON_C: the colour of each blessing's bit. What is alive about each kind of Riverback: the wind turns about the Wind Riverback and
   blows off its sails; a dome of plates stands over the Shield Riverback; green and blue rise off the Chaos Riverback, whose seam
   spits. The Elder has all of it. */
const BOON_C = { 1: '#9fe8ff', 2: '#ffcf6a', 4: '#d77bff' }, BOON_RING = { 1: '#4fd2ff', 2: '#ffae1f', 4: '#c44fff' }, CHAOS_HP = '#7dff9a', CHAOS_MP = '#6fb7ff';       // (BOON_RING: the same, strong enough to keep its colour on bright water)
function turtleExtras(v, u, t, dt) {
  const bits = TURTLES[u.tk].bits, el = bits === 7, ux = u.x * S3, uz = u.y * S3, R = el ? 3.5 : 2.7, calm = !u.aggro;
  if (Math.random() < dt * (calm ? 5 : 14)) { const f = u.face, hd = R * 1.1; FX.alpha.emit(ux + Math.cos(f) * hd, R * 0.8, uz + Math.sin(f) * hd, Math.cos(f) * 1.1, 0.5, Math.sin(f) * 1.1, 0.8, 0.14, 0.5, '#e6eef2', 0.3, -0.3, 1); }       // its breath
  { const m = lazyFx(v, 'tkS', () => { const q = new THREE.Mesh(FG.plane, fxMat(TURTLES[u.tk].c, 0.5, { map: GX.tex.swirl })); q.position.y = 0.05; return q; }), s = R * 2.7 + Math.sin(t * 2) * 0.15; m.scale.set(s, 1, s); m.rotation.y = (bits === 4 ? 1 : -1) * t * (bits & 1 ? 2.6 : 0.9); m.material.opacity = (calm ? 0.2 : 0.34) + 0.06 * Math.sin(t * 3); }
  if (bits & 1 && Math.random() < dt * (el ? 14 : 26)) { const a = Math.random() * TAU, r = R * (0.8 + Math.random() * 0.5), sp = 3.2 + Math.random() * 1.6; FX.add.emit(ux + Math.cos(a) * r, 0.25 + Math.random() * 1.5, uz + Math.sin(a) * r, -Math.sin(a) * sp, 0.25, Math.cos(a) * sp, 0.55, 0.16, 0.02, Math.random() < 0.35 ? '#ffffff' : BOON_C[1], 0.8, 0, 0.4); }
  if (bits & 2) { const m = lazyFx(v, 'tkD', () => { const q = new THREE.Mesh(FG.dome, fxMat(BOON_C[2], 0.14, { map: GX.tex.hex, side: THREE.FrontSide })); q.position.y = 0.02; return q; }), s = R * 1.2 + Math.sin(t * 2.4) * 0.03; m.scale.set(s, s * 0.8, s); m.rotation.y = t * 0.35; m.material.opacity = 0.13 + 0.05 * Math.sin(t * 2.4) + (u.flash > 0 ? 0.3 : 0);
    if (Math.random() < dt * (el ? 3 : 5)) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * s, 0.1, uz + Math.sin(a) * s, 0, 1.5, 0, 0.8, 0.14, 0.03, Math.random() < 0.3 ? '#ffffff' : BOON_C[2], 0.9, 0, 0); } }
  if (bits & 4) {
    if (Math.random() < dt * (el ? 9 : 16)) { const a = Math.random() * TAU, r = Math.random() * R; FX.add.emit(ux + Math.cos(a) * r, 0.3 + Math.random() * 0.8, uz + Math.sin(a) * r, (Math.random() - .5) * 1.2, 1.2 + Math.random() * 1.4, (Math.random() - .5) * 1.2, 0.8, 0.17, 0.03, Math.random() < 0.5 ? CHAOS_HP : CHAOS_MP, 0.9, 0, 0.6); }
    v.tkB = (v.tkB || 0) - dt; if (v.tkB <= 0) { v.tkB = 0.25 + Math.random() * (el ? 0.9 : 0.5); const a = Math.random() * TAU, b = a + 1.2 + Math.random() * 2, h = R * 0.62; bolt3(ux + Math.cos(a) * R * 0.3, h, uz + Math.sin(a) * R * 0.3, ux + Math.cos(b) * R * 0.75, 0.25 + Math.random() * 0.5, uz + Math.sin(b) * R * 0.75, Math.random() < 0.5 ? '#ff5ad8' : BOON_C[4], 0.035, 0.16, 0.22, 5); }
  }
}
/* A hero who holds a blessing shows it, to both sides: a ring of its colour turning on the ground under him (three, for the Elder's),
   and what the blessing itself looks like: the wind streaming off him (a gale, and a whirl at his feet, while he is in the water and
   it carries him), the plates of his shell going round him, the green and the blue rising through him. The one who slew Riverback
   and keeps his blessing through death carries its light over his head. */
function boonExtras(v, u, t, dt, ux, uz) {
  const b = u.boon | 0, on = b > 0 && !u.dead;
  if (!on && !v.bnG) return;
  const g = lazyFx(v, 'bnG', () => { const q = new THREE.Group(); q.rs = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(FG.boonRing || (FG.boonRing = new THREE.RingGeometry(0.93, 1, 56).rotateX(-HP2)), fxMat('#ffffff', 0.9, { blending: THREE.NormalBlending })); m.position.y = 0.06 + i * 0.004; m.renderOrder = 3; q.add(m); q.rs.push(m); }
    q.sw = new THREE.Mesh(FG.plane, fxMat(BOON_C[1], 0, { map: GX.tex.swirl })); q.sw.position.y = 0.055; q.add(q.sw);
    q.cr = new THREE.Mesh(FG.oct, glowMat('#ffffff')); q.cr.scale.set(0.11, 0.2, 0.11); q.add(q.cr); q.ch = halo('#ffffff', 0.9, 0.8); q.add(q.ch); return q; });
  g.visible = on; if (!on) return;
  g.position.y = -v.root.position.y;
  let n = 0; for (const bit of [1, 2, 4]) { const m = g.rs[n]; if (!(b & bit)) continue; n++; m.visible = true; if (m.bc !== bit) { m.bc = bit; m.material.color.copy(lin(BOON_RING[bit])); } const r = 0.76 + n * 0.12 + Math.sin(t * 3 + n * 2) * 0.02; m.scale.set(r, 1, r); m.material.opacity = 0.72 + 0.2 * Math.sin(t * 4 + n * 2.1); }
  for (let i = n; i < 3; i++) g.rs[i].visible = false;
  const slayer = !!G.boon && G.boon.by === u.id, top = (v.top || 2.8) + 0.42; g.cr.visible = g.ch.visible = slayer;
  if (slayer) { const k = G.boon.kind, c = k < 3 ? BOON_RING[TURTLES[k].bits] : '#ffd36a'; if (g.crC !== c) { g.crC = c; g.cr.material = glowMat(c); g.ch.material = halo(c, 0.9, 0.8).material; } g.cr.position.y = g.ch.position.y = top + Math.sin(t * 2.4) * 0.07; g.cr.rotation.y = t * 2.2; }
  const wet = (b & 1) && u.wet; v.bnW = (v.bnW || 0) + ((wet ? 1 : 0) - (v.bnW || 0)) * Math.min(1, dt * 6);
  g.sw.visible = v.bnW > 0.02; if (g.sw.visible) { const s = 2.5 + Math.sin(t * 6) * 0.1; g.sw.scale.set(s, 1, s); g.sw.rotation.y = -t * 7; g.sw.material.opacity = 0.7 * v.bnW; }
  if (b & 1) {       // the wind
    if (u.moving && Math.random() < dt * (wet ? 46 : 9)) FX.add.emit(ux + (Math.random() - .5) * 0.6, 0.15 + Math.random() * 1.5, uz + (Math.random() - .5) * 0.6, -u.vx * S3 * 0.6, 0, -u.vy * S3 * 0.6, wet ? 0.42 : 0.3, 0.15, 0.02, Math.random() < 0.3 ? '#ffffff' : BOON_C[1], 0.85, 0, 0);
    if (wet && Math.random() < dt * 16) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * 0.6, 0.1 + Math.random() * 0.5, uz + Math.sin(a) * 0.6, -Math.sin(a) * 2.6, 1.0, Math.cos(a) * 2.6, 0.45, 0.14, 0.02, BOON_C[1], 0.8, 0, 0.6); }
  }
  if (b & 2 && Math.random() < dt * (u.shields.some(s => s.k === 'shell') ? 12 : 3)) { const a = t * 2.2 + (Math.random() < 0.5 ? 0 : Math.PI) + Math.random() * 0.5; FX.add.emit(ux + Math.cos(a) * 0.7, 0.4 + Math.random() * 1.3, uz + Math.sin(a) * 0.7, -Math.sin(a) * 1.5, 0.1, Math.cos(a) * 1.5, 0.55, 0.15, 0.04, Math.random() < 0.25 ? '#ffffff' : BOON_C[2], 0.9, 0, 0.5); }       // the plates of his shell
  if (b & 4 && Math.random() < dt * 13) { const a = Math.random() * TAU, hp = Math.random() < 0.5; FX.add.emit(ux + Math.cos(a) * 0.42, 0.1 + Math.random() * 0.6, uz + Math.sin(a) * 0.42, Math.cos(a + 1.6) * 0.7, 1.5 + Math.random() * 0.8, Math.sin(a + 1.6) * 0.7, 0.75, 0.14, 0.02, hp ? CHAOS_HP : CHAOS_MP, 0.9, 0, 0.4); }       // health and mana coming up through him
}
function heroExtras(v, u, t, dt) {
  if (v.fallen) fallenExtras(v, u, t, dt);
  let aura = null; const ux = u.x * S3, uz = u.y * S3, skn = SKINS[u.key][u.skin], ps = u.def.passive;
  if (ps && ps.moods) moodExtras(v, u, ps, t, dt, ux, uz);
  if (ps && ps.quiet) { const rdy = (u.pv.n || 0) >= ps.stacks && !u.snipe && !u.camo; if (rdy || v.lsG) { let h = v.lsG; if (!h) { h = v.lsG = halo(skinColor(u.key, u.skin, 2), 0.6, 0.9); h.position.set(0, 0.125, 0.37); v.b.wpnR.add(h); } h.visible = rdy; if (rdy) h.scale.setScalar(0.5 + 0.14 * Math.sin(t * 7)); } }       // a Long Shot ready: a light in the glass of her gun
  else if (ps && ps.stacks && (u.pv.n || 0) >= ps.stacks) { aura = ps.c; if (Math.random() < dt * 18) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * 0.35, 0.9 + Math.random() * 0.5, uz + Math.sin(a) * 0.35, Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5, 0.5, 0.14, 0.03, Math.random() < 0.4 ? '#ffffff' : ps.c, 0.95, 0, 1); } }       // a passive that is charged shows
  if (skn.fx === 'E') eclipseExtras(v, u, t, dt, ux, uz, skn.sk[0]); else if (skn.fx === 'C') cometExtras(v, u, t, dt, ux, uz, skn.sk[0]); else if (skn.fx === 'S') starherdExtras(v, u, t, dt, ux, uz, skn.sk[0]); else if (skn.fx === 'B') bloomExtras(v, u, t, dt, ux, uz, skn.sk[0]);
  { const rg = hasBuff(u, 'rage'); if (rg || v.wg) rageWings(v, u, rg, t, dt, ux, uz); }
  if (u.def.kneel) { const a2 = odileExtras(v, u, t, dt, ux, uz); if (a2) aura = a2; }
  if (u.def.needle && u.kind === 'hero') { const a2 = senkaExtras(v, u, t, dt, ux, uz); if (a2) aura = a2; }
  if (u.def.aero && u.kind === 'hero') zephyrusExtras(v, u, t, dt, ux, uz);
  if (u.def.cannon && u.kind === 'hero') { const a2 = vanceExtras(v, u, t, dt, ux, uz); if (a2) aura = a2; }
  if (u.boon || v.bnG) boonExtras(v, u, t, dt, ux, uz);
  if (v.b.lant) halvarExtras(v, u, t, dt, ux, uz);
  if (v.b.gpods) golgothExtras(v, u, t, dt, ux, uz);
  if (v.b.korb && v.root.visible) kiriExtras(v, u, t, dt, ux, uz);
  if (u.key === 'kaela' && v.root.visible && !u.dead && v.b.wpnR) kaelaExtras(v, u, t, dt);
  if (u.key === 'lyra' && v.root.visible && !u.dead && v.b.flake) lyraExtras(v, u, t, dt);
  if (u.key === 'nerith' && v.root.visible && !u.dead && v.b.bell) nerithExtras(v, u, t, dt);
  if (u.def.steal && u.kind === 'hero') ravelExtras(v, u, t, dt);
  if (u.def.falcon && u.kind === 'hero') sableExtras(v, u, t, dt);
  if (u.key === 'zarek' && v.root.visible && !u.dead && v.b.spark) zarekExtras(v, u, t, dt);
  if (u.def.sand && u.kind === 'hero') v.hgOut = G.areas.some(a => a.src === u && a.t > 0 && (a.look === 'hourglass' || a.look === 'stasis'));       // (Sari: her hourglass is not on her back while it is out there)
  { const sw = hasBuff(u, 'skyway'); if (sw && u.moving && Math.random() < dt * 24) FX.add.emit(ux + (Math.random() - .5) * 0.5, 0.15 + Math.random() * 1.2, uz + (Math.random() - .5) * 0.5, -u.vx * S3 * 0.5, 0, -u.vy * S3 * 0.5, 0.3, 0.13, 0.02, sw.c || '#9ff3e6', 0.8, 0, 0); }       // on the quick air of a Skyward Dash: the wind at his back
  if ((u.tie && u.tie.until > G.t) || v.tieG) tieSync(v, u, t);
  { const nk = !V.dark && u.kind === 'hero' && (G.night[u.team] > G.t || u.blindT > G.t);       // his side's lamps are out: for everybody else, a ring round him as far as he sees, and the dark about his head
    if (nk || v.nightM) { const m = lazyFx(v, 'nightM', () => { const q = new THREE.Mesh(FG.ringThin, fxMat('#8f7fe0', 0.3)); q.position.y = 0.06; return q; }); m.visible = nk; if (nk) { const r = NIGHT_R * S3; m.scale.set(r, 1, r); m.position.y = 0.06 - v.root.position.y; m.material.opacity = 0.2 + 0.07 * Math.sin(t * 3);
      if (Math.random() < dt * 12) FX.alpha.emit(ux + (Math.random() - .5) * 0.5, (v.top || 1.7) - 0.25 + Math.random() * 0.3, uz + (Math.random() - .5) * 0.5, 0, 0.25, 0, 0.7, 0.2, 0.45, '#15102a', 0.6, -0.1, 1); } } }
  if (hasBuff(u, 'sapped') && Math.random() < dt * 7) FX.add.emit(ux + (Math.random() - .5) * 0.6, 1.1 + Math.random() * 0.5, uz + (Math.random() - .5) * 0.6, 0, 0.9, 0, 0.5, 0.08, 0.02, '#c9b6ff', 0.7, 0, 0);       // his quickness leaving him
  for (const b of u.buffs) if (b.aura) { aura = b.ci != null ? skinColor(u.key, u.skin, b.ci) : b.aura; if (Math.random() < dt * 14) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * 0.5, 0.1, uz + Math.sin(a) * 0.5, 0, 1.7, 0, 0.7, 0.15, 0.03, aura, 0.9, 0, 0); } }
  const sa = SKINS[u.key][u.skin].aura; if (sa && Math.random() < dt * (u.moving ? 7 : 3)) FX.add.emit(ux + (Math.random() - .5) * 0.5, 0.2 + Math.random() * 1.3, uz + (Math.random() - .5) * 0.5, 0, 0.5, 0, 0.8, 0.12, 0.02, sa, 0.75, -0.1, 0);
  if (hasBuff(u, 'sprint') && u.moving && Math.random() < dt * 30) FX.add.emit(ux + (Math.random() - .5) * 0.5, 0.1 + Math.random() * 1.2, uz + (Math.random() - .5) * 0.5, -u.vx * S3 * 0.5, 0, -u.vy * S3 * 0.5, 0.3, 0.13, 0.02, '#c8fff0', 0.8, 0, 0);
  if (aura || v.auraM) { const m = lazyFx(v, 'auraM', () => { const q = new THREE.Mesh(FG.plane, fxMat('#ffffff', 0.75, { map: GX.tex.swirl })); q.position.y = 0.05; return q; }); m.visible = !!aura; if (aura) { m.material.color.copy(lin(aura)); const s = 2.1 + Math.sin(t * 5) * 0.12; m.scale.set(s, 1, s); m.rotation.y = -t * 4; } }
  const sh = shieldOf(u) > 1, pz = sh && hasBuff(u, 'poise'), pl = sh && !pz ? u.shields.find(s => s.pool) : null, bc = pz ? skinColor(u.key, u.skin, 0) : pl ? skinColor(pl.by.key, pl.by.skin, 2) : sh && u.boon & 2 && u.shields.some(s => s.k === 'shell' && s.v > 1) ? BOON_RING[2] : '#cfe4ff';       // (pl: under a shield its side shares: in the colour of whoever raised it)
  if (sh || v.bub) { const m = lazyFx(v, 'bub', () => { const q = new THREE.Mesh(FG.sphere, fxMat('#cfe4ff', 0.3, { side: THREE.FrontSide, map: GX.tex.hex })); q.position.y = 1.05; return q; }); m.visible = sh; if (sh) { if (v.bubC !== bc) { v.bubC = bc; m.material.color.copy(lin(bc)); } const s = 1.02 + Math.sin(t * 6) * 0.03; m.scale.set(s, s * 1.15, s); m.rotation.y = t * (pz ? 2.4 : 0.8); m.material.opacity = (pz ? 0.38 : 0.3) + Math.sin(t * 6) * 0.06; } }
  if (pz && Math.random() < dt * 30) { const a = t * 7 + Math.random() * 0.9, q = Math.random() < 0.5 ? 0 : Math.PI; FX.add.emit(ux + Math.cos(a + q) * 0.62, 0.15 + Math.random() * 0.5, uz + Math.sin(a + q) * 0.62, -Math.sin(a + q) * 2.4, 2.2, Math.cos(a + q) * 2.4, 0.5, 0.13, 0.02, Math.random() < 0.3 ? '#ffffff' : bc, 0.9, 0, 0.8); }       // leaves on the wind round a steadied hunter
  const im = immuneOf(u);
  if (im || v.tw) totemShell(v, u, im, t, dt, ux, uz);
  if (hasBuff(u, 'wither') && Math.random() < dt * 9) FX.add.emit(ux + (Math.random() - .5) * 0.7, 1.2 + Math.random() * 0.9, uz + (Math.random() - .5) * 0.7, 0, -0.9, 0, 0.7, 0.13, 0.03, WITHER_C, 0.8, 0, 0);       // withered: its life sinking out of it
  if (hasBuff(u, 'leaden') && Math.random() < dt * 7) FX.add.emit(ux + (Math.random() - .5) * 0.6, 1.0 + Math.random() * 0.4, uz + (Math.random() - .5) * 0.6, 0, -2.2, 0, 0.45, 0.1, 0.06, ITEMS.hauberk.c, 0.9, 0, 0);       // leaden hands
  if (u.has.bulwark || v.hollowM) {       // the Hollowheart Bulwark: how far it reaches, on the ground round its bearer
    const m = lazyFx(v, 'hollowM', () => { const q = new THREE.Mesh(FG.ringThin, fxMat(ITEMS.bulwark.c, 0.2)); q.position.y = 0.06; return q; }), on = !!u.has.bulwark && u.away !== true;
    m.visible = on; if (on) { const r = WITHER_R * S3; m.scale.set(r, 1, r); m.material.opacity = 0.13 + Math.sin(t * 2.4) * 0.03; }       // (the same whoever stands in it: it gives nobody away)
  }
  const rc = u.recallT > 0;
  if (skn.fx === 'E') { if (rc || v.rc) eclipseRecall(v, u, t, dt, rc, skn.sk[0]); }
  else if (skn.fx === 'C') { if (rc || v.rc) cometRecall(v, u, t, dt, rc, skn.sk[0]); }
  else if (skn.fx === 'S') { if (rc || v.rc) cometRecall(v, u, t, dt, rc, skn.sk[0], STAR_S); }
  else if (rc || v.rc) {
    const hc = RECALL_C[u.key] || '#9fd8ff';
    const g = lazyFx(v, 'rc', () => { const q = new THREE.Group(), a = new THREE.Mesh(FG.ring, fxMat(hc, 0.85)), b = new THREE.Mesh(FG.cyl, fxMat(hc, 0.3, { map: GX.tex.pillar })), d = new THREE.Mesh(FG.plane, fxMat(hc, 0.8, { map: GX.tex.rune })); a.position.y = 0.06; b.scale.set(0.62, 3.4, 0.62); d.position.y = 0.055; d.scale.set(2.3, 1, 2.3); q.add(a); q.add(b); q.add(d); return q; });
    g.visible = rc;
    if (rc) { const k = 1 - u.recallT / 6, s = 0.75 - k * 0.15; g.children[0].scale.set(s, 1, s); g.children[0].rotation.y = t * 2; g.children[1].material.opacity = 0.15 + k * 0.4; g.children[2].rotation.y = -t * 1.3; g.children[2].material.opacity = 0.35 + k * 0.5;
      if (Math.random() < dt * 10) { const a = Math.random() * TAU; FX.add.emit(u.x * S3 + Math.cos(a) * 0.6, 0.05, u.y * S3 + Math.sin(a) * 0.6, -Math.cos(a) * 0.3, 2.4, -Math.sin(a) * 0.3, 0.8, 0.14, 0.03, hc, 0.9, 0, 0); }
      recallAccent(u, k, t, dt, hc); }
  }
  const rt = u.rootT > 0;
  if (rt || v.rt) { const m = lazyFx(v, 'rt', () => { const q = new THREE.Mesh(FG.ring, fxMat('#a0ebff', 0.85)); q.position.y = 0.06; q.scale.set(0.5, 1, 0.5); return q; }); m.visible = rt; if (rt) m.rotation.y = -t * 3; }
}
/* What Caelen leaves on a unit. A Mirror Mark (u.mm): a body of glass with twenty faces, each of one of his colours, turning over its
   head, its edges lit. His spikes (u.gs): six splinters of glass standing out of it. */
function mmSync(v, u, mk, sp, t) {
  const g = lazyFx(v, 'mmG', () => { const q = new THREE.Group();
    if (!FG.mark) { const geo = FG.mark = new THREE.IcosahedronGeometry(0.25, 0).toNonIndexed(), n = geo.attributes.position.count, col = new Float32Array(n * 3);       // (one body, its edges and their two materials, shared by every mark there is)
      for (let i = 0; i < n; i++) { const c = lin(GLASS_D[((i / 3) | 0) % 5]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      FG.markE = new THREE.EdgesGeometry(geo); GX.mat.mark = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.93, toneMapped: false }); GX.mat.markE = new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false }); }
    const m = new THREE.Mesh(FG.mark, GX.mat.mark), ed = new THREE.LineSegments(FG.markE, GX.mat.markE), h = halo('#ffffff', 1.3, 0.5);
    m.add(ed); q.add(m); q.add(h);
    const s = new THREE.Group(), SC = ['#ffffff', GLASS_C[4], GLASS_C[2], '#ffffff', GLASS_C[0], GLASS_C[3]];
    for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(FG.oct, glowMat(SC[i])), a = i * 1.0472 + 0.5, up = 0.75 + (i % 3) * 0.28; k.userData.own = 0; k.scale.set(0.055, 0.36, 0.055); k.position.set(Math.cos(a) * 0.36, up, Math.sin(a) * 0.36); k.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); s.add(k); } q.add(s); return q; });
  const C = g.children, top = (v.top || 2.2) - 0.3; g.visible = mk || sp; if (!g.visible) return;
  C[0].visible = C[1].visible = mk; C[2].visible = sp;
  if (mk) { C[0].position.y = C[1].position.y = top + Math.sin(t * 3) * 0.04; C[0].rotation.y = t * 2.2; C[0].rotation.x = t * 1.3; C[0].scale.setScalar(1 + 0.08 * Math.sin(t * 6)); }
}
/* What Sari's time does to a unit. Held in her dome (the buff 'stasis'): a violet ring at its feet, violet light about it, and dust
   that hangs. Slowed of hand by a gear ('chrono'): grains of sand sinking from it. On her side in her dome ('timeflow'): a toothed
   ring of gold at its feet turning quickly, and sand going up. */
function sariSync(v, u, st, tf, ch, t, dt) {
  const ux = u.x * S3, uz = u.y * S3;
  if (st || tf || v.stG) {
    const g = lazyFx(v, 'stG', () => { const q = new THREE.Group(), rr = Math.max(0.45, u.r * S3 * 1.25), a = flat(FG.ring, STASIS_C, 0.7, 0, 0.07, 0), b = shared(halo(STASIS_C, 2.4, 0.45)), c = flat(FG.plane, '#ffd76a', 0.8, 0, 0.075, 0, { map: GX.tex.cog || (GX.tex.cog = cogTex()) });
      a.scale.set(rr, 1, rr); b.position.y = 1.0; c.scale.set(rr * 2.4, 1, rr * 2.4); q.add(a); q.add(b); q.add(c); return q; });
    const C = g.children; g.visible = st || tf; C[0].visible = C[1].visible = st; C[2].visible = tf; if (tf) C[2].rotation.y = t * 4;
  }
  if (!nearCam(u.x, u.y, 100)) return;
  if (st && Math.random() < dt * 7) FX.add.emit(ux + (Math.random() - .5) * 0.9, 0.2 + Math.random() * 1.6, uz + (Math.random() - .5) * 0.9, 0, 0.03, 0, 1.0, 0.09, 0.05, Math.random() < 0.3 ? SAND_W : '#b79cff', 0.8, 0, 0);
  if (ch && !st && Math.random() < dt * 9) FX.add.emit(ux + (Math.random() - .5) * 0.6, 1.2 + Math.random() * 0.6, uz + (Math.random() - .5) * 0.6, 0, -0.9, 0, 0.6, 0.09, 0.03, '#ffcf5a', 0.85, 0, 0);
  if (tf && Math.random() < dt * 16) { const a = Math.random() * TAU; FX.add.emit(ux + Math.cos(a) * 0.45, 0.1, uz + Math.sin(a) * 0.45, 0, 1.8 + Math.random() * 1.4, 0, 0.6, 0.12, 0.02, Math.random() < 0.3 ? '#ffffff' : '#ffd76a', 0.9, 0, 0); }
}
/* Hana's Paper Mark on a unit: a small paper crane turning over its head, of her colour, and under it a point of gold for each mark
   that lies on it (none while it is still counted as marked after burning); scraps of paper fall from it; and while the paper
   bleeds it (u.pb), embers go up from it instead. */
function hanaMark(v, u, on, t, dt) {
  const g = lazyFx(v, 'pmG', () => { const h = unitById(u.pm.by), c = h && h.kind === 'hero' ? skinColor(h.key, h.skin, 0) : PAPER_R, q = new THREE.Group(), cr = craneObj(c, 0.24); q.add(cr); q.userData.cr = cr; q.userData.c = c; q.userData.pip = [];
    for (let i = 0; i < 2; i++) { const d = shared(new THREE.Mesh(FG.oct, glowMat(PAPER_G))); d.scale.set(0.06, 0.09, 0.06); d.position.set((i - 0.5) * 0.26, -0.3, 0); q.add(d); q.userData.pip.push(d); }
    q.add(shared(halo(c, 1.1, 0.5))); return q; });
  g.visible = on; if (!on) return;
  const U = g.userData, n = u.pm.n, burn = !!u.pb, ux = u.x * S3, uz = u.y * S3, top = u.kind === 'hero' || u.kind === 'clone' ? 3.05 : 1.5 + u.r * S3 * 1.5;
  g.position.y = top - v.root.position.y + Math.sin(t * 3 + u.id) * 0.05; g.rotation.y = t * 1.8; craneFlap(U.cr, Math.sin(t * 9 + u.id)); U.pip[0].visible = n >= 1; U.pip[1].visible = n >= 2;
  if (!nearCam(u.x, u.y, 100)) return;
  if (burn) { if (Math.random() < dt * 16) FX.add.emit(ux + (Math.random() - .5) * 0.6, 0.5 + Math.random() * 1.3, uz + (Math.random() - .5) * 0.6, 0, 1.2 + Math.random() * 1.2, 0, 0.5, 0.14, 0.02, Math.random() < 0.5 ? '#ffb347' : U.c, 0.9, 0, 0); }
  else if (Math.random() < dt * (3 + n * 3)) FX.add.emit(ux + (Math.random() - .5) * 0.7, 1.0 + Math.random() * 0.9, uz + (Math.random() - .5) * 0.7, (Math.random() - .5) * 0.6, -0.7, (Math.random() - .5) * 0.6, 0.9, 0.09, 0.05, Math.random() < 0.5 ? PAPER_G : U.c, 0.85, 0, 0);
}
/* Zephyrus. His Aero-Charges go round over his head, a small whirl for each; at five they are quick and bright (and the swirl under
   his feet that every full passive shows is there too). */
function zephyrusExtras(v, u, t, dt, ux, uz) {
  const n = Math.min(AERO_MAX, u.pv.n | 0); if (!n && !v.aeG) return;
  const c = skinColor(u.key, u.skin, 0), g = lazyFx(v, 'aeG', () => { const q = new THREE.Group(); for (let i = 0; i < AERO_MAX; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.swirl, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = 5; q.add(s); } return q; });
  g.visible = n > 0; if (!n) { v.aeN = 0; return; }
  const full = n >= AERO_MAX, y = (v.top || 2.78) - 0.4; v.aeA = (v.aeA || 0) + dt * (full ? 5.5 : 2.2);
  for (let i = 0; i < AERO_MAX; i++) { const s = g.children[i], on = i < n; s.visible = on; if (!on) continue; const a = v.aeA + i * TAU / AERO_MAX, sz = (full ? 0.36 : 0.27) * (1 + 0.1 * Math.sin(t * 9 + i)); s.position.set(Math.cos(a) * 0.52, y + Math.sin(t * 3 + i) * 0.03, Math.sin(a) * 0.52); s.scale.set(sz, sz, 1); s.material.rotation = -t * (full ? 14 : 7); s.material.opacity = full ? 1 : 0.8; }
  if (v.aeN != null && n > v.aeN && nearCam(u.x, u.y, 0)) glint3(ux, y + (u.z || 0) * S3, uz, 0.5, 0.22, c);       // one more
  v.aeN = n;
}
/* The path of his glaive through a cut, drawn as the cut is made: level from his right to his left, level back the other way, or down
   from over his head. */
function glaiveArc(v, u) {
  const x = u.x * S3, z = u.y * S3, c = skinColor(u.key, u.skin, 0), av = v.av || 0, dur = clamp(0.5 * v.clipDur, 0.16, 0.3), y = (u.z || 0) * S3;
  if (av === 2) { sweep3(x + Math.cos(u.face) * 0.25, z + Math.sin(u.face) * 0.25, u.face, 0, 1.9, -1, dur, c, { up: 1, a0: 0.15, span: 2.1, y: y + 0.55, r0: 0.6, op: 0.5 }); return; }
  sweep3(x, z, u.face, 1.25, 1.95, av === 1 ? 1 : -1, dur, c, { y: y + (av === 1 ? 1.0 : 1.25), r0: 0.62, op: 0.5, swing: 0.55 });
}
/* Senka. The needles he has stand in the tuft at the back of his head (nd0..nd4 of his figure: the middle one first, then
   outward). Unseen (the dusk), his wings breathe and his feelers spread (v.dusk: animHero) and a dust falls from them. With the
   lamps out, the swirl under his feet is in the colour of it (returned) and the dark trails off him. */
const ND_RANK = [3, 1, 0, 2, 4];
function senkaExtras(v, u, t, dt, ux, uz) {
  const n = u.sk[0] > 0 ? Math.min(NEEDLE_MAX, u.pv.nd | 0) : 0, B = v.b, c0 = skinColor(u.key, u.skin, 0);
  if (v.ndN !== n) { for (let i = 0; i < NEEDLE_MAX; i++) if (B['nd' + i]) B['nd' + i].visible = ND_RANK[i] < n; if (v.ndN != null && n > v.ndN && nearCam(u.x, u.y, 0)) glint3(ux, (v.top || 1.6) + 0.15, uz, 0.45, 0.2, c0); v.ndN = n; }
  v.dusk = !!u.pv.dusk;
  if (v.dusk && Math.random() < dt * (u.moving ? 9 : 5)) FX.add.emit(ux + (Math.random() - .5) * 0.9, 0.9 + Math.random() * 0.7, uz + (Math.random() - .5) * 0.9, 0, -0.35, 0, 1.1, 0.07, 0.02, Math.random() < 0.5 ? u.look.wing2 || '#d6c79a' : u.look.glow, 0.7, 0, 0.6);
  const lb = hasBuff(u, 'lampless'); if (!lb) return null;
  const c2 = skinColor(u.key, u.skin, 2);
  if (Math.random() < dt * 22) FX.alpha.emit(ux + (Math.random() - .5) * 0.6, 0.3 + Math.random() * 1.3, uz + (Math.random() - .5) * 0.6, -u.vx * S3 * 0.3, 0.5, -u.vy * S3 * 0.3, 0.6, 0.2, 0.5, '#1c1630', 0.5, -0.2, 1);
  if (u.moving) { v.lqT = (v.lqT || 0) - dt; if (v.lqT <= 0) { v.lqT = 0.11; ghost3(v, c2, 0.3, 0.22); } }
  return c2;
}
/* A hero on her tether: the ring he cannot leave, the pin at its middle, and the thread from the pin to him, which shows taut as he
   nears the ring. Part of his own figure's furniture: it is seen by whoever sees him. */
const _tv = new THREE.Vector3();
function tieSync(v, u, t) {
  const l = u.tie && u.tie.until > G.t && !u.dead ? u.tie : null;
  const g = lazyFx(v, 'tieG', () => { const q = new THREE.Group(), c = '#f4ecd6', ring = new THREE.Mesh(FG.ringThin, fxMat(c, 0.5)), pin = new THREE.Mesh(FG.spike, fxMat('#ffffff', 0.9)), eye = new THREE.Mesh(FG.ring, fxMat(c, 0.8)), line = new THREE.Mesh(FG.beam, fxMat(c, 0.7)); pin.rotation.x = Math.PI; pin.scale.set(0.035, 0.62, 0.035); eye.scale.set(0.14, 1, 0.14); for (const m of [ring, pin, eye, line]) { m.renderOrder = 4; q.add(m); } return q; });
  g.visible = !!l; if (!l) return;
  const [ring, pin, eye, line] = g.children, rp = v.root.position, px = l.x * S3, pz = l.y * S3, dx = px - rp.x, dz = pz - rp.z, r = l.r * S3, d = Math.hypot(dx, dz), taut = smooth(clamp((d / r - 0.55) / 0.45, 0, 1));
  if (v.tieBy !== l.by) { v.tieBy = l.by; const by = heroById(l.by), c = lin(by ? skinColor(by.key, by.skin, 1) : '#f4ecd6'); ring.material.color.copy(c); eye.material.color.copy(c); line.material.color.copy(c); }
  ring.position.set(dx, 0.07 - rp.y, dz); ring.scale.set(r, 1, r); ring.material.opacity = 0.2 + 0.22 * taut + 0.05 * Math.sin(t * 5);
  pin.position.set(dx, 0.62 - rp.y, dz); eye.position.set(dx, 0.08 - rp.y, dz); eye.rotation.y = t * 2;
  const hy = 0.95, len = Math.hypot(d, hy - 0.5 + rp.y) || 0.01, w = 0.012 + 0.012 * taut;
  line.position.set(dx / 2, (hy + 0.5 - rp.y) / 2, dz / 2); line.lookAt(_tv.set(rp.x, rp.y + hy, rp.z)); line.scale.set(w, w, len); line.material.opacity = 0.35 + 0.55 * taut;
}
/* Vance. The brew in his cannon's glass stands as high as his Pressure (fill: VN_GLASS of it when there is none), and his boiler shakes
   the harder for it (v.vnP: animHero). Its two pipes smoke, the more the more is in it, and blow steam while it vents. A full gauge:
   sparks out of the pipes, the cannon's mouths alight, and the swirl under his feet in its colour (returned). At anchor: a mark on the
   ground under him that closes as his time there runs out (it has a body, to be seen on any ground), and a ring as far as his
   shells reach. */
const VN_GLASS = 0.05;
/* a sign cut out round, with its rim, kept as a small picture of its own. The sheet they are cut from is large: to go to it in the middle of a fight costs a stumble (it is unpacked
   anew whenever the browser has let go of it), so the ones a match may want are cut under the sheet it begins under (signsWarm). */
const DISC = new Map(), DISC_S = 72;
function signDisc(n, ult) {
  const id = n * 2 + (ult ? 1 : 0); let c = DISC.get(id); if (c) return c; c = document.createElement('canvas'); c.width = c.height = DISC_S; const g = c.getContext('2d'), m = DISC_S / 2, r = m / 1.16, w = PICS.im.width / PICS.c;
  g.beginPath(); g.arc(m, m, r, 0, TAU); g.save(); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(PICS.im, n % PICS.c * w, (n / PICS.c | 0) * w, w, w, m - r, m - r, r * 2, r * 2); g.restore();
  g.lineWidth = r * 0.26; g.strokeStyle = 'rgba(6,12,14,0.9)'; g.stroke(); g.lineWidth = r * 0.15; g.strokeStyle = ult ? '#ffd76a' : '#8dffb8'; g.stroke(); DISC.set(id, c); return c;
}
function signsWarm() {
  if (!PICS.at || !PICS.im || !G.heroes.some(h => h.def.steal)) return;
  for (const h of G.heroes) for (const s0 of h.def.skills) for (const s of [s0, s0.alt]) { const id = s && !s.keep ? PICS.of.get(s) : null; if (id != null && PICS.at[id] != null) signDisc(PICS.at[id], s.ult); }
}
/* the painted sign of a skill over a hero's head: over a Ravel, for everybody, what he has stolen and not yet cast; over the other side's heroes, for whoever plays a Ravel, what he
   would take from them (faint while they are out of his reach) */
function theftSign(g, u, px, y, us) {
  const T = u.st && !u.st.used ? u.st : null, me = V.me; let s = T ? T.s : null, al = 1; if (!s && me && me.def.steal && !me.dead && u.team !== me.team && u.lastSk) { s = lastOf(u); al = hyp(u.x - me.x, u.y - me.y) - u.r <= ST_RANGE ? 1 : 0.5; } if (!s || !PICS.at || !PICS.im) return;
  const id = PICS.of.get(s), n = id == null ? null : PICS.at[id] != null ? PICS.at[id] : PICS.at[id.replace(/\.2$/, '')]; if (n == null) return;
  const c = signDisc(n, s.ult), r = (T ? 14.5 : 13) * us, cx = px, cy = y - 34 * us, q = r * 1.16, al0 = g.globalAlpha; g.globalAlpha = al0 * al; g.drawImage(c, cx - q, cy - q, q * 2, q * 2); g.globalAlpha = al0;
  if (T) { const k = clamp((T.until - G.t) / ST_T, 0, 1); g.beginPath(); g.arc(cx, cy, r, -HP2 + TAU * k, -HP2 + TAU); g.lineWidth = 2.2 * us; g.strokeStyle = 'rgba(6,12,14,0.85)'; g.stroke(); }       // (what is gone of the time he may hold it)
}
/* Ravel: what he has stolen hangs in the ring at the head of his cane, in its own colour, and goes out as he casts it; and threads of light run off the fingers of his left hand */
function ravelExtras(v, u, t, dt) {
  const T = u.st && !u.st.used ? u.st : null, W = v.b.wpnR; if (W && (T || v.stG)) {
    let g = v.stG; if (!g) { g = v.stG = new THREE.Group(); g.position.set(0, 1.09, 0); g.a = halo('#ffffff', 0.7, 0.95); g.b = halo('#ffffff', 0.26, 1); g.c = new THREE.Mesh(FG.oct, fxMat('#ffffff', 0.9)); g.add(g.a, g.b, g.c); W.add(g); g.k = 0; }
    if (T && g.of !== T) { g.of = T; g.k = 0; g.a.material.color.copy(lin(T.s.c)); g.c.material.color.copy(lin(lite(T.s.c, 0.35))); }
    g.k = clamp(g.k + (T ? dt * 3 : -dt * 6), 0, 1); g.visible = g.k > 0.01; const s = g.k * (1 + 0.08 * Math.sin(t * 6)), low = T && T.until - G.t < 6 ? 0.55 + 0.45 * Math.sin(t * 12) : 1; g.a.scale.setScalar(0.85 * s); g.b.scale.setScalar(0.3 * s); g.a.material.opacity = 0.95 * low; g.c.scale.setScalar(0.075 * s + 0.001); g.c.rotation.set(t * 1.3, t * 2, 0);
    if (T && v.root.visible && nearCam(u.x, u.y, 60) && Math.random() < dt * 14) { W.localToWorld(_ov.set((Math.random() - .5) * 0.2, 1.09 + (Math.random() - .5) * 0.2, 0)); FX.add.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.4, 0.3, (Math.random() - .5) * 0.4, 0.6, 0.1, 0.02, T.s.c, 0.9, 0, 0.4); }
  }
  if (!v.root.visible || !nearCam(u.x, u.y, 60) || !v.b.handL) return;
  if (Math.random() < dt * (u.moving ? 12 : 7)) { v.b.handL.localToWorld(_ov.set((Math.random() - .5) * 0.08, -0.1, (Math.random() - .5) * 0.08)); FX.add.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.15, -0.55 - Math.random() * 0.3, (Math.random() - .5) * 0.15, 0.55, 0.05, 0.015, Math.random() < 0.3 ? '#f0ffdc' : u.look.thread || '#8dffb8', 0.95, 0, 0.2); }
}
function sableExtras(v, u, t, dt) {       // Sable: which of her hawks are with her (flockStep draws them): not one that is out on patrol, in her screen, in the spiral or on its way back from a dive
  const F = u.pv && u.pv.hk, S = u.pv && u.pv.sk, ry = u.pv && u.pv.ry > G.t, W = v.hkV || (v.hkV = [1, 1, 1, 0, 0, 0]), up = S && (!S.fell || G.t < S.fell + SRK_FALL + 0.25);
  for (let i = 0; i < 6; i++) { const k = F && F[i]; W[i] = i >= HK_N && !ry ? 0 : k ? !up && !hawkOut(k) && !hawkHeld(k) && k.at <= G.t : i < HK_N; }
  if (!nearCam(u.x, u.y, 100) || !v.root.visible || !v.b.foreL) return;
  if (Math.random() < dt * (u.moving ? 5 : 2.5)) { v.b.foreL.localToWorld(_ov.set((Math.random() - .5) * 0.14, -0.08 - Math.random() * 0.18, 0.05)); FX.add.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.3, 0.35 + Math.random() * 0.3, (Math.random() - .5) * 0.3, 0.6, 0.07, 0.01, Math.random() < 0.3 ? '#ffffff' : u.look.lens || '#6fe6ec', 0.9, 0, 0.5); }       // (aether leaking from the gauntlet's tubes)
}
/* Aether Lock on somebody: a sight on the ground under them, closing as it runs out, and a small one over their head for whoever's hawks are after them */
function lockMark(v, u, on, t) {
  const g = lazyFx(v, 'alG', () => { const h = unitById(u.al.by), c = (h && h.look && h.look.lens) || '#6fe6ec', q = new THREE.Group(); q.a = new THREE.Mesh(FG.plane, fxMat(c, 0.8, { map: GX.tex.mark })); q.b = new THREE.Mesh(FG.ringThin, fxMat(c, 0.8)); q.a.position.y = 0.062; q.b.position.y = 0.066; q.add(q.a); q.add(q.b); return q; });
  g.visible = on; if (!on) return; const r = u.r * S3 * 1.35 + 0.18, k = Math.min(1, (u.al.until - G.t) / 0.6); g.position.y = -v.root.position.y; g.a.scale.set(r * 2.5, 1, r * 2.5); g.a.rotation.y = t * 1.3; g.a.material.opacity = (0.62 + 0.18 * Math.sin(t * 7)) * k; g.b.scale.set(r * 1.05, 1, r * 1.05); g.b.material.opacity = 0.85 * k;
}
function nerithExtras(v, u, t, dt) {       // Nerith: motes shed from the hem of her bell and from the ends of her ribbons, and a faint pool of her light on the ground under her
  const m = lazyFx(v, 'nrP', () => { const q = new THREE.Mesh(FG.plane, fxMat(u.look.glow || '#7fe9ff', 0.3, { map: GX.tex.glow })); q.scale.set(2.6, 1, 2.6); return q; }); m.position.y = 0.055 - v.root.position.y; m.material.opacity = 0.2 + 0.06 * Math.sin(t * 2.2 + v.seed);
  if (!nearCam(u.x, u.y, 100)) return; const L = u.look;
  if (Math.random() < dt * (4 + (u.moving ? 5 : 0))) { const a = Math.random() * TAU; if (Math.random() < 0.5) v.b.bell.localToWorld(_ov.set(Math.cos(a) * 0.48, -0.1, Math.sin(a) * 0.48)); else v.b.hips.localToWorld(_ov.set(Math.cos(a) * 0.4, -0.6, Math.sin(a) * 0.4)); FX.add.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.25, 0.22 + Math.random() * 0.3, (Math.random() - .5) * 0.25, 1.1, 0.085, 0.03, Math.random() < 0.3 ? (L.bell2 || '#ff8fd8') : L.glow, 0.85, -0.05, 0.4); }
}
function zarekExtras(v, u, t, dt) {       // Zarek: sparks off his hands now and then (more as he runs), once in a while a crack of lightning off one; and while his darts wheel round him for a skill, arcs leaping between them and from his hands to them
  if (!nearCam(u.x, u.y, 100)) return; const L = u.look, b1 = L.bolt || '#7fe6ff', b2 = L.bolt2 || '#ffd25a', B = v.b, hb = () => Math.random() < 0.5 || !B.sparkL ? B.spark : B.sparkL;
  if (Math.random() < dt * (3 + (u.moving ? 3 : 0))) { hb().getWorldPosition(_ov); FX.add.emit(_ov.x + (Math.random() - .5) * 0.12, _ov.y + (Math.random() - .5) * 0.15, _ov.z + (Math.random() - .5) * 0.12, (Math.random() - .5) * 0.6, 0.3 + Math.random() * 0.5, (Math.random() - .5) * 0.6, 0.35, 0.06, 0.01, Math.random() < 0.4 ? '#ffffff' : b1, 0.95, 0, 1); }
  if (Math.random() < dt * 0.9 && FX.list.length < 140) { hb().getWorldPosition(_ov); const q = Math.random() * TAU, d = 0.2 + Math.random() * 0.25; bolt3(_ov.x, _ov.y, _ov.z, _ov.x + Math.cos(q) * d, _ov.y - 0.1 - Math.random() * 0.3, _ov.z + Math.sin(q) * d, Math.random() < 0.5 ? b1 : b2, 0.016, 0.08, 0.3, 3); }
  if (B.zring && B.zring.visible && FX.list.length < 160 && Math.random() < dt * 26) {
    const i = Math.random() * 4 | 0, a = B['zr' + i], c = Math.random() < 0.35 ? B['zr' + ((i + 1) % 4)] : hb();
    a.localToWorld(_ov.set(0, 0.25, 0)); c.getWorldPosition(_ov2); bolt3(_ov.x, _ov.y, _ov.z, _ov2.x, _ov2.y, _ov2.z, Math.random() < 0.6 ? b1 : b2, 0.022, 0.16, 0.12, 5);
  }
}
function lyraExtras(v, u, t, dt) {       // Lyra: flakes of snow shed from the snowflake in her staff, drifting down; more as she runs
  if (!nearCam(u.x, u.y, 100) || Math.random() > dt * (3 + (u.moving ? 3 : 0))) return;
  v.b.flake.localToWorld(_ov.set((Math.random() - .5) * 0.3, (Math.random() - .5) * 0.3, 0)); const c = skinColor(u.key, u.skin, 0);
  if (Math.random() < 0.5) FX.alpha.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.3, -0.35, (Math.random() - .5) * 0.3, 1.6, 0.06, 0.05, '#f4fbff', 0.9, 0, 0.5);
  else FX.add.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.3, -0.2, (Math.random() - .5) * 0.3, 1.0, 0.07, 0.01, c, 0.9, 0, 0.5);
}
function kaelaExtras(v, u, t, dt) {       // Kaela: embers drifting off her blade now and then; in Bloodrage the whole length of it burns
  const rg = hasBuff(u, 'rage'), c = skinColor(u.key, u.skin, rg ? 2 : 0), W = v.b.wpnR, n = rg ? 34 : 2.5 + (u.moving ? 2 : 0);
  if (!nearCam(u.x, u.y, 100)) return;
  for (let k = 0; k < 3 && Math.random() < dt * n / (k + 1); k++) { W.localToWorld(_ov.set((Math.random() - .5) * 0.1, 0.35 + Math.random() * 1.1, 0)); const hot = Math.random() < 0.3;
    if (rg) FX.alpha.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.4, 0.9 + Math.random() * 0.8, (Math.random() - .5) * 0.4, 0.35, 0.2 + Math.random() * 0.12, 0.05, hot ? lite(c, 0.6) : c, 0.85, -0.3, 1.4);
    else FX.add.emit(_ov.x, _ov.y, _ov.z, (Math.random() - .5) * 0.3, 0.5 + Math.random() * 0.5, (Math.random() - .5) * 0.3, 0.7, 0.07, 0.01, hot ? '#fff0c0' : c, 0.9, -0.1, 0.8); }
}
function kiriExtras(v, u, t, dt, ux, uz) {       // Kiri: as the Mage, sparks of her light drifting up about her (more as she runs); as the Assassin, shadow coming off her like smoke and embers off her blades
  const L = u.look, mv = u.moving ? 1 : 0;
  if (!u.form) { if (Math.random() < dt * (4 + 4 * mv)) { const a = Math.random() * TAU, d = 0.3 + Math.random() * 0.5; FX.add.emit(ux + Math.cos(a) * d, 0.5 + Math.random() * 1.3, uz + Math.sin(a) * d, 0, 0.35 + Math.random() * 0.3, 0, 0.9, 0.08, 0.02, Math.random() < 0.35 ? (L.bfly2 || '#9fdcff') : (L.heron || '#b48cff'), 0.8, -0.05, 0.2); } return; }
  if (Math.random() < dt * (7 + 6 * mv)) FX.alpha.emit(ux + (Math.random() - .5) * 0.5, 0.6 + Math.random() * 1.0, uz + (Math.random() - .5) * 0.5, 0, 0.5 + Math.random() * 0.4, 0, 0.8, 0.2, 0.4, '#1d1028', 0.45, -0.1, 1);
  for (const n of ['handL', 'handR']) if (Math.random() < dt * 6) { v.b[n].getWorldPosition(_ov); FX.add.emit(_ov.x + (Math.random() - .5) * 0.3, _ov.y - Math.random() * 0.3, _ov.z + (Math.random() - .5) * 0.3, 0, 0.5, 0, 0.5, 0.07, 0.02, Math.random() < 0.3 ? '#ffffff' : (L.tiger || '#e052ff'), 0.9, -0.1, 0.4); }
}
function golgothExtras(v, u, t, dt, ux, uz) {       // Golgoth: spores going up off the caps on his back all the time (more as he moves, near his pods, and most in the shudder he gives standing about), and their light brighter near his pods (animHero: v.gnear)
  v.gnear = !u.dead && !!(u.pv && u.pv.near);
  if (u.dead || !v.root.visible || !nearCam(u.x, u.y, 100)) return;
  const L = u.look || {}, sp = L.spore || '#9dff5a', cp = L.cap || L.glow || sp, rnd = Math.random, rate = 4 + (u.moving ? 3 : 0) + (v.gnear ? 7 : 0) + 22 * (v.gsI || 0);
  if (rnd() < dt * rate) { if (v.b.gvent && rnd() < 0.45) { v.b.gvent.getWorldPosition(_ov); _ov.x += (rnd() - .5) * 0.08; _ov.z += (rnd() - .5) * 0.08; } else v.b.spine.localToWorld(_ov.set((rnd() - .5) * 0.7, 0.78 + rnd() * 0.16, 0.05 - rnd() * 0.45));       // (nearly half of them up out of the hollow stump on his back)
    FX.add.emit(_ov.x, _ov.y, _ov.z, (rnd() - .5) * 0.35, 0.45 + rnd() * 0.6, (rnd() - .5) * 0.35, 1.3 + rnd() * 0.6, 0.1, 0.03, rnd() < 0.3 ? cp : sp, 0.85, -0.08, 0.4); }
  if (rnd() < dt * rate * 0.25) { if (v.b.gvent) v.b.gvent.getWorldPosition(_ov); else v.b.spine.localToWorld(_ov.set((rnd() - .5) * 0.5, 0.7, -0.2)); FX.alpha.emit(_ov.x, _ov.y, _ov.z, 0, 0.35, 0, 1.4, 0.18, 0.45, '#5f7a3a', 0.22, -0.05, 0.5); }
}
function vanceExtras(v, u, t, dt, ux, uz) {
  const B = v.b, c0 = skinColor(u.key, u.skin, 0), pr = clamp((u.pv.pr || 0) / PR_MAX, 0, 1), full = pr >= 1, vent = !!hasBuff(u, 'vent');
  v.vnP = v.vnP == null ? pr : v.vnP + (pr - v.vnP) * Math.min(1, dt * 7);
  if (B.fill) B.fill.scale.z = VN_GLASS + (1 - VN_GLASS) * v.vnP;
  if (nearCam(u.x, u.y, 100)) {
    const rate = vent ? 24 : 2.5 + 12 * pr * pr + (full ? 8 : 0), sm = u.look.smoke || '#8a8580', rnd = Math.random, bx = -(u.vx || 0) * S3 * 0.25, bz = -(u.vy || 0) * S3 * 0.25;
    for (let i = 0; i < 2; i++) { const pb = B['pipe' + i]; if (!pb || rnd() >= dt * rate) continue; pb.getWorldPosition(_ov);
      if (vent) FX.alpha.emit(_ov.x, _ov.y, _ov.z, (rnd() - .5) * 0.5 + bx, 1.6 + rnd() * 1.2, (rnd() - .5) * 0.5 + bz, 0.6 + rnd() * 0.3, 0.1, 0.5, '#eeeae2', 0.4, -0.4, 1.2);
      else FX.alpha.emit(_ov.x, _ov.y, _ov.z, (rnd() - .5) * 0.25 + bx, 0.5 + rnd() * 0.5 + pr * 0.6, (rnd() - .5) * 0.25 + bz, 0.9 + rnd() * 0.5, 0.08, 0.28 + 0.24 * pr, sm, 0.3 + 0.2 * pr, -0.25, 0.7);
      if (full && rnd() < 0.5) FX.add.emit(_ov.x, _ov.y, _ov.z, (rnd() - .5) * 1.4, 1.2 + rnd() * 1.4, (rnd() - .5) * 1.4, 0.4, 0.09, 0.02, rnd() < 0.3 ? '#ffffff' : c0, 1, 3.5, 0.6); }
  }
  if (full || v.vnH) { let h = v.vnH; if (!h) { h = v.vnH = halo(c0, 0.5, 0.9); h.position.set(0, 0.04, 0.99); B.wpnR.add(h); } h.visible = full; if (full) h.scale.setScalar(0.4 + 0.1 * Math.sin(t * 13)); }
  const S = u.siege;
  if (S || v.vnR) {
    const g = lazyFx(v, 'vnR', () => { const q = new THREE.Group(), a = new THREE.Mesh(FG.ringThin, fxMat(c0, 0.2)), b = new THREE.Mesh(FG.ring, fxMat(c0, 0.5, { blending: THREE.NormalBlending })), d = new THREE.Mesh(FG.plane, fxMat(c0, 0.4, { map: GX.tex.mark, blending: THREE.NormalBlending })); for (const m of [a, b, d]) { m.renderOrder = 3; q.add(m); } return q; });
    g.visible = !!S;
    if (S) { const [a, b, d] = g.children, r = (u.range + 30) * S3, y = 0.06 - v.root.position.y, k = clamp((S.until - G.t) / SG_T, 0, 1), set = G.t >= S.set, s = 0.62 + 0.5 * k;
      a.position.y = y; a.scale.set(r, 1, r); a.material.opacity = set ? 0.2 + 0.05 * Math.sin(t * 3) : 0.08;
      b.position.y = y + 0.004; b.scale.set(s, 1, s); b.rotation.y = t * 0.8; b.material.opacity = set ? 0.72 + 0.14 * Math.sin(t * 5) : 0.3;
      d.position.y = y + 0.002; d.scale.set(2.5, 1, 2.5); d.rotation.y = -t * 0.5; d.material.opacity = set ? 0.6 : 0.2; }
  }
  return full ? c0 : null;
}
/* Odile. On her knees (Anneal): slow rings close on her and light rises round her. A keen edge: her blade is alight, and sheds sparks.
   Quicksilver: an afterimage behind her every few paces, bright flecks off her, and the swirl under her feet in its colour (returned). */
function odileExtras(v, u, t, dt, ux, uz) {
  const c1 = skinColor(u.key, u.skin, 1), c2 = skinColor(u.key, u.skin, 2), c0 = skinColor(u.key, u.skin, 0); let aura = null;
  if (u.med) {
    v.anT = (v.anT || 0) - dt; if (v.anT <= 0) { v.anT = 0.5; ring3(ux, uz, 1.5, 0.35, 0.5, c1, 0.5, true); }
    if (Math.random() < dt * 22) { const a = Math.random() * TAU, d = 0.25 + Math.random() * 0.75; FX.add.emit(ux + Math.cos(a) * d, 0.05, uz + Math.sin(a) * d, 0, 1.3 + Math.random() * 0.9, 0, 0.9, 0.13, 0.02, Math.random() < 0.4 ? '#ffffff' : c1, 0.9, 0, 0); }
    aura = c1;
  }
  const ke = hasBuff(u, 'keen');
  if (ke || v.keenH) { let h = v.keenH; if (!h) { h = v.keenH = new THREE.Group(); for (const y of [0.35, 0.72, 1.08]) { const q = halo(c0, 0.5, 0.85); q.position.set(0, y, 0); h.add(q); } v.b.wpnR.add(h); }
    h.visible = !!ke; if (ke) { const s = (0.8 + 0.2 * Math.sin(t * 11)) * Math.min(1, ke.t / 0.4); for (const q of h.children) { q.scale.setScalar(0.5 * s); q.material.color.copy(lin(c0)); }
      if (Math.random() < dt * 16) { v.b.wpnR.getWorldPosition(_ov); FX.add.emit(_ov.x + (Math.random() - .5) * 0.3, _ov.y + 0.2 + Math.random() * 0.8, _ov.z + (Math.random() - .5) * 0.3, (Math.random() - .5) * 0.8, 0.6, (Math.random() - .5) * 0.8, 0.4, 0.11, 0.02, Math.random() < 0.5 ? '#ffffff' : c0, 0.95, 1.5, 0.8); } } }
  const qk = hasBuff(u, 'quick');
  if (qk) {
    aura = c2; v.qkT = (v.qkT || 0) - dt;
    if (u.moving && v.qkT <= 0) { v.qkT = 0.085; ghost3(v, c2, 0.3, 0.3); }
    if (Math.random() < dt * (u.moving ? 34 : 12)) FX.add.emit(ux + (Math.random() - .5) * 0.6, 0.15 + Math.random() * 1.5, uz + (Math.random() - .5) * 0.6, -(u.vx || 0) * S3 * 0.35, 0.2, -(u.vy || 0) * S3 * 0.35, 0.4, 0.12, 0.02, Math.random() < 0.45 ? '#ffffff' : c2, 0.9, 0, 0.4);
  }
  return aura;
}
const _ov = new THREE.Vector3(), _ov2 = new THREE.Vector3();
/* How large a hero stands. The Ironwill Totem makes its bearer a third again as tall for as long as it works (he swells with a
   little bounce and settles back when it ends), so nobody can miss that it is on. Looks only: reach and hit size stay as they were. */
const TOTEM_BIG = 1.34, SOV_BIG = 1.1;
function heroSize(v, u, dt, cut) {
  const want = !u.dead && immuneOf(u) ? TOTEM_BIG : !u.dead && u.form && u.kind === 'hero' && (u.def.forms.sov || u.def.forms.beast) ? SOV_BIG : 1; let b = v.big || 1;       // (and Halvar stands a little taller with the Sovereign out)
  if (cut) { b = want; v.bigV = 0; }
  else if (b !== want || v.bigV) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; let w = v.bigV || 0; for (let i = 0; i < n; i++) { w += ((want - b) * 150 - w * 13) * h; b += w * h; } if (Math.abs(want - b) < 0.002 && Math.abs(w) < 0.02) { b = want; w = 0; } v.bigV = w; }
  if (b !== v.big) { v.big = b; v.o.scale.setScalar(v.sc * b); v.ring.scale.set(0.58 * (0.4 + 0.6 * b), 1, 0.58 * (0.4 + 0.6 * b)); v.top = v.top0 * (0.12 + 0.88 * b); }
  return b;
}
const ATK_STR = 2.4;       // a hero that has not attacked for this long (or, if its attacks come slower than that, for most of two of them) starts its string of attacks over
function syncViews(t, dt) {
  const tick = ++V.tick, st = _st, low = V.q === 0, cut = V.cut; V.cut = false;
  for (const u of G.units) {
    if (u.kind === 'turret' || u.kind === 'crystal') continue;
    let v = V.views.get(u.id); if (!v) { v = makeView(u); V.views.set(u.id, v); }
    v.tick = tick; v.u = u;
    const hero = u.kind === 'hero' || u.kind === 'clone';
    if (hero) { if (u.dead) v.deadT += dt; else if (v.deadT > 0) { v.deadT = 0; v.mat.opacity = 1; v.mat.transparent = false; v.b.body.rotation.x = 0; v.b.body.position.y = 0; v.face = null; } }
    const show = seen(u) && u.away !== true && nearCam(u.x, u.y, 500) && !(hero && u.dead && (v.deadT > 2.3 || (u.fk && u.bornT == null)));       // (a fallen hero that no wave has called yet: nowhere to be seen)
          // (away: Odile in the glass, where only her cuts are seen)
    v.root.visible = show; if (!show) { v.lastAtk = u.atkAnim; if (hero && u.camo && !u.dead && !seen(u) && nearCam(u.x, u.y, 200)) camoHint(v, u, dt); continue; }
    if (u.sear && !u.dead) searExtras(v, u, dt);
    let px = u.x, py = u.y; const mine = AH.on && u === V.me && !V.replay;       // this player's own hero in a networked match: drawn where it is about to be (see netAhead)
    if (mine) { px = AH.x; py = AH.y; }
    if (G.net) { if (v.sx == null || cut || Math.abs(px - v.sx) + Math.abs(py - v.sy) > 260) { v.sx = px; v.sy = py; } else { const k = Math.min(1, dt * 28); v.sx += (px - v.sx) * k; v.sy += (py - v.sy) * k; } px = v.sx; py = v.sy; }       // a networked match is stepped thirty times a second whatever the screen does: the figures glide between the steps
    { const zz = (u.z || 0) * S3; v.root.position.set(px * S3, zz, py * S3); if (zz || v.zz) { v.zz = zz; v.blob.position.y = 0.04 - zz; if (v.ring) v.ring.position.y = 0.05 - zz; } }       // its ring and its shadow stay on the ground under it
    if (V.turn && u === V.me && !V.replay) { const T = V.turn; if (T.go == null && v.castN !== u.castN) T.go = t; if (u.dead || cut || (T.go == null ? performance.now() - T.t > 1200 : t - T.go > (u.moving ? TURN_RUN : TURN_HOLD))) V.turn = null; }       // the way of a cast of its own is kept for the length of its movement: without this a hero with an enemy in reach is turned to him again before the cast has been seen
    const tf = HP2 - (V.turn && V.turn.go != null && u === V.me && !u.dash ? V.turn.ang : mine && AH.aim != null ? AH.aim : mine && v.preA ? v.preA.ang : mine && AH.moving ? AH.face : u.face); v.face = v.face == null || cut ? tf : angLerp(v.face, tf, Math.min(1, dt * 15)); v.o.rotation.y = v.face;       // (the player's own hero in a networked match: turned at once to where a cast of its own that is waiting its turn is aimed, or to where it is walking)
    { const kn = u.km && u.km.until > G.t ? u.km.n : 0; if (kn || v.kmG) kmSync(v, u, kn, t); }
    { const mk = !!u.mm && u.mm.until > G.t && !u.dead, sp = !!u.gs && u.gs.until > G.t && !u.dead; if (mk || sp || v.mmG) mmSync(v, u, mk, sp, t); }       // Caelen's mark and his spikes
    { const lk = !!u.al && u.al.until > G.t && !u.dead; if (lk || v.alG) lockMark(v, u, lk, t); }       // Sable's lock on it
    { const pk = !!u.pm && u.pm.until > G.t && !u.dead; if (pk || v.pmG) hanaMark(v, u, pk, t, dt); }       // Hana's mark on it
    if (u.buffs.length || v.stG) { const live = !u.dead, st = live && !!hasBuff(u, 'stasis'), tf = live && !!hasBuff(u, 'timeflow'), ch = live && !!hasBuff(u, 'chrono'); if (st || tf || ch || v.stG) sariSync(v, u, st, tf, ch, t, dt); }       // Sari's time on it
    { const sn = u.sg && !u.dead ? u.sg.n : 0; if (sn || v.sgG) sgSync(v, u, sn, t); }
    if (u.atkAnim > v.lastAtk + 0.25 && !cut) { if (v.preA) v.preA = null; else swingOn(v, u, t, u.windup || 0.26); }       // (begun already, at the press: it goes on from where it was held)
    else if (mine && !cut) netFeelAtk(v, u, t); else if (v.preA) v.preA = null;       // (v.av: which of the three motions of this hero's string the attack is; the first again when it has not attacked for a while)
    v.lastAtk = u.atkAnim; v.clipT += dt; if (v.preA) v.clipT = Math.min(v.clipT, v.clipDur * 0.38);
    st.moving = (u.moving || (mine && AH.moving)) && !u.dead; st.speed = Math.max(1.4, u.ms * S3); st.atk = v.clipT < v.clipDur ? v.clipT / v.clipDur : -1;
    v.blob.visible = low && !(hero && u.dead);
    if (hero) {
      if (u.def.forms && v.form !== u.form) applyForm(v, u.form);
      if (cut) { v.castN = u.castN; v.preC = null; v.rcK = 0; v.arrT = 0; if (v.cq) v.cq.on = false; v.lx = u.x; v.ly = u.y; }       // the picture jumped: no cast, no arrival, no cloth is carried across
      heroSize(v, u, dt, cut);
      if (mine && !cut) netFeelCast(v, u, dt);
      if (v.castN !== u.castN) { v.castN = u.castN; const ci = u.castI > 3 ? u.castI - 1 : u.castI, held = v.preC && v.preC.ci === ci && v.clip; if (u.castI !== 3) { v.preC = null; if (!held) startClip(v, ci); } }       // 4..6 are second casts: clips 3..5
      if ((u.dash || u.leap) && !u.dead) { v.gT -= dt; if (v.gT <= 0) { v.gT = 0.07; const gc = skinColor(u.key, u.skin, v.clipI || 0); ghost3(v, gc, 0.32, 0.28); trail3(v.lx * S3, v.ly * S3, u.x * S3, u.y * S3, 0.75, 0.45, gc, 0.1 + (u.z || 0) * S3, 0.55); if (MOTIF[u.key]) { const M = { mot: MOTIF[u.key] }, n = V.q === 0 ? 2 : 4, rc = richOf(u, gc); for (let i = 0; i < n; i++) { const q = i / n; motifTrail(M, lerp(u.x, v.lx, q) * S3, 0.35 + Math.random() * 0.9 + (u.z || 0) * S3, lerp(u.y, v.ly, q) * S3, rc); } } v.lx = u.x; v.ly = u.y; } } else { v.gT = 0; v.lx = u.x; v.ly = u.y; }
      v.kn = (v.kn || 0) + ((u.med ? 1 : 0) - (v.kn || 0)) * Math.min(1, dt * 9); st.kneel = v.kn > 0.003 ? v.kn : 0;
      { const sg = u.siege && !u.dead && !u.leap ? 1 : 0; v.sg = cut ? sg : (v.sg || 0) + (sg - (v.sg || 0)) * Math.min(1, dt * 8); st.siege = v.sg > 0.003 ? v.sg : 0; }       // (Vance at anchor; not in the air on a leap of his own, which he takes the braces with him on)
      st.cast = u.castAnim > 0 ? Math.min(1, u.castAnim / 0.3) : 0; st.dash = !!u.dash; st.leap = !!u.leap; st.spin = !!hasBuff(u, 'whirl') || (u.def.paper && !!hasBuff(u, 'pstorm')); st.stun = u.stunT > 0 || u.reviveT > 0; st.air = u.air && !u.dead ? clamp(u.air.t / u.air.dur, 0.001, 1) : 0; st.recall = u.recallT > 0 ? Math.max(0.001, 1 - u.recallT / 6) : 0; st.dead = u.dead ? v.deadT : 0;
      if (v.rcK > 0.9 && !st.recall && !u.dead && hyp(u.x - v.rcX, u.y - v.rcY) > 400) v.arrT = 0.001;       // the recall went through: play the setting-down at the fountain
      v.rcK = st.recall; if (st.recall) { v.rcX = u.x; v.rcY = u.y; } if (v.arrT > 0) { v.arrT += dt / 0.6; if (v.arrT >= 1) v.arrT = 0; } st.arrive = v.arrT || 0;
      st.busy = t - (v.avT == null ? -9 : v.avT) < Math.max(1.2, 1.25 / (u.asp || 1)) || G.t - u.lastDmgT < 1.5;       // still in its fight: its next blow may be on its way, or it has just been struck
      animHero(v, st, t, dt);
      if (v.style === 'rifle' || v.style === 'falcon') { if (st.atk >= 0.6 && v.a0 >= 0 && v.a0 < 0.6 && !cut) rifleFlash(v, u); v.a0 = st.atk; }
      if (v.style === 'cannon') { if (st.atk >= 0.6 && v.a0 >= 0 && v.a0 < 0.6 && !cut) cannonFlash(v, u); v.a0 = st.atk; }
      if (v.style === 'long') { if (st.atk >= 0.42 && v.a0 >= 0 && v.a0 < 0.42 && !cut) { const sw = 0.3 * v.clipDur + 0.03, kn = !!hasBuff(u, 'keen'); bladeTrail(v, skinColor(u.key, u.skin, 0), sw, 0.2, { op: kn ? 0.6 : 0.42 }); bladeTrail(v, '#ffffff', sw, 0.12, { y0: kn ? 1.1 : 1.24, op: kn ? 0.7 : 0.45 }); } v.a0 = st.atk; }       // the path of her blade through each cut (and of its keen edge, when it has one)
      if (v.style === 'glaive') { if (st.atk >= 0.44 && v.a0 >= 0 && v.a0 < 0.44 && !cut) glaiveArc(v, u); v.a0 = st.atk; }       // the path of his blade through each cut
      if (v.style === 'hurl') { if (st.atk >= 0.6 && v.a0 >= 0 && v.a0 < 0.6 && !cut) slash3(u.x * S3 + Math.cos(u.face) * 0.25, u.y * S3 + Math.sin(u.face) * 0.25, u.face, 0.62, 1.05, 0.15, u.look.glow || u.look.trim, 1.25, { thin: 1, op: 0.5, edge: 0.7 }); v.a0 = st.atk; }       // the sweep of the throwing arm as the leaf leaves it
      { const im = !u.dead && immuneOf(u); if (im && im.shell && !(u.flash > 0)) { v.mat.emissive.copy(lin(im.shell)).multiplyScalar(0.16 + 0.05 * Math.sin(t * 6)); v.glow = 1; } else if (u.flash > 0 && !u.dead) { v.mat.emissive.setScalar(0.13); v.glow = 1; } else if (!u.dead && u.buffs.length && hasBuff(u, 'stasis')) { v.mat.emissive.copy(lin(STASIS_C)).multiplyScalar(0.2 + 0.04 * Math.sin(t * 2)); v.glow = 1; } else if (v.lan && !u.dead) { v.mat.emissive.copy(lin(u.look.glow)).multiplyScalar(0.4 + 0.1 * Math.sin(t * 7 + v.seed)); v.glow = 1; } else if (v.form && v.b.sov && !u.dead) { v.mat.emissive.copy(lin(u.look.glow)).multiplyScalar(0.1 + 0.03 * Math.sin(t * 5)); v.glow = 1; } else if (v.glow !== 0) { v.mat.emissive.setScalar(0); v.glow = 0; } }
      { const quick = v.style === 'reap' || SKINS[u.key][u.skin].fx === 'C', f0 = quick ? 0.55 : 1.7, fd = quick ? 0.25 : 0.6, fading = u.dead && v.deadT > f0;
        const want = !u.dead && u.camo ? CAMO_OP : !u.dead && u.bush >= 0 ? BUSH_OP : 1; let bk = v.bk == null || cut ? want : v.bk; if (bk !== want) { bk += (want - bk) * Math.min(1, dt * 10); if (Math.abs(bk - want) < 0.012) bk = want; } v.bk = bk;       // in tall grass he goes see-through; the grass is left alone
        const gh = bk < 0.995; if (!!v.gh !== gh) heroBush(v, gh);
        const op = (fading ? clamp(1 - (v.deadT - f0) / fd, 0, 1) : 1) * bk * (v.lan ? LAN_OP : 1), tr = op < 0.999; if (v.mat.transparent !== tr) v.mat.transparent = tr; v.mat.opacity = op;
        if (fading && quick && v.deadT > f0 + fd) v.o.visible = false; else if (!v.o.visible) v.o.visible = true; }       // the Eclipse skin is gone by the time its eclipse bursts
      v.ring.visible = !u.dead;
      if (st.moving && !v.hover && !u.leap && Math.random() < dt * 7) FX.alpha.emit(u.x * S3 + (Math.random() - .5) * 0.3, 0.06, u.y * S3 + (Math.random() - .5) * 0.3, 0, 0.35, 0, 0.45, 0.14, 0.4, '#d8cfb4', 0.3, -0.2, 1);
      if (!u.dead) heroExtras(v, u, t, dt); else { if (v.bnG) v.bnG.visible = false; if (v.flG) v.flG.visible = false; if (v.wg) { v.wg.g.visible = false; v.wgAge = -1; } if (v.auraM) v.auraM.visible = false; if (v.tw) v.tw.visible = false; if (v.bub) v.bub.visible = false; if (v.rc) v.rc.visible = false; if (v.rt) v.rt.visible = false; if (v.ecl) v.ecl.visible = false; if (v.cmt) v.cmt.visible = false; if (v.shd) v.shd.visible = false; if (v.hollowM) v.hollowM.visible = false; if (v.tieG) v.tieG.visible = false; if (v.nightM) v.nightM.visible = false; if (v.aeG) v.aeG.visible = false; if (v.vnR) v.vnR.visible = false; if (v.vnH) v.vnH.visible = false; if (v.sovG) v.sovG.visible = false; if (v.vnP) { v.vnP = 0; if (v.b.fill) v.b.fill.scale.z = VN_GLASS; } }
    } else {
      animUnit(v, u, st, t, dt); if (u.tk != null && u.kind === 'monster') turtleExtras(v, u, t, dt);
      const ak = u.air ? Math.sin(Math.min(1, u.air.t / u.air.dur) * Math.PI) * (u.air.lift ? 0.3 : 1) : 0; if (ak || v.airK) { v.airK = ak; v.o.rotation.x = -0.7 * ak; v.o.rotation.z = (v.seed > 3 ? 0.4 : -0.4) * ak; }       // thrown into the air, it tumbles
    }
  }
  for (const [id, v] of V.views) if (v.tick !== tick) {       // gone from the sim: brief collapse, then remove
    if (V.replay) { v.root.visible = false; continue; }       // not in the recording: kept, out of sight, for when the live game is shown again
    v.goneT = (v.goneT || 0) + dt; const k = v.goneT / 0.38;
    if (k >= 1 || v.kind === 'hero' || !v.root.visible) { V.ug.remove(v.root); if (v.mat) v.mat.dispose(); if (v.nr) v.nr.g.dispose(); boneFree(v.o); V.views.delete(id); }
    else { v.o.scale.setScalar(v.sc * (1 - k * 0.55)); v.root.position.y = -k * 0.35; v.o.rotation.x = -k * 0.8; v.blob.visible = false; }
  }
  feetDraw();
  GX.mat.gold.emissiveIntensity = GX.mat.goldGhost.emissiveIntensity = 0.55 + 0.25 * Math.sin(t * 2.6);       // the plating breathes
  for (const s of G.turrets) structSync(s, t, dt); for (const s of G.crystals) structSync(s, t, dt);
}
/* The ring and the shadow under each figure: all the rings are drawn at one go, and all the shadows (what each view keeps of its own only says where). */
const FEET = { ring: null, blob: null };
function feetDraw() {
  if (!FEET.ring) for (const [k, geo, o, ro] of [['ring', FG.ring, { opacity: 0.9 }, 2], ['blob', FG.disc, { map: GX.tex.blob }, 1]]) {
    const m = FEET[k] = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, toneMapped: false }, o)), 160); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (k === 'ring') { m.setColorAt(0, m.material.color); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.renderOrder = ro; m.frustumCulled = false; m.matrixAutoUpdate = false; GX.scene.add(m); }
  let nr = 0, nb = 0; const put = (m, i, r, q) => { const a = m.instanceMatrix.array, o = i * 16; a[o] = q.scale.x; a[o + 5] = 1; a[o + 10] = q.scale.z; a[o + 15] = 1; a[o + 12] = r.x + q.position.x; a[o + 13] = r.y + q.position.y; a[o + 14] = r.z + q.position.z; };
  for (const v of V.views.values()) { if (!v.root.visible) continue; if (v.ring && v.ring.visible && nr < 160) { put(FEET.ring, nr, v.root.position, v.ring); FEET.ring.setColorAt(nr++, v.ring.material.color); } if (v.blob.visible && nb < 160) put(FEET.blob, nb++, v.root.position, v.blob); }
  for (const [m, n] of [[FEET.ring, nr], [FEET.blob, nb]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.updateRange.count = n * 16; m.instanceMatrix.needsUpdate = true; } FEET.ring.instanceColor.needsUpdate = true;
}
function structSync(s, t, dt) {
  let v = V.structs.get(s.id);
  if (!v) { v = unitInstance(s); v.o.position.set(s.x * S3, 0, s.y * S3); V.ug.add(v.o); V.structs.set(s.id, v); }
  const me = V.me, dy = me ? s.y - me.y : 0, big = s.kind === 'crystal';
  _ss.ghost = !!(me && !me.dead && dy > 30 && dy < (big ? 560 : 470) && Math.abs(me.x - s.x) < (big ? 170 : 100) + dy * 0.1);
  _ss.plates = s.plate > 0 ? Math.ceil(s.plate / PLATE_HP - 1e-9) : 0;
  if (_ss.plates && !_ss.ghost && Math.random() < dt * 0.8 && nearCam(s.x, s.y, 0)) { const a = 0.4 + Math.random() * 2.3; glint3(s.x * S3 + Math.cos(a) * 0.56, PLATE_Y[(Math.random() * _ss.plates) | 0] + (Math.random() - .5) * 0.2, s.y * S3 + Math.sin(a) * 0.56, 0.55, 0.5, '#fff6d0'); }       // a glint now and then, on the side the camera sees
  v.u = s; _ss.kind = s.kind; _ss.dead = s.dead; _ss.windT = s.windT; animStructure(v, _ss, t, dt);
}
function viewsClear() {
  for (const v of V.views.values()) { V.ug.remove(v.root); boneFree(v.o); if (v.mat) v.mat.dispose(); if (v.ring) v.ring.material.dispose(); v.root.traverse(x => { if ((x.isMesh && x.material.blending === THREE.AdditiveBlending) || x.userData.own === 1) x.material.dispose(); }); }
  for (const v of V.structs.values()) V.ug.remove(v.o);
  V.views.clear(); V.structs.clear(); fxClear();
}
function fxPing(x, y, c) { ring3(x * S3, y * S3, 0.15, 0.6, 0.45, c || '#8fe0a8', 0.9); ring3(x * S3, y * S3, 0.1, 0.35, 0.3, '#ffffff', 0.7, true); }

/* ---------- ground markers: aim, ranges, target ---------- */
function markersInit() {
  const mk = (geo, hex, op, o) => { const m = new THREE.Mesh(geo, fxMat(hex, op, o)); m.visible = false; m.renderOrder = 2; GX.scene.add(m); return m; };
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 0.7, 0, 0], 3)); tri.setIndex([0, 1, 2]);
  const NB = { blending: THREE.NormalBlending };
  AIM.range = mk(FG.ringThin, '#8fd8ff', 0.7, NB);
  AIM.line = new THREE.Group(); AIM.line.visible = false; GX.scene.add(AIM.line);
  AIM.rect = new THREE.Mesh(FG.plane, fxMat('#8fd8ff', 0.3, NB)); AIM.e1 = new THREE.Mesh(FG.plane, fxMat('#8fd8ff', 0.95, NB)); AIM.e2 = new THREE.Mesh(FG.plane, fxMat('#8fd8ff', 0.95, NB)); AIM.tip = new THREE.Mesh(tri, fxMat('#8fd8ff', 0.85, NB));
  for (const m of [AIM.rect, AIM.e1, AIM.e2, AIM.tip]) { m.position.y = 0.075; m.renderOrder = 2; AIM.line.add(m); }
  AIM.disc = mk(FG.disc, '#8fd8ff', 1, { map: GX.tex.disc, blending: THREE.NormalBlending }); AIM.link = mk(FG.plane, '#8fd8ff', 0.55, NB);
  AIM.sector = mk(FG.disc, '#8fd8ff', 0.34, NB); AIM.sectorKey = '';
  AIM.all = [AIM.range, AIM.rect, AIM.e1, AIM.e2, AIM.tip, AIM.disc, AIM.link, AIM.sector];
  MK.atk = mk(FG.ringThin, '#ffffff', 0.28); MK.tgt = mk(FG.ring, '#ffd76a', 0.9); MK.tr = [mk(FG.ringThin, '#ff4a3a', 0.6, { blending: THREE.NormalBlending }), mk(FG.ringThin, '#ff4a3a', 0.6, { blending: THREE.NormalBlending })];
  MK.laser = mk(FG.beam, '#ff3a2a', 0.85, { blending: THREE.NormalBlending });
}
/* The ground a turret guards, as an outline: its range cut off where the road and its yard end, since it never shoots into the woods. */
const _guardGeo = new Map();
function guardGeo(s) {
  const key = MAPS.rev + ':' + s.x + ',' + s.y; let g = _guardGeo.get(key); if (g) return g;       // (the road is the layout's: MAPS.rev)
  const N = 160, pos = new Float32Array((N + 1) * 6), idx = [], off = laneSd(s.x, s.y) <= 0;
  for (let i = 0; i <= N; i++) {
    const a = i / N * TAU, cx = Math.cos(a), cy = Math.sin(a); let r = 0;
    if (off) { for (let d = 16; d <= s.range; d += 16) if (laneSd(s.x + cx * d, s.y + cy * d) > 0) r = d; }       // (a turret that stands off the road: as far along this line as there is road in its reach)
    else for (let d = 16; d <= s.range; d += 16) { if (laneSd(s.x + cx * d, s.y + cy * d) <= 0) break; r = d; }
    if (off) r = r ? Math.min(s.range, r + 8) : 0; else if (r + 16 <= s.range) { let lo = r, hi = r + 16; for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; if (laneSd(s.x + cx * m, s.y + cy * m) > 0) lo = m; else hi = m; } r = lo; } else r = s.range;
    const r0 = Math.max(0, r - 18), o = i * 6;
    pos[o] = cx * r0 * S3; pos[o + 2] = cy * r0 * S3; pos[o + 3] = cx * r * S3; pos[o + 5] = cy * r * S3;
    if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); _guardGeo.set(key, g); return g;
}
function markersUpdate(t) {
  const me = V.me, aim = V.aim, on = !!(aim && me && !me.dead);
  for (const m of AIM.all) if (m.parent === GX.scene) m.visible = false; AIM.line.visible = false;
  if (on) {
    const own = AH.on && me === G.player, mx = (own ? AH.x : me.x) * S3, mz = (own ? AH.y : me.y) * S3;       // (in a networked match: from where the hero is about to be, which is where it will cast from)
    const s = aim.s, ind = s.ind, ax = aim.x * S3, az = aim.y * S3, ang = Math.atan2(az - mz, ax - mx), rng = reachOf(s, me) * S3;
    const c = lin(aim.cancel ? '#ff4d4d' : '#3fb6ff'); for (const m of AIM.all) m.material.color.copy(c);
    if (s.range && ind.t !== 'self') { AIM.range.visible = true; AIM.range.position.set(mx, 0.07, mz); AIM.range.scale.set(rng, 1, rng); }
    if (ind.t === 'line') {
      const w = ind.w * S3; AIM.line.visible = true; AIM.line.position.set(mx, 0, mz); AIM.line.rotation.y = -ang;
      AIM.rect.scale.set(rng, 1, w); AIM.rect.position.x = rng / 2; AIM.e1.scale.set(rng, 1, 0.04); AIM.e1.position.set(rng / 2, 0.08, w / 2); AIM.e2.scale.set(rng, 1, 0.04); AIM.e2.position.set(rng / 2, 0.08, -w / 2);
      AIM.tip.visible = true; AIM.tip.position.x = rng; AIM.tip.scale.set(w * 1.1, 1, w * 1.5);
    } else if (ind.t === 'step') {       // a short step, then a sweep around where it ends
      const d = ind.d * S3, w = ind.w * S3, r = ind.r * S3, key = r.toFixed(2) + ':' + ind.a; if (AIM.sectorKey !== key) { if (AIM.sectorKey) AIM.sector.geometry.dispose(); AIM.sector.geometry = new THREE.RingGeometry(0.2, r, 28, 1, -ind.a, ind.a * 2).rotateX(-HP2); AIM.sectorKey = key; }
      AIM.line.visible = true; AIM.line.position.set(mx, 0, mz); AIM.line.rotation.y = -ang; AIM.tip.visible = false;
      AIM.rect.scale.set(d, 1, w); AIM.rect.position.x = d / 2; AIM.e1.scale.set(d, 1, 0.04); AIM.e1.position.set(d / 2, 0.08, w / 2); AIM.e2.scale.set(d, 1, 0.04); AIM.e2.position.set(d / 2, 0.08, -w / 2);
      AIM.sector.visible = true; AIM.sector.position.set(mx + Math.cos(ang) * d, 0.075, mz + Math.sin(ang) * d); AIM.sector.rotation.y = -ang;
    } else if (ind.t === 'cone') {
      const key = rng.toFixed(2) + ':' + ind.a; if (AIM.sectorKey !== key) { if (AIM.sectorKey) AIM.sector.geometry.dispose(); AIM.sector.geometry = new THREE.RingGeometry(0.2, rng, 28, 1, -ind.a, ind.a * 2).rotateX(-HP2); AIM.sectorKey = key; }
      AIM.sector.visible = true; AIM.sector.position.set(mx, 0.075, mz); AIM.sector.rotation.y = -ang;
    } else if (ind.t === 'wall') {       // a wall across where it is aimed, square to the line from the hero (Zarek's Voltage Tether: his two rods at its ends), and the line out to it
      const w = ind.w * S3, th = 0.32, d = Math.hypot(ax - mx, az - mz), wa = ang + HP2; AIM.line.visible = true; AIM.line.position.set(ax - Math.cos(wa) * w / 2, 0, az - Math.sin(wa) * w / 2); AIM.line.rotation.y = -wa;
      AIM.rect.scale.set(w, 1, th); AIM.rect.position.x = w / 2; AIM.e1.scale.set(w, 1, 0.04); AIM.e1.position.set(w / 2, 0.08, th / 2); AIM.e2.scale.set(w, 1, 0.04); AIM.e2.position.set(w / 2, 0.08, -th / 2); AIM.tip.visible = false;
      AIM.link.visible = d > 0.2; AIM.link.position.set((ax + mx) / 2, 0.07, (az + mz) / 2); AIM.link.rotation.y = -ang; AIM.link.scale.set(d, 1, 0.05);
    } else if (ind.t === 'circle') {
      const r = ind.r * S3, d = Math.hypot(ax - mx, az - mz); AIM.disc.visible = true; AIM.disc.position.set(ax, 0.075, az); AIM.disc.scale.set(r, 1, r);
      AIM.link.visible = d > 0.2; AIM.link.position.set((ax + mx) / 2, 0.07, (az + mz) / 2); AIM.link.rotation.y = -ang; AIM.link.scale.set(d, 1, 0.05);
    } else { const r = Math.max(ind.r, 70) * S3; AIM.disc.visible = true; AIM.disc.position.set(mx, 0.075, mz); AIM.disc.scale.set(r, 1, r); }
  }
  // own attack range while attacking, and the current target
  const live = me && !me.dead;
  MK.atk.visible = !!(live && V.showRange); if (MK.atk.visible) { const r = (me.range + 30) * S3, own = AH.on && me === G.player; MK.atk.position.set((own ? AH.x : me.x) * S3, 0.065, (own ? AH.y : me.y) * S3); MK.atk.scale.set(r, 1, r); }
  const tg = live && me.atkTarget && !me.atkTarget.dead ? me.atkTarget : null;
  MK.tgt.visible = !!tg; if (tg) { const r = (tg.r + 20) * S3 * (1 + Math.sin(t * 7) * 0.06); MK.tgt.position.set(tg.x * S3, 0.08, tg.y * S3); MK.tgt.scale.set(r, 1, r); }
  // enemy turret range when the player is close, and a warning beam when it locks on
  let n = 0; MK.laser.visible = false;
  if (live) for (const s of G.turrets.concat(G.crystals)) {
    if (s.dead || s.team === me.team || n >= 2) continue; const d = hyp(s.x - me.x, s.y - me.y); if (d > s.range + 340) continue;
    const m = MK.tr[n++], hot = s.tgt === me; m.visible = true; m.geometry = guardGeo(s); m.position.set(s.x * S3, 0.07, s.y * S3); m.scale.set(1, 1, 1); m.material.side = THREE.DoubleSide; m.material.opacity = hot ? 0.75 + Math.sin(t * 12) * 0.25 : 0.45;
    if (hot) { const y0 = s.kind === 'crystal' ? 2.8 : 4.05, x0 = s.x * S3, z0 = s.y * S3, x1 = me.x * S3, z1 = me.y * S3; MK.laser.visible = true; MK.laser.position.set((x0 + x1) / 2, (y0 + 1) / 2, (z0 + z1) / 2); MK.laser.scale.set(0.028, 0.028, Math.hypot(x1 - x0, 1 - y0, z1 - z0)); MK.laser.lookAt(x1, 1, z1); }
  }
  for (; n < 2; n++) MK.tr[n].visible = false;
}

/* ---------- 2D overlay: bars, names, status, floating text ---------- */
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawBar(ctx, x, y, w, h, f, col, sh, ticksPer, maxHp) {
  ctx.fillStyle = 'rgba(6,9,18,0.9)'; rr(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 2.5); ctx.fill();
  ctx.fillStyle = '#2c323e'; ctx.fillRect(x, y, w, h);
  const fw = w * clamp(f, 0, 1); ctx.fillStyle = col; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x, y, fw, h * 0.34); ctx.fillStyle = 'rgba(0,0,20,0.20)'; ctx.fillRect(x, y + h * 0.72, fw, h * 0.28);
  if (sh > 0) { const swd = Math.min(w, w * sh); ctx.fillStyle = 'rgba(235,245,255,0.9)'; ctx.fillRect(x + Math.min(fw, w - swd), y, swd, h); }
  if (ticksPer) { ctx.fillStyle = 'rgba(8,14,18,0.7)'; const n = Math.floor(maxHp / ticksPer); if (n < 40) for (let i = 1; i <= n; i++) ctx.fillRect(x + w * (i * ticksPer / maxHp) - 0.5, y, 1, h * (i % 2 ? 0.55 : 1)); }
}
/* A mark at the end of a hero's bar. 0: withered (a heart with a stroke through it), 1: alight (a flame), 2: leaden (a weight),
   3: attack speed taken from him by Senka (two chevrons, pointing down). */
function barMark(g, k, x, y, us) {
  const s = us; g.lineWidth = 1.5; g.strokeStyle = 'rgba(10,8,20,0.9)';
  if (k === 0) { g.fillStyle = WITHER_C; g.beginPath(); g.moveTo(x, y + 5 * s); g.bezierCurveTo(x - 7.5 * s, y - 0.5 * s, x - 4.5 * s, y - 6.5 * s, x, y - 2.6 * s); g.bezierCurveTo(x + 4.5 * s, y - 6.5 * s, x + 7.5 * s, y - 0.5 * s, x, y + 5 * s); g.closePath(); g.stroke(); g.fill(); g.strokeStyle = '#1a1030'; g.lineWidth = 1.7 * s; g.beginPath(); g.moveTo(x - 4.6 * s, y + 4.2 * s); g.lineTo(x + 4.6 * s, y - 4.6 * s); g.stroke(); }
  else if (k === 1) { g.fillStyle = ITEMS.cinderbrand.c; g.beginPath(); g.moveTo(x, y - 6 * s); g.bezierCurveTo(x + 5.5 * s, y - 1.5 * s, x + 4.8 * s, y + 5.2 * s, x, y + 5.2 * s); g.bezierCurveTo(x - 4.8 * s, y + 5.2 * s, x - 5.5 * s, y - 1.5 * s, x, y - 6 * s); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, y + 2.2 * s, 1.9 * s, 0, TAU); g.fill(); }
  else if (k === 3) { g.strokeStyle = 'rgba(10,8,20,0.9)'; g.lineWidth = 3.4 * s; for (const c of ['rgba(10,8,20,0.9)', '#c9b6ff']) { g.strokeStyle = c; g.beginPath(); g.moveTo(x - 3.6 * s, y - 4.4 * s); g.lineTo(x, y - 0.8 * s); g.lineTo(x + 3.6 * s, y - 4.4 * s); g.moveTo(x - 3.6 * s, y + 0.6 * s); g.lineTo(x, y + 4.2 * s); g.lineTo(x + 3.6 * s, y + 4.2 * s - 3.6 * s); g.stroke(); g.lineWidth = 1.7 * s; } }
  else { g.fillStyle = ITEMS.hauberk.c; g.beginPath(); g.moveTo(x - 2.6 * s, y - 2.2 * s); g.lineTo(x + 2.6 * s, y - 2.2 * s); g.lineTo(x + 4.8 * s, y + 5 * s); g.lineTo(x - 4.8 * s, y + 5 * s); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.arc(x, y - 3.8 * s, 2 * s, 0, TAU); g.stroke(); }
}
/* The dark, for a player whose side's lamps are out (Senka's Snuff the Lamps): everything further from his own hero than he can
   see is under it. The edge of his sight is a ring on the ground round him; what is beyond it is darkened in three steps. */
function nightVeil(g, me, k, t) {
  const N = 44, cx = me.x * S3, cz = me.y * S3, R0 = NIGHT_R * S3;
  const path = R => { for (let i = 0; i < N; i++) { const q = i / N * TAU; w2s(cx + Math.cos(q) * R, 0, cz + Math.sin(q) * R, _sp); if (i) g.lineTo(_sp.x, _sp.y); else g.moveTo(_sp.x, _sp.y); } g.closePath(); };
  for (const [m, a] of [[1.0, 0.44], [1.1, 0.42], [1.22, 0.42]]) { g.beginPath(); g.rect(0, 0, V.vw, V.vh); path(R0 * m); g.fillStyle = 'rgba(5,3,14,' + (a * k).toFixed(3) + ')'; g.fill('evenodd'); }
  g.beginPath(); path(R0); g.strokeStyle = 'rgba(160,145,235,' + ((0.4 + 0.12 * Math.sin(t * 3)) * k).toFixed(3) + ')'; g.lineWidth = 1.6; g.stroke();
}
const NAMES = new Map();
function nameCard(txt, size, fill, d, font) {       // a name, written once and then only laid down: letters with an edge are the slowest thing there is over the figures
  const k = txt + '|' + size.toFixed(1) + fill + d; let c = NAMES.get(k); if (c) return c; if (NAMES.size > 160) NAMES.clear(); c = document.createElement('canvas'); const g = c.getContext('2d'), f = `600 ${size}px ${font}`; g.font = f; c.width = Math.ceil((g.measureText(txt).width + 8) * d); c.height = Math.ceil(size * 1.7 * d);
  g.setTransform(d, 0, 0, d, 0, 0); g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; const x = c.width / d / 2, y = size * 1.25; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y); if (!document.fonts || document.fonts.check(f)) NAMES.set(k, c); return c;
}
function drawOverlay(dt) {
  if (V.ovDue) ovDo();
  const g = V.og, d = V.odpr, me = V.me, t = V.t, us = clamp(Math.min(V.vh / 760, V.vw / 1000), 0.72, 1.25), p = _sp;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, V.vw, V.vh);
  if (V.nightK > 0.01 && me && V.team >= 0) nightVeil(g, me, V.nightK * (G.wd ? 0.5 : 1), t);       // (first: the bars and names of what he still sees are drawn over it)
  const F1 = "Teko, 'Arial Narrow', sans-serif", F2 = "'Barlow Semi Condensed', 'Arial Narrow', sans-serif";
  const label = (txt, x, y, size, fill) => { const c = nameCard(txt, size, fill, d, F2); g.drawImage(c, x - c.width / d / 2, y - size * 1.25, c.width / d, c.height / d); };
  for (const v of V.views.values()) {
    const u = v.u; if (v.tick !== V.tick || !v.root.visible || u.dead) continue;
    if (!w2s(v.root.position.x, v.top + (u.z || 0) * S3, v.root.position.z, p)) continue;       // (over the figure as it is drawn: in a networked match that glides a little behind the unit itself)
    const px = p.x, by = p.y, col = tcol(u.team, V.team);
    if (px < -80 || px > V.vw + 80 || by < -60 || by > V.vh + 60) continue;
    if (CINE.k > 0.5 && GX.cam.position.distanceToSquared(v.root.position) > 784) continue;       // the showcase camera sees across the map: no bars and names for what is far off
    if (u.tauntT > 0) { const r = (8.5 + Math.sin(t * 14) * 1.2) * us, cx = px + 3 * us, cy = by - (u.kind === 'hero' ? 39 : 20) * us;       // taunted: a red mark over the head for as long as it lasts
      g.fillStyle = TAUNT_C; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.stroke();
      g.fillStyle = '#fff'; g.fillRect(cx - 1.4 * us, cy - 5 * us, 2.8 * us, 6.2 * us); g.beginPath(); g.arc(cx, cy + 3.9 * us, 1.6 * us, 0, TAU); g.fill(); }
    if (u.stunT > 0) { g.fillStyle = '#ffe36a'; for (let j = 0; j < 3; j++) { const a = t * 6 + j * TAU / 3; g.beginPath(); g.arc(px + Math.cos(a) * 15 * us, by + 16 * us + Math.sin(a) * 5 * us, 3.4 * us, 0, TAU); g.fill(); } }
    if (u.lan) {       // a Lantern Echo has no bar of life: only the blows it can still take, a pip for each, and under them how much longer it stands
      const pw = 15 * us, ph = 5.5 * us, gap = 3 * us, tw = LAN_HITS * pw + (LAN_HITS - 1) * gap, x0 = px + 3 * us - tw / 2, y = by - ph - 2 * us;
      for (let j = 0; j < LAN_HITS; j++) { const x = x0 + j * (pw + gap); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x - 1, y - 1, pw + 2, ph + 2); g.fillStyle = col; g.fillRect(x, y, pw * clamp(u.hp - j, 0, 1), ph); }
      g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x0 - 1, y + ph + 2 * us, tw + 2, 2.5 * us); g.fillStyle = skinColor(u.key, u.skin, 1); g.fillRect(x0 - 1, y + ph + 2 * us, (tw + 2) * clamp(u.life / LAN_T, 0, 1), 2.5 * us);
    } else if (u.kind === 'hero' || u.kind === 'clone') {
      const w = (u.fk ? 120 : 90) * us, h = 9.5 * us, x = px - w / 2 + 8 * us, y = by - h - 4 * us, mine = u === me, mo = u.owner || u;       // (an echo shows his mana, not its own: its own would give it away)
      const wd = u.kind === 'hero' && hasBuff(u, 'wither');       // withered: a shield is drawn as what it is worth, and the bar is crossed with the mark's colour
      drawBar(g, x, y, w, h, u.hp / u.maxHp, mine ? COL.self : u.fk ? '#d65cff' : col, shieldOf(u) * (wd ? WITHER_K : 1) / u.maxHp, u.fk ? 2500 : 500, u.kind === 'clone' && !v.echo ? mo.maxHp : u.maxHp);       // (nor do the marks along an echo's bar count its own health, to the side that must not know it from him)
      g.fillStyle = '#16222a'; g.fillRect(x, y + h + 1.5, w, 3 * us); g.fillStyle = '#4f8dff'; g.fillRect(x, y + h + 1.5, w * (mo.mp / mo.maxMp), 3 * us);
      { const lx = x - 9.5 * us, ly = y + h / 2 + 1.5 * us, r = 11 * us, q = u.level >= 15 || u.xp == null ? 1 : clamp(u.xp / xpNeed(u.level), 0, 1); g.fillStyle = 'rgba(10,12,20,0.96)'; g.beginPath(); g.arc(lx, ly, r, 0, TAU); g.fill(); g.lineWidth = 2.4 * us; g.strokeStyle = '#3a3f4c'; g.beginPath(); g.arc(lx, ly, r - 1.6 * us, 0, TAU); g.stroke(); g.strokeStyle = '#ffcf4a'; g.beginPath(); g.arc(lx, ly, r - 1.6 * us, -HP2, -HP2 + TAU * Math.max(0.03, q)); g.stroke();       // (the level, and round it how far it is to the next)
        g.fillStyle = '#fff'; g.font = `700 ${12.5 * us}px ${F2}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u.level, lx, ly + 0.5); }
      if (u.def.falcon && u.kind === 'hero' && u.pv) {       // Sable's flock, a wing for each hawk under her bars: gold ready, filling as it winds up again; teal on patrol, white in the screen, and the royal ones after them, brighter
        const F = u.pv.hk, ry = u.pv.ry > G.t, n = ry ? 6 : HK_N, sp = 14.5 * us, x0 = x + w / 2 - (n - 1) * sp / 2, yy = y + h + 10.5 * us, sk = u.pv.sk && !u.pv.sk.fell;
        for (let j = 0; j < n; j++) { const k = F && F[j], cx = x0 + j * sp, out = k && hawkOut(k), held = k && hawkHeld(k), f = !k || held || (out && G.t < k.a.on) ? 1 : clamp(1 - (k.at - G.t) / hawkRest(u), 0, 1), cc = held ? '#ffffff' : out ? '#6fe6ec' : j >= HK_N ? '#ffe79a' : '#ffc23a', q = 5.6 * us;
          g.beginPath(); g.moveTo(cx, yy + q * 0.75); g.lineTo(cx - q * 1.15, yy - q * 0.55); g.lineTo(cx - q * 0.35, yy - q * 0.2); g.lineTo(cx, yy - q * 0.75); g.lineTo(cx + q * 0.35, yy - q * 0.2); g.lineTo(cx + q * 1.15, yy - q * 0.55); g.closePath(); g.lineWidth = 2.6 * us; g.strokeStyle = 'rgba(8,12,20,0.92)'; g.stroke(); g.fillStyle = sk || f >= 1 ? cc : '#4a4f5c'; g.fill();
          if (!sk && f > 0 && f < 1) { g.save(); g.clip(); g.fillStyle = cc; g.fillRect(cx - q * 1.2, yy + q * 0.8 - q * 1.6 * f, q * 2.4, q * 1.6 * f); g.restore(); } } }
      if (u.kind === 'hero') theftSign(g, u, px, y, us);
      label(mine ? 'You' : v.echo ? 'Echo' : u.name, px + 6 * us, y - 5 * us, (u.fk ? 14 : 12.5) * us, u.fk ? '#edc8ff' : '#ffffff');
      if (u.sg) for (let j = 0; j < u.sg.n; j++) { const sx = x + w + (8 + j * 9.5) * us, sy = y + h / 2; g.fillStyle = '#ffb21e'; g.strokeStyle = 'rgba(24,14,0,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, sy - 5.5 * us); g.lineTo(sx + 3.8 * us, sy); g.lineTo(sx, sy + 5.5 * us); g.lineTo(sx - 3.8 * us, sy); g.closePath(); g.stroke(); g.fill(); }       // Miel's stings in this hero: a pip for each, at the end of the bar
      if (wd) { g.save(); g.beginPath(); g.rect(x, y, w * clamp(u.hp / u.maxHp, 0, 1), h); g.clip(); g.strokeStyle = 'rgba(54,30,110,0.6)'; g.lineWidth = 1.6 * us; g.beginPath(); for (let q = x - h; q < x + w; q += 5 * us) { g.moveTo(q, y + h); g.lineTo(q + h, y); } g.stroke(); g.restore(); }
      const nt = u.nt && u.nt.until > G.t ? u.nt.n : 0, nb = u.numbT > G.t;       // Nerith's nettles, a drop for each; numbed, a ring struck through
      for (let j = 0; j < nt; j++) { const sx = x + w + (8 + ((u.sg ? u.sg.n : 0) + j) * 9.5) * us, sy = y + h / 2; g.fillStyle = '#7fe9ff'; g.strokeStyle = 'rgba(4,18,28,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, sy - 5.5 * us); g.quadraticCurveTo(sx + 5.4 * us, sy + 2.4 * us, sx, sy + 4.6 * us); g.quadraticCurveTo(sx - 5.4 * us, sy + 2.4 * us, sx, sy - 5.5 * us); g.stroke(); g.fill(); }
      if (nb) { const sx = x + w + (9 + (u.sg ? u.sg.n : 0) * 9.5) * us, sy = y + h / 2; for (const [cc, lw] of [['rgba(4,18,28,0.9)', 4], ['#7fe9ff', 2]]) { g.strokeStyle = cc; g.lineWidth = lw * us; g.beginPath(); g.arc(sx, sy, 4.6 * us, 0, TAU); g.moveTo(sx - 3.4 * us, sy + 3.4 * us); g.lineTo(sx + 3.4 * us, sy - 3.4 * us); g.stroke(); } }
      { let sx = x + w + (8 + ((u.sg ? u.sg.n : 0) + (nb ? 1.4 : nt)) * 9.5) * us; const sy = y + h / 2;       // marks at the end of the bar, after the stings: withered, alight, leaden
        if (wd) { barMark(g, 0, sx, sy, us); sx += 12.5 * us; } if (u.sear) { barMark(g, 1, sx, sy, us); sx += 11.5 * us; } if (hasBuff(u, 'leaden')) { barMark(g, 2, sx, sy, us); sx += 12 * us; } if (u.kind === 'hero' && hasBuff(u, 'sapped')) barMark(g, 3, sx, sy, us); }
      if (u === V.focus) { const ty = y - 17 * us, s = 5.5 * us; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + 3 * us - s, ty - s); g.lineTo(px + 3 * us + s, ty - s); g.lineTo(px + 3 * us, ty); g.closePath(); g.stroke(); g.fill(); }       // watching: the one the view is on
      if (V.replay && u.id === V.slayer && w2s(u.x * S3, 0, u.y * S3, _sp2)) { const gx = _sp2.x, gy = _sp2.y + 15 * us; g.fillStyle = '#ff5d5d'; g.beginPath(); g.moveTo(gx - 5 * us, gy + 6 * us); g.lineTo(gx + 5 * us, gy + 6 * us); g.lineTo(gx, gy); g.closePath(); g.fill(); label('SLAYER', gx, gy + 19 * us, 12 * us, '#ffb3b3'); }       // under his feet, where neither the bars nor the dark bands hide it
      if (u.tie && u.tie.until > G.t) { const k = clamp((u.tie.until - G.t) / u.tie.dur, 0, 1); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 4 * us); g.fillStyle = '#f4ecd6'; g.fillRect(x, y + h + 7 * us, w * k, 4 * us); }       // on Senka's tether: how much longer
      else if (u.def.needle && hasBuff(u, 'lampless')) { const k = clamp(hasBuff(u, 'lampless').t / NIGHT_T, 0, 1); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 3.5 * us); g.fillStyle = skinColor(u.key, u.skin, 2); g.fillRect(x, y + h + 7 * us, w * k, 3.5 * us); }       // how much longer the lamps are out
      else if (u.tp) { const k = 1 - u.tp.t / TP_T; g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 4 * us); g.fillStyle = SPELLS.teleport.c; g.fillRect(x, y + h + 7 * us, w * k, 4 * us); }       // on his way by Teleport
      else if (u.med) { const k = clamp(1 - u.med.t / AN_T, 0, 1); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 4 * us); g.fillStyle = skinColor(u.key, u.skin, 1); g.fillRect(x, y + h + 7 * us, w * k, 4 * us); }       // Odile on her knees: how much of it is done
      else if (u.def.kneel && hasBuff(u, 'quick')) { const k = clamp(hasBuff(u, 'quick').t / QS_T, 0, 1); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 3.5 * us); g.fillStyle = skinColor(u.key, u.skin, 2); g.fillRect(x, y + h + 7 * us, w * k, 3.5 * us); }       // how much longer Quicksilver lasts
      else if (u.form && u.def.forms && (u.def.forms.sov ? u.pv.st : u.def.forms.beast && u.pv.bt)) { const k = u.def.forms.sov ? clamp((u.pv.st - G.t) / SOV_T, 0, 1) : clamp((u.pv.bt - G.t) / BEAST_T, 0, 1); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 3.5 * us); g.fillStyle = skinColor(u.key, u.skin, 2); g.fillRect(x, y + h + 7 * us, w * k, 3.5 * us); }       // how much longer the Sovereign is out (in a recording of an older match: how much longer he is the Stormhorn)
      if (u.recallT > 0) { const k = 1 - u.recallT / 6; g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x, y + h + 7 * us, w, 4 * us); g.fillStyle = '#9fd8ff'; g.fillRect(x, y + h + 7 * us, w * k, 4 * us); }
    } else if (u.kind === 'minion') {
      if (u.fk && u.epic) { const w = (u.boss ? 150 : 92) * us; drawBar(g, px - w / 2, by - 8, w, (u.boss ? 8.5 : 6) * us, u.hp / u.maxHp, u.boss ? '#ff4d6d' : '#ff8a5a', 0); label(u.name, px, by - 14, (u.boss ? 12.5 : 10.5) * us, u.boss ? '#ffd0d8' : '#ffdccb'); }       // Wave Defense: an elite has its name over it, a great one a bar to match
      else if (u.fk && u.r >= 40) drawBar(g, px - 26 * us, by - 3, 52 * us, 4.6 * us, u.hp / u.maxHp, col, 0);
      else if (u.mtype === 'lord') drawBar(g, px - 62 * us, by - 8, 124 * us, 7.5 * us, u.hp / u.maxHp, col, 0);
      else drawBar(g, px - 18 * us, by - 2, 36 * us, 3.6 * us, u.hp / u.maxHp, col, 0);
    } else if (u.kind === 'ward') {       // a Gilded Ward: the blows it can still take, a pip for each, and under them how much longer it stands
      const pw = 15 * us, ph = 5.5 * us, gap = 3 * us, tw = WARD_HP * pw + (WARD_HP - 1) * gap, x0 = px - tw / 2, y = by - ph - 2 * us;
      for (let j = 0; j < WARD_HP; j++) { const x = x0 + j * (pw + gap); g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x - 1, y - 1, pw + 2, ph + 2); if (j < u.hp) { g.fillStyle = u.flash > 0 ? '#ffffff' : col; g.fillRect(x, y, pw, ph); } }
      g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x0 - 1, y + ph + 2 * us, tw + 2, 2.5 * us); g.fillStyle = '#ffd23f'; g.fillRect(x0 - 1, y + ph + 2 * us, (tw + 2) * clamp(u.life / u.life0, 0, 1), 2.5 * us);
    } else if (u.epic) { const tc = u.tk != null ? TURTLES[u.tk].c : null; drawBar(g, px - 72 * us, by - 8, 144 * us, 8.5 * us, u.hp / u.maxHp, tc || '#c070ff', 0); label(u.name, px, by - 14, 12.5 * us, tc ? lite(tc, 0.5) : '#ead6ff'); }
    else if (u.hp < u.maxHp || u.r > 40) drawBar(g, px - 25 * us, by - 4, 50 * us, 4.6 * us, u.hp / u.maxHp, u.mtype === 'azure' ? '#4f9dff' : u.mtype === 'crimson' ? '#ff6a4a' : u.mtype === 'skitter' ? '#5fe0c8' : u.mtype === 'hoard' ? '#ffd23f' : '#e8b55a', 0);
  }
  for (const v of V.structs.values()) {
    const u = v.u; if (u.dead || !nearCam(u.x, u.y, 500) || !w2s(u.x * S3, v.top, u.y * S3, p)) continue;
    if (V.dark && me && hyp(u.x - me.x, u.y - me.y) > NIGHT_R + 160) continue;       // (in the dark, a turret out there stands unlabelled)
    const px = p.x, by = p.y, col = tcol(u.team, V.team);
    if (u.kind === 'turret' && u.plate > 0) {       // gold plating: a plate to a segment, and how long it will still be there
      const w = 92 * us, x0 = px - 46 * us, h = 5 * us, y0 = by - h - 3, gap = 2, sw = (w - gap * (PLATES - 1)) / PLATES;
      g.fillStyle = 'rgba(8,14,18,0.85)'; g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
      for (let i = 0; i < PLATES; i++) { const f = clamp(u.plate / PLATE_HP - i, 0, 1), sx = x0 + i * (sw + gap); g.fillStyle = '#3d3216'; g.fillRect(sx, y0, sw, h); if (f > 0) { g.fillStyle = '#f2c14e'; g.fillRect(sx, y0, sw * f, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(sx, y0, sw * f, Math.max(1, h * 0.3)); } }
      if (!V.replay) { const left = Math.max(0, Math.ceil(PLATE_TIME - G.t)); g.font = `700 ${10.5 * us}px ${F1}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const tx = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(tx, x0 + w + 5 * us, y0 + h / 2 + 0.5); g.fillStyle = left <= 30 ? '#ffb38a' : '#f2c14e'; g.fillText(tx, x0 + w + 5 * us, y0 + h / 2 + 0.5); }
    }
    if (u.kind === 'turret') { drawBar(g, px - 46 * us, by, 92 * us, 7.5 * us, u.hp / u.maxHp, col, 0); if (u.locked) { g.fillStyle = 'rgba(8,14,18,0.8)'; g.fillRect(px - 46 * us, by, 92 * us, 7.5 * us); g.fillStyle = '#9fb0b8'; g.font = `600 ${9 * us}px ${F2}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PROTECTED', px, by + 4.2 * us); } }
    else { drawBar(g, px - 84 * us, by, 168 * us, 9.5 * us, u.hp / u.maxHp, col, 0); if (u.locked) label('PROTECTED UNTIL A LANE FALLS', px, by - 6, 11 * us, '#cfd9de'); }
  }
  for (let i = FX.texts.length - 1; i >= 0; i--) {
    const f = FX.texts[i]; f.t += dt; const k = f.t / f.dur; if (k >= 1) { FX.texts.splice(i, 1); continue; }
    if (!w2s(f.x, f.y + k * 0.7, f.z, p)) continue;
    const sz = (f.big ? 25 : 18) * us * (k < 0.12 ? 0.7 + k * 2.5 : 1); g.font = `700 ${sz}px ${F1}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; g.lineWidth = 3.5; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(f.txt, p.x + f.ox * us, p.y); g.fillStyle = f.c; g.fillText(f.txt, p.x + f.ox * us, p.y); g.globalAlpha = 1;
  }
}

/* ---------- death replay ----------
   The view keeps the last seconds of what it was shown around the player: fifteen times a second a copy of every hero and of
   whatever else stood near him, with the shots and areas in the air, and every effect and sound at the moment it happened. Once he
   is slain that stretch is cut out as a clip, and playing it hands the view those copies (moved smoothly from one to the next) in
   place of the live game, which carries on unseen meanwhile. The sim knows nothing of any of this. */
const REC = { frames: [], ev: [], sf: [], acc: 0, rid: 0, hz: 15, keep: 10, span: 7, tail: 1.2, rx: 1700, ry: 1700, clip: null, deathN: 0, cutN: -1, deathT: -99, aliveT: 0, wasDead: false };
const RP = { on: false, clip: null, t: 0, i: 0, ei: 0, si: 0, px: new Map(), pp: new Map(), pa: new Map(), sfx: [], slowmo: true, first: false };
function recReset() { REC.frames.length = 0; REC.ev.length = 0; REC.sf.length = 0; REC.acc = 0; REC.clip = null; REC.deathN = 0; REC.cutN = -1; REC.deathT = -99; REC.aliveT = 0; REC.wasDead = false; }
function recUnit(u) {       // a copy the view can be shown later: what changes in place (buffs, shields, sight, marks) is copied one level down
  const c = Object.assign({}, u);
  if (u.buffs) c.buffs = u.buffs.length ? u.buffs.map(b => Object.assign({}, b)) : u.buffs.slice(); if (u.shields) c.shields = u.shields.length ? u.shields.map(b => Object.assign({}, b)) : u.shields.slice();
  if (u.flurry) c.flurry = { tgt: { id: u.flurry.tgt.id }, n: u.flurry.n, until: u.flurry.until, ci: u.flurry.ci };
  if (u.nt) c.nt = Object.assign({}, u.nt); if (u.vis) c.vis = u.vis.slice(); if (u.pv) c.pv = Object.assign({}, u.pv); if (u.km) c.km = Object.assign({}, u.km); if (u.mm) c.mm = Object.assign({}, u.mm); if (u.gs) c.gs = Object.assign({}, u.gs); if (u.om) c.om = Object.assign({}, u.om); if (u.sg) c.sg = Object.assign({}, u.sg); if (u.air) c.air = Object.assign({}, u.air); if (u.re) c.re = u.re.map(r => r ? Object.assign({}, r) : r);
  return c;
}
function recFrame(me, t) {
  const f = { t, units: [], projs: [], areas: [], ix: null, px: null, ax: null, night: [G.night[0], G.night[1]] }, rx = REC.rx, ry = REC.ry, near = o => Math.abs(o.x - me.x) <= rx && Math.abs(o.y - me.y) <= ry;
  for (const u of G.units) if (u.kind === 'hero' || u.kind === 'turret' || u.kind === 'crystal' || near(u)) f.units.push(recUnit(u));
  for (const p of G.projs) { if (!near(p)) continue; const c = Object.assign({}, p); c._v = null; c._rid = p._rid || (p._rid = ++REC.rid); c.srcId = p.src ? p.src.id : 0; c.tgtId = p.tgt ? p.tgt.id : 0; if (p.tgt) { c.tx = p.tgt.x; c.ty = p.tgt.y; c.tk = p.tgt.kind; } f.projs.push(c); }
  for (const a of G.areas) { if (!near(a)) continue; const c = Object.assign({}, a); c._v = null; c._rid = a._rid || (a._rid = ++REC.rid); c.srcId = a.src ? a.src.id : 0; c.folId = a.follow ? a.follow.id : 0; f.areas.push(c); }
  return f;
}
function recTrim(arr, key, cut) { let n = 0; while (n < arr.length && arr[n][key] < cut) n++; if (n > 24) arr.splice(0, n); }
function recClip(me) {       // the stretch that ends in the death just recorded: from at most `span` seconds before it (never from before he last came back) to the tail after it
  const d = REC.deathT, t0 = Math.max(d - REC.span, REC.aliveT + 0.1), fr = REC.frames.filter(f => f.t >= t0);
  if (fr.length < 6 || d - fr[0].t < 0.8) return null;
  return { t0: fr[0].t, t1: fr[fr.length - 1].t, death: d, frames: fr, ev: REC.ev.filter(e => e.rt > fr[0].t), sf: REC.sf.filter(e => e.rt > fr[0].t), me: me.id, n: me.deaths };
}
function recTick(dt) {
  const me = G.player; if (!me || G.over) return; const t = G.t;
  for (const e of G.fx) if (e.rt == null) { e.rt = t; REC.ev.push(e); }
  for (const e of G.sfx) if (e.rt == null) { e.rt = t; REC.sf.push(e); }
  if (me.dead) {
    if (!REC.wasDead) { REC.wasDead = true; REC.deathN = me.deaths; REC.deathT = me.recap ? me.recap.t : t; REC.clip = null; }
    if (t > REC.deathT + REC.tail) { if (REC.cutN !== me.deaths) { REC.cutN = me.deaths; REC.clip = recClip(me); REC.frames.length = 0; REC.ev.length = 0; REC.sf.length = 0; } return; }       // the clip is cut once; nothing more is kept until he is back
  } else if (REC.wasDead) { REC.wasDead = false; REC.aliveT = t; REC.acc = 1; }
  REC.acc += dt; if (REC.acc < 1 / REC.hz) return; REC.acc = Math.min(REC.acc - 1 / REC.hz, 1 / REC.hz);
  REC.frames.push(recFrame(me, t));
  const cut = t - REC.keep; recTrim(REC.frames, 't', cut); recTrim(REC.ev, 'rt', cut); recTrim(REC.sf, 'rt', cut);
}
/* How long the clip takes to watch from sim time `from` (the last second before the blow runs slow), and where to start so that it
   fits into `avail` seconds: the start is what gets cut, never the end. */
const RP_SLOW = 0.4, RP_S0 = 1.1, RP_S1 = 0.25;
function replayLength(c, from, slowmo) { const a = Math.max(from, c.death - RP_S0), b = Math.min(c.t1, c.death + RP_S1), sl = slowmo ? Math.max(0, b - a) : 0; return (c.t1 - from) - sl + sl / RP_SLOW; }
function replayPlan(c, avail) {
  if (replayLength(c, c.t0, true) <= avail) return { from: c.t0, slowmo: true };
  const extra = (RP_S0 + RP_S1) / RP_SLOW - (RP_S0 + RP_S1), need = RP_S0 + extra + (c.t1 - c.death) + 1;       // slow motion is kept while at least a second of lead-in fits before it
  if (avail >= need) return { from: c.t1 - (avail - extra), slowmo: true };
  return { from: Math.max(c.t0, c.t1 - avail), slowmo: false };
}
function replayStart(c, avail) {
  const plan = replayPlan(c, avail == null ? 1e9 : avail);
  RP.on = true; RP.clip = c; RP.t = plan.from; RP.slowmo = plan.slowmo; RP.i = 0; RP.ei = RP.si = 0; RP.px.clear(); RP.pp.clear(); RP.pa.clear(); RP.sfx.length = 0; RP.first = true; RP.from = plan.from;
  while (RP.ei < c.ev.length && c.ev[RP.ei].rt <= RP.t) RP.ei++; while (RP.si < c.sf.length && c.sf[RP.si].rt <= RP.t) RP.si++;
  V.replay = true; V.cut = true; fxClear();       // none of the live game's effects are carried into the recording
}
function replayStop() {
  if (!RP.on) return; RP.on = false; RP.clip = null; RP.px.clear(); RP.pp.clear(); RP.pa.clear(); RP.sfx.length = 0;
  V.replay = false; V.cut = true; V.me = G.player; fxClear(); if (G.player) { V.cam.x = G.player.x; V.cam.y = G.player.y; }
}
function replayFrame(dt) {       // draws one frame of the recording; false once it has run out
  const c = RP.clip, live = G, slow = RP.slowmo && RP.t > c.death - RP_S0 && RP.t < c.death + RP_S1 ? RP_SLOW : 1, sdt = dt * slow;
  RP.t += sdt; if (RP.t >= c.t1) return false;
  const F = c.frames; while (RP.i < F.length - 2 && F[RP.i + 1].t <= RP.t) RP.i++;
  const A = F[RP.i], B = F[Math.min(RP.i + 1, F.length - 1)], k = B.t > A.t ? clamp((RP.t - A.t) / (B.t - A.t), 0, 1) : 0;
  if (!B.ix) { B.ix = new Map(); for (const u of B.units) B.ix.set(u.id, u); B.px = new Map(); for (const p of B.projs) B.px.set(p._rid, p); B.ax = new Map(); for (const a of B.areas) B.ax.set(a._rid, a); }
  const RW = Object.create(live); RW.replayOf = live; RW.t = A.t + (B.t - A.t) * k; RW.units = []; RW.heroes = []; RW.turrets = []; RW.crystals = []; RW.projs = []; RW.areas = []; RW.fx = []; RW.sfx = []; RW.night = A.night || [0, 0];
  for (const a of A.units) {
    let p = RP.px.get(a.id); if (!p) { p = {}; RP.px.set(a.id, p); }
    Object.assign(p, a);
    const b = k > 0 ? B.ix.get(a.id) : null;
    if (b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      if (dx * dx + dy * dy < 300 * 300) { p.x = a.x + dx * k; p.y = a.y + dy * k; p.z = (a.z || 0) + ((b.z || 0) - (a.z || 0)) * k; if (a.face != null && b.face != null) p.face = angLerp(a.face, b.face, k); }       // further than that in one step is a blink: no gliding across
      if (!a.dead && !b.dead && a.hp != null) { p.hp = a.hp + (b.hp - a.hp) * k; if (a.mp != null) p.mp = a.mp + (b.mp - a.mp) * k; }
    }
    RW.units.push(p); if (a.kind === 'hero') RW.heroes.push(p); else if (a.kind === 'turret') RW.turrets.push(p); else if (a.kind === 'crystal') RW.crystals.push(p);
  }
  const me = RP.px.get(c.me) || null; RW.player = me || live.player;
  for (const a of A.projs) {
    let p = RP.pp.get(a._rid); if (!p) { p = {}; RP.pp.set(a._rid, p); } const view = p._v; Object.assign(p, a); p._v = view;
    const b = k > 0 ? B.px.get(a._rid) : null; if (b) { p.x = a.x + (b.x - a.x) * k; p.y = a.y + (b.y - a.y) * k; }
    p.src = RP.px.get(a.srcId) || a.src; p.tgt = a.tgtId ? RP.px.get(a.tgtId) || { id: a.tgtId, x: a.tx, y: a.ty, kind: a.tk, r: 30, dead: false } : null;
    RW.projs.push(p);
  }
  for (const a of A.areas) {
    let p = RP.pa.get(a._rid); if (!p) { p = {}; RP.pa.set(a._rid, p); } const view = p._v; Object.assign(p, a); p._v = view;
    const b = k > 0 ? B.ax.get(a._rid) : null; if (b) { p.x = a.x + (b.x - a.x) * k; p.y = a.y + (b.y - a.y) * k; p.t = a.t + (b.t - a.t) * k; if (a.r != null && b.r != null) p.r = a.r + (b.r - a.r) * k; }
    p.src = RP.px.get(a.srcId) || a.src; p.follow = a.folId ? RP.px.get(a.folId) || null : null;
    RW.areas.push(p);
  }
  while (RP.ei < c.ev.length && c.ev[RP.ei].rt <= RP.t) RW.fx.push(c.ev[RP.ei++]);
  while (RP.si < c.sf.length && c.sf[RP.si].rt <= RP.t) RP.sfx.push(c.sf[RP.si++]);
  if (me) { if (RP.first) { V.cam.x = me.x; V.cam.y = me.y; RP.first = false; } else { const q = Math.min(1, dt * 9); V.cam.x += (me.x - V.cam.x) * q; V.cam.y += (me.y - V.cam.y) * q; } }
  G = RW; V.me = me || live.player;
  try { renderFrame(sdt); } finally { G = live; V.me = live.player; }
  live.fx.length = 0;       // the live game's own effects pass unseen while the recording runs
  return true;
}

/* ---------- made ready beforehand ----------
   What is drawn for the first time has first to be sent to the card, and its shader built: a moment in which the picture stands still, and it used to come
   in the middle of a fight, when a leap or a flicker brought four new creatures into view at once. So while the sheet a match begins under is up,
   everything that may be met is drawn once behind it (warmPlan, called by loadTick when the figures are here): the heroes, their afterimages and statues,
   the soldiers, the beasts, and one of each kind of effect. The great ones of the pits come later: each is drawn once, under the ground, when its file is in. */
const WARM = { q: [], g: null, drop: [], n: 0, t: 0, gap: 450 };       // gap: how long between one and the next where the match is already running
function warmAdd(o, end) { if (!WARM.g) { WARM.g = new THREE.Group(); GX.scene.add(WARM.g); } o.position.set(V.cam.x * S3, -40, V.cam.y * S3); o.traverse(x => { x.frustumCulled = false; x.visible = true; });       // (under the ground: drawn, and not seen; what of it is hidden at first, a second form, is drawn too)
  WARM.g.add(o); WARM.drop.push(() => { WARM.g.remove(o); boneFree(o); if (end) end(); }); }
function warmUnit(u) { return () => warmAdd(unitInstance(Object.assign({ r: 30 }, u)).o); }
function warmPlan() {
  const Q = WARM.q = [], had = new Set(), one = (k, f) => { if (!had.has(k)) { had.add(k); Q.push(f); } };
  for (const h of G.heroes) one('h' + h.key + h.skin, () => {
    const v = heroInstance(h.key, h.skin, true); warmAdd(v.o, () => v.mat.dispose()); if (had.has('stone') || !v.fig) return; had.add('stone');
    const g = figClone(v.o), a = figStone(v.mat), b = stoneCopy(); g.traverse(x => { if (x.isMesh && !x.userData.line && x.material.blending !== THREE.AdditiveBlending) x.material = x.material.userData.U ? a : b; }); warmAdd(g, () => { a.dispose(); b.dispose(); }); });
  for (const team of [BLUE, RED]) for (const t of ['melee', 'ranged', 'siege']) one(t + team, warmUnit({ kind: 'minion', mtype: t, team }));
  if (G.wd) for (const k in WD_FOES) { const d = WD_FOES[k]; if (d.mdl) one('w' + d.mdl, warmUnit({ kind: 'minion', mtype: d.as, mdl: d.mdl, team: RED })); }
  else for (const c of G.camps || []) one('m' + c.type, warmUnit({ kind: 'monster', mtype: c.type === 'small' ? 'sprite' : c.type, team: NEUTRAL }));
  if (!G.wd && !G.brawl) for (const team of [BLUE, RED]) one('ward' + team, warmUnit({ kind: 'ward', team, hp: 3, life: 60 }));
  Q.push(warmTry(() => { const m = V.me || G.heroes[0]; warmFx(m && V.views.get(m.id), -300, -300, '#ffd76a'); for (const h of G.heroes) decal3(sealTex(h.key), -300, -300, 1, 0.4, '#ffd76a', 1); }, 0));
  Q.push(signsWarm); WARM.n = Q.length;
}
function depthMat() { if (!GX.mat.depthOnly) { const m = GX.mat.depthOnly = new THREE.MeshBasicMaterial({ skinning: true }); m.colorWrite = false; m.transparent = true; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2; } return GX.mat.depthOnly; }
/* the rarer stuffs, each of which some hero's skill was the first to need in the middle of a fight (a shader made then is a stumble, a long one on a phone): plates of light, glass and iron, bubbles, the lines
   round a shard, and what hides one's own hero under a cape */
function warmTint() {       // a shape that has colours of its own (a stuff with vertexColors on one that has none is, to the card, another stuff)
  if (!FG.warmC) { const g = FG.warmC = FG.oct.clone(), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3)); } return FG.warmC;
}
function warmRare(v, x, z, c) {
  const g = new THREE.Group(), put = (geo, m) => { const q = new THREE.Mesh(geo, m); q.userData.own = 0; g.add(q); return q; }, A = THREE.AdditiveBlending, N = THREE.NormalBlending;
  for (const side of [THREE.FrontSide, THREE.DoubleSide]) { put(FG.plane, fxMat(c, 0.5, { side, map: GX.tex.hex })); put(FG.plane, fxMat(c, 0.5, { side, map: GX.tex.swirl, blending: A })); for (const blending of [A, N]) for (const map of [null, GX.tex.swirl]) put(warmTint(), fxMat(c, 0.5, Object.assign({ side, blending, vertexColors: true }, map ? { map } : null))); }
  put(FG.oct, crystalMat(c)); put(FG.oct, zkLam('#98a0aa')); g.add(bubbleSpr(c, 0.4, 0.5)); { const m = GX.mat.warmL || (GX.mat.warmL = new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false })), e = FG.warmE || (FG.warmE = new THREE.EdgesGeometry(FG.oct)); g.add(shared(new THREE.LineSegments(e, m))); }
  let sk = null; if (v && v.o) v.o.traverse(q => { if (!sk && q.isSkinnedMesh && !q.userData.line) sk = q; }); if (sk) { const q = new THREE.SkinnedMesh(sk.geometry, depthMat()); q.bind(sk.skeleton, sk.bindMatrix); q.userData.own = 0; g.add(q); }
  g.position.set(x, 0, z); fxAdd(g, 0.4, () => {});
}
function warmFx(v, x, z, c) {       // one of each stuff effects are made of
  const T = [() => flash3(x, 1, z, 1, 0.3, c), () => ring3(x, z, 0.2, 1, 0.3, c, 0.8, true), () => vring3(x, 1, z, 0, 0.2, 1, 0.3, c), () => decal3(GX.tex.swirl, x, z, 1, 0.3, c, 0.8), () => decal3(GX.tex.crack, x, z, 1, 0.3, '#1f160e', 0.7, { nb: 1 }), () => streak3(x, z, x + 2, z, 0.5, 0.3, c, 0.5, 0.7), () => trail3(x, z, x + 2, z, 0.5, 0.3, c, 0.3, 0.5), () => cut3(x, 1, z, 2, 0, c, 0.3, 0.3), () => slash3(x, z, 0, 0.6, 1, 0.3, c, 1), () => pillar3(x, z, 0.3, 2, 0.3, c, 0.5), () => bolt3(x, 1, z, x + 1, 1, z, c, 0.05, 0.3, 0.3), () => beam3(x, 1, z, x + 1, 1, z, 0.1, 0.3, c, 0.7), () => dome3(x, z, 1, 0.3, c, 0.4),
    () => shards3(x, 1, z, 3, c, 1, 0.4), () => spikes3(x, z, 0.6, 3, '#6b5a44', 0.6, 0.6), () => spikes3(x, z, 0.6, 3, '#6b5a44', 0.6, 0.6, { wood: 1 }), () => spikes3(x, z, 0.6, 3, '#7dffb0', 0.6, 0.6, { glow: true }), () => frostBurst(x, z, 1, '#8fe6ff'), () => iceFall(x, z, '#8fe6ff'), () => sparks(x, 1, z, 3, c, 1, 0.1, 0.4), () => smoke(x, 0.4, z, 3, '#a0a0a0', 0.4, 0.5, 0.3), () => debris(x, 0.4, z, 3, '#8d9099', 1, 0.1, 0.4), () => petals3(x, 1, z, 4, 0.5, '#ffd0e4', '#ff8fc0', 1), () => sweep3(x, z, 0, 1, 1, 1, 0.4, c), () => fireBeam(x, 1, z, x + 1, 1, z, 0.2, 0.4, c), () => glint3(x, 1, z, 1, 0.4, c), () => vnFire(x, 0.3, z, 6, c, 0.3, 1, 0.5, 0.4), () => { for (const k of ['swirl', 'splash', 'frost', 'comb', 'shatter', 'mark']) decal3(GX.tex[k], x, z, 1, 0.4, c, 1); },
    () => ghost3(v, c, 0.4, 0.5, x, z, true), () => warmRare(v, x, z, c)];
  { const g = new THREE.Group(), geo = FG.plane; for (const side of [THREE.FrontSide, THREE.DoubleSide, THREE.BackSide]) for (const map of [null, GX.tex.swirl]) for (const o of [{}, { blending: THREE.NormalBlending }, { vertexColors: true }]) { const m = fxMat(c, 0.5, Object.assign({ side }, map ? { map } : null, o)); g.add(new THREE.Mesh(o.vertexColors ? warmTint() : geo, m)); } g.position.set(x, 0, z); fxAdd(g, 0.4, () => {}); }
  for (const f of T) try { f(); } catch (e) { console.warn('warm', e); } FX.group.traverse(o => { if (!o.isPoints) o.frustumCulled = false; });
}
/* f, once nothing of a real skill is in the air (what is made to get the card ready is swept away after, and that would go with it): put off till then, not left undone */
function warmTry(f, n) { return () => { if (FX.list.length) { if (n < 80) WARM.q.push(warmTry(f, n + 1)); return; } f(); WARM.drop.push(fxClear); }; }
function warmNow() { const me = G; WARM.q = [warmTry(() => { const v = V.me && V.views.get(V.me.id); warmFx(v && v.fig ? v : null, -300, -300, '#ffd76a'); }, 0)]; WARM.t = 0; Promise.all(figNeed().map(figWant)).then(() => { if (G !== me || LD.on) return; warmPlan(); WARM.gap = 60; WARM.t = 0; }); }       // where there is no sheet to do it behind (practice): the effects in the first moment, the figures when they are here, one after another
function warmStep(now) {       // before a frame is drawn: under the sheet as many as fit in a few milliseconds, in the match itself one now and then
  if (!WARM.q.length || (!LD.on && now - WARM.t < WARM.gap)) return; const t0 = performance.now(); WARM.t = now;
  do { try { WARM.q.shift()(); } catch (e) { console.warn('warm', e); } } while (LD.on && WARM.q.length && performance.now() - t0 < 14); if (!WARM.q.length) WARM.gap = 450;
}
function warmDone() { if (WARM.drop.length) { for (const f of WARM.drop) f(); WARM.drop.length = 0; } }
function warmLate(key) {       // one of the great beasts has come in, and is not to be met yet
  if (LD.on || !G || UI.state === 'menu' || G.wd || G.brawl) return; const n = key.slice(2), tk = /^turtle(\d)$/.exec(n); if (n === 'lord') WARM.q.push(warmUnit({ kind: 'monster', mtype: 'lord', team: NEUTRAL })); else if (tk) WARM.q.push(warmUnit({ kind: 'monster', mtype: 'turtle', tk: +tk[1], team: NEUTRAL }));
}
/* ---------- frame ---------- */
function renderFrame(dt) {
  if (!GX.ok) return; sizeDo();
  const t = (V.t += dt); TIME.value = t;
  if (V.G !== G && !V.replay) { viewsClear(); V.G = G; }
  V.dark = V.team >= 0 && !!V.me && (G.night[V.team] > G.t || V.me.blindT > G.t);       // (or he himself is blinded: Hana's storm)
  V.nightK = (V.nightK || 0) + ((V.dark ? 1 : 0) - (V.nightK || 0)) * Math.min(1, dt * 8);       // the lamps of the side this screen belongs to are out (seen, nightVeil)
  if (SCV.on) { if (UI.state === 'menu' && UI.mview !== 'help') { scvRender(dt); return; } heroesClose(); }       // the lobby and the Heroes view have the glade on the whole screen (the battlefield behind the menu waits), and it closes by itself if a match begins
  fowTick();
  camPlace(dt); ingestFx(); syncViews(t, dt); brawlSync(t); wdSync(t); gloomSync(t, dt); syncProjs(dt); syncAreas(t, dt); markersUpdate(t); fxUpdate(dt); warmStep(performance.now());
  if (UI.state === 'menu') showcaseRender(dt);
  if (PACE.ec && V.q > 0 && V.tick % (PACE.ec > 1 ? 3 : 2) === 0) GX.r.shadowMap.needsUpdate = true;
  if (!(POST.ok && V.q > 0 && postRender(GX.scene, GX.cam, V.q > 1 ? 2 : 4))) GX.r.render(GX.scene, GX.cam);       // (Medium and High: by way of the picture that is given its glow and its colours; Low, or where that cannot be done: straight to the screen)
  warmDone(); drawOverlay(dt);
}

/* ---------- minimap ---------- */
const MM_HERO = 9.2;       // radius of a hero's portrait on the minimap, in 160ths of its width
function mmInit(cv) {
  V.mm = cv; const d = Math.min(window.devicePixelRatio || 1, 2), n = Math.round((cv.clientWidth || 150) * d);
  cv.width = cv.height = n;
  const b = document.createElement('canvas'); b.width = b.height = n; const g = b.getContext('2d'), k = n / W;
  const C = WORLD.gloom ? ['#141d33', '#3c4f5c', '#2a5a78', '#8a8a86'] : ['#1a2c47', '#4d7268', '#2f86a2', '#a3b3a6'];       // rock, ground, water, road
  g.fillStyle = C[0]; g.fillRect(0, 0, n, n); g.setTransform(k, 0, 0, k, 0, 0);
  g.save(); clipBounds(g, 0); g.fillStyle = C[1]; g.strokeStyle = C[1]; traceWalk(g, 0); g.restore();
  for (const c of MAP.corridors) if (c.kind === 'river') strokePoly(g, c.pts, c.w - 60, C[2]);
  for (const c of MAP.circles) if (c.kind === 'pit') { g.fillStyle = C[2]; g.beginPath(); g.arc(c.x, c.y, c.r - 40, 0, TAU); g.fill(); }
  if (MAPS.yards) { g.fillStyle = C[3]; traceYard(g, 75); g.fill('evenodd'); }       // (the turrets' yards are road as well)
  for (const c of MAP.corridors) if (c.kind === 'lane') strokePoly(g, c.pts, c.w - 150, C[3]);
  for (const c of MAP.circles) if (c.kind === 'base') { g.fillStyle = c.team === (V.team === RED ? RED : BLUE) ? '#3a6fa8' : '#a84a4a'; g.beginPath(); g.arc(c.x, c.y, c.r - 60, 0, TAU); g.fill(); }
  V.mmBg = b;
}
function drawMinimap() {
  const cv = V.mm; if (!cv || !V.mmBg) return; if (V.mmN = ((V.mmN || 0) + 1) % (2 + PACE.ec)) return; const g = cv.getContext('2d'), n = cv.width, k = n / W, me = V.me, T = V.team, t = V.t, q = n / 160;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.mmBg, 0, 0);
  if (V.nightK > 0.01 && T >= 0) { g.fillStyle = 'rgba(5,3,14,' + ((G.wd ? 0.35 : 0.62) * V.nightK).toFixed(3) + ')'; g.fillRect(0, 0, n, n); }       // the lamps are out: the map is dark, and shows only what is near
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x * k, y * k, r * q, 0, TAU); g.fill(); };
  if (G.brawl) for (const r of G.runes) if (G.t >= r.upT) { dot(r.x, r.y, 3.4, 'rgba(125,255,176,0.35)'); dot(r.x, r.y, 2, '#7dffb0'); }       // a brawl: the runes that are up
  for (const c of G.camps) if (fowCamp(c)) dot(c.x, c.y, 2.2, c.type === 'azure' ? '#4f9dff' : c.type === 'crimson' ? '#ff6a4a' : c.type === 'skitter' ? '#5fe0c8' : c.type === 'hoard' ? '#ffd23f' : '#e9c46a'); for (const c of G.camps) if (c.type === 'hoard' && fowCamp(c)) { g.strokeStyle = '#ffd23f'; g.lineWidth = Math.max(1, q); g.beginPath(); g.arc(c.x * k, c.y * k, 4.4 * q, 0, TAU); g.stroke(); }       // (Wave Defense: a Gildback, ringed: it is worth the walk)

  for (const e of [G.epic.turtle, G.epic.lord]) if (e && !e.dead) { const tc = e.tk != null ? TURTLES[e.tk].c : null; if (tc) { g.globalAlpha = 0.4; dot(e.x, e.y, 5.5, tc); g.globalAlpha = 1; dot(e.x, e.y, 3.2, tc); } else { dot(e.x, e.y, 5.5, 'rgba(192,112,255,0.4)'); dot(e.x, e.y, 3.2, '#c070ff'); } }
  for (const s of G.turrets) { if (s.dead) continue; const c = tcol(s.team, T), w = 3.4 * q, e = s.plate > 0 ? Math.max(1.5, 1.4 * q) : 0; g.fillStyle = e ? '#f2c14e' : '#0b1418'; g.fillRect(s.x * k - w - 1 - e, s.y * k - w - 1 - e, w * 2 + 2 + e * 2, w * 2 + 2 + e * 2); g.fillStyle = c; g.fillRect(s.x * k - w, s.y * k - w, w * 2, w * 2); }
  for (const s of G.crystals) { if (s.dead) continue; const c = tcol(s.team, T), w = 6.5 * q; g.fillStyle = '#0b1418'; g.beginPath(); g.moveTo(s.x * k, s.y * k - w - 1.5); g.lineTo(s.x * k + w * 0.7 + 1.5, s.y * k); g.lineTo(s.x * k, s.y * k + w + 1.5); g.lineTo(s.x * k - w * 0.7 - 1.5, s.y * k); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(s.x * k, s.y * k - w); g.lineTo(s.x * k + w * 0.7, s.y * k); g.lineTo(s.x * k, s.y * k + w); g.lineTo(s.x * k - w * 0.7, s.y * k); g.fill(); }
  if (G.wd) G.wd.rifts.forEach((r, i) => { const on = G.wd.q[i].length > 0, ph = (t * 1.2 + i * 0.3) % 1; if (on) { g.strokeStyle = `rgba(210,130,255,${(1 - ph).toFixed(3)})`; g.lineWidth = 1.6 * Math.max(1, q); g.beginPath(); g.arc(r.x * k, r.y * k, (3 + ph * 8) * q, 0, TAU); g.stroke(); } dot(r.x, r.y, 4.4, 'rgba(26,6,38,0.9)'); dot(r.x, r.y, 3, on ? '#e0a0ff' : '#8a4fc0'); });       // Wave Defense: the three rifts (ringing while something is coming out)
  for (const u of G.units) if (u.kind === 'minion' && !u.dead && seen(u)) { if (u.fk && u.epic) { dot(u.x, u.y, u.boss ? 5.6 : 3.8, '#0b1418'); dot(u.x, u.y, u.boss ? 4.4 : 2.8, u.boss ? '#ff4d6d' : '#ff9a5a'); } else dot(u.x, u.y, u.mtype === 'lord' ? 4 : 1.5, u.mtype === 'lord' ? '#c070ff' : tcol(u.team, T)); }
  for (const u of G.units) if (u.kind === 'ward' && !u.dead && seen(u)) { const c = tcol(u.team, T), x = u.x * k, y = u.y * k; for (const [r, f] of [[6.2, '#0b1418'], [5, '#ffd23f']]) { g.fillStyle = f; g.beginPath(); g.moveTo(x - r * 1.25 * q, y); g.quadraticCurveTo(x, y - r * 1.25 * q, x + r * 1.25 * q, y); g.quadraticCurveTo(x, y + r * 1.25 * q, x - r * 1.25 * q, y); g.fill(); } dot(u.x, u.y, 2.9, '#0b1418'); dot(u.x, u.y, 2.2, c); }       // a Gilded Ward: an eye of gold, its pupil the colour of the side it watches for
  for (const u of G.units) if (u.kind === 'clone' && !u.dead && seen(u) && (T < 0 || u.team === T)) { g.strokeStyle = tcol(u.team, T); g.lineWidth = 1.4 * Math.max(1, q); g.beginPath(); g.arc(u.x * k, u.y * k, 3.2 * q, 0, TAU); g.stroke(); }
  const mmH = T < 0 ? G.heroes : G.heroes.concat(G.units.filter(u => u.kind === 'clone' && u.team !== T));
  for (let pass = 0; pass < 3; pass++) for (const h of mmH) {       // allies first, enemies over them, the player on top: icons this size overlap in a fight
    if (h.dead || !seen(h) || (h === me ? 2 : h.team === T ? 0 : 1) !== pass) continue; const c = h === me ? COL.self : h.fk ? '#d65cff' : tcol(h.team, T), r = MM_HERO * q, x = h.x * k, y = h.y * k;
    g.fillStyle = '#0b1418'; g.beginPath(); g.arc(x, y, r + 2.6 * q, 0, TAU); g.fill();
    g.fillStyle = c; g.beginPath(); g.arc(x, y, r + 1.8 * q, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.drawImage(PORT_CV[h.key + h.skin] || PORT_CV[h.key + 0], x - r, y - r * 0.95, r * 2, r * 2); g.restore();
    if (h === me || h === V.focus) { g.strokeStyle = '#fff'; g.lineWidth = 1.5 * Math.max(1, q); g.beginPath(); g.arc(x, y, r + 3.4 * q, 0, TAU); g.stroke(); }
  }
  if (T >= 0) { const al = G.alert[T]; if (al && G.t - al.t < 4) { const ph = (t * 1.5) % 1; g.strokeStyle = `rgba(255,80,80,${1 - ph})`; g.lineWidth = 2; g.beginPath(); g.arc(al.x * k, al.y * k, (4 + ph * 14) * q, 0, TAU); g.stroke(); } }
  const a = s2w(0, 0), b = s2w(V.vw, 0), c = s2w(V.vw, V.vh), e = s2w(0, V.vh);
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.x * k, a.y * k); g.lineTo(b.x * k, b.y * k); g.lineTo(c.x * k, c.y * k); g.lineTo(e.x * k, e.y * k); g.closePath(); g.stroke();
}

function boneFree(o) { o.traverse(x => { if (x.isSkinnedMesh && x.skeleton) x.skeleton.dispose(); }); }       // (what the card keeps of a skeleton)
/* A painted figure has come in (05ab_fig.js; ok: it is here, or it will not come): whoever stands somewhere in the shape they had without
   it is made anew: in the match, in the hall, on the pedestal, and on the cards of the sheet a match begins under. */
function figHere(key, ok) {
  if (key.startsWith('u_')) { if (!ok) return; warmLate(key); const n = key.slice(2); for (const [id, v] of V.views) if ((v.kind === 'minion' || v.kind === 'monster') && !v.painted && (v.sub === n || n === 'azure' && v.sub === 'crimson' || n.startsWith('turtle') && v.sub === 'turtle')) viewDrop(id, v); return; }
  if (ok) { for (const [id, v] of V.views) if ((v.kind === 'hero') && v.key === key && !v.fig) viewDrop(id, v); for (const k in POSTER) if (k.startsWith(key)) delete POSTER[k]; }
  if (SCV.on && SCV.key === key && SCV.v && !SCV.v.fig) { const m = SCV.mode, t = SCV.mt; scvSet(key, SCV.skin); if (typeof m !== 'number') { SCV.mode = m; SCV.mt = t; } }
  if (ok && SHOW.v && SHOW.key === key && !SHOW.v.fig) { const s = SHOW.skin; SHOW.key = null; showcaseSet(key, s); }
  if (typeof loadAgain === 'function') loadAgain(key);
}
function viewDrop(id, v) { V.ug.remove(v.root); boneFree(v.o); if (v.mat) v.mat.dispose(); if (v.ring) v.ring.material.dispose(); if (v.nr) v.nr.g.dispose(); if (v.wg) { wingsDrop(v.wg); v.wg = null; } V.views.delete(id); }
/* The files a match wants before it is seen: its heroes, the soldiers of the lanes, the beasts in its woods. */
function figNeed(late) {       // late: the great ones of the pits, who are not there when a match begins: asked for once it is running
  const S = new Set(G.heroes.map(h => h.key)); if (S.has('lyra')) S.add('u_pup'); for (const n of ['melee', 'ranged', 'siege']) S.add('u_' + n); const beast = t => { t = { crimson: 'azure', small: 'sprite' }[t] || t; if (THING_GLOW[t]) S.add('u_' + t); }; for (const c of G.camps || []) beast(c.type);
  if (G.wd) for (const t of ['burster', 'crawler', 'brood', 'hoard', 'wraith', 'shaman', 'sprite', 'azure', 'warden', 'lord', 'turtle2']) beast(t); 
  const pit = new Set(['u_lord', 'u_turtle0', 'u_turtle1', 'u_turtle2', 'u_turtle3']); if (late) { S.clear(); if (!G.wd && !G.brawl) for (const k of pit) S.add(k); } else if (!G.wd) for (const k of pit) S.delete(k);
  return [...S].filter(k => FIG_KEYS.has(k) && FIG.on && !FIG.got[k]);
}
/* ---------- portraits ----------
   Faces of every hero in every skin, painted ahead of time on one sheet (art/faces.webp: tools of figures/): FACE_N to a row, FACE_S across, in
   the order of HERO_KEYS and SKINS. It is asked for before anything else (facesGet, at the start of the page); if it is not here when the
   page wants it, the faces are taken from the models, as they were before there was such a sheet. */
const FACE_N = 10, FACE_S = 144; let FACES = null;
function facesGet() { return Promise.race([fetch(artUrl('faces.webp')).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => artPic(b, 0)).then(im => { FACES = im; }).catch(() => {}), new Promise(ok => setTimeout(ok, 6000))]); }
function facesLay() {
  if (!FACES) return false; let n = 0; const all = HERO_KEYS.reduce((a, k) => a + SKINS[k].length, 0); if (FACES.width < FACE_N * FACE_S || FACES.height < Math.ceil(all / FACE_N) * FACE_S) return false;
  for (const k of HERO_KEYS) for (let sk = 0; sk < SKINS[k].length; sk++, n++) { const cv = document.createElement('canvas'); cv.width = cv.height = FACE_S; cv.getContext('2d').drawImage(FACES, n % FACE_N * FACE_S, Math.floor(n / FACE_N) * FACE_S, FACE_S, FACE_S, 0, 0, FACE_S, FACE_S); PORT_CV[k + sk] = cv; PORT[k + sk] = cv.toDataURL('image/jpeg', 0.92); }
  FACES = null; return true;
}
function makePortraits() {
  const r = GX.r, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 0.1, 20), sz = 176;
  sc.add(new THREE.HemisphereLight(lin('#f2f6ff'), lin('#8a8f9a'), 0.85)); const dl = new THREE.DirectionalLight(lin('#fff2dc'), 0.75); dl.position.set(-2.5, 4, 5); sc.add(dl);
  let keep = null;       // (the first one's material is let go last: were none alive, its shader would be made anew for every picture)
  r.setPixelRatio(1); r.setSize(sz, sz, false);
  for (const k of HERO_KEYS) for (let sk = 0; sk < SKINS[k].length; sk++) {
    const v = heroInstance(k, sk), body = heroLook(k, sk).body;
    for (let i = 0; i < 40; i++) animHero(v, { moving: false, speed: 2, atk: -1, cast: 0, busy: true }, i * 0.03, 0.03);       // (busy: as it stands, not as it idles)
    v.o.rotation.y = -0.42; sc.add(v.o); sc.background = new THREE.Color(shade(body, -0.5));
    const bg = halo(shade(body, 0.35), 5.5, 0.55); bg.position.set(0, 1.75, -1.4); sc.add(bg);
    cam.position.set(0.34, 1.78 + v.hover, 2.5); cam.lookAt(0, 1.58 + v.hover, 0);
    r.render(sc, cam);
    const cv = document.createElement('canvas'); cv.width = cv.height = sz; const g = cv.getContext('2d'); g.drawImage(r.domElement, 0, 0, sz, sz);
    const vg = g.createRadialGradient(sz / 2, sz * 0.45, sz * 0.3, sz / 2, sz / 2, sz * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = vg; g.fillRect(0, 0, sz, sz);
    PORT[k + sk] = cv.toDataURL('image/png'); PORT_CV[k + sk] = cv;
    sc.remove(v.o); sc.remove(bg); if (keep) v.mat.dispose(); else keep = v.mat;
  }
  // the portraits are baked: release the GPU copies of every skin's model; whichever a match needs is uploaded again on first use
  for (const k in TPL.hero) TPL.hero[k].traverse(x => { if (x.geometry) x.geometry.dispose(); });
}
function portrait(key, skin) { return PORT[key + (skin | 0)] || PORT[key + 0] || ''; }

/* ---------- a picture of a hero, for the news sheet ----------
   The hero as it stands, close and from a little below, lit from the front and edged with its own colour from behind, on the dark
   of its own colour: drawn once, to the size of the place it is shown in (w by h, in the page's own measure), in a corner of the
   game's own picture (which the next frame draws over) and copied out of it, as the pedestal is. Kept for the next time it is
   asked for (the last few dozen of them). bg (on the canvas, as data): the colour of its ground as it came out, for the page to lay behind it. */
const POSTER = {};
function heroPoster(key, skin, w, h, slim, fallen) {       // slim: for a tall narrow place: the picture this many of the model's own measures across, from the top of the hero down (the ui's loadArt says how many: head to waist over the foot of a card)
  skin |= 0; if (!GX.ok || !HEROES[key] || !(w >= 8) || !(h >= 8)) return null; sizeDo();
  const r = GX.r, pr = r.getPixelRatio(), cw = Math.min(Math.round(w), V.vw), ch = Math.min(Math.round(h), V.vh), id = key + skin + ':' + cw + 'x' + ch + '@' + pr + (slim ? 's' + slim : '') + (fallen ? 'f' : '');
  if (POSTER[id]) return POSTER[id];
  const sc = new THREE.Scene(), a = cw / ch, cam = new THREE.PerspectiveCamera(24, a, 0.1, 40), L = heroLook(key, skin), v = heroInstance(key, skin), gc = fallen ? FALLEN_C : L.glow || L.trim; if (fallen) fallenDress(v);
  sc.add(new THREE.HemisphereLight(lin('#eef4ff'), lin('#6c7482'), fallen ? 0.5 : 0.74)); const dl = new THREE.DirectionalLight(lin('#fff0d6'), fallen ? 0.6 : 0.95); dl.position.set(-3.5, 4.5, 5); sc.add(dl);
  const rim = new THREE.DirectionalLight(lin(gc), 0.7); rim.position.set(4.5, 2.5, -4); sc.add(rim);
  for (let i = 0; i < 40; i++) animHero(v, { moving: false, speed: 2, atk: -1, cast: 0, busy: true }, i * 0.03, 0.03);
  v.o.rotation.y = -0.5; sc.add(v.o); sc.background = new THREE.Color(fallen ? '#160822' : shade(L.body, -0.7));
  const glow = halo(gc, 8, 0.5); glow.position.set(0.3, 1.5 + v.hover, -2); sc.add(glow);
  const span = slim ? slim / a : a < 0.95 ? 2.2 : a < 1.5 ? 1.7 : 1.15, top = (v.ptop || 2.3) + v.hover, cy = top - span / 2, d = span / (2 * Math.tan(12 * Math.PI / 180));       // a tall place has most of the figure, a wide one its head and shoulders
  cam.position.set(0.5, cy - 0.25, d); cam.lookAt(0.02, cy, 0); cam.updateProjectionMatrix();
  r.setViewport(0, 0, cw, ch); r.setScissor(0, 0, cw, ch); r.setScissorTest(true); r.render(sc, cam); r.setScissorTest(false); r.setViewport(0, 0, V.vw, V.vh);
  const bw = Math.round(cw * pr), bh = Math.round(ch * pr), cv = document.createElement('canvas'); cv.width = bw; cv.height = bh;
  const g = cv.getContext('2d'); g.drawImage(r.domElement, 0, r.domElement.height - bh, bw, bh, 0, 0, bw, bh);
  sc.remove(v.o); v.mat.dispose();
  let bg = '#10202a'; try { const p = g.getImageData(1, 1, 1, 1).data; bg = `rgb(${p[0]},${p[1]},${p[2]})`; } catch (e) { /* the page's own dark stands behind it */ }
  cv.dataset.bg = bg; { const ks = Object.keys(POSTER); if (ks.length >= 48) delete POSTER[ks[0]]; }       // (no more than so many are kept: the sheet a match begins under asks for ten at a time, and a window that changes for ten more)
  return POSTER[id] = cv;
}

/* ---------- menu: rotating hero showcase drawn into its own small canvas ---------- */
function showcaseInit() {
  const sc = SHOW.scene = new THREE.Scene(); SHOW.cam = new THREE.PerspectiveCamera(30, 0.8, 0.1, 30);
  sc.add(new THREE.HemisphereLight(lin('#eef4ff'), lin('#7f8794'), 0.8)); const dl = new THREE.DirectionalLight(lin('#fff0d6'), 0.85); dl.position.set(-3, 5, 4); sc.add(dl);
  const ped = new PB().course(-0.24, 1.12, 0.12, 20, 0.36, '#5b646d', 1).cyl(0.95, 0.95, 0.1, '#3b434b', { y: -0.24, m: 'cut' }, 40).course(-0.095, 0.95, 0.17, 18, 0.34, '#8f979f', 2).cyl(0.74, 0.74, 0.05, '#c9a04a', { y: 0.004 }, 48).cyl(0.68, 0.68, 0.05, '#7d858d', { y: 0.013, c2: '#969c9f', m: 'cut' }, 48).mesh(GX.mat.vc, false); sc.add(ped);
  SHOW.glow = halo('#ffffff', 4.5, 0.5); SHOW.glow.position.set(0, 1.15, -1.6); sc.add(SHOW.glow);       // (a light behind the hero that is spent before the picture's edge: the picture is laid on a pool of its own ground, and must not show where it ends)
  SHOW.root = new THREE.Group(); sc.add(SHOW.root); sc.background = new THREE.Color('#0d1a20');
}
function showcaseSet(key, skin) {
  skin |= 0; if (!GX.ok || (SHOW.key === key && SHOW.skin === skin)) return;
  if (SHOW.v) { SHOW.root.remove(SHOW.v.o); SHOW.v.mat.dispose(); if (SHOW.v.wg) { wingsDrop(SHOW.v.wg); SHOW.v.wg = null; } }
  if (SHOW.key !== key) { SHOW.man = false; SHOW.vel = SHOW.kick = 0; }       // another hero starts facing you again (the same hero in another look keeps the turn it was given)
  SHOW.key = key; SHOW.skin = skin; SHOW.v = heroInstance(key, skin); SHOW.root.add(SHOW.v.o); SHOW.t = 0; SHOW.ph = -1; SHOW.kn = 0; SHOW.sg = 0; SHOW.v.clipT = 9;
  const L = heroLook(key, skin); SHOW.glow.material = halo(L.glow || L.trim, 1, 0.5).material; SHOW.scene.background = new THREE.Color(shade(L.body, -0.72)); SHOW.told = false;
}
function showcaseRender(dt) {
  const el = SHOW.el || (SHOW.el = document.getElementById('show')), v = SHOW.v; if (!el || !v) return;
  const w = el.clientWidth, h = el.clientHeight; if (w < 8 || h < 8) return;
  const r = GX.r, pr = r.getPixelRatio(), t = (SHOW.t += dt);
  const ph = Math.floor((t % 16.8) / 1.2);      // the three attacks of its string, the three skill moves, a short walk, and then what it does standing idle
  if (ph !== SHOW.ph) { SHOW.ph = ph; SHOW.sub = 0; if (ph <= 2) { v.clipT = 0; v.clipDur = 0.62; v.alt ^= 1; v.av = ph; } else if (ph <= 5) startClip(v, ph - 3); else if (ph === 8) v.idle = IDLE_AT; }
  if (ph === 3 && HEROES[v.key].skills[0].chain) { const sub = Math.min(2, Math.floor((t % 1.2) / 0.4)); if (sub !== SHOW.sub) { SHOW.sub = sub; startClip(v, sub === 1 ? 3 : 9); } }       // a chain of three: all three, one after the other
  v.clipT += dt; _st.moving = ph === 6 || ph === 7; _st.speed = 2.5; _st.atk = v.clipT < v.clipDur ? v.clipT / v.clipDur : -1; _st.cast = 0; _st.dash = _st.leap = _st.spin = _st.stun = _st.recall = _st.busy = false; _st.air = 0; _st.dead = 0; SHOW.kn = (SHOW.kn || 0) + ((ph === 4 && HEROES[v.key].kneel && (t % 1.2) < 0.95 ? 1 : 0) - (SHOW.kn || 0)) * Math.min(1, dt * 9); _st.kneel = SHOW.kn > 0.003 ? SHOW.kn : 0; SHOW.sg = (SHOW.sg || 0) + ((ph === 5 && HEROES[v.key].cannon && (t % 1.2) < 1.0 ? 1 : 0) - (SHOW.sg || 0)) * Math.min(1, dt * 8); _st.siege = SHOW.sg > 0.003 ? SHOW.sg : 0; _st.spin = ph === 5 && !v.clip && (t % 1.2) < 0.9 && HERO_CLIPS[v.key][2] === null;
  animHero(v, _st, t, dt); if (SHOW.man) v.o.rotation.y = showcaseYaw(dt); else v.o.rotation.y = -0.35 + Math.sin(t * 0.55) * 0.55;
  if (HEROES[v.key].wings) {       // an ultimate that gives wings: they open for its turn and a little beyond
    const q = (t % 16.8) - 6.0, on = q >= 0 && q < 2.1;
    if (on) { const W = v.wg || (v.wg = wingsMake(skinColor(v.key, v.skin, 2))); if (!W.g.parent) v.b.spine.add(W.g); const op = Math.min(1, q / 0.36), snap = 1 + 2.4 * Math.pow(op - 1, 3) + 1.4 * Math.pow(op - 1, 2); W.g.visible = true; wingsPose(W, snap * smooth(Math.min(1, (2.1 - q) / 0.45)), t, { run: v.runK || 0, beat: 0, dash: false, dim: 1 }); }
    else if (v.wg) v.wg.g.visible = false;
  }
  SHOW.cam.aspect = w / h; SHOW.cam.position.set(0, 1.4, 5.9); SHOW.cam.lookAt(0, 0.92, 0); SHOW.cam.updateProjectionMatrix();
  const cw = Math.min(w, V.vw), ch = Math.min(h, V.vh);
  r.setViewport(0, 0, cw, ch); r.setScissor(0, 0, cw, ch); r.setScissorTest(true); r.render(SHOW.scene, SHOW.cam); r.setScissorTest(false); r.setViewport(0, 0, V.vw, V.vh);
  const bw = Math.round(cw * pr), bh = Math.round(ch * pr); if (el.width !== bw || el.height !== bh) { el.width = bw; el.height = bh; }
  const c2 = el.getContext('2d'); c2.drawImage(r.domElement, 0, r.domElement.height - bh, bw, bh, 0, 0, bw, bh);
  if (!SHOW.told) { SHOW.told = true; try { const d = c2.getImageData(1, 1, 1, 1).data; el.parentElement.style.setProperty('--stg', d[0] + ',' + d[1] + ',' + d[2]); } catch (e) {} }       // the ground of the picture, as it came out: the page lays the same behind it
}
/* ---------- a brawl's own things on the ground ----------
   The two mending runes (a ring on the ground with a green stone turning over it: bright and quick once somebody has stepped on it,
   only a faint ring while it is down), the heartshards the long-lived leave where they fall, and a ring of light about each of the
   two bases' circles, which are shut (in the colours the sides are seen in). Made the first time a brawl is on the screen, and out
   of sight in any other match. */
const BRV = { g: null, runes: [], shards: [], walls: [] };
function brawlBuild() {
  const B = BRV, g = B.g = new THREE.Group(); GX.scene.add(g);
  const ringG = new THREE.RingGeometry(0.7, 0.86, 44); ringG.rotateX(-HP2); const dotG = new THREE.CircleGeometry(0.34, 6); dotG.rotateX(-HP2); const gemG = gemGeo(0.22, 3);
  for (let i = 0; i < 2; i++) {
    const o = new THREE.Group(), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: lin('#7dffb0'), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })), mid = new THREE.Mesh(dotG, new THREE.MeshBasicMaterial({ color: lin('#7dffb0'), transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
    const gem = new THREE.Mesh(gemG, new THREE.MeshBasicMaterial({ color: lin('#c9ffe0'), toneMapped: false })), h = halo('#7dffb0', 1.7, 0.6); gem.scale.set(1, 1.7, 1); h.position.y = 0.78; ring.renderOrder = mid.renderOrder = 2;
    o.add(ring, mid, gem, h); g.add(o); B.runes.push({ o, ring, mid, gem, h });
  }
  const shardG = gemGeo(0.16, 5), shardM = new THREE.MeshBasicMaterial({ color: lin('#ffc0d8'), toneMapped: false });
  for (let i = 0; i < 10; i++) { const o = new THREE.Group(), m = new THREE.Mesh(shardG, shardM), h = halo('#ff9fc0', 1.1, 0.55); m.scale.set(1, 1.5, 1); o.add(m, h); o.visible = false; g.add(o); B.shards.push(o); }
  const R = BRAWL.wall * S3, wallG = new THREE.CylinderGeometry(R, R, 0.55, 72, 1, true); wallG.translate(0, 0.3, 0); const lineG = new THREE.RingGeometry(R - 0.05, R + 0.05, 96); lineG.rotateX(-HP2); lineG.translate(0, 0.04, 0);
  for (let T = 0; T < 2; T++) {
    const o = new THREE.Group(); o.add(new THREE.Mesh(wallG, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })), new THREE.Mesh(lineG, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })));
    o.children[1].renderOrder = 2; g.add(o); B.walls.push(o);
  }
}
function brawlSync(t) {
  const B = BRV; if (typeof G === 'undefined' || !G || !G.brawl) { if (B.g) B.g.visible = false; return; }
  if (!B.g) brawlBuild(); B.g.visible = true;
  G.runes.forEach((r, i) => {
    const v = B.runes[i]; if (!v) return; const up = G.t >= r.upT, arm = up && r.armT > 0, x = r.x * S3, z = r.y * S3;
    v.o.position.set(x, hAt(x, z) + 0.05, z); v.gem.visible = v.h.visible = up; v.gem.position.y = 0.78 + Math.sin(t * 2.2 + i * 2) * 0.08; v.gem.rotation.y = t * (arm ? 10 : 1.3);
    v.ring.material.opacity = up ? (arm ? 0.65 + 0.35 * Math.sin(t * 24) : 0.8) : 0.16; v.mid.material.opacity = up ? 0.3 : 0.06; v.ring.scale.setScalar(arm ? 1 + 0.1 * Math.sin(t * 24) : 1);
  });
  for (let i = 0; i < B.shards.length; i++) { const o = B.shards[i], q = G.glyphs[i]; o.visible = !!q; if (q) { const x = q.x * S3, z = q.y * S3; o.position.set(x, hAt(x, z) + 0.55 + Math.sin(t * 3 + i) * 0.07, z); o.rotation.y = t * 2.2; } }
  B.walls.forEach((o, T) => { const sp = MAP.spawn[T], x = sp.x * S3, z = sp.y * S3, c = T === V.team || (V.team < 0 && T === BLUE) ? '#6fc2ff' : '#ff6a5a'; o.position.set(x, hAt(x, z), z); if (o.userData.c !== c) { o.userData.c = c; for (const m of o.children) m.material.color.copy(lin(c)); } });
}
/* ---------- Wave Defense's own things on the ground ----------
   The three rifts the foes come through: a dark pool on the lane with a ring of light turning about it and shards hanging over it;
   bright and quick while something is coming out, low between waves. Made the first time such a match is on the screen, and out of
   sight in any other. */
const WDV = { g: null, rifts: [] };
function wdBuild() {
  const D = WDV, g = D.g = new THREE.Group(); GX.scene.add(g);
  const poolG = new THREE.CircleGeometry(1.5, 40); poolG.rotateX(-HP2); const ringG = new THREE.RingGeometry(1.5, 1.72, 56); ringG.rotateX(-HP2); const runeG = new THREE.RingGeometry(0.78, 0.9, 5); runeG.rotateX(-HP2); const shardG = gemGeo(0.22, 3);
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Group(), bm = c => new THREE.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
    const pool = new THREE.Mesh(poolG, bm('#14051f')), ring = new THREE.Mesh(ringG, bm('#c070ff')), rune = new THREE.Mesh(runeG, bm('#ff7ad0')), h = halo('#b060ff', 4.6, 0.5), shards = []; h.material = h.material.clone();       // (a halo's material is shared: each rift dims its own)
    pool.renderOrder = 1; ring.renderOrder = rune.renderOrder = 2; pool.position.y = 0.01; ring.position.y = 0.03; rune.position.y = 0.05; h.position.y = 1.1;
    for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(shardG, new THREE.MeshBasicMaterial({ color: lin(j % 2 ? '#ff9ae0' : '#d9a8ff'), toneMapped: false })); m.scale.set(0.7, 1.9, 0.7); o.add(m); shards.push(m); }
    o.add(pool, ring, rune, h); g.add(o); D.rifts.push({ o, pool, ring, rune, h, shards });
  }
}
function wdSync(t) {
  const D = WDV; if (typeof G === 'undefined' || !G || !G.wd) { if (D.g) D.g.visible = false; return; }
  if (!D.g) wdBuild(); D.g.visible = true;
  G.wd.rifts.forEach((r, i) => {
    const v = D.rifts[i]; if (!v) return; const on = G.wd.q[i].length > 0, x = r.x * S3, z = r.y * S3, k = on ? 1 : 0.45;
    v.on = (v.on == null ? k : v.on + (k - v.on) * 0.08);
    v.o.position.set(x, hAt(x, z) + 0.04, z); v.ring.rotation.y = t * (on ? 1.6 : 0.3); v.rune.rotation.y = -t * (on ? 2.6 : 0.5);
    v.ring.material.opacity = 0.35 + 0.5 * v.on + (on ? 0.12 * Math.sin(t * 11 + i) : 0); v.rune.material.opacity = 0.25 + 0.6 * v.on; v.pool.material.opacity = 0.5 + 0.35 * v.on;
    v.h.material.opacity = 0.18 + 0.42 * v.on + 0.05 * Math.sin(t * 3 + i); v.h.scale.setScalar(3.4 + 1.4 * v.on + 0.2 * Math.sin(t * 2.3 + i));
    v.shards.forEach((m, j) => { const a = t * (on ? 1.5 : 0.5) + j * TAU / 5 + i, rr = 1.05 + 0.18 * Math.sin(t * 1.7 + j * 2); m.position.set(Math.cos(a) * rr, 0.75 + 0.55 * v.on + 0.22 * Math.sin(t * 2.1 + j * 1.9), Math.sin(a) * rr); m.rotation.y = -a * 2; });
    if (on && Math.random() < 0.3 && nearCam(r.x, r.y, 300)) { const a = Math.random() * TAU, rr = Math.random() * 1.4; FX.add.emit(x + Math.cos(a) * rr, 0.1, z + Math.sin(a) * rr, 0, 1.6 + Math.random() * 1.4, 0, 0.8, 0.14, 0.03, Math.random() < 0.5 ? '#e0a0ff' : '#ff8ad8', 0.85, 0, 0); }
  });
}
function showcaseYaw(dt) {       // the turn the player gave the hero on the pedestal: a drag let go while still turning runs down, an arrow key's step comes in over a moment
  if (SHOW.grab == null && SHOW.vel) { SHOW.yaw += SHOW.vel * dt; SHOW.vel *= Math.exp(-3.4 * dt); if (Math.abs(SHOW.vel) < 0.03) SHOW.vel = 0; }
  if (SHOW.kick) { const k = Math.abs(SHOW.kick) < 0.002 ? SHOW.kick : SHOW.kick * Math.min(1, dt * 12); SHOW.yaw += k; SHOW.kick -= k; }
  return SHOW.yaw;
}

/* ---------- the showcase: the hero alone on the whole screen, in a hall of its own, under a camera the player moves ----------
   A scene of its own (SCV.scene), built the first time it opens and dressed for whoever stands in it (scvTint): the low light of the
   sky, the shards that grow about the dais, the light behind the hero and the motes that drift up all take the colours of the look.
   The hero stands facing one way and the camera goes round it (yaw), up and down (pit) and in and out (dist), each a little behind
   what was asked of it (gy, gp, gd). Moves (scvPlay): 'idle', 'run' and 'atk' go on until another is asked for, and a skill (0, 1,
   2) plays its motion once, after which the last of those goes on again.
   The lobby stands in the same hall (Version 56: scvStage): there the camera is not the player's. It waits low before the hero
   (SCV_LOB), who goes through its moves by itself (scvShow) and turns under a drag as it did on its pedestal (SHOW.yaw), in the
   part of the screen the lobby leaves it (reg, followed a little behind: rs). Seen from there the trees part (scvVista) for what
   lies beyond: two ridges of mountains against the sky and, afloat over the far end of the valley, the great shard (SCV_BIG) with
   its light going up from it, and now and then a shard coming down the sky (fall). All of it in the colours of the look. */
const SCV_LOB = [-0.3, -0.07], SCV_BIG = (() => { const y = SCV_LOB[0], a = 0.085, r = 48; return [(-Math.sin(y) * Math.cos(a) + Math.cos(y) * Math.sin(a)) * r, (-Math.cos(y) * Math.cos(a) - Math.sin(y) * Math.sin(a)) * r]; })();
const SCV_SEQ = [['idle', 4.5], ['atk', 2.4], [0], [1], [2], ['run', 2.3], ['idle', 5.5]];       // what the hero does in the lobby, over and over: a move it goes on with for so many seconds, or a skill's motion once
function scvVista(x, z) { const cx = Math.sin(SCV_LOB[0]) * 9, cz = Math.cos(SCV_LOB[0]) * 9, d = Math.atan2(z - cz, x - cx) - Math.atan2(SCV_BIG[1] - cz, SCV_BIG[0] - cx); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.17; }       // (in the way of the valley, seen from where the lobby's camera waits)
const SCV = { on: false, v: null, key: null, skin: 0, t: 0, mt: 0, mode: 'idle', loop: 'idle', n: -1, kn: 0, yaw: 0, pit: 0, dist: 9, gy: 0, gp: 0, gd: 9, vy: 0, auto: true, hy: null, top: 2, hd: 6, fresh: true, oy: 0, scene: null, cam: null, lob: false, trT: 0, hr: 0, sq: 0, sqT: 0, rs: null, cut: true, glow: '#9fd3ff' };       // (hy: the height of the hero's head, top: of the whole of it, hd: how far off the camera starts, oy: the half of the bar along the bottom)
const SCV_D = [2.3, 14], SCV_P = [-0.08, 0.85], SCV_TOP = 0.012, SCV_HOME = [-0.42, 0.12];
function scvGround() { return 0; }       // (a floor: it was land once)
function scvBuild() {
  const B = SCV, sc = B.scene = new THREE.Scene(); B.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 150);
  /* The hall: a floor of great polished tiles, lit from its middle, under a night with colours in it. Its sky and the seal the hero stands on are
     painted (art/sky.webp, art/seal.webp); the floor is worked out by the card: each tile a little lighter or darker than the next, light running
     in the seams, the sky lying faintly in it toward the far edge. */
  { const U = B.skyU = { tS: { value: null }, uOn: { value: 0 }, uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGl: { value: new THREE.Color() } };
    B.sky = new THREE.Mesh(new THREE.SphereGeometry(72, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tS; uniform float uOn; uniform vec3 uHor, uZen, uLow, uGl; varying vec3 vD;\n${PAINT_DEC}
      void main() { vec3 d = normalize(vD); float e = d.y, h = exp(-max(e, 0.0) * 6.5); vec3 c = mix(uHor, uZen, smoothstep(0.0, 0.55, e)); if (uOn > 0.0) { vec2 q = vec2(atan(d.x, d.z) * 0.47746 + 0.18, clamp(e * 1.18 + 0.03, 0.004, 0.996)); q.x = 0.012 + 0.976 * abs(mod(q.x + 1.0, 2.0) - 1.0); c = mix(c, pdec(texture2D(tS, q).rgb) * 1.12, uOn); }
        c = mix(c, uHor * 0.62, h * 0.70) + uGl * h * 0.018; if (e < 0.0) c = mix(c, uLow, smoothstep(0.0, -0.10, e)); gl_FragColor = vec4(c, 1.0); \n#include <encodings_fragment>\n }` })); B.sky.renderOrder = -2; B.sky.frustumCulled = false; sc.add(B.sky);
    U.tS.value = artTex('sky', '#0a1136', { mirror: 1, flip: 1, plain: 1, then: () => { U.uOn.value = 1; } }); }
  { const n = 300, p = new Float32Array(n * 3), g = new THREE.BufferGeometry();       // stars
    for (let i = 0; i < n; i++) { const a = hash2(i, 1, 71) * TAU, e = 0.16 + Math.pow(hash2(i, 2, 71), 0.8) * 1.3; p[i * 3] = Math.cos(a) * Math.cos(e) * 66; p[i * 3 + 1] = Math.sin(e) * 66; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 66; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    sc.add(B.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, color: lin('#e4ecff'), transparent: true, opacity: 0.7, fog: false, depthWrite: false }))); }
  { const U = B.floorU = { uHor: B.skyU.uHor, uGl: B.skyU.uGl, uT: TIME }, g = new THREE.CircleGeometry(70, 72); g.rotateX(-HP2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: U, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', extensions: { derivatives: true },
      fragmentShader: `uniform vec3 uHor, uGl; uniform float uT; varying vec3 vW;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
      void main() { vec2 x = vW.xz, p = vec2(x.x * 0.921 - x.y * 0.389, x.x * 0.389 + x.y * 0.921), s = vec2(3.15, 2.30), q = p / s + 0.5; vec2 id = floor(q), f = fract(q); vec2 e = (0.5 - abs(f - 0.5)) * s; float d = min(e.x, e.y), aa = fwidth(d) + 0.002, r = length(x), lit = exp(-r * r / 26.0);
        float v = h2(id + 7.0), br = vn(p * 1.3) * 0.6 + vn(p * vec2(5.0, 1.6) + 9.0) * 0.4; vec3 c = mix(vec3(0.0065, 0.026, 0.064), vec3(0.016, 0.205, 0.265), lit) * (0.74 + 0.36 * v + 0.30 * (br - 0.5)); c += vec3(0.02, 0.36, 0.42) * exp(-r * r / 5.0) * 0.42;
        float run = 0.72 + 0.28 * sin(uT * 0.9 - r * 0.8), seam = 1.0 - smoothstep(0.011, 0.011 + aa * 1.3, d), glow = exp(-d * 11.0); vec3 sc = mix(vec3(0.07, 0.78, 0.86), uGl, 0.07); float far = exp(-r / 6.5) * smoothstep(26.0, 8.0, r); c += sc * (seam * (0.015 + 1.25 * far) + glow * 0.22 * far) * run; c += vec3(0.10, 0.42, 0.5) * (1.0 - smoothstep(0.045, 0.045 + aa, abs(d - 0.10))) * 0.05 * far;
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 5.0); c = mix(c, uHor * 0.55, fr * 0.30); c = mix(c, uHor * 0.62, smoothstep(9.0, 40.0, r));       // (toward its edge the floor goes into the dark of the night)
        gl_FragColor = vec4(c, 1.0); \n#include <encodings_fragment>\n }` })); m.renderOrder = -1; sc.add(m);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(9, 40).rotateX(-HP2), new THREE.ShadowMaterial({ color: 0x010814, opacity: 0.55, transparent: true, depthWrite: false })); sh.position.y = 0.012; sh.receiveShadow = true; sh.renderOrder = 1; sc.add(sh);       // (where the hero's shadow falls)
    const seal = B.seal = new THREE.Mesh(new THREE.CircleGeometry(2.55, 64).rotateX(-HP2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); seal.position.y = 0.006; sc.add(seal); { const t = artTex('seal', '#0a3040ff', { clamp: 1, flip: 1, an: 8, then: () => { seal.material.opacity = 1; } }); t.encoding = THREE.sRGBEncoding; seal.material.map = t; }
    for (const [r0, w, op] of [[2.62, 0.022, 0.9], [2.78, 0.008, 0.6]]) { const q = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + w, 120).rotateX(-HP2), new THREE.MeshBasicMaterial({ transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); q.position.y = 0.008; sc.add(q); (B.rings || (B.rings = [])).push(q); } }
  B.shC = new THREE.Color(1, 1, 1); B.shardM = gemMat({ vertexColors: true, emissive: new THREE.Color(1, 1, 1) });       // (its colour is the hero's: scvTint)
  { const S = new PB(); B.halos = [];       // tall shards of the hero's light, standing out past where the camera goes, each clump up through the floor
    [[0.2, 10.6, 1.25], [1.6, 13.8, 1.6], [2.6, 11.4, 1.1], [3.35, 15.2, 1.9], [4.0, 12.2, 1.0], [5.2, 14.5, 1.7], [5.75, 11.0, 1.2]].forEach(([a, r, sz], j) => {
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = -0.04;
      for (let i = 0; i < 7; i++) { const k = sz * (i ? 0.40 + hash2(j, i, 77) * 0.5 : 1.25), q = i * 1.26 + hash2(j, i, 78), d = i ? (0.18 + hash2(j, i, 79) * 0.20) * sz : 0; S.gem(0.19 * k, i % 2 ? '#aebbd0' : '#c9d4e4', { x: x + Math.cos(q) * d, y: y + 0.42 * k, z: z + Math.sin(q) * d, sy: 3.1, rz: -Math.cos(q) * (i ? 0.46 : 0.06), rx: Math.sin(q) * (i ? 0.46 : 0.06), c2: '#ffffff', sh: 0.7 }, (i + j) % 9 + 1); }
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.34, toneMapped: false })); h.position.set(x, y + 0.6 * sz, z); h.scale.set(2.8 * sz, 2.8 * sz, 1); sc.add(h); B.halos.push(h);
    }); sc.add(B.shardG = new THREE.Mesh(S.geo(), B.shardM)); }
  { const n = 96, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));       // motes that drift up, in the colours of the look
    B.motes = []; for (let i = 0; i < n; i++) B.motes.push({ a: Math.random() * TAU, r: 1.4 + Math.random() * 6, y: Math.random() * 4.4, u: 0.18 + Math.random() * 0.3, w: (Math.random() - .5) * 0.25, c: new THREE.Color() });
    B.mo = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: GX.tex.glow, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); B.mo.frustumCulled = false; sc.add(B.mo); }
  { const S = new PB(), g = B.big = new THREE.Group(), W = '#ffffff', sp = (w, h, y, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false, toneMapped: false })); s.scale.set(w, h, 1); s.position.y = y; g.add(s); B.halos.push(s); };       // the great shard, afloat over the far end of the valley: the light about it, the light going up from it and the mist under it are of the hero's colour, as the small ones' is
    const u = 0.4; [[1.95, '#b4c2d8', 0, 0, 0, 3.1, 0.1, -0.06], [1.0, '#a9b8d0', -2.4, -1.5, 0.6, 2.7, -0.24, 0], [0.78, '#b4c2d8', 2.1, 1.3, -0.5, 2.5, 0.3, 0], [0.42, '#c0cde0', 1.5, -4.1, 0.9, 2.2, -0.4, 0], [0.32, '#c0cde0', -1.4, 4.3, -0.4, 2.2, 0.35, 0], [0.25, '#c0cde0', -3.4, 2.2, 0.2, 2, 0.6, 0], [0.21, '#c0cde0', 3.3, -2.3, -0.2, 2, -0.5, 0]].forEach(([r, c, x, y, z, sy, rz, rx], i) => S.gem(r * u, c, { x: x * u, y: y * u, z: z * u, sy, rz, rx, c2: W, sh: 0.75 }, i * 2 + 3));
    B.bigM = gemMat({ vertexColors: true, emissive: new THREE.Color(1, 1, 1), fog: false }); { const m = new THREE.Mesh(S.geo(), B.bigM); m.scale.setScalar(1 / u); g.add(m); }
    sp(30, 30, 0, 0.4); sp(5, 90, 32, 0.46); sp(58, 8, -8.6, 0.2);
    g.position.set(SCV_BIG[0], 10, SCV_BIG[1]); sc.add(g); }
  { B.fall = []; B.fallC = new THREE.Color(1, 1, 1);       // shards coming down the sky: a ribbon of light each, bright at its head
    const g = new THREE.PlaneGeometry(0.36, 11, 1, 8), P = g.attributes.position, C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const k = Math.pow(0.5 - P.getY(i) / 11, 2.6); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = k; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = false; sc.add(m); B.fall.push({ m, wait: 0.6 + i * 1.1 + Math.random(), t: 0, T: 1, p0: new THREE.Vector3(), dir: new THREE.Vector3() }); } }
  { const az = Math.atan2(SCV_BIG[1], SCV_BIG[0]), mk = (hex, sz, op) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.glow, color: lin(hex), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false, toneMapped: false })); q.scale.set(sz, sz, 1); sc.add(q); return q; };       // the sun and the moon, each going up and over its own side of the valley (scvSky)
    B.sun = mk('#ffd9a0', 22, 0.95); B.sun.userData.az = az - 0.5; B.moon = mk('#dfe8ff', 8, 0.9); B.moon.userData.az = az + 0.62; }
  { const g = B.fung = new THREE.Group(), Wd = new PB(), Cp = new PB(), Sf = new PB(), Ms = new PB(); g.visible = false; sc.add(g);       // Golgoth's, for him alone (scvTint): the glade gone to rot. Great caps alight on pale stems, out past where the camera goes, and small ones in the grass about the dais and on its edge, with moss over that; stumps and fallen trunks gone soft, shelves of fungus on them; and spores going up everywhere (scvRender)
    let sd = 9; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rs = (a, b) => a + (b - a) * rr(); B.fungH = [];
    const shroom = (x, z, h, cr, lean, an, lit, y0) => {       // a stem h high leaning out by lean toward an, and on it a cap cr across (Cp: in the colour of his caps) with its gills in shadow under it
      const y = y0 != null ? y0 : scvGround(x, z) - 0.04, a = [x, y, z], t = [x + Math.cos(an) * lean, y + h, z + Math.sin(an) * lean], ln = Math.hypot(t[0] - x, h, t[2] - z), o = { x: t[0], y: t[1], z: t[2], rz: -Math.asin(clamp((t[0] - x) / ln, -1, 1)), rx: Math.atan2((t[2] - z) / ln, h / ln) };
      cylOn(Wd, h * 0.075, h * 0.05, '#d4ccb6', a, t, { c2: '#ece6d4', sh: 0.7 }, 8);
      Cp.dome(cr, '#c4c4c4', Object.assign({ sy: 0.55, c2: '#ffffff', sh: 0.75 }, o), Math.PI / 2, 14, 4); Wd.cyl(cr * 0.95, cr * 0.4, cr * 0.16, '#3a2e26', o, 14);
      if (lit) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, toneMapped: false })); q.position.set(t[0], t[1] + cr * 0.2, t[2]); q.scale.set(cr * 4.2, cr * 3.2, 1); g.add(q); B.fungH.push(q); }
    };
    const shelf = (x, y, z, nx, nz, r) => Sf.cyl(r, r * 1.06, 0.05 * r / 0.2, '#ffffff', { x, y, z, ry: Math.atan2(nx, nz), sz: 0.6, c2: '#ffffff', sh: 0.72 }, 12);       // a bracket of fungus standing out along (nx, nz)
    for (let i = 0; i < 16; i++) {       // the great ones, some with a few small ones at their feet
      const an = (i + rs(-0.3, 0.3)) / 16 * TAU, r = rs(8.2, 12.5), x = Math.cos(an) * r, z = Math.sin(an) * r; if (scvVista(x, z)) continue;
      const h = rs(1.6, 3.6); shroom(x, z, h, h * rs(0.42, 0.55), rs(0.1, 0.5), rs(0, TAU), true);
      if (rr() < 0.5) for (let j = 0; j < 2; j++) { const q = rs(0, TAU), d = rs(0.7, 1.3), h2 = h * rs(0.3, 0.55); shroom(x + Math.cos(q) * d, z + Math.sin(q) * d, h2, h2 * rs(0.45, 0.6), rs(0.1, 0.4), q, false); }
    }
    for (let i = 0; i < 26; i++) { const an = rs(0, TAU), r = rs(2.15, 3.6), h = rs(0.12, 0.34); shroom(Math.cos(an) * r, Math.sin(an) * r, h, h * rs(0.45, 0.7), rs(0, 0.08), rs(0, TAU), false); }       // small ones in the grass about the dais
    for (const [an, r, s] of [[0.6, 5.2, 1], [2.3, 6.1, 1.3], [3.7, 5.0, 0.9], [5.2, 6.4, 1.2]]) {       // stumps gone soft, with roots out over the ground and shelves of fungus up them
      const x = Math.cos(an) * r, z = Math.sin(an) * r, y = scvGround(x, z) - 0.05; if (scvVista(x, z)) continue;
      Wd.cyl(0.38 * s, 0.48 * s, 0.9 * s, '#4a3a2a', { x, y: y + 0.45 * s, z, c2: '#5d4a35', sh: 0.65 }, 9).cyl(0.36 * s, 0.38 * s, 0.06 * s, '#7a6448', { x, y: y + 0.92 * s, z }, 9);
      Ms.sph(0.3 * s, '#3f6a2c', { x, y: y + 0.93 * s, z, sy: 0.3, c2: '#6f973c', sh: 0.7 }, 8, 5);
      for (let j = 0; j < 4; j++) { const q = j * 1.57 + rs(-0.4, 0.4); spikeOn(Wd, 0.12 * s, '#3d2e20', [x + Math.cos(q) * 0.35 * s, y + 0.2 * s, z + Math.sin(q) * 0.35 * s], [x + Math.cos(q) * 0.85 * s, y - 0.02, z + Math.sin(q) * 0.85 * s], { c2: '#4a3a2a' }, 5); }
      for (let j = 0; j < 3; j++) { const q = rs(0, TAU), d = 0.42 * s; shelf(x + Math.cos(q) * d, y + (0.25 + j * 0.22) * s, z + Math.sin(q) * d, Math.cos(q), Math.sin(q), 0.2 * s); }
      shroom(x, z, 0.25 * s, 0.14 * s, 0.05, rs(0, TAU), false, y + 0.95 * s);
    }
    for (const [an, r, ln, ry] of [[1.4, 6.6, 3.2, 0.4], [4.4, 7.2, 3.8, -0.6], [5.9, 5.6, 2.4, 1.1]]) {       // and trunks fallen and gone soft, moss along the top of them and fungus down their sides
      const x = Math.cos(an) * r, z = Math.sin(an) * r, y = scvGround(x, z), ax = Math.cos(ry), az = -Math.sin(ry); if (scvVista(x, z)) continue;
      Wd.cyl(0.3, 0.36, ln, '#4d3b29', { x, y: y + 0.26, z, rz: HP2, ry, c2: '#5f4a33', sh: 0.6 }, 9); Ms.sph(0.24, '#3f6a2c', { x, y: y + 0.5, z, sx: ln * 1.7, sy: 0.32, ry, c2: '#6f973c', sh: 0.7 }, 9, 5);
      for (let j = -1; j <= 1; j++) { const sd2 = j & 1 ? 1 : -1, px = x + ax * j * ln * 0.3 + az * sd2 * 0.32, pz = z + az * j * ln * 0.3 - ax * sd2 * 0.32; shelf(px, y + 0.32, pz, az * sd2, -ax * sd2, 0.17); }
    }
    const wm = Wd.mesh(GX.mat.vc); wm.receiveShadow = true; g.add(wm); const mm = Ms.mesh(GX.mat.vc); mm.receiveShadow = true; g.add(mm);
    B.fungCapM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); g.add(new THREE.Mesh(Cp.geo(), B.fungCapM));
    B.fungShelfM = new THREE.MeshLambertMaterial({ vertexColors: true }); g.add(Sf.mesh(B.fungShelfM));
    const n = 150, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); B.fsp = [];       // the spores
    for (let i = 0; i < n; i++) B.fsp.push({ a: rr() * TAU, r: 1.2 + Math.pow(rr(), 0.7) * 11, y: rr() * 5.2, u: 0.12 + rr() * 0.25, w: (rr() - 0.5) * 0.12, ph: rr() * TAU });
    B.fspM = new THREE.PointsMaterial({ size: 0.11, map: GX.tex.glow, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); B.fspP = new THREE.Points(pg, B.fspM); B.fspP.frustumCulled = false; g.add(B.fspP); }
  sc.add(B.hemi = new THREE.HemisphereLight(lin('#b8cadb'), lin('#1f5a66'), 0.62));
  { const k = B.kl = new THREE.DirectionalLight(lin('#ffe4c0'), 0.95), c = k.shadow.camera; k.position.set(-4.5, 8.5, 5.5); k.target.position.set(0, 0.9, 0); sc.add(k); sc.add(k.target);       // the light the hero is seen by, and its shadow on the dais
    k.castShadow = true; k.shadow.mapSize.set(2048, 2048); c.left = c.bottom = -3.6; c.right = c.top = 3.6; c.near = 2; c.far = 26; c.updateProjectionMatrix(); k.shadow.bias = -0.0005; k.shadow.normalBias = 0.02; }
  B.rim = new THREE.DirectionalLight(lin('#ffffff'), 0.75); B.rim.position.set(3.5, 4.5, -6.5); sc.add(B.rim);       // and the light behind it, of its own colour (scvTint)
  { const f = new THREE.DirectionalLight(lin('#9ec3ff'), 0.22); f.position.set(6, 2.5, 2); sc.add(f); }
  sc.fog = new THREE.Fog(lin('#22323a'), 14, 46); scvShards();
}
/* It is always night in the hall. SCV_NIGHT: the sky low down, overhead and under the edge of the floor; how much of the look's colour is in the low
   sky; the stars; the light of the sky, its strength and colour; the light the hero is seen by, its colour and strength. */
const SCV_NIGHT = ['#1c5a9a', '#0a1136', '#07182c', 0.06, 0.85, 0.80, '#c3d2f2', '#fff2df', 1.06];
/* The shards of the hall in paint, once the painted crystals are here (KEEP): the great one, and the clumps that stand out past the floor's middle. */
function scvShards() {
  const B = SCV, P = KEEP[0]; if (!B.scene || !P || B.shP) return; B.shP = 1; const M = shardMat(P.tex, B.shC), G = new THREE.Group(), q = (g, x, y, z, s, rx, rz, ry, m) => { const o = new THREE.Mesh(g, m || M); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz); return o; };
  [[0.2, 10.6, 1.25], [1.6, 13.8, 1.6], [2.6, 11.4, 1.1], [3.35, 15.2, 1.9], [4.0, 12.2, 1.0], [5.2, 14.5, 1.7], [5.75, 11.0, 1.2]].forEach(([a, r, sz], j) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; G.add(q(P.geo.c2, x, 0.78 * sz * 0.62, z, 0.62 * sz, 0, 0.05, j * 1.3)); for (let i = 0; i < 4; i++) { const b = i * 1.57 + j, d = 0.62 * sz; G.add(q(P.geo.c3, x + Math.cos(b) * d, 0.42 * sz, z + Math.sin(b) * d, (1.5 + hash2(j, i, 77) * 1.1) * sz, Math.sin(b) * 0.5, -Math.cos(b) * 0.5, b)); } });
  B.scene.add(G); B.shardG.visible = false; const old = B.big.children[0], N = shardMat(P.tex, B.shC, false), H = new THREE.Group(); H.add(q(P.geo.c2, 0, 0, 0, 4.6, 0.06, 0.1, 0.4, N));
  [[-2.9, -2.0, 0.6, 5.6, -0.24], [2.6, 1.5, -0.5, 4.8, 0.3], [1.9, -4.8, 0.9, 3.0, -0.4], [-1.8, 5.2, -0.4, 2.6, 0.35], [-3.9, 2.6, 0.2, 2.1, 0.6], [3.9, -2.7, -0.2, 1.8, -0.5]].forEach(([x, y, z, s, rz], i) => H.add(q(P.geo.c3, x, y, z, s * 1.6, 0, rz, i, N))); B.big.remove(old); B.big.children.unshift(H); H.parent = B.big;
}
function scvSky() {       // the sky, the fog and the light, as the look has them
  const B = SCV, N = SCV_NIGHT, U = B.skyU, to = (u, c) => u.value.copy(c).convertSRGBToLinear(), hor = new THREE.Color(N[0]).lerp(new THREE.Color(B.glow), N[3]);
  to(U.uHor, hor); to(U.uZen, new THREE.Color(N[1])); to(U.uLow, new THREE.Color(N[2])); to(U.uGl, new THREE.Color(B.glow));
  B.scene.fog.color.copy(hor).multiplyScalar(0.8).convertSRGBToLinear();
  B.stars.material.opacity = N[4]; B.hemi.intensity = N[5]; B.hemi.color.copy(lin(N[6])); B.kl.color.copy(lin(N[7])); B.kl.intensity = N[8]; for (const r of B.rings) r.material.color.copy(new THREE.Color('#4fe6ee').lerp(new THREE.Color(B.glow), 0.35).convertSRGBToLinear());
  const z = B.moon.userData.az, e = 0.44; B.sun.visible = false; B.moon.position.set(Math.cos(z) * Math.cos(e) * 64, Math.sin(e) * 64, Math.sin(z) * Math.cos(e) * 64);
}
function scvTint(key, skin) {       // the glade in the colours of a look: the sky low down and the fog (scvSky), the shards, the light behind the hero and the motes
  const B = SCV, L = heroLook(key, skin), s = SKINS[key][skin] || {}, glow = L.glow || L.trim || '#9fd3ff';
  B.glow = glow; scvSky();
  B.shardM.color.copy(lin(glow)); B.shardM.emissive.copy(lin(glow)); for (const h of B.halos) h.material.color.copy(lin(glow));
  B.rim.color.copy(new THREE.Color(glow).lerp(new THREE.Color('#ffffff'), 0.35).convertSRGBToLinear());
  B.shC.copy(new THREE.Color(glow).lerp(new THREE.Color('#ffffff'), 0.06).convertSRGBToLinear());
  B.bigM.color.copy(new THREE.Color(glow).lerp(new THREE.Color('#ffffff'), 0.22).convertSRGBToLinear()); B.bigM.emissive.copy(B.bigM.color); B.fallC.copy(new THREE.Color(glow).lerp(new THREE.Color('#ffffff'), 0.5).convertSRGBToLinear());
  const mc = [s.aura || glow].concat(s.sk || HEROES[key].skills.map(q => q.c)); B.motes.forEach((m, i) => m.c.set(mc[i % mc.length]).convertSRGBToLinear());
  zkGlade(B, key, skin);
  B.fung.visible = key === 'golgoth'; if (B.fung.visible) { const cp = lin(L.cap || glow); B.fungCapM.color.copy(cp); for (const h of B.fungH) h.material.color.copy(cp); B.fungShelfM.color.copy(lin(L.shelf || '#e08a3a')); B.fspM.color.copy(lin(L.spore || glow)); }       // (Golgoth's wood gone to rot, in the colours of his look)
}
function zkGlade(B, key, skin) {       // Zarek's glade, for him alone: his grounding rods and spires stood by turns in a ring behind the dais, lightning leaping between their heads now and then (in the colours of his look)
  if (B.zk) { B.scene.remove(B.zk); B.zk.traverse(x => { if (x.material && x.userData.own !== 0) x.material.dispose(); }); B.zk = null; }
  if (key !== 'zarek' || !B.scene) return;
  const L = heroLook(key, skin), c = skinColor(key, skin, 3), g = B.zk = new THREE.Group(); B.zkS = []; B.zkT = 0; B.zkOn = -1;
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.14 + i * 0.18), r = 4.8 + (i % 2) * 1.2, x = Math.cos(a) * r, z = Math.sin(a) * r, S = i % 2 ? zkSpire(L, c) : zkRod(L, L.bolt2 || '#ffd25a'), k = i % 2 ? 1.35 : 1.75; S.g.position.set(x, scvGround(x, z) - 0.05, z); S.g.scale.setScalar(k); S.top = S.h * k; g.add(S.g); B.zkS.push(S); }
  B.zkZ = [0, 1, 2].map(i => zkZig(g, 8, i % 2 ? (L.bolt2 || '#ffd25a') : (L.bolt || c), 0.9)); B.scene.add(g);
}
function zkGladeRun(B, dt) {
  B.zkS.forEach((S, i) => { const b = 0.5 + 0.5 * Math.sin(B.t * 3 + i * 1.7); S.crys.material.opacity = 0.45 + 0.3 * b; S.gl.scale.setScalar(2 + 0.6 * b); });
  B.zkOn -= dt; if (B.zkOn < -1.4 - Math.random() * 2.5) B.zkOn = 0.3 + Math.random() * 0.45;       // (a burst of it, and a while quiet)
  B.zkT -= dt; if (B.zkT > 0) return; B.zkT = 0.05; const on = B.zkOn > 0, n = B.zkS.length;
  B.zkZ.forEach((Z, j) => { const op = on ? 0.7 + 0.3 * Math.random() : 0; Z.mat.opacity = op; Z.core.opacity = op; if (!on) return;
    const i0 = (j + (Math.random() < 0.5 ? 0 : 1)) % (n - 1), S0 = B.zkS[i0], S1 = B.zkS[i0 + 1], A = S0.g.position, C = S1.g.position; zkLay(Z, A.x, A.y + S0.top, A.z, C.x, C.y + S1.top, C.z, 0.06, 0.12); });
}
function scvSet(key, skin) {       // the hero in the hall: a model of its own (the pedestal keeps its own)
  const B = SCV; skin |= 0;
  if (B.v) { B.scene.remove(B.v.o); B.v.mat.dispose(); if (B.v.wg) { wingsDrop(B.v.wg); B.v.wg = null; } }
  if (B.key !== key) B.fresh = true;
  B.key = key; B.skin = skin; B.hy = null; B.v = heroInstance(key, skin); B.v.o.position.y = SCV_TOP; B.v.o.scale.setScalar(B.v.size || 1); B.v.clipT = 9; B.v.o.visible = !!B.v.fig || !FIG.want[key]; B.scene.add(B.v.o);       // (one bigger than the rest, as big on the dais as in the field)
  B.mode = B.loop; B.mt = 0; B.n = -1; B.kn = 0; B.sg = 0; scvTint(key, skin);
}
function scvOpen(key, skin) {
  const B = SCV; if (!GX.ok) return false; if (!B.scene) scvBuild();
  B.loop = 'idle'; scvSet(key, skin); B.on = true; B.t = 0; B.auto = true; B.vy = 0;
  B.yaw = SCV_HOME[0] + 0.55; B.pit = SCV_HOME[1] + 0.1; B.dist = B.gd = 10; B.gy = SCV_HOME[0]; B.gp = SCV_HOME[1]; B.fresh = true;       // it opens with the camera coming in round the hero (to hd, once the hero has been measured)
  B.lob = false; B.trT = 0; B.hr = 0; B.cut = true;
  return true;
}
function scvStage(lob, first) {       // the hall as the lobby has it (the camera waiting before the hero, who shows its moves by itself), or as the Heroes view has it (the camera in the player's hand): the camera goes over from the one to the other
  const B = SCV; if (!first && B.lob === lob) return; B.lob = lob; B.trT = 1.8; B.vy = 0; B.loop = 'idle'; scvPlay('idle');
  if (lob) { B.auto = false; B.sq = 0; B.sqT = 0; if (first) { B.hr = SCV_LOB[0] - 0.08; B.yaw = SCV_LOB[0] + 0.22; B.pit = SCV_LOB[1] + 0.07; B.dist = 11; } }
  else { B.auto = true; B.gy = SCV_HOME[0] + Math.round((B.yaw - SCV_HOME[0]) / TAU) * TAU; B.gp = SCV_HOME[1]; B.home = true; }
}
function scvShow(dt) {       // the lobby: the hero's moves, one after the other
  const B = SCV, q = SCV_SEQ[B.sq]; B.sqT += dt;
  if (typeof q[0] === 'number' ? B.sqT > 0.25 && typeof B.mode !== 'number' : B.sqT >= q[1]) { B.sq = (B.sq + 1) % SCV_SEQ.length; B.sqT = 0; const m = SCV_SEQ[B.sq][0]; if (typeof m === 'number') B.loop = 'idle'; scvPlay(m); }
}
function scvHome() { const B = SCV; B.gy = SCV_HOME[0] + Math.round((B.yaw - SCV_HOME[0]) / TAU) * TAU; B.gp = SCV_HOME[1]; B.gd = B.hd; B.home = true; B.vy = 0; }
function scvOff() {
  const B = SCV; if (!B.on) return; B.on = false;
  if (B.v) { B.scene.remove(B.v.o); B.v.mat.dispose(); if (B.v.wg) { wingsDrop(B.v.wg); B.v.wg = null; } B.v = null; B.key = null; }
  applyQuality();       // the battlefield's own sharpness again
}
function scvPlay(m) { const B = SCV, v = B.v; if (!v) return; if (typeof m === 'number') v.clipT = 9; else B.loop = m; B.mode = m; B.mt = 0; B.n = -1; if (m === 'idle') v.idle = IDLE_AT; }
function scvPose(v, dt) {       // the move asked for, as the pedestal plays it (see showcaseRender): a chain of three, a kneel, a turn on the spot, wings
  const B = SCV, h = HEROES[v.key], t = (B.t += dt), q = (B.mt += dt), m = B.mode; let kneel = 0, wing = -1, siege = 0, form = 0;
  _st.moving = m === 'run'; _st.speed = 2.5; _st.cast = 0; _st.dash = _st.leap = _st.spin = _st.stun = _st.recall = _st.busy = false; _st.air = 0; _st.dead = 0;
  if (m === 'atk') { const n = Math.floor(q / 0.8); if (n !== B.n) { B.n = n; v.clipT = 0; v.clipDur = 0.62; v.alt ^= 1; v.av = n % 3; } }
  else if (typeof m === 'number') {
    if (m === 0 && h.skills[0].chain) { const sub = Math.min(2, Math.floor(q / 0.4)); if (sub !== B.n) { B.n = sub; startClip(v, sub === 0 ? 0 : sub === 1 ? 3 : 9); } }
    else if (B.n < 0) { B.n = 0; startClip(v, m === 3 ? 12 : m); }       // (3: a fourth skill, whose clip is the twelfth: see castI)
    if (m === 1 && h.kneel && q < 1.6) kneel = 1;
    if (m === 2 && h.cannon && q < 2.0) siege = 1;
    _st.spin = m === 2 && !v.clip && q < 0.9 && HERO_CLIPS[v.key][2] === null;
    if (m === 2 && h.wings) wing = q; if (m === 2 && h.forms && q > 0.3 && q < 3.6) form = 1;       // (one of two forms shows the other)
    if (q > (m === 2 && h.forms ? 3.9 : m === 2 && h.wings ? 2.7 : m === 2 && h.cannon ? 2.5 : m === 1 && h.kneel ? 2.1 : 1.3) && !v.clip) { B.mode = B.loop; B.mt = 0; B.n = -1; }
  }
  if (h.forms && (v.form | 0) !== form) applyForm(v, form);
  v.clipT += dt; _st.atk = v.clipT < v.clipDur ? v.clipT / v.clipDur : -1;
  B.kn += (kneel - B.kn) * Math.min(1, dt * 9); _st.kneel = B.kn > 0.003 ? B.kn : 0;
  B.sg = (B.sg || 0) + (siege - (B.sg || 0)) * Math.min(1, dt * 8); _st.siege = B.sg > 0.003 ? B.sg : 0;
  animHero(v, _st, t, dt); v.o.rotation.y = 0;
  if (wing >= 0 && wing < 2.1) { const W = v.wg || (v.wg = wingsMake(skinColor(v.key, v.skin, 2))); if (!W.g.parent) v.b.spine.add(W.g); const op = Math.min(1, wing / 0.36), snap = 1 + 2.4 * Math.pow(op - 1, 3) + 1.4 * Math.pow(op - 1, 2); W.g.visible = true; wingsPose(W, snap * smooth(Math.min(1, (2.1 - wing) / 0.45)), t, { run: v.runK || 0, beat: 0, dash: false, dim: 1 }); }
  else if (v.wg) v.wg.g.visible = false;
}
/* The hall leans with the phone (Version 58). LEAN takes what the device says of how it is held (deviceorientation: beta, front
   to back, and gamma, side to side), turned into the game's own frame (the screen may be on its side, and the game's frame turned
   on the screen: LAND), and measured from how it has been held of late (bx, by, which follow slowly: however the phone is held is
   level after a few seconds). x and y, each -1 to 1 and a little behind, lean the camera to one side and up or down. Where the
   browser asks leave for it first (iOS), it is asked at the first touch of the menu. Not for those who asked for less motion. */
const LEAN = { on: false, asked: false, x: 0, y: 0, tx: 0, ty: 0, bx: null, by: null, t: 0 };
function tiltIn(e) {
  if (e.beta == null || e.gamma == null) return; const T = LEAN, o = (screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : +window.orientation || 0);
  let sx = e.gamma, sy = e.beta; if (o === 90) { sx = e.beta; sy = -e.gamma; } else if (o === 270 || o === -90) { sx = -e.beta; sy = e.gamma; } else if (o === 180) { sx = -e.gamma; sy = -e.beta; }
  if (LAND.on) { const q = sx; if (LAND.flip) { sx = -sy; sy = q; } else { sx = sy; sy = -q; } }       // (the game's frame turned on the screen)
  const now = performance.now(), dt = Math.min(0.5, (now - T.t) / 1000); T.t = now;
  if (T.bx == null || Math.abs(sx - T.bx) > 50 || Math.abs(sy - T.by) > 50) { T.bx = sx; T.by = sy; }       // (the first word, or the phone turned right over: level is where it is now)
  const k = 1 - Math.exp(-dt * 0.35); T.bx += (sx - T.bx) * k; T.by += (sy - T.by) * k;
  T.tx = clamp((sx - T.bx) / 16, -1, 1); T.ty = clamp((sy - T.by) / 16, -1, 1); T.on = true;
}
function tiltBind() {
  if (typeof DeviceOrientationEvent === 'undefined' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  window.addEventListener('deviceorientation', tiltIn);       // (heard at once where no leave is needed; where it is, nothing comes until it is given)
  if (typeof DeviceOrientationEvent.requestPermission !== 'function') return;
  const ask = () => { if (LEAN.asked || LEAN.on || UI.state !== 'menu') return; LEAN.asked = true; document.removeEventListener('pointerup', ask, true); try { DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) { /* not to be had */ } };
  document.addEventListener('pointerup', ask, true);
}
/* A still of the hall without its hero, softened: what stands behind the sheet a match begins under (loadShow, in the ui).
   Seen from where the lobby's camera waits, the great shard in the middle of it, the sky as the hour has it. Drawn into the game's
   own picture (which the next frame draws over), copied out small, and smoothed by being made smaller still and large again.
   null where there is no hall to draw. */
function scvStill() {
  const B = SCV; if (!GX.ok || !B.scene || !(V.vw > 8) || !(V.vh > 8)) return null; sizeDo();
  const c = B.sc || (B.sc = new THREE.PerspectiveCamera(30, 1, 0.1, 150)), v = B.v, r = GX.r;
  c.aspect = V.vw / V.vh; c.position.set(Math.sin(SCV_LOB[0]) * 8, 2.4, Math.cos(SCV_LOB[0]) * 8); c.lookAt(SCV_BIG[0], 8, SCV_BIG[1]); c.updateProjectionMatrix();
  if (v) v.o.visible = false; r.setScissorTest(false); r.setViewport(0, 0, V.vw, V.vh); r.render(B.scene, c); if (v) v.o.visible = true;
  const w = 480, h = clamp(Math.round(w * V.vh / V.vw), 96, 960), mk = (x, y) => { const e = document.createElement('canvas'); e.width = Math.max(1, x); e.height = Math.max(1, y); const g = e.getContext('2d'); g.imageSmoothingQuality = 'high'; return [e, g]; };
  const [a, ga] = mk(w, h), [b, gb] = mk(w >> 1, h >> 1);
  ga.drawImage(r.domElement, 0, 0, w, h); gb.drawImage(a, 0, 0, b.width, b.height); ga.drawImage(b, 0, 0, w, h);
  return a;
}
function scvRender(dt) {
  const B = SCV, v = B.v; if (!v) return;
  { const T = LEAN, k = 1 - Math.exp(-dt * 6); if (performance.now() - T.t > 1500) T.tx = T.ty = 0; T.x += (T.tx - T.x) * k; T.y += (T.ty - T.y) * k; }
  const pr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2, PACE.weak ? 1.25 : 2, Math.sqrt(4.2e6 / (V.vw * V.vh)))) * RES[PACE.lob];       // one hero and a hall: drawn as sharp as the screen allows, whatever the battlefield is drawn at
  if (Math.abs(GX.r.getPixelRatio() - pr) > 0.01) GX.r.setPixelRatio(pr);
  if (B.lob) scvShow(dt);
  scvPose(v, dt);
  { const man = B.lob && SHOW.man, to = man ? showcaseYaw(dt) : B.lob ? SCV_LOB[0] - 0.08 + Math.sin(B.t * 0.5) * 0.3 : 0, d = to - B.hr;       // which way the hero stands: as the player turned it in the lobby (or, left alone, a little this way and that before the camera); in the Heroes view always the same way, the camera going round it
    if (man) B.hr = to; else B.hr += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 5));
    v.o.rotation.y = B.hr; }
  if (B.hy == null) {       // the hero measured: where its head is, and (over its first seconds, as it settles into its stance and what it does standing) how high it reaches with whatever it holds up
    const p = new THREE.Vector3(); v.o.updateMatrixWorld(true); (v.b.head || v.o).getWorldPosition(p);
    B.hy = clamp(p.y, SCV_TOP + 0.9, SCV_TOP + 3.2); B.top = B.hy + 0.3; B.mt0 = 0;
  }
  if (B.mt0 < 6 && typeof B.mode !== 'number') { B.mt0 += dt; v.o.updateMatrixWorld(true); B.top = v.fig ? SCV_TOP + ((v.fig.rig.top || 2) + 0.20 + v.hover) * (v.size || 1) : Math.max(B.top, Math.min(SCV_TOP + 4.2, (B.bx || (B.bx = new THREE.Box3())).setFromObject(v.o).max.y)); }
  const R0 = B.reg && B.reg.x1 - B.reg.x0 > 40 && B.reg.y1 - B.reg.y0 > 40 ? B.reg : { x0: 0, x1: V.vw, y0: 0, y1: V.vh }, R = B.rs || (B.rs = { x0: 0, x1: 1, y0: 0, y1: 1 }), kr = B.cut ? 1 : 1 - Math.exp(-dt * 7); B.cut = false;
  R.x0 += (R0.x0 - R.x0) * kr; R.x1 += (R0.x1 - R.x1) * kr; R.y0 += (R0.y0 - R.y0) * kr; R.y1 += (R0.y1 - R.y1) * kr;       // (followed a little behind, so that going from the lobby to the Heroes view and back the hero is not thrown from one place to another)
  const tv = 2 * Math.tan(15 * Math.PI / 180), Hh = B.top - SCV_TOP;       // (the part of the screen the hero is to stand in: see scaseFrame)
  B.hd = clamp(Math.max(Hh / (0.95 * clamp((R.y1 - R.y0) / V.vh, 0.25, 1) * tv), 0.62 * Hh / (0.92 * clamp((R.x1 - R.x0) / V.vw, 0.15, 1) * tv * V.vw / V.vh)), 4.2, 12.5);       // how far off the whole hero fills most of that part, high and wide
  if (B.fresh) { B.home = true; B.fresh = false; }       // (the camera goes there when a hero comes, not for another look)
  if (B.home) B.gd = B.hd;       // and keeps to it as the hero is measured, until it is taken in or out
  if (B.lob) { B.gy = SCV_LOB[0] + Math.round((B.yaw - SCV_LOB[0]) / TAU) * TAU + Math.sin(B.t * 0.23) * 0.045; B.gp = SCV_LOB[1] + Math.sin(B.t * 0.17 + 1) * 0.008; B.gd = B.hd; }       // the lobby's camera: where it waits, never quite still
  const slow = B.lob || B.trT > 0; if (B.trT > 0) B.trT -= dt;
  if (B.auto) B.gy += dt * 0.2;
  if (B.vy) { B.gy += B.vy * dt; B.vy *= Math.exp(-3.2 * dt); if (Math.abs(B.vy) < 0.01) B.vy = 0; }
  B.gp = clamp(B.gp, SCV_P[0], SCV_P[1]); B.gd = clamp(B.gd, SCV_D[0], SCV_D[1]);
  const k = 1 - Math.exp(-dt * (slow ? 3 : 11)), kd = 1 - Math.exp(-dt * (slow ? 3 : 5)); B.yaw += (B.gy - B.yaw) * k; B.pit += (B.gp - B.pit) * k; B.dist += (B.gd - B.dist) * kd;
  const zf = smooth((B.hd - B.dist) / (B.hd - SCV_D[0])), ty0 = (SCV_TOP + B.top) / 2, ty = ty0 + (B.hy + 0.2 - ty0) * zf, cp = Math.cos(B.pit), c = B.cam;       // close in, the camera looks at the face rather than the middle of the body
  { const yw = B.yaw + LEAN.x * 0.12, pt = clamp(B.pit + LEAN.y * 0.05, -0.12, 1), cq = Math.cos(pt); c.aspect = V.vw / V.vh; c.position.set(Math.sin(yw) * cq * B.dist, Math.max(0.35, ty + Math.sin(pt) * B.dist), Math.cos(yw) * cq * B.dist); c.lookAt(0, ty, 0); }       // (leaning with the phone: LEAN)
  c.setViewOffset(V.vw, V.vh, V.vw / 2 - (R.x0 + R.x1) / 2, V.vh / 2 - (R.y0 + R.y1) / 2, V.vw, V.vh); c.updateProjectionMatrix();       // (the picture moved so that the hero stands in the middle of that part)
  for (let i = 0, M = B.motes, P = B.mo.geometry.attributes.position, C = B.mo.geometry.attributes.color; i < M.length; i++) {
    const m = M[i]; m.y += m.u * dt; if (m.y > 4.6) { m.y = 0.05; m.a = Math.random() * TAU; m.r = 1.4 + Math.random() * 6; }
    const a = m.a + B.t * m.w, f = Math.min(1, m.y / 0.7) * Math.min(1, (4.6 - m.y) / 1.5) * (0.6 + 0.4 * Math.sin(B.t * 2.3 + i * 1.7)), x = Math.cos(a) * m.r, z = Math.sin(a) * m.r;
    P.setXYZ(i, x, m.y + scvGround(x, z), z); C.setXYZ(i, m.c.r * f, m.c.g * f, m.c.b * f);
  }
  B.mo.geometry.attributes.position.needsUpdate = true; B.mo.geometry.attributes.color.needsUpdate = true;
  if (B.zk) zkGladeRun(B, dt);
  if (B.fung.visible) { const P = B.fspP.geometry.attributes.position; for (let i = 0; i < B.fsp.length; i++) { const m = B.fsp[i]; m.y += m.u * dt; if (m.y > 5.2) { m.y = 0; m.a = Math.random() * TAU; } const a = m.a + B.t * m.w, x = Math.cos(a) * m.r + Math.sin(B.t * 0.7 + m.ph) * 0.15, z = Math.sin(a) * m.r; P.setXYZ(i, x, m.y + scvGround(x, z), z); } P.needsUpdate = true; B.fungH.forEach((h, i) => { h.material.opacity = 0.42 + 0.12 * Math.sin(B.t * 1.3 + i * 1.7); }); }       // (Golgoth's spores going up, and the light of his caps breathing)
  B.big.position.y = 10 + Math.sin(B.t * 0.4) * 0.35; B.big.children[0].rotation.y = B.t * 0.07;
  for (const f of B.fall) {
    if (f.wait > 0) {
      f.wait -= dt; if (f.wait > 0) continue;
      const az = Math.atan2(SCV_BIG[1], SCV_BIG[0]) + (Math.random() - 0.5) * 2.2, el = 0.3 + Math.random() * 0.55, r = 62;
      f.p0.set(Math.cos(az) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(az) * Math.cos(el) * r); f.m.position.copy(f.p0); f.m.lookAt(0, 0, 0); f.m.rotateZ((Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.4));
      f.dir.set(0, -1, 0).applyQuaternion(f.m.quaternion); f.t = 0; f.T = 0.8 + Math.random() * 0.6; f.m.visible = true;
    }
    f.t += dt; const u = f.t / f.T; if (u >= 1) { f.m.visible = false; f.wait = 1 + Math.random() * 4.5; continue; }
    f.m.position.copy(f.p0).addScaledVector(f.dir, u * 17); f.m.material.color.copy(B.fallC).multiplyScalar(Math.pow(Math.sin(u * Math.PI), 0.7));
  }
  GX.r.setScissorTest(false); GX.r.setViewport(0, 0, V.vw, V.vh); GX.r.render(B.scene, c);
}
