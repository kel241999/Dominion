/* Breakwater and the autonomous air wing. x forward, y up, z starboard. */
(function(D){
'use strict';
const K=D.K3,F=D.forces;
if(!K||!F)return;
const centerBox=(m,x,y,z,l,h,w)=>m.bx(x,y-h/2,z,l,h,w);
const armor=m=>m.set(0x98aabe,1,128),steel=m=>m.set(0x475971,28),carbon=m=>m.set(0x142138,27);
const light=(m,c=0x53faff)=>m.set(c,33),stripe=m=>m.set(0xffffff,35);
const both=fn=>{fn(-1);fn(1)};
K.stride=m=>{
 centerBox(carbon(m),0,-8,0,5,16,5);
 armor(m).box(-4,-9,-3.3,3.8,-1,3.3,{x:1,z:.7});
 steel(m).cyl('z',1,-10,-3.8,2.7,2.7,7.6,8);
 armor(m).prof([[-5,-19],[-4,-11],[4,-10],[3,-17],[6,-19]],-3.7,3.7);
 centerBox(stripe(m),4,-12.5,0,.7,1.5,5);
 carbon(m).box(-5,-21,-4,7,-18,4,{x:1,z:1});
 centerBox(light(m),6.9,-19.6,0,.4,.5,5)
};
K.torso=m=>{
 steel(m).cyl('y',0,19,0,7,5,9,10);
 for(let i=0;i<3;i++)centerBox(carbon(m),5.2,22+i*2,0,3,1.4,9);
 armor(m).prof([[-7,27],[-8,35],[3,38],[9,34],[7,28],[4,26]],-9,9);
 carbon(m).cyl('x',6,31,0,4.5,4.3,3,12);
 light(m,0xffab45).cyl('x',9,31,0,3.2,3.2,.45,12);
 carbon(m).cyl('x',9.45,31,0,2.1,2.1,.4,10);
 light(m,0xfff2b1).cyl('x',9.85,31,0,1.3,1.3,.3,8);
 both(i=>{
  const z=i*12;
  centerBox(steel(m),-1,28,z,6,13,6);
  armor(m).box(-7,31,z-4.5,6,38,z+4.5,{x:1.6,z:1.5});
  centerBox(stripe(m),6,35,z,.4,3,6);
  for(let j=0;j<3;j++)centerBox(light(m),6.4,35,z-2+j*2,.35,1.8,.65);
  carbon(m).cyl('z',0,23,z-3.2,3,3,6.4,8);
  armor(m).box(-3,19,z-3.3,9,25,z+3.3,{x:.8,z:.7});
  for(const h of [20.5,23.5])centerBox(steel(m),11,h,z,10,1.8,4);
  centerBox(light(m,0xffad47),11,22,z,10,.8,2.3);
  centerBox(carbon(m),-7.6,34,i*7,4,14,3);
  centerBox(light(m,0xff6840),-7.6,41.3,i*7,2,.8,1.7)
 });
 centerBox(carbon(m),1,39,0,8,6,8);
 armor(m).box(-4,40,-4.7,6,44,4.7,{x:1,z:1});
 centerBox(light(m),5.4,39.5,0,1.4,1.5,7.1);
 steel(m).cyl('y',0,44,0,2,1.5,1,8);
 light(m,0xffe7a2).cyl('y',0,45,0,1.5,1.5,1.3,8)
};
K.warden=m=>{
 K.torso(m);both(i=>m.at(0,21,i*5,K.stride))
};
function wing(m,heavy){
 const col=heavy?0xb686ff:0x34ecff;
 const span=heavy?33:23;
 carbon(m).slab([[19,0],[2,7],[-15,5],[-12,0],[-15,-5],[2,-7]],-2,2,.85);
 armor(m).prof([[-12,1],[-8,5],[3,5],[18,0],[6,-2],[-8,-2]],-3.6,3.6);
 centerBox(light(m,col),12,1.8,0,4,1.2,4);
 both(i=>{
  const z=span*i;
  armor(m).slab([[10,3*i],[-9,z],[-17,z],[-8,4*i]],-.8,1.3,.96);
  stripe(m).slab([[6,6*i],[-10,z],[-12,z],[2,6*i]],1.31,1.52);
  for(const d of heavy?[10,22]:[12]){
   const q=d*i,x=d>15?-7:0;
   steel(m).cyl('x',x-13,0,q,3,2,18,8);
   light(m,col).cyl('x',x-13.6,0,q,2.4,2.5,.9,10);
   centerBox(carbon(m),x+4,0,q,13,2.7,2.8);
   centerBox(light(m,col),x+7,1.4,q,8,.5,1.1);
   armor(m).prof([[x-12,1],[x-15,8],[x-12,8],[x-4,1]],q-.6,q+.6);
   centerBox(light(m,col),x-13.5,8,q,3,.6,1.3)
  }
  if(heavy){
   centerBox(carbon(m),0,-3,i*6,22,4,5);
   for(let j=0;j<5;j++)centerBox(light(m,col),-8+4*j,-3,i*8.6,2,1,.5)
  }
 })
}
K.manta=m=>wing(m,false);
K.eclipse=m=>wing(m,true);
Object.assign(F.size,{warden:76,manta:68,eclipse:88});
// Pick water just offshore rather than the label at the center of an ocean.
const points=new WeakMap();
D.watchPoint=function(s,z,n){
 const r=z.shore.find(j=>s.S.R[j].ctrl===n.i);
 const old=points.get(z);if(old&&old.r===r)return old.p;
 const land=s.G.land[r];
 let p=null,best=Infinity;
 for(const id of z.cells){
  const c=s.G.cells[id],d=Math.abs(Math.hypot(c.x-land.x,c.y-land.y)-78);
  if(d<best){best=d;p=c}
 }
 points.set(z,{p,r});return p
};
const ships=D.drawCarriers;
D.drawCarriers=function(m,g,t){
 ships(m,g,t);
 const s=m.sim,n=s?.me;
 if(!n?.guard?.warden)return;
 const z=s.guardStation(n);if(!z)return;
 const p=D.watchPoint(s,z,n),[x,y]=m.screen(p.x,p.y,-8);
 if(x<-150||y<-30||x>m.w+150||y>m.h+160)return;
 const k=D.clamp(1.32*Math.sqrt(m.c.z),.85,2.6),a=D.display.reduced?.4:t*.84;
 g.save();g.translate(x,y);g.scale(k,k);
 g.fillStyle='#001a3977';g.beginPath();g.ellipse(-2,0,18,6,0,0,Math.PI*2);g.fill();
 for(let i=0;i<3;i++){
  const r=13+((i*7+(D.display.reduced?0:t*5))%21);
  g.strokeStyle='rgba(185,250,255,'+(34-r)/28+')';g.lineWidth=.8;
  g.beginPath();g.ellipse(0,0,r,r*.32,0,.35,2.9);g.stroke()
 }
 const facing=.96+(m.yaw||0)*Math.PI/180;
 F.draw(g,'warden',[n.col,n.col2],0,-20,1,facing,facing,63);
 if(n.nationalAI){
  g.translate(0,-41);g.save();g.scale(1,.42);g.rotate(a);
  const beam=g.createLinearGradient(0,0,94,0);
  beam.addColorStop(0,'#fffbeac7');beam.addColorStop(.6,'#ffe3a844');beam.addColorStop(1,'#ffe3a800');
  g.fillStyle=beam;g.beginPath();g.moveTo(0,0);g.lineTo(94,-18);g.lineTo(94,18);g.fill();g.restore();
  const halo=g.createRadialGradient(0,0,.4,0,0,7);
  halo.addColorStop(0,'white');halo.addColorStop(.3,'#ffd68dab');halo.addColorStop(1,'#ffc85900');
  g.fillStyle=halo;g.fillRect(-7,-7,14,14)
 }
 g.restore();
 if(m.c.z>.85){
  g.save();g.textAlign='center';g.font='bold 10px sans-serif';g.lineWidth=3;
  g.strokeStyle='#03182b';g.fillStyle=n.nationalAI?'#ffedbd':'#c6d1df';
  const name=n.nationalAI?'BREAKWATER':'STANDBY';
  g.strokeText(name,x,y+24);g.fillText(name,x,y+24);g.restore()
 }
};
})(globalThis.D);
