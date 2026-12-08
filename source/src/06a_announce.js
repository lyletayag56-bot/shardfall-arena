/* ============================================================
   The announcer.

   A voice over the match that says what the banners say: first blood, a kill, a streak, a turret down, the Shardlord
   waking, the end. Its lines are recordings kept like a hero's (SAY_LINES.announcer and SAY_AT.announcer in 06v_voice.js, one
   file, made by tools/voice_build.js), and like them it belongs to the screen: each player hears it speak from their own side
   ("Enemy turret destroyed" on one screen is "Your turret has been destroyed" on the other). The sim knows nothing of it:
   it is told of the same events the banners are drawn from (annEv, from drainEvents), and of a match beginning and ending.

   A match that is watched has it too. A recording of the player's own match is told as it was told to him. Bots have no
   side of the screen's own, so there it takes one (annSide): Blue's, until the viewer picks a hero to follow, and from then
   on that hero's. Of the bots' kills it says what their banners say (first blood, a double kill, a streak), not every one.
   It says nothing while a recording is being wound to another moment, or at four times the speed and over.

   One line at a time, in the order they came (ANN.q); a line that has waited too long is let go, so that a fight with much
   in it is not still being told when it is over. While it speaks, what the heroes say is turned down under it.
   ============================================================ */
const ANN = { q: [], until: 0, out: null, ctx: null }, ANN_VOL = 0.95, ANN_DUCK = 0.35, ANN_WAIT = 5000, ANN_GAP = 220;       // how loud it is · how much of a hero's voice is left under it · ms a line may wait its turn · ms of quiet between two lines
const annHas = () => !!(SAY_AT.announcer && SAY_LINES.announcer);
const annLive = () => UI.state === 'play' || (UI.state === 'watch' && !!UI.w && UI.w.speed < 4 && !(UI.pb && UI.pb.seek));       // a match on the screen that can be told as it goes
const annSide = () => (G.player ? G.player.team : UI.state === 'watch' && UI.w && UI.w.side != null ? UI.w.side : BLUE);       // the side it speaks from
function annSay(kind, first) {       // a line to be said, in its turn (first: a match is beginning, and whatever was still to be said of the last one is not)
  if (!annHas() || !annLive() || !SAY_LINES.announcer[kind]) return; if (first) ANN.q.length = 0;
  if (!SAY.vox.announcer) voxLoad('announcer');
  ANN.q.push({ kind, t: performance.now() }); if (ANN.q.length > 3) ANN.q.shift();
}
function annTick() {       // each frame: the next line, once the last is out
  if (!ANN.q.length) return; if (!annLive()) { ANN.q.length = 0; return; } const now = performance.now(); if (now < ANN.until) return;
  while (ANN.q.length && now - ANN.q[0].t > ANN_WAIT) ANN.q.shift(); if (!ANN.q.length) return;
  const X = SAY.vox.announcer, c = AU.ctx; if (!X || !X.buf) { if (!X) voxLoad('announcer'); return; }       // (its voice is still on the way: the line waits a little for it)
  const it = ANN.q.shift(), at = SAY_AT.announcer.at[it.kind + '0']; if (!at || !c || c.state !== 'running' || UI.mute) return;
  if (!ANN.out || ANN.ctx !== c) { ANN.ctx = c; ANN.out = c.createGain(); ANN.out.gain.value = ANN_VOL; ANN.out.connect(c.destination); }
  const s = c.createBufferSource(), t = c.currentTime; s.buffer = X.buf; s.connect(ANN.out); s.start(t, Math.max(0, at[0] - 0.06), at[1] + 0.2); ANN.until = now + at[1] * 1000 + ANN_GAP;
  if (SAY.out && SAY.ctx === c) { const g = SAY.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(SAY_VOL * ANN_DUCK, t, 0.04); g.setTargetAtTime(SAY_VOL, t + at[1], 0.15); }       // the heroes, under it
}
function annEv(e) {       // an event of the match, as the banners read it: what there is to say of it on this screen
  const me = G.player, T0 = annSide(); if (!annHas()) return;
  if (e.t === 'kill') {
    const v = heroById(e.victim), k = e.killer != null ? heroById(e.killer) : null; if (!v) return;
    if (e.first) annSay('first'); else if (e.multi >= 2) annSay('multi' + Math.min(e.multi, 5)); else if (me && v === me) annSay('slain_you'); else if (me && k === me) annSay('slain_enemy');
    else if (e.shutdown) annSay('shutdown'); else if (e.streak === 3 || e.streak === 5 || e.streak >= 7) annSay(e.streak >= 7 ? 'spree7' : e.streak === 5 ? 'spree5' : 'spree3');
    else if (k && me) annSay(v.team !== T0 ? 'slain_enemy' : 'slain_ally');
  } else if (e.t === 'turret') annSay(e.team === T0 ? 'turret_lost' : 'turret_win');
  else if (e.t === 'rush') annSay('rush'); else if (e.t === 'night') annSay('night');
  else if (e.t === 'spawn') annSay(e.which === 'lord' ? 'lord_spawn' : 'river_spawn');
  else if (e.t === 'epic') annSay((e.which === 'lord' ? 'lord' : 'river') + (e.team === T0 ? '_us' : '_them'));
  else if (e.t === 'lordSummon') annSay(e.team === T0 ? 'march_us' : 'march_them');
  else if (e.t === 'ace' && !G.duel) annSay(e.team === T0 ? 'ace_us' : 'ace_them');
}
