/* ============================================================
   hero mastery: what a player has done with each hero, kept from match to match
   ============================================================ */
/* Every match played to its end teaches its player something about the hero they played: experience (msGain), and by that a level from 1
   to MS_AT.length (msLevel), with a badge that goes from bronze to silver, gold and at last a crown (msTier). Nothing of it is of any use in a
   fight: it is seen, on the hero's card, in the Heroes view (its own tab), on the plate and the card of a match, at a table of friends,
   and from MS_MARK on under the hero's feet with every kill.
   It is kept in this browser (MS_KEY), beside the settings and apart from them: MS.d[hero] = { x: experience, g, w: matches and wins, s, bs: wins
   running and the most there have been, g5: matches five a side, k, a, dmg, kda, fast: the bests of those }. What is read back is
   not trusted (msClean): it may be of another version, or somebody's own work. */
const MS_KEY = 'shardfall-mastery', MS_AT = [0, 400, 1000, 1800, 2900, 4300, 6100, 8300, 11000, 14500], MS_MARK = 3, MS_TOP = MS_AT.length;
const MS_NAMES = ['Not yet played', 'Novice', 'Novice', 'Apprentice', 'Adept', 'Adept', 'Veteran', 'Expert', 'Expert', 'Champion', 'Master'], MS_TIERS = ['', 'Bronze', 'Silver', 'Gold', 'Master'];
const MS_COL = [['#33476b', '#4a628f', '#93a8cb'], ['#8a5630', '#c98a52', '#ffe3c4'], ['#7f90ab', '#c9d6ea', '#13233f'], ['#b07a1c', '#f6cb58', '#3a2605'], ['#5b33b8', '#a883ff', '#ffffff']];       // (each badge's dark side, its light side, its number)
const MS_GIVES = [[1, 'A bronze badge and a border on the hero’s card'], [3, 'The hero’s own circle lights up under you with every kill'], [4, 'Silver badge and border'], [7, 'Gold badge with wings'], [10, 'The Master’s crown, and the circle under you burns gold']];
const MS = { d: null, gain: null };
const msTier = lv => lv >= MS_TOP ? 4 : lv >= 7 ? 3 : lv >= 4 ? 2 : lv >= 1 ? 1 : 0;
function msLevel(x) { let n = 0; if (x > 0) while (n < MS_TOP && x >= MS_AT[n]) n++; return n; }
function msClean(d) {
  const out = {}, num = (v, hi) => typeof v === 'number' && v > 0 && v < hi ? v : 0;
  if (d && typeof d === 'object') for (const k of HERO_KEYS) { const q = d[k]; if (!q || typeof q !== 'object') continue; const g = num(q.g, 1e6) | 0; if (!g) continue;
    out[k] = { x: Math.round(num(q.x, 1e8)), g, w: Math.min(g, num(q.w, 1e6) | 0), s: num(q.s, 1e6) | 0, bs: num(q.bs, 1e6) | 0, g5: Math.min(g, num(q.g5, 1e6) | 0), k: num(q.k, 1e4) | 0, a: num(q.a, 1e4) | 0, dmg: Math.round(num(q.dmg, 1e9)), kda: +num(q.kda, 1e4).toFixed(1), fast: Math.round(num(q.fast, 1e5)) }; }
  return out;
}
function msLoad() { try { const p = JSON.parse(localStorage.getItem(MS_KEY) || 'null'); if (p || !MS.d) MS.d = msClean(p && p.h); } catch (e) { if (!MS.d) MS.d = {}; } return MS.d; }       // (where nothing can be kept, what is known is known till the page is closed)
function msSave() { try { localStorage.setItem(MS_KEY, JSON.stringify({ v: 1, h: MS.d })); } catch (e) { /* not kept, then */ } }
const msOf = k => (MS.d || msLoad())[k] || { x: 0, g: 0, w: 0, s: 0, bs: 0, g5: 0, k: 0, a: 0, dmg: 0, kda: 0, fast: 0 }, msLv = k => msLevel(msOf(k).x);
const msSum = () => { let n = 0; for (const k of HERO_KEYS) n += msLv(k); return n; };
/* What a match was worth. m: { t: seconds, win, score: what the scoreboard makes of the player (mvpScore, dfnScore), mvp, diff: how good the bots were, net:
   played with others }. Ten for each minute (a match that was over at once teaches little, and one that would not end no more than one of twenty minutes), sixty for winning, up to sixty for what they did. */
