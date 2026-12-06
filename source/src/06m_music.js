/* ============================================================
   Music.

   Two pieces, both in D minor so that one can give way to the other: the Lantern Road for the menu (slow: a pad, a harp, a
   flute, the falling bell that is the game's own few notes) and Shardfall for a match. Like every other sound of the game they
   are made here, as they play: nothing is downloaded. A piece is a function that writes one bar of itself into the audio
   clock (muTick asks for the next bar a little before it is due), out of a handful of instruments (mPad, mPluck, mLead and
   the rest: oscillators under an envelope).

   The match's piece has three layers. What always plays is quiet: a pad, a plucked figure, a bass. The drums, the driven
   bass and the strings come up when the player is fighting another hero and go down again some seconds after (MU.heat), and
   the tune is played softly outside a fight and fully in one.

   Music has its own way out (MU.out, past a limiter), its own switch (UI.music) beside the one for all sound, and its own
   volume (UI.mvol): the note in the menu's top row opens both, and the pause menu has them too. It waits while the page is
   out of sight.
   ============================================================ */
const MU = { ctx: null, out: null, conv: null, cur: null, want: null, timer: 0, heat: 0, heatT: 0, lvl: -1 };
const MU_AHEAD = 0.4, MVOL_DEF = 0.7, MVOL_STEP = 0.05;       // how far ahead of the clock a bar is written, in seconds · where the volume stands until it is moved · a step of it
const muVol = () => Math.pow(clamp(UI.mvol == null ? MVOL_DEF : UI.mvol, 0, 1), 1.6);       // the volume as the ear has it: the slider's middle is half as loud, not half the signal
const mHz = m => 440 * Math.pow(2, (m - 69) / 12);
function muInit() {       // the way out, and the room everything sounds in: made once the page may sound at all (auInit)
  const c = AU.ctx; if (!c || MU.ctx === c) return; MU.ctx = c; MU.cur = null; MU.want = null; MU.lvl = -1;
  MU.out = c.createGain(); MU.out.gain.value = 0;
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 5; lim.attack.value = 0.008; lim.release.value = 0.28; MU.out.connect(lim); lim.connect(c.destination);
  const n = Math.floor(c.sampleRate * 2.6), b = c.createBuffer(2, n, c.sampleRate);       // the room: noise dying away
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
  MU.conv = c.createConvolver(); MU.conv.buffer = b; const rv = c.createGain(); rv.gain.value = 0.55; MU.conv.connect(rv); rv.connect(MU.out);
  if (!MU.timer && typeof setInterval === 'function' && !c.startRendering) MU.timer = setInterval(muTick, 110);       // (not for a context that is rendered rather than heard: that is written by hand)
}
/* ---- instruments: each writes one note at time t into a bus ---- */
function mOsc(type, f, t, end, det) { const o = AU.ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(end); return o; }
function mPad(bus, notes, t, dur, vol, cut) {       // a chord held: two saws to a note, a little apart, under a filter that opens and shuts with it
  const c = AU.ctx, f = c.createBiquadFilter(), g = c.createGain(), end = t + dur + 1.5;
  f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(cut * 0.55, t); f.frequency.linearRampToValueAtTime(cut, t + dur * 0.5); f.frequency.linearRampToValueAtTime(cut * 0.6, t + dur + 1);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.8, dur * 0.4)); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.3);
  for (const m of notes) { mOsc('sawtooth', mHz(m), t, end, -7).connect(f); mOsc('sawtooth', mHz(m), t, end, 7).connect(f); }
  f.connect(g); g.connect(bus);
}
function mPluck(bus, m, t, vol, dec) {       // a string plucked: harp, or something like a koto
  const c = AU.ctx, g = c.createGain(), g2 = c.createGain(), f = mHz(m), end = t + dec + 0.05;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  g2.gain.setValueAtTime(0.7, t); g2.gain.exponentialRampToValueAtTime(0.01, t + dec * 0.4);       // (the brightness of it goes first)
  mOsc('triangle', f, t, end).connect(g); const o = mOsc('sine', f * 3, t, end); o.connect(g2); g2.connect(g); g.connect(bus);
}
function mLead(bus, m, t, dur, vol, horn) {       // the tune: a flute, or (horn) something of brass. A long note is given a tremble once it has stood a while
  const c = AU.ctx, g = c.createGain(), f = mHz(m), end = t + dur + 0.4, a = horn ? 0.05 : 0.085, os = [];
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.linearRampToValueAtTime(vol * 0.82, t + Math.max(a + 0.01, dur * 0.6)); g.gain.setValueAtTime(vol * 0.82, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
  if (horn) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(f * 1.4, t); lp.frequency.linearRampToValueAtTime(f * 3.6, t + 0.1); lp.frequency.linearRampToValueAtTime(f * 2.2, t + Math.max(0.2, dur));
    os.push(mOsc('sawtooth', f, t, end, -6), mOsc('sawtooth', f, t, end, 6)); os[0].connect(lp); os[1].connect(lp); lp.connect(g); }
  else { const g2 = c.createGain(); g2.gain.value = 0.22; os.push(mOsc('triangle', f, t, end), mOsc('sine', f * 2, t, end)); os[0].connect(g); os[1].connect(g2); g2.connect(g); }
  if (dur > 0.7) { const l = mOsc('sine', 5.3, t, end), lg = c.createGain(); lg.gain.setValueAtTime(0, t + 0.25); lg.gain.linearRampToValueAtTime(horn ? 7 : 11, t + 0.7); l.connect(lg); for (const o of os) lg.connect(o.detune); }
  g.connect(bus);
}
function mBass(bus, m, t, dur, vol, drive) {       // the bottom of it: a sine, with an octave over it for speakers that have no bottom. drive: an edge on it
  const c = AU.ctx, g = c.createGain(), f = mHz(m), end = t + dur + 0.2;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.linearRampToValueAtTime(vol * 0.7, t + dur * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
  mOsc('sine', f, t, end).connect(g); const g2 = c.createGain(); g2.gain.value = 0.45; mOsc('triangle', f * 2, t, end).connect(g2); g2.connect(g);
  if (drive) { const lp = c.createBiquadFilter(), g3 = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 1.4; g3.gain.value = 0.42; mOsc('sawtooth', f * 2, t, end).connect(lp); lp.connect(g3); g3.connect(g); }
  g.connect(bus);
}
function mNoise(bus, t, dur, vol, type, freq, q) {       // a breath of noise through a filter: the skin of a drum, a shaker, a rim
  const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5, dur + 0.03);
}
function mDrum(bus, t, vol, f0) {       // a great drum struck: the note of it drops as it sounds
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f0 * 1.9, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.045); o.frequency.exponentialRampToValueAtTime(f0 * 0.62, t + 0.4);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.5); mNoise(bus, t, 0.09, vol * 0.5, 'bandpass', f0 * 3.2, 0.7); mNoise(bus, t, 0.02, vol * 0.3, 'bandpass', 1700, 1);
}
function mRim(bus, t, vol) { mNoise(bus, t, 0.11, vol, 'bandpass', 1900, 1.1); const g = AU.ctx.createGain(); g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); mOsc('triangle', 196, t, t + 0.09).connect(g); g.connect(bus); }
function mBell(bus, m, t, vol) {       // a shard rung: a clear note with partials that are not quite its own
  const c = AU.ctx, f = mHz(m);
  for (const [k, v, d] of [[1, 1, 2.6], [2.76, 0.3, 1.3], [5.4, 0.1, 0.5]]) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); mOsc('sine', f * k, t, t + d + 0.05).connect(g); g.connect(bus); }
}
function mStab(bus, notes, t, vol) {       // strings, short: a chord bowed once
  const c = AU.ctx, f = c.createBiquadFilter(), g = c.createGain(), end = t + 0.3;
  f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.2); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  for (const m of notes) { mOsc('sawtooth', mHz(m), t, end, -9).connect(f); mOsc('sawtooth', mHz(m), t, end, 9).connect(f); }
  f.connect(g); g.connect(bus);
}
function mTune(bus, notes, t, beat, vol, horn, up) {       // a bar of the tune: [note, beats] one after the other, 0 for a rest
  let at = 0; for (const [m, n] of notes) { if (m) mLead(bus, m + (up || 0), t + at * beat, n * beat * 0.94, vol, horn); at += n; }
}
/* ---- the two pieces ---- */
const MU_CH = {       // chords: the bass note, then the pad's four
  Dm: [38, 50, 57, 62, 65], Bb: [34, 53, 58, 62, 65], F: [41, 53, 57, 60, 65], C: [36, 52, 55, 60, 64], Gm: [43, 55, 58, 62, 67],
  A: [45, 52, 57, 61, 64], As: [45, 52, 57, 62, 64], DmF: [41, 53, 57, 62, 65],
};
const MU_FALL = [[81, 0], [77, 1.5], [74, 3]];       // the falling bell: the game's own three notes, with the beat each comes on
const MU_MENU = {       // the Lantern Road: 24 bars, in three eights (the harp alone; the flute comes; all of it)
  bpm: 76, bars: 24,
  ch: ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'C', 'Dm', 'Bb', 'F', 'C', 'Gm', 'DmF', 'Bb', 'As', 'Bb', 'C', 'Dm', 'F', 'Gm', 'A', 'Dm', 'Dm'],
  arp: [[0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 3, 2, 1, 2, 1], [0, 2, 3, 2, 1, 3, 2, 3]],
  tune: [null, null, null, null, null, null, null, null,
    [[74, 2], [77, 1], [76, 1]], [[74, 3], [70, 1]], [[72, 2], [69, 1], [72, 1]], [[67, 2], [64, 1], [67, 1]], [[70, 2], [69, 1], [67, 1]], [[69, 3], [74, 1]], [[77, 2], [76, 1], [74, 1]], [[74, 2], [73, 2]],
    [[77, 1.5], [79, 0.5], [81, 2]], [[79, 2], [76, 1], [79, 1]], [[81, 3], [77, 1]], [[81, 1], [79, 1], [77, 2]], [[79, 1.5], [81, 0.5], [82, 2]], [[81, 2], [76, 1], [73, 1]], [[74, 4]], null],
  bar(T, b, t) {
    const D = MU_MENU, beat = 60 / D.bpm, sec = b >> 3, k = b & 7, ch = MU_CH[D.ch[b]], pad = ch.slice(1), ap = D.arp[sec], tn = D.tune[b], pad2 = D.ch[b] === 'As' ? MU_CH.A.slice(1) : pad;
    if (D.ch[b] === 'As') { mPad(T.wet, pad, t, beat * 2, 0.03, 1500); mPad(T.wet, MU_CH.A.slice(1), t + beat * 2, beat * 2, 0.03, 1500); }       // the fourth held, then let down
    else mPad(T.wet, pad, t, beat * 4, sec === 2 ? 0.034 : sec ? 0.028 : 0.036, sec === 2 ? 1900 : 1400);
    for (let i = 0; i < 8; i++) { const hi = sec === 2 && (i === 3 || i === 7) ? 24 : 12; mPluck(T.wet, (i > 3 ? pad2 : pad)[ap[i]] + hi, t + i * beat * 0.5, (i % 2 ? 0.05 : 0.065) * (sec ? 0.9 : 1.4), 1.1); }
    if (sec) mBass(T.dry, ch[0], t, beat * 3.6, 0.1);
    if (sec) { mDrum(T.wet, t, 0.14, 62); if (sec === 2 || k % 2) mDrum(T.wet, t + beat * 2.5, 0.075, 62); }
    if (sec === 2) for (let i = 0; i < 8; i++) mNoise(T.dry, t + i * beat * 0.5, 0.05, i % 2 ? 0.02 : 0.011, 'highpass', 7000);
    if (tn) mTune(T.wet, tn, t, beat, sec === 2 ? 0.075 : 0.085, false);
    if (sec === 2 && tn && k < 6) mTune(T.wet, tn, t, beat, 0.02, false, -12);       // (an octave under itself, barely)
    if ((!sec && !(k & 3)) || b === 23) for (const [m, at] of MU_FALL) mBell(T.wet, m, t + at * beat, 0.06);
    if (!sec && (k & 3) === 1) mBell(T.wet, 76, t + beat, 0.05);
  },
};
const MU_BATTLE = {       // Shardfall: 32 bars in four eights (the march; the rise; the march again, higher; the hollow, where only the bell and the drum are left)
  bpm: 104, bars: 32,
  ch: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A', 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'A', 'A', 'Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A', 'Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'Bb', 'A', 'A'],
  march: [[[62, 1.5], [65, 0.5], [69, 2]], [[69, 1.5], [67, 0.5], [65, 1], [64, 1]], [[70, 2], [69, 1], [65, 1]], [[67, 2], [64, 1], [67, 1]], [[62, 1.5], [65, 0.5], [69, 2]], [[74, 1.5], [72, 0.5], [69, 2]], [[70, 1], [69, 1], [67, 1], [65, 1]], [[64, 2], [69, 1], [73, 1]]],
  rise: [[[72, 2], [69, 1], [65, 1]], [[67, 1.5], [72, 0.5], [76, 2]], [[74, 2], [77, 1], [76, 1]], [[74, 3], [70, 1]], [[72, 1.5], [74, 0.5], [77, 2]], [[76, 2], [79, 2]], [[81, 2], [79, 1], [76, 1]], [[73, 3], [0, 1]]],
  ost: [0, 2, 1, 3, 2, 1], at: [0, 3, 6, 8, 11, 14],       // the plucked figure: which of the chord's notes, and the sixteenth each comes on
  bar(T, b, t) {
    const D = MU_BATTLE, beat = 60 / D.bpm, s = beat / 4, sec = b >> 3, k = b & 7, ch = MU_CH[D.ch[b]], pad = ch.slice(1), hollow = sec === 3;
    mPad(T.wet, pad, t, beat * 4, hollow ? 0.03 : 0.022, hollow ? 1100 : 1500);
    for (let i = 0; i < 6; i++) mPluck(T.wet, pad[D.ost[i]] + (hollow ? 0 : 12), t + D.at[i] * s, (i === 0 || i === 3 ? 0.05 : 0.036) * (hollow ? 0.8 : 1), 0.5);
    mBass(T.dry, ch[0], t, beat * 1.4, 0.09); if (!hollow) mBass(T.dry, ch[0], t + beat * 2.5, beat * 0.9, 0.07);
    if (!hollow) for (let i = 0; i < 8; i++) mNoise(T.dry, t + i * beat * 0.5, 0.04, i % 2 ? 0.02 : 0.01, 'highpass', 7500);
    if (hollow && !(k & 3)) for (const [m, at] of MU_FALL) mBell(T.wet, m - (k ? 5 : 0), t + at * beat, 0.055);
    if (hollow && !(k & 1)) mDrum(T.wet, t, 0.12, 58);
    const tn = sec === 1 ? D.rise[k] : hollow ? null : D.march[k];
    if (tn) { mTune(T.lead, tn, t, beat, 0.06, true, sec === 2 ? 12 : 0); if (sec === 2) mTune(T.lead, tn, t, beat, 0.03, true); }
    if (T.hotT > t) D.heat(T, b, t, 0);       // (a fight is on, or only just over)
  },
  heat(T, b, t, from) {       // what a fight brings to a bar: the drums, the driven bass, the strings. from: only what of it is still to come after that moment (a fight that begins in the middle of a bar)
    const D = MU_BATTLE, beat = 60 / D.bpm, s = beat / 4, sec = b >> 3, k = b & 7, ch = MU_CH[D.ch[b]], pad = ch.slice(1), last = k === 7, H = T.heatD, at = i => t + i * s, due = i => at(i) >= from;
    if (sec === 3) { if (due(0)) mDrum(H, t, 0.2, 60); if (due(8)) mDrum(H, at(8), 0.11, 60); if (last) for (let i = 0; i < 8; i++) if (due(8 + i)) mDrum(H, at(8 + i), 0.07 + i * 0.016, i % 2 ? 96 : 66); return; }       // (the hollow: two strokes, and a roll at the end of it, back into the march)
    for (const [i, v, f] of [[0, 0.22, 60], [3, 0.1, 92], [6, 0.15, 60], [10, 0.1, 92], [12, 0.19, 60], [14, 0.09, 92]]) if (due(i)) mDrum(H, at(i), v, f);
    if (last) for (let i = 13; i < 16; i++) if (due(i)) mDrum(H, at(i), 0.12, 80);
    if (due(4)) mRim(H, at(4), 0.05); if (due(12)) mRim(H, at(12), 0.06);
    for (let i = 0; i < 8; i++) if (due(i * 2)) mBass(H, ch[0] + (i === 3 || i === 7 ? 12 : 0), at(i * 2), beat * 0.36, 0.075, true);
    for (const i of [0, 3, 6, 11]) if (due(i)) mStab(T.heatW, pad.slice(1), at(i), i ? 0.026 : 0.034);
  },
};
const MU_DEFS = { menu: MU_MENU, battle: MU_BATTLE };
/* ---- playing ---- */
function muNodes(def) {       // a piece's own nodes, new each time it starts: what is left of the one before dies away in its own
  const c = AU.ctx, T = { def, bar: 0, nextT: 0, hotT: 0, g: c.createGain(), gw: c.createGain(), dry: c.createGain(), wet: c.createGain(), heatD: c.createGain(), heatW: c.createGain(), lead: c.createGain() };
  T.g.gain.value = 0; T.gw.gain.value = 0; T.dry.connect(T.g); T.wet.connect(T.gw); T.g.connect(MU.out); T.gw.connect(MU.out); T.gw.connect(MU.conv);       // (what is wet is heard as it is, and again in the room)
  T.heatD.gain.value = 0; T.heatW.gain.value = 0; T.lead.gain.value = 0.45; T.heatD.connect(T.dry); T.heatW.connect(T.wet); T.lead.connect(T.wet);
  return T;
}
function muFade(T, v, tc) { const t = AU.ctx.currentTime; for (const g of [T.g, T.gw]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, tc); } }
function muPlay(name) {       // the piece to be heard from here on (nothing: none)
  if (!MU.ctx || MU.want === name) return; MU.want = name;
  const was = MU.cur; if (was) { muFade(was, 0, 0.45); setTimeout(() => { try { was.g.disconnect(); was.gw.disconnect(); } catch (e) { /* gone already */ } }, 5000); }
  MU.cur = null; if (!name) return;
  const T = MU.cur = muNodes(MU_DEFS[name]); T.nextT = AU.ctx.currentTime + (was ? 0.9 : 0.15); muFade(T, 1, was ? 0.5 : 0.25); MU.heat = 0; muTick();
}
function muTick() {       // writes the bars that are about to be due
  const c = AU.ctx, T = MU.cur; if (!c || !T || c.state !== 'running' || MU.lvl <= 0) return;
  const now = c.currentTime; if (T.nextT < now - 0.05) T.nextT = now + 0.08;       // (the page was held up, or music was off: it goes on from here, not from where it would have been)
  while (T.nextT < now + MU_AHEAD) { try { T.def.bar(T, T.bar % T.def.bars, T.nextT); } catch (e) { /* a bar that would not write is a bar of rest */ } T.nextT += 240 / T.def.bpm; T.bar++; }
}
function muHot(me) {       // is he fighting another hero? (struck by one, or having struck one, in the last few seconds)
  if (!me || me.dead) return 0; const t = G.t; if (t - (me.lastHeroHitT == null ? -99 : me.lastHeroHitT) < 5 && me.lastHeroHit && me.lastHeroHit.kind === 'hero') return 1;
  for (const h of G.heroes) if (h.team !== me.team && h.dmgLog && t - (h.dmgLog[me.id] == null ? -99 : h.dmgLog[me.id]) < 5) return 1;
  return 0;
}
function muFrame() {       // each frame: which piece, how loud, and how much of a fight is in it
  const c = AU.ctx; if (!c || c.state !== 'running') return; muInit();
  const vol = muVol(), on = UI.music !== false && vol > 0 && !UI.mute && !document.hidden, st = UI.state, fast = st === 'watch' && UI.w && UI.w.speed >= 4;
  const lvl = !on || fast ? 0 : vol * (st === 'menu' ? 1 : UI.paused || UI.ended ? 0.35 : 0.75);       // (under a match it is quieter than in the menu, and quieter still while the match is held or over)
  if (lvl !== MU.lvl) { const up = lvl > 0 && MU.lvl <= 0; MU.lvl = lvl; MU.out.gain.setTargetAtTime(lvl, c.currentTime, 0.3); if (up && MU.cur) { MU.cur.nextT = 0; muTick(); } }
  muPlay(st === 'menu' ? 'menu' : 'battle');
  const T = MU.cur; if (!T || T.def !== MU_BATTLE) return;
  if (c.currentTime - MU.heatT < 0.25) return; MU.heatT = c.currentTime;
  const hot = st === 'play' && !UI.ended ? muHot(G.player) : st === 'watch' && V.focus ? muHot(V.focus) : 0;
  if (hot !== MU.heat) {
    MU.heat = hot; const t = c.currentTime, tc = hot ? 0.35 : 2.2; T.heatD.gain.setTargetAtTime(hot, t, tc); T.heatW.gain.setTargetAtTime(hot, t, tc); T.lead.gain.setTargetAtTime(hot ? 1 : 0.45, t, tc);
    if (hot && !(T.hotT > t) && T.bar > 0) { const len = 240 / T.def.bpm; try { T.def.heat(T, (T.bar - 1) % T.def.bars, T.nextT - len, t + 0.06); } catch (e) { /* it comes in with the next bar, then */ } }       // (nothing of the fight was written into the bar that is playing: the rest of it is written now)
  }
  if (hot) T.hotT = c.currentTime + 9;       // (written for as long as a fight lasts, and while it dies away after)
}
function musicSet(on) { UI.music = !!on; prefs(true); musicShow(); if (on) auInit(); }
function musicVol(v, save) { UI.mvol = clamp(Math.round(v / MVOL_STEP) * MVOL_STEP, 0, 1); if (UI.mvol > 0 && UI.music === false) UI.music = true; musicShow(); if (save) prefs(true); }       // (moved up from nothing while music is off: it is wanted, then)
function musicShow() {       // the switches and the two sliders (the pause menu's, and the one the note in the menu opens) as things stand
  const on = UI.music !== false, v = UI.mvol == null ? MVOL_DEF : UI.mvol, pc = Math.round(v * 100), b = $('btnMusicM'), heard = on && v > 0;
  for (const id of ['btnMusic', 'btnMusicS']) { const a = $(id); if (a) { a.textContent = on ? 'Music on' : 'Music off'; a.setAttribute('aria-pressed', String(on)); } }
  if (b) { b.setAttribute('aria-pressed', String(heard)); b.setAttribute('aria-label', 'Music: ' + (heard ? pc + '%' : 'off') + '. Volume, and on or off'); b.innerHTML = icon(heard ? 'note' : 'noteoff'); }
  for (const k of ['Mu', 'Ms']) { const s = $('sl' + k); if (!s) continue; s.style.setProperty('--f', v.toFixed(4)); s.setAttribute('aria-valuenow', pc); s.setAttribute('aria-valuetext', pc + ' percent'); $('out' + k).textContent = pc + '%'; $('btn' + k + 'Dn').disabled = v <= 0; $('btn' + k + 'Up').disabled = v >= 1; }
}
function musicBind() {       // the sliders are the game's own, like the one for dragging (see there): followed under the finger, with a step button at each end
  for (const k of ['Mu', 'Ms']) {
    const sl = $('sl' + k), at = p => { const r = lrect(sl), pad = 13; musicVol(clamp((p.x - r.left - pad) / Math.max(1, r.width - pad * 2), 0, 1)); };
    press(sl, { down(p) { sl.classList.add('on'); auInit(); at(p); }, move(p) { at(p); }, up() { sl.classList.remove('on'); prefs(true); } });
    sl.addEventListener('keydown', e => { const d = { ArrowLeft: -MVOL_STEP, ArrowDown: -MVOL_STEP, ArrowRight: MVOL_STEP, ArrowUp: MVOL_STEP, PageDown: -0.2, PageUp: 0.2 }[e.key], v = UI.mvol == null ? MVOL_DEF : UI.mvol; if (d) { e.preventDefault(); e.stopPropagation(); musicVol(v + d, true); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); e.stopPropagation(); musicVol(e.key === 'Home' ? 0 : 1, true); } });
    $('btn' + k + 'Dn').addEventListener('click', () => { musicVol((UI.mvol == null ? MVOL_DEF : UI.mvol) - MVOL_STEP, true); snd('ui'); }); $('btn' + k + 'Up').addEventListener('click', () => { musicVol((UI.mvol == null ? MVOL_DEF : UI.mvol) + MVOL_STEP, true); snd('ui'); });
  }
  for (const id of ['btnMusic', 'btnMusicS']) $(id).addEventListener('click', () => { musicSet(UI.music === false); snd('ui'); });
  $('btnMusicM').addEventListener('click', () => { snd('ui'); $('snd').hidden = false; $('snd').querySelector('.x').innerHTML = icon('x'); musicShow(); });
  musicShow();
}
