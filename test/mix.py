from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(500)
        r = await pg.evaluate("""async()=>{
          const SR=44100, D=8, off=new OfflineAudioContext(2,SR*D,SR);
          window.AudioContext=function(){return off;}; AU.ctx=null; AU.init(); AU.weather(1,1);
          const fns=[()=>AU.vulcan(rand(0,1280)),()=>AU.mg(rand(0,1280)),()=>AU.rifle(rand(0,1280)),()=>AU.explosion(rand(0,1280),rand(.5,3)),()=>AU.howitzer(rand(0,1280),Math.random()<.5),()=>AU.tankgun(rand(0,1280)),()=>AU.rocket(rand(0,1280)),()=>AU.missile(rand(0,1280)),()=>AU.autocannon(rand(0,1280)),()=>AU.radio(60,3)];
          for(let t=.1;t<D-.5;t+=.05){ off.suspend(t).then(()=>{ for(let k=0;k<3;k++) pick(fns)(); if(Math.random()<.02) AU.brrrt(600); if(Math.random()<.02) AU.thunder(300); off.resume(); }); }
          const buf=await off.startRendering(); let peak=0,clip=0,sum=0; const n=buf.length;
          for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch); for(let i=0;i<n;i++){const a=Math.abs(d[i]); if(a>peak)peak=a; if(a>.99)clip++; sum+=d[i]*d[i];}}
          return {peak, clip, rms: Math.sqrt(sum/(2*n)), maxActive: AU.active};
        }""")
        print(r, errs)
        await b.close()
asyncio.run(main())
