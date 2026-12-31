/* ==== meridian.js ==== The campaign map of 2100: cities of glass and light on the same solid ground, and the very machines
   that fight the battles standing on it. Chart units, height is z. Texture codes: 0 plain, 1 painted ground, 2 glass with lit
   floors, 3 light, 4 solar. */
(function(D){'use strict';
const TAU=Math.PI*2,C=D.clamp,K=D.K3,CY=0x4fdcff,AM=0xffc06a,VI=0xb59cff,GR=0x7dffc4,RD=0xff6a50;
const SHELL=[0xf6fafc,0xe4ecf0,0xf4ecdc,0xd6e2ea],GLASS=[0x2f5f7e,0x3a5a86,0x2d6a74,0x54607a,0x6a5c4a];
/* light and color of a flat face, with a surface code behind it */
const lit=(m,p,col,code)=>{for(let i=2;i<p.length;i++)m.face(p[0],p[i-1],p[i],col,code)};
const glow=(m,p,col)=>{const r=(col>>16)/255,g=(col>>8&255)/255,b=(col&255)/255;for(let i=2;i<p.length;i++)for(const q of[p[0],p[i-1],p[i]])m.data.push(q[0],q[1],q[2],r,g,b,3)};
const put=(m,p,col,code)=>code===3?glow(m,p,col):lit(m,p,col,code||0);
const ring=(x,y,z,rx,ry,n,o=0)=>[...Array(n)].map((_,i)=>{const a=o+i/n*TAU;return[x+Math.cos(a)*rx,y+Math.sin(a)*ry,z]});
const skin=(m,a,b,col,code)=>{for(let i=0;i<a.length;i++){const j=(i+1)%a.length;put(m,[a[i],a[j],b[j],b[i]],col,code)}};
/* a stack of rings: [radius, height, color, code] */
const spin=(m,x,y,L,n=8,o=0,ry=1,cap=1)=>{let p=null;for(const[r,z,c,k]of L){const q=ring(x,y,z,r,r*ry,n,o);if(p)skin(m,p,q,c,k);p=q}if(cap){const t=L[L.length-1];put(m,p,t[4]??t[2],t[5]??(t[3]===2?0:t[3]))}};
const sq=(x,y,z,w,d)=>[[x-w,y-d,z],[x+w,y-d,z],[x+w,y+d,z],[x-w,y+d,z]];
const box=(m,x,y,z,w,d,h,col,code=0,top=col,tc=0,k=1)=>{const a=sq(x,y,z,w,d),b=sq(x,y,z+h,w*k,d*k);skin(m,a,b,col,code);put(m,b,top,tc)};
/* ---------- the buildings ---------- */
const B={
 slab(m,x,y,w,d,h,r){const c=r.pick(SHELL),g=r.pick(GLASS),l=r.pick([CY,CY,AM,VI]);box(m,x,y,0,w*1.12,d*1.12,.7,c);box(m,x,y,.7,w,d,h-.9,g,2,c);const n=h>9?3:h>5?2:1;for(let i=1;i<=n;i++)box(m,x,y,h*i/(n+1),w*1.05,d*1.05,.22,l,3,c);box(m,x,y,h-.2,w*1.06,d*1.06,.4,c,0,r.chance(.5)?0x5d7f45:0x173358,r.chance(.5)?0:4)},
 needle(m,x,y,w,d,h,r){const c=r.pick(SHELL),g=r.pick(GLASS),l=r.pick([CY,VI,AM]);box(m,x,y,0,w*1.15,d*1.15,.8,c);box(m,x,y,.8,w,d,h*.72,g,2,c,0,.72);box(m,x,y,h*.72+.8,w*.76,d*.76,.24,l,3,c);box(m,x,y,h*.72+1,w*.62,d*.62,h*.28,g,2,c,0,.3);box(m,x,y,h+1,.10,.10,h*.16+.8,l,3,l,3)},
 drum(m,x,y,w,d,h,r){const c=r.pick(SHELL),g=r.pick(GLASS),l=r.pick([CY,GR,VI]),R=Math.min(w,d)*1.12;spin(m,x,y,[[R*1.15,0,c],[R*1.15,.7,c],[R,.7,c],[R*1.02,h*.5,g,2],[R*1.12,h*.5,l,3],[R*1.12,h*.5+.24,l,3],[R*.98,h*.5+.24,c],[R*.84,h,g,2],[R*.92,h,c],[R*.92,h+.28,c,0,c,0]],10);spin(m,x,y,[[R*.5,h+.28,c],[.1,h+1.3,c]],8)},
 twin(m,x,y,w,d,h,r){const c=r.pick(SHELL),g=r.pick(GLASS),l=r.pick([CY,AM]);for(const s of[-1,1]){const H=s<0?h:h*.78;box(m,x+s*w*.62,y,0,w*.42,d,H,g,2,c,0,.9);box(m,x+s*w*.62,y,H,w*.42,d*.9,.22,l,3,c)}box(m,x,y,h*.42,w*.5,d*.5,.7,c,0,0x5d7f45)},
 pod(m,x,y,w,d,h,r){const c=r.pick(SHELL),l=r.pick([CY,AM,AM]);box(m,x,y,0,w,d,h*.6,c,0,c,0,.9);box(m,x,y+d*.92,h*.16,w*.7,.10,h*.26,0xffd596,3);box(m,x-w*.2,y,h*.6,w*.62,d*.7,h*.4,c,0,0x173358,4,.88);box(m,x,y,h*.58,w*.94,d*.94,.10,l,3,c)},
 dome(m,x,y,w,d,h,r){const R=Math.max(w,d)*1.1,l=r.pick([GR,CY]);spin(m,x,y,[[R*1.1,0,0xc2ced6],[R*1.1,.5,0xc2ced6],[R*1.02,.5,l,3],[R*1.02,.72,l,3],[R,.72,0x9fd0d8,2],[R*.86,R*.62,0x9fd0d8,2],[R*.5,R*1.0,0xdfe6e8],[.05,R*1.14,0xdfe6e8]],12)}};
/* what each kind of country builds: tall in the plains, low and white in the cold, clay in the desert */
const MIX={desert:{pod:4,dome:3,drum:2,slab:1,needle:1},tundra:{dome:5,pod:3,drum:2},mount:{pod:4,drum:2,dome:2,slab:1},forest:{pod:4,slab:2,twin:1,drum:1},marsh:{pod:4,drum:2,dome:1}};
D.city2100=function(c,x,capital,rng,base,radar,monument){
 const m=new D.Mesh(c),sites=D.sites(x),count=C(5+Math.ceil(x.pop*2)+Math.floor(x.inf*.8)+(capital?8:0),6,30),loc=[],dead=C(Math.floor(x.dev*10)/10,0,.95),X0=c.x,Y0=c.y;
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const a=i*4.3+rng.r(-.3,.3),b=j*4.25+rng.r(-.3,.3);if(i*i+j*j>12||sites.length&&Math.abs(a)<8&&Math.abs(b)<6||sites.length===2&&Math.abs(b)<6||capital&&!sites.length&&!i&&!j)continue;if(!D.inPoly(c.poly,X0+a,Y0+b))continue;loc.push([a,b,i*i+j*j+rng.r(-2,3)])}
 loc.sort((a,b)=>a[2]-b[2]);const R=capital?15.6:12.2,ok=ring(X0,Y0,0,R,R,20).every(p=>D.inPoly(c.poly,p[0],p[1]));
 /* the ground the city stands on: dark paving, avenues that glow */
 if(ok){put(m,ring(X0,Y0,.06,R,R,20),0x56646c,0);if(dead<.5){const o=ring(X0,Y0,.16,R,R,20),i=ring(X0,Y0,.16,R-.34,R-.34,20);for(let k=0;k<20;k++){const j=(k+1)%20;put(m,[o[k],o[j],i[j],i[k]],CY,3)}for(const s of[-2.15,2.15]){put(m,[[X0+s-.11,Y0-R*.94,.13],[X0+s+.11,Y0-R*.94,.13],[X0+s+.11,Y0+R*.94,.13],[X0+s-.11,Y0+R*.94,.13]],0x3cb8e0,3);put(m,[[X0-R*.94,Y0+s-.11,.13],[X0-R*.94,Y0+s+.11,.13],[X0+R*.94,Y0+s+.11,.13],[X0+R*.94,Y0+s-.11,.13]],0x3cb8e0,3)}}}
 const kinds=MIX[c.terr]||{slab:3,needle:2,drum:2,twin:2,pod:2,dome:1},k0=Object.keys(kinds);
 for(const[a,b]of loc.slice(0,count)){const X=X0+a,Y=Y0+b,near=a*a+b*b<70,w=rng.r(1.15,1.72),d=rng.r(1.15,1.72);let h=(2.4+rng.r(.3,1)*(3.4+Math.min(8,x.pop*1.5)+x.inf*.8))*(capital?1.42:1)*(near?1.1:.8);if(sites.length&&b>2)h*=.46;
  m.shadow(X,Y,w,d,h);if(rng.f()<dead*.8){/* a block that was hit */box(m,X,Y,0,w,d,Math.max(.7,h*rng.r(.08,.3)),0x4a4d50,0,0x33363a,0,.8);box(m,X+rng.r(-.6,.6),Y+rng.r(-.6,.6),0,.5,.7,h*rng.r(.2,.5),0x5a5d60,0,0x2b2d30,0,.4);if(rng.chance(.4))box(m,X,Y,.6,.35,.35,.2,0xff8a3c,3,0xff8a3c,3);continue}
  let t=rng.weighted(k0,k=>kinds[k]);if(h>8.5&&(t==='pod'||t==='dome'))t=rng.pick(['needle','slab','drum']);else if(h<4&&t!=='dome')t='pod';if(capital&&near&&!B[t].low)t=rng.pick(['needle','needle','slab','drum','twin']);B[t](m,X,Y,w,d,t==='dome'?h*.5:h,rng)}
 if(capital&&!sites.length&&dead<.6){/* the spire: the first thing you see of a nation */
  const H=24+Math.min(9,x.pop*1.2);m.shadow(X0,Y0,1.6,1.6,H*.6);spin(m,X0,Y0,[[3.1,0,0xdfe6e8],[3.1,.8,0xdfe6e8],[2.1,.8,0xdfe6e8],[1.5,H*.34,0x2f5f7e,2],[2.5,H*.34,CY,3],[2.5,H*.34+.3,CY,3],[1.4,H*.34+.3,0xdfe6e8],[1.0,H*.62,0x2f5f7e,2],[1.9,H*.62,0xdfe6e8],[1.9,H*.62+.5,AM,3],[.8,H*.62+.5,0xdfe6e8],[.42,H*.86,0x2f5f7e,2],[.12,H,0xdfe6e8]],10);box(m,X0,Y0,H,.09,.09,2.4,RD,3,RD,3)}
 if(x.fac>=1){/* a fusion works: a torus of light in a white ring */const X=X0+11.4,Y=Y0-5;m.shadow(X,Y,2.6,2.4,3);spin(m,X,Y,[[2.9,0,0xc2ced6],[2.9,1.1,0xc2ced6],[2.5,1.1,0xc2ced6],[2.6,1.9,AM,3],[2.5,2.6,AM,3],[2.8,2.6,0xc2ced6],[2.6,3.3,0xc2ced6],[1,3.8,0xdfe6e8]],12);for(const a of[-3.4,3.4])spin(m,X+a*.9,Y+2.2,[[.7,0,0xaab6bc],[.5,3.4,0xaab6bc],[.7,3.4,GR,3],[.7,3.7,GR,3]],8)}
 if(x.fort>=1){const X=X0-11.4,Y=Y0+5;m.shadow(X,Y,2.8,2.4,2);spin(m,X,Y,[[3.2,0,0x5f6e76],[2.7,1.6,0x6f7e86],[2.7,1.9,RD,3],[1.9,1.9,0x5f6e76],[1.5,2.8,0x6f7e86]],8,.39);for(const s of[-1,1])box(m,X+s*1.1,Y,2.7,.3,1.5,.4,0x39444b,0)}
 if((capital||x.inf>=4)&&ok&&dead<.5){/* a maglev on stilts runs round the edge */const r0=R-1.7,o=ring(X0,Y0,2.2,r0+.34,r0+.34,24),i=ring(X0,Y0,2.2,r0-.34,r0-.34,24),e=o.map(p=>[p[0],p[1],1.8]);for(let k=0;k<24;k++){const j=(k+1)%24;put(m,[o[k],o[j],i[j],i[k]],0xcfd8dc,0);put(m,[e[k],e[j],o[j],o[k]],k%2?0x4fdcff:0xcfd8dc,k%2?3:0);if(k%3===0)box(m,o[k][0]*.5+i[k][0]*.5,o[k][1]*.5+i[k][1]*.5,0,.16,.16,1.9,0x8c989e)}for(let k=0;k<4;k++){const a=.5+k*.16;box(m,X0+Math.cos(a)*r0,Y0+Math.sin(a)*r0,2.2,.62,.62,.7,0xf2f6f8,0,CY,3,.8)}}
 if(base){box(m,X0,Y0-8,0,2.2,15,.18,0x3b464d,0);for(const s of[-1,1])box(m,X0+s*2,Y0-8,.18,.09,14.6,.05,CY,3,CY,3);box(m,X0,Y0-13,0,15,5.4,.35,0x454f56,0);for(const a of[-6,-1.4,3.2])spin(m,X0+a,Y0-13,[[2.1,.35,0xaab6bc],[1.9,1.6,0xb8c4ca],[1.1,2.4,0xc8d2d8]],10);if(radar){box(m,X0+8,Y0-13,.35,.5,.5,5,0x98a4aa);spin(m,X0+8,Y0-13,[[.5,5.3,0x98a4aa],[2.3,6.8,0xdfe6e8],[2.3,7,CY,3]],12)}}
 sites.forEach((s,i)=>monument(m,X0+(sites.length===2?(i?6.4:-6.4):0),Y0,s));return m.finish()};
/* light from the towers spills into the air around them: one small picture of everything that glows, drawn twice, soft */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
D.halo2100=(m,s,w,h,draw)=>{s.halo=null;if(D.display.quality==='Low'||m.c.z<.5)return;const p=Math.max(64,Math.round(w/4)),q=Math.round(h*p/w),c=draw(p);if(!c)return;const a=s.h1?.width===p&&s.h1.height===q?s.h1:s.h1=canvas(p,q),b=s.h2?.width===(p>>2)&&s.h2.height===(q>>2)?s.h2:s.h2=canvas(p>>2,q>>2),g=a.getContext('2d'),k=b.getContext('2d');g.globalCompositeOperation='copy';g.imageSmoothingQuality='high';g.drawImage(c,0,h-q,p,q,0,0,p,q);k.globalCompositeOperation='copy';k.imageSmoothingQuality='high';k.drawImage(a,0,0,p>>2,q>>2);s.halo=1};
D.spill2100=(m,s,g)=>{if(!s.halo)return;g.save();g.globalCompositeOperation='lighter';g.imageSmoothingQuality='high';g.globalAlpha=.42;g.drawImage(s.h1,0,0,m.w,m.h);g.globalAlpha=.85;g.drawImage(s.h2,0,0,m.w,m.h);g.restore()};
/* ---------- the battle's own models, made flat for the map, the cards of the classic view and the order screens ---------- */
const F=D.forces,G3=D.G3;if(!F||!K||!G3?.MB)return;const V=K.V;
const cast=(mesh,build,{paint},ox=0,oy=0,oz=0,s=1)=>{const b=new G3.MB();build(b);const P=[paint>>16&255,paint>>8&255,paint&255],mixc=(c,k)=>c.map((v,i)=>v+(P[i]-v)*k);
 for(let i=0;i<b.i.length;i+=3){const A=b.v[b.i[i]],q=[A,b.v[b.i[i+1]],b.v[b.i[i+2]]].map(p=>[p[0]*s+ox,p[2]*s+oy,p[1]*s+oz]),mt=A[6];let c=[A[7],A[8],A[9]];
  if(mt===29||mt===33||mt===32||mt===17){const g=c.map(v=>v/255);for(const p of q)mesh.data.push(...p,...g,3);continue}
  if(mt===35||mt===16||mt===36||mt===22)c=mixc([P[0],P[1],P[2]].map(v=>Math.min(255,v*1.25+18)),0);else if(mt===1)c=mixc(c.map(v=>v*1.18),.30);else if(mt===3)c=[26,58,74];else if(mt===28)c=c.map(v=>v*1.05);
  const col=(Math.min(255,c[0])<<16)+(Math.min(255,c[1])<<8)+(Math.min(255,c[2])|0);mesh.face(q[0],q[1],q[2],col,0)}};
const X=F.extra;for(const t of['arm','jug','art','ifv','rec','trk','sup','battery','mortar','def'])X[t]=(b,h,c)=>{cast(b,V[t].b,c,0,0,t==='jug'?0:1);if(V[t].h)cast(h,V[t].h,c,V[t].hx||0,0,(V[t].hy||0)+(t==='jug'?0:1))};
X.mortar=(b,h,c)=>{cast(b,V.mortar.b,c,0,0,0,1.35);cast(h,V.mortar.h,c,0,0,0,1.35)};
X.walker=(b,h,c)=>{cast(b,V.walker.b,c);for(let i=0;i<4;i++)cast(b,m=>m.at(i<2?6:-6.4,10.4,i%2?4.6:-4.6,V.walker.leg,i%2?{}:{mz:1}),c);cast(h,V.walker.h,c,V.walker.hx,0,V.walker.hy)};
X.air=(b,h,c)=>cast(b,V.air.b,c,0,0,7);X.helo=(b,h,c)=>cast(b,V.helo.b,c,0,0,7);X.jet=(b,h,c)=>cast(b,V.jet.b,c,0,0,4);X.bomber=(b,h,c)=>cast(b,V.bomber.b,c,0,0,4);X.scout=(b,h,c)=>cast(b,V.scout.b,c,0,0,6,1.5);
X.swarm=(b,h,c)=>{for(const[x,y,z]of[[8,0,8],[-7,10,5],[-7,-10,11]])cast(b,V.scout.b,c,x,y,z,1.45)};
const KIND={inf:'rifle',rifle:'rifle',marine:'rifle',med:'medic',rpg:'rocket',seal:'special',delta:'special',ranger:'special',pathfinder:'sniper',patrol:'special',fbi:'fbi',cia:'cia'};
for(const t in KIND)X[t]=(b,h,c)=>{for(const[x,y]of[[8,1],[-5,10],[-7,-9]])cast(b,K.man(KIND[t],true),c,x,y,0,11)};
/* a portrait for a post: the same model, drawn large and scaled down so its edges are clean */
for(const t of ['warden','manta','eclipse'])X[t]=(b,h,c)=>cast(b,K[t],c,0,0,t==='warden'?-22:0);
const shots=new Map();let cam3=null;D.shot2100=(t,col)=>{const k=t+col[0];if(shots.has(k))return shots.get(k);const m=F.model(t,col),W=560,H2=360,q=t==='warden'?6:t==='eclipse'?5.5:t==='jug'?4.6:6.2;cam3??=new D.Raster();cam3.clear(W,H2);const v=a=>({x:0,y:t==='walker'?-6:0,cx:W/2,cy:H2*(['warden','eclipse','manta'].includes(t)?.5:.62),a:q*Math.cos(a),b:q*Math.sin(a),up:Math.cos(1.02),rise:q*Math.sin(1.02)});cam3.draw(m.base.data,v(t==='warden'?1.06:-.62));if(m.head.data.length)cam3.draw(m.head.data,v(-.5));const c=document.createElement('canvas');c.width=W/2;c.height=H2/2;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cam3.image(),0,0,W/2,H2/2);const u=c.toDataURL?.('image/png')||'';if(shots.size>40)shots.delete(shots.keys().next().value);shots.set(k,u);return u};
const S=D.SEAKIT;if(S){X.ship=(b,h,c)=>cast(b,S.ship.b,c,0,0,1,1.05);X.cargo=(b,h,c)=>cast(b,D.freight2100,c,0,0,1,1.05)}
Object.assign(F.size,{jug:104,art:92,arm:80,air:64,jet:64,bomber:80,ship:64,cargo:64,walker:64,battery:64});
})(globalThis.D);
