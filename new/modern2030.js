/* Modern equipment details. Keep the original collision geometry and sockets. */
(function(D){
'use strict';
const {V,MAT}=D.K3;
function detail(unit,part,decorate){
 const build=V[unit][part];
 V[unit][part]=function(m,...args){
  const value=build.call(this,m,...args);
  decorate(m);
  return value
 }
}
for(const k of ['h','h2'])detail('arm',k,m=>{
 // Roof sight, paired aerials and colored recognition strips.
 m.set(0x394958,20).bx(1.4,4.9,-.4,1.6,1.15,1.8);
 m.set(0x69d5eb,MAT.GL).bx(2.24,5.15,-.4,.14,.58,1.35);
 for(const s of [-1,1]){
  m.set(0x36434b,20).rod([-8,4.15,s*4],[-9,10,s*4],.095,4);
  m.set(0xe9b854,MAT.TEAM).bx(-10,3.65,s*4.6,1,.28,1)
 }
});
detail('air','b',m=>{
 for(const s of [-1,1]){
  m.set(s<0?0xff5542:0x36ffbd,MAT.LAM).bx(.7,4.6,s*8.45,.82,.45,.32);
  m.set(0x2a343e,20).rod([12,4.1,s*.8],[13,2.3,s*.8],.22,5)
 }
 m.set(0x414a54,20).ball(13,2.15,0,1.2,1.25,1.15,8,4);
 m.set(0x58bde1,MAT.GL).bx(14.12,2.3,0,.25,.8,1)
});
for(const unit of ['art','arm','ifv'])detail(unit,'b',m=>{
 const x=unit==='ifv'?-15.65:-15.6;
 for(const s of [-1,1])m.set(0xff5137,MAT.LAM).bx(x,6.7,s*4.3,.5,.55,1.12)
});
// Reuse the renderer's existing HDR pass, including the battle and fleet cameras.
const finish=D.G3.finish;
D.G3.finish=function(g){
 const [sat,contrast,vignette,bloom]=g.gr;
 return finish.call(this,{...g,gr:[sat*1.09,contrast+.055,vignette*.85,bloom*1.1],
  lift:[g.lift[0],g.lift[1]+.003,g.lift[2]+.008,g.lift[3]],
  gain:[g.gain[0]*1.035,g.gain[1]*1.012,g.gain[2],g.gain[3]]})
};
})(globalThis.D);
// Static details are built once per city mesh, away from the simulation RNG.
(function(D){
'use strict';
D.rooftops2030=(m,c,x,capital)=>{
 if(x.dev>.2||D.display.quality==='Low')return;
 let count=0;
 for(const [a,b,w,d,h] of m.shadows){
  if(h<5||h>9||++count>(capital?6:3))continue;
  const top=h>7?h*1.14:h;
  // Solar collectors, silver edge flashing, ventilation housing.
  m.box(a,b,top,w*.6,d*.47,.14,0x546579,0x243c61);
  m.box(a,b,top+.14,.055,d*.47,.05,0x9cb7ca,0xc5e8f4);
  m.box(a-w*.5,b+d*.63,h,w*.23,d*.18,.52,0x56707b,0xe0e9e2)
 }
 if(capital){
  const X=c.x+4,Y=c.y+9;
  m.round(X,Y,13.9,[[.22,0],[.22,.48]],0xff6b42,6);
  m.box(c.x,c.y+9,6.05,2.5,.65,.12,0x244566,0x377088)
 }
};
// A world-anchored night grid beneath the unit and label layers.
const lights=Array.from({length:12},(_,i)=>[(i%4-1.5)*4.4,(Math.floor(i/4)-1)*4.35]);
// Reuse soft particles across cities, ships and battles. No per-frame canvas allocation.
const stamps={};
function stamp(name,core,rim){
 if(stamps[name])return stamps[name];
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d'),a=g.createRadialGradient(32,32,0,32,32,32);
 a.addColorStop(0,core);a.addColorStop(.4,rim);a.addColorStop(1,rim.slice(0,7)+'00');
 g.fillStyle=a;g.fillRect(0,0,64,64);return stamps[name]=c
}
const lean=()=>D.display.quality==='Low'||(D.display.quality==='Auto'&&D.res?.q<=1.25);
D.twilight=(m,g)=>{
 if(D.display.reduced||!['pol','sat'].includes(m.lens))return;
 const {w,h}=m,x=(Math.sin(m.t/24-1.45)*.9+.5)*w;
 if(x<-.39*w)return;
 const shade=g.createLinearGradient(x-w*.43,0,x+w*.39,h*.18);
 shade.addColorStop(0,'#02112e88');shade.addColorStop(.35,'#14255172');
 shade.addColorStop(.56,'#673b6833');shade.addColorStop(.68,'#ff936132');
 shade.addColorStop(.78,'#ffce8219');shade.addColorStop(1,'#ffe39200');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 const low=lean(),z=m.c.z,halo=low?null:stamp('city','#fff2bcbf','#ff942a44');
 // Project the street grid once per camera pose instead of once per window.
 const key=[m.co,m.si,m.up,z].join('/');
 if(m.lightKey!==key){
  m.lightKey=key;
  m.lightOffsets=lights.map(([u,v])=>[(m.co*u-m.si*v)*z,(m.si*u+m.co*v)*z*m.up])
 }
 for(const c of m.G.land){
  const [X,Y]=m.screen(c.x,c.y);
  if(X>x||X<0||X>w||Y<0||Y>h)continue;
  const city=m.S.R[c.r],size=Math.min(12,Math.ceil(city.pop*2));
  const a=D.clamp((x-X)/100,0,1)*(1-D.clamp(city.dev||0,0,.94));
  g.globalAlpha=a;
  if(halo&&size>2){const r=Math.min(28,5+size*z);g.drawImage(halo,X-r,Y-r*.8,r*2,r*1.6)}
  g.fillStyle=c.r%3?'#ffe6a9':'#c5ecff';
  for(let i=0;i<size;i++){
   const [dx,dy]=m.lightOffsets[(i*7+c.r)%12];g.fillRect(X+dx,Y+dy,1.55,1.15)
  }
  if(halo&&size>5&&z>.6){
   const f=(m.t*.32+c.r*.13)%1;
   g.fillStyle='#fff9db';g.fillRect(X+(f-.5)*12*z*m.co,Y+(f-.5)*12*z*m.si*m.up,1.9,1.4)
  }
 }
 g.globalAlpha=1
};
D.wake2030=(g,t,x)=>{
 const detail=!D.display.reduced&&!lean();
 g.beginPath();
 for(const side of [-1,1]){
  g.moveTo(17,2*side);g.quadraticCurveTo(6,7*side,-13,7*side);
  g.quadraticCurveTo(-24,8*side,-38,15*side)
 }
 g.strokeStyle='#bcf8ff94';g.lineWidth=1.35;g.stroke();
 if(!detail)return;
 g.lineWidth=3.2;g.strokeStyle='#78dded38';g.stroke();
 g.lineWidth=1.4;g.strokeStyle='#dbffffa0';
 for(let i=0;i<3;i++){
  const p=(t*.83+i/3+Math.abs(x)*.001)%1,d=-12-30*p;
  g.globalAlpha=(1-p)*.78;g.beginPath();
  g.moveTo(d,3+6*p);g.quadraticCurveTo(d-6,0,d,-3-6*p);g.stroke()
 }
 g.globalAlpha=1
};
D.swell2030=(m,g,t)=>{
 if(D.display.reduced)return;
 const detail=!lean()&&m.c.z>.45;
 g.strokeStyle='#b9f5fc';g.lineWidth=1.3;
 for(const v of m.wv){
  const phase=t*.84+v.o,a=Math.sin(phase);if(a<=0)continue;
  const x=v.x+Math.sin(phase*.5)*6,y=v.y+Math.cos(phase)*2;
  g.globalAlpha=.35*a;g.beginPath();g.moveTo(x-10,y);
  g.bezierCurveTo(x-5,y-3,x+2,y+2,x+9,y-1);
  if(detail){g.moveTo(x-3,y+3);g.lineTo(x+4,y+3);g.moveTo(x+9,y-4);g.lineTo(x+12,y-4)}
  g.stroke()
 }
 g.globalAlpha=1
};
D.blastGlow2030=()=>stamp('fire','#fff6bdff','#ff652994');
D.battle2030=(g,x,y,cs,t,id)=>{
 if(D.display.reduced)return;
 const low=lean(),fire=stamp('fire','#fff6bdff','#ff652994');
 const smoke=low?null:stamp('smoke','#263041ed','#424354a0');
 g.save();g.translate(x,y);g.scale(cs,cs);
 for(let i=0;i<(low?1:3);i++){
  const cycle=t*.72+i/3+id*.13,p=cycle%1;
  const a=i*2.4+id+Math.floor(cycle)*1.7,X=Math.cos(a)*17,Y=Math.sin(a)*11;
  if(p<.55){
   const r=9+19*Math.sqrt(p);g.globalAlpha=1-p/.55;
   g.drawImage(fire,X-r,Y-r,r*2,r*2);
   g.strokeStyle='#ffd090';g.lineWidth=1.35;g.beginPath();
   g.ellipse(X,Y,r,r*.52,0,0,Math.PI*2);g.stroke()
  }
  if(smoke){
   const r=8+14*p;g.globalAlpha=Math.sin(p*Math.PI)*.83;
   g.drawImage(smoke,X+p*10-r,Y-p*25-r,r*2,r*2)
  }
 }
 g.restore()
};
})(globalThis.D);
// At continental scale simplify the silhouette while preserving the civic landmarks.
(function(D){
 D.skyline2030=(tile,c,x,cap)=>{
  if(x.seat||x.temple||x.fort||tile.sig.startsWith('true'))return tile.city;
  if(tile.farSource!==tile.city){
   const m=new D.Mesh(c);
   for(const [a,b,w,d,h] of tile.city.shadows.slice(0,cap?9:5))
    m.box(a,b,0,w,d,h,h>7?0x366a89:0x9dabae,0xcde0dd);
   tile.farSource=tile.city;tile.far=m.finish()
  }
  return tile.far
 }
})(globalThis.D);
