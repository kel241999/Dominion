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
let halo;
D.twilight=(m,g)=>{
 if(D.display.reduced||!['pol','sat'].includes(m.lens))return;
 const {w,h}=m,x=(Math.sin(m.t/24-1.45)*.9+.5)*w;
 if(x<-.4*w)return;
 const shade=g.createLinearGradient(x-w*.4,0,x+w*.4,h*.18);
 shade.addColorStop(0,'#020c29ac');shade.addColorStop(.58,'#0a284853');shade.addColorStop(.86,'#ffae5011');shade.addColorStop(1,'#ffc47000');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 const low=D.display.quality==='Low';
 if(!halo&&!low){
  halo=document.createElement('canvas');halo.width=halo.height=48;
  const p=halo.getContext('2d'),a=p.createRadialGradient(24,24,0,24,24,24);
  a.addColorStop(0,'#ffdd8dc9');a.addColorStop(.32,'#ff993b63');a.addColorStop(1,'#ff803400');
  p.fillStyle=a;p.fillRect(0,0,48,48)
 }
 for(const c of m.G.land){
  const [X,Y]=m.screen(c.x,c.y);
  if(X>x||X<0||X>w||Y<0||Y>h)continue;
  const city=m.S.R[c.r],size=Math.min(12,Math.ceil(city.pop*2));
  g.globalAlpha=D.clamp((x-X)/100,0,1)*(1-D.clamp(city.dev||0,0,.94));
  if(!low&&size>2){const r=Math.min(26,6+size*m.c.z);g.drawImage(halo,X-r,Y-r,r*2,r*2)}
  g.fillStyle='#ffe3a3';
  for(let i=0;i<size;i++){
   const [dx,dy]=lights[(i*7+c.r)%12],[u,v]=m.screen(c.x+dx,c.y+dy);
   g.fillRect(u,v,1.55,1.15)
  }
 }
 g.globalAlpha=1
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
