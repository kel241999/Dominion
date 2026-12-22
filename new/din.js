/* ==== din.js ==== The noise of a battlefield, built from numbers at start-up: rifles, guns, shells near and far, engines,
   rotors and weather. Each sound comes from its own place and dulls with distance. */
(function(D){'use strict';
const C=D.clamp,TAU=Math.PI*2,A=D.audio,N={bufs:{},voices:0,loops:null};D.din=N;
/* ---------- raw sound: f(t, noise, i) with small one-pole filters to shape it ---------- */
function make(sr,dur,seed,build){const n=Math.floor(sr*dur),o=new Float32Array(n);let s=seed*7919+17;const rnd=()=>{s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;return((s^s>>>13)>>>0)/2147483648-1},lp=()=>{let y=0;return(x,fc)=>y+=(x-y)*(1-Math.exp(-TAU*fc/sr))},hp=()=>{const l=lp();return(x,fc)=>x-l(x,fc)};const f=build({lp,hp,rnd,sr});let pk=0;for(let i=0;i<n;i++){const v=f(i/sr);o[i]=v;pk=Math.max(pk,Math.abs(v))}const k=pk>0?.92/pk:0,fade=Math.floor(sr*.012);for(let i=0;i<n;i++)o[i]*=k*Math.min(1,(n-i)/fade);return o}
const E=(t,k)=>t<0?0:Math.exp(-t*k),sat=x=>Math.tanh(x);
/* one shot of a rifle: a crack, a push of air, an echo off the ground */
const crack=(H,o)=>{const a=H.hp(),b=H.lp(),c=H.lp();return t=>{if(t<0)return 0;const n=H.rnd();return a(n,1500)*E(t,o.c||120)*1.1+b(n,o.b||1000)*E(t,o.d||30)*1.5+Math.sin(TAU*(o.f||95)*t*(1+E(t,26)*.8))*E(t,o.g||32)*.7+c(n,520)*E(t,8)*.16}};
const boom=(H,o)=>{const a=H.lp(),b=H.lp(),c=H.hp(),e=H.lp();return t=>{if(t<0)return 0;const n=H.rnd();return sat((a(n,60+(o.top||2600)*E(t,o.sweep||7))*E(t,o.d||3.4)*2.6+Math.sin(TAU*(o.f||38)*(t+.55*(1-E(t,9))/9*3))*E(t,o.g||3.2)*1.1+c(n,1800)*E(t,o.k||46)*.9)*1.25)+b(n,170)*E(t,1.5)*.5+e(n,700)*E(t-.12,4.5)*.22}};
const RECIPE={
 rifle0:[.42,H=>crack(H,{})],rifle1:[.42,H=>crack(H,{b:820,f:84})],rifle2:[.40,H=>crack(H,{b:1250,f:112,c:150})],
 burst:[.62,H=>{const L=[0,1,2,3].map(()=>crack(H,{b:900,d:38}));return t=>L.reduce((s,f,i)=>s+f(t-i*.076-i%2*.006),0)}],
 auto:[.80,H=>{const L=[0,1,2].map(()=>crack(H,{b:620,f:66,d:20,g:18,c:90}));return t=>L.reduce((s,f,i)=>s+f(t-i*.125),0)}],
 cannon:[1.5,H=>{const a=crack(H,{b:1500,c:60,d:18,f:60}),b=boom(H,{f:46,d:5,g:4.6,top:3000});return t=>a(t)*.7+b(t)}],
 howitzer:[1.9,H=>boom(H,{f:34,d:3.6,g:3.4,top:1700,k:24})],
 mortar:[.7,H=>{const a=H.lp();return t=>Math.sin(TAU*(150*E(t,14)+62)*t)*E(t,9)+a(H.rnd(),700)*E(t,22)*1.4}],
 shell:[2.2,H=>{const a=boom(H,{f:36,d:3,g:2.9});const b=H.hp();let k=0;return t=>{if(H.rnd()>.9985-.0009*E(t-.3,2))k=1;k*=.982;return a(t)+(t>.22?b(H.rnd(),1400)*k*E(t-.2,2.3)*.6:0)}}],
 blast:[3.0,H=>{const a=boom(H,{f:28,d:2,g:1.9,top:3600,sweep:5}),b=boom(H,{f:44,d:5,g:5});const c=H.hp();let k=0;return t=>{if(H.rnd()>.9978)k=1;k*=.98;return a(t)*1.2+b(t-.06)*.5+(t>.3?c(H.rnd(),1100)*k*E(t-.3,1.5)*.5:0)}}],
 grenade:[1.0,H=>boom(H,{f:58,d:7,g:8,top:3400,k:70})],
 far0:[2.4,H=>{const a=H.lp(),b=H.lp();return t=>b(a(H.rnd(),210),160)*(t<.05?t/.05:E(t-.05,2.1))*4+Math.sin(TAU*31*t)*E(t,3)*.35}],
 far1:[2.8,H=>{const a=H.lp(),b=H.lp();return t=>{const e=u=>u<0?0:u<.06?u/.06:E(u-.06,2.4);return b(a(H.rnd(),180),130)*(e(t)+e(t-.42)*.8+e(t-.7)*.5)*4}}],
 rocket:[1.1,H=>{const a=H.lp(),b=H.hp(),c=H.hp();return t=>{const n=H.rnd();return b(a(n,900+2600*E(t,3)),260)*(E(t,2.6)-E(t,40)*.4)*1.6+c(n,1500)*E(t,60)*.8+Math.sin(TAU*70*t)*E(t,16)*.8}}],
 whizz:[.34,H=>{const a=H.hp(),b=H.lp();return t=>b(a(H.rnd(),1600+2200*t),5200)*Math.exp(-((t-.13)**2)*260)}],
 ping:[.42,H=>t=>Math.sin(TAU*(2600*t-2300*t*t)+2.2*Math.sin(TAU*31*t))*E(t,10)*.7+H.rnd()*E(t,130)],
 /* under the sea: a sonar's call with its echo, and a charge going off far below */
 sonar:[1.5,H=>t=>{const p=(t,f,k)=>t<0?0:Math.sin(TAU*f*t)*E(t,k)*Math.min(1,t/.008);return p(t,1420,5)*.8+p(t-.34,1408,5.5)*.24+p(t-.62,1400,6)*.09}],
 deep:[1.6,H=>{const a=boom(H,{f:30,d:3.4,g:3,top:420,k:14}),b=H.lp();return t=>a(t)+b(H.rnd(),900)*E(t-.18,3.4)*(t>.18?.5:0)}],
 thud:[.4,H=>{const a=H.lp();return t=>a(H.rnd(),600)*E(t,20)*1.6+Math.sin(TAU*72*t)*E(t,19)*.8}],
 fall:[2.6,H=>{const a=H.lp(),b=H.hp(),c=H.lp();let k=0,q=0;return t=>{const n=H.rnd();if(H.rnd()>.9955-.003*E(t-.4,1.2)){k=1;q=.5+.5*H.rnd()}k*=.975;return c(n,130)*(t<.2?t*5:E(t-.2,1.3))*2.6+a(n,900)*E(t-.05,1.9)*.5+b(H.rnd(),500+1500*Math.abs(q))*k*E(t,.9)*.55}}],
 jet:[2.6,H=>{const a=H.lp(),b=H.hp(),c=H.lp();return t=>{const g=Math.exp(-((t-1.02)**2)*3.2),d=t<1.02?1:.62;return(b(a(H.rnd(),2600*d+500),300)*1.3+c(H.rnd(),190)*2.2)*g+Math.sin(TAU*(t<1.02?820*t:836+510*(t-1.02)))*g*.05}}],
 bell:[1.4,H=>t=>(Math.sin(TAU*523*t)+.6*Math.sin(TAU*784*t)+.3*Math.sin(TAU*1046*t))*E(t,3.2)*.3],
 /* loops: written so the end meets the beginning */
 rotor:[1.0,H=>{const a=H.lp(),b=H.lp();return t=>{const p=(t*14)%1,e=Math.exp(-p*7);return b(a(H.rnd(),520),900)*(e*2.4+.25)+Math.sin(TAU*28*t)*.18*e}}],
 engine:[1.0,H=>{const a=H.lp(),b=H.lp();return t=>{let v=0;for(let k=1;k<6;k++)v+=Math.sin(TAU*31*k*t+k)*(k===2?.6:.32/k);return v*(.8+.2*Math.sin(TAU*4*t))+a(b(H.rnd(),260),260)*1.7}}],
 rain:[2.0,H=>{const a=H.hp(),b=H.lp();return t=>b(a(H.rnd(),900),6200)*.6}],
 wind:[4.0,H=>{const a=H.lp(),b=H.hp();return t=>b(a(H.rnd(),420+260*Math.sin(TAU*t*.5)),90)*(.65+.35*Math.sin(TAU*t*.25+1))}]};
N.RECIPE=RECIPE;N.make=make;
/* built one at a time while the first troops are placed, so nothing stutters */
N.warm=function(){const c=A.ctx;if(!c||c.state==='closed')return;const k=Object.keys(RECIPE).find(k=>!N.bufs[k]);if(!k)return;const[d,f]=RECIPE[k],x=make(c.sampleRate,d,D.hash(k)>>>0,f);if(['rotor','engine','rain','wind'].includes(k)){const n=Math.floor(c.sampleRate*.08),L=x.length;for(let i=0;i<n;i++){const q=i/n;x[i]=x[i]*q+x[L-n+i]*(1-q)}N.bufs[k]=c.createBuffer(1,L-n,c.sampleRate);N.bufs[k].getChannelData(0).set(x.subarray(0,L-n))}else{N.bufs[k]=c.createBuffer(1,x.length,c.sampleRate);N.bufs[k].getChannelData(0).set(x)}};
function graph(){const c=A.ctx;if(N.out)return true;if(!c||!A.bus)return false;N.out=c.createGain();N.out.gain.value=.85;N.out.connect(A.bus);
  /* open ground answers a loud gun */
  const n=Math.floor(c.sampleRate*1.5),b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const t=i/c.sampleRate;y+=((Math.random()*2-1)-y)*(.10+.5*Math.exp(-t*5));d[i]=y*(Math.exp(-t*3.4)*.5+(t>.11+ch*.03&&t<.2?.5:0)+(t>.29&&t<.37?.28:0))}}
  const v=N.echo=c.createConvolver();v.buffer=b;const g=c.createGain();g.gain.value=.55;v.connect(g);g.connect(N.out);return true}
