"""Forced scenarios for code no other test reached (found by the coverage run), each with the game rules from
test/invariants.js checked while it runs. Prints one line per scenario and PASS/FAIL."""
import asyncio, json
from playwright.async_api import async_playwright
INV = open('/home/claude/fg/test/invariants.js').read()
SETUP = lambda li: f"""(()=>{{ loadLevel({li}, 5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); UNL.feat.delete('fow'); G.wx='clear';
  for (let i=0;i<30;i++) update(1/30); return 1; }})()"""
RUN = lambda secs: f"for (let i=0;i<30*{secs};i++){{ G.lives=99; G.wx='clear'; update(1/30); }}"
CASES = {
 # selling a built and upgraded position: refund, slot freed, nothing left pointing at it
 'sell': (4, """const t=build(0,'th'); upgrade(t); upgrade(t); const s0=G.supply; sell(t); const refund=Math.round(G.supply-s0); const freed=!G.towers.includes(t) && build(0,'trench');
   """ + RUN(5) + """ return { refund, freed: !!freed, ok: !G.towers.includes(t) };"""),
 # every call-in upgrade from the menu, then each call-in used once
 'upgradeAbil': (20, """const out={}; for (const id of Object.keys(G.abil)) { if (!has('abil', id)) continue; const l0=G.abilLv[id]; for (let k=0;k<4;k++) upgradeAbil(id); out[id]=[l0, G.abilLv[id]]; }
   startWave(); """ + RUN(20) + """ const P=PATHS[0], q=pathAt(P, P.len*.4); for (const id of Object.keys(G.abil)) { G.abil[id]=0; try { cast(id, q.x, q.y); } catch(e) { out[id+'_ERR']=String(e).slice(0,80); } }
   """ + RUN(40) + """ return out;"""),
 # the Soviet engineers' pontoon bridge: an engineer works at the site until it opens, then traffic uses it
 'bridge': (14, """if (!G.bsite) { outer: for (let li=6; li<30; li++) for (let s=5;s<9;s++){ loadLevel(li, s); if (!RIVERP) continue; newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.lives=99; G.supply=1e5; UNL=unlockedAt(LAST); G.bsite = findBridgeSite(); if (G.bsite) { Object.assign(G.bsite,{prog:0,done:false,idx:-1}); break outer; } } }
   const S=G.bsite; if (!S) return { skipped: 'no river site on this map' };
   startWave(); G.spawns=[]; const e=spawnEnemy('eng', S.path, S.s1-4); e.hp=e.max=1e6; """ + RUN(30) + """
   const opened=S.done; let used=0; for (let i=0;i<12;i++){ const v=spawnEnemy('bmp', S.path, 0); if (v.path===S.idx) used++; } """ + RUN(40) + """
   return { opened, prog: +S.prog.toFixed(2), used, newPathLen: opened ? Math.round(PATHS[S.idx].len) : 0 };"""),
 # Green Light: the atomic demolition team drops, plants, hides and is lifted out by the Little Bird
 'greenlight': (22, """startWave(); G.spawns=[]; const P=PATHS[0], q=pathAt(P, P.len*.45); G.abil.mines=0; G.abilLv.mines=3; const ok=castSADM(q.x, q.y);
   const seen={}; for (let i=0;i<30*240;i++){ G.lives=99; G.wx='clear'; update(1/30); if (G.sf) seen[G.sf.ph]=1; for (const a of G.air) if (a.k==='mh6') seen['mh6:'+a.st]=1; if (G.sadmDone && !G.sf && !G.air.some(a=>a.k==='mh6')) break; }
   return { cast: ok, phases: Object.keys(seen).sort().join(' '), done: !!G.sadmDone };"""),
 # spoken-radio setting cycles Off, Key calls, All radio and is remembered
 'voiceSetting': (1, """const m=[]; for (let i=0;i<3;i++){ TTS.cycle(); m.push(TTS.mode, localStorage.getItem('fuldagap86_voice')); } TTS.set(false); m.push(TTS.mode); TTS.set(true); m.push(TTS.mode); return { modes: m.join(',') };"""),
 # info cards for the newer units and ships render without errors
 'cards': (28, """startWave(); """ + RUN(60) + """ const out={}; try { out.how = G.how ? !!howCard(G.how) : 'no howitzer'; } catch(e) { out.howErr=String(e).slice(0,80); }
   for (const S of G.ships||[]) try { out['ship_'+S.k] = !!shipCard(S); } catch(e) { out.shipErr=String(e).slice(0,80); }
   for (const j of G.jeeps||[]) try { out.jeep = !!jeepCard(j); } catch(e) { out.jeepErr=String(e).slice(0,80); }
   const fake=[{k:'cf18',id:'cf18',fired:0,kills:2},{k:'gazelle',id:'gazelle',st:'hover',hot:3,kills:1,wire:true},{k:'apache',st:'hover',dur:9,kills:0},{k:'mh6'},{k:'uh60'}];
   for (const a of fake) try { out['air_'+a.k] = !!airCard(a); } catch(e) { out['air_'+a.k+'_err']=String(e).slice(0,80); } return out;"""),
 # ASAT that misses twice: a retry, then the last window closes and the satellite stays up
 'asatMiss': (24, """ASAT.hit=0; ASAT.chance=1; G.asat=null; startWave(); for (let i=0;i<30*400;i++){ G.lives=99; update(1/30); if (G.asat && G.asat.st==='wait' && G.asat.t>5) G.asat.t=2; if (G.asat && G.asat.st==='done') break; }
   ASAT.hit=.8; ASAT.chance=.7; return { st: G.asat && G.asat.st, tries: G.asat && G.asat.tries, dead: G.asat && G.asat.dead };"""),
 # final protective fire by a paratroop squad, with ships on station
 'fpfPara': (26, """startWave(); G.wave=3; G.spawns=[]; const P=PATHS[0], q=pathAt(P, P.len*.5); G.abil.para=0; cast('para', q.x, q.y); """ + RUN(25) + """
   const sq=G.squads.find(s=>s.landed && !s.gone); if (!sq) return { skipped:'no squad landed' };
   sq.soldiers.forEach((s,i)=>{ if (s.alive) { if (i % 2) killSoldier(s); else s.hp = 1e5; } }); ['t72','t72','t80','bmp','bmp','btr70','inf','inf','inf'].forEach((k,i)=>{ const e=spawnEnemy(k,0,0); let bd=1e9,dd=0; for (let d=0; d<P.len; d+=10){ const p=pathAt(P,d), x=Math.hypot(p.x-sq.rx,p.y-sq.ry); if (x<bd){bd=x;dd=d;} } e.d=dd-40+i*10; });
   G.fpfT=0; """ + RUN(30) + """ return { called: !!sq.fpfUsed, strikeOver: !G.fpf, squadGone: !G.squads.includes(sq) || sq.soldiers.every(s=>!s.alive) };"""),
 # endless mode: start it, play a while, and draw the scores table
 'endless': (0, """startEndless(); """ + RUN(60) + """ SCREEN='select'; UI.sp='endless'; try { draw(); } catch(e) { return { err: String(e).slice(0,100) }; } SCREEN='play'; UI.sp=null; return { wave: G.wave, endless: !!ENDLESS };"""),
}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        await pg.evaluate("()=>{ window.requestAnimationFrame=()=>0; }")
        await pg.evaluate("(s)=>__TD.ev(s)", INV)
        bad = 0
        for name, (li, body) in CASES.items():
            n0 = len(errs)
            await pg.evaluate("(s)=>__TD.ev(s)", SETUP(li)); await pg.evaluate("(s)=>__TD.ev(s)", INV)
            try: r = await pg.evaluate("(s)=>__TD.ev(s)", "JSON.stringify((()=>{ " + body + " })())")
            except Exception as ex: r = 'EXC ' + str(ex)[:200]; bad += 1
            inv = json.loads(await pg.evaluate("()=>JSON.stringify(window.__INV)"))
            if inv or len(errs) > n0: bad += 1
            print(f'{name:13} {r}  rules broken: {list(inv.keys()) or "none"}  errors: {errs[n0:n0 + 2] or "none"}', flush=True)
        print('PASS' if not bad else 'FAIL'); await b.close()
asyncio.run(main())