const MS_K = [0.8, 1, 1.25];
function msGain(m) {
  const min = Math.min(20, m.t / 60), part = min < 2 ? min / 2 : 1, a = Math.round(10 * min), b = Math.round((m.win ? 60 : 15) * part), c = Math.round(clamp(m.score, 0, 60) * part), d = m.mvp ? Math.round(25 * part) : 0, k = m.net ? 1.25 : MS_K[m.diff] || 1;
  return { t: a, w: b, p: c, m: d, k, x: Math.max(1, Math.round((a + b + c + d) * k)) };
}
/* The match just over, written down for the hero it was played with (endMatch: once, and only one that was fought to its end). MS.gain: what of it there is to show. */
function msAward() {
  MS.gain = null; const me = G && G.player; if (!me || !G.over || G.practice || !HEROES[me.key]) return;
  const win = G.winner === me.team, five = !G.wd && !G.brawl && !G.duel, sc = G.wd ? dfnScore : mvpScore; let best = null; for (const h of G.heroes) if (h.team === me.team && !h.fk && (!best || sc(h) > sc(best))) best = h;
  const m = { t: G.t, win, score: sc(me), mvp: !G.duel && best === me, diff: G.diff, net: !!NET.M }, q = msGain(m);
  msLoad(); const k = me.key, o = Object.assign({}, msOf(k)), n = Object.assign({}, o), kda = +((me.kills + me.assists) / Math.max(1, me.deaths)).toFixed(1), news = [];
  n.x += q.x; n.g++; if (win) { n.w++; n.s++; } else n.s = 0; if (n.s > n.bs) { n.bs = n.s; if (n.s > 2) news.push(n.s + ' wins in a row'); }
  if (five) {
    const top = (f, v, say) => { if (v > o[f]) { n[f] = v; if (o.g5 && v > 0) news.push(say); } }; n.g5++;       // (the first match sets the marks; it does not break any)
    top('k', me.kills, me.kills + ' kills'); top('a', me.assists, me.assists + ' assists'); top('dmg', Math.round(me.stats.dmgHero), msBig(me.stats.dmgHero) + ' damage'); top('kda', kda, kda + ' KDA');
    if (win && (!o.fast || G.t < o.fast)) { n.fast = Math.round(G.t); if (o.fast) news.push('won in ' + fmtTime(G.t)); }
  }
  MS.d[k] = n; msSave(); MS.gain = { key: k, x0: o.x, x1: n.x, l0: msLevel(o.x), l1: msLevel(n.x), q, m, news };
}
const msBig = v => v >= 1000 ? (v / 1000).toFixed(v >= 1e5 ? 0 : 1) + 'k' : String(Math.round(v));