const GAP={rifle:26,burst:60,auto:60,whizz:160,ping:90,thud:70,cannon:60,shell:50,blast:90,grenade:50,howitzer:70,far:420,rocket:70,mortar:70,fall:200,jet:300},last={};
/* k: which sound, x and z: where, v: how loud */
N.play=function(k,x,z,v=1,rate=1){const c=A.ctx;if(!A.on||!c||c.state!=='running'||!graph())return;const n=performance.now(),g0=k.replace(/\d$/,'');if(n-(last[g0]||0)<(GAP[g0]||30)||N.voices>22)return;let b=N.bufs[k==='rifle'?'rifle'+(Math.random()*3|0):k==='far'?'far'+(Math.random()*2|0):k];if(!b)return;last[g0]=n;
  const S=N.scene,m=S?.cam;let pan=0,vol=v,cut=15000;if(m&&x!==undefined){const dx=x-m.x,dz=z-m.y,d=Math.hypot(dx,dz),near=C((m.z-1)/1.8,0,1),r=m.r||[1,0,0];pan=C((dx*r[0]+dz*r[2])/(300-120*near),-.85,.85);const q=d/(430-170*near);vol*=(.62+.38*near)/(1+q*q);cut=C(15000*Math.exp(-q*1.5)*(.42+.58*near),700,16000)}
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate*(.93+Math.random()*.14);f.type='lowpass';f.frequency.value=cut;f.Q.value=.3;g.gain.value=vol;s.connect(f);f.connect(g);let o=g;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);o=p}o.connect(N.out);if(['cannon','howitzer','shell','blast','grenade'].includes(k)&&vol>.12)o.connect(N.echo);N.voices++;s.onended=()=>{N.voices--;o.disconnect()};s.start()};
/* engines, rotors and weather underneath it all */
N.bed=function(S,quiet){const c=A.ctx;N.scene=S;if(!c||c.state!=='running'||!graph())return;if(!N.loops){if(!['rotor','engine','rain','wind'].every(k=>N.bufs[k]))return;N.loops={};for(const k of['rotor','engine','rain','wind']){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=N.bufs[k];s.loop=true;f.type='lowpass';f.frequency.value=k==='rotor'?1100:k==='engine'?520:6000;g.gain.value=0;s.connect(f);f.connect(g);g.connect(N.out);s.start();N.loops[k]={g,s}}}
  const m=S.cam,near=C((m.z-1)/1.8,0,1);let ro=0,en=0;for(const r of S.units.values()){if(r.u.hp<=0||r.u.ls<0)continue;const d=Math.hypot(r.X-m.x,r.Z-m.y),q=1/(1+(d/(260-90*near))**2);if(r.u.t==='air'||r.u.t==='helo')ro+=q;else if(r.sp>5&&!r.men&&!r.fly)en+=q*C(r.sp/40,.3,1)}
  const on=quiet?0:1,T=c.currentTime,set=(k,v)=>N.loops[k].g.gain.setTargetAtTime(v*on,T,.25);set('rotor',Math.min(.20,ro*.085*(.6+near)));set('engine',Math.min(.17,en*.045*(.6+near)));N.loops.engine.s.playbackRate.setTargetAtTime(.9+Math.min(.35,en*.06),T,.4);set('rain',S.b.sky==='rain'?.10:0);set('wind',({dust:.16,snow:.10,night:.035,clear:.03,fog:.03,rain:.05}[S.b.sky]||.03)*(1-near*.3))};
N.hush=function(){if(N.loops)for(const k in N.loops)N.loops[k].g.gain.setTargetAtTime(0,A.ctx.currentTime,.12);N.scene=null};
})(globalThis.D=globalThis.D||{});
