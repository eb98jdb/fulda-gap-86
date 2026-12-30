// ---------------------------------------------------------------------------
// CHATTER: reports from individual positions — what they see and do
// ---------------------------------------------------------------------------

let PLACE_LAST = null;
function placeName(x, y) { let b = PLACES[0], bd = 1e9; for (const p of PLACES) { const d = dist(x, y, p[1], p[2]); if (d < bd) { bd = d; b = p; } } PLACE_LAST = { x, y, s: b[0] }; return b[0]; }
const CALLNAME = { dz: 'DESOTO', ce: 'PIONEER', ceA: 'DEMO', ceB: 'SOWER', trench: 'RIFLES', trenchA: 'LANCER', trenchB: 'GUNNER', arty: 'REDLEG', artyA: 'BIG GUN', artyB: 'STEEL RAIN', aa: 'SKYGUARD', aaA: 'STINGER', aaB: 'FALKE', th: 'HAMMER', thA: 'THUNDER', thB: 'WARHORSE', trenchC: 'LUCHS', aaC: 'HAWKEYE', thC: 'SCARLET', ceC: 'VIPER', artyC: 'LONGBOW' };
const CALLCOL = { trench: '#c8e090', arty: '#ffb070', aa: '#90d0ff', th: '#a8e070' };
function towerCall(t) { return `${CALLNAME[t.type + (t.branch || '')]} ${t.num || 1}`; }
function tsay(t, text, o = {}) { if (t.doomed && o.k !== 'fpf') return; RADIO.say(towerCall(t), text, Object.assign({ at: [t.x, t.y], col: CALLCOL[t.type], key: 't' + t.id + (o.k || ''), gap: o.gap ?? 14, pri: o.pri ?? 0 }, o)); }
const NAME1 = { inf: 'dismounts', brdm: 'a BRDM', bmp: 'a BMP', t72: 'a T-72', t80: 'a T-80', shilka: 'a Shilka', hind: 'a Hind', vdv: 'paratroopers', boss: 'the command tank' };
const SHORT = { inf: 'Rifleman', brdm: 'BRDM', bmp: 'BMP', t72: 'T-72', t80: 'T-80', shilka: 'Shilka', hind: 'Hind', vdv: 'Paratrooper', boss: 'command tank' };
/* the German and British crews of the heavy upgrades have voices of their own (voice/common16.js): fixed lines, no place names */
const HEAVY_KILL = { trenchC: ['Treffer! It is burning.', 'Direct hit. Next one, please.'], thC: ['Good hit. That one is finished.', 'Target destroyed. Reloading the bin.'], ceC: ['That cleared the road nicely.', 'Good Lord. Look at the state of that road.'] };
let LASTBY = null;
/* some places are roads themselves: "dismounts on the road on the southern road". Prefer a line that does not say it twice, or else say it once */
const roadOnce = L => { const k = L.filter(l => !/the road on the /.test(l)); return k.length ? k : L.map(l => l.replace(/(on )?the road on the /g, 'on the ')); };
const CHAT = {
  build(t) { tsay(t, pick(isSup(t) ? SUP_SAY.build[t.type] : [`In position ${placeName(t.x, t.y)}. Ready.`, `Set ${placeName(t.x, t.y)}, good fields of fire.`, `Dug in ${placeName(t.x, t.y)}.`]), { gap: 0, k: 'b' }); },
  engage(t, e) {
    if (t.engWave === G.wave) return; t.engWave = G.wave;
    const at = placeName(e.x, e.y), n = NAME1[e.type], k = t.type + (t.branch || '');
    const L = {
      trench: [`Contact front! ${cap(n)} ${at}!`, `Dismounts on the road ${at}, engaging!`, `We see them, ${at}. Rifles up!`],
      trenchA: [`Tank ${at}. Dragon away!`, `Tracking ${n} ${at}. Firing!`],
      trenchB: [`Sixty is talking. ${cap(n)} ${at}, keep them pinned!`, `Gun up! Hosing the road ${at}.`],
      arty: [`Fire mission, ${at}. Shot, over.`, `Adjusting onto the road ${at}. Fire for effect.`],
      artyA: [`Eight-inch, fire mission ${at}. Shot, over.`],
      artyB: [`Fire mission ${at}. Rippling now.`, `Steel Rain, launching on the grid ${at}.`],
      aa: e.air ? [`Rotary wing ${at}! Engaging!`, `Hind, low, ${at}. Guns guns guns!`] : [`No birds up. Turning the Vulcan on ground targets ${at}.`],
      aaA: [`Hind ${at}. Tone! Missile away!`, `Good lock on the Hind ${at}. Firing!`],
      aaB: [`Ziel erfasst! Target locked ${at}, firing.`, `Radar contact ${at}. Engaging.`],
      th: [`Tally ${n} ${at}. TOW away!`, `Tracking ${n} ${at}. Missile on the way.`],
      trenchC: ['Achtung, tanks. Milan away!', 'Target in the sight. Missile is flying.'],
      aaC: ['Hinds on the scope, long way out. Bird away!', 'Solid track. Launching.'],
      thC: ['Swingfire away. Steering it in.', 'They have no idea we are here. Firing.'],
      thA: [`Gunner, sabot, tank! ${cap(n)} ${at}. Fire!`, `Identified ${n} ${at}. On the way!`],
      thB: [`${cap(n)} ${at}, Bushmaster engaging!`, `Twenty-five mike-mike on ${n} ${at}.`],
    }[k], odd = xsovSee(t, e) || mtuSee(t, e);
    if (odd) { tsay(t, Array.isArray(odd) ? odd[0] : odd, { k: 'e', gap: 0 }); return; }
    if (L) tsay(t, pick(roadOnce(L)), { k: 'e', gap: 0 });
  },
  kill(e) {
    const by = e.by; e.by = null;
    if (by && by.strike) { by.strike.kills = (by.strike.kills || 0) + 1; if (by.strike.k === 'gazelle') gazelleKill(by.strike, e); return; }
    if (by && by.mine) { RADIO.say('sapper', pick([`Mine strike ${placeName(e.x, e.y)}! ${e.def.r <= 6 ? 'They have men down.' : cap(NAME1[e.type]) + ' is burning.'}`, `Boom! Mine got ${NAME1[e.type]} ${placeName(e.x, e.y)}.`]), { key: 'mine', gap: 8, pri: 0 }); return; }
    if (!by || !by.type) return;
    const at = placeName(e.x, e.y), s = SHORT[e.type];
    if (by.type === 'para') { if (e.arm >= 2) paraSay(by, `LAW hit! ${s} burning ${at}!`, { key: 'paraK', gap: 10, pri: 0 }); return; }
    if (e.para) { tsay(by, pick(['Got one under the canopy!', 'Hosing the parachutes!']), { k: 'pk', gap: 10 }); return; }
    if ((e.type === 'inf' || e.type === 'vdv') && Math.random() > .08) return;
    if ((e.type === 'brdm' || e.type === 'bmp' || e.type === 'btr70') && Math.random() > .45) return;
    const own = HEAVY_KILL[by.type + (by.branch || '')], L = own ? own : e.type === 'osa' ? [OSASAY.kill] : e.sub ? [SUBSAY.kill] : XSOV.kinds.includes(e.type) ? XSOV.say.kill : e.type === 'mtu' ? MTU.say.kill : e.type === 'hind' ? [`Splash one Hind! It went in ${at}.`, `Hind down! Hind down ${at}!`] :
      e.def.r <= 6 ? ['Got some of them. They are going to ground.', 'Dismounts down on the road.'] :
        [`Target! ${s} burning ${at}.`, `Good hit, ${s} is brewing up ${at}.`, `${s} destroyed ${at}. Looking for the next one.`, `Scratch one ${s}!`];
    tsay(by, pick(L), { k: 'k', gap: 8 });
  },
  soldierDown(t) { if (t.type === 'sf') { RADIO.say('GREEN LIGHT', pick(['Man down! Keep moving!', 'We lost one. Carry the device!']), { key: 'sfDown', gap: 6, pri: 1, col: '#c8e0a0' }); return; } if (t.type === 'para') paraSay(t, pick(t.call ? ['Crewman down!', 'Man down, man down!'] : ['Trooper down!', 'Man down, man down!']), { key: 'paraDown', gap: 12, pri: 0 }); else tsay(t, pick(['Man down! Medic!', 'We have a casualty!', 'Lost one, we are pulling him back!']), { k: 'd', gap: 14 }); },
  blocking(t, e) { if (e.arm >= 3 || e.type === 'shilka') tsay(t, pick([`Tank right on top of us ${placeName(e.x, e.y)}!`, `It is in our trench line! Get the Dragon on it!`]), { k: 'bl', gap: 18 }); },
  suppressed(t) { tsay(t, pick(isSup(t) ? SUP_SAY.pinned : ['Taking 125 mil fire! We are buttoned up!', 'Incoming main gun rounds! Heads down!', 'We are suppressed, cannot return fire!']), { k: 's', gap: 12, pri: 1, col: '#ff8a6a' }); },
  strikeDone(a) {
    const n = a.kills || 0;
    if (a.k === 'a10') RADIO.say('hog', n ? pick([`Off target. I count ${n} kill${n > 1 ? 's' : ''} on the road.`, `Hog One-One off. ${n} burning, coming round for home.`]) : pick(['Rounds on target, no confirmed kills. They are tough.', 'Off target. Hits seen, nothing burning yet.']), { key: 'a10bda' });
    else if (a.k === 'f111') RADIO.say('pig', n ? pick([`Bombs on target. ${n} destroyed, egressing low.`, `Good hits. ${n} confirmed kills.`]) : 'Bombs away, no good hits seen. Egressing.', { key: 'f111bda' });
  },
  // scout progress reports as the leading enemy passes landmarks
  marks0: [
    { name: 'wire', d: 70, lines: ['Lead elements are through the wire.', 'They have cut the border fence. Here they come.'] },
    { name: 'junction', pt: [800 * MS, 390 * MS], lines: ['They are at the junction. Both roads joining up.', 'Lead vehicles passing the junction.'] },
    { name: 'bridge', pt: [515 * MS, 557 * MS], lines: ['They are on the Fulda bridge!', 'Enemy crossing the Fulda bridge!'] },
    { name: 'burghaun', pt: [300 * MS, 380 * MS], lines: ['Lead elements passing Burghaun.', 'They are past the river, near Burghaun.'] },
    { name: 'frankfurt', pt: [250 * MS, 140 * MS], lines: ['They are on the Frankfurt road! Stop them!', 'Enemy approaching the Frankfurt road!'], cmd: true },
  ],
  marks: [],
  update() {
    if (!G.spawning && !G.enemies.length) return;
    G.passed = G.passed || {};
    for (const m of this.marks) {
      const key = G.wave + m.name; if (G.passed[key]) continue;
      const hit = G.enemies.find(e => e.alive && !e.air && (m.d ? e.d > m.d && e.d < m.d + 60 : dist(e.x, e.y, m.pt[0], m.pt[1]) < 40));
      if (hit) { G.passed[key] = true; const boss = hit.type === 'boss'; RADIO.say(m.cmd ? 'cmd' : 'scout', boss ? `Command tank ${placeName(hit.x, hit.y)}. Still coming.` : pick(m.lines), { pri: m.cmd ? 1 : 0, key: 'mark' + m.name, gap: 20 }); }
    }
  },
  waveClear() {
    const burning = G.wrecks.filter(w => w.t < 12).length;
    RADIO.say('scout', pick([burning > 1 ? `Road is clear. I count ${burning} burning hulks out there.` : burning ? 'Road is clear. I count one burning hulk out there.' : 'Road is clear. Nothing left out there.', BASE_PATHS === 2 ? 'Nothing moving on either road. For now.' : 'Nothing moving out there. For now.', 'Quiet out front. Dust settling.']), { pri: 1 });
    RADIO.say('cmd', pick([`Good work. Rearm and refit, next wave in ${plu(Math.ceil(G.countdown || 20), 'second')}.`, 'Hold what you have. Get ammunition forward.', 'Casualties to the rear. Next wave is forming up.', 'Outstanding work, all stations. Redistribute ammunition and report LACE.', 'Good shooting. Sitrep at niner-zero seconds, then stand to.']), { pri: 1 });
  },
};
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
