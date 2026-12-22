/* ============================================================
   Sounds that are recordings.

   Every other sound of the game is made in the page as it plays (SND). A hero in SFX_MAP has recordings besides: one file
   with all of them in it (made by tools/sfx_build.js, which also writes where each lies: SFX_AT), fetched when the hero is
   first met and not waited for. Until it is here, and wherever it cannot be had, the hero sounds as before.

   Like the voices they belong to the screen and not to the game: they are hung on what the sim already tells the view (a
   named skill effect or another effect of the hero's own: sfxFx) and on what can be read off the hero each frame (a blow
   begun, a kneel, a buff grown longer: sfxWatch). Once a hero's recordings are here, the made sounds they stand in for are
   left out for that hero's own casts (hush, or the cast itself: sfxHush, asked by playWorldSfx).
   ============================================================ */
const SFX_AT = /*AT<*/{odile: {file: 'sfx/odile.mp3', at: {anneal_loop: [0.25,2.46,1.23], anneal_rise: [2.96,1.443], anneal_start: [4.653,0.867], atk_hit_keen: [5.77,0.751], atk_swing0: [6.771,0.431], atk_swing1: [7.452,0.554], glasswalk_cut: [8.256,0.401], glasswalk_in: [8.908,0.538], glasswalk_out: [9.695,0.427], glasswalk_turn: [10.372,0.337], quicksilver_cast: [10.959,1.212], quicksilver_extend: [12.422,0.613], quicksilver_loop: [13.285,3.5,1.75], twin_strike: [17.035,0.895]}}, vance: {file: 'sfx/vance.mp3', at: {atk_hit: [0.25,0.487], atk_shot: [0.987,0.461], blast_cast: [1.698,1], blast_full: [2.948,1.39], canister_land: [4.588,0.58], canister_throw: [5.418,0.313], cinder_boom: [5.982,0.778], cinder_loop: [7.01,5.5,2.75], over_shot: [12.76,0.796], pressure_full: [13.806,0.748], recoil_vent: [14.804,0.888], siege_fire: [15.942,0.67], siege_land: [16.862,0.623], siege_off: [17.736,0.807], siege_on: [18.792,1.2]}}}/*>AT*/;       // hero: { file, at: { name: [where it starts, how long it is (, for a sound that goes round: how long one turn is)], … } }, in seconds
const SFX_MAP = {
  odile: {
    sk: { odile0: 'glasswalk_in', odile0b: 'glasswalk_turn', odile0h: 'glasswalk_cut', odile0x: 'glasswalk_out', odile1: 'anneal_start', odile1x: 'anneal_rise', odile2: 'quicksilver_cast' },       // a named skill effect of hers (its n): the sound of it
    fx: { twin: 'twin_strike' },       // another effect of hers (its k)
    swing: ['atk_swing0', 'atk_swing1'], keen: ['atk_hit_keen', 0.16],       // a blow begun: one of these; and with a keen edge, this as it lands (so long after)
    loops: [['anneal_loop', h => !!h.med], ['quicksilver_loop', h => !!hasBuff(h, 'quick')]], more: ['quicksilver_extend', 'quick'],       // sounds that go round, each while this is so of her · a buff of hers grown longer at a stroke: a sound
    hush: ['slash', 'holy', 'wind'],       // the made sounds of her casts that the recordings stand in for
  },
  vance: {
    sk: { vance0: ['blast_cast', 'blast_full'], vanceP: 'over_shot', vanceF: 'pressure_full', vance1c: 'canister_throw', vance1x: 'cinder_boom', vance1v: 'recoil_vent', vance2a: 'siege_on', vance2z: 'siege_off', vance2s: 'siege_fire' },       // (two for one effect: the second when it was fired on full Pressure, e.over)
    land: { vance2s: 'siege_land', vance1c: 'canister_land' },       // an effect that comes down after a while (t), somewhere else (x1, y1) or where it is: the sound of that
    own: ['vance0', 'vanceP'], shot: ['cannon', 'atk_shot'], hit: 'atk_hit',       // effects that are a shot with a sound of their own · the made sound of his shot, and the recording for it when the shot is nothing more · his shot landing
    loops: [['cinder_loop', h => G.areas.find(a => a.cz && a.src === h && a.t > 0)]],       // (while a Cinder Zone of his burns: heard from where it is)
    hush: ['cannon', 'whoosh', 'cock', 'hiss', 'mortar'],
  },
  /* The rest are written one way. cast: a cast of the hero's (h.castI, as in SAY_LINES) and the sound of it, which stands in for
     every made sound of that cast · shots: a made sound of a shot of his, and the recordings of one · swing: a blow struck by hand ·
     sk: as above, for what comes later than the cast or somewhere else (a landing, a burst). The recordings: tools/eleven_make.js. */
  bram: { swing: ['atk0', 'atk1'], cast: { 0: 'rush', 4: 'heave', 1: 'bulwark', 2: 'leap' }, sk: { bram2: 'quake' } },
  thorn: { swing: ['atk0', 'atk1'], cast: { 0: 'grapple', 1: 'tremor', 2: 'maelstrom' }, sk: { thorn0h: 'hooked' } },
  kaela: { swing: ['atk0', 'atk1'], cast: { 0: 'cut', 4: 'cut', 10: 'crash', 1: 'lunge', 2: 'rage' }, sk: {} },
  rook: { swing: ['atk0', 'atk1'], cast: { 1: 'warcry' }, sk: { rook0: 'slam' }, loops: [['whirl_loop', h => !!hasBuff(h, 'whirl')]] },
  vex: { swing: ['atk0', 'atk1'], cast: { 0: 'dart', 1: 'blink', 2: 'deathmark' }, sk: {} },
  tavi: { swing: ['atk0', 'atk1'], cast: { 0: 'glint', 4: 'mirage', 1: 'scatter', 5: 'gather', 2: 'stride', 6: 'stride' }, sk: {} },
  kiri: { shots: { shoot: ['atk0'] }, swing: ['claw0', 'claw1'], swingIf: h => !!h.form, cast: { 0: 'ward', 1: 'flight', 2: 'mask', 7: 'pounce', 8: 'rake', 9: 'mask' }, sk: { kiri0x: 'ward_burst', kiri1h: 'flight_hit' } },
  lyra: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'arcbolt', 2: 'starfall' }, sk: { lyra0: 'arcbolt_burst', lyra1: 'frostring' } },
  zephyr: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'lance', 1: 'cyclone', 2: 'beam' }, sk: {} },
  orin: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'poise', 1: 'barb', 2: 'pod' }, sk: { orin2x: 'thorns' } },
  mira: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'triple', 2: 'eagle' }, sk: { mira1: 'trap' } },
  sera: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'mend', 1: 'bind', 2: 'sanctuary' }, sk: {} },
  miel: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'swarm', 1: 'comb', 2: 'queen' }, sk: {} },
  hesta: { swing: ['atk0', 'atk1'], cast: { 0: 'onrush', 1: 'call', 2: 'standas' }, sk: {} },
  sorrel: { shots: { rifle: ['atk0'], shot: ['longshot'] }, cast: { 0: 'fade', 1: 'charge', 2: 'aim' }, sk: {} },
  halvar: { swing: ['atk0', 'atk1'], cast: { 0: 'gyre', 7: 'disc', 1: 'echoes', 5: 'vault', 2: 'sovereign', 6: 'collapse' }, sk: { hvE2: 'palm' } },
  senka: { swing: ['atk0', 'atk1'], cast: { 0: 'needles', 1: 'silk', 2: 'lamps' }, sk: {} },
  zephyrus: { swing: ['atk0', 'atk1'], cast: { 0: 'skydash', 1: 'galeburst', 2: 'ascend' }, sk: { zephyrus2: 'skycrash' } },
  caelen: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'spike', 1: 'mirrors' }, sk: { caelen2: 'glassburst' } },
  sari: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'gears', 1: 'rift' }, sk: { sari2: 'stasis' } },
  hana: { swing: ['atk0', 'atk1'], cast: { 0: 'cranes', 4: 'foldstep', 1: 'paperstorm', 2: 'thousand' }, sk: {} },
  golgoth: { swing: ['atk0', 'atk1'], cast: { 0: 'overgrowth', 1: 'spores', 2: 'sink' }, sk: { golgoth2x: 'onslaught' } },
  zarek: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'discharge', 1: 'rods', 2: 'surge' }, sk: { zarek3: 'spire', zarek2x: 'cataclysm' } },
  nerith: { shots: { shoot: ['atk0', 'atk1'] }, cast: { 0: 'wave', 1: 'blow', 2: 'drown' }, sk: { nerith1x: 'pop', nerith2x: 'toll' } },
};
const SFX_V = { atk0: 0.34, atk1: 0.34, claw0: 0.34, claw1: 0.34, whirl_loop: 0.32, pop: 0.35, hooked: 0.45, atk_swing0: 0.3, atk_swing1: 0.3, atk_hit_keen: 0.42, twin_strike: 0.5, glasswalk_in: 0.6, glasswalk_turn: 0.4, glasswalk_cut: 0.42, glasswalk_out: 0.6, anneal_start: 0.55, anneal_loop: 0.28, quicksilver_cast: 0.6, quicksilver_loop: 0.22, atk_shot: 0.4, atk_hit: 0.32, over_shot: 0.6, pressure_full: 0.4, blast_cast: 0.6, blast_full: 0.7, canister_throw: 0.45, canister_land: 0.55, cinder_loop: 0.3, cinder_boom: 0.65, recoil_vent: 0.6, siege_on: 0.65, siege_off: 0.5, siege_fire: 0.5, siege_land: 0.6, anneal_rise: 0.55, quicksilver_extend: 0.5 };       // how loud each is (not here: 0.5)
const SFX = { by: new Map(), G: null, buf: {}, out: null, ctx: null, frame: 0, hits: [] };
for (const k in SFX_MAP) if (SFX_MAP[k].hit) SFX.hits.push(k);
const sfxHas = k => !!(SFX_MAP[k] && SFX_AT[k]), sfxReady = k => !!(SFX.buf[k] && SFX.buf[k].buf);
function sfxLoad(k) {       // fetch a hero's sounds, once (as voxLoad does a voice)
  const A = SFX_AT[k], c = AU.ctx; if (!A || !c || SFX.buf[k] || typeof fetch !== 'function') return; const X = SFX.buf[k] = { buf: null };
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), far = SITE_URL && location.href.indexOf(SITE_URL) !== 0 ? SITE_URL + A.file : null;
  get(A.file).catch(e => { if (!far) throw e; return get(far); }).then(ab => new Promise((ok, no) => c.decodeAudioData(ab, ok, no))).then(b => { X.buf = b; }).catch(() => { /* none here: she sounds as before */ });
}
function sfxOut() { const c = AU.ctx; if (!SFX.out || SFX.ctx !== c) { SFX.ctx = c; SFX.out = c.createGain(); SFX.out.connect(c.destination); } return SFX.out; }
const sfxMay = () => !UI.mute && AU.ctx && AU.ctx.state === 'running' && !(UI.state === 'watch' && UI.w && UI.w.speed >= 4);
function sfxNear(x, y) { const d = hyp(x - V.cam.x, y - V.cam.y); return d > 1300 ? 0 : 1 - d / 1500; }       // (as far as the made sounds carry)
function sfxPlay(k, name, v, late) {
  const A = SFX_AT[k], at = A && A.at[name], X = SFX.buf[k]; if (!at || !X || !X.buf || !sfxMay() || !(v > 0.02)) return;
  const c = AU.ctx, t = c.currentTime + (late || 0), q = X.last || (X.last = {}); if (Math.abs(t - (q[name] == null ? -9 : q[name])) < 0.04) return; q[name] = t;       // (one sound for a thing that happens to several at a stroke)
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = X.buf; g.gain.value = v * (SFX_V[name] == null ? 0.5 : SFX_V[name]); s.connect(g); g.connect(sfxOut()); s.start(t, Math.max(0, at[0] - 0.02), at[1] + 0.06);
}
function sfxRec(h) { let S = SFX.by.get(h.id); if (!S) SFX.by.set(h.id, S = { atk: h.atkAnim || 0, more: -1, loops: {}, shotF: -1 }); return S; }
function sfxLoopOff(S, n) { if (n == null) { for (const m in S.loops) sfxLoopOff(S, m); return; } const L = S.loops[n]; if (!L) return; S.loops[n] = null; try { const t = AU.ctx.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0, t, 0.08); L.s.stop(t + 0.5); } catch (e) { /* done already */ } }
function sfxReset() { for (const S of SFX.by.values()) sfxLoopOff(S); SFX.by.clear(); SFX.G = G; }
function sfxFx() {       // the effects the sim has just reported
  if (!sayOn() || !G.fx.length) return; if (SFX.G !== G) sfxReset();
  for (const e of G.fx) {
    if (e.k === 'spark' && SFX.hits.length) { for (const h of G.heroes) { const M = SFX_MAP[h.key], t = h.atkTarget; if (M && M.hit && sfxReady(h.key) && e.c === h.look.glow && t && hyp(t.x - e.x, t.y - e.y) < 90) { sfxPlay(h.key, M.hit, sfxNear(e.x, e.y)); break; } } continue; }       // (a shot of his landing: a spark of his colour on the one he is shooting at)
    if (e.id == null || (e.k !== 'sk' && e.k !== 'twin' && e.k !== 'cast')) continue; const h = heroById(e.id), M = h && sfxHas(h.key) && SFX_MAP[h.key]; if (!M || !seen(h) && h !== V.me && !h.away) continue;
    if (e.k === 'cast') { const n = e.i !== 3 ? M.cast && M.cast[h.castI] : null; if (n && sfxReady(h.key) && SFX_AT[h.key].at[n]) { sfxPlay(h.key, n, sfxNear(e.x, e.y)); const S = sfxRec(h); S.castF = SFX.frame; S.cx = e.x; S.cy = e.y; } continue; }       // (a battle spell, i 3, is not his own)
    let name = e.k === 'sk' ? M.sk[e.n] : M.fx && M.fx[e.k]; if (Array.isArray(name)) name = name[e.over ? 1 : 0]; if (name) sfxPlay(h.key, name, sfxNear(e.x, e.y));
    if (e.k === 'sk' && M.own && M.own.indexOf(e.n) >= 0) sfxRec(h).shotF = SFX.frame;
    if (e.k === 'sk' && M.land && M.land[e.n]) sfxPlay(h.key, M.land[e.n], e.x1 != null ? sfxNear(e.x1, e.y1) : sfxNear(e.x, e.y), e.t);
  }
}
function sfxWatch() {       // each frame, off the heroes themselves
  SFX.frame++;
  if (!G || !G.heroes) return; if (!sayOn() || (UI.paused && !NET.M) || UI.ended) { for (const S of SFX.by.values()) sfxLoopOff(S); return; } if (SFX.G !== G) sfxReset();
  for (const h of G.heroes) {
    if (!sfxHas(h.key)) continue; if (!SFX.buf[h.key]) sfxLoad(h.key);
    const M = SFX_MAP[h.key], S = sfxRec(h), can = !h.dead && (h === V.me || seen(h)), v = can ? sfxNear(h.x, h.y) : 0;
    if (M.swing && h.atkAnim > S.atk + 0.25 && v > 0 && (!M.swingIf || M.swingIf(h))) { sfxPlay(h.key, M.swing[(Math.random() * M.swing.length) | 0], v); if (M.keen && hasBuff(h, 'keen')) sfxPlay(h.key, M.keen[0], v, M.keen[1]); } S.atk = h.atkAnim || 0;
    if (M.more) { const b = hasBuff(h, M.more[1]), t = b ? b.t : -1; if (b && S.more > 0 && t > S.more + 0.5 && v > 0) sfxPlay(h.key, M.more[0], v); S.more = t; }
    for (const [n, is] of M.loops || []) {
      const r = is(h), lv = r && r.x != null ? sfxNear(r.x, r.y) : v, on = !!r && lv > 0.02 && sfxMay() && sfxReady(h.key), at = SFX_AT[h.key].at[n];
      if (on && !S.loops[n] && at) { const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = SFX.buf[h.key].buf; s.loop = true; s.loopStart = at[0] + 0.1; s.loopEnd = at[0] + 0.1 + at[2]; g.gain.setValueAtTime(0, t); s.connect(g); g.connect(sfxOut()); s.start(t, at[0] + 0.1); S.loops[n] = { s, g }; }
      if (!on) sfxLoopOff(S, n); else if (S.loops[n]) S.loops[n].g.gain.setTargetAtTime(lv * (SFX_V[n] || 0.3), AU.ctx.currentTime, 0.25);
    }
  }
}
function sfxCastSnd(h, n) {       // the made sounds a cast of his may have: the two every cast may, and those of his skills in all their stages
  if (n === 'skill' || n === 'ult') return true;
  return h.def.skills.some(s => [s, s.two, s.three, s.alt, s.alt && s.alt.two].some(q => q && q.snd === n));
}
function sfxHush(s) {       // is this made sound one that a hero's recordings stand in for? (her own cast: it is where she is, or where she went into the glass)
  if (RP.on || !G || !G.heroes) return false;
  for (const h of G.heroes) {
    const M = SFX_MAP[h.key]; if (!M || !sfxReady(h.key)) continue; const S = SFX.by.get(h.id);
    if (S && S.castF === SFX.frame && s.x === S.cx && s.y === S.cy && sfxCastSnd(h, s.n)) return true;       // (the made sound of the cast whose recording has just been played)
    if (M.shots && M.shots[s.n] && s.x === h.x && s.y === h.y && sayOn()) { const L = M.shots[s.n].filter(n => SFX_AT[h.key].at[n]); if (L.length) { sfxPlay(h.key, L[(Math.random() * L.length) | 0], sfxNear(s.x, s.y)); return true; } }
  }
  for (const h of G.heroes) { const M = SFX_MAP[h.key]; if (!M || !M.hush || !sfxReady(h.key) || M.hush.indexOf(s.n) < 0) continue; if ((s.x === h.x && s.y === h.y) || (h.gw && s.x === h.gw.x0 && s.y === h.gw.y0)) { if (M.shot && s.n === M.shot[0] && sfxRec(h).shotF !== SFX.frame && sayOn()) sfxPlay(h.key, M.shot[1], sfxNear(s.x, s.y)); return true; } }       // (his shot, where it is nothing more than a shot: the recording of one)
  return false;
}
