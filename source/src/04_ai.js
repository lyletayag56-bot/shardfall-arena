/* ============================================================
   bot AI: laning, jungling, fighting, retreating, objectives
   ============================================================ */
const AI_RETREAT = { Tank: 0.24, Fighter: 0.27, Assassin: 0.3, Mage: 0.32, Marksman: 0.32, Support: 0.3 };
function aiInit(h, pos, diff) {
  const lane = pos === 'top' ? 'top' : pos === 'mid' || pos === 'jungle' ? 'mid' : 'bot';
  h.ai = { pos, lane, homeLane: lane, P: aiP(h, diff), org: G.orgOv ? G.orgOv[h.team] : DIFFS[diff].org || 0, plan: '', build: null, buildT: 0, think: rnd() * 0.4, mode: 'lane', goal: null, tgt: null, kite: null,
    path: null, pi: 0, pg: null, repT: 0, stuckT: 0, sx: h.x, sy: h.y, jit: 0, jx: 0, jy: 0, wantMove: false, retreatAt: AI_RETREAT[h.cls || h.def.cls] };
}
function aiDead(h) { aiShop(h); aiLevel(h); }
function aiShop(h) {       // parts first, then the item they make
  const a = h.ai; if (a && a.org > 0 && !G.practice && G.t >= a.buildT) { a.buildT = G.t + 20; if (smart47(h, 64)) { a.build = aiBuild47(h); aiSwap(h); } else a.build = aiBuild(h); }
  for (let n = 0; n < 4; n++) { const k = nextStep(h); if (!k || !buyItem(h, k)) break; }
}
function aiLevel(h) {
  let guard = 0;
  while (h.sp > 0 && guard++ < 8) {
    if (canLevel(h, 2)) { levelSkill(h, 2); continue; }
    if (four(h)) { if (!levelLow(h)) break; continue; }
    const p = h.sk[0] <= h.sk[1] ? 0 : 1;
    if (!levelSkill(h, p) && !levelSkill(h, 1 - p)) break;
  }
}
/* How much of a fight a hero is. keen (KIT_V 47, a bot that reckons more closely: smart47 bit 128): what it carries counts by what it cost, not
   by how many things are in the bag (a bag of six parts is not six items), and a shield on it counts as health. */
function aiPower(u, keen) {
  if (!keen) return (0.35 + u.hp / u.maxHp) * (1 + u.level * 0.18 + u.items.length * 0.28);
  let w = 0; for (const k of u.items) w += ITEMS[k].cost;
  return (0.35 + Math.min(1.25, (u.hp + shieldOf(u)) / u.maxHp)) * (1 + u.level * 0.18 + w / 2000 * 0.28);
}
/* How hard a keen bot presses (KIT_V 47). It does not take worse fights than it did: it presses the ones its bag says are better than
   they look. aiKeen: what its readiness to fight is multiplied by against this one of theirs: a shade more than before whoever it is,
   more with its Second Wind in hand, against somebody withered (what mends him mends less), and when it is two levels up on him.
   aiNerve: how much further down its health may go before it falls back, with something in the bag that brings it back from the
   brink (Second Wind, Last Stand, Rally) or that mends it as it fights. */
function aiKeen(h, t) {
  let k = 1.04; if (h.has.bastion && h.reviveCd <= G.t) k += 0.07; if (t && t.kind === 'hero') { if (hasBuff(t, 'wither')) k += 0.05; if (h.level >= t.level + 2) k += 0.05; }
  return Math.min(1.2, k);
}
function aiNerve(h) {
  let n = 0; if (h.has.bastion && h.reviveCd <= G.t) n += 0.04; if ((h.has.dawnshard && !(h.lastCd > G.t)) || (h.has.hauberk && !(h.rallyCd > G.t))) n += 0.02; if (h.ls >= 0.15 || h.sv >= 0.15) n += 0.015;
  return Math.min(0.06, n);
}
function aiFoes(h, r) {
  const out = [];
  const dark = G.night[h.team] > G.t || h.blindT > G.t;       // (its side's lamps are out, or it is blinded: it knows of nobody further off than it can see itself)
  for (const e of G.heroes) if (e.team !== h.team && !e.dead && e.vis[h.team] && !(dark && nightFar(h, e))) { const d = hyp(e.x - h.x, e.y - h.y); if (d < r) { e._d = d; out.push(e); } }
  return out.sort((p, q) => p._d - q._d);
}
// enemy structure that would shoot a hero of `team` standing at (x,y)
function turretThreat(team, x, y, pad, me) {
  for (const s of G.turrets) {
    if (s.team === team || s.dead) continue;
    const d = hyp(s.x - x, s.y - y); if (d > s.range + pad) continue;
    if (me && s.tgt === me) return s;
    if (laneSd(x, y) <= -pad) continue;       // turrets leave the woods alone
    if (minionsNear(team, s.x, s.y, s.range) === 0) return s;
  }
  const c = G.crystals[1 - team];
  if (!c.dead && hyp(c.x - x, c.y - y) < c.range + pad && laneSd(x, y) > -pad && (minionsNear(team, c.x, c.y, c.range) === 0 || (me && c.tgt === me))) return c;
  return null;
}
function nearOwnTurret(h) { for (const s of G.turrets) if (s.team === h.team && !s.dead && hyp(s.x - h.x, s.y - h.y) < s.range - 100 && laneSd(h.x, h.y) > 0) return true; return false; }

/* team-level calls, refreshed once a second */
function aiTeam() {
  G.team = G.team || [{}, {}];
  if (G.wd) { wdTeam(); return; }       // Wave Defense: nothing to push and nobody to gank; who holds which lane (wdTeam)
  for (const T of [BLUE, RED]) {
    const mine = G.heroes.filter(h => h.team === T), alive = mine.filter(h => !h.dead).length;
    const foeAlive = G.heroes.filter(h => h.team !== T && !h.dead).length;
    const avg = mine.reduce((s, h) => s + h.level, 0) / mine.length;
    const tm = G.team[T];
    tm.alive = alive; tm.foeAlive = foeAlive; tm.avg = avg;
    // group push
    let lane = null, best = 4;
    if (G.t > 480) for (const n of G.lanesM) { const c = G.turrets.filter(t => t.team === 1 - T && t.lane === n && !t.dead).length; if (c < best) { best = c; lane = n; } }
    tm.push = lane; tm.pushAll = G.t > 840 || best === 0;
    // lord call
    const lord = G.epic.lord;
    if (!lord || lord.dead || alive < 3) tm.lord = false;
    else if (!tm.lord && avg >= 8 && alive >= 4 && (alive > foeAlive || (avg >= 10 && rnd() < 0.08))) tm.lord = true;
    // summoned lord escort
    tm.escort = null; tm.escortU = null;
    for (const u of G.units) if (u.kind === 'minion' && u.mtype === 'lord' && u.team === T && !u.dead) { tm.escort = u.lane; tm.escortU = u; }
    tm.org = 0; if (!G.practice) for (const h of mine) if (h.ai && h.ai.org > tm.org) tm.org = h.ai.org;
    if (smart49(T, 512) && !G.brawl && !G.duel && !G.practice) baseWatch(T, tm, mine); else tm.base = null;
    if (G.pending.length) tm.healT = G.t + 2;       // a Shardlord has just fallen and will march in a moment: time to go home and come back whole
    if (tm.org > 0 && !G.brawl) teamPlan(T, tm); else tm.call = null;       // (a brawl is one lane and one fight: nothing to call)
  }
}

/* ---------------- what the bots have learnt since (KIT_V 49) ----------------
   smart49(T, bit): does this side do the thing `bit` stands for? In a match of kit 49 or later, unless a test has told it otherwise
   (G.dull, G.aiOff, G.aiOffT). 256: Riverback is fought for (riverCall): both sides are at the pit when it surfaces, whoever is
   there fights for it, and a jungler who cannot win the fight may still take the beast from under them. 512: the base is held
   (baseWatch, aiStand): with the crystal or a base turret under attack, those it needs come home and stand at it, and do not run
   to and fro between it and the fountain. 1024: bolder: a bot joins a fight a friend is already in on less, and one that backs off
   backs off to the nearest cover, not all the way home. */
function smart49(T, bit) { return G.kit >= 49 && G.dull !== T && !((G.aiOff | (G.aiOffT ? G.aiOffT[T] : 0)) & bit); }
/* Is the base under attack, and who comes? tm.base: the structure to stand at: the crystal when it has been hit in the last few
   seconds (or one of theirs is in the base with a wave, and it is open), else a base turret that has. For the crystal tm.baseWho
   says which bots it calls home: one more than they have brought, more still against their Shardlord or with the crystal low;
   those who can be there soonest, and never one who is at their crystal with it no better off than ours (that is a race, and he is
   winning it). The rest go on with what the team was doing: a push of ours is an answer too. */
function baseWatch(T, tm, mine) {
  const E = 1 - T, cr = G.crystals[T], al = G.alert[T]; let st = null;
  if (cr.dead) { tm.base = null; return; }
  if (al && G.t - al.t < 5 && al.tier >= 3) { if (al.tier >= 4) st = cr; else for (const q of G.turrets) if (q.team === T && !q.dead && q.tier === 3 && hyp(q.x - al.x, q.y - al.y) < 10) st = q; }
  const at = st || cr; let n = 0, lord = false;
  for (const e of G.heroes) if (e.team === E && !e.dead && e.vis[T] && hyp(e.x - at.x, e.y - at.y) < 1200) n++;
  for (const u of G.units) if (u.kind === 'minion' && u.mtype === 'lord' && u.team === E && !u.dead && hyp(u.x - at.x, u.y - at.y) < 1300) lord = true;
  if (!st && !cr.locked && n && minionsNear(E, cr.x, cr.y, cr.range + 250) >= 1) st = cr;
  if (!st) { if (G.t >= (tm.baseT || 0) || (tm.base && tm.base.dead)) { tm.base = null; tm.baseWho = null; } return; }
  tm.base = st; tm.baseT = G.t + 4; tm.baseWho = null;
  if (st !== cr) return;
  const ec = G.crystals[E]; let need = Math.min(5, n + 1 + (lord ? 2 : 0) + (cr.hp < cr.maxHp * 0.45 ? 1 : 0)); const c = [];
  for (const h of mine) {
    if (h.dead) { if (h.respawnT < 4) need--; continue; }       // (back in a moment, and at the fountain when he is)
    const d = hyp(cr.x - h.x, cr.y - h.y);
    if (!h.ai) { if (d < 1500) need--; continue; }       // a human who is there counts; one who is not is not sent for
    if (!ec.dead && !ec.locked && hyp(ec.x - h.x, ec.y - h.y) < 1300 && ec.hp / ec.maxHp <= cr.hp / cr.maxHp + 0.1) continue;
    c.push({ h, t: h.recallT > 0 ? h.recallT + 2 : Math.min(d / Math.max(200, h.ms), 9) });
  }
  c.sort((p, q) => p.t - q.t || p.h.id - q.h.id); tm.baseWho = c.slice(0, Math.max(1, need)).map(q => q.h);
}
/* A bot at the stand. Whoever of theirs has come inside is fought, on better terms than in the field (the structure is shooting too,
   and with the crystal low there is nothing left to save itself for); failing that their Shardlord, if it is what is at the gate;
   failing that the wave, because a structure with no wave on it turns on the heroes and they have to step out. With nothing in
   reach it stands just behind the structure and harries them from there. It does not go home to think it over. */
function aiStand(h, st, foes, hpF, mpF, mp, fp, keen) {
  const a = h.ai, T = h.team, E = 1 - T, cry = st.kind === 'crystal', dire = cry && st.hp < st.maxHp * 0.45, home = MAP.spawn[T];
  a.plan = cry ? 'Defending the crystal' : 'Holding the turret';
  if (cry && hyp(st.x - h.x, st.y - h.y) < st.range + 200) mp += 1.4;       // (a turret's fire is counted already: nearOwnTurret)
  let tgt = null, ts = 1e9;
  for (const e of foes) {
    const de = hyp(e.x - st.x, e.y - st.y); if (de > st.range + 420 || e._d > 950) continue;
    let s = e.hp / e.maxHp + e._d / 1500 + de / 2500, on = 0; for (const p of G.heroes) if (p.team === T && p !== h && !p.dead && p.ai && p.ai.tgt === e) on++;
    s -= 0.2 * Math.min(on, 2); if (st.tgt === e) s -= 0.25; if (e.atkTarget === st) s -= 0.1; if (e.stunT > 0.3 || e.rootT > 0.3 || e.tauntT > 0.3) s -= 0.12;
    if (s < ts) { ts = s; tgt = e; }
  }
  if (tgt) {
    const killable = tgt.hp / tgt.maxHp < 0.3 && hpF > 0.25, ag = a.P.aggro * (keen ? aiKeen(h, tgt) : 1) * (dire ? 1.5 : 1.25);
    if (mp * ag >= fp * 0.95 || killable || (dire && hpF > 0.4)) {
      a.tgt = tgt; a.mode = 'fight'; if (smart(h, 1)) aiSeen(h, tgt, killable); aiCombat(h, tgt, foes);
      if (!h.melee) { const m = foes.find(e => e.melee && e._d < 330); if (m) { const an = fatan2(h.y - m.y, h.x - m.x); const kx = h.x + fcos(an) * 220, ky = h.y + fsin(an) * 220; if (walkable(kx, ky)) a.kite = { x: kx, y: ky }; } }
      return true;
    }
  }
  let best = null, bs = 1e9;
  for (const u of G.units) {
    if (u.kind !== 'minion' || u.team !== E || u.dead || !u.vis[T]) continue;
    const ds = hyp(u.x - st.x, u.y - st.y); if (ds > st.range + 300) continue;
    if (u.mtype === 'lord') { best = u; bs = -1; break; }
    const sc = u.hp * 0.5 + hyp(u.x - h.x, u.y - h.y) + ds * 0.5; if (sc < bs) { bs = sc; best = u; }
  }
  if (best) { a.tgt = best; a.mode = 'fight'; if (best.mtype === 'lord') aiPve(h, best); else { aiWave(h, best, mpF); if (tgt) aiPoke(h, tgt, foes); } return true; }
  if (tgt) aiPoke(h, tgt, foes);
  const d = hyp(home.x - st.x, home.y - st.y) || 1; a.goal = { x: st.x + (home.x - st.x) / d * 230, y: st.y + (home.y - st.y) / d * 230 }; return true;
}
/* Where a bot that backs off backs off to (bolder, kit 49): the ground just behind the nearest structure of its side that stands, where
   it has cover and can turn round; home only when it is behind that already. */
function aiCover(h) {
  const T = h.team, b = MAP.spawn[T], st = nearStruct(T, h.x, h.y); if (!st) return b;
  const d = hyp(b.x - st.x, b.y - st.y) || 1; if (hyp(b.x - h.x, b.y - h.y) < d + 60) return b;
  return { x: st.x + (b.x - st.x) / d * 200, y: st.y + (b.y - st.y) / d * 200 };
}
/* Riverback (kit 49, bit 256). What it leaves is worth a fight, so both sides want it. A few seconds before it surfaces (RIVER_SETUP,
   by how organised the side is) whoever of ours is fit and near enough is called to the pit: jungler, roamer, the mid and top
   laners, the carry too once the match is old; they gather a little to our side of it and go in when enough are there. If they
   have started on it first, it is a contest. Either way, whoever of theirs comes to the pit is fought there (aiCall, aiDecide).
   And with too few of ours for that, a jungler with Retribution in hand goes alone for the beast once it is half down: `steal`. */
const RIVER_SETUP = [-1, 8, 14, 18];
function riverCall(T, tm, fit, theirsAt) {
  const E = 1 - T, ep = G.epic, tur = ep.turtle, pit = MAP.turtle, up = !!tur && !tur.dead;
  if (ep.turtleDone || (!up && !(ep.turtleT <= RIVER_SETUP[tm.org]))) return null;
  const late = G.t > 540, theirs = up && !!tur.aggro && tur.aggro.team === E, seen = theirsAt(pit.x, pit.y, 1300), cool = G.t < (tm.turtleT || 0);       // (cool: we have just given it up: only the steal is still on)
  const who = fit.filter(h => (h.ai.pos !== 'carry' || late) && hyp(h.x - pit.x, h.y - pit.y) < (h.ai.pos === 'jungle' || h.ai.pos === 'roam' ? 4200 : 3300));
  let lv = 0; for (const h of who) lv += h.level;
  if (!cool && who.length >= 2 && lv >= 7 && who.length >= seen - (theirs && tur.hp < tur.maxHp * 0.75 ? 1 : 0)) {       // (the beast has been at them: one fewer of us will do)
    if (theirs) return { type: 'contest', which: 'turtle', x: tur.x, y: tur.y, members: who, until: G.t + 26, rv: true };
    const r = rallyAt(T, pit); return { type: 'turtle', x: r.x, y: r.y, members: who, need: Math.min(who.length, seen >= 2 ? 3 : 2), phase: 'gather', until: G.t + 55 + (up ? 0 : ep.turtleT), rv: true };
  }
  if (theirs && tm.org >= 2 && tur.hp < tur.maxHp * 0.55) { const j = fit.find(h => h.spell === 'retribution' && h.spellCd < 6 && h.hp / h.maxHp > 0.6 && hyp(h.x - pit.x, h.y - pit.y) < 3000); if (j) return { type: 'contest', which: 'turtle', x: tur.x, y: tur.y, members: [j], until: G.t + 18, rv: true, steal: true }; }
  return null;
}
/* ============================================================
   Team play. Once a second each side's bots take stock together and may make a call: a plan with a place, a purpose and the bots
   it is for. A bot on a call follows it ahead of its own laning (never ahead of its own survival), and the call is over when it
   has done its work, gone wrong or run out of time. ai.org says how much of this a bot does: 0 none (every bot for itself),
   1 the great beasts, sieges and falling back together, 2 ganks, counters and caution as well, 3 the same, sharper.
   A human on the team is never on a call (he is told of it and counted when he is there).
   ============================================================ */
