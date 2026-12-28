"""Too much sound at once on an iPad (James, 28 Dec: the sound stuttered, "like the too many sounds thing"). The real
game as an iPad: background beds that are silent must be unplugged (and heard again when wanted, on the right volume
slider), a pile of big blasts must stay under a limit on every part playing, not just the ones the old limit counted,
and when the sound clock falls behind the real one the limits must come down, then recover. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
UA = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
# watch every source that starts, and who is wired to whom, from outside the game
WATCH = r"""(()=>{ window.LIVE=new Set(); window.OUT=new Map();
 for(const C of [AudioBufferSourceNode,OscillatorNode]){ const st=C.prototype.start; C.prototype.start=function(...a){ LIVE.add(this); this.addEventListener('ended',()=>LIVE.delete(this)); return st.apply(this,a); }; }
 const P=AudioNode.prototype, cn=P.connect, dc=P.disconnect;
 P.connect=function(d,...a){ if(d instanceof AudioNode){ if(!OUT.has(this)) OUT.set(this,new Set()); OUT.get(this).add(d); } return cn.call(this,d,...a); };
 P.disconnect=function(...a){ if(a[0] instanceof AudioNode) OUT.get(this)?.delete(a[0]); else OUT.delete(this); return dc.apply(this,a); };
 })()"""
JS = r"""async()=>{ const sleep=ms=>new Promise(r=>setTimeout(r,ms)), F=[];
 for(let i=0;i<150&&SFX.state!==2;i++) await sleep(100);
 window.requestAnimationFrame=()=>0; await sleep(200);
 for(const m of [MUSIC,SYNTHW,BATTLE,MIDWINTER]) m.stop(); AU.on=true;
 if(!AU.LITE) F.push('the page does not take itself for an iPad');
 const heard=n=>{ const seen=new Set(), q=[n]; while(q.length){ const x=q.pop(); if(x===AU.ctx.destination) return true; if(seen.has(x)) continue; seen.add(x); for(const d of OUT.get(x)||[]) q.push(d); } return false; };
 // ---- silent beds: a paused battle, so nothing is moving and nothing is wanted ----
 loadLevel(1,11); newGame(); SCREEN='play'; G.paused=true;
 for(let i=0;i<85;i++){ AU.loopTick(.11); await sleep(100); }
 const beds=[...Object.entries(AU.loops),...Object.entries(AU.beds)].filter(([k])=>k!=='wind');
 if(beds.length<10) F.push(`only ${beds.length} background beds were made: this check is not testing them`);
 const on=beds.filter(([,b])=>heard(b.p)).map(([k])=>k);
 if(on.length) F.push(`${on.length} of ${beds.length} silent background beds still being mixed: ${on.join(' ')}`);
 // ---- wanted again: heard, and on the animals' slider for the frogs ----
 if(window.gc) gc();
 for(const [name,B,tick] of [['track',AU.loops.track,t=>AU.setLoop(AU.loops.track,.4,0,t)],['frogs',AU.beds.frogs,t=>AU.bedSet(AU.beds.frogs,.4,0,t,.1)]]){
  if(!B){ F.push('no bed called '+name); continue; }
  const an=AU.ctx.createAnalyser(); an.fftSize=2048; B.p.connect(an); const d=new Float32Array(2048); let pk=0;
  for(let i=0;i<15;i++){ tick(AU.ctx.currentTime); await sleep(100); an.getFloatTimeDomainData(d); for(const v of d) pk=Math.max(pk,Math.abs(v)); }
  if(!heard(B.p)||pk<.005) F.push(`${name} stays silent when it is wanted again (peak ${pk.toFixed(4)})`);
  const to=[...(OUT.get(B.p)||[])]; if(name==='frogs'&&(!to.includes(AU.gAnimal)||to.includes(AU.gFx))) F.push('the frogs are not on the animals volume'); }
 // ---- a pile of big blasts: count what really plays ----
 const pile=async when=>{ AU.setOn(true); const base=LIVE.size, X=wX(LW/2), Y=wY(LH/2); let top=0;
  for(let i=0;i<60;i++){ AU.last={}; [()=>AU.howitzer(X,true),()=>AU.explosion(X,3,Y,'cookoff'),()=>AU.tankgun(X,Y),()=>AU.radio(40,i),()=>AU.big16(X,true)][i%5](); top=Math.max(top,LIVE.size-base); if(i%6===5) await sleep(60); }
  if(top>60) F.push(`${top} sound parts at once${when}`); if(top<20) F.push(`only ${top} sound parts at once${when}: big blasts are being lost`); return top; };
 const top=await pile('');
 /* the same after the sound has been built afresh (AirPods taken out, 05p_revive.js) */
 if(AU.rebuild){ AU.rebuild(); await sleep(300); LIVE.clear(); await pile(' after a rebuild'); }
 // ---- the sound clock against the real one ----
 if(AU.keepUp){ const real=AU.ctx; let ct=100, now=1e6; AU.ctx={state:'running',get currentTime(){return ct;}}; AU.rev=null; AU.pace=null; AU.strain=0;
  const run=(secs,rate)=>{ for(let i=0;i<secs*2;i++){ now+=500; ct+=.5*rate; AU.keepUp(now,false); } };
  run(30,1); if(AU.strain) F.push('the sound was held back with nothing wrong');
  run(5,.9); if(AU.strain!==1) F.push(`sound losing a tenth of its time was not held back (${AU.strain})`);
  now+=60000; AU.keepUp(now,false); if(AU.strain!==1) F.push('a minute away from the game was taken for lost sound');
  run(140,1); if(AU.strain) F.push('the sound stayed held back after it had caught up');
  AU.ctx=real; } else F.push('nothing watches whether the sound is keeping up');
 return {F, top, beds:beds.length}; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'])
        c = await b.new_context(viewport={'width': 1376, 'height': 1032}, user_agent=UA, has_touch=True); pg = await c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(WATCH)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        await pg.evaluate('AU.init()')
        r = await pg.evaluate(JS); await b.close()
    F = r['F'] + ['page error: ' + e for e in errs]
    print(f"{r['beds']} background beds, at most {r['top']} sound parts at once")
    for f in F: print('  ' + f)
    print('FAIL' if F else 'PASS')
asyncio.run(main())
