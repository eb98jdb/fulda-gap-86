"""The sound mix (28 Dec mix fix): each sound is played beside the listener in the real game, with the background
beds silenced, and its energy measured. Holds the balance the 28 Dec sound review asked for: a building coming down is
no louder than the huge explosion, a cow close by is quieter than a tank gun, the tank gun is not far under an
ordinary shell landing, the battleship's guns stay the loudest without towering over everything, and (28 Dec
additions) the HAWK and Lance launches stay under an 8-inch gun and a crushed car under a tank gun. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, math
from playwright.async_api import async_playwright
JS = r"""async()=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<80&&SFX.state!==2;i++) await sleep(100);
 SCREEN='play'; await sleep(1500);   /* the menu music stops */
 /* then no more frames: they draw random numbers too, so the takes picked, and the levels, changed from run to run by up to 1.5 dB (28 Dec) */
 window.requestAnimationFrame=()=>0; await sleep(200);
 AU.room=()=>true; AU.sdelay=()=>0; AU.MAXV=999;
 for(const k of ['loopTick','extraTick','sceneTick','menuTick']) AU[k]=()=>{};
 const X=wX(LW/2), Y=wY(LH/2), SR=44100, AC=window.AudioContext;
 /* the takes are picked at random: a fixed seed makes every run the same */
 let seed=1; Math.random=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
 /* each take rendered offline, so a busy machine cannot change the result */
 async function meas(fn,secs){ const off=new OfflineAudioContext(2,Math.round(SR*secs),SR); window.AudioContext=function(){return off;};
   AU.ctx=null; AU.loops=null; AU.beds=null; AU.init(); window.AudioContext=AC; AU.last={}; AU.active=0;
   off.suspend(.05).then(()=>{ fn(); off.resume(); });
   const buf=await off.startRendering(); let s=0,pk=0; for(let ch=0;ch<2;ch++){ const d=buf.getChannelData(ch); for(let i=0;i<d.length;i++){ s+=d[i]*d[i]; const a=Math.abs(d[i]); if(a>pk)pk=a; } }
   return [s/SR/2,pk]; }
 /* the same with nothing played: the floor every take is measured above */
 const T={ tank:[()=>AU.tankgun(X,Y),2], exp:[()=>AU.explosion(X,1,Y),3], huge:[()=>AU.explosion(X,3,Y),4], collapse:[()=>AU.collapse(X,1),5], b16:[()=>AU.big16(X,true),4], cow:[()=>AU.animal('cow',X),2.5],
  mk45:[()=>AU.mk45(X),3], dragon:[()=>AU.missile(X,'dragon'),2], milan:[()=>AU.missile(X,'milan'),3], p15:[()=>AU.p15(X),4], tlam:[()=>AU.tlam(X),4], how5:[()=>AU.howitzer(X,false),3],
  how8:[()=>AU.howitzer(X,true),3], lance:[()=>AU.lanceLaunch(X),3], hawk:[()=>AU.hawkLaunch(X),3], crush:[()=>AU.crush(X),2.5], fuelup:[()=>AU.fuelUp(X,Y),4],
  tosB:[()=>AU.tosBlast(X),4], tosL:[()=>AU.tosLaunch(X),3], drozd:[()=>AU.drozd(X),2], m203:[()=>AU.m203(X),2], moskit:[()=>AU.moskit(X),4], moskitHit:[()=>AU.moskitHit(X),4], shilka:[()=>AU.gunBurst(X,'shilka',.42,{low:true,gain:.8}),2], yakb:[()=>AU.gunBurst(X,'yakb',.45,{gain:.9}),2], gsh30:[()=>AU.gunBurst(X,'gsh30',.5,{low:true}),2], kpvt:[()=>AU.gunBurst(X,'kpvt',.3,{low:true,gain:.55}),2], cannon:[()=>AU.autocannon(X),2], lunCrash:[()=>AU.lunCrash(X),5], shipGroan:[()=>AU.shipGroan(X),6], tow:[()=>AU.missile(X,'tow'),3], aam:[()=>AU.missile(X,'aam'),3] };
 const out={};
 for(const [k,[fn,secs]] of Object.entries(T)){ const [e0]=await meas(()=>{},secs); let e=0,pk=0; seed=7; const N=8; for(let i=0;i<N;i++){ const m=await meas(fn,secs); e+=Math.max(1e-12,m[0]-e0)/N; pk=Math.max(pk,m[1]); } out[k]={e:10*Math.log10(e), pk:20*Math.log10(pk)}; }
 return out; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        await pg.mouse.click(640, 536); await pg.wait_for_timeout(800)
        r = await pg.evaluate(JS); await b.close()
    for k, v in r.items(): print(f'{k:9s} energy {v["e"]:6.1f} dB  peak {v["pk"]:6.1f} dB')
    F = []
    if r['collapse']['e'] > r['huge']['e'] + 2: F.append('a building collapse is louder than the huge explosion')
    if r['cow']['e'] > r['tank']['e'] - 1: F.append('a cow is as loud as a tank gun')
    if r['tank']['e'] < r['exp']['e'] - 3: F.append('the tank gun is more than 3 dB under an ordinary explosion')
    # the battleship's two takes are fixed and the render is offline, so its level is the same every run (-12.8 dB;
    # -10.6 before the fix, when it sat 3 dB from clipping in the real game)
    # the ten additions (28 Dec): the heavy test units' rockets stay under the 8-inch guns; a crushed car under a tank gun
    if max(r['lance']['e'], r['hawk']['e']) > r['how8']['e'] - 3: F.append('a HAWK or Lance launch is as loud as an 8-inch gun')
    if r['crush']['e'] > r['tank']['e'] - 6: F.append('a crushed car is nearly as loud as a tank gun')
    # the support units (28 Dec): burning fuel fills out an explosion, it does not drown it
    if r['fuelup']['e'] > r['huge']['e'] - 3: F.append('burning fuel is nearly as loud as the huge explosion')
    # the Soviet experimental units (30 Dec): a fuel-air blast is no weaker than a shell, a launch no louder than its blast, and small launchers are heard but sit under a tank gun
    if not r['exp']['e'] - 1 <= r['tosB']['e'] <= r['huge']['e'] + 1: F.append('the TOS-1 blast is not between a shell and the huge explosion')
    if r['tosL']['e'] > r['tosB']['e'] - 2: F.append('the TOS-1 launch is as loud as its blast')
    for k in ('drozd', 'm203'):
        if not r['tank']['e'] - 22 <= r[k]['e'] <= r['tank']['e'] - 5: F.append(k + ' is lost, or as loud as a tank gun')
    if r['aam']['e'] < r['tow']['e'] - 8: F.append('an air-to-air missile is far quieter than a TOW')
    # the destroyer's 5-inch, and missiles with sounds of their own (30 Dec)
    if abs(r['mk45']['e'] - r['how5']['e']) > 3: F.append('the 5-inch gun is not about as loud as the howitzer it replaced')
    for k in ('dragon', 'milan'):
        if not r['tank']['e'] - 22 <= r[k]['e'] <= r['tank']['e'] - 3: F.append(k + ' is lost, or as loud as a tank gun')
    for k in ('p15', 'tlam'):
        if not r['tank']['e'] - 10 <= r[k]['e'] <= r['huge']['e']: F.append(k + ' launch is out of balance')
    # fast guns (30 Dec): a burst is louder than one cannon shot and quieter than a tank gun
    for k in ('shilka', 'yakb', 'gsh30', 'kpvt'):
        if not r['cannon']['e'] + 2 <= r[k]['e'] <= r['tank']['e'] - 4: F.append(k + ' is lost, or as loud as a tank gun')
    # the Lun (30 Dec): its missile leaves louder than a TOW, lands harder than a shell, and neither drowns the huge explosion
    if not r['tow']['e'] + 3 <= r['moskit']['e'] <= r['huge']['e'] - 2: F.append('a Moskit launch is not between a TOW and the huge explosion')
    if not r['exp']['e'] <= r['moskitHit']['e'] <= r['huge']['e'] + 1: F.append('a Moskit landing is not between a shell and the huge explosion')
    if r['shipGroan']['e'] > r['collapse']['e'] or r['shipGroan']['e'] < -45: F.append('a hull giving way is louder than a falling building, or cannot be heard')
    if r['lunCrash']['e'] > r['huge']['e'] + 2: F.append('the Lun going into the sea is louder than the huge explosion')
    if r['b16']['e'] > -11.8: F.append('the battleship guns are louder than -11.8 dB')
    if r['b16']['e'] < max(v['e'] for k, v in r.items() if k != 'b16') - 1: F.append('the battleship guns are no longer the loudest sound')
    F += ['page error: ' + e for e in errs]
    for f in F: print('  ' + f)
    print('FAIL' if F else 'PASS')
asyncio.run(main())