function laneAt(x, y) { let best = null, bd = 430; for (const n of LANE_NAMES) { const d = polyDist(x, y, MAP.lanes[n]); if (d < bd) { bd = d; best = n; } } return best; }
function nearStruct(team, x, y) { let best = G.crystals[team].dead ? null : G.crystals[team], bd = best ? hyp(best.x - x, best.y - y) : 1e9; for (const s of G.turrets) if (s.team === team && !s.dead) { const d = hyp(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } } return best; }
function rallyAt(T, m) { const b = MAP.spawn[T], d = hyp(b.x - m.x, b.y - m.y) || 1; return nearestWalkable(m.x + (b.x - m.x) / d * 400, m.y + (b.y - m.y) / d * 400); }
function teamPlan(T, tm) {
  const E = 1 - T, mine = G.heroes.filter(h => h.team === T), foes = G.heroes.filter(h => h.team === E);
  const up = mine.filter(h => !h.dead), fit = up.filter(h => h.ai && h.ai.org > 0 && h.hp / h.maxHp > 0.5 && h.ai.mode !== 'retreat');
  // what is known of them: where each was last seen, and how many are alive and out of sight
  const seen = tm.seen || (tm.seen = {}); let unseen = 0;
  for (const e of foes) { if (e.dead) { seen[e.id] = null; continue; } if (e.vis[T]) seen[e.id] = { x: e.x, y: e.y, t: G.t }; else if (!seen[e.id] || G.t - seen[e.id].t > 4) unseen++; }
  tm.unseen = unseen;
  tm.lordWait = false;
  let c = tm.call;
  tm.lordSoon = tm.org >= 2 && !G.epic.lord && G.epic.lordT < 50 && tm.avg >= 7.8 && !tm.escort;       // the Shardlord is less than a minute off: no time for adventures
  if (c) { const why = tm.escort ? 'march' : tm.lordSoon && G.epic.lordT <= LORD_SETUP[tm.org] && c.type !== 'lord' && c.type !== 'defend' ? 'lordtime' : callOver(T, tm, c, up, foes); if (why) { callEnd(T, tm, c, why); c = tm.call; if (why === 'lordtime') tm.callT = 0; } }
  if (!c && G.t >= (tm.callT || 0)) { c = pickCall(T, tm, up, fit, foes); if (c) callStart(T, tm, c); }
  if (c && (c.type === 'lord' || c.type === 'defend')) for (const h of fit) if (!c.members.includes(h) && (c.type === 'defend' || hyp(h.x - MAP.lord.x, h.y - MAP.lord.y) < 4400)) c.members.push(h);       // whoever is fit again joins
  if (c && c.rv && !c.steal) for (const h of fit) if (!c.members.includes(h) && (h.ai.pos !== 'carry' || G.t > 540) && hyp(h.x - MAP.turtle.x, h.y - MAP.turtle.y) < 3300) c.members.push(h);
  if (c && c.type === 'lord' && c.phase === 'gather') tm.lordWait = true;
  if (c && c.phase === 'gather') {
    let n = 0; for (const h of c.members) if (!h.dead && hyp(h.x - c.x, h.y - c.y) < 640) n++;
    for (const h of up) if (!h.ai && hyp(h.x - c.x, h.y - c.y) < 800) n++;       // a human who has come along counts
    if (c.type === 'lord') {       // the Shardlord is taken when it is there and enough of us are: four, or three with more of us standing than of them
      const l = G.epic.lord; if (l && !l.dead) { if (!c.upT) c.upT = G.t; const adv = up.length - foes.filter(e => !e.dead).length; if ((n >= 4 && adv >= 0) || (n >= 3 && adv >= 1) || (n >= 2 && adv >= 2) || (n >= 3 && l.aggro && l.aggro.team === 1 - T)) c.phase = 'go'; }       // or they have started on it with us standing there
    } else if (c.rv) {       // Riverback: in when it is up and enough of us are at the rally; or they have started on it; or we have waited long enough
      const t = G.epic.turtle; if (t && !t.dead) { if (!c.upT) c.upT = G.t; if (n >= c.need || (n >= 2 && G.t - c.upT > 7) || (n >= 1 && t.aggro && t.aggro.team === 1 - T)) c.phase = 'go'; }
    } else if (n >= c.need || G.t - c.t0 > 15) c.phase = 'go';
  }
}
function callStart(T, tm, c) { c.t0 = G.t; c.team = T; tm.call = c; tm.calls = (tm.calls || 0) + 1; ev({ t: 'call', team: T, type: c.type, steal: !!c.steal, which: c.which || null, lane: c.lane || null, who: c.tgt ? c.tgt.name : null, x: c.x, y: c.y, n: c.members.length }); }
function callEnd(T, tm, c, why) {
  tm.call = null; tm.callT = G.t + 2; const q = tm.org >= 3 ? 0.75 : 1;
  { const w = tm.why || (tm.why = {}), k = c.type + ':' + why; w[k] = (w[k] || 0) + 1; }       // how calls ended, for the record
  if (c.type === 'gank') { tm.gankT = G.t + (why === 'done' ? 16 : 26) * q; tm.ganks = (tm.ganks || 0) + 1; if (why === 'done') tm.gankKills = (tm.gankKills || 0) + 1; }
  if (c.type === 'counter') tm.counterT = G.t + 12;
  if (c.type === 'lord' && why !== 'done') tm.lordT = G.t + 22; if ((c.type === 'turtle' || (c.rv && c.type === 'contest')) && why !== 'done') tm.turtleT = G.t + (c.rv ? 8 : 22);
  if (c.type === 'gank' && why === 'done' && !tm.escort) {       // he is down: his lane is open for a moment, so the same bots lean on it
    const m = c.members.filter(h => !h.dead && h.hp / h.maxHp > 0.4); if (m.length) callStart(T, tm, { type: 'push', lane: c.lane, members: m, until: G.t + 14, x: c.x, y: c.y });
  }
}
/* why a call is over, or null while it stands */
function callOver(T, tm, c, up, foes) {
  if (G.t > c.until) return 'time';
  const E = 1 - T, live = c.members.filter(h => !h.dead && h.hp / h.maxHp > 0.3 && h.ai.mode !== 'retreat'), foeUp = foes.filter(e => !e.dead);
  const keen = smartT(T, 128), power = (list, x, y, r) => { let p = 0; for (const u of list) if (hyp(u.x - x, u.y - y) < r) p += aiPower(u, keen); return p; };
  switch (c.type) {
    case 'gank': {
      const t = c.tgt; if (t.dead) return 'done';
      const s = tm.seen[t.id]; if (!s || G.t - s.t > 3.5) return 'lost';
      if (!c.gankers.some(h => live.includes(h))) return 'hurt';
      c.x = s.x; c.y = s.y;
      const st = nearStruct(E, t.x, t.y); if (st && hyp(t.x - st.x, t.y - st.y) < st.range + 50 && !(tm.org >= 3 && t.hp / t.maxHp < 0.28)) return 'safe';
      const them = foeUp.filter(e => e.vis[T]); if (power(them, t.x, t.y, 850) > power(up, t.x, t.y, 1500) * 1.35) return 'odds';
      return null;
    }
    case 'lord': case 'turtle': {
      const m = G.epic[c.type];
      if (c.type === 'lord' && !m) return c.upT ? (G.pending.some(p => p.team === T) ? 'done' : 'lost') : null;       // waiting for it at the pit
      if (!m && c.rv && !c.upT) return null;       // (Riverback has not surfaced yet: at the pit when it does)
      if (!m || m.dead) return 'done';
      if (c.type === 'lord') {
        if (c.phase === 'gather') return c.upT && G.t - c.upT > 35 ? 'thin' : null;
        if (live.length < 2) return 'hurt';
        const them = foeUp.filter(e => e.vis[T]), pt = power(them, m.x, m.y, 1100); if (pt > 0 && pt > power(live, m.x, m.y, 1500) * 1.3) return 'odds';
        return null;
      }
      if (live.length < Math.max(2, c.need - 1)) return 'hurt';
      const them = foeUp.filter(e => e.vis[T]), pt = power(them, m.x, m.y, 1100); if (pt > 0 && pt > power(live, m.x, m.y, 1300) * (c.rv ? 1.45 : 1.25)) return 'odds';
      return null;
    }
    case 'contest': {
      const m = G.epic[c.which]; if (!m || m.dead) return 'done'; if (live.length < (c.steal ? 1 : 2)) return 'hurt';
      if (c.steal) return c.members[0].spellCd > 6 || G.t - c.t0 > 4 && !(m.aggro && m.aggro.team === E) ? 'clear' : null;
      if (!m.aggro && G.t - c.t0 > 6 && !foeUp.some(e => e.vis[T] && hyp(e.x - m.x, e.y - m.y) < 1200)) return 'clear';
      return null;
    }
    case 'defend': { if (c.unit.dead) return 'done'; const st = nextStructure(T, c.lane); if (!st) return 'done'; c.x = st.x; c.y = st.y; return null; }
    case 'siege': return up.length - foeUp.length < 1 || !live.length ? 'even' : null;
    case 'push': return live.length ? null : 'hurt';
    case 'counter': { const p = c.ally; if (p.dead || !live.length) return 'hurt'; c.x = p.x; c.y = p.y; return G.t - c.t0 > 3 && !foeUp.some(e => e.vis[T] && hyp(e.x - p.x, e.y - p.y) < 1000) ? 'clear' : null; }
    case 'regroup': return up.length - foeUp.length >= -1 ? 'even' : null;
  }
  return 'time';
}
/* the lane to lean on with numbers in hand: where a wave of ours is nearest to something of theirs that can be hit, the weaker the better */
function siegeLane(T) {
  let best = null, bs = 1e9;
  for (const n of G.lanes) { const st = nextStructure(1 - T, n); if (!st || st.locked) continue; const f = G.laneFront[T][n], path = LANE_PATH[T][n];
    const gap = f ? Math.max(0, progOf(path, st.x, st.y) - f.prog) : 5000, s = gap + (st.hp + (st.plate || 0)) / st.maxHp * 1400 - (st.kind === 'crystal' ? 2500 : 0); if (s < bs) { bs = s; best = n; } }
  return best;
}
function siegers(fit, lane) { return fit.filter(h => h.ai.pos === 'jungle' || h.ai.pos === 'roam' || h.ai.homeLane === lane); }       // who leans on a lane: its own bots and those with no lane of their own to keep
const LORD_SETUP = [-1, -1, 30, 34];       // seconds before the Shardlord comes that a team starts to set up for it, by how organised it is (Easy bots wait until it is there)
function pickCall(T, tm, up, fit, foes) {
  const org = tm.org, E = 1 - T, foeUp = foes.filter(e => !e.dead), adv = up.length - foeUp.length;
  if (tm.escort || G.pending.some(p => p.team === T)) return null;       // our own Shardlord is marching, or about to: going with it is the plan
  const near = (list, x, y, r) => list.filter(h => hyp(h.x - x, h.y - y) < r);
  const theirsAt = (x, y, r) => { let n = 0; for (const e of foeUp) { const s = tm.seen[e.id]; if (s && G.t - s.t < 5 && hyp(s.x - x, s.y - y) < r) n++; } return n; };
  let wait = 99; for (const e of foes) if (e.dead && e.respawnT < wait) wait = e.respawnT;       // how soon the first of their fallen is back
  // 0. their Shardlord is marching on us: everyone to the lane it is in, to stand at the structure it will reach first and bring it down there
  for (const u of G.units) if (u.kind === 'minion' && u.mtype === 'lord' && u.team === E && !u.dead) { const st = nextStructure(T, u.lane); if (st) return { type: 'defend', lane: u.lane, unit: u, x: st.x, y: st.y, members: up.filter(h => h.ai && h.ai.org > 0), until: G.t + 150 }; }
  // 1. they have started on one of the great beasts: fight them for it if as many of us can get there, else take something of theirs meanwhile
  const contest = which => {
    const m = G.epic[which]; if (!m || m.dead || !m.aggro || m.aggro.team !== E || m.hp > m.maxHp * 0.93) return null;
    const big = which === 'lord', seen = theirsAt(m.x, m.y, 950), there = Math.max(big ? 3 : 1, seen), us = big ? near(fit, m.x, m.y, 3400) : near(fit, m.x, m.y, 2600).filter(h => h.ai.pos === 'jungle' || h.ai.pos === 'mid' || h.ai.pos === 'top');
    if (us.length >= 2 && (us.length >= there || (big && us.length >= 3 && us.length >= seen - 1 && m.hp < m.maxHp * 0.6))) return { type: 'contest', which, x: m.x, y: m.y, members: us, until: G.t + 24 };       // the Shardlord wears them down: one fewer of us will do once it has
    if (big && fit.length >= 2) { const lane = siegeLane(T), who = lane ? siegers(fit, lane) : []; if (who.length) { const st = nextStructure(E, lane); return { type: 'siege', lane, members: who, until: G.t + 20, x: st.x, y: st.y, trade: true }; } }
    return null;
  };
  if (org >= 2) { const q = contest('lord'); if (q) return q; }
  // 2. the Shardlord: be at the pit when it comes (it decides most matches), and take it with four of ours there, or three and more of us standing than of them
  const lord = G.epic.lord, pit = MAP.lord, lordUp = !!lord && !lord.dead;
  if ((lordUp ? !lord.aggro : G.epic.lordT <= LORD_SETUP[org]) && G.t >= (tm.lordT || 0) && tm.avg >= 7.8) {
    // whoever of ours is near enough to be there in time; the hurt go home first and come back whole (see aiDecide), so they count
    const us = up.filter(h => h.ai && h.ai.org > 0 && (hyp(h.x - pit.x, h.y - pit.y) < 4400 || h.ai.mode === 'retreat')), far = theirsAt(pit.x, pit.y, 2600) === 0;
    if (us.length >= 3 && (!lordUp || (us.length >= 4 ? adv >= 0 : adv >= 1 || tm.avg >= 10 || (far && tm.avg >= 9)))) { const r = rallyAt(T, pit); return { type: 'lord', x: r.x, y: r.y, members: us, need: 3, phase: 'gather', until: G.t + 75 + (lordUp ? 0 : G.epic.lordT) }; }
  }
  if (tm.lordSoon) return null;       // nothing else is started with the Shardlord this close
  const rv = smart49(T, 256);
  if (rv) { const q = riverCall(T, tm, fit, theirsAt); if (q) return q; }       // (kit 49: Riverback is set up for and fought for)
  if (org >= 2 && !rv) { const q = contest('turtle'); if (q) return q; }
  // 3. Riverback: two or more of ours near it and fewer of theirs
  const tur = G.epic.turtle;
  if (!rv && tur && !tur.dead && !tur.aggro && G.t >= (tm.turtleT || 0)) {
    const us = near(fit, tur.x, tur.y, 3000).filter(h => h.ai.pos === 'jungle' || h.ai.pos === 'mid' || h.ai.pos === 'top'), lv = us.reduce((s, h) => s + h.level, 0);
    if (us.length >= 2 && lv >= 7 && (us.some(h => h.retri) || us.length >= 3) && theirsAt(tur.x, tur.y, 1500) < us.length) { const r = rallyAt(T, tur); return { type: 'turtle', x: r.x, y: r.y, members: us, need: 2, phase: 'gather', until: G.t + 45 }; }
  }
  // 4. one of ours is being ganked (two or more of theirs on him in a lane): the jungler or roamer goes, if that evens it
  if (org >= 2 && G.t >= (tm.counterT || 0)) for (const p of up) {
    if (p.hp / p.maxHp < 0.3 || G.t - p.lastHeroHitT > 2.5 || !laneAt(p.x, p.y)) continue;
    const them = foeUp.filter(e => e.vis[T] && hyp(e.x - p.x, e.y - p.y) < 850).length, mates = near(up, p.x, p.y, 850).length; if (them < 2 || them <= mates) continue;
    const come = fit.filter(h => (h.ai.pos === 'jungle' || h.ai.pos === 'roam') && h !== p && hyp(h.x - p.x, h.y - p.y) > 850 && hyp(h.x - p.x, h.y - p.y) < 2500).slice(0, 2);
    if (come.length && mates + come.length >= them) return { type: 'counter', ally: p, lane: laneAt(p.x, p.y), x: p.x, y: p.y, members: come, until: G.t + 9 };
  }
  // 5. a gank of our own
  if (org >= 2) { const g = pickGank(T, tm, up, fit, foeUp); if (g) return g; }
  // 6. two more of us standing than of them: knock something down before they are back
  if (adv >= 2 && G.t > 150 && fit.length >= 2 && wait > 7) { const lane = siegeLane(T), who = lane ? siegers(fit, lane) : []; if (who.length) { const st = nextStructure(E, lane); return { type: 'siege', lane, members: who, until: G.t + clamp(wait + 5, 10, 26), x: st.x, y: st.y }; } }
  // 7. two fewer: keep back and keep together until they are not
  if (adv <= -2 && G.t > 480 && up.some(h => h.ai)) return { type: 'regroup', members: up.filter(h => h.ai && h.ai.org > 0), until: G.t + 14, x: MAP.spawn[T].x, y: MAP.spawn[T].y };
  return null;
}
/* Whom to gank: someone of theirs in a lane, in sight, away from his turret and his friends, with one of ours near him or the wave at
   his feet, and the jungler (on Hard the roamer too) close enough to arrive while it still matters. The further he has
   come forward and the less health he has, the better. */
function pickGank(T, tm, up, fit, foeUp) {
  if (G.t < 70 || G.t < (tm.gankT || 0) || (Math.floor(G.t) & 1) !== T) return null;       // (looked for every other second, the two sides on alternate ones: measuring the walks is the dearest thing the team brain does)
  const E = 1 - T, org = tm.org;
  const gk = fit.filter(h => (h.ai.pos === 'jungle' || (org >= 3 && h.ai.pos === 'roam')) && h.hp / h.maxHp > 0.62 && h.mp / h.maxMp > 0.3 && G.t - h.lastDmgT > 1.5);
  if (!gk.length) return null;
  const cand = [];
  for (const e of foeUp) {
    if (!e.vis[T] || e.locked) continue;
    const lane = laneAt(e.x, e.y); if (!lane) continue;
    const st = nearStruct(E, e.x, e.y), dT = st ? hyp(e.x - st.x, e.y - st.y) - st.range : 2000; if (dT < 240) continue;
    const path = LANE_PATH[T][lane], prog = progOf(path, e.x, e.y) / path.len;       // 0 at our end of the lane, 1 at theirs
    let friends = 0; for (const o of foeUp) if (o !== e && o.vis[T] && hyp(o.x - e.x, o.y - e.y) < 780) friends++;
    const here = up.filter(h => hyp(h.x - e.x, h.y - e.y) < 950 && h.hp / h.maxHp > 0.42), come = gk.filter(h => !here.includes(h) && hyp(h.x - e.x, h.y - e.y) < 3300).sort((p, q) => hyp(p.x - e.x, p.y - e.y) - hyp(q.x - e.x, q.y - e.y)).slice(0, 2);
    if (!come.length) continue;
    const us = here.length + come.length, them = 1 + friends; if (us <= them || (!here.length && e.hp / e.maxHp > 0.5)) continue;
    const sc = (1 - e.hp / e.maxHp) * 2 + (0.6 - prog) * 3.2 + (us - them) * 0.7 + Math.min(1, dT / 900) * 0.6 - hyp(come[0].x - e.x, come[0].y - e.y) / 3200 - (here.length ? 0 : 0.7) + (e.stunT > 0 || e.rootT > 0 ? 0.4 : 0);
    const ls = nextStructure(E, lane), pE = progOf(path, e.x, e.y), dL = ls ? progOf(path, ls.x, ls.y) - ls.range - pE : 3000;       // how far he has to run up his lane to be under cover
    if (sc > (org >= 3 ? 1.1 : 1.3) && dL > 240) cand.push({ sc, e, lane, ls, dL, path, come, here, edge: us - them });
  }
  /* Can it work at all? He needs `flee` seconds to the cover of his turret once he runs, and he runs when he sees what is coming. So either
     the ganker has a way round to the road behind him (by the river, or from further up the lane); or someone of ours is on him already,
     the ganker is there within a couple of seconds of when he could be home, and the further he has to run the more health he may
     still have (our laner is hitting him all the way). Anything else is a walk for nothing. The walks are measured along the paths. */
  cand.sort((p, q) => q.sc - p.sc);
  for (const k of cand.slice(0, 2)) {
    const e = k.e, g = k.come[0], ms = Math.max(200, g.ms), mE = Math.max(200, e.ms), flee = k.dL / mE, held = e.stunT > 0.5 || e.rootT > 0.5 ? 1 : 0, pE = progOf(k.path, e.x, e.y);
    // a place on the road behind him that the ganker can walk to without coming near him on the way (so, unseen until he is there): the nearest such, nine seconds off at most
    let cut = null, tc = 9;
    for (let d = 450, n = 0; d <= k.dL - 20 && n < 3; d += 450, n++) { const q = pointAlong(k.path, pE + d); if (hyp(q.x - g.x, q.y - g.y) / ms >= tc) continue; const t = pathLen(g, q.x, q.y, e, 720) / ms; if (t < tc) { tc = t; cut = q; } }
    const lim = flee + 2 + held, direct = cut ? 0 : hyp(e.x - g.x, e.y - g.y) / ms > lim ? 99 : pathLen(g, e.x, e.y) / ms; if (!cut && !(k.here.length && direct <= flee + 2 + held && e.hp / e.maxHp <= 0.45 + 0.1 * flee + (k.edge >= 2 ? 0.15 : 0) + held * 0.2)) continue;
    return { type: 'gank', lane: k.lane, tgt: e, x: e.x, y: e.y, cut, gankers: k.come, members: k.come.concat(k.here.filter(h => h.ai && h.ai.org > 0 && h.hp / h.maxHp > 0.4)), until: G.t + Math.max(13, (cut ? tc : direct) + 7) };
  }
  return null;
}
/* how long the walk is, along the path a bot would take; with `by`, a walk that passes within `r` of him does not count (it is no way round him) */
function pathLen(h, x, y, by, r) { const P = findPath(h.x, h.y, x, y, aiCost(h.team)); if (!P) return 1e9; let l = 0, px = h.x, py = h.y; for (const q of P) { if (by && segDist(by.x, by.y, px, py, q.x, q.y) < r) return 1e9; l += hyp(q.x - px, q.y - py); px = q.x; py = q.y; } return l; }
/* A bot on a call. True: the call has said what it does this turn. False: nothing for it right now, the bot's own rules go on. */
const LANE_WORD = { top: 'top', mid: 'mid', bot: 'bottom' };
function aiCall(h, c, foes, hpF, late) {
  const a = h.ai, T = h.team, nf = foes[0] || null;
  if (late && (c.type === 'gank' || c.type === 'counter')) return false;
  switch (c.type) {
    case 'gank': {
      const t = c.tgt, s = G.team[T].seen[t.id]; if (!s || t.dead) return false;
      const d = hyp(s.x - h.x, s.y - h.y), mine = c.gankers.includes(h);
      if (nf && nf !== t && nf._d < 520 && d > 700) return false;       // someone else of theirs is in the way: the ordinary rules deal with him
      a.plan = 'Ganking ' + LANE_WORD[c.lane];
      /* The way in. Whoever comes from the river or from further up the lane goes for the road behind him, between him and his turret, and
         only then at him: he runs for home when he sees he is outnumbered, and home is then through us. From our own side there is
         no getting behind him unseen, so it is straight at him. */
      let cut = null;
      if (mine && c.cut) { const path = LANE_PATH[T][c.lane]; if (hyp(c.cut.x - h.x, c.cut.y - h.y) < 160 || (laneAt(h.x, h.y) === c.lane && progOf(path, h.x, h.y) > progOf(path, s.x, s.y) + 100)) c.cut = null; else cut = c.cut; }       // once on the road behind him: at him
      if (t.vis[T] && d < (cut ? 640 : 980)) {
        if (turretThreat(T, t.x, t.y, -30, h) && !(a.P.dive && t.hp / t.maxHp < 0.28 && hpF > 0.55)) { a.goal = { x: h.x, y: h.y }; return true; }       // he made his turret: not under it
        let ready = 0; for (const m of c.members) if (!m.dead && hyp(m.x - t.x, m.y - t.y) < 1080) ready++;
        if (mine || ready >= 2 || d < 430) { a.tgt = t; a.mode = 'fight'; aiCombat(h, t, foes); return true; }       // the laner goes in when help is there, not before
        return false;
      }
      if (!mine) return false;       // the laner keeps his lane until then
      a.goal = cut || { x: s.x, y: s.y }; return true;
    }
    case 'counter': {       // to the ally; once there, whoever is on him is fought by the ordinary rules
      if (hyp(c.x - h.x, c.y - h.y) < 750 || (nf && nf._d < 600)) return false;
      a.plan = 'Countering a gank on ' + c.ally.name; a.goal = { x: c.x, y: c.y }; return true;
    }
    case 'defend': {       // to the structure their Shardlord is making for; once it is there, it comes down before anything else
      const m = c.unit; if (!m || m.dead) return false;
      if (!late && nf && nf._d < (h.melee ? 420 : 340)) return false;       // one of theirs on top of us: the ordinary rules
      a.plan = 'Defending against the Shardlord';
      if (hyp(m.x - h.x, m.y - h.y) < 820 && hyp(m.x - c.x, m.y - c.y) < 1000) { a.tgt = m; a.mode = 'fight'; aiPve(h, m); return true; }
      if (hyp(c.x - h.x, c.y - h.y) > 640) { const b = MAP.spawn[T], d = hyp(b.x - c.x, b.y - c.y) || 1; a.goal = { x: c.x + (b.x - c.x) / d * 210, y: c.y + (b.y - c.y) / d * 210 }; return true; }
      return false;       // there before it: the wave and whoever comes with it, by the ordinary rules
    }
    case 'lord': case 'turtle': case 'contest': {
      const which = c.which || c.type, m = G.epic[which], pit = MAP[which], wait = !m && (c.type === 'lord' || (!!c.rv && c.type === 'turtle'));
      if (wait) { if ((c.type === 'lord' ? G.epic.lordT : G.epic.turtleT) > hyp(c.x - h.x, c.y - h.y) / Math.max(200, h.ms) * 1.3 + (c.rv ? 7 : 4)) return false; }       // not there yet: at the pit when it comes, leaving the lane no sooner than the walk takes
      else if (!m || m.dead) return false;
      if (c.steal) {       // alone, for the beast and not for them: to within reach of it, and the Retribution the moment that would finish it
        if (!late && nf && nf._d < 260 && hpF < 0.5) return false;
        a.plan = 'Stealing Riverback'; const d = hyp(m.x - h.x, m.y - h.y) - m.r;
        if (h.spell === 'retribution' && h.spellCd <= 0 && d < 480 && m.hp <= retriDmg(h) && castSkill(h, 3, m.x, m.y)) return true;
        if (d > 400) a.goal = { x: m.x, y: m.y }; else if (m.hp < retriDmg(h) * 2.2) { a.tgt = m; } else a.goal = { x: h.x, y: h.y };
        return true;
      }
      // heroes first, by the ordinary rules, but only those who are in it: on the way one who is on top of us, at the pit whoever has come to the pit.
      // (Whoever of theirs is merely in sight, in a lane near by, is not worth leaving a beast half done for: it heals.)
      if (!late && (hyp(pit.x - h.x, pit.y - h.y) > 1300 ? nf && nf._d < 320 : foes.some(e => e._d < 430 || hyp(e.x - pit.x, e.y - pit.y) < (c.rv ? 950 : 720)))) return false;
      a.plan = wait ? (c.type === 'lord' ? 'Setting up for the Shardlord' : 'Setting up for Riverback') : c.type === 'contest' ? 'Contesting ' + (c.which === 'lord' ? 'the Shardlord' : 'Riverback') : c.type === 'lord' ? (c.phase === 'gather' ? 'Gathering for the Shardlord' : 'Taking the Shardlord') : 'Taking Riverback';
      if (wait || (c.type !== 'contest' && c.phase === 'gather')) { a.goal = { x: c.x, y: c.y }; return true; }
      if (hyp(m.x - h.x, m.y - h.y) > 900) { a.goal = { x: m.x, y: m.y }; return true; }
      a.tgt = m; aiPve(h, m); return true;
    }
  }
  return false;       // siege, push and regroup shape the ordinary rules instead (lane, caution): see aiDecide
}
/* A telegraphed blow about to land where the bot stands (anything of theirs, or a beast's, that marks the ground first): the way out
   of it, if there is time to walk there. Each bot notices each such blow or does not, once: the sharper the bot, the likelier. */
