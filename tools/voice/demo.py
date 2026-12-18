# Build a stand-alone listening page for the radio voice pilot: one mission's traffic in order,
# recorded voices through the radio chain, with dry and browser-voice versions to compare.
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', 'test'))   # for fgpaths
from fgpaths import ROOT, CHROME
import json, sys, html
cap = json.load(open(sys.argv[1])); seed = sys.argv[2]; out = sys.argv[3]
R = cap[seed]
lines = []
for c in R['lines']:
    urg = c['stress'] >= 2
    lines.append({'from': 'cmd' if c['src'] == 'cmd' else c['from'], 'who': c['from'], 'text': c['lines'][0 if urg else 1], 'stress': c['stress']})
vox = open(f'{ROOT}/src/07pa_vox.js').read(); data = open(f'{ROOT}/src/07pb_voxdata.js').read()
page = r'''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fulda Gap '86 — radio voice pilot</title>
<style>
body{margin:0;background:#11140f;color:#cfd8c0;font:15px/1.45 ui-monospace,Menlo,Consolas,monospace}
main{max-width:860px;margin:0 auto;padding:22px 18px 60px}
h1{font-size:20px;color:#ffd84a;margin:0 0 4px;letter-spacing:.04em}
p.sub{margin:0 0 16px;color:#9aa58a}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 14px;position:sticky;top:0;background:#11140f;padding:8px 0;z-index:2}
button{font:inherit;background:#26301f;color:#e6f0d0;border:1px solid #4d5e3a;border-radius:6px;padding:7px 12px;cursor:pointer}
button:hover{background:#33402a} button.on{background:#5a6b2c;border-color:#a8c060;color:#fff}
.seg{display:inline-flex;border:1px solid #4d5e3a;border-radius:6px;overflow:hidden}.seg button{border:0;border-radius:0}
ol{list-style:none;padding:0;margin:0}
li{display:grid;grid-template-columns:150px 1fr;gap:10px;padding:7px 10px;border-radius:6px;cursor:pointer;border-left:3px solid transparent}
li:hover{background:#1b2116} li.now{background:#232c1b;border-left-color:#ffd84a}
li .who{color:#a8e070;font-weight:600} li.cmd .who{color:#ffd84a} li.miss .who::after{content:" · browser";color:#c08060;font-weight:400}
li .t{color:#dbe4cc} .note{margin-top:20px;color:#8b9579;font-size:13px}
</style></head><body><main>
<h1>RADIO VOICE PILOT — MISSION 1, POINT ALPHA</h1>
<p class="sub">Every radio call from one bot play-through of mission 1, in order. Pre-recorded neural voices, a different voice per callsign, through a simulated radio set.</p>
<div class="bar"><button id="play">▶ Play the mission</button><button id="stop">■ Stop</button>
<span class="seg"><button data-m="radio" class="on">Radio set</button><button data-m="dry">Dry voice</button><button data-m="web">Browser voice (current game)</button></span>
<span id="stat"></span></div>
<ol id="L"></ol>
<p class="note">Click any line to hear it on its own. Lines marked “browser” are not in the pilot bank and fall back to the device voice, as they would in the game.<br>
Voices: Kokoro-82M (Apache-2.0), rendered offline to 16 kHz MP3. Bank: __N__ clips, __KB__ KB.</p>
</main><script>
const rand=(a,b)=>a+Math.random()*(b-a); const PLACES=__PLACES__.map(n=>[n,0,0]);
const AU={ctx:null,on:true,chan:null,vol:{radio:1},
 init(){ if(this.ctx) return; const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)(); this.gRadio=c.createGain(); this.gRadio.connect(c.destination);
   const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; this.white=b; },
 click(f,g,dl){ const c=this.ctx,t=c.currentTime+(dl||0),s=c.createBufferSource(),bp=c.createBiquadFilter(),G=c.createGain(); s.buffer=this.white; bp.type='bandpass'; bp.frequency.value=f; bp.Q.value=1; G.gain.setValueAtTime(g,t); G.gain.exponentialRampToValueAtTime(.0001,t+.09); s.connect(bp); bp.connect(G); G.connect(this.gRadio); s.start(t,Math.random()); s.stop(t+.12); },
 chanOpen(st=0){ if(MODE!=='radio') return; this.chanClose(true); const c=this.ctx,t=c.currentTime,s=c.createBufferSource(); s.buffer=this.white; s.loop=true; const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1900; bp.Q.value=.55; const g=c.createGain(); g.gain.value=0; s.connect(bp); bp.connect(g); g.connect(this.gRadio); g.gain.setTargetAtTime(.035+.012*st,t,.02); s.start(t,Math.random()); this.click(2400,.12);
   const pops=setInterval(()=>this.click(rand(1200,3200),rand(.02,.06)),rand(120,320)); this.chan={s,g,pops}; },
 chanClose(q){ const C=this.chan; if(!C) return; this.chan=null; clearInterval(C.pops); const t=this.ctx.currentTime; C.g.gain.setTargetAtTime(0,t,.03); C.s.stop(t+.2); if(!q){ this.click(2000,.18,.02); } } };
__VOX__
__DATA__
const LINES=__LINES__; let MODE='radio', idx=-1, timer=0, run=false;
const dryRig=VOX.rig.bind(VOX); VOX.rig=function(st){ if(MODE==='radio') return dryRig(st); const c=AU.ctx,inp=c.createGain(),wob=c.createOscillator(); inp.gain.value=.5; inp.connect(AU.gRadio); wob.start(); return {inp,wob}; };
const ul=document.getElementById('L');
LINES.forEach((l,i)=>{ const li=document.createElement('li'); li.className=(l.from==='cmd'?'cmd':''); li.innerHTML=`<span class="who">${l.who}</span><span class="t">${l.text.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span>`; li.onclick=()=>{ stopAll(); playOne(i,false); }; ul.appendChild(li); l.el=li; });
function web(l,done){ const S=speechSynthesis; S.cancel(); const u=new SpeechSynthesisUtterance(l.text); const V=S.getVoices().filter(v=>/^en[-_]/i.test(v.lang)); if(V.length){ let h=0; for(const ch of l.who) h=(h*31+ch.charCodeAt(0))|0; u.voice=V[Math.abs(h)%V.length]; u.pitch=.75+(Math.abs(h)%9)*.06; } u.rate=l.stress>=2?1.3:l.stress?1.2:1.12; u.onend=u.onerror=done; S.speak(u); }
function playOne(i,chain){ AU.init(); if(AU.ctx.state!=='running') AU.ctx.resume(); idx=i; const l=LINES[i]; document.querySelectorAll('li.now').forEach(e=>e.classList.remove('now')); l.el.classList.add('now'); l.el.scrollIntoView({block:'nearest',behavior:'smooth'});
  const next=()=>{ if(chain&&run&&i+1<LINES.length) timer=setTimeout(()=>playOne(i+1,true),500); };
  if(MODE==='web'){ web(l,next); return; }
  if(VOX.speak(l.text,{from:l.from,stress:l.stress,urgent:true})) { const w=()=>{ if(!VOX.busy()) next(); else timer=setTimeout(w,120); }; timer=setTimeout(w,400); }
  else { l.el.classList.add('miss'); web(l,next); } }
function stopAll(){ run=false; clearTimeout(timer); try{speechSynthesis.cancel();}catch(e){} if(AU.ctx) VOX.stop(); }
document.getElementById('play').onclick=()=>{ stopAll(); run=true; playOne(idx>=0&&idx<LINES.length-1?idx:0,true); };
document.getElementById('stop').onclick=stopAll;
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{ document.querySelectorAll('.seg button').forEach(x=>x.classList.toggle('on',x===b)); MODE=b.dataset.m; });
const miss=LINES.filter(l=>{ const v=VOX.voiceFor(l.from); return !(v&&VOX.plan(l.text,v)); }); miss.forEach(l=>l.el.classList.add('miss'));
document.getElementById('stat').textContent=`${LINES.length-miss.length} of ${LINES.length} lines recorded`;
</script></body></html>'''
n = data.count('":"'); page = page.replace('__VOX__', vox).replace('__DATA__', data).replace('__LINES__', json.dumps(lines, ensure_ascii=False)).replace('__PLACES__', json.dumps(R['places'], ensure_ascii=False)).replace('__N__', str(n)).replace('__KB__', str(len(data) // 1024))
open(out, 'w').write(page); print('demo', out, len(page), 'lines', len(lines))
