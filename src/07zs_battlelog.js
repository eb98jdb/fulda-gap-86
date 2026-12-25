// ---------------------------------------------------------------------------
// BATTLE LOG (James, 20 Dec): what happened in each wave, for the after-action report's timeline and for the soak bot.
// G.ev holds one entry per breakthrough ('leak'), lost position ('lost'), call-in ('call') and Soviet re-tasking ('adapt').
// aarTurn() finds the turning point: the wave that cost the most lives, and what broke through after which position fell.
// ---------------------------------------------------------------------------
function evLog(o) { if (!G || G.tut || G.over) return; const L = G.ev || (G.ev = []); o.t = Math.round(G.t); o.w = o.w || Math.max(1, G.wave); L.push(o); if (L.length > 400) L.splice(0, 100); /* endless runs: keep the log short */ }
/* the enemy types doing the work around a spot: the two that bring the most threat within r */
function evNear(x, y, r = 230) {
  const m = {};
  for (const e of G.enemies) if (e.alive && dist(e.x, e.y, x, y) < r) m[e.type] = (m[e.type] || 0) + (THREAT_PTS[e.type] || (EDEF[e.type] && EDEF[e.type].boss ? 40 : 2));
  return Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 2);
}
const evName = (type, n = 1) => { const d = EDEF[type]; const s = d ? d.name : type; return n === 1 ? s : /man$/.test(s) ? s.slice(0, -3) + 'men' : /s$|ry$/.test(s) ? s : s + 's'; };
/* by call-in and level */
const CALL_NAME = { a10: ['A-10', 'A-10 pair', 'B-52'], f111: ['F-111', 'F-19', 'B-1B'], mines: ['mines', 'mines', 'Green Light team'], para: ['paratroopers', 'paratroopers', 'AC-130 Spectre'], sat: ['SR-71', 'KH-11 satellite', 'KH-11 satellite'], therm: ['thermal sights'], apache: ['Cobra team'], chinook: ['Chinook'] };
const callName = id => { const N = CALL_NAME[id]; return N ? N[Math.min(N.length, abLv(id)) - 1] : id; };
/* one wave's story in short lines, for the hover card on the timeline */
function evWave(w) {
  const E = (G.ev || []).filter(e => e.w === w), out = [];
  const ad = E.filter(e => e.k === 'adapt'); for (const a of ad) out.push(`Re-tasked: ${a.text}`);
  const lost = E.filter(e => e.k === 'lost'); for (const l of lost) out.push(`${l.call} lost ${l.place}${l.why ? ` (${l.why})` : l.by.length ? ' (' + l.by.map(t => evName(t, 2)).join(', ') + ')' : ''}`);
  const lk = {}; for (const e of E) if (e.k === 'leak') { const q = lk[e.type] || (lk[e.type] = { n: 0, l: 0 }); q.n++; q.l += e.lives; }
  for (const t of Object.keys(lk).sort((a, b) => lk[b].l - lk[a].l)) out.push(`${lk[t].n} ${evName(t, lk[t].n)} broke through: -${lk[t].l}`);
  const cl = {}; for (const e of E) if (e.k === 'call') { const n = e.nm || callName(e.id); cl[n] = (cl[n] || 0) + 1; }
  const cs = Object.keys(cl).map(k => k + (cl[k] > 1 ? ' x' + cl[k] : '')); if (cs.length) out.push('Called in: ' + cs.join(', '));
  if (!out.length) out.push('Nothing got through and no position was lost.');
  return out;
}
/* the turning point: the wave that cost the most lives (3 or more), how fast it went, and whether a position fell first */
/* the roads a position could fire on: path indices with a point inside its reach (pass 2, 21 Dec) */
function towerRoads(t) {
  const R = (t.st && t.st.range ? rg(t, t.st.range) : 200) + 20, out = [];
  PATHS.forEach((P, i) => { for (let d = 0; d < P.len; d += 25) { const q = pathAt(P, d); if (dist(q.x, q.y, t.x, t.y) <= R) { out.push(i); return; } } });
  return out;
}
function aarTurn() {
  const L = G.waveLog || [], E = G.ev || []; if (!L.length) return null;
  let best = null;
  L.forEach((r, i) => { const nx = L[i + 1], lost = r.livesStart - (nx ? nx.livesStart : G.lives); if (lost >= 3 && (!best || lost > best.lost)) best = { w: i + 1, lost }; });
  if (!best) return null;
  const W = E.filter(e => e.w === best.w), leaks = W.filter(e => e.k === 'leak'), pos = W.filter(e => e.k === 'lost');
  const lk = {}; for (const e of leaks) lk[e.type] = (lk[e.type] || 0) + e.lives;
  const top = Object.keys(lk).sort((a, b) => lk[b] - lk[a])[0];
  const span = leaks.length > 1 ? leaks[leaks.length - 1].t - leaks[0].t : 0;
  const n = top ? leaks.filter(e => e.type === top).length : 0;
  let s = `Wave ${best.w} cost ${plu(best.lost, 'life', 'lives')}`;
  if (span > 0 && span <= 90) s += ` in ${span} seconds`;
  if (top) s += `: ${n} ${evName(top, n)} broke through`;
  /* a lost position is named only if it fell before the first breakthrough AND covered a road the breakers used:
     falling earlier is not by itself a cause (ChatGPT review FG-14, 21 Dec) */
  const roads = new Set(leaks.filter(e => e.type === top).map(e => e.road)), first = leaks[0];
  const fell = pos.filter(p => (!first || p.t <= first.t) && (!p.roads || p.roads.some(r => roads.has(r))));
  if (fell.length) s += ` after ${fell.map(p => p.call).join(' and ')} ${fell.length > 1 ? 'were' : 'was'} destroyed`;
  return { w: best.w, lost: best.lost, text: s + '.', collapse: span <= 60 && best.lost >= 6 };
}