function aiDanger(h) {
  const org = h.ai.org; if (org < 2 || h.rootT > 0 || h.stunT > 0) return null;
  for (const z of G.areas) {
    if (z.type === 'zone' && z.hold && z.team !== h.team && z.t > 0.3 && z.r) {       // ground that roots whoever stays on it: out by the nearest edge, if that can be reached before it holds (and if this bot has taken it in)
      const s = z.hold.by[h.id]; if (s && s.held) continue; const dx = h.x - z.x, dy = h.y - z.y, d = hyp(dx, dy), out = z.r + h.r * 0.6 + 25; if (d >= out) continue;
      const k = z._dz || (z._dz = {}); if (k[h.id] == null) k[h.id] = rnd() < (org >= 3 ? 0.9 : 0.55); if (!k[h.id]) continue;
      const left = z.hold.stay - (s && s.k >= z.hold.k - 1 ? (s.n - 1) * z.tick : 0); if ((out - d) / Math.max(120, h.ms * 0.7) > left + 0.15) continue;       // too deep in it: no use running
      if (d > 6) return { x: dx / d, y: dy / d }; const b = MAP.spawn[h.team], l = hyp(b.x - h.x, b.y - h.y) || 1; return { x: (b.x - h.x) / l, y: (b.y - h.y) / l };
    }
    if (z.type !== 'delay' || z.team === h.team || !(z.t > 0.1) || !z.r) continue;
    const dx = h.x - z.x, dy = h.y - z.y, d = hyp(dx, dy), out = z.r + h.r * 0.6 + 25; if (d >= out) continue;
    const k = z._dz || (z._dz = {}); if (k[h.id] == null) k[h.id] = rnd() < (org >= 3 ? 0.9 : 0.55); if (!k[h.id]) continue;
    if ((out - d) / Math.max(120, h.ms) > z.t + 0.12) continue;       // too deep in it: no use running
    if (d > 6) return { x: dx / d, y: dy / d }; const b = MAP.spawn[h.team], l = hyp(b.x - h.x, b.y - h.y) || 1; return { x: (b.x - h.x) / l, y: (b.y - h.y) / l };
  }
  return null;
}
/* What a bot buys. It starts from its class's build and answers the other side with it: resist against a side that deals mostly
   magic, armour against one that does not, the boots to match; a piece of safety for a carry once someone over there is fed; armour
   or resist piercing moved up when they have two or more heroes who are hard to bring down; and the Ironwill Totem only when they have
   the crowd control to make it worth pressing. What is already in the bag (or begun) is never thrown over. */
const defMagic = d => G.kit >= 22 ? d.magic : d.magic21, defCc = d => G.kit >= 22 ? d.ccN : d.ccN21;       // what a hero is to play against, by the kit of the match
function aiBuild(h) {
  const base = (h.bld || h.def.build).slice(), cls = h.cls || h.def.cls, foes = G.heroes.filter(e => e.team !== h.team); if (!foes.length) return base;       // (bld, cls: the build and class of the role it is played in)
  let phys = 0, magic = 0, cc = 0, tough = 0, fed = null;
  for (const e of foes) { const w = 1 + e.goldEarned / 5000 + e.kills * 0.12, m = defMagic(e.def); magic += w * m; phys += w * (1 - m); cc += defCc(e.def); if (e.def.cls === 'Tank' || (e.def.cls === 'Fighter' && e.items.some(k => ITEMS[k].armor >= 30 || ITEMS[k].hp >= 500))) tough++; if (e.kills >= 4 && e.kills >= e.deaths * 2 && (!fed || e.kills > fed.kills)) fed = e; }
  const ms = magic / (magic + phys), swap = (from, to) => { const i = base.indexOf(from); if (i >= 0 && !base.includes(to)) base[i] = to; }, up = (k, to) => { const i = base.indexOf(k); if (i > to) { base.splice(i, 1); base.splice(to, 0, k); } };
  if (cls !== 'Mage') { if (ms >= 0.58 && (cls === 'Tank' || cls === 'Fighter' || cls === 'Support' || ms >= 0.75)) for (const b of ['greaves', 'swift']) swap(b, 'wardboots'); else if (ms <= 0.3 && (cls === 'Tank' || cls === 'Fighter' || cls === 'Support')) swap('wardboots', 'greaves'); }
  if (base.includes('ironbark') && base.includes('spellward')) { if (ms > 0.5) up('spellward', base.indexOf('ironbark')); }
  else if (ms > 0.62) swap('ironbark', 'spellward'); else if (ms < 0.25) swap('spellward', 'ironbark');
  if (base.includes('totem') && cc <= 2) swap('totem', cls === 'Marksman' ? 'quickblade' : cls === 'Assassin' ? 'sunder' : 'titan');
  if (tough >= 2) { if (cls === 'Mage') up('voidcrystal', 2); else if (cls === 'Marksman' || cls === 'Assassin' || cls === 'Fighter') { if (!base.includes('giantslayer') && !base.includes('sunder')) base[5] = 'giantslayer'; up(base.includes('giantslayer') ? 'giantslayer' : 'sunder', 2); } }
  if (fed && (cls === 'Marksman' || cls === 'Mage' || cls === 'Assassin')) { const k = defMagic(fed.def) > 0.5 ? 'spellward' : 'bastion'; if (!base.includes(k)) base[4] = k; }
  // what is owned keeps its place, and so does the item being saved for if a part of it is already in the bag
  const mine = h.items.filter(k => !ITEMS[k].part), cur = (h.ai.build || h.bld || h.def.build).find(k => !mine.includes(k)), begun = cur && missingParts(h, cur).length < (ITEMS[cur].from || []).length ? [cur] : [];
  const out = mine.slice(); for (const k of begun.concat(base)) if (!out.includes(k) && out.length < 6 && !(ITEMS[k].boots && out.some(q => ITEMS[q].boots))) out.push(k);
  return out;
}

/* ============================================================
   What a bot buys, as of KIT_V 47 (aiBuild47; before it, and for a side told to play as before: aiBuild above).
   A bot starts from its class's build, as it always did, and every twenty seconds takes stock (aiScout) and puts the build together
   again piece by piece: each item is worth its place in the class's build (AI_PRIOR) and, on top of that, whatever it is worth
   MORE against this five and to this bot than it would be against five ordinary heroes to a bot that lacks nothing (aiWorth, AI_Q:
   the sharper the bot, the more of it). So with nothing to answer a bot builds as its class does, and what moves an item up, down,
   in or out is only what is different about this match:
     what the other side is: how much of what they aim at it is magic and how much comes by basic attacks (their kits at first,
       then more and more what has really been aimed at this bot and its side: stats.inP, inM, inB), how much armour, resist and
       health each of them has and is likely to buy, how many of their skills stun or hold, who of them is fed;
     how much of the hurt they take is undone by healing and shields (their kits at first, then what the match shows: stats.got
       and shd against taken). Past a fifth of it an item that withers is worth carrying, by the two of a side best placed to;
     what the bot itself lacks: mana (how often it has stood with none), mending (how often it has been out and hurt), safety
       (it keeps dying) or damage (its side has too few who deal it; or it is fed, and presses that).
   The worth of an item is what it adds to the damage the bot deals to these five and to the blows it can take from them, each as
   a share of what the bot has without it (so a third resist is worth less than the first), weighed by its class; and beside
   that what the item's passive answers.
   Nothing here draws a random number or uses anything but sums, products and square roots: every machine arrives at the same build.
   ============================================================ */
