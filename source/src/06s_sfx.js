/* ============================================================
   Sounds that are recordings.

   Every other sound of the game is made in the page as it plays (SND). A hero in SFX_MAP has recordings besides: one file
   with all of them in it (made by tools/sfx_build.js, which also writes where each lies: SFX_AT), fetched when the hero is
   first met and not waited for. Until it is here, and wherever it cannot be had, the hero sounds as before.

   Like the voices they belong to the screen and not to the game: they are hung on what the sim already tells the view (a
   named skill effect or another effect of the hero's own: sfxFx) and on what can be read off the hero each frame (a blow
   begun, a kneel, a buff grown longer: sfxWatch). Once a hero's recordings are here, the made sounds they stand in for are
   left out for that hero's own casts (hush: sfxHush, asked by playWorldSfx).
   ============================================================ */
const SFX_AT = /*AT<*/{odile: {file: 'sfx/odile.mp3', at: {anneal_loop: [0.25,2.46,1.23], anneal_rise: [2.96,1.443], anneal_start: [4.653,0.867], atk_hit_keen: [5.77,0.751], atk_swing0: [6.771,0.431], atk_swing1: [7.452,0.554], glasswalk_cut: [8.256,0.401], glasswalk_in: [8.908,0.538], glasswalk_out: [9.695,0.427], glasswalk_turn: [10.372,0.337], quicksilver_cast: [10.959,1.212], quicksilver_extend: [12.422,0.613], quicksilver_loop: [13.285,3.5,1.75], twin_strike: [17.035,0.895]}}}/*>AT*/;       // hero: { file, at: { name: [where it starts, how long it is (, for a sound that goes round: how long one turn is)], … } }, in seconds
const SFX_MAP = {
  odile: {
    sk: { odile0: 'glasswalk_in', odile0b: 'glasswalk_turn', odile0h: 'glasswalk_cut', odile0x: 'glasswalk_out', odile1: 'anneal_start', odile1x: 'anneal_rise', odile2: 'quicksilver_cast' },       // a named skill effect of hers (its n): the sound of it
    fx: { twin: 'twin_strike' },       // another effect of hers (its k)
    swing: ['atk_swing0', 'atk_swing1'], keen: ['atk_hit_keen', 0.16],       // a blow begun: one of these; and with a keen edge, this as it lands (so long after)
    loops: [['anneal_loop', h => !!h.med], ['quicksilver_loop', h => !!hasBuff(h, 'quick')]], more: ['quicksilver_extend', 'quick'],       // sounds that go round, each while this is so of her · a buff of hers grown longer at a stroke: a sound
    hush: ['slash', 'holy', 'wind'],       // the made sounds of her casts that the recordings stand in for
  },
};
const SFX_V = { atk_swing0: 0.3, atk_swing1: 0.3, atk_hit_keen: 0.42, twin_strike: 0.5, glasswalk_in: 0.6, glasswalk_turn: 0.4, glasswalk_cut: 0.42, glasswalk_out: 0.6, anneal_start: 0.55, anneal_loop: 0.28, quicksilver_cast: 0.6, quicksilver_loop: 0.22, anneal_rise: 0.55, quicksilver_extend: 0.5 };       // how loud each is (not here: 0.5)
const SFX = { by: new Map(), G: null, buf: {}, out: null, ctx: null };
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
  const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (late || 0); s.buffer = X.buf; g.gain.value = v * (SFX_V[name] == null ? 0.5 : SFX_V[name]); s.connect(g); g.connect(sfxOut()); s.start(t, Math.max(0, at[0] - 0.02), at[1] + 0.06);
}
function sfxRec(h) { let S = SFX.by.get(h.id); if (!S) SFX.by.set(h.id, S = { atk: h.atkAnim || 0, more: -1, loops: {} }); return S; }
function sfxLoopOff(S, n) { if (n == null) { for (const m in S.loops) sfxLoopOff(S, m); return; } const L = S.loops[n]; if (!L) return; S.loops[n] = null; try { const t = AU.ctx.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0, t, 0.08); L.s.stop(t + 0.5); } catch (e) { /* done already */ } }
function sfxReset() { for (const S of SFX.by.values()) sfxLoopOff(S); SFX.by.clear(); SFX.G = G; }
function sfxFx() {       // the effects the sim has just reported
  if (!sayOn() || !G.fx.length) return; if (SFX.G !== G) sfxReset();
  for (const e of G.fx) { if (e.id == null || (e.k !== 'sk' && e.k !== 'twin')) continue; const h = heroById(e.id), M = h && sfxHas(h.key) && SFX_MAP[h.key]; if (!M || !seen(h) && h !== V.me && !h.away) continue; const name = e.k === 'sk' ? M.sk[e.n] : M.fx[e.k]; if (name) sfxPlay(h.key, name, sfxNear(e.x, e.y)); }
}
function sfxWatch() {       // each frame, off the heroes themselves
  if (!G || !G.heroes) return; if (!sayOn() || (UI.paused && !NET.M) || UI.ended) { for (const S of SFX.by.values()) sfxLoopOff(S); return; } if (SFX.G !== G) sfxReset();
  for (const h of G.heroes) {
    if (!sfxHas(h.key)) continue; if (!SFX.buf[h.key]) sfxLoad(h.key);
    const M = SFX_MAP[h.key], S = sfxRec(h), can = !h.dead && (h === V.me || seen(h)), v = can ? sfxNear(h.x, h.y) : 0;
    if (h.atkAnim > S.atk + 0.25 && v > 0) { sfxPlay(h.key, M.swing[(Math.random() * M.swing.length) | 0], v); if (M.keen && hasBuff(h, 'keen')) sfxPlay(h.key, M.keen[0], v, M.keen[1]); } S.atk = h.atkAnim || 0;
    if (M.more) { const b = hasBuff(h, M.more[1]), t = b ? b.t : -1; if (b && S.more > 0 && t > S.more + 0.5 && v > 0) sfxPlay(h.key, M.more[0], v); S.more = t; }
    for (const [n, is] of M.loops || []) {
      const on = is(h) && v > 0.02 && sfxMay() && sfxReady(h.key), at = SFX_AT[h.key].at[n];
      if (on && !S.loops[n] && at) { const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = SFX.buf[h.key].buf; s.loop = true; s.loopStart = at[0] + 0.1; s.loopEnd = at[0] + 0.1 + at[2]; g.gain.setValueAtTime(0, t); s.connect(g); g.connect(sfxOut()); s.start(t, at[0] + 0.1); S.loops[n] = { s, g }; }
      if (!on) sfxLoopOff(S, n); else if (S.loops[n]) S.loops[n].g.gain.setTargetAtTime(v * (SFX_V[n] || 0.3), AU.ctx.currentTime, 0.25);
    }
  }
}
function sfxHush(s) {       // is this made sound one that a hero's recordings stand in for? (her own cast: it is where she is, or where she went into the glass)
  if (RP.on || !G || !G.heroes) return false;
  for (const h of G.heroes) { const M = SFX_MAP[h.key]; if (!M || !M.hush || !sfxReady(h.key) || M.hush.indexOf(s.n) < 0) continue; if ((s.x === h.x && s.y === h.y) || (h.gw && s.x === h.gw.x0 && s.y === h.gw.y0)) return true; }
  return false;
}
