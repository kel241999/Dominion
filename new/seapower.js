/* ==== seapower.js ==== What each country really has, drawn on the map: carrier groups, blockade lines, stranded tankers, bases, rigs and silos.
   Only pictures and one fact: which carrier holds a closed strait (S.st[l].cv). Everything else is read from the campaign. */
(function(D){
'use strict';
const C=D.clamp,TAU=Math.PI*2,F=D.forces,M=D.Sim.prototype;
const HAZE=0x8d979d,HAZE2=0xa9b2b6,DARK=0x3b4147,DECK=0x4a4f54,WHITE=0xe9ecea,BLACK=0x1b1f24,YEL=0xe0b53a;
/* ---------------- ships. x is ahead, y is aside, z is up ---------------- */
const at=(z,P)=>P.map(p=>[p[0],p[1],z]);
const hull=(m,P,z,k,side,top)=>{const lo=at(0,P.map(p=>[p[0]*k,p[1]*(k-.16)])),hi=at(z,P);m.band(lo,hi,side);m.roof(hi,top)};
/* a parked jet, seen from above */
const jet=(m,x,y,z,a,c=0xb9c0c4)=>{const p=(u,v,h=0)=>[x+Math.cos(a)*u-Math.sin(a)*v,y+Math.sin(a)*u+Math.cos(a)*v,z+h];m.face(p(3.6,0,.3),p(-1.8,2.6,.2),p(-1.2,0,.9),c);m.face(p(3.6,0,.3),p(-1.8,-2.6,.2),p(-1.2,0,.9),c);m.face(p(-1.4,0,.5),p(-3,1.5,.4),p(-2.8,0,1),c);m.face(p(-1.4,0,.5),p(-3,-1.5,.4),p(-2.8,0,1),c)};
const chopper=(m,x,y,z)=>{m.box(x,y,z,1.7,.7,1.2,0x5d686d,0x7b868b);m.box(x-2.4,y,z+.6,1.3,.2,.4,0x5d686d,0x7b868b);m.box(x,y,z+1.6,3,.18,.1,BLACK,BLACK);m.box(x,y,z+1.6,.18,3,.1,BLACK,BLACK)};
const radar=(m,x,y,z,h)=>{m.box(x,y,z,.5,.5,h,HAZE,HAZE2,.5);m.box(x,y,z+h*.55,.25,1.7,.25,DARK,DARK);m.box(x,y,z+h,.7,.7,.7,WHITE,WHITE)};
Object.assign(F.extra,{
 carrier(m,h,o){
  const P=[[42,-4.5],[42,3.5],[31,5.5],[14,6],[9,11.5],[-26,11.5],[-33,7],[-42,6.5],[-42,-6.5],[-20,-7.5],[-16,-9.5],[14,-9.5],[19,-7]];
  hull(m,P,7,.93,0x78838a,DECK);
  /* the angled deck and its marks */
  const line=(a,b,w,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),u=-dy/l*w,v=dx/l*w;m.face([a[0]+u,a[1]+v,7.06],[b[0]+u,b[1]+v,7.06],[b[0]-u,b[1]-v,7.06],c);m.face([a[0]+u,a[1]+v,7.06],[b[0]-u,b[1]-v,7.06],[a[0]-u,a[1]-v,7.06],c)};
  line([-41,-3.4],[8,8.8],.34,WHITE);line([-41,3.6],[2,11],.3,WHITE);for(let i=0;i<8;i++){const t=i/8;line([-39+48*t,.5+10*t],[-36+48*t,1.12+10*t],.28,YEL)}
  for(const y of[-1.6,2])line([12,y],[40,y],.24,WHITE);line([14,.2],[40,.2],.16,0xb94a3a);
  for(let i=0;i<4;i++)line([-34+i*3.2,-4],[-35.4+i*3.2,2.6],.12,0xc9ced0);
  for(const[x,y]of[[22,-5.2],[-10,-8],[-24,9]])m.box(x,y,7,3.8,1.6,.05,0x2f3438,0x363c41);
  /* the island, with her country's color */
  m.box(-1,-7.4,7,5.4,1.7,4.6,HAZE,HAZE2,.92);m.box(-.4,-7.4,11.6,3.4,1.5,2.4,HAZE,HAZE2,.9);m.box(-.2,-7.4,12.3,3.5,1.6,.8,0x26343c,0x26343c);m.box(-1,-7.4,14,2.6,1.2,.7,o.paint,o.paint);m.box(-1,-9.15,8,4,.1,2.2,o.paint,o.paint);radar(m,-1.6,-7.4,14.6,5);m.box(-4.4,-7.4,11.6,.9,1,2,DARK,DARK);
  /* the air wing */
  for(let i=0;i<5;i++)jet(m,33-i*5.2,-3.6,7.1,-.9);for(let i=0;i<4;i++)jet(m,-37+i*4.6,-4.6,7.1,.8);for(let i=0;i<3;i++)jet(m,-22+i*5,8.6,7.1,-.7);jet(m,27,.2,7.1,0,0xd5dadc);chopper(m,-12,-7.4,7.1);
  m.box(40.4,0,2,.3,2.6,2,o.paint,o.paint);
 },
 destroyer(m,h,o){
  const P=[[30,0],[20,3.3],[4,4.2],[-20,4],[-26,3.4],[-26,-3.4],[-20,-4],[4,-4.2],[20,-3.3]];
  hull(m,P,4.2,.92,0x7b868d,0x6b747a);m.box(18,0,4.2,2.1,1.4,1.5,HAZE,HAZE2,.7);m.box(21.6,0,5.2,2.6,.22,.4,DARK,DARK);
  m.box(12.4,0,4.2,2.6,2.2,.35,DARK,0x4d555b);m.box(4,0,4.2,5.4,3.3,4,HAZE,HAZE2,.86);m.box(5.8,0,8.2,2.8,2.4,2.4,HAZE,HAZE2,.82);m.box(6.4,0,9.3,2.7,2.45,.7,0x24333b,0x24333b);
  for(const s of[-1,1])m.box(6.6,s*2.75,5.2,1.4,.12,1.8,0x59656c,0x59656c);radar(m,2.6,0,8.2,7.4);
  m.box(-3.2,0,4.2,2.2,1.7,4.2,HAZE,DARK,.8);m.box(-9.4,0,4.2,3.6,3,3,HAZE,HAZE2,.92);m.box(-9.4,0,7.2,2,1.2,.4,DARK,DARK);m.box(-4.6,0,8,1,.9,1.5,DARK,BLACK,.8);
  m.box(-19.6,0,4.2,5,3.1,.12,0x3f464b,0x474e53);m.box(-19.6,0,4.33,1.8,.24,.05,WHITE,WHITE);for(const s of[-1,1])m.box(-19.6,s*1,4.33,.3,1,.05,WHITE,WHITE);chopper(m,-20.4,0,4.4);
  m.box(-.6,3.55,5.2,2.2,.1,1.5,o.paint,o.paint);m.box(-.6,-3.55,5.2,2.2,.1,1.5,o.paint,o.paint);m.box(-12.4,0,7.3,1,2.6,.3,o.paint,o.paint);
 },
 sub(m,h,o){hull(m,[[22,0],[18,2.2],[8,3],[-12,2.8],[-22,.7],[-22,-.7],[-12,-2.8],[8,-3],[18,-2.2]],1.7,.96,0x20262b,0x2c343a);m.box(5,0,1.7,3,.85,3.4,0x272e34,0x343c42,.86);m.box(4.4,0,3.5,.9,2.7,.22,0x272e34,0x343c42);m.box(5,0,5.1,.3,.2,2.2,DARK,DARK);m.box(-20,0,1.2,1.4,.2,2.2,0x272e34,o.paint)},
 tankship(m,h,o){hull(m,[[29,0],[23,4.4],[8,5],[-26,5],[-29,3.6],[-29,-3.6],[-26,-5],[8,-5],[23,-4.4]],3.6,.95,0x7d2f27,0x6c4038);for(const s of[-.7,0,.7])m.box(1,s,3.6,20,.2,.7,0xb9a58c,0xcdb99c);for(let i=0;i<5;i++)m.box(-13+i*8,0,3.6,.4,4.2,.5,0x9c8a78,0xb9a58c);for(const s of[-1,1])m.box(3,s*2,3.6,.5,.5,3.4,DARK,DARK);m.box(-23,0,3.6,3.4,3.8,5.4,WHITE,0xf5f6f3,.94);m.box(-22.4,0,8,3,4.3,1.1,0x25343c,WHITE);m.box(-26.6,0,3.6,1.1,1.2,7.4,o.paint,BLACK);m.box(-22,0,9.2,.3,.3,3,WHITE,WHITE)},
 rig(m,h,o){for(const a of[-6,6])for(const b of[-6,6])m.box(a,b,0,.9,.9,8,0xb7702c,YEL);m.box(0,0,8,9,8.4,1.6,0x737b80,0x8b9398);m.box(-4.6,3,9.6,3.2,3.6,3.6,WHITE,0xdfe4e2);m.box(3,-1,9.6,2.6,2.6,15,0xa7532d,0xcf6b38,.22);m.box(6.4,5.8,9.6,2.7,2.7,.4,0x3b454b,0x5a666d);m.box(-8.6,-7,9.6,.4,.4,8,DARK,DARK);m.box(-8.6,-7,17.6,.9,.9,2.2,0xffb04a,0xffe39a,.2)}
});
Object.assign(F.size,{carrier:98,destroyer:72,sub:58,tankship:70,rig:58});
/* ---------------- who holds the strait ---------------- */
const close0=M.closeStrait;
M.cvFree=function(n){return this.carrierReady(n)?this.carriers(n).find(c=>this.cvUp(n,c)&&!this.cvPassengers(n,c).length&&this.cvPost(n,c)===null):null};
/* the strait a carrier sits in, if any */
M.cvPost=function(n,c){for(const l in this.S.st||{}){const z=this.S.st[l];if(z.by===n.i&&z.cv===c.id)return +l}return null};
/* the carrier across a closed strait: gone if she was sunk, sent home or put in dry dock */
M.cvAt=function(l){const z=this.closed(l);if(!z||z.cv==null)return null;const n=this.n(z.by),c=(n.cv||[]).find(c=>c.id===z.cv);return c&&this.cvUp(n,c)?c:null};
M.postCarrier=function(l){const z=this.closed(l);if(!z||this.cvAt(l))return null;const n=this.n(z.by),c=this.cvFree(n);if(!c)return null;z.cv=c.id;this.emit('map');return c};
M.closeStrait=function(i,l,why){const had=this.closed(l),n=this.n(i),c=had?null:this.cvFree(n);
 const r=close0.call(this,i,l,c?`${why||'Ships of every flag are being turned back.'} The carrier ${c.nm} and her escorts are lying across the channel.`:why);const z=this.closed(l);if(!had&&z&&c)z.cv=c.id;return r};
/* a carrier across the channel turns back more than patrol boats do */
const acc=M.access;M.access=function(a,b){let v=acc.call(this,a,b);if(!v||!this.S.st)return v;for(const k in this.S.st){const z=this.S.st[k];if(z.cv!=null&&this.cvAt(+k)&&!this.pal(a,z.by)&&!this.pal(b,z.by))v*=.9}return v};
/* goods find another way round, or stay in port */
D.laneShut=(sim,a,b,e)=>{if(!e.sea||!sim.S.st)return false;const z=sim.closed(e.lane);return !!z&&!sim.pal(a,z.by)&&!sim.pal(b,z.by)};
/* ---------------- where everything floats, worked out once for each world ---------------- */
const wet=(G,x,y)=>!G.land.some(c=>Math.abs(c.x-x)<120&&Math.abs(c.y-y)<120&&D.inPoly(c.poly,x,y));
function passage(G,q){
 const K=G._pass??={};if(K[q.l])return K[q.l];
 const l=G.lanes[q.l],a=G.land[l.a],b=G.land[l.b],p=u=>{const v=1-u;return[v*v*a.x+2*u*v*l.cx+u*u*b.x,v*v*a.y+2*u*v*l.cy+u*u*b.y]};
 /* the widest stretch of open water on the crossing */
 let best=[.45,.55],s=null;for(let i=0;i<=40;i++){const w=i<40&&wet(G,...p(i/40));if(w&&s===null)s=i/40;if(!w&&s!==null){if(i/40-s>best[1]-best[0])best=[s,(i-1)/40];s=null}}
 const[u0,u1]=best,A=p(u0),B=p(u1),span=Math.max(26,Math.hypot(B[0]-A[0],B[1]-A[1])),um=(u0+u1)/2,mid=p(um),ang=Math.atan2(B[1]-A[1],B[0]-A[0]);
 const nx=-Math.sin(ang),ny=Math.cos(ang),wait=[];const r=new D.Rng('queue'+G.seed+q.l);
 for(const side of[-1,1])for(let i=0;i<14&&wait.filter(w=>w.s===side).length<3;i++){const d=r.r(44,120),o=r.r(-.42,.42)*span,x=mid[0]+nx*d*side+Math.cos(ang)*o,y=mid[1]+ny*d*side+Math.sin(ang)*o;
  if([[0,0],[16,0],[-16,0],[0,16],[0,-16]].every(k=>wet(G,x+k[0],y+k[1]))&&!wait.some(w=>Math.hypot(w.x-x,w.y-y)<30))wait.push({x,y,s:side,a:Math.atan2(-ny*side,-nx*side)+r.r(-.5,.5),t:r.chance(.6)?'tankship':'cargo'})}
 const mines=[];for(let i=0;i<9;i++){const u=u0+(u1-u0)*(.06+.88*i/8),m=p(u),s=i%2?1:-1;mines.push([m[0]+nx*(13+4*(i%3))*s,m[1]+ny*(13+4*(i%3))*s])}
 return K[q.l]={p,u0,u1,mid,ang,span,wait,mines};
}
D.passage=passage;
/* open water next to a country's first port: x, y, and the way along the coast */
function berth(m,n){
 const S=m.S,G=m.G,K=G._berth??={};
 const port=S.R.find(r=>r.owner===n.i&&r.ctrl===n.i&&G.land[r.id].coast);if(!port)return null;if(K[port.id])return K[port.id];
 const a=G.land[port.id];let best=null,s=-1;for(const i of a.nb){const b=G.cells[i];if(!b||b.land)continue;const gap=Math.min(...G.land.map(c=>Math.hypot(c.x-b.x,c.y-b.y)));if(gap>s){s=gap;best=b}}
 if(!best)return null;const dx=best.x-a.x,dy=best.y-a.y,l=Math.hypot(dx,dy)||1;return K[port.id]={x:a.x+dx*1.12,y:a.y+dy*1.12,ux:dx/l,uy:dy/l,a:Math.atan2(dx,-dy)};
}
/* ---------------- drawing ---------------- */
function ship(m,g,t,x,y,ang,n,k,o={}){
 const[X,Y]=m.screen(x,y,-8),R=60*k;if(X<-R||Y<-R||X>m.w+R||Y>m.h+R)return null;
 const still=D.display.reduced,bob=still?0:Math.sin(m.t*1.3+x*.05)*.5,a=ang+m.yaw*Math.PI/180;
 g.save();g.translate(X,Y+bob);g.scale(k,k);
 g.save();g.scale(1,m.up);g.rotate(a);
 const L=o.L||26,W=o.W||5;g.fillStyle='rgba(3,16,30,.30)';g.beginPath();g.ellipse(-1,3,L*1.04,W*1.5,0,0,TAU);g.fill();
 if(o.go){const f=g.createLinearGradient(L,0,-L*2.3,0);f.addColorStop(0,'rgba(225,246,252,.75)');f.addColorStop(1,'rgba(225,246,252,0)');g.strokeStyle=f;g.lineWidth=1.5;for(const s of[-1,1]){g.beginPath();g.moveTo(L,0);g.quadraticCurveTo(L*.5,s*W*1.4,-L*.8,s*W*1.7);g.lineTo(-L*2.2,s*W*3);g.stroke()}g.lineWidth=W*.9;g.beginPath();g.moveTo(-L,0);g.lineTo(-L*2,0);g.stroke()}
 else{g.strokeStyle='rgba(215,240,248,.45)';g.lineWidth=1.1;g.beginPath();g.ellipse(0,0,L*1.05,W*1.35,0,0,TAU);g.stroke()}
 g.restore();
 F.draw(g,t,[n.col,n.col2],0,0,1,a,a,m.tilt);g.restore();return[X,Y+bob];
}
function flag(g,X,Y,n,k,txt){
 g.save();g.fillStyle='#0a1a28';g.fillRect(X-.6,Y-15*k,1.2,15*k);g.fillStyle=n.col;g.strokeStyle='#06141fcc';g.lineWidth=1;g.beginPath();g.rect(X+.6,Y-15*k,11*k,6.4*k);g.fill();g.stroke();g.fillStyle=n.col2;g.fillRect(X+.6,Y-13*k,11*k,2.1*k);
 if(txt){g.font='700 11px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#06141fd9';g.strokeText(txt,X,Y+9+6*k);g.fillStyle='#f3f6f4';g.fillText(txt,X,Y+9+6*k)}
 g.restore();
}
/* two jets on patrol over the group */
function patrol(m,g,x,y,n,k,seed){
 if(D.display.reduced||k<.5)return;const a=m.t*.5+seed,R=62;for(const i of[0,1]){const b=a+i*Math.PI,[X,Y]=m.screen(x+Math.cos(b)*R,y+Math.sin(b)*R*.8),h=b+Math.PI/2+m.yaw*Math.PI/180;
  g.save();g.translate(X,Y-26*k);const p=g.createLinearGradient(0,0,-Math.cos(h)*34*k,-Math.sin(h)*34*k*m.up);p.addColorStop(0,'rgba(240,248,252,.7)');p.addColorStop(1,'rgba(240,248,252,0)');g.strokeStyle=p;g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);g.lineTo(-Math.cos(h)*34*k,-Math.sin(h)*34*k*m.up);g.stroke();F.draw(g,'jet',['#8f9aa1','#59646b'],0,0,.30*k+.06,h,h,m.tilt);g.restore()}
}
const size=m=>C(m.c.z*.48,.30,1.25);
/* a carrier group off its home coast, going up and down */
/* out of the way of a closed channel */
function clear(m,b){for(const q of D.straitsOf?D.straitsOf(m.G,m.S):[]){if(!m.sim.closed(q.l))continue;const w=passage(m.G,q),d=Math.hypot(b.x-w.mid[0],b.y-w.mid[1]);if(d<130){for(const s of[1,-1])for(const r of[150,115]){const x=w.mid[0]-Math.sin(w.ang)*r*s,y=w.mid[1]+Math.cos(w.ang)*r*s;if([[0,0],[30,0],[-30,0],[0,30],[0,-30]].every(k=>wet(m.G,x+k[0],y+k[1])))return{...b,x,y}}return null}}return b}
function group(m,g,n,c,k,t){
 let b=berth(m,n);if(!b)return;const key=n.i+'/'+Object.keys(m.S.st||{}).join();const K=m.G._clear??={};b=K[key]===undefined?(K[key]=clear(m,b)):K[key];if(!b)return;const z=size(m),run=D.display.reduced?0:Math.sin(t*.09+n.i+k*2),fwd=D.display.reduced||Math.cos(t*.09+n.i+k*2)>0,h=b.a+(fwd?0:Math.PI),off=k*34,x=b.x+b.ux*off+Math.cos(b.a)*run*26,y=b.y+b.uy*off+Math.sin(b.a)*run*26;
 const u=Math.cos(h),v=Math.sin(h),pos=(p,q)=>[x+u*p-v*q,y+v*p+u*q];
 if(m.c.z>.42){const e=Math.min(3,Math.max(1,Math.round((n.navy||0)/5)));for(const[p,q]of[[34,-15],[-30,17],[30,19]].slice(0,e))ship(m,g,'destroyer',...pos(p,q),h,n,z*.72,{go:1,L:27,W:4});if(n.subs>0&&m.c.z>.7)ship(m,g,'sub',...pos(-38,-14),h,n,z*.6,{go:1,L:20,W:3})}
 const P=ship(m,g,'carrier',x,y,h,n,z,{go:1,L:39,W:9});if(P){flag(g,P[0],P[1]-6*z,n,C(z*1.1,.6,1.2),m.c.z>.75?c.nm:'')}
 if(m.c.z>.55)patrol(m,g,x,y,n,z,n.i*1.7+k);
}
/* the line across a closed strait: a carrier broadside in the channel, destroyers either side, mines, and everybody else waiting */
function line(m,g,q,z,t){
 const w=passage(m.G,q),n=m.S.N[z.by],c=m.sim.cvAt(q.l),Z=m.c.z,big=c?84:60,k=C(w.span*Z*(c?.62:.34)/big,.30,1.25),[X,Y]=m.screen(...w.mid,-8);if(X<-160||Y<-160||X>m.w+160||Y>m.h+160)return;
 if(Z>.4){const near=C((Z-.4)*4,0,1);g.save();g.globalAlpha=near;for(const o of w.wait){const s=ship(m,g,o.t,o.x,o.y,o.a,{col:'#8d6b52',col2:'#5d4636'},C(Z*.40,.3,.95),{L:27,W:5});if(s&&Math.sin(m.t*2.4+o.x)>0){g.fillStyle='#ffd27a';g.beginPath();g.arc(s[0],s[1]-9*C(Z*.4,.3,.95),1.6,0,TAU);g.fill()}}
  for(const[x,y]of w.mines){const[a,b]=m.screen(x,y,-8),r=C(Z*1.7,1.3,3.4);g.fillStyle='rgba(3,16,30,.4)';g.beginPath();g.ellipse(a,b+r*.6,r*1.3,r*.6,0,0,TAU);g.fill();g.fillStyle='#20272c';g.beginPath();g.arc(a,b,r,0,TAU);g.fill();g.fillStyle=Math.sin(m.t*3+x)>.2?'#ff5a3c':'#7c2a1e';g.beginPath();g.arc(a,b-r*.4,r*.42,0,TAU);g.fill()}g.restore()}
 const e=c?[.17,.83]:[.2,.5,.8],drift=D.display.reduced?0:Math.sin(m.t*.35)*.012;for(const[i,f]of e.entries()){const u=w.u0+(w.u1-w.u0)*(f+drift*(i%2?-1:1)),p=w.p(u);ship(m,g,'destroyer',p[0],p[1],w.ang+(i%2?Math.PI:0)+(c?.5*(i?1:-1):.16),n,c?k*.74:k,{L:27,W:4})}
 if(c){const P=ship(m,g,'carrier',...w.mid,w.ang,n,k,{L:39,W:9});if(P)flag(g,P[0],P[1]-6*k,n,C(k*1.1,.6,1.2),Z>.62?c.nm:'');if(Z>.5)patrol(m,g,...w.mid,n,k,q.l)}
}
/* warships off the ports of whoever is losing the war at sea */
function ports(m,g,t){
 for(const w of m.S.wars||[]){if(!w.blk)continue;const A=w[w.blk.by],B=w.blk.by==='A'?w.B:w.A,n=m.S.N[A?.[0]];if(!n?.alive)continue;
  for(const i of(B||[]).slice(0,3)){const b=m.S.N[i]?.alive&&berth(m,m.S.N[i]);if(!b)continue;const z=size(m)*.8;for(const s of[-1,0,1]){const f=D.display.reduced?0:Math.sin(t*.2+s*2)*7;ship(m,g,'destroyer',b.x+b.ux*30+Math.cos(b.a)*(s*34+f),b.y+b.uy*30+Math.sin(b.a)*(s*34+f),b.a+(s>0?Math.PI:0),n,z,{L:27,W:4,go:1})}
   if(m.c.z>.5){const[X,Y]=m.screen(b.x+b.ux*30,b.y+b.uy*30,-8);g.save();g.font='700 11px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#5a1408e6';g.strokeText('Port blockade',X,Y+24);g.fillStyle='#ffd9c4';g.fillText('Port blockade',X,Y+24);g.restore()}}}
}
D.drawCarriers=function(m,g,t){
 D.drawZones?.(m,g,t);const S=m.S;if(!D.ui.live&&!m.showSea)return;
 for(const n of S.N){if(!n.alive||!n.cv?.length)continue;n.cv.filter(c=>!c.stay&&!(c.fix>S.day)&&!(c.hp<=.1)&&m.sim.cvPost(n,c)==null).slice(0,2).forEach((c,k)=>group(m,g,n,c,k,t))}
 if(D.straitsOf)for(const q of D.straitsOf(m.G,S)){const z=m.sim.closed(q.l);if(z)line(m,g,q,z,t)}
 ports(m,g,t);
};
/* ---------------- on land: what a region has besides its town ---------------- */
/* air base, naval yard, silos, radar, oil, sun and wind. Looked at once a month */
D.assets=function(S,G,sim){
 const key=Math.floor(S.day/30)+'|'+S.R.map(r=>r.ctrl).join('');if(S===D.assets.S&&key===D.assets.key)return D.assets.v;
 const v={},add=(r,k)=>(v[r]??=[]).push(k),h=(r,s)=>D.hash(S.seed+s+r);
 for(const n of S.N){if(!n.alive)continue;const own=S.R.filter(x=>x.owner===n.i&&x.ctrl===n.i&&x.dev<.6),flat=own.filter(x=>x.id!==n.cap&&!['mount','hills','marsh'].includes(G.land[x.id].terr)),A=S.armies.filter(a=>a.n===n.i).flatMap(a=>a.u),wings=A.filter(u=>['air','helo','swarm','scout'].includes(u.t)).length;
  const pick=(L,s)=>L.filter(x=>!v[x.id]).sort((a,b)=>h(a.id,s)-h(b.id,s))[0];
  if(wings||n.cv?.length)for(let i=0;i<(own.length>7?2:1);i++){const x=pick(flat,'air'+i);if(x)add(x.id,'air')}
  if((n.navy||0)>0||n.cv?.length){const x=own.find(x=>G.land[x.id].coast);if(x)add(x.id,'port')}
  if(sim.stock?.(n)>0||n.deterrent){const x=pick(flat,'silo')||pick(own,'silo');if(x)add(x.id,'silo')}
  if((n.program?.level?.space||0)>0||n.space){const x=pick(own.filter(x=>G.land[x.id].terr!=='mount'),'radar');if(x)add(x.id,'radar')}
  if(own.length>4){const x=pick(flat.filter(x=>x.inf>=2),'green');if(x)add(x.id,G.land[x.id].terr==='desert'?'solar':'wind')}
 }
 for(const x of S.R)if(x.res==='oil'||x.res==='gas')add(x.id,'oil');
 D.assets.S=S;D.assets.key=key;return D.assets.v=v;
};
/* a level piece of ground in the cell, away from the town, the lake and its neighbors' borders */
function plot(G,c,lake,used,want){
 let best=null,s=-1e9;for(let i=0;i<28;i++)for(const d of[23,28,33]){const a=i/28*TAU,x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;if(!D.inPoly(c.poly,x,y))continue;let e=1e9;for(const p of c.poly)e=Math.min(e,Math.hypot(p[0]-x,p[1]-y));if(lake&&Math.hypot((x-lake.x)/lake.rx,(y-lake.y)/lake.ry)<1.5)continue;if(used.some(u=>Math.hypot(u[0]-x,u[1]-y)<17))continue;
  const v=Math.min(e,14)+(want?want[0]*Math.cos(a)*16+want[1]*Math.sin(a)*16:0);if(v>s){s=v;best=[x,y,a]}}
 if(best)used.push(best);return best;
}
D.baseMesh=function(G,c,L,land,lake,owner){
 const m=new D.Mesh(c),used=[],paint=parseInt(owner.slice(1),16);
 const pad=(x,y,w,d,col,top,h=.4)=>{const z=Math.max(...[[0,0],[w,d],[-w,d],[w,-d],[-w,-d]].map(p=>land.height?.(x+p[0],y+p[1])||0))+h;m.box(x,y,-1,w,d,z+1,col,top);return z};
 for(const k of L){
  const sea=c.nb.map(i=>G.cells[i]).find(b=>b&&!b.land);
  if(k==='port'&&sea){const dx=sea.x-c.x,dy=sea.y-c.y,l=Math.hypot(dx,dy),u=dx/l,v=dy/l;let e=8;while(e<l&&D.inPoly(c.poly,c.x+u*e,c.y+v*e))e+=1;
   /* piers over the water, a crane, sheds, and two gray hulls alongside */
   const X=c.x+u*e,Y=c.y+v*e,box=(a,b,z,w,d,h,q,p,tp)=>{/* boxes are square to the map, so long shapes are made of short ones */const n=Math.max(1,Math.round(w/d)),r=w/n;for(let i=0;i<n;i++){const s=-w+r+i*2*r;m.box(X+u*(a+s)-v*b,Y+v*(a+s)+u*b,z,r*1.12,r*1.12,h,q,p,tp)}};
   for(const b of[-9,9]){box(7,b,-8,13,1.5,8.4,0x7d7f7c,0x9b9c97);box(8,b+4,-8,10,1.7,2.6,0x7b868d,0x6b747a);box(8,b+4,-5.6,3.4,1.3,3,HAZE,HAZE2);box(8.6,b+4,-2.8,.6,.6,4,HAZE,WHITE)}
   box(-3,0,0,6,2.6,2.4,0x9aa3a6,0x5c7685);box(2,9,.4,1,1,7,0xd08a2e,YEL);box(6,9,7,5,.7,.8,0xd08a2e,YEL);continue}
  if(k==='oil'&&sea&&c.coast){const x=c.x+(sea.x-c.x)*.9,y=c.y+(sea.y-c.y)*.9;const b=new D.Mesh(c);F.extra.rig(b,b,{paint,dark:0,pale:0});for(let i=0;i<b.data.length;i+=7)m.data.push(b.data[i]*.5+x,b.data[i+1]*.5+y,b.data[i+2]*.62-8,b.data[i+3],b.data[i+4],b.data[i+5],0);continue}
  const p=plot(G,c,lake,used);if(!p)continue;const[x,y]=p;
  if(k==='air'){const z=pad(x,y,11.5,6.4,0x6f7a5c,0x7f8a68,.1);m.box(x,y+3.2,z,11,1.35,.12,0x3c4044,0x4b5055);m.box(x,y+.1,z,9.6,.55,.1,0x3c4044,0x565c60);for(const a of[-7,7])m.box(x+a,y+1.6,z,.5,1.6,.1,0x3c4044,0x565c60);for(let i=-4;i<=4;i++)m.box(x+i*2.3,y+3.2,z+.13,.62,.11,.04,WHITE,WHITE);
   for(const a of[-7.4,-3.6]){m.box(x+a,y-4,z,1.6,1.35,1.5,0x8d968f,0xaab3ab,.86)}m.box(x+7.8,y-4,z,.62,.62,3.6,0xcfd3cf,0xdfe3df);m.box(x+7.8,y-4,z+3.6,.95,.95,.9,0x2c4450,WHITE);for(let i=0;i<4;i++){const b=new D.Mesh(c);jet(b,0,0,0,-1.57,0xc6ccd0);for(let j=0;j<b.data.length;j+=7)m.data.push(b.data[j]*.42+x+.4+i*1.9,b.data[j+1]*.42+y-1.7,b.data[j+2]*.5+z+.15,b.data[j+3],b.data[j+4],b.data[j+5],0)}m.box(x-10.4,y-5,z,.12,.12,3,WHITE,WHITE);m.box(x-9.7,y-5,z+2.2,.7,.08,.7,paint,paint);m.shadow(x,y-4,8,1.4,1.6)}
  if(k==='silo'){const z=pad(x,y,7,5.4,0x7b7a68,0x8b8a74,.1);for(const[a,b]of[[-4,-2.6],[0,-2.6],[4,-2.6],[-4,2.4],[0,2.4]]){m.round(x+a,y+b,z,[[1.35,0],[1.35,.35]],0xa9aaa2,10);m.round(x+a,y+b,z+.35,[[.8,0],[.8,.12]],0x2b2f31,8)}m.box(x+4.6,y+2.4,z,1.3,1,1.2,0x9aa39b,0xb3bbb2)}
  if(k==='radar'){const z=pad(x,y,4.6,4.2,0x7b7f74,0x8f9386,.1);m.round(x-1.6,y,z,[[1.9,0],[2.2,1.4],[1.7,2.9],[.6,3.8]],WHITE,12);m.box(x+2.6,y+1.6,z,1,.9,1.3,0x9aa39b,0xc3cac0);m.box(x+2.6,y-1.8,z,.15,.15,4.6,0xb84c3a,WHITE);m.shadow(x-1.6,y,2,2,3)}
  if(k==='oil'){const z=pad(x,y,6,4.6,0x8a7a5a,0x97865f,.1);for(const a of[-3.4,0,3.4]){m.box(x+a,y+1.8,z,.2,.2,2.2,DARK,DARK);m.box(x+a,y+1.2,z+2.1,.18,1.6,.3,0xb8572f,0xd66b3a);m.box(x+a,y-.6,z+1.2,.35,.35,1,0xb8572f,0xd66b3a)}for(const a of[-3,.6])m.round(x+a,y-2.6,z,[[1.25,0],[1.25,1.5]],WHITE,10);m.box(x+4.4,y-2.4,z,.75,.75,7,0x9a5030,0xc7683c,.2)}
  if(k==='solar'){const z=pad(x,y,7,4.8,0xb79a6a,0xc4a877,.05);for(let i=-2;i<3;i++)for(let j=-1;j<2;j++)m.box(x+i*2.6,y+j*2.9,z,1.1,1,.35,0x26405f,0x2f5a8c)}
  if(k==='wind')for(const[a,b]of[[-5,2],[0,-2],[5,2]]){const z=(land.height?.(x+a,y+b)||0);m.box(x+a,y+b,z-1,.22,.22,8.4,WHITE,WHITE,.6);for(let i=0;i<3;i++){const q=.5+i*TAU/3,s=Math.sin(q)*3.1,w=Math.cos(q)*3.1;m.face([x+a,y+b-.3,z+7.2],[x+a+w-.25*Math.sin(q),y+b-.3,z+7.2+s],[x+a+w*.3+.4*Math.sin(q),y+b-.3,z+7.2+s*.3-.4*Math.cos(q)],WHITE)}m.shadow(x+a,y+b,.3,.3,7)}
 }
 return m.finish();
};
})(globalThis.D);
