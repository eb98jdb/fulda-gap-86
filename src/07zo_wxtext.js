// ======================= weather reports that only mention aircraft you actually have =======================
// James, 3 Dec: the met report talked about bombing in missions with no air support. The MET radio call, the
// field manual weather note, the weather tooltip and the wave panel forecast are now built from what is on call.
function wxAir() {
  const dz = G && G.towers && G.towers.some(t => t.type === 'dz' && !t.lifted);
  return {
    a10: has('abil', 'a10') || !!(G && G.opa && !G.opa.dead) || !!dz,   /* OP Alpha's and the DZ's air controllers can call A-10s */
    bomb: has('abil', 'f111') || feat('arclight') || feat('stealth'),
    c130: has('abil', 'para') || feat('spectre'),
    heli: has('abil', 'apache') || has('abil', 'chinook') || feat('huey') || feat('gazelle'),
    sting: has('branches', 'aaA') || feat('stingerCall'),
    hind: has('enemies', 'hind'),
  };
}
const andList = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// what this weather grounds, among the aircraft on call: [radio names, tooltip names]
function wxGrounded(k, A) {
  const W = WX[k], r = [], t = [];
  if (!W.a10 && A.a10) { r.push('Hogs'); t.push('A-10s'); }
  if (!W.a10 && has('abil', 'f104')) t.push('F-104s');
  if (!W.para && A.c130) { r.push('C-130s'); t.push('C-130s'); }
  if (!W.para && A.heli) { r.push('our helicopters'); t.push('helicopters'); }
  return [r, t];
}
function wxMet(k) {
  const A = wxAir(), [gr] = wxGrounded(k, A), any = A.a10 || A.bomb || A.c130 || A.heli, G2 = gr.length ? ` ${andList(gr).replace(/^./, c => c.toUpperCase())} grounded.` : '';
  switch (k) {
    case 'clear': return 'Skies clearing over the valley.' + (any ? ' Good flying weather, all aircraft cleared.' : ' Good visibility for our gunners.');
    case 'overcast': return 'Solid overcast at two thousand feet.' + (A.bomb ? ' Bombing a little less accurate.' : A.c130 ? ' Parachute drops will scatter a little.' : ' Light is flat, but visibility is fine on the ground.');
    case 'rain': return 'Steady rain moving in. Ground going soft, expect their armour to slow.' + (A.bomb ? ' Bombs will fall wide.' : '');
    case 'fog': return 'Valley fog. Visibility under four hundred metres.' + (A.a10 ? ' Hogs cannot see targets, they are grounded.' : ' Our gunners will not see far.') + (A.bomb ? ' Aardvarks bomb on radar, no change for them.' : '');
    case 'snow': return 'Snow falling across the sector. Roads icing up, their armour will be slower.';
    case 'blizzard': return 'Blizzard. Visibility near zero.' + G2 + ' Their armour will crawl.';
    case 'storm': return 'Thunderstorm cell over the gap.' + G2 + (A.bomb ? ' Aardvarks will fly but expect wide bombing.' : ' Ground going to mud.');
    case 'night': return 'Darkness falling over the valley.' + (A.a10 ? ' Hogs are day-only, they are grounded until first light.' : ' Our positions will not see far.');
  }
  return WX[k] ? WX[k].met : '';
}
// the tooltip effects list: drop lines about aircraft you do not have, and rebuild the GROUNDED line
function wxEff(k) {
  const A = wxAir(), [, gt] = wxGrounded(k, A), W = WX[k]; if (!W) return [];
  const out = [];
  for (const l of W.eff) {
    if (/GROUNDED/.test(l)) { if (gt.length) out.push(andList(gt) + ' GROUNDED'); continue; }
    if (/F-111/.test(l) && !A.bomb) continue;
    if (/Paratroopers/.test(l) && !A.c130) continue;
    if (/Stinger/.test(l) && !A.sting) continue;
    if (/Hinds/.test(l) && !A.hind) continue;
    if (/All call-ins available/.test(l)) { out.push(any0(A) ? 'No penalties. All aircraft can fly.' : 'No penalties.'); continue; }
    out.push(l);
  }
  return out.length ? out : ['No effect on what you have on call.'];
}
const any0 = A => A.a10 || A.bomb || A.c130 || A.heli;
// the field manual weather notes, the same way
const WX_HINT = {
  rain: A => 'Rain shortens tower range' + (A.bomb ? ', scatters bombs' : '') + ' and slows enemy vehicles in the mud.',
  fog: A => 'Fog cuts tower range by a fifth.' + (A.a10 ? ' It grounds the A-10' + (A.bomb ? ': use the F-111, which bombs by radar.' : '.') : ' Your positions will see enemies late.'),
  storm: A => { const [, t] = wxGrounded('storm', A); return (t.length ? `Storms ground the ${andList(t)}. ` : '') + 'Lightning can set the woods on fire, and mud slows their vehicles.'; },
  blizzard: A => { const [, t] = wxGrounded('blizzard', A); return (t.length ? `Blizzards ground the ${andList(t)}, and cut` : 'Blizzards cut') + ' visibility badly. Lean on artillery' + (has('abil', 'mines') ? ' and mines.' : '.'); },
};
for (const k in WX_HINT) { const base = HINT_TXT[k]; if (base) HINT_TXT[k] = () => [base[0], WX_HINT[k](wxAir())]; }