const AI_Q = [0.5, 0.5, 0.8, 1];       // how sharply a bot answers the other side, by how organised it is
const AI_OFF = { Tank: 0.3, Fighter: 0.75, Assassin: 1, Marksman: 1, Mage: 1, Support: 0.65 }, AI_DEF = { Tank: 1, Fighter: 0.55, Assassin: 0.22, Marksman: 0.2, Mage: 0.2, Support: 0.4 };       // what damage and what staying alive are worth to each class
const AI_BASIC = { Tank: 0.35, Fighter: 0.4, Assassin: 0.3, Marksman: 0.75, Mage: 0.1, Support: 0.1 };       // how much of a class's damage is its basic attacks
const AI_PRIOR = [0.5, 0.24, 0.18, 0.12, 0.06], AI_ODD = 0, AI_CDR = 0.6;       // what its place in the class's build is worth to an item, first to last (the first is what the class stands on: it is not given up lightly); what an item from outside the build starts with; and how much of its cooldown reduction a bot turns into casts
const AI_POOL = {       // what a class may carry besides its own build
  Tank:     ['ironbark', 'spellward', 'titan', 'bastion', 'hauberk', 'bulwark', 'totem', 'sunder'],
  Fighter:  ['warblade', 'sunder', 'giantslayer', 'fang', 'dawnshard', 'glaive', 'ruinblade', 'totem', 'ironbark', 'spellward', 'bastion', 'hauberk', 'bulwark', 'titan'],
  Assassin: ['warblade', 'giantslayer', 'sunder', 'reaver', 'fang', 'ruinblade', 'glaive', 'dawnshard', 'totem', 'bastion', 'spellward', 'ironbark'],
  Marksman: ['galebow', 'reaver', 'quickblade', 'squallsong', 'fang', 'dawnshard', 'giantslayer', 'glaive', 'ruinblade', 'totem', 'bastion', 'spellward', 'ironbark'],
  Mage:     ['scepter', 'stormorb', 'voidcrystal', 'zenith', 'frostdiadem', 'soultome', 'victorglass', 'wellspring', 'cinderbrand', 'bastion', 'spellward', 'ironbark'],
  Support:  ['scepter', 'frostdiadem', 'soultome', 'wellspring', 'victorglass', 'cinderbrand', 'bastion', 'titan', 'spellward', 'ironbark', 'bulwark', 'hauberk'],
};
const AI_BOOTS = ['swift', 'greaves', 'wardboots', 'treads'];
const AI_WITHER_BY = { Marksman: 1, Mage: 1, Fighter: 0.9, Tank: 0.8, Assassin: 0.7, Support: 0.7 };       // who of a side is best placed to keep the other side withered
const AI_WITHER = { glaive: { Marksman: 1, Fighter: 0.9, Assassin: 0.7 }, cinderbrand: { Mage: 1, Support: 0.7 }, bulwark: { Tank: 0.8, Fighter: 0.6, Support: 0.5 } };       // the items that wither, and how well each class keeps the other side withered with one
const AI_EXP_A = { Tank: 75, Fighter: 35, Support: 10 }, AI_EXP_M = { Tank: 55, Fighter: 10, Support: 25 }, AI_EXP_H = { Tank: 1400, Fighter: 900, Support: 700, Mage: 300, Assassin: 300 };       // the armour, resist and health a class goes on to buy
const AI_PLAIN = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman'], AI_PLAIN_M = 0.3, AI_PLAIN_B = 0.38, AI_PLAIN_CC = 6;       // five ordinary heroes: their classes, how much of what they aim at a hero is magic and how much comes by basic attacks, how many of their skills hold
function smartT(T, bit) { return G.kit >= 47 && G.dull !== T && !((G.aiOff | (G.aiOffT ? G.aiOffT[T] : 0)) & bit); }
function smart47(h, bit) { return smartT(h.team, bit); }       // (64: it builds by aiBuild47; 128: it presses a fight harder, see aiKeen)
/* how much of a healer or a shielder a hero is, read off its skills (a skill that mends its friends counts double one that mends only its caster) */
function kitMend(d) {
  if (d._mend != null) return d._mend; let n = 0;
  for (const s of d.skills) { let src = ''; for (const q of [s, s.two, s.three, s.alt]) if (q) src += String(q.fn); const t = s.ai.t;
    if (/\bheal\(/.test(src)) n += t === 'heal' || t === 'allyAoE' || t === 'comb' ? 1 : 0.5; if (/\bshield\(|shields\.push\(/.test(src)) n += 0.4; }
  return d._mend = Math.min(2.2, n);
}
/* What a bot is up against, and what it lacks. pM: the share of what is aimed at it that is magic; pB: the share that comes by basic
   attacks; cc: how many of their skills hold; heal: how much an item that withers is wanted (0 to 1); dry, sore: how much it wants
   mana and mending (0 to 1); die, up: how badly it is doing, and how well; wOff, wDef: what damage and staying alive are worth to
   it; F(lv): the five of them as it will meet them at level lv. X.plain: the same for five ordinary heroes and a bot that lacks nothing. */
function aiScout(h, foes) {
  const a = h.ai, T = h.team, cls = h.cls || h.def.cls, st = h.stats, carry = cls === 'Marksman' || cls === 'Mage' || cls === 'Assassin';
  let wS = 0, mg = 0, bs = 0, cc = 0, kit = 0, tk = 0, hs = 0, fed = null;
  for (const e of foes) {
    const w = 1 + e.goldEarned / 5000 + e.kills * 0.12; wS += w; mg += w * defMagic(e.def); bs += w * AI_BASIC[e.cls || e.def.cls]; cc += defCc(e.def);
    kit += kitMend(e.def) + (e.ls + e.sv) * 2.8; tk += e.stats.taken; hs += e.stats.got + e.stats.shd;
    if (e.kills >= 4 && e.kills >= e.deaths * 2 && (!fed || e.kills > fed.kills)) fed = e;
  }
  // what is aimed at us: their kits, then what the match has shown of this side, then of this bot
  let tP = 0, tM = 0, tB = 0, nTank = 0, nDeal = 0, slots = 2; const rank = [];
  for (const p of G.heroes) { if (p.team !== T) continue; tP += p.stats.inP; tM += p.stats.inM; tB += p.stats.inB; const c = p.cls || p.def.cls; if (c === 'Tank') nTank++; else if (c === 'Marksman' || c === 'Mage' || c === 'Assassin') nDeal++;
    if (p.ai) rank.push(p); else if (p.has.glaive || p.has.cinderbrand || p.has.bulwark) slots--; }
  /* Who of a side carries the items that wither: two of it at the most (one hero is not withered twice over), the two bots best placed to
     keep the other side withered. A player chooses for himself, and one who has chosen so takes one of the two places. */
  rank.sort((p, q) => AI_WITHER_BY[q.cls || q.def.cls] - AI_WITHER_BY[p.cls || p.def.cls] || p.id - q.id);
  const ri = rank.indexOf(h), share = ri < 0 || ri >= slots ? 0 : ri === 0 ? 1 : 0.6;
  const tT = tP + tM, mT = st.inP + st.inM, kT = tT / (tT + 30000), kM = mT / (mT + 12000);
  let pM = mg / wS, pB = bs / wS;
  if (tT > 0) { pM = lerp(pM, tM / tT, kT); pB = lerp(pB, tB / tT, kT); }
  if (mT > 0) { pM = lerp(pM, st.inM / mT, kM); pB = lerp(pB, st.inB / mT, kM); }
  // how much of their hurt is undone: about a fifth of it on any side (the heal every hero has, a shield here and there), a third and more with a healer
  let sus = 0.18 + 0.055 * kit; if (tk > 0) sus = lerp(sus, Math.min(0.6, hs / tk), tk / (tk + 25000));
  const n = a.oN || 0, dry = h.def.energy || n < 150 ? 0 : clamp(((a.oDry || 0) / n - 0.06) / 0.2, 0, 1), sore = n < 150 ? 0 : clamp(((a.oSore || 0) / n - 0.1) / 0.25, 0, 1);
  const die = clamp((h.deaths - (h.kills + h.assists * 0.5) * 0.6 - 1) / 4, 0, 1), up = clamp((h.kills + h.assists * 0.3 - h.deaths * 1.5 - 2) / 6, 0, 1);
  let wOff = AI_OFF[cls], wDef = AI_DEF[cls];
  if (carry) { wDef += 0.3 * die - 0.06 * up + (fed ? 0.1 : 0); wOff += 0.15 * up; } else { wDef += 0.2 * die; wOff += 0.2 * up; }
  if (nTank === 0 && (cls === 'Fighter' || cls === 'Support')) wDef += 0.15;       // nobody of ours to stand in front: whoever can, does
  if (nDeal <= 1 && !carry) wOff += 0.15;       // too few of ours who deal damage: the others bring some
  const atk = (h.bld || h.def.build).some(k => ITEMS[k].as > 0) ? Math.max(0.6, AI_BASIC[cls]) : AI_BASIC[cls], ap = cls === 'Mage' || cls === 'Support', front = cls === 'Tank' || cls === 'Fighter';
  const X = { cls, ap, carry, front, atk, pM: clamp(pM, 0.04, 0.96), pB: clamp(pB, 0, 1), cc, heal: clamp((sus - 0.2) / 0.2, 0, 1) * share, sus, dry, sore, die, up, fed, wOff, wDef, nDeal, fs: {}, F: null };
  X.F = lv => X.fs[lv] || (X.fs[lv] = foes.map(e => foeAt(e.def.base, e.cls || e.def.cls, Math.max(e.level, lv), e, lv, cls)));
  const P = X.plain = { cls, ap, carry, front, atk, pM: AI_PLAIN_M, pB: AI_PLAIN_B, cc: AI_PLAIN_CC, heal: 0, sus: 0.2, dry: 0, sore: 0, die: 0, up: 0, fed: null, wOff: AI_OFF[cls], wDef: AI_DEF[cls], nDeal: 3, fs: {}, F: null };
  P.F = lv => P.fs[lv] || (P.fs[lv] = AI_PLAIN.map(c => foeAt(CLASS_BASE[c], c, lv, null, lv, cls)));
  return X;
}
/* what a hero of level lv would be with these items in the bag (the numbers recalc would give it, and what of them it holds) */
function bagNum(h, bag, lv) {
  const b = h.def.base, l = lv - 1, s = { hp: 0, ad: 0, ap: 0, armor: 0, mr: 0, as: 0, crit: 0, cdr: 0, ppen: 0, ppenP: 0, mpen: 0, mpenP: 0 }, has = {};
  for (const k of bag) { const it = ITEMS[k]; has[k] = 1; for (const p in s) if (it[p]) s[p] += it[p]; }
  return { has, lv, ihp: s.hp, hp: b.hp + b.hpG * l + s.hp, ad: b.ad + b.adG * l + s.ad, ap: s.ap * (has.zenith ? 1.2 : 1), armor: b.armor + b.armorG * l + s.armor, mr: b.mr + b.mrG * l + s.mr,
    asp: Math.min(2.5, b.as * (1 + (b.asG * l + s.as) / 100)), crit: Math.min(1, s.crit / 100), critDmg: has.reaver ? 2.2 : 1.85, cdr: Math.min(has.wellspring ? WELL_CAP : CDR_CAP, s.cdr / 100),
    ppen: s.ppen, ppenP: s.ppenP / 100, mpen: s.mpen, mpenP: s.mpenP / 100 };
}
/* One of theirs as a bot of class `mine` will meet it when the bot has reached level lv: its base numbers at its own level then (el), what
   it carries (e: the hero; none for an ordinary one), and what its class goes on to buy. w: how much of the bot's damage goes its way
   (an assassin's at the soft ones, a marksman's at whoever stands in front). */
function foeAt(b, c, el, e, lv, mine) {
  const l = el - 1, it = e ? e.itemStats : null; let n = 0; if (e) for (const k of e.items) if (!ITEMS[k].part && !ITEMS[k].boots) n++;
  const rem = clamp(1 - n / 4, 0, 1) * clamp((lv - 4) / 8, 0, 1), ia = it ? it.armor || 0 : 0, im = it ? it.mr || 0 : 0, ih = it ? it.hp || 0 : 0;
  return { w: mine === 'Assassin' ? (c === 'Tank' ? 0.4 : c === 'Fighter' ? 0.8 : 1.3) : mine === 'Marksman' ? (c === 'Tank' || c === 'Fighter' ? 1.2 : 0.9) : 1,
    armor: b.armor + b.armorG * l + ia + (AI_EXP_A[c] || 0) * rem, mr: b.mr + b.mrG * l + im + (AI_EXP_M[c] || 0) * rem, ihp: ih + (AI_EXP_H[c] || 0) * rem, hp: b.hp + b.hpG * l + ih + (AI_EXP_H[c] || 0) * rem };
}
/* the damage a bag deals, in three parts that multiply: its basic attacks, its skills, and how much of either gets through what the five of them wear */
function bagOff(S, X, F) {
  const lv = S.lv, has = S.has; let basic, skill, mit = 0, ws = 0, hpE = 0;
  if (X.ap) {
    const k = 300 + 30 * lv + S.ap; for (const f of F) { ws += f.w; hpE += f.w * f.hp; mit += f.w * 100 / (100 + Math.max(0, f.mr * (1 - S.mpenP) - S.mpen)); } hpE /= ws;
    basic = S.ad * S.asp; skill = k / (1 - S.cdr * AI_CDR) * (has.stormorb ? 1.04 : 1) * (has.cinderbrand ? 1 + 0.03 * hpE / (2 * k) : 1);
  } else {
    const ad = S.ad * (has.ruinblade ? 1.1 : 1);
    for (const f of F) { ws += f.w; mit += f.w * 100 / (100 + Math.max(0, f.armor * (1 - S.ppenP) - S.ppen)) * (has.giantslayer && f.hp > S.hp ? 1.1 : 1) * (has.glaive && f.ihp > S.ihp ? 1 + TOPPLE_K : 1); }
    basic = ad * S.asp * (1 + S.crit * (S.critDmg - 1)) * (has.quickblade ? 1.25 : 1) + (has.galebow ? (30 + 4 * lv) * S.asp : 0) + (has.squallsong ? squallDmg({ level: lv }) * 0.37 : 0); skill = (380 + 30 * lv + ad) / (1 - S.cdr * AI_CDR);
  }
  return { basic, skill, mit: mit / ws };
}
/* the blows a bag can take from them: its health against what their mix of damage leaves of itself on its armour and resist */
function bagDef(S, X) {
  const has = S.has, rk = has.bulwark ? (X.front ? RANKS_DEF * 2 : RANKS_DEF) : 0, pB = Math.min(1, X.pB / (1 - X.pM + 0.001));
  const hp = S.hp + (has.spellward ? 0.8 * (250 + 0.1 * S.hp) * Math.min(1, 0.45 + X.pM) : 0) + (has.dawnshard ? 0.6 * lastShield({ level: S.lv }) : 0);
  const inc = 0.96 * (1 - X.pM) * 100 / (100 + S.armor + rk) * (has.hauberk ? 1 - (1 - LEAD_K) * 0.8 * pB : 1) + 0.96 * X.pM * 100 / (100 + S.mr + rk) + 0.04;
  return hp / inc * (has.bastion ? 1.1 : 1) * (has.hauberk ? 1 + RALLY_PCT * 0.4 : 1) * (has.titan ? 1.05 : 1);
}
/* what an item's passive answers, beside its numbers */
function aiUtil(k, X) {
  const w = AI_WITHER[k]; let u = 0;
  if (w) u += X.heal * 0.5 * (w[X.cls] || 0.5);
  switch (k) {
    case 'totem': u += 0.03 * X.cc * (X.front || X.cls === 'Assassin' ? 1 : 0.8); break;
    case 'scepter': u += 0.28 * X.dry; break;
    case 'wellspring': u += 0.34 * X.dry; break;
    case 'victorglass': u += 0.1 * X.dry; break;
    case 'fang': u += 0.25 * X.sore * (X.atk + 0.2); break;
    case 'dawnshard': u += 0.14 * X.sore * (X.atk + 0.2); break;
    case 'soultome': u += 0.25 * X.sore; break;
    case 'titan': u += 0.2 * X.sore; break;
    case 'spellward': u += 0.06 * X.sore; break;
    case 'ironbark': u += 0.1 * X.pB; break;
    case 'bastion': if (X.fed && X.carry) u += 0.08; break;
    case 'wardboots': u += 0.01 * X.cc; break;
  }
  return u;
}
/* what item k is worth as the next piece of a bag to a bot in the place X describes (lv: the level it will have then; price: what it would pay) */
function bagWorth(h, k, bag, X, lv, price) {
  const S0 = bagNum(h, bag, lv), S1 = bagNum(h, bag.concat(k), lv), F = X.F(lv);
  const o0 = bagOff(S0, X, F), o1 = bagOff(S1, X, F), off = X.atk * (o1.basic / o0.basic - 1) + (1 - X.atk) * (o1.skill / o0.skill - 1) + (o1.mit / o0.mit - 1);
  return (X.wOff * off + X.wDef * (bagDef(S1, X) / bagDef(S0, X) - 1)) * Math.sqrt(2000 / Math.max(500, price)) + aiUtil(k, X);
}
/* what it is worth to this bot in this match: its place in the class's build, and what it is worth more here than in an ordinary match */
function aiWorth(h, k, bag, X, lv, price) { return X.pr[k] + X.q * (bagWorth(h, k, bag, X, lv, price) - bagWorth(h, k, bag, X.plain, lv, price)); }
function aiCtx(h, foes) {       // aiScout, with how sharp the bot is, what its class's build counts for and what its class bears
  const X = aiScout(h, foes), base = h.bld || h.def.build; X.q = AI_Q[h.ai.org] || 0.5; X.pr = {}; X.pool = [];
  let i = 0; for (const k of base) { if (ITEMS[k].boots) { X.pr[k] = 0.05; continue; } X.pr[k] = AI_PRIOR[Math.min(i++, AI_PRIOR.length - 1)]; X.pool.push(k); }
  for (const k of AI_POOL[X.cls]) if (X.pr[k] == null) { X.pr[k] = AI_ODD; X.pool.push(k); }
  for (const k of AI_BOOTS) if (X.pr[k] == null) X.pr[k] = 0;
  X.maxDef = X.carry ? (X.die > 0.6 ? 3 : 2) : X.cls === 'Fighter' ? 3 : 9; X.maxAtk = X.cls === 'Tank' ? (X.nDeal <= 1 ? 2 : 1) : 9;
  return X;
}
function aiFits(k, bag, X) {       // may k join this bag? (one of each, one that withers, and no more armour on a carry or blades on a tank than its class bears)
  if (bag.includes(k)) return false; const it = ITEMS[k]; let nd = 0, na = 0, w = 0;
  for (const q of bag) { const c = ITEMS[q].cat; if (c === 'Defense') nd++; else if (c === 'Attack') na++; if (AI_WITHER[q]) w++; }
  if (AI_WITHER[k] && w) return false; if (k === 'treads' && !X.ap) return false;
  return !(it.cat === 'Defense' && nd >= X.maxDef) && !(it.cat === 'Attack' && na >= X.maxAtk);
}
const aiSlotLv = (h, n) => Math.round(clamp(Math.max(h.level + 1, 4 + 2.5 * n), 1, 15));       // the level a bot will be at about when it comes to buy its n-th item after the boots
function aiBuild47(h) {
  const a = h.ai, foes = G.heroes.filter(e => e.team !== h.team); if (!foes.length) return (h.bld || h.def.build).slice();
  { const d = 0.8; a.oN = (a.oN || 0) * d; a.oDry = (a.oDry || 0) * d; a.oSore = (a.oSore || 0) * d; }       // (what it has felt of late counts; what it felt minutes ago fades)
  const X = aiCtx(h, foes); a.needs = { pM: X.pM, pB: X.pB, heal: X.heal, sus: X.sus, cc: X.cc, dry: X.dry, sore: X.sore, die: X.die, up: X.up, wOff: X.wOff, wDef: X.wDef };
  // what is owned keeps its place, and so does the item being saved for if a part of it is already in the bag
  const mine = h.items.filter(k => !ITEMS[k].part), cur = (a.build || h.bld || h.def.build).find(k => !mine.includes(k)), begun = cur && !ITEMS[cur].boots && missingParts(h, cur).length < (ITEMS[cur].from || []).length ? cur : null;
  const out = mine.slice(); if (begun && out.length < 6) out.push(begun);
  if (cur && ITEMS[cur].boots && ITEMS[cur].from.length > 1 && !missingParts(h, cur).length && out.length < 6) out.push(cur);       // (boots whose own part is bought, beside the worn pair every pair is made from: those are the boots)
  const nb = () => { let n = 0; for (const k of out) if (!ITEMS[k].boots) n++; return n; };
  if (!out.some(k => ITEMS[k].boots)) {       // the boots first, as every build has them: the pair that answers them best
    let best = null, bs = -1e9; const lv = aiSlotLv(h, 0), bag = out.filter(k => k !== begun);
    for (const k of AI_BOOTS) { if (!aiFits(k, bag, X)) continue; const s = aiWorth(h, k, bag, X, lv, ITEMS[k].cost); if (s > bs) { bs = s; best = k; } }
    if (best) out.push(best);
  }
  while (out.length < 6) {
    let best = null, bs = -1e9; const lv = aiSlotLv(h, nb());
    for (const k of X.pool) { if (!aiFits(k, out, X)) continue; const s = aiWorth(h, k, out, X, lv, ITEMS[k].cost); if (s > bs) { bs = s; best = k; } }
    if (!best) break; out.push(best);
  }
  return out;
}
/* A bag of six finished items is not the end of it. A bot of a side that plays as a team looks, each time it takes stock, whether one
   of the six is worth clearly less to it now than something it does not have (they have bought armour since; a healer of theirs has
   come into her own), and if what the old one sells for and its purse together pay for the new one, it sells and buys. One piece
   at a time, and not twice within a minute. */
function aiSwap(h) {
  const a = h.ai; if (a.org < 2 || h.items.length < 6 || G.t < (a.swapT || 0) || (G.brawl && h.out) || h.items.some(k => ITEMS[k].part)) return false;
  const foes = G.heroes.filter(e => e.team !== h.team); if (!foes.length) return false;
  const X = aiCtx(h, foes), base = h.bld || h.def.build; let best = null, bs = 0.1;       // (the new one has to be worth a clear tenth more; and here an item's place in the class's build counts for nothing: the bag is full, there is no order left to keep)
  for (let i = 0; i < h.items.length; i++) {
    const x = h.items[i]; if (ITEMS[x].boots) continue; const bag = h.items.filter((k, j) => j !== i), sx = aiWorth(h, x, bag, X, 15, 2000) - X.pr[x] + (base.includes(x) ? 0.06 : 0);
    for (const k of X.pool) { if (!aiFits(k, bag, X) || h.gold + Math.round(ITEMS[x].cost * 0.6) < ITEMS[k].cost) continue; const s = aiWorth(h, k, bag, X, 15, 2000) - X.pr[k] + (base.includes(k) ? 0.06 : 0) - sx; if (s > bs) { bs = s; best = { i, k }; } }
  }
  if (!best) return false;
  a.swapT = G.t + 60; const old = h.items[best.i]; sellItem(h, best.i); a.build = h.items.concat(best.k); a.swapped = (a.swapped || 0) + 1; a.swap = old + '>' + best.k; return true;
}

/* Counting out her four rounds, a bot does nothing else; unless somebody is right on top of her, and then he gets the charge in his
   face (which breaks the count off, and looses a round as it does) or, with no charge to throw, she goes under her cape and away. */
function aiSnipe(h) {
  let e = null, ed = 300; for (const q of G.heroes) if (q.team !== h.team && !q.dead && q.vis[h.team]) { const d = hyp(q.x - h.x, q.y - h.y); if (d < ed) { ed = d; e = q; } }
  if (!e || rnd() >= h.ai.P.skill * 0.5) return;
  const s1 = skDef(h, 1), l1 = h.sk[1]; if (l1 && h.cds[1] <= 0 && h.mp >= skillCost(s1, l1)) { castSkill(h, 1, e.x, e.y); return; }
  const s0 = skDef(h, 0), l0 = h.sk[0]; if (l0 && h.cds[0] <= 0 && !h.camo && h.mp >= skillCost(s0, l0)) castSkill(h, 0, h.x, h.y);
}
/* Vance at anchor (Siege Barrage). He stays where he is and shells what his shells reach: the hero worst off, else a wall of theirs
   that the wave is at, else the nearest of their minions. His other skills are his to cast as ever (aiCombat). He lifts the braces
   when somebody is at his elbow, when he is hurt and under fire, or when there has been nothing to shell for a moment. */
function aiSiege(h, dt) {
  const a = h.ai, T = h.team; a.think -= dt;
  if (a.think <= 0) {
    a.think = a.P.think * (0.75 + rnd() * 0.5); aiLevel(h); a.tgt = null; a.kite = null; a.goal = null; a.plan = 'Shelling';
    const foes = aiFoes(h, 1100), hpF = h.hp / h.maxHp, near = foes.find(e => e._d - e.r < (e.melee ? 300 : 190));
    if ((near && (near.melee || hpF < 0.7)) || (hpF < a.retreatAt + 0.1 && G.t - h.lastDmgT < 2) || (hpF < 0.6 && turretThreat(T, h.x, h.y, 0, h))) { siegeEnd(h); a.think = 0; return; }
    let t = null, bs = 1e9;
    for (const e of foes) { const d = e._d - e.r; if (d > h.range - 4 || !canTarget(h, e)) continue; const s = e.hp / e.maxHp * 500 + d * 0.3; if (s < bs) { bs = s; t = e; } }
    if (!t) for (const st of G.turrets) { if (st.team === T || st.dead || st.locked) continue; const d = hyp(st.x - h.x, st.y - h.y) - st.r; if (d <= h.range - 4 && d < bs && minionsNear(T, st.x, st.y, st.range) >= 1) { bs = d; t = st; } }
    if (!t) { const c = G.crystals[1 - T]; if (!c.dead && !c.locked && hyp(c.x - h.x, c.y - h.y) - c.r <= h.range - 4 && minionsNear(T, c.x, c.y, c.range) >= 1) t = c; }
    if (!t) for (const u of G.units) { if (u.kind !== 'minion' || u.team === T || u.dead || !u.vis[T]) continue; const d = hyp(u.x - h.x, u.y - h.y) - u.r; if (d <= h.range - 4 && d < bs) { bs = d; t = u; } }
    if (t) { a.tgt = t; a.sgT = G.t; if (t.kind === 'hero') aiCombat(h, t, foes); if (!h.siege) { a.think = 0; return; } }
    else if (G.t - (a.sgT || 0) > 1.2 && G.t >= h.siege.set + 0.8) { siegeEnd(h); a.think = 0; return; }
  }
  const t = a.tgt; if (t && canTarget(h, t) && hyp(t.x - h.x, t.y - h.y) - t.r <= reachTo(h, t) + (h.windT > 0 ? 70 : 0)) h.atkTarget = t;
}
function aiAnchor(h, st, tanking) {       // a wall of theirs with the wave at it and nobody of theirs about: the braces go in as soon as his shells would reach it
  const s = skDef(h, 2), lv = h.sk[2]; if (!lv || h.siege || h.cds[2] > 0 || h.castLock > 0 || h.mp < skillCost(s, lv) || tanking < 2 || rnd() > h.ai.P.skill) return;
  const d = hyp(st.x - h.x, st.y - h.y) - st.r; if (d > h.range + sgRange(lv) - 30 || st.hp + (st.plate || 0) < sgDmg(h, lv) * 2) return;
  if (aiFoes(h, 900).length || turretThreat(h.team, h.x, h.y, 40, h)) return;
  castSkill(h, 2, h.x, h.y);
}
/* ---------------- what the bots have learnt since (KIT_V 34) ----------------
   smart(h, bit): does this bot do the thing `bit` stands for? In a match of kit 34 or later, unless a test has told its side to
   play as before (G.dull) or left that thing out (G.aiOff). The bits: 1 it looks for a hero it has lost sight of; 2 and sends a
   shot after him; 4 it steps out of the way of shots; 8 it finishes with its Flicker; 16 it turns on a weaker pursuer; 32 it is as quick and sure as DIFFS34 says. */
const DIFFS34 = [       // what a bot is like at each difficulty in a match of kit 34 or later (DIFFS: before that, and what the menu calls them)
  { name: 'Easy',   think: 0.5,  aim: 0.4,  skill: 0.5,  aggro: 0.75, dive: false, farm: 0.6,  org: 1 },
  { name: 'Normal', think: 0.28, aim: 0.18, skill: 0.85, aggro: 1.0,  dive: false, farm: 0.9,  org: 2 },
  { name: 'Hard',   think: 0.16, aim: 0.06, skill: 1.0,  aggro: 1.2,  dive: true,  farm: 1.0,  org: 3 },
];
function aiP(h, diff) { return smart(h, 32) ? DIFFS34[diff] : DIFFS[diff]; }
function smart(h, bit) { return G.kit >= 34 && G.dull !== h.team && !((G.aiOff | (G.aiOffT ? G.aiOffT[h.team] : 0)) & bit); }
/* Whom a bot was fighting, and where and when it last saw him (h.ai.seen: e, x, y, t, vx, vy; kill: he was nearly dead; b: the
   bush it is searching, -1 for none; done: the bushes it has been through; shot: it has sent its shot after him). aiSeen keeps
   it while he is in sight. aiHunt, once he is not: where to go to find him, or null when it is not worth it or time is up
   (HUNT_T seconds since he was last seen, by how organised the bot is). A bush is searched by walking into it: from inside it
   everybody in it is seen. He is not in it? Then the nearest bush he could have got to from there, and so on. With no bush where he
   vanished (a cloak, the night, the edge of sight), a little way on along the way he was going. Never under one of their turrets
   (but a bot that dives does, after somebody nearly dead), never near their fountain, and only with the odds it would fight him at. */
const HUNT_T = [0, 3.5, 5, 6.5];
function aiSeen(h, t, kill) {
  const a = h.ai; let s = a.seen; if (!s || s.e !== t) s = a.seen = { e: t, kill: false };
  s.x = t.x; s.y = t.y; s.t = G.t; s.vx = t.vx; s.vy = t.vy; s.b = null; s.shot = 0; if (kill != null) s.kill = kill;
}
function huntBush(x, y, r, s) { const B = MAP.bushes; let bi = -1, bd = r; for (let i = 0; i < B.length; i++) { if (s.done[i]) continue; const d = hyp(x - B[i].x, y - B[i].y) - B[i].r; if (d < bd) { bd = d; bi = i; } } return bi; }
function aiHunt(h, foes, hpF, mp, fp) {
  const a = h.ai, s = a.seen, e = s.e, T = h.team, P = a.P;
  if (e.dead || e.away === true || G.t - s.t > HUNT_T[a.org]) { a.seen = null; return null; }
  if (e.vis[T]) return null;       // (in sight: the rules of the fight have had their say about him)
  if (hpF < a.retreatAt + 0.1 || !(s.kill || mp * P.aggro >= (fp + aiPower(e, smart47(h, 128))) * 0.95)) return null;
  const B = MAP.bushes;
  if (s.b == null) { s.done = {}; s.nd = 0; s.b = huntBush(s.x, s.y, 170, s); }
  for (let n = 0; n < 3 && s.b >= 0; n++) {
    const b = B[s.b]; if (h.bush !== s.b && hyp(h.x - b.x, h.y - b.y) >= 70) break;
    s.done[s.b] = 1; s.nd++; s.b = huntBush(b.x, b.y, 430, s);       // (in it, and he is not)
  }
  let gx, gy;
  if (s.b >= 0) { const b = B[s.b], p = walkable(b.x, b.y) ? b : nearestWalkable(b.x, b.y); gx = p.x; gy = p.y; }
  else if (s.nd) { a.seen = null; return null; }
  else { const p = clampWalk(s.x, s.y, s.x + s.vx * 0.6, s.y + s.vy * 0.6); gx = p.x; gy = p.y; if (hyp(gx - h.x, gy - h.y) < 70) { a.seen = null; return null; } }
  const es = MAP.spawn[1 - T];
  if (hyp(gx - h.x, gy - h.y) > 800 || hyp(gx - es.x, gy - es.y) < 900 || (turretThreat(T, gx, gy, 40, h) && !(P.dive && s.kill && hpF > 0.6))) return null;
  if (!s.shot && a.org >= 2 && G.t - s.t < 1 && smart(h, 2)) { s.shot = 1; if (rnd() < P.skill) aiBlind(h, s); }
  return { x: gx, y: gy };
}
function aiBlind(h, s) {       // a shot after somebody who has just gone out of sight: at where he would be by now if he kept on as he went
  if (h.mp / h.maxMp < 0.3) return;
  const x = s.x + s.vx * 0.4, y = s.y + s.vy * 0.4, d = hyp(x - h.x, y - h.y);
  for (const i of basicsOf(h)) {
    const k = skDef(h, i), lv = skLv(h, i), A = k.ai; if (!lv || h.cds[i] > 0 || h.mp < skillCost(k, lv) || A.ok || A.far) continue;
    if ((A.t === 'line' && d <= k.range * 0.85) || (A.t === 'point' && d <= k.range + A.r * 0.3)) { if (castSkill(h, i, x, y)) return; }
  }
}
/* A shot of theirs that flies in a line and would strike this bot: which way to step so that it passes, if there is time to
   (null if not, or if it has not noticed: a bot notices most shots when it is good, fewer than half when it is middling, and
   makes up its mind about each shot once). To the side it is already on; the other, if a wall is that way. */
function aiDodge(h) {
  const org = h.ai.org; if (org < 2 || h.rootT > 0 || h.stunT > 0 || !G.projs.length) return null;
  for (const p of G.projs) {
    if (p.team === h.team || p.homing || p.ret || p.wait > 0 || !p.speed) continue;
    const ca = fcos(p.ang), sa = fsin(p.ang), dx = h.x - p.x, dy = h.y - p.y, al = dx * ca + dy * sa; if (al < 0 || al > Math.min(p.left, 950)) continue;
    const side = dy * ca - dx * sa, need = p.w / 2 + h.r * 0.6 + 24 - Math.abs(side); if (need <= 0) continue;
    const k = p._dz || (p._dz = {}); if (k[h.id] == null) k[h.id] = rnd() < (org >= 3 ? 0.8 : 0.45); if (!k[h.id]) continue;
    if (need / Math.max(120, h.ms) > al / p.speed + 0.04) continue;       // (no time: it is taken)
    let sg = side >= 0 ? 1 : -1; if (!walkable(h.x - sa * sg * (need + 40), h.y + ca * sg * (need + 40))) { sg = -sg; if (!walkable(h.x - sa * sg * (need + 40), h.y + ca * sg * (need + 40)) || (2 * (p.w / 2 + h.r * 0.6 + 24) - need) / Math.max(120, h.ms) > al / p.speed) continue; }
    return { x: -sa * sg, y: ca * sg };
  }
  return null;
}
function aiTick(h, dt) {
  const a = h.ai; h.mvx = h.mvy = 0; h.atkTarget = null; h.chase = false;
  if (h.med && h.hp < h.maxHp * 0.94 && !aiRise(h)) return;       // Odile on her knees: there she stays until she is nearly whole or its time is up (a step would end it), unless it is time to be up and away
  if (h.snipe) { aiSnipe(h); return; }
  if (h.siege) { aiSiege(h, dt); return; }
  a.think -= dt;
  if (a.think <= 0) { a.think = a.P.think * (0.75 + rnd() * 0.5); aiDecide(h); if (h.dead) return; if (h.med) return; }       // (she has just knelt: no step)
  if (h.recallT > 0 || h.dash || h.leap) return;
  if (h.def.aero && a.org >= 2) aiGust(h);       // (Zephyrus: a shot on its way to him, and the wind to turn it)
  a.repT -= dt; a.stuckT += dt;
  if (a.stuckT > 0.8) {
    if (a.wantMove && hyp(h.x - a.sx, h.y - a.sy) < 14 && h.rootT <= 0 && h.stunT <= 0) { a.path = null; a.jit = 0.3; const an = rnd() * TAU; a.jx = fcos(an); a.jy = fsin(an); }
    a.sx = h.x; a.sy = h.y; a.stuckT = 0; a.wantMove = false;
  }
  if (a.jit > 0) { a.jit -= dt; h.mvx = a.jx; h.mvy = a.jy; return; }
  if (a.org >= 2) { const dz = aiDanger(h); if (dz) { h.mvx = dz.x; h.mvy = dz.y; a.wantMove = true; return; } }       // out from under a blow that marks the ground first
  if (a.org >= 2 && smart(h, 4)) { const dz = aiDodge(h); if (dz) { h.mvx = dz.x; h.mvy = dz.y; a.wantMove = true; return; } }       // and out of the way of a shot
  if (h.def.sand) { const sp = aiSand(h); if (sp) { aiSteer(h, sp.x, sp.y); a.wantMove = true; return; } }       // (Sari: her sand, when it is safe to fetch)
  const fl = h.flurry ? flurryOf(h) : null, ft = fl && canTarget(h, fl.tgt) && hyp(fl.tgt.x - h.x, fl.tgt.y - h.y) < h.range + 340 ? fl.tgt : null;       // a marked hero in reach gets the flurry before anything else
  const t = ft || (a.tgt && canTarget(h, a.tgt) ? a.tgt : null);
  if (a.seen && G.kit >= 34) { const e = a.seen.e; if (t === e) aiSeen(h, e); else if (!t && a.tgt === e && !e.dead && !e.vis[h.team] && smart(h, 1)) { a.tgt = null; a.goal = { x: a.seen.x, y: a.seen.y }; a.think = Math.min(a.think, 0.06); } }       // (the hero it is fighting: where he is, while it can see him; gone from sight: to where he went, and think again at once)
  if (t) {
    const d = hyp(t.x - h.x, t.y - h.y) - t.r, rg = reachTo(h, t);
    if (d <= rg - 8 || (h.windT > 0 && d <= rg + 70)) {
      if (!ft && a.kite && h.windT <= 0 && h.atkCd > 0.2) { aiSteer(h, a.kite.x, a.kite.y); return; }
      h.atkTarget = t; return;
    }
    aiSteer(h, t.x, t.y); return;
  }
  if (a.goal && hyp(a.goal.x - h.x, a.goal.y - h.y) > 45) aiSteer(h, a.goal.x, a.goal.y);
}
/* Ground a bot of `team` would rather not cross on its way somewhere: what their turrets and crystal watch, and above all their fountain.
   Its paths go round it where there is a way round. Worked out again whenever one of their turrets has fallen. */
let ROAD_G = null, ROAD_REV = -1;       // which nav cells are road or base ground (what turrets watch): worked out once for a layout of the map (MAPS.rev)
function roadGrid() { if (!ROAD_G || ROAD_REV !== MAPS.rev) { ROAD_REV = MAPS.rev; ROAD_G = new Uint8Array(NN * NN); for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) if (laneSd((i + .5) * NC, (j + .5) * NC) > -40) ROAD_G[j * NN + i] = 1; } return ROAD_G; }
function aiCost(team) {
  const C = G.aiCost || (G.aiCost = [null, null]), E = 1 - team, R = roadGrid(); let key = G.crystals[E].dead ? 1 : 0;
  for (const s of G.turrets) if (s.team === E) key = key * 2 + (s.dead ? 1 : 0);
  const c = C[team]; if (c && c.key === key) return c.g;
  const g = new Float32Array(NN * NN);
  const zone = (x, y, r, v, road) => {
    const i0 = Math.max(0, Math.floor((x - r) / NC)), i1 = Math.min(NN - 1, Math.floor((x + r) / NC)), j0 = Math.max(0, Math.floor((y - r) / NC)), j1 = Math.min(NN - 1, Math.floor((y + r) / NC));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = (i + .5) * NC, cy = (j + .5) * NC, k = j * NN + i; if (g[k] < v && (!road || R[k]) && hyp(cx - x, cy - y) < r) g[k] = v; }
  };
  for (const s of G.turrets) if (s.team === E && !s.dead) zone(s.x, s.y, s.range + 50, 7, true);
  const cr = G.crystals[E]; if (!cr.dead) zone(cr.x, cr.y, cr.range + 50, 7, true);
  zone(MAP.spawn[E].x, MAP.spawn[E].y, 640, 40, false);
  C[team] = { key, g }; return g;
}
function aiPath(h, x, y) { if (!h.ai.org) return planPath(h, x, y); const P = findPath(h.x, h.y, x, y, aiCost(h.team)); if (P) for (let i = 0; i < P.length; i++) postFree(P[i], h.r); return P; }
const _steerPt = { x: 0, y: 0 };
function aiSteer(h, x, y) {
  const a = h.ai; a.wantMove = true;
  _steerPt.x = x; _steerPt.y = y; postFree(_steerPt, h.r); x = _steerPt.x; y = _steerPt.y;       // never steer for a spot under a turret
  const d = hyp(x - h.x, y - h.y); let px = x, py = y;
  if (d > 110 || !losWalk(h.x, h.y, x, y)) {
    if (!a.path || a.repT <= 0 || hyp(a.pg.x - x, a.pg.y - y) > 140) {
      a.path = (d < 620 && losWalk(h.x, h.y, x, y)) ? [{ x, y }] : (aiPath(h, x, y) || [{ x, y }]);
      a.pi = 0; a.pg = { x, y }; a.repT = 0.9 + rnd() * 0.4;
    }
    a.pi = pathStep(a.path, a.pi, h.x, h.y, 55);
    px = a.path[a.pi].x; py = a.path[a.pi].y;
  }
  const dx = px - h.x, dy = py - h.y, l = hyp(dx, dy);
  if (l > 1) { h.mvx = dx / l; h.mvy = dy / l; }
}

/* A brawl has no home to go to: a bot that falls back makes for a mending rune that is up and that nobody of theirs stands by, and
   failing that for the ground just behind its side's foremost turret (the crystal, once the turrets are down), where it fights
   on with the turret at its back. */
function aiBrawlBack(h, foes) {
  const a = h.ai, T = h.team; let best = null, bd = 1700;
  for (const r of G.runes) { if (G.t < r.upT - 2 || (r.armT && r.team !== T)) continue; const d = hyp(r.x - h.x, r.y - h.y); if (d < bd && !foes.some(e => hyp(e.x - r.x, e.y - r.y) < 520)) { bd = d; best = r; } }
  if (best) { a.plan = 'Going for the rune'; return { x: best.x, y: best.y }; }
  const st = nextStructure(T, 'mid'), path = LANE_PATH[T].mid;
  return st ? pointAlong(path, Math.max(140, progOf(path, st.x, st.y) - 260)) : { x: h.x, y: h.y };
}
/* ---------------- Wave Defense: the bots that hold the lanes ----------------
   wdTeam, once a second: how hard each lane is pressed (tm.press: what is alive in it, a great one counting for eight and an elite
   for four, and what its rift has yet to let out), and who goes where (tm.go[hero id]: the lane a bot is helping in, when it is not
   its own). A bot whose own lane has nothing in it and nothing coming goes to the lane that is pressed hardest for the heroes it
   has, stays until that lane is quiet, and is back in its own the moment something is on its way there. A player counts as
   holding the lane whose wall he is nearest: a lane he has left is a lane with nobody in it.
   aiDefend, a bot's every thought: it stands at the foremost wall of its lane that still stands and fights what comes to it there,
   inside the wall's reach, where the wall is shooting too. Whoever fights hand to hand stands before the wall while he is whole
   (what comes down the lane goes for him, and the wall is spared) and behind it once he is hurt; whoever shoots stands behind it.
   What is breaking the wall is struck first: the rams and the raiders. Everything it has is for a great one or an elite, and for a
   wave that comes thick. It does not go home between waves: the lull mends it (WD.breath). */
function wdLaneOf(h) {       // the lane a hero is holding: a bot's is the one it has been sent to, a player's the one whose foremost wall he is nearest
  const tm = G.team[h.team]; if (h.ai) return (tm.go && tm.go[h.id]) || h.ai.homeLane;
  let best = 'mid', bd = 1e9; for (const n of LANES_M) { const st = nextStructure(h.team, n); if (!st) continue; const d = hyp(st.x - h.x, st.y - h.y); if (d < bd - 1) { bd = d; best = n; } }
  return best;
}
function wdTeam() {
  const T = BLUE, tm = G.team[T], S = G.wd, L = LANE_NAMES, mine = G.heroes.filter(h => h.team === T);
  tm.alive = mine.filter(h => !h.dead).length; tm.foeAlive = 0; tm.avg = mine.reduce((s, h) => s + h.level, 0) / Math.max(1, mine.length);
  tm.push = null; tm.pushAll = false; tm.lord = false; tm.escort = null; tm.escortU = null; tm.org = 0; tm.base = null; tm.call = null;
  const press = [0, 0, 0], held = [0, 0, 0], go = tm.go || (tm.go = {});
  for (const u of G.units) if (u.fk && !u.dead) press[L.indexOf(u.lane)] += u.boss ? 8 : u.epic ? 4 : u.r >= 40 ? 2 : u.fk === 'crawler' ? 0.5 : 1;
  for (let i = 0; i < 3; i++) for (const k of S.q[i]) press[i] += k === 'crawler' ? 0.5 : 1;
  tm.press = press;
  for (const h of mine) if (!h.dead) held[L.indexOf(wdLaneOf(h))]++;
  for (const h of mine) {
    if (!h.ai) continue;
    const hi = L.indexOf(h.ai.homeLane), cur = go[h.id] ? L.indexOf(go[h.id]) : -1;
    if (h.dead || press[hi] > 0) { if (cur >= 0) { go[h.id] = null; if (!h.dead) { held[cur]--; held[hi]++; } } continue; }       // its own lane wants it
    if (cur >= 0 && press[cur] > 0) continue;       // where it is helping is not done with yet
    if (cur >= 0) { go[h.id] = null; held[cur]--; held[hi]++; }
    let bi = -1, bn = 2.4;
    for (let i = 0; i < 3; i++) { if (i === hi || !press[i]) continue; const need = press[i] / (held[i] + 0.5); if (need > bn) { bn = need; bi = i; } }
    if (bi >= 0) { go[h.id] = L[bi]; held[hi]--; held[bi]++; }
  }
}
function aiDefend(h, hpF, mpF) {
  const a = h.ai, T = h.team, S = G.wd, home = MAP.spawn[T], lane = wdLaneOf(h), path = LANE_PATH[T][lane];
  a.lane = lane; a.mode = 'lane';
  const st = nextStructure(T, lane); if (!st) { a.goal = home; return; }
  const ps = progOf(path, st.x, st.y);
  if (a.wdBack) { if (hpF > 0.6) a.wdBack = false; } else if (hpF < a.retreatAt + 0.06) a.wdBack = true;       // hurt: behind the wall until it is better
  const back = !!a.wdBack, zone = back ? st.r + 150 + h.range : st.range - 100 + h.range;       // how far from the wall something may be and still be gone for: from where the bot strikes it, the bot is inside the wall's reach
  let best = null, bs = 1e9, near = 0, onMe = 0, nf = null, nd = 1e9;
  for (const u of G.units) {
    if (!u.fk || u.dead) continue;
    const d = hyp(u.x - h.x, u.y - h.y) - u.r; if (d < nd) { nd = d; nf = u; }
    if (d < 380) near++; if (u.tgt === h && d < u.range + 220) onMe++;
    if (d > 950) continue;
    const ds = hyp(u.x - st.x, u.y - st.y) - u.r; if (ds > zone && d > h.range + 110 && !(u.tgt === h && d < 700 && !back)) continue;       // (what is shooting at it from further out is gone for too)
    const breaker = u.mtype === 'siege' || u.sack || u.fk === 'shaman';       // what is there for the walls and nothing else, and who mends the rest: before everything, however much there is of it
    let s = d + ds * 0.35 + (breaker ? 0 : u.hp * 0.22);
    if (breaker) s -= 300; else if (u.tgt === st) s -= 120;       // then what is breaking the wall, before what is not
    if (u.hp < h.ad * 2.2) s -= 160;       // and what a blow or two will finish
    if (s < bs) { bs = s; best = u; }
  }
  if (nf) nf._d = hyp(nf.x - h.x, nf.y - h.y);
  if (hpF < 0.42 && G.t - h.lastDmgT < 1.2) aiSpell(h, nf, 'hurt');
  const want = back ? ps - 250 : h.melee ? ps + Math.max(140, st.range - 220) : ps - 80, post = pointAlong(path, Math.max(120, want));
  if (back && onMe > 0 && nd < 420) {       // hurt, and they are on it: away from them, toward home
    a.plan = 'Falling back'; aiEscape(h, nf);
    a.goal = pointAlong(path, Math.max(120, ps - 520)); if (!h.melee && best && hyp(best.x - h.x, best.y - h.y) - best.r <= h.range) a.tgt = best;
    return;
  }
  if (best) {
    a.tgt = best; a.mode = 'fight'; a.plan = best.epic ? 'Fighting ' + best.name : lane === a.homeLane ? 'Holding ' + LANE_WORD[lane] : 'Helping ' + LANE_WORD[lane];
    let clump = 0; for (const u of G.units) if (u.fk && !u.dead && hyp(u.x - best.x, u.y - best.y) < 270) clump++;
    const big = best.epic || best.r >= 40, d = hyp(best.x - h.x, best.y - h.y) - best.r;
    if (h.spellCd <= 0) {
      if (h.spell === 'inspire' && (big || clump >= 4) && d <= h.range + 60) castSkill(h, 3, h.x, h.y);
      else if (h.spell === 'petrify' && near >= 3 && (hpF < 0.7 || clump >= 4)) castSkill(h, 3, h.x, h.y);
    }
    if (best.kind === 'hero') { aiCombat(h, best, aiFoes(h, 1100)); aiSpell(h, best, 'fight'); }       // (a fallen hero is fought as a hero is)
    else aiPve(h, best, best.epic || (clump >= 4 && !(S.boss && S.alive > clump)) || (big && mpF > 0.6));       // everything it has for an elite and for a thick wave; with a great one about, the great one's share is kept for it
    if (!h.melee && onMe > 0 && nf && nf.range <= 260 && nd < 260) { const an = fatan2(h.y - nf.y, h.x - nf.x), kx = h.x + fcos(an) * 220, ky = h.y + fsin(an) * 220; if (walkable(kx, ky)) a.kite = { x: kx, y: ky }; }       // (whoever shoots keeps what is hitting it at arm's length)
    return;
  }
  if (aiForage(h, st, hpF, mpF, nd)) return;
  a.plan = S.phase === 'rest' ? 'Waiting at ' + LANE_WORD[lane] : lane === a.homeLane ? 'Holding ' + LANE_WORD[lane] : 'Helping ' + LANE_WORD[lane];
  a.goal = post;
}
/* A lane with nothing in it and nothing on its way: whoever holds it and is whole goes for the nearest camp of the woods on this side,
   if it is near enough to be back from in time (between waves: while enough of the lull is left to get there). */
function aiForage(h, st, hpF, mpF, nd) {
  const a = h.ai, S = G.wd, tm = G.team[h.team], li = LANE_NAMES.indexOf(a.homeLane);
  if (hpF < 0.6 || mpF < 0.3 || nd < 900 || (tm.go && tm.go[h.id]) || (S.phase === 'rest' ? S.t < 1 && !a.forage : tm.press && tm.press[li] > 0)) { a.forage = 0; return false; }
  let best = null, bd = 1e9;
  for (const c of G.camps) {
    if (c.side === 1 - h.team || !c.units.length || G.heroes.some(p => p !== h && p.team === h.team && !p.dead && hyp(p.x - c.x, p.y - c.y) < 380)) continue;
    const ds = hyp(c.x - st.x, c.y - st.y); if (ds > (c.type === 'hoard' ? 2300 : 1750)) continue;
    const d = hyp(c.x - h.x, c.y - h.y) - (c.type === 'hoard' ? 700 : 0) - (a.forage === c.id + 1 ? 300 : 0); if (d < bd) { bd = d; best = c; }
  }
  if (!best) { a.forage = 0; return false; }
  a.forage = best.id + 1; let m = best.units[0]; for (const u of best.units) if (u.hp < m.hp) m = u;
  a.plan = 'Clearing the jungle'; a.tgt = m; aiPve(h, m, best.type === 'hoard'); return true;
}
/* A fallen hero: down its lane, at whatever hero comes near it, and at the wall in its way when none does. It does not fall back,
   does not mend and does not shop; it strikes with everything it has whenever it has it. */
function aiRaid(h) {
  const a = h.ai, T = h.team, path = LANE_PATH[T][h.lane], home = MAP.spawn[1 - T], foes = aiFoes(h, 1150), hpF = h.hp / h.maxHp;
  a.tgt = null; a.kite = null; a.goal = null; a.mode = 'fight'; a.lane = h.lane;
  if (aiRecast(h, null, foes, true)) return;
  const st = nextStructure(1 - T, h.lane), pr = progOf(path, h.x, h.y); let best = null, bs = 1e9;
  for (const e of foes) {
    if (e._d > 900 || hyp(e.x - home.x, e.y - home.y) < 700) continue;       // (not onto their fountain)
    const s = e._d + 500 * e.hp / e.maxHp + (a.on === e.id ? -120 : 0) + Math.abs(progOf(path, e.x, e.y) - pr) * 0.15; if (s < bs) { bs = s; best = e; }
  }
  if (best) {
    a.on = best.id; h.tgt = a.tgt = best; a.plan = 'Hunting ' + best.name; aiCombat(h, best, foes); aiSpell(h, best, 'fight');
    if (!h.melee && best._d < 260 && best.melee) { const an = fatan2(h.y - best.y, h.x - best.x), kx = h.x + fcos(an) * 200, ky = h.y + fsin(an) * 200; if (walkable(kx, ky)) a.kite = { x: kx, y: ky }; }
    return;
  }
  h.tgt = null;
  if (st && !st.locked && hyp(st.x - h.x, st.y - h.y) - st.r < Math.max(620, h.range + 60)) { h.tgt = a.tgt = st; a.plan = 'Breaking the wall'; return; }
  a.plan = 'Marching'; a.goal = pointAlong(path, Math.min(path.len, pr + 420));
}
function aiDecide(h) {
  const a = h.ai, P = a.P, T = h.team, tm = (G.team && G.team[T]) || {}, org = a.org;
  if (h.fk) { aiRaid(h); return; }       // Wave Defense: a fallen hero
  aiShop(h); aiLevel(h);
  a.tgt = null; a.kite = null; a.goal = null; a.plan = '';
  const hpF = h.hp / h.maxHp, mpF = h.def.energy ? 1 : h.mp / h.maxMp, home = MAP.spawn[T], dHome = hyp(h.x - home.x, h.y - home.y);       // (Focus is never a reason to go home)
  const foes = aiFoes(h, 1100), nf = foes[0] || null;
  a.oN = (a.oN || 0) + 1; if (mpF < 0.22) a.oDry = (a.oDry || 0) + 1; if (hpF < 0.5 && dHome > 900) a.oSore = (a.oSore || 0) + 1;       // (how often it stands with its mana gone, and out in the field hurt: what it buys goes by that, see aiScout)
  if (h.recallT > 0) { a.plan = 'Recalling'; if (nf && nf._d < 650) h.recallT = 0; else return; }
  if (h.healCd <= 0 && dHome > 500 && (hpF < 0.45 || (hpF < 0.62 && G.t - h.lastDmgT < 4))) castMend(h);       // the built-in heal, once it is worth most of its worth
  if (h.def.kneel && aiKneel(h, nf, hpF)) { a.plan = 'Mending'; return; }
  aiItem(h, foes);
  aiSupport(h);
  if (aiRecast(h, null, foes, true)) return;
  if (G.wd) { aiDefend(h, hpF, mpF); return; }       // Wave Defense: it holds a lane against what comes through the rifts, and there is nobody else to fight
  const call = org && tm.call && tm.call.members.includes(h) ? tm.call : null;
  const base = tm.base && !tm.base.dead && smart49(T, 512) ? tm.base : null, dBase = base ? hyp(base.x - h.x, base.y - h.y) : 1e9;       // (kit 49) the base is under attack: see baseWatch
  const hold = !!base && (dBase < 1500 || (!!tm.baseWho && tm.baseWho.includes(h))), stand = hold && dBase < 1500, bold = smart49(T, 1024);

  const keen = smart47(h, 128), back = a.retreatAt - (keen ? aiNerve(h) : 0);       // (back: the share of its health at which it falls back)
  let fp = 0, mp = aiPower(h, keen);
  for (const e of foes) if (e._d < 950) fp += aiPower(e, keen);
  for (const p of G.heroes) if (p.team === T && p !== h && !p.dead && hyp(p.x - h.x, p.y - h.y) < 850) mp += aiPower(p, keen) * 0.85;
  if (nearOwnTurret(h)) mp += 1.6;

  // ---- the Shardlord is half a minute off, or one has just fallen and will march: whoever is hurt goes home now and comes back whole ----
  const careful = org && tm.lordSoon;
  if (org && a.mode !== 'retreat' && !nf && dHome > 1500 && G.t - h.lastDmgT > 2 && (((tm.lordSoon || tm.lordWait) && (hpF < 0.42 || ((hpF < 0.58 || mpF < 0.25) && (tm.lordWait ? !G.epic.lord : G.epic.lordT > 16)))) || (G.t < (tm.healT || 0) && hpF < 0.6))) a.mode = 'retreat';

  // ---- retreat ----
  if (a.mode === 'retreat') { if (G.brawl ? hpF > 0.6 || G.t - (a.backT || 0) > 10 : (hpF > 0.85 && mpF > 0.55) || (hold && hpF > 0.7)) { a.mode = 'lane'; if (G.brawl) a.braveT = G.t + 16; } }       // (a brawl: there is no mending to wait for; after a while back it fights on, and falling is how it gets to the shop)
  else if (G.brawl && G.t < (a.braveT || 0)) { /* it has just been back */ }
  else if (hpF < (stand ? Math.max(0.15, back - 0.07) : back + (careful ? 0.1 : 0)) || (!stand && hpF < 0.45 && fp > mp * 1.5) || (mpF < 0.1 && hpF < 0.6 && !nf)) {       // (at the stand it holds on longer: the fountain is a few steps behind it)
    if (!(tm.pushAll && hpF > 0.18 && G.crystals[1 - T].hp < G.crystals[1 - T].maxHp * 0.35)) { a.mode = 'retreat'; a.backT = G.t; }
  }
  if (a.mode === 'retreat') {
    a.plan = 'Falling back';
    if (nf && smart(h, 16) && nf._d < h.range + nf.r + 140 && G.t - h.lastDmgT < 2.5 && hpF > 0.12 && foes.length === 1 && !turretThreat(T, nf.x, nf.y, 40, h) && !turretThreat(T, h.x, h.y, 40, h)
      && (nf.hp + shieldOf(nf) < h.hp * 0.5 || nf.hp < nf.maxHp * 0.12)) { a.tgt = nf; a.plan = 'Turning on ' + nf.name; aiSeen(h, nf, true); aiCombat(h, nf, foes); return; }       // (he is alone, and worse off than the bot he is chasing)
    if (nf && nf._d < 520) aiEscape(h, nf);
    else if (nf && h.def.lethal) aiCloak(h);       // (Sorrel: nobody near enough to throw the charge at, but somebody near enough to shoot her: out of their sight)
    if (hpF < 0.4 && G.t - h.lastDmgT < 1.2) aiSpell(h, nf, 'hurt');
    if (G.brawl) { a.goal = aiBrawlBack(h, foes); if (nf && nf._d < h.range + nf.r + 80) a.tgt = nf; return; }
    if (dHome < 400) { a.goal = home; if (nf && nf._d < h.range + 200) a.tgt = nf; return; }
    if (!nf && G.t - h.lastDmgT > 2.2 && dHome > 1500) { startRecall(h); return; }
    a.goal = home; return;
  }

  // ---- defend the base ----
  const al = G.alert[T]; let alarm = !!al && G.t - al.t < 5 && (al.tier >= 3 || hyp(al.x - h.x, al.y - h.y) < 2400);
  /* A bot that plays as a team does not drop what the team is doing for every turret that is being hit somewhere: with our Shardlord on
     the march only the crystal calls it back (the march is worth more than a turret), at the pit only the base. What is right
     beside it, it always helps with. */
  if (alarm && org && hyp(al.x - h.x, al.y - h.y) > 1300) { if (tm.escort) alarm = al.tier >= 4; else if (call && (call.type === 'lord' || call.type === 'contest' || call.type === 'defend')) alarm = al.tier >= 3 && call.type !== 'defend'; }
  if (stand) { if (aiStand(h, base, foes, hpF, mpF, mp, fp, keen)) return; }
  else if (hold && !(nf && nf._d < 520)) {       // called home for the crystal: by the quickest way, and nothing on the road is worth stopping for
    a.plan = 'Defending the base';
    if (dHome > 2800 && !nf && G.t - h.lastDmgT > 2) { startRecall(h); return; }
    a.goal = { x: base.x, y: base.y }; return;
  }
  if (alarm) {
    if (hyp(al.x - h.x, al.y - h.y) > 700) {
      a.plan = 'Defending';
      if (!G.brawl && dHome > 3200 && al.tier >= 4 && !nf && G.t - h.lastDmgT > 2) { startRecall(h); return; }
      a.goal = { x: al.x, y: al.y }; if (!nf) return;
    }
  }

  // ---- never inside their fountain: it kills in four seconds and heals whoever stands on it ----
  const es = MAP.spawn[1 - T];
  if (org && hyp(h.x - es.x, h.y - es.y) < 660) { const cr = G.crystals[1 - T], d = hyp(cr.x - es.x, cr.y - es.y) || 1; a.goal = { x: es.x + (cr.x - es.x) / d * 1300, y: es.y + (cr.y - es.y) / d * 1300 }; a.plan = 'Out of their fountain'; return; }

  // ---- a call of the team's ----
  if (call && aiCall(h, call, foes, hpF)) return;

  /* ---- a structure of theirs whose fire is on something of ours comes down before anyone standing by it: their crystal always (that is
     the match), a turret while our Shardlord is at it (that is what the Shardlord is for) ---- */
  if (org && hpF > a.retreatAt + 0.08) {
    const cr = G.crystals[1 - T]; let st = null;
    if (!cr.dead && !cr.locked && hyp(cr.x - h.x, cr.y - h.y) < 1150 && (cr.hp < cr.maxHp * 0.6 || (tm.escortU && hyp(tm.escortU.x - cr.x, tm.escortU.y - cr.y) < 800) || !(nf && nf._d < 420))) st = cr;
    else if (tm.escortU) { const q = nextStructure(1 - T, tm.escort); if (q && q.kind === 'turret' && !q.locked && hyp(q.x - h.x, q.y - h.y) < 1000 && hyp(tm.escortU.x - q.x, tm.escortU.y - q.y) < q.range + 80 && !(nf && nf._d < 320)) st = q; }
    if (st && st.tgt !== h && minionsNear(T, st.x, st.y, st.range) >= 1) { a.tgt = st; a.mode = 'fight'; a.plan = st.kind === 'crystal' ? 'Breaking the crystal' : 'Bringing the turret down'; return; }
  }

  // ---- fight ----
  if (nf) {
    let tgt = null, ts = 1e9;
    for (const e of foes) {
      if (e._d > 900 || (org && hyp(e.x - es.x, e.y - es.y) < 720)) continue;       // nobody is fought on his own fountain
      let s = e.hp / e.maxHp + e._d / 1800;
      if (org >= 2) {       // the one the others are already on, the one who cannot get away, the one the call is about
        let on = 0; for (const p of G.heroes) if (p.team === T && p !== h && !p.dead && p.ai && p.ai.tgt === e) on++;
        s -= 0.2 * Math.min(on, 2); if (e.stunT > 0.3 || e.rootT > 0.3 || e.tauntT > 0.3) s -= 0.12; if (call && call.tgt === e) s -= 0.5;       // (taunted: as good as held)
      }
      if (keen) { if (kitMend(e.def) >= 1) s -= 0.1; if (hasBuff(e, 'wither')) s -= 0.05; }       // (and a keen bot would rather have their healer first, or whoever is withered: what he is given back is worth less)
      if (s < ts) { ts = s; tgt = e; }
    }
    if (tgt) {
      const tF = tgt.hp / tgt.maxHp;
      const cover = turretThreat(T, tgt.x, tgt.y, -40, h);
      const killable = tF < (keen ? 0.3 : 0.28) && hpF > 0.35; let ag = P.aggro * (keen ? aiKeen(h, tgt) : 1), odds = careful ? 1.2 : 0.95;
      if (bold && !careful) { ag *= 1.05; let on = 0; for (const p of G.heroes) if (p.team === T && p !== h && !p.dead && p.ai && p.ai.tgt === tgt && hyp(p.x - tgt.x, p.y - tgt.y) < 700) on++; if (on) odds = 0.85; }       // (kit 49) a friend is on him already: in with him on less
      if (call && call.rv && !call.steal && hyp(tgt.x - MAP.turtle.x, tgt.y - MAP.turtle.y) < 1150) odds = Math.min(odds, 0.8);       // and at Riverback's pit the team has come to fight
      let engage = mp * ag >= fp * odds || killable;       // with the Shardlord a minute off, only the fights that are clearly ours
      if (cover && !(P.dive && killable && hpF > 0.6)) engage = false;
      if (engage && org >= 2 && !killable) {       // nobody is chased past a turret of theirs that still stands: the way back leads under it
        const ln = laneAt(tgt.x, tgt.y), q = ln && nextStructure(1 - T, ln);
        if (q && q.kind === 'turret') { const path = LANE_PATH[T][ln]; if (progOf(path, tgt.x, tgt.y) > progOf(path, q.x, q.y) + 120 && progOf(path, h.x, h.y) < progOf(path, tgt.x, tgt.y) + 200) engage = false; }
      }
      if (engage && call && call.type === 'regroup' && !killable && !nearOwnTurret(h)) engage = false;       // the team is short: fights at home only
      if (engage) {
        a.tgt = tgt; a.mode = 'fight'; a.plan = 'Fighting ' + tgt.name; if (smart(h, 1)) aiSeen(h, tgt, killable);
        aiCombat(h, tgt, foes);
        if (!h.melee) { const m = foes.find(e => e.melee && e._d < 330); if (m) { const an = fatan2(h.y - m.y, h.x - m.x); const kx = h.x + fcos(an) * 220, ky = h.y + fsin(an) * 220; if (walkable(kx, ky)) a.kite = { x: kx, y: ky }; } }
        return;
      }
      if (fp > mp * ag * 1.25 && nf._d < 700) {
        a.plan = 'Backing off';
        if (nf._d < 380 && hpF < 0.55) aiEscape(h, nf);
        else aiPoke(h, tgt, foes);
        a.goal = bold ? aiCover(h) : home; return;
      }
      if (h.def.lethal && aiLongShot(h, tgt, foes)) return;
      aiPoke(h, tgt, foes);
    }
  }
  // ---- somebody it was fighting has gone out of sight: after him ----
  if (a.seen && smart(h, 1)) { const q = aiHunt(h, foes, hpF, mp, fp); if (q) { a.goal = q; a.mode = 'fight'; a.plan = 'Looking for ' + a.seen.e.name; return; } }
  a.mode = 'lane';

  // ---- standing in turret fire with no cover ----
  if (turretThreat(T, h.x, h.y, 40, h)) { a.goal = home; a.plan = 'Out of turret fire'; return; }

  // ---- the call again: there was someone of theirs about, but nothing the fight rules wanted done about him ----
  if (call && aiCall(h, call, foes, hpF, true)) return;

  // ---- objectives ----
  const ep = org ? null : aiEpic(h, hpF, tm);       // bots that play as a team take the great beasts on a call, together
  if (ep) { a.tgt = ep; aiPve(h, ep); return; }

  // ---- role ----
  a.lane = a.homeLane;
  const lean = call && !tm.escort && (call.type === 'siege' || call.type === 'push');
  if (lean) { a.lane = call.lane; a.plan = (call.type === 'siege' ? 'Sieging ' : 'Pushing ') + LANE_WORD[call.lane]; }
  else if (tm.escort && (org || a.pos !== 'carry' || tm.escort === a.homeLane)) { a.lane = tm.escort; a.plan = 'Escorting the Shardlord'; }
  else if (call && call.type === 'defend') { a.lane = call.lane; a.plan = 'Defending against the Shardlord'; }
  else if (tm.push && (tm.pushAll || a.pos === 'jungle' || a.pos === 'mid' || a.pos === 'roam')) a.lane = tm.push;
  if (al && G.t - al.t < 5 && al.lane && (alarm || !org)) a.lane = al.lane;
  if (a.pos === 'jungle' && !tm.pushAll && !tm.escort && !lean && aiJungle(h, hpF)) { a.plan = 'Clearing the jungle'; return; }
  if (G.kit >= 51 && !lean && !tm.escort && !tm.pushAll && !(call && call.type === 'defend') && !(alarm && al) && aiGild(h, hpF, mpF, nf)) return;
  if (!a.plan) a.plan = (call && call.type === 'regroup' ? 'Holding ' : 'Laning ') + LANE_WORD[a.lane];
  aiLane(h, hpF, mpF, call);
}

function aiLane(h, hpF, mpF, call) {
  const a = h.ai, T = h.team, lane = a.lane, path = LANE_PATH[T][lane];
  const st = nextStructure(1 - T, lane), front = G.laneFront[T][lane];
  const tanking = st ? minionsNear(T, st.x, st.y, st.range) : 0;
  /* How far up the lane it will go. A bot that plays as a team stays on its own half when the team has been told to keep back, and
     does not cross the middle hurt and alone while two or more of theirs are out of sight: that is how ganks happen. */
  let cap = 1e9;
  if (a.org) { const tm = G.team[T], back = call && call.type === 'regroup';
    if (back) cap = path.len * 0.46;
    else if (call && call.type === 'defend') cap = progOf(path, call.x, call.y) + 320;
    else if (a.org >= 2 && tm.unseen >= 2 && G.t > 60 && !tm.pushAll && hpF < 0.62 && !G.heroes.some(p => p.team === T && p !== h && !p.dead && hyp(p.x - h.x, p.y - h.y) < 900)) cap = path.len * 0.5 - 100; }
  if (cap < 1e8 && a.plan.startsWith('Laning')) a.plan = 'Laning ' + LANE_WORD[lane] + ', warily';
  if (call && call.type === 'defend') { const m = call.unit; if (!m.dead && hyp(m.x - h.x, m.y - h.y) < 820 && hyp(m.x - call.x, m.y - call.y) < 1000) { a.tgt = m; aiPve(h, m); return; } }
  if (st && !st.locked && cap > 1e8 && tanking >= 1 && hyp(st.x - h.x, st.y - h.y) < 1500 && (tanking >= 2 || hpF > 0.5 || st.hp < st.maxHp * 0.25)) {
    // clear minions only if they are on top of us; otherwise hit the structure
    a.tgt = st; if (h.def.cannon) aiAnchor(h, st, tanking); return;
  }
  let best = null, bs = 1e9;
  for (const u of G.units) {
    if (u.kind !== 'minion' || u.team === T || u.dead || !u.vis[T]) continue;
    const d = hyp(u.x - h.x, u.y - h.y); if (d > 820) continue;
    if (st && tanking === 0 && hyp(u.x - st.x, u.y - st.y) < st.range - h.range + 70) continue;
    if (cap < 1e8 && progOf(path, u.x, u.y) > cap + h.range) continue;
    const s = u.hp * 0.5 + d; if (s < bs) { bs = s; best = u; }
  }
  if (best) { a.tgt = best; aiWave(h, best, mpF); return; }
  let want;
  if (front) want = front.prog - (h.melee ? 30 : 230);
  else { const own = nextStructure(T, lane); want = (own ? progOf(path, own.x, own.y) : 300) + 60; }
  if (st && tanking === 0) want = Math.min(want, progOf(path, st.x, st.y) - st.range - 170);
  if (want > cap) want = cap;
  a.goal = pointAlong(path, Math.max(want, 280));
}
/* ---------------- Gildbacks and their wards (KIT_V 51) ----------------
   A ward of theirs that is in sight and a few steps off comes down, with nobody of theirs about. And a laner whose lane is quiet
   goes for the Gildback of the pit beside it: the one on the EXP lane for the one, the carry and the roamer for the other (the
   jungler takes them with the rest of the woods: aiJungle). Whoever has begun on one finishes it. */
function aiGild(h, hpF, mpF, nf) {
  const a = h.ai, T = h.team; if (hpF < 0.5 || (nf && nf._d < 1000)) return false;
  let w = null, wd = 760; for (const u of G.units) if (u.kind === 'ward' && u.team !== T && !u.dead && u.vis[T]) { const d = hyp(u.x - h.x, u.y - h.y); if (d < wd) { wd = d; w = u; } }
  if (w && !turretThreat(T, w.x, w.y, 40, h)) { a.tgt = w; a.plan = 'Breaking a ward'; return true; }
  const pit = a.pos === 'top' ? 'turtle' : a.pos === 'carry' || a.pos === 'roam' ? 'lord' : null; if (!pit || hpF < 0.65 || h.level < 2) return false;
  const c = G.camps.find(q => q.pit === pit), m = c && c.units[0]; if (!m) return false;
  const d = hyp(m.x - h.x, m.y - h.y), on = d < 700 && m.hp < m.maxHp; if (d > 2300) return false;
  if (!on) {
    if (h.level < 3 && !G.heroes.some(p => p !== h && p.team === T && !p.dead && hyp(p.x - m.x, p.y - m.y) < 900)) return false;
    for (const u of G.units) if (u.kind === 'minion' && u.team !== T && !u.dead && u.vis[T] && hyp(u.x - h.x, u.y - h.y) < 1100) return false;       // (a wave to see to first)
  }
  a.tgt = m; a.plan = 'Hunting a Gildback'; aiPve(h, m); return true;
}
function aiJungle(h, hpF) {
  const a = h.ai, T = h.team;
  if (hpF < 0.42) return false;
  let best = null, bd = 1e9;
  for (const c of G.camps) { if ((c.side !== T && c.side !== NEUTRAL) || !c.units.length) continue; const d = hyp(c.x - h.x, c.y - h.y) + (c.side === NEUTRAL ? 700 : 0); if (d < bd) { bd = d; best = c; } }       // the river skitters are anyone's, a little out of the way
  if (!best) { a.lane = G.duel ? 'mid' : LANE_NAMES[(Math.floor(G.t / 25) + h.id) % 3]; return false; }
  let m = best.units[0]; for (const u of best.units) if (u.hp < m.hp) m = u;
  a.tgt = m; aiPve(h, m); return true;
}
function aiEpic(h, hpF, tm) {
  const a = h.ai, E = G.epic; if (hpF < 0.55) return null;
  const t = E.turtle;
  if (t && !t.dead && (a.pos === 'jungle' || a.pos === 'mid') && h.level >= 4 && hyp(t.x - h.x, t.y - h.y) < 3000) return t;
  const l = E.lord;
  if (l && !l.dead && tm.lord && hyp(l.x - h.x, l.y - h.y) < 4200) return l;
  return null;
}

/* ---------------- skill use ---------------- */
function aiAim(h, t, speed, delay) {
  const P = h.ai.P, d = hyp(t.x - h.x, t.y - h.y), tt = (speed ? d / speed : 0) + (delay || 0), k = clamp(1 - P.aim * 1.3, 0, 1), err = P.aim * d * 0.22;
  return { x: t.x + t.vx * tt * k + (rnd() - .5) * 2 * err, y: t.y + t.vy * tt * k + (rnd() - .5) * 2 * err };
}
/* a skill that steps forward as it strikes: would the step carry her into turret fire she is not under yet? */
function stepsIntoFire(h, tx, ty, step) { const d = hyp(tx - h.x, ty - h.y) || 1, x = h.x + (tx - h.x) / d * step, y = h.y + (ty - h.y) / d * step; return !!turretThreat(h.team, x, y, 40, h) && !turretThreat(h.team, h.x, h.y, 40, h); }
/* The next cut of a chain: at whatever she is fighting, once the step and the sweep reach it; and with its time nearly out, at it
   anyway if one more step would close the gap. */
function aiChain(h, i, re, A, t) {
  if (!t || t.dead || t.kind === 'turret' || t.kind === 'crystal' || h.ai.mode === 'retreat') return false;
  const d = hyp(t.x - h.x, t.y - h.y), lastCall = re.until - G.t < 0.55;
  if (d > A.r + t.r * 0.5 && !(lastCall && d < A.r + (A.step || 0) + 100)) return false;
  if (A.step && h.rootT <= 0 && stepsIntoFire(h, t.x, t.y, A.step)) return false;
  return castSkill(h, i, t.x, t.y);
}
/* Ravel, with somebody hanging from his threads: down on another of theirs, if there is one near enough (a hero first); else towards his own side: his
   turret or a friend, if one is about, or himself; and if he is the one in trouble, away from him. */
function aiFling(h, i, re, t, foes) {
  const m = re.tgt; if (!m || m.dead) return false; let best = null, bs = 1e9;
  for (const e of G.units) { if (e === m || e.dead || e.team === h.team || e.locked || (e.kind !== 'hero' && e.kind !== 'minion' && e.kind !== 'monster') || (e.kind === 'hero' && !e.vis[h.team])) continue; const d = hyp(e.x - m.x, e.y - m.y); if (d > MR_THROW + 60) continue; const s = d + (e.kind === 'hero' ? 0 : 3000); if (s < bs) { bs = s; best = e; } }
  if (best && (best.kind === 'hero' || m.kind !== 'hero')) return castSkill(h, i, best.x, best.y);
  if (h.ai.mode === 'retreat' || h.hp / h.maxHp < 0.4) return castSkill(h, i, m.x + (m.x - h.x) * 3, m.y + (m.y - h.y) * 3);
  let c = null, cd = 1100; for (const u of G.units) if (u.kind === 'turret' && u.team === h.team && !u.dead) { const d = hyp(u.x - m.x, u.y - m.y); if (d < cd) { cd = d; c = u; } }
  if (!c) { cd = 900; for (const p of G.heroes) if (p !== h && p.team === h.team && !p.dead) { const d = hyp(p.x - m.x, p.y - m.y); if (d < cd) { cd = d; c = p; } } }
  c = c || h; return castSkill(h, i, c.x, c.y);
}
/* second casts: flash to a marked enemy, call thrown blades home, leap again. only = just the ones that cost nothing to try */
function aiRecast(h, t, foes, only) {
  const hpF = h.hp / h.maxHp;
  for (const i of slotsOf(h)) {
    const re = recastOf(h, i); if (!re) continue;
    const s = skDef(h, i), A = stageDef(s, re).ai;
    if (A.t === 'chain') { if (t && aiChain(h, i, re, A, t)) return true; continue; }
    if (A.t === 'recall') {       // blades on the ground: call them once something stands between them and us
      let heroes = 0, other = 0;
      for (const u of G.units) {
        if (u.dead || u.team === h.team || u.kind === 'turret' || u.kind === 'crystal' || (u.kind === 'hero' && !u.vis[h.team]) || hyp(u.x - h.x, u.y - h.y) > 900) continue;
        for (const q of re.pts) if (segDist(u.x, u.y, (q.proj || q).x, (q.proj || q).y, h.x, h.y) <= 35 + u.r * 0.6) { if (u.kind === 'hero') heroes++; else other++; break; }
      }
      if ((heroes || other >= 2 || (other && re.until - G.t < 0.7)) && castSkill(h, i, h.x, h.y)) return true;
    } else if (A.t === 'fling') { if (aiFling(h, i, re, t, foes)) return true;
    } else if (only) continue;
    else if (A.t === 'mark') {
      const m = re.tgt; if (!m || m.dead || m !== t) continue;
      if (turretThreat(h.team, m.x, m.y, 40, h) && !(h.ai.P.dive && m.kind === 'hero' && m.hp / m.maxHp < 0.3 && hpF > 0.6)) continue;
      if (m.kind === 'hero' && hpF < 0.35) continue;
      if (hyp(m.x - h.x, m.y - h.y) - m.r > h.range + 40 && castSkill(h, i, m.x, m.y)) return true;
    } else if (A.t === 'crane') {       // (Hana: after her cranes, when that brings her to whoever she is after: not hurt, and not under one of their turrets but for a kill)
      const q = craneFar(re.cr); if (!q || !t || t.dead || h.rootT > 0) continue;
      const d0 = hyp(t.x - h.x, t.y - h.y), d1 = hyp(t.x - q.x, t.y - q.y);
      if (d0 - t.r <= h.range + 40 || d1 > d0 - 90 || d1 > 330 || (t.kind === 'hero' && hpF < 0.35)) continue;
      if (turretThreat(h.team, q.x, q.y, 40, h) && !(h.ai.P.dive && t.kind === 'hero' && t.hp / t.maxHp < 0.3 && hpF > 0.6)) continue;
      if (t.kind === 'hero' && !(t.hp / t.maxHp < 0.3)) { let en = 0, al = 0; for (const p of G.heroes) { if (p.dead || hyp(p.x - q.x, p.y - q.y) > 620) continue; if (p.team === h.team) { if (p !== h) al++; } else if (p.vis[h.team]) en++; } if (en > al + 1) continue; }       // (not into more of them than her own side has there, but to finish somebody)
      if (castSkill(h, i, q.x, q.y)) return true;
    } else if (A.t === 'heave') {       // whatever the charge swept along is in front of him now: up it goes (at a hero if there is one, at anything as the chance runs out)
      let best = null, bd = 1e9; for (const e of enemiesIn(h.team, h.x, h.y, A.r)) { const d = hyp(e.x - h.x, e.y - h.y) - (e.kind === 'hero' ? 400 : 0) - (e === t ? 200 : 0); if (d < bd) { bd = d; best = e; } }
      if (best && (best.kind === 'hero' || re.until - G.t < 1.2) && castSkill(h, i, best.x, best.y)) return true;
    } else if (A.t === 'vent') {       // (Vance: the blast at whoever is at his elbow, which throws him clear of them; or at somebody in front of him whom it will finish. Not if it throws him into the fire of one of their turrets)
      let e = null; for (const q of foes) if (q._d - q.r < (q.melee ? 250 : 160) && h.hp / h.maxHp < 0.9) { e = q; break; }
      if (!e && t && t.kind === 'hero' && hyp(t.x - h.x, t.y - h.y) - t.r < RV_R * 0.8 && t.hp + shieldOf(t) < rvDmg(h, skLv(h, i)) * 0.8) e = t;
      if (!e) continue;
      const d = hyp(e.x - h.x, e.y - h.y) || 1, hop = prFull(h) ? RV_HOP2 : RV_HOP;
      if (h.rootT <= 0 && turretThreat(h.team, h.x - (e.x - h.x) / d * hop, h.y - (e.y - h.y) / d * hop, 40, h) && !turretThreat(h.team, h.x, h.y, 40, h)) continue;
      if (castSkill(h, i, e.x, e.y)) return true;
    } else if (A.t === 'palm') {       // (Halvar: the Palm for a hero in front of him, or one of the great beasts; never for a creep or a minion, which would only make the Gyre wait)
      if (t && !t.dead && (t.kind === 'hero' || t.epic) && hyp(t.x - h.x, t.y - h.y) - t.r * 0.5 <= PALM_R * 0.85 && castSkill(h, i, t.x, t.y)) return true;
    } else if (A.t === 'vault') {       // (off an echo and down on whoever he is fighting: at once if that closes the gap, as the chance runs out if he is on them already; not hurt, and not under one of their turrets but for a kill)
      if (!t || t.dead || t.kind === 'turret' || t.kind === 'crystal' || h.rootT > 0 || !vaultPick(h, t.x, t.y)) continue;
      const d0 = hyp(t.x - h.x, t.y - h.y) - t.r;
      if (d0 <= h.range + 60 && re.until - G.t > 0.9) continue;
      if (t.kind === 'hero' && hpF < 0.3) continue;
      if (turretThreat(h.team, t.x, t.y, 40, h) && !(h.ai.P.dive && t.kind === 'hero' && t.hp / t.maxHp < 0.3 && hpF > 0.6)) continue;
      if (castSkill(h, i, t.x, t.y)) return true;
    } else if (A.t === 'collapse') {       // (the beam at a hero it will finish; or at whoever he is fighting as the flame runs out, or when he is nearly done for himself)
      if (!t || t.dead || t.kind !== 'hero') continue; const d0 = hyp(t.x - h.x, t.y - h.y); if (d0 > COL_LEN * 0.8) continue;
      const est = (colDmg(h, h.sk[i]) + (t.maxHp - t.hp) * COL_HP) * 100 / (100 + Math.max(0, t.mr));
      if (!(t.hp + shieldOf(t) <= est * 0.9 || h.pv.st - G.t < 1.3 || hpF < 0.25)) continue;
      const c = aiAim(h, t, 0, COL_T * 0.6); if (castSkill(h, i, c.x, c.y)) return true;
    } else if (A.t === 'converge') {       // (Sable: the hawks down on her quarry at once, if that will finish him, or if he is about to be out of everybody's reach)
      const S = h.pv.sk; if (!S || S.fell) continue; const q = S.tgt, est = srkFall(h, S.lv) * (1 + SRK_MORE * clamp((1 - q.hp / q.maxHp) / (1 - SRK_AT), 0, 1)) * 100 / (100 + Math.max(0, q.armor * (1 - h.ppenP) - h.ppen));
      if (q.hp + shieldOf(q) <= est * 0.92 && castSkill(h, i, h.x, h.y)) return true;
    } else if (A.t === 'gap2' && t && t.kind === 'hero') {
      const d = hyp(t.x - h.x, t.y - h.y);
      if (d > h.range + 110 && d <= s.range + h.range && t.hp / t.maxHp < 0.45 && hpF > 0.35 && h.rootT <= 0 && !turretThreat(h.team, t.x, t.y, 40, h) && castSkill(h, i, t.x, t.y)) return true;
    }
  }
  return false;
}
/* Ravel: whose last skill is worth having: an ultimate before anything else, then something that holds or strikes from where he stands; not a leap into the middle of them, if there is a choice */
function theftAim(h) {
  let best = null, bs = -1e9;
  for (const e of G.heroes) {
    const s = e.team !== h.team && !e.dead ? lastOf(e) : null; if (!s || e.away === true || !canTarget(h, e)) continue; const d = hyp(e.x - h.x, e.y - h.y) - e.r; if (d > ST_RANGE) continue;
    const v = (s.ult ? 3 : 0) + (s.range >= 600 ? 1 : 0) - (s.ai && s.ai.t === 'gap' ? 1.5 : 0) - (s.ai && s.ai.t === 'camo' ? 1 : 0) - d / 4000; if (v > bs) { bs = v; best = e; }
  }
  return best ? { x: best.x, y: best.y } : null;
}
function aiCombat(h, t, foes) {
  const a = h.ai; if (rnd() > a.P.skill) return;
  if (aiRecast(h, t, foes)) return;
  if (h.st && !h.st.used && h.st.until - G.t < 6 && t.kind === 'hero' && castSkill(h, 2, t.x, t.y)) return;       // (Ravel: a stolen skill he has found no better use for)
  const d = hyp(t.x - h.x, t.y - h.y), hpF = h.hp / h.maxHp, tF = t.hp / t.maxHp;
  for (const i of combOf(h)) {
    const s = skDef(h, i), lv = skLv(h, i); if (!lv || h.cds[i] > 0 || h.mp < skillCost(s, lv)) continue;
    const A = s.ai; let c = null;
    if (A.ok && !A.ok(h, t)) continue;       // (ok: a skill with a say of its own in whether it is worth casting: Senka's needles)
    if (A.ult && !(tF < 0.8 || foes.length >= 2 || hpF < 0.5)) continue;
    switch (A.t) {
      case 'line': if (d <= (A.r || (s.reach ? s.reach(h) : s.range)) * (A.far ? 0.72 : 0.9)) { c = aiAim(h, t, A.speed, 0); if (A.far && (!shotClear(h, c) || (d > 640 && t.moving && !(t.stunT > 0 || t.rootT > 0 || t.ms < t.msBase * 0.7)))) c = null; } break;       // a very long shot is only worth it at something standing still or slowed
      case 'point': if (d <= s.range + A.r * 0.4) c = aiAim(h, t, 0, A.delay * 0.6); break;
      case 'near': if (d <= A.r + t.r * 0.5 && !(A.step && h.rootT <= 0 && stepsIntoFire(h, t.x, t.y, A.step)) && !(A.peel && !((t.melee && d < 300) || d < 220 || hpF < 0.5 || t.hp < A.peel(h, lv) * 0.7))) c = { x: t.x, y: t.y }; break;       // (peel: a skill kept for whoever is on top of her, for when she is hurt, or for a kill)
      case 'self': if (d <= A.r * 0.85) c = { x: h.x, y: h.y }; break;
      case 'rift': c = riftAim(h, t, d, s); break;
      case 'fold':       // (Hana: the leap, at a marked hero whom it will kill or all but)
        if (t.kind === 'hero' && (pmOn(h, t) || h.def.steal) && d - t.r <= s.range && h.rootT <= 0 && (tF < 0.55 || t.hp <= tfdDmg(h, lv) * 1.15) && (foes.length <= 2 || hpF > 0.6 || tF < 0.25) && !(turretThreat(h.team, t.x, t.y, 40, h) && !(a.P.dive && tF < 0.3 && hpF > 0.5))) c = { x: t.x, y: t.y };
        break;
      case 'comb':       // ground that is good for friends and bad for foes: between the target and a friend who is at it, if there is one, so that it holds both; else under the target
        if (d <= s.range + A.r * 0.4) { let fr = null, fd = A.r * 1.5; for (const p of G.heroes) if (p !== h && p.team === h.team && !p.dead) { const q = hyp(p.x - t.x, p.y - t.y); if (q < fd && hyp(p.x - h.x, p.y - h.y) < s.range + A.r) { fd = q; fr = p; } }
          c = fr ? { x: (fr.x + t.x) / 2, y: (fr.y + t.y) / 2 } : aiAim(h, t, 0, 0.25); }
        break;
      case 'gap': if (A.thru || (A.thru22 && G.kit >= 22)) { if (d > h.range + 40 && d <= s.range + 70 && h.rootT <= 0 && !turretThreat(h.team, t.x, t.y, 40, h) && !turretThreat(h.team, h.x + (t.x - h.x) / d * s.range, h.y + (t.y - h.y) / d * s.range, 40, h)) c = { x: t.x, y: t.y }; break; }       // (thru: a run that goes through its target and on: from where it still reaches him, and not if it ends under a turret)
        if (A.pin) { if (t.kind === 'hero' && d <= s.range * 0.92 && h.rootT <= 0 && !(t.tie && t.tie.until > G.t) && (d > h.range + 40 || tF < 0.55) && !turretThreat(h.team, t.x, t.y, 40, h)) c = aiAim(h, t, TETHER_SPEED, 0); break; }       // (pin: a leap that ties whoever it lands on: at a hero out of her reach, or at one hurt enough to be worth keeping where he is; never at one tied already)
        if (d > h.range + 70 && d <= s.range + h.range + 60 && h.rootT <= 0 && !turretThreat(h.team, t.x, t.y, 40, h)) c = { x: t.x, y: t.y }; break;
      case 'kite': if (d <= h.range + 120 && h.rootT <= 0) { const an = fatan2(h.y - t.y, h.x - t.x) + (rnd() < .5 ? 1 : -1) * (d < 300 ? 0.4 : 1.2); const x = h.x + fcos(an) * 280, y = h.y + fsin(an) * 280; if (walkable(x, y)) c = { x, y }; } break;
      case 'buff': if (d <= h.range + 260) c = { x: h.x, y: h.y }; break;
      case 'camo': if (!h.camo && !lethalReady(h) && d <= h.range + 240) c = { x: h.x, y: h.y }; break;       // under the cloak for the next Long Shot, whenever one is not ready
      case 'snipe': if (t.kind === 'hero' && d > (t.melee ? 450 : 330) && d <= s.range * 0.8 && (tF < 0.6 || t.stunT > 0.3 || t.rootT > 0.3) && !foes.some(e => e !== t && e._d < 420)
        && (d - t.r > h.range + 40 || 4 * snipeDmg(h, lv, t) > 2.2 * h.ad * h.asp * (1 + h.crit * (h.critDmg - 1)))) c = { x: t.x, y: t.y }; break;       // four rounds for somebody hurt or held, from where nobody is on top of her; and only at somebody her gun cannot reach anyway, or while they come to more than the shots she would fire in their place
      case 'theft': c = theftAim(h); break;
      case 'quarry': { const q = srkPick(h, t.x, t.y), f = q ? q.hp / q.maxHp : 1; if (q && t.kind === 'hero' && d <= s.range && f > 0.08 && (f < 0.62 || foes.length >= 3)) c = { x: q.x, y: q.y }; break; }       // (Sable: her ultimate, for somebody hurt enough that it may be the end of him)
      case 'siege':       // (Vance: the braces go in for somebody his shells would reach from where he stands: not with one of theirs at his elbow, not hurt, and not in the fire of one of their turrets)
        if (!h.siege && t.kind === 'hero' && d - t.r > 300 && d - t.r <= h.range + sgRange(lv) - 70 && hpF > 0.45 && !foes.some(e => e._d < (e.melee ? 430 : 300)) && !turretThreat(h.team, h.x, h.y, 40, h)) c = { x: h.x, y: h.y };
        break;
      case 'shield': if (d <= A.r || (hpF < 0.6 && d < 650)) c = { x: h.x, y: h.y }; break;
      case 'allyAoE':       // (rally: a shield for the whole side, raised as the fight is joined: a friend within its reach, two of theirs at hand, and somebody already hurt)
        if (A.rally && d <= 620 && foes.length >= 2) { let fr = 0, hurt = hpF < 0.8; for (const p of G.heroes) if (p !== h && p.team === h.team && !p.dead && hyp(p.x - h.x, p.y - h.y) <= A.r) { fr++; if (p.hp / p.maxHp < 0.8) hurt = true; } if (fr >= 1 && hurt) c = { x: h.x, y: h.y }; }
        break;
      case 'target': if (d <= s.range && (!A.finisher || tF < 0.62)) c = { x: t.x, y: t.y }; break;
      case 'beast': if (!h.form && d <= 520) c = { x: h.x, y: h.y }; break;
      case 'sov': if (!h.form && d <= 430) c = { x: h.x, y: h.y }; break;       // (Halvar: the lantern opened once somebody worth it is nearly in his reach)
      case 'echoes':       // (Halvar: the dash that leaves his echoes: at whoever he is fighting from a way off, across in front of them from near, so that the Gyre that follows has an echo to take with it; and not into the fire of one of their turrets)
        if (d <= INC_D + 140 && h.rootT <= 0) { const a0 = fatan2(t.y - h.y, t.x - h.x), an = d > INC_D * 0.8 ? a0 : a0 + (rnd() < 0.5 ? 1 : -1) * 0.9, x = h.x + fcos(an) * INC_D, y = h.y + fsin(an) * INC_D; if (!(turretThreat(h.team, x, y, 40, h) && !turretThreat(h.team, h.x, h.y, 40, h))) c = { x, y }; }
        break;       // the Stormhorn, once somebody worth it is within a charge of him (what makes it worth it: the ult rule above)
      case 'form':       // two masks: go in as the Tiger once the far skills are spent on a marked, stunned or weak target; back out when the claws are spent or it gets too hot
        if (!h.form) { if (d <= 540 && hpF > 0.45 && (h.cds[0] > 0.5 && h.cds[1] > 0.5 || d < 260) && (t.stunT > 0.4 || (markOf(t) > 0 && tF < 0.8) || tF < 0.4) && foes.length <= 2 && hpF > tF - 0.25 && !turretThreat(h.team, t.x, t.y, 40, h)) c = { x: h.x, y: h.y }; }
        else if ((h.cds[0] > 1 && h.cds[1] > 1) || hpF < 0.33 || d > 700 || (foes.length > 2 && hpF < 0.6)) c = { x: h.x, y: h.y };
        break;
    }
    if (c && castSkill(h, i, c.x, c.y)) return;
  }
  aiSpell(h, t, 'fight');
}
/* The totem: pressed once a fight is on and there is something to shrug off. Caught by a slow or a root with an enemy hero near;
   or hurt by a hero while outnumbered or already worn down; or going into two or more of them. Never on creeps or minions. */
/* Odile's Anneal. A bot kneels when it is hurt and nobody of theirs is near enough to make a target of it (what the kneel turns of
   a blow is not worth standing still under several of them), and not under one of their turrets. And it gets up again, by Rise,
   while there is still time: two of theirs coming, and neither upon her yet. (Under one alone, or with them already at her, the
   kneel is worth more than her legs.) */
function aiRise(h) {
  const r = h.re[1]; if (!r || G.t < r.ready) return false;
  let n = 0, nd = 1e9; for (const q of G.heroes) if (q.team !== h.team && !q.dead && q.vis[h.team]) { const d = hyp(q.x - h.x, q.y - h.y); if (d < 700) n++; if (d < nd) nd = d; }
  if (!(n >= 2 && nd > 260)) return false;
  h.ai.think = 0; return castSkill(h, 1, h.x, h.y) !== false;       // (and thinks again at once: where to, now)
}
function aiKneel(h, nf, hpF) {
  const s = h.def.skills[1], lv = h.sk[1]; if (!lv || h.med || h.gw || h.cds[1] > 0 || h.mp < skillCost(s, lv) || h.recallT > 0) return false;
  return hpF < 0.55 && (!nf || nf._d > 650) && !turretThreat(h.team, h.x, h.y, 40, h) && castSkill(h, 1, h.x, h.y);
}
function aiItem(h, foes) {
  if (!itemReady(h) || rnd() > h.ai.P.skill) return;
  const nf = foes[0]; if (!nf || nf._d > 760) return;
  let near = 0; for (const e of foes) if (e._d < 720) near++;
  const hpF = h.hp / h.maxHp, held = h.rootT > 0.3 || h.buffs.some(b => b.msMul && b.msMul <= 0.72 && b.t > 0.5);
  const hot = G.t - h.lastHeroHitT < 1.5 && G.t - h.lastDmgT < 1.5;
  if (hpF < 0.12) return;       // too late to matter
  if (held || (hot && (near >= 2 || hpF < 0.7)) || (h.ai.mode === 'fight' && near >= 2 && nf._d < 540)) useItem(h);
}
/* Sorrel when she is not in a fight but somebody of theirs is about: four rounds for one of them who is badly hurt, from far enough
   off; a Long Shot for whoever is within its reach, which is further than most of them can answer from; and the cloak to ready the
   next one. Never from inside the reach of a turret of theirs, which would answer for whoever she shot. */
function aiLongShot(h, t, foes) {
  const P = h.ai.P, u = skDef(h, 2), ul = h.sk[2];
  if (ul && h.cds[2] <= 0 && h.mp >= skillCost(u, ul) && !foes.some(e => e._d < 450)) { const low = foes.find(e => e.hp / e.maxHp < 0.45 && e._d <= SNIPE_R * 0.7); if (low && rnd() < P.skill && castSkill(h, 2, low.x, low.y)) return true; }
  for (const s of G.turrets) if (s.team !== h.team && !s.dead && hyp(s.x - h.x, s.y - h.y) <= s.range + h.r + 70) return false;
  const c = G.crystals[1 - h.team]; if (c && !c.dead && hyp(c.x - h.x, c.y - h.y) <= (c.range || 0) + h.r + 70) return false;
  const d = hyp(t.x - h.x, t.y - h.y) - t.r;
  if (lethalReady(h)) { if (d <= h.range - 20) { h.ai.tgt = t; return true; } return false; }
  const s = skDef(h, 0), lv = h.sk[0];
  if (lv && h.cds[0] <= 0 && !h.camo && h.mp >= skillCost(s, lv) + 45 && d <= h.range + LETHAL_RANGE + 40 && rnd() < P.skill) castSkill(h, 0, h.x, h.y);
  return false;
}
/* Needlework: a bot throws its needles once it has three, or as many as would finish the hero they are for. As of kit 29 they are
   a fan, and what counts is how many of them would pass through him from where the bot stands (needlesAt): at a hero, three
   that will, or enough to finish him; at anything else three in hand, as before */
/* Zephyrus' Gale Burst as an answer. A bot that knows its business raises the wind when a shot of one of their heroes is about to
   reach him: a skill thrown in a line that will pass over where he stands, or, when he is hurt, an arrow that is after him. */
function aiGust(h) {
  const s = skDef(h, 1), lv = h.sk[1]; if (!lv || h.cds[1] > 0 || h.mp < skillCost(s, lv) || h.stunT > 0 || h.tauntT > 0) return false;
  const low = h.hp < h.maxHp * 0.55;
  for (const p of G.projs) {
    if (p.team === h.team || p.kill || p.wait > 0 || p.ret || !p.src || p.src.kind !== 'hero') continue;
    const dx = h.x - p.x, dy = h.y - p.y, d = hyp(dx, dy); if (d > ZG_R + 160) continue;
    if (p.homing) { if ((low || G.kit >= 32) && p.tgt === h && d < ZG_R + 60) return castSkill(h, 1, h.x, h.y); continue; }       // (from kit 32 the wind throws it back: worth raising whatever his health)
    const c = fcos(p.ang), sn = fsin(p.ang), along = dx * c + dy * sn; if (along < 0 || along > p.left + 40) continue;       // (behind it already, or further off than it will fly)
    if (Math.abs(dy * c - dx * sn) <= p.w / 2 + h.r * 0.6 + 30) return castSkill(h, 1, h.x, h.y);
  }
  return false;
}
/* Whether a bot's Cyclone Crash is worth it at this one: it lands him in the middle of them, so not where a turret of theirs reaches,
   and not when he is the one who is nearly done for (unless the leap is the end of whoever he lands on). */
function crashOk(h, t) { if (!t || t.kind !== 'hero') return true; if (turretThreat(h.team, t.x, t.y, 40, h)) return false; return h.hp > h.maxHp * 0.4 || t.hp < t.maxHp * 0.3; }
/* What a bot of Caelen's goes by. His spikes, at a hero, when the way is clear, or when what is in the way stands so close before
   them that the rest of the cascade and the shards reach them anyway. His mirrors are worth raising where his glass is: two
   pieces or more near whoever he is at. His storm, at a hero, when there are three pieces or more to burst about them (the
   spikes in them count as two), but after the mirrors if those can be raised first (they hold them there, and are two pieces
   more); or when it would be the end of them anyway; at anything else, as any ultimate. Hurt, with a hero on top of him, he
   does not wait for glass: the mirrors slow whoever stands at them, and the storm stuns. */
function spikeOk(h, t) {
  if (!t || t.kind !== 'hero' || shotClear(h, t)) return true;
  let f = null, fd = hyp(t.x - h.x, t.y - h.y); for (const u of G.units) { if (u.team === h.team || u.dead || u.kind === 'hero' || u.kind === 'turret' || u.kind === 'crystal') continue; const d = hyp(u.x - h.x, u.y - h.y); if (d < fd && segDist(u.x, u.y, h.x, h.y, t.x, t.y) < u.r + 40) { fd = d; f = u; } }
  return !f || hyp(f.x - t.x, f.y - t.y) < PS_PAST - 60;
}
function glassAt(h, x, y, r) { let n = 0; for (const q of glassNodes(h)) if (hyp(q.x - x, q.y - y) <= r) n += q.u ? 2 : 1; return n; }
function mirrorOk(h, t) { if (!t) return false; if (glassAt(h, t.x, t.y, SR_LINK * 0.75) >= 2) return true; return t.kind === 'hero' && h.hp < h.maxHp * 0.6 && hyp(t.x - h.x, t.y - h.y) < 320; }
function stormOk(h, t) {
  if (!t || t.kind !== 'hero' || t.hp < t.maxHp * 0.35 || (h.hp < h.maxHp * 0.45 && hyp(t.x - h.x, t.y - h.y) < 400)) return true;
  if (glassAt(h, t.x, t.y, CS_R * 0.9) < 3) return false;
  const lv = h.sk[1]; return !(lv && h.cds[1] <= 0 && h.mp >= skillCost(skDef(h, 1), lv) + skillCost(skDef(h, 2), h.sk[2] || 1) && !G.areas.some(a => a.look === 'mirrors' && a.src === h && a.t > 0));
}
/* What a bot of Sari's goes by. Recall Rift: on a friend (herself too) who is hurt, is being hurt right now and is not on the way
   out, where that friend stands, as long as that is not under one of their turrets: whatever happens in the next three seconds,
   much of it is undone. Otherwise on the hero she is fighting: three seconds later it is hurt wherever it has got to, and back
   where it was. Her sand: she goes and walks through a remnant when her mana is down, nobody of theirs is near it and it is not
   under one of their turrets. */
function riftAim(h, t, d, s) {
  let best = null, bf = 0.6;
  for (const p of G.heroes) {
    if (p.team !== h.team || p.dead || (p.rr && p.rr.t > 0) || (p.ai && p.ai.mode === 'retreat') || G.t - p.lastDmgT > 1.5) continue;
    const f = p.hp / p.maxHp; if (f >= bf || hyp(p.x - h.x, p.y - h.y) > s.range || turretThreat(p.team, p.x, p.y, 40, p)) continue;
    bf = f; best = p;
  }
  if (best) return { x: best.x, y: best.y };
  return t.kind === 'hero' && !(t.rr && t.rr.t > 0) && d <= s.range ? { x: t.x, y: t.y } : null;
}
function aiSand(h) {
  const g = h.pv.sr; if (!g || !g.length || h.mp > h.maxMp * 0.75 || h.ai.mode === 'retreat' || h.windT > 0) return null;
  let best = null, bd = 420;
  for (const s of g) {
    if (!(s.a.t > 0.6)) continue; const d = hyp(s.x - h.x, s.y - h.y); if (d >= bd || turretThreat(h.team, s.x, s.y, 40, h)) continue;
    if (G.heroes.some(q => q.team !== h.team && !q.dead && q.vis[h.team] && hyp(q.x - s.x, q.y - s.y) < 520)) continue;
    bd = d; best = s;
  }
  return best;
}
function needleOk(h, t) {
  const n = h.pv.nd | 0; if (G.kit < 29) return n >= 3 || (n > 0 && !!t && t.kind === 'hero' && t.hp <= n * needleDmg(h, h.sk[0], G.kit) * 0.8);
  if (n < 1 || !t) return false; if (t.kind !== 'hero') return n >= 3;
  const k = needlesAt(n, hyp(t.x - h.x, t.y - h.y), t.r); return k >= 3 || (k > 0 && t.hp <= k * needleDmg(h, h.sk[0], G.kit) * 0.8);
}
/* Halvar's Solar Gyre is worth more with an echo beside him: a bot that could call its echoes first holds the fist for them (not for
   a hero who is nearly done for, and not when the dash cannot be made). */
function gyreOk(h, t) {
  if (h.form || t.kind !== 'hero' || h.sk[1] < 1 || h.cds[1] > 0 || h.rootT > 0 || h.mp < skillCost(h.def.skills[1], h.sk[1]) + skillCost(h.def.skills[0], h.sk[0])) return true;
  return t.hp / t.maxHp < 0.25 || echoesOf(h).length > 0 || !!turretThreat(h.team, t.x, t.y, 40, h);
}
/* Sable's patrols: a bot sends a hawk over whoever it is fighting (their side of him, so that what the hawk looses comes from behind him) while two are still with it, and not at minions. */
function patrolOk(h, t) { if (!t || (t.kind !== 'hero' && !t.epic)) return false; let free = 0, there = false; for (const k of flock(h)) { if (hawkFree(h, k)) free++; if (hawkOut(k) && hyp(k.a.x - t.x, k.a.y - t.y) < SKP_R) there = true; } return free >= 2 && !there; }
function aiCloak(h) { const s = skDef(h, 0), lv = h.sk[0]; if (lv && s.ai.t === 'camo' && h.cds[0] <= 0 && !h.camo && h.mp >= skillCost(s, lv)) castSkill(h, 0, h.x, h.y); }
function aiPoke(h, t, foes) {
  const a = h.ai, keen = smart47(h, 128); if (rnd() > a.P.skill * (keen ? 0.8 : 0.6) || h.mp / h.maxMp < (keen ? 0.3 : 0.35)) return;       // (a keen bot harries whoever is in reach of its skills more often, and for longer into its mana: KIT_V 47)
  const d = hyp(t.x - h.x, t.y - h.y);
  for (const i of basicsOf(h)) {
    const s = skDef(h, i), lv = skLv(h, i), A = s.ai; if (!lv || h.cds[i] > 0 || h.mp < skillCost(s, lv) || (A.ok && !A.ok(h, t))) continue;
    if (A.t === 'line' && s.range >= 700 && d <= s.range * (A.far ? 0.72 : 0.9)) { const c = aiAim(h, t, A.speed, 0); if (A.far && !shotClear(h, c)) continue; if (castSkill(h, i, c.x, c.y)) return; }
    if (A.t === 'point' && !A.keep && s.range >= 600 && d <= s.range + A.r * 0.3) { const c = aiAim(h, t, 0, A.delay * 0.6); if (castSkill(h, i, c.x, c.y)) return; }
  }
}
function aiSupport(h) {
  if (h.stunT > 0) return;
  for (const i of slotsOf(h)) {
    const s = skDef(h, i), lv = skLv(h, i), A = s.ai; if (!lv || h.cds[i] > 0 || h.mp < skillCost(s, lv)) continue;
    if (A.t === 'heal' || A.t === 'comb') {
      let best = null, bf = 0.68;
      for (const p of G.heroes) if (p.team === h.team && !p.dead && hyp(p.x - h.x, p.y - h.y) < s.range + A.r * 0.5) { const f = p.hp / p.maxHp; if (f < bf) { bf = f; best = p; } }
      if (best && castSkill(h, i, best.x, best.y)) return;
    } else if (A.t === 'allyAoE' || A.mend) {       // (mend: a skill for a fight that also mends whoever is near her: worth it for that alone when they are hurt enough)
      let low = 0, crit = 0;
      for (const p of alliesIn(h.team, h.x, h.y, A.r)) { const f = p.hp / p.maxHp; if (f < 0.6 && G.t - p.lastDmgT < 3) low++; if (f < 0.32 && G.t - p.lastDmgT < 3) crit++; }
      if ((low >= 2 || crit >= 1) && castSkill(h, i, h.x, h.y)) return;
    }
  }
}
/* nothing of theirs stands in the way of a shot that stops at the first thing it meets */
function shotClear(h, c) { for (const u of G.units) { if (u.team === h.team || u.dead || u.kind === 'hero' || u.kind === 'turret' || u.kind === 'crystal') continue; if (segDist(u.x, u.y, h.x, h.y, c.x, c.y) < u.r + 40 && hyp(u.x - h.x, u.y - h.y) < hyp(c.x - h.x, c.y - h.y)) return false; } return true; }
function aiWave(h, m, mpF) {
  if (h.form && h.def.forms && !h.def.forms.beast && !h.def.forms.sov && h.cds[2] <= 0 && h.cds[0] > 0.5 && h.cds[1] > 0.5 && castSkill(h, 2, h.x, h.y)) return;       // claws spent on the wave: back to range
  for (let i = 0; i < 2; i++) { const re = recastOf(h, i); if (re) { const A = stageDef(skDef(h, i), re).ai; if (A.t === 'chain' && aiChain(h, i, re, A, m)) return; } }       // a chain begun on the wave is finished on it
  const a = h.ai; if (mpF < 0.5 || rnd() > 0.45 * a.P.farm) return;
  const d = hyp(m.x - h.x, m.y - h.y);
  for (const i of [0, 1]) { const s = skDef(h, i), lv = skLv(h, i); if (lv && s.ai.t === 'camo' && h.cds[i] <= 0 && !h.camo && !lethalReady(h) && h.mp >= skillCost(s, lv) + 45 && d <= h.range + 120 && castSkill(h, i, h.x, h.y)) return; }       // (the cloak, for the next Long Shot at the wave; with the Focus for a fight kept back)
  let n = 0; for (const u of G.units) if (u.kind === 'minion' && u.team !== h.team && !u.dead && hyp(u.x - m.x, u.y - m.y) < 260) n++;
  if (n < 3) return;
  if (h.def.forms && !h.def.forms.beast && !h.def.forms.sov && !h.form && h.cds[2] <= 0 && d < 520 && !G.heroes.some(e => e.team !== h.team && !e.dead && hyp(e.x - h.x, e.y - h.y) < 760) && !turretThreat(h.team, m.x, m.y, 40, h)) { castSkill(h, 2, h.x, h.y); return; }       // nobody about: clear the wave with the claws
  for (const i of basicsOf(h)) {
    const s = skDef(h, i), lv = skLv(h, i), A = s.ai; if (!lv || !A.wave || h.cds[i] > 0 || h.mp < skillCost(s, lv) || (A.ok && !A.ok(h, m))) continue;
    if ((A.t === 'self' || A.t === 'near') ? d <= A.r : d <= (s.range || 300) * 0.9) { if (castSkill(h, i, m.x, m.y)) return; }
  }
}
function aiPve(h, m, all) {       // (all: with everything it has, as against a great beast)
  const d = hyp(m.x - h.x, m.y - h.y) - m.r, mpF = h.mp / h.maxMp;
  if (h.spell === 'retribution' && h.spellCd <= 0 && d < 480 && (m.hp <= retriDmg(h) || (!m.epic && m.hp > retriDmg(h) * 1.6 && m.r > 40))) { if (castSkill(h, 3, m.x, m.y)) return; }
  if (aiRecast(h, m, [])) return;
  if (mpF < 0.3 || rnd() > h.ai.P.skill) return;
  for (const i of m.epic || all ? combOf(h) : basicsOf(h)) {
    const s = skDef(h, i), lv = skLv(h, i), A = s.ai; if (!lv || A.hero || h.cds[i] > 0 || h.mp < skillCost(s, lv) || (A.ok && !A.ok(h, m))) continue;       // hero: a skill that does nothing to a creep
    let ok = false;
    if (A.t === 'line' || A.t === 'point') ok = d <= (s.range || 300) * 0.85;
    else if (A.t === 'near' || A.t === 'self') ok = d <= A.r * 0.8;
    else if (A.t === 'camo') ok = !h.camo && !lethalReady(h) && d <= h.range + 120;
    else if (A.t === 'buff' && !A.ult) ok = d <= h.range + 60;
    else if (A.t === 'buff' && (m.epic || all)) ok = d <= h.range + 60;
    else if (A.t === 'target' && A.any) ok = d <= (s.range || 300) * 0.8;       // (any: a skill aimed at one of them that a creep will do for: Glasswalk)
    else if (A.t === 'echoes') ok = (m.epic || m.r > 40) && d <= h.range + 90;       // (Halvar: his echoes for anything big enough to be worth them)
    else if (A.t === 'sov') ok = !h.form && d <= h.range + 80;
    if (ok && castSkill(h, i, m.x, m.y)) return;
  }
}
function aiEscape(h, foe) {
  const home = MAP.spawn[h.team];
  let ax = home.x - h.x, ay = home.y - h.y; const l = hyp(ax, ay) || 1; ax /= l; ay /= l;
  if (h.ai.path && h.ai.path[h.ai.pi]) { const p = h.ai.path[h.ai.pi], pl = hyp(p.x - h.x, p.y - h.y); if (pl > 30) { ax = (p.x - h.x) / pl; ay = (p.y - h.y) / pl; } }
  { const re = recastOf(h, 0); if (re && re.cr && h.rootT <= 0) { const q = craneFar(re.cr); if (q && (q.x - h.x) * ax + (q.y - h.y) * ay > 220 && !turretThreat(h.team, q.x, q.y, 40, h) && castSkill(h, 0, q.x, q.y)) return; } }       // (Hana: cranes thrown the way she is going take her there)
  if (h.def.cannon && h.rootT <= 0 && h.sk[1] > 0 && foe) {       // (Vance: the vent at whoever is after him throws him the other way; with none ready the canister comes first, at the pursuer's feet, and the vent is his a moment later)
    const fd = hyp(foe.x - h.x, foe.y - h.y);
    if (recastOf(h, 1)) { if (fd < RV_R + 200 && castSkill(h, 1, h.x - ax * 200, h.y - ay * 200)) return; }
    else if (!h.re[1] && fd < 480 && h.cds[1] <= 0 && h.mp >= skillCost(skDef(h, 1), h.sk[1]) && castSkill(h, 1, foe.x, foe.y)) return;
  }
  if (h.def.forms && h.def.forms.sov && h.rootT <= 0 && recastOf(h, 1) && castSkill(h, 1, h.x + ax * VAULT_REACH, h.y + ay * VAULT_REACH)) return;       // (Halvar: off an echo and away, the way he is going)
  if (h.def.steal && foe && h.sk[0] > 0 && h.cds[0] <= 0 && h.mp >= skillCost(skDef(h, 0), h.sk[0]) && hyp(foe.x - h.x, foe.y - h.y) < MR_RANGE * 0.8 && castSkill(h, 0, foe.x, foe.y)) return;       // (Ravel: up with whoever is after him, and then away with them: aiFling)
  const u = skDef(h, 2);       // an ultimate that is a leap gets a hero out as well as in
  if (u.ai.esc2 && h.rootT <= 0 && h.sk[2] > 0 && h.hp / h.maxHp < 0.4 && (recastOf(h, 2) || (h.cds[2] <= 0 && h.mp >= skillCost(u, skLv(h, 2)))) && castSkill(h, 2, h.x + ax * u.range, h.y + ay * u.range)) return;
  if (h.rootT <= 0) for (const i of h.def.lethal ? [1, 0] : [0, 1]) {       // (Sorrel: the charge first, then the cape; the other way about the charge would only bring her out from under it)
    const s = skDef(h, i), lv = skLv(h, i); if (!lv || !s.ai.esc || h.cds[i] > 0 || h.mp < skillCost(s, lv)) continue;
    if (s.cast === 'self') { if (castSkill(h, i, h.x, h.y)) return; continue; }
    if (s.ai.back) { const fd = foe ? hyp(foe.x - h.x, foe.y - h.y) : 1e9; if (fd < s.range && !(h.camo && fd > 220) && castSkill(h, i, h.x - ax * 200, h.y - ay * 200)) return; continue; }       // (back: thrown at whoever is after her, it carries her the other way; not from under her cape at somebody who cannot see her)
    const r = s.range || 350, p = clampWalk(h.x, h.y, h.x + ax * r, h.y + ay * r);
    if (hyp(p.x - h.x, p.y - h.y) > r * 0.5 && castSkill(h, i, h.x + ax * r, h.y + ay * r)) return;
  }
  aiSpell(h, foe, 'flee', ax, ay);
}
function aiSpell(h, t, ctx, ax, ay) {
  if (h.spellCd > 0) return;
  const hpF = h.hp / h.maxHp;
  switch (h.spell) {
    case 'flicker': if (ctx === 'flee' && hpF < 0.3 && t && t._d < 450 && h.rootT <= 0) castSkill(h, 3, h.x + ax * 420, h.y + ay * 420);
      else if (ctx === 'fight' && t && t.kind === 'hero' && smart(h, 8) && h.rootT <= 0 && hpF > 0.4 && t.hp < t.maxHp * 0.22) {       // (nearly dead and getting away: onto him, unless that is under one of their turrets)
        const d = hyp(t.x - h.x, t.y - h.y), gap = d - t.r - reachTo(h, t); if (gap > 70 && gap < 400 && !turretThreat(h.team, t.x, t.y, 40, h)) { const st = Math.min(420, gap + 60); castSkill(h, 3, h.x + (t.x - h.x) / d * st, h.y + (t.y - h.y) / d * st); } }
      break;
    case 'sprint': if ((ctx === 'flee' && hpF < 0.4) || (ctx === 'fight' && t && t.hp / t.maxHp < 0.3 && hyp(t.x - h.x, t.y - h.y) > h.range + 80)) castSkill(h, 3, h.x, h.y); break;
    case 'aegis': if (hpF < 0.42 && G.t - h.lastDmgT < 1.2) castSkill(h, 3, h.x, h.y); break;
    case 'petrify': if (t && t.kind === 'hero' && hyp(t.x - h.x, t.y - h.y) - t.r * 0.6 < PETRIFY_R - 40 && (ctx === 'flee' ? hpF < 0.45 : t.hp / t.maxHp < 0.6 || hpF < 0.5)) castSkill(h, 3, h.x, h.y); break;       // (to get away from whoever is on top of him, or to hold somebody who is nearly done for)
    case 'inspire': if (ctx === 'fight' && t && t.kind === 'hero' && hpF > 0.2 && hyp(t.x - h.x, t.y - h.y) - t.r <= h.range + 60) castSkill(h, 3, h.x, h.y); break;
    case 'execute': if (ctx === 'fight' && t && hyp(t.x - h.x, t.y - h.y) < 560 && t.hp + shieldOf(t) <= executeDmg(h, t) * 0.95) castSkill(h, 3, t.x, t.y); break;
  }
}
