/* ==== arsenal3.js ==== Today's hardware for the 3D battlefield. Replaces the older shapes in kit3.js one by one: same places for turrets,
   muzzles and rotors, so nothing in the battle itself changes. Also the new things that fly: cruise missiles and attack drones. */
(function(D){'use strict';
const K=D.K3;if(!K)return;const V=K.V,TAU=Math.PI*2,A=1,TR=2,GL=3,CON=8,CLO=14,TEAM=16,LAM=17,BAG=19,MET=20,both=f=>{f(-1);f(1)};
const tube=(m,x0,x1,y,z,r,c=0x6a6a6a)=>{m.set(c,A).cyl('x',x0,y,z,r*1.1,r*.95,x1-x0,8);m.set(0x3c3c3e,MET).cyl('x',x1-r*2.6,y,z,r*1.45,r*1.35,r*2.8,8);m.set(0x0c0c0c).cyl('x',x1+r*.25,y,z,r*.62,r*.6,.05,8,2)};
/* a gun station worked from inside: sensor block, gun, ammunition box */
const station=(m,x,y,z,s=1)=>m.at(x,y,z,m=>{m.set(0x5a5a5a,A).cyl('y',0,0,0,1.3,1.1,.7,8);m.set(0x6c6c6c,A).box(-1.1,.7,-1,1.1,2.4,1);m.set(0x1f2f38,GL).box(1.1,1.2,-.8,1.2,2.1,-.1);m.set(0x303234,MET).box(-.6,1,1.05,2.6,1.7,1.6).cyl('x',2.4,1.35,1.32,.2,.16,3.6,6);m.set(0x55584a,A).box(-1,.8,1.6,.4,1.9,2.4)},{s});
/* ---------- main battle tank: wedge armor, active protection, a drone screen over the roof ---------- */
const hull0=V.arm.b,turret=(m,twin)=>{
  const O=[[13.6,1.5],[6.4,6.9],[-6.4,7.8],[-13,6.6],[-13,-6.6],[-6.4,-7.8],[6.4,-6.9],[13.6,-1.5]];m.set(0x7c7c7c,A).slab(O.map(p=>[p[0]*.86,p[1]*.9]),0,1.5,1.13).set(0x868686,A).slab(O,1.5,4.5,.84,-.8);
  m.set(0x5e5e5e,A).box(9,1.2,-1.7,12.4,3.6,1.7,{x:.4,z:.2});for(const z of twin?[-1.35,1.35]:[0]){tube(m,11,30,2.5,z,.72);m.set(0x747474,A).cyl('x',18.4,2.5,z,1.15,1.1,3,8)}
  /* blocks of add-on armor along the cheeks */
  both(s=>{for(let i=0;i<5;i++)m.set(i%2?0x737373:0x7e7e7e,A).box(-10.6+i*3,1.7,s>0?7.1:-8.3,-7.9+i*3,3.9,s>0?8.3:-7.1);m.set(0x20292e,GL).box(4.4,2.3,s>0?6.4:-6.9,6,3.7,s>0?6.9:-6.4);/* launch tubes that shoot rockets down */m.at(-1.2,4.4,s*5.4,m=>{m.set(0x4c4c4c,A).box(-1.4,0,-.9,1.4,1.1,.9);for(let i=0;i<3;i++)m.set(0x2a2b2c,MET).cyl('z',-.9+i*.9,.6,s>0?.5:-1.9,.36,.36,1.4,6)})});
  m.set(0x5c5c5c,A).cyl('y',-4.6,4.4,-3,1.5,1.4,.6,10).box(-5.6,5,-4,-3.6,7.4,-2);m.set(0x2a4450,GL).box(-3.6,5.7,-3.8,-3.45,7,-2.2);station(m,-1.8,4.4,2.4,.9);
  m.set(0x4a4a44,A).box(-15.4,1.4,-5.4,-13,4,5.4);m.set(0x5a5344,CLO).box(-15,4,-4.6,-13.2,5.2,1);
  /* the cage against drones */
  m.set(0x3a3c3b,MET);for(const x of[-11.5,3.5])for(const z of[-5.4,5.4])m.rod([x,4,z],[x,9.6,z*1.06],.16,4);for(let i=0;i<7;i++)m.rod([-12.6+i*2.9,9.7,-6.3],[-12.6+i*2.9,9.7,6.3],.13,3);for(let i=0;i<6;i++)m.rod([-12.8,9.75,-6.2+i*2.48],[5,9.75,-6.2+i*2.48],.13,3);
  m.set(0x1c1c1c).rod([-10,4.4,-5],[-12.4,15.5,-5.6],.08,3,.04).rod([-10,4.4,5],[-12,14,5.4],.08,3,.04);m.set(0xc4c4c4,TEAM).box(-9.6,4.45,-1.8,-6.2,4.75,1.8);both(s=>m.box(-10,1.75,s>0?8.3:-8.6,-7,3.8,s>0?8.6:-8.3))};
V.arm={...V.arm,b:m=>{hull0(m);both(s=>{for(let i=0;i<6;i++)m.set(i%2?0x6f6f6f:0x7b7b7b,A).box(-13.6+i*4.5,3,s>0?11.2:-12.4,-9.7+i*4.5,7.2,s>0?12.4:-11.2)});for(let i=0;i<6;i++)m.set(i%2?0x747474:0x808080,A).at(0,0,0,m=>m.box(6.2,8,-5.6+i*1.9,9.4,8.9,-4+i*1.9))},h:m=>turret(m),h2:m=>turret(m,1),mz:31,my:11.4};
/* ---------- attack helicopter: stepped cockpit, missile racks on stub wings, radar above the rotor ---------- */
const heli=V.air;
V.air={...heli,b:m=>{
  m.at(0,5,0,m=>{m.set(0x7e7e7e,A).prof([[13.6,-.7],[12.4,.9],[7,1.9],[4.8,4],[-.6,5.2],[-7.6,4.8],[-11,2.7],[-11,-.9],[-3,-2.3],[9,-2.1]],-1.65,1.65);m.set(0x767676,A).prof([[-9,2.9],[-24.6,2.6],[-24.6,1.4],[-9,-.8]],-.85,.85);
    m.set(0x707070,A).box(-26.4,1.4,-.3,-21.6,8.8,.3,{x:1.2,d:-2}).box(-26.6,1.3,-5.4,-23.6,1.7,5.4);
    both(s=>{m.set(0x6b6b6b,A).cyl('x',-9.4,3.3,s*2.7,1.55,1.75,8.4,10);m.set(0x202224).cyl('x',-1.02,3.3,s*2.7,1.3,1.25,.06,10,2);m.set(0x3b3b3b,MET).cyl('x',-10.6,3.5,s*3,1.1,1.4,1.5,8)})});
  /* two seats, one above the other */
  m.set(0x1b2c35,GL).prof([[11.6,6],[7.2,7.2],[5.4,9.2],[2.2,10],[.4,10],[.4,8.2],[6.6,6.3]],-1.72,1.72);m.set(0x6a6a6a,A).box(4.7,7,-1.8,5.3,9.5,1.8);
  both(s=>{m.set(0x747474,A).box(-3.4,5.2,s>0?1.6:-9.4,1.2,5.8,s>0?9.4:-1.6,{x:.4});
    m.set(0x4a4a48,MET).box(-2.6,4.3,s*5.2-.5,.8,5.2,s*5.2+.5);for(const y of[2.7,3.8])for(const z of[-.72,.72]){m.set(0x5b6050,MET).cyl('x',-3.8,y,s*5.2+z,.46,.46,5.4,7);m.set(0x1d1f20,GL).ball(1.75,y,s*5.2+z,.55,.44,.44,6,4)}
    m.set(0x565656,A).cyl('x',-4,4,s*8.4,1.2,1.2,6.6,10);m.set(0x101112);for(let i=0;i<6;i++)m.cyl('x',2.62,4+Math.sin(i*1.047)*.7,s*8.4+Math.cos(i*1.047)*.7,.26,.26,.06,5,2);
    m.set(0x3a3a3a,A).rod([4.6,3.4,s*1.4],[4.2,1.2,s*3.3],.3,5);m.set(0x232425,TR).cyl('z',4.2,1.1,s*3.4-.45,1.1,1.1,.9,10);
    m.set(0xc4c4c4,TEAM).box(-14.6,6.1,s>0?.86:-1.1,-11,7.5,s>0?1.1:-.86)});
  m.set(0x232425,TR).cyl('z',-23,3.6,-.35,.8,.8,.7,8);m.set(0x3a3a3a,A).rod([-23,5.8,0],[-23,3.8,0],.22,4);
  /* sight in the nose, chain gun under it */
  m.set(0x4c4c4c,A).cyl('y',12.6,3.4,0,1.2,1.2,1.7,10);m.set(0x20414f,GL).ball(13.5,4.2,0,.7,.8,.9,8,5);m.set(0x3e3f40,MET).box(6.4,1.7,-.6,9,2.7,.6).cyl('x',9,2.2,0,.24,.2,5.6,6);
  m.set(0x505050,MET).cyl('y',-1.4,9.8,0,.85,.6,1.9,8);m.set(0xff4030,LAM,1).bx(-26,13.4,0,.45,.45,.45);m.set(0x5dff8a,LAM,1).bx(0,5.5,9.5,.4,.4,.3)},
 rotor:m=>{m.set(0x2a2c2e,MET).cyl('y',0,0,0,1.1,.9,.7,8);for(let i=0;i<4;i++)m.at(0,.3,0,m=>m.set(0x232527).box(1,-.06,-.72,19.4,.06,.72).set(0xb9a63e).box(18.4,-.07,-.72,19.5,.07,.72),{ry:i*Math.PI/2});m.set(0x4e5152,MET).cyl('y',0,.7,0,.4,.4,.9,6);m.set(0x6f7374,A).cyl('y',0,1.5,0,2.3,2,1.1,12)},tail:[-25,12.6,.8],mz:14,my:2.2};
/* ---------- patrol vehicle: angular, high off the ground, a sensor mast ---------- */
const jltv=V.rec;V.rec={...jltv,b:m=>{jltv.b(m);both(s=>m.set(0x727272,A).box(-7,6.9,s>0?5.8:-6.5,3.4,9.7,s>0?6.5:-5.8));m.set(0x4b4b48,MET).rod([-8.6,9.6,2.6],[-8.6,19,2.6],.34,6);m.set(0x5e5e5e,A).box(-9.7,19,1.6,-7.5,21,3.6);m.set(0x24505f,GL).ball(-7.4,20,2.6,.6,.7,.7,8,5);m.set(0x1c1c1c).rod([-11,9.6,-3],[-13,19,-3.4],.08,3,.04)},h:m=>{m.set(0x6a6a6a,A).cyl('y',0,0,0,2.1,2,.6,10);station(m,0,.6,-1,1.3)}};
/* ---------- air defense gun: six barrels under a radar dome, behind blast walls ---------- */
V.def={...V.def,b:m=>{m.set(0x7a6a4c,21).slab([...Array(12)].map((_,i)=>[Math.cos(i/12*TAU)*11.4,Math.sin(i/12*TAU)*11.4]),0,.35,.95);
   for(let i=0;i<11;i++){const a=.5+i/11*TAU,R=14;if(Math.abs(((a+Math.PI)%TAU)-Math.PI)>2.7)continue;m.at(Math.cos(a)*R,0,Math.sin(a)*R,m=>{m.set(i%2?0xa99774:0xb3a27e,BAG).box(-1.9,0,-3.5,1.9,5,3.5,{x:.12,z:.1});m.set(0x6f6a5a,MET);for(const z of[-3.5,0,3.5])m.box(-1.98,0,z-.09,1.98,5.05,z+.09);m.box(-1.98,2.4,-3.55,1.98,2.6,3.55);m.set(0x7a6a4c,21).box(-1.6,4.8,-3.2,1.6,5.4,3.2)},{ry:-a})}
   m.set(0x5d6158,A).box(-9.4,.3,4.6,-5,3.2,8);m.set(0x2d4149,GL).box(-5,1.4,5.2,-4.9,2.6,7.2)},
 h:m=>{m.set(0x5a5a5a,A).cyl('y',0,0,0,3.8,3.2,1.4,12);both(s=>m.set(0x6c6c6c,A).box(-2.2,1.4,s>0?2.2:-3.2,2.2,6.8,s>0?3.2:-2.2,{x:.4}));m.set(0x7c7c7c,A).box(-3.6,3,-2.1,3,6.4,2.1,{x:.2,z:.2});
   m.set(0xdfe3e1,0).turn([[1.9,6.4],[2,9.4],[1.7,10.8],[1,11.7],[0,12]],12);m.set(0x4a4d4e,MET).cyl('x',2.6,5,0,1.15,1.1,2.4,10);for(let i=0;i<6;i++)m.set(0x37393a,MET).cyl('x',5,5+Math.sin(i*1.047)*.62,Math.cos(i*1.047)*.62,.23,.2,9.2,5);m.cyl('x',11.4,5,0,.95,.95,.4,10);
   m.set(0x5a6050,A).cyl('z',-1,3.2,-4.4,1.7,1.7,1.2,10);m.set(0xc4c4c4,TEAM).box(-3.75,3.6,-1.6,-3.6,5.8,1.6);both(s=>m.box(-1.6,4.4,s>0?3.2:-3.45,1.2,6,s>0?3.45:-3.2))},mz:14.6,my:5.8};
/* ---------- things that fly ---------- */
K.cruise=m=>{m.set(0xa9adad,MET).cyl('x',-9,0,0,1,1.05,15,10);m.set(0x8c9190,MET).ball(6,0,0,3.4,1.05,1.05,10,6);m.set(0x6f7474,MET).box(-2.4,-.1,-8,.6,.12,8,{x:.5}).box(-8.4,-1.8,-.35,-4.4,-.8,.35);for(let i=0;i<4;i++)m.at(-7.6,0,0,m=>m.box(-1.2,.8,-.08,1,3,.08,{x:.5}),{rx:.785+i*1.571});m.set(0xff9b4a,LAM).cyl('x',-9.3,0,0,.75,.8,.25,8,2)};
K.fpv=m=>{m.set(0x3a3d3e,MET).box(-1.9,-.3,-.9,1.9,.7,.9);for(let i=0;i<4;i++){const a=.785+i*1.571,x=Math.cos(a)*3.5,z=Math.sin(a)*3.5;m.set(0x2a2c2d,MET).rod([0,.2,0],[x,.5,z],.26,4,.2).cyl('y',x,.3,z,.42,.36,.8,6);m.set(0x8f9698,0).cyl('y',x,1.1,z,1.9,1.9,.05,10)}m.set(0x6b6f4a,MET).cyl('x',-1.4,-.9,0,.55,.6,3.2,8);m.set(0xb08a3a,MET).cyl('x',1.8,-.9,0,.6,.06,1.5,8,0);m.set(0x101314,GL).ball(2,.3,0,.45,.45,.45,6,4);m.set(0xff4030,LAM,1).bx(-1.9,.3,0,.3,.3,.3)};
/* ---------- how they fly, and what their work looks like ---------- */
const P=D.Scene3?.prototype;if(!P)return;
const R=Math.random,rr=(a,b)=>a+R()*(b-a),ev=P.events;
P.events=function(L){ev.call(this,L);const fx=this.fx;for(const e of L){
  if(e.k==='screen'){/* a stream of fire that walks up to the target, or one bright line that holds */
   const y=this.at(e.x,e.y)+9,X=e.x+(e.tx-e.x)*.7,Z=e.y+(e.ty-e.y)*.7,Y=y+58,d=Math.hypot(X-e.x,Y-y,Z-e.y)||1;
   if(e.laser){for(let i=0;i<16;i++)fx.put(e.x+(X-e.x)*i/16,y+(Y-y)*i/16,e.y+(Z-e.y)*i/16,(X-e.x)/d,(Y-y)/d,(Z-e.y)/d,.7,.35,.34,[150,255,190,1],[60,220,140,0],15,1,{len:d/15})}
   else for(let i=0;i<(this.low?12:30);i++)fx.put(e.x,y,e.y,(X-e.x)/d*420+rr(-22,22),(Y-y)/d*420+rr(-22,22),(Z-e.y)/d*420+rr(-22,22),.34,.28,d/420,[255,212,120,1],[255,150,70,.5],15,1,{len:9,wait:i*.022})}
  else if(e.k==='cannon'){/* the blast kicks up dust in front of the gun and rolls outward */
   const c=Math.cos(e.a),q=Math.sin(e.a),g=this.at(e.x,e.y);for(let i=0;i<(this.low?4:10);i++){const s=rr(-1,1);fx.put(e.x+c*26-q*s*6,g+1.4,e.y+q*26+c*s*6,c*rr(10,34)-q*s*30,rr(1,5),q*rr(10,34)+c*s*30,3,rr(8,13),rr(.7,1.3),[...this.soil,.30],[...this.soil,0],R()*4|0,0,{drag:2.4})}}}};
/* a cruise missile comes in at treetop height, pops up and dives. Drones weave in on their own, each at a different target */
D.flight3={cruise:(p,q,g,y0)=>{const up=q<.80?0:Math.sin((q-.80)/.20*Math.PI)*34;return{y:(q<.86?1:1-(q-.86)/.14)*22+g+4+up,m:'cruise',s:1.5}},
 fpv:(p,q,g,y0,t)=>{const k=1-q,w=(p.tx*7+p.ty*3)%6.28;return{y:g+5+k*26+Math.sin(t*5+w)*4*k,dx:Math.sin(t*3.1+w)*26*k*Math.min(1,q*5),dz:Math.cos(t*2.6+w)*22*k*Math.min(1,q*5),m:'fpv',s:1.25,quiet:1}}};
})(globalThis.D);