/* ---------------- what is seen of it ---------------- */
function msBadge(lv, cls) {       // the badge: a shield, half in shade, with the level on it; notched in silver, winged in gold, crowned at the last
  const t = msTier(lv), [a, b, c] = MS_COL[t], S = 'M20 5L33 9.500V20c0 7-5.500 12-13 15.500C12.500 32 7 27 7 20V9.500z', w = 'M8 13C3.500 12.500 1 10.500 0 8c-.5 6 1.500 9.500 4 11.500-1 0-2 0-3-.5 1 4 4 7 8.500 8z';
  return `<svg class="msb${cls ? ' ' + cls : ''}" data-t="${t}" viewBox="0 -3 40 40" aria-hidden="true">${t > 2 ? `<path fill="${b}" stroke="#0b1220" stroke-width="1" d="${w}"/><path fill="${a}" stroke="#0b1220" stroke-width="1" transform="matrix(-1 0 0 1 40 0)" d="${w}"/>` : t === 2 ? `<path fill="${b}" stroke="#0b1220" d="M7 12l-4 3 4 3zM33 12l4 3-4 3z"/>` : ''}<path fill="${a}" stroke="#0b1220" stroke-width="2.500" stroke-linejoin="round" d="${S}"/><path fill="${b}" d="M20 5L7 9.500V20c0 7 5.500 12 13 15.500z"/><path fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.200" d="M20 8L10 11.500V20c0 5.500 4 9.500 10 12.500 6-3 10-7 10-12.500v-8.500z"/>${t > 3 ? '<path fill="#ffd76a" stroke="#0b1220" stroke-width="1.200" stroke-linejoin="round" d="M12.500 6.500L11-1.500l5 3.500 4-5 4 5 5-3.500-1.500 8z"/>' : ''}<text x="20" y="${t > 3 ? 27 : 26}" text-anchor="middle" fill="${c}" style="font:700 ${lv > 9 ? 17 : 19}px var(--f-display)">${lv || '–'}</text></svg>`;
}
function msBar(x) {       // how far along the level: { lv, k: 0 to 1, say }
  const lv = msLevel(x); if (!lv) return { lv, k: 0, say: 'Finish a match to earn the first badge' }; if (lv >= MS_TOP) return { lv, k: 1, say: msNum(x) + ' XP · mastered' };
  const a = MS_AT[lv - 1], b = MS_AT[lv]; return { lv, k: (x - a) / (b - a), say: `${msNum(x - a)} / ${msNum(b - a)} XP to level ${lv + 1}` };
}
const msNum = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
function msCards() {       // the badge and the border on every card of the roster
  document.querySelectorAll('.hc').forEach(b => { const lv = msLv(b.dataset.h); if (b._ms === lv) return; b._ms = lv; b.dataset.ms = msTier(lv); const o = b.querySelector('.msb'); if (o) o.remove(); if (lv) b.insertAdjacentHTML('beforeend', msBadge(lv)); b.setAttribute('aria-label', HEROES[b.dataset.h].name + ', ' + HEROES[b.dataset.h].cls + (lv ? ', mastery level ' + lv : '')); });
}
function msLine(k) { const q = msBar(msOf(k).x); return `<button class="msl" data-ms aria-label="Mastery: ${q.lv ? 'level ' + q.lv + ', ' : ''}${MS_NAMES[q.lv]}. ${q.say}">${msBadge(q.lv)}<span><b>${MS_NAMES[q.lv]}</b><i style="--k:${q.k.toFixed(3)}"></i></span></button>`; }
function msPanel(k) {       // the tab in the Heroes view: the badge, how far to the next, what comes with the levels, and the record
  const o = msOf(k), q = msBar(o.x), cell = (n, v) => `<li><small>${n}</small><b>${v}</b></li>`, none = '–', next = MS_GIVES.find(g => g[0] > q.lv);
  return `<div class="mst" data-ms="${msTier(q.lv)}">${msBadge(q.lv, 'big')}<div><small>${q.lv ? 'Mastery level ' + q.lv : 'Mastery'}</small><b>${MS_NAMES[q.lv]}</b><i style="--k:${q.k.toFixed(3)}"></i><span>${q.say}</span></div></div>`
    + (next ? `<p class="msn"><b>Level ${next[0]}</b> ${esc(next[1])}</p>` : '<p class="msn"><b>Mastered</b> There is nothing more to learn about this hero.</p>')
    + `<p class="eyebrow">Your record</p><ul class="msr">${cell('Matches', o.g || none)}${cell('Won', o.g ? Math.round(o.w / o.g * 100) + '%' : none)}${cell('Best win streak', o.bs || none)}</ul>`
    + `<p class="eyebrow">Personal bests in 5v5</p><ul class="msr">${cell('Kills', o.g5 ? o.k : none)}${cell('Assists', o.g5 ? o.a : none)}${cell('KDA', o.g5 ? o.kda : none)}${cell('Hero damage', o.g5 ? msBig(o.dmg) : none)}${cell('Fastest win', o.fast ? fmtTime(o.fast) : none)}</ul>`
    + `<p class="msall">All heroes together: <b>${msSum()}</b> of ${HERO_KEYS.length * MS_TOP} levels</p>`;
}
function msSync() {       // (from syncMenu and scaseSync)
  msCards(); const k = UI.hero, lv = msLv(k), t = $('hTabMs'); if (t._k !== lv) { t._k = lv; t.innerHTML = msBadge(lv); } t.parentNode.setAttribute('aria-label', 'Mastery: ' + (lv ? 'level ' + lv : MS_NAMES[0]));
  const s = k + msOf(k).x + ':' + msSum(), p = $('hMs'); if (p._k !== s) { p._k = s; p.innerHTML = msPanel(k); p.scrollTop = 0; }
}
/* The strip on the sheet a match ends with: the bar goes from where it was to where it is, stopping at each new level on the way. */
function msEnd() {
  const el = $('endMs'), q = UI.state === 'play' ? MS.gain : null; clearTimeout(MS.tm); el.hidden = !q; el.className = 'mstrip'; if (!q) return; const p = q.q, chip = (n, v) => v ? `<li>${n} <b>+${v}</b></li>` : '';
  el.innerHTML = `<div class="mse"><span class="msi">${msBadge(q.l0)}</span><div><p><b class="msh">${esc(HEROES[q.key].name)} · ${MS_NAMES[q.l0]}</b><em>+${p.x} XP</em></p><i class="msk"><u></u></i><span class="msy"></span></div></div><ul class="msc">${chip('Played', p.t)}${chip(q.m.win ? 'Victory' : 'Fought to the end', p.w)}${chip('Your play', p.p)}${chip('MVP', p.m)}${p.k !== 1 ? `<li>${q.m.net ? 'Online' : DIFFS[q.m.diff].name + ' bots'} <b>×${p.k}</b></li>` : ''}</ul>${q.news.length ? `<p class="msnew"><b>New best</b>${q.news.map(s => `<span>${esc(s)}</span>`).join('')}</p>` : ''}`;
  const bar = el.querySelector('.msk u'), say = el.querySelector('.msy'), at = (x, slow) => { bar.style.transition = slow ? '' : 'none'; bar.style.transform = `scaleX(${x})`; void bar.offsetWidth; }, b0 = msBar(q.x0); at(b0.k, false); say.textContent = b0.lv ? b0.say : 'Your first match with ' + HEROES[q.key].name;
  let lv = q.l0; const go = () => {
    if (el.hidden || MS.gain !== q) return;
    if (lv < q.l1) { at(1, true); MS.tm = setTimeout(() => { if (el.hidden || MS.gain !== q) return; lv++; el.querySelector('.msi').innerHTML = msBadge(lv); el.querySelector('.msh').textContent = `${HEROES[q.key].name} · ${MS_NAMES[lv]}`; el.classList.remove('mup'); void el.offsetWidth; el.classList.add('mup'); el.dataset.ms = msTier(lv); const g = MS_GIVES.find(r => r[0] === lv); say.textContent = `Level ${lv}!` + (g ? ' ' + g[1] : ''); snd('level'); at(0, false); MS.tm = setTimeout(go, g ? 1900 : 1100); }, 750); return; }
    const b = msBar(q.x1); at(b.k, true); if (q.l1 === q.l0) say.textContent = b.say; else MS.tm = setTimeout(() => { if (MS.gain === q) say.textContent = b.say; }, 2600);
  };
  MS.tm = setTimeout(go, 500);
}
function msKill(h) {       // from MS_MARK on, a kill lights the hero's circle under whoever made it (on their own screen)
  if (!GX.ok || !h || h.dead || G.practice) return; const lv = msLv(h.key); if (lv < MS_MARK) return; const top = lv >= MS_TOP, c = top ? '#ffd76a' : skinColor(h.key, h.skin, 2), x = h.x * S3, z = h.y * S3, r = top ? 2.5 : 1.9;
  decal3(sealTex(h.key), x, z, r, 1.5, c, 0.9, { spin: 1.6, r0: r * 0.4 }); ring3(x, z, 0.3, r * 1.05, 0.5, c, 0.9, true); if (top) { pillar3(x, z, 0.8, 3.4, 0.6, c, 0.45); rise3(x, z, r * 0.7, 16, '#fff0b8', 2.2, 0.9, 0.13); }
}
