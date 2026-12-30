// Meridian • deep space and autonomous combat
(function(D){
'use strict';
const U=D.ui,M=D.Sim.prototype,B=D.Battle.prototype,K=D.K3;
const missions=[
 ['Selene','Lunar reconnaissance',4,24,'Survey the lunar south pole and return 3 silicon.','silicon',3],
 ['Shackleton','Moon base',12,65,'Build a permanent station. Receive 2 water and 1 metal monthly.','metal',4],
 ['Ares','Mars expedition',17,120,'Return 8 silicon and unlock autonomous repair for combat robots.','silicon',8],
 ['Europa','Jovian exploration',24,210,'Return 12 water and unlock a permanent research link producing 1 chip monthly.','water',12]
];
const mission=n=>n.deepSpace??={stage:0};
M.launchDeep=function(){
 const n=this.me;if(!this.authorizeTreasury(n))return false;
 const o=mission(n),m=missions[o.stage];
 if(!m||o.due||n.ec.tre<m[2]||n.hz.stock.chips<1||!this.sats(n,'surv'))return false;
 D.payOnce(n,'space',m[2]);n.hz.stock.chips--;o.due=this.S.day+m[3];return true
};
const day=M.dayParts;
M.dayParts=function*(){
 const d=this.S.day;yield* day.call(this);if(d===this.S.day)return;
 for(const n of this.live()){
  const o=n.deepSpace;if(!o)continue;
  const q=n.hz.stock;
  if(o.due&&this.S.day>=o.due&&this.sats(n,'surv')){
   const m=missions[o.stage++];delete o.due;q[m[5]]+=m[6];
   const title=m[0]+' · mission complete';
   this.news('tech',n.i,title,[m[4]],{i:3,hist:true});
   if(n===this.me){const j=this.S.orbit2100.journal;j.unshift({date:this.date(),title,body:m[4]});j.length=Math.min(j.length,18)}
  }
  if(this.S.day%30===0&&o.stage>=2){q.water+=2;q.metal++;if(o.stage===4)q.chips++}
 }
};
U.ACT.deepFlight=()=>{
 const s=U.sim;if(!s.launchDeep())return U.toast('Requires head of government, reserves and an active surveillance satellite');
 U.hud();U.panel();U.autosave(1);U.toast('Meridian · flight launched')
};
function sky(s){
 const n=s.me,o=mission(n),m=missions[o.stage],p=m&&o.due?D.clamp(1-(o.due-s.S.day)/m[3],0,1):0;
 const title=m?m[0]:'Europa',link=s.sats(n,'surv');
 const x=44+234*p,y=96-64*Math.sin(Math.PI*p);
 return `<section class="nova"><small>OCV MERIDIAN　 /　 DEEP SPACE</small>
 <svg viewBox="0 0 326 142" role="img" aria-label="Expedition route to ${title}">
 <defs><radialGradient id="luna" cx=".22" cy=".24" r=".8"><stop stop-color="#fff9e9"/><stop offset=".6" stop-color="${o.stage===2?'#e4754d':'#9fb6d3'}"/><stop offset="1" stop-color="#122039"/></radialGradient>
 <radialGradient id="ocean"><stop stop-color="#08468e"/><stop offset=".88" stop-color="#157ed6"/><stop offset="1" stop-color="#89faff"/></radialGradient></defs>
 ${Array.from({length:54},(_,i)=>'<circle cx="'+i*83%325+'" cy="'+i*i*17%139+'" r="'+(.4+i%4*.2)+'" fill="#acf0ff"/>').join('')}
 <path d="M44 96 Q161 -32 278 96" stroke="#72deff" stroke-dasharray="3 5" fill="none"/>
 <circle cx="9" cy="140" r="64" fill="url(#ocean)"/>
 <circle cx="278" cy="96" r="43" fill="url(#luna)"/>
 <g fill="#132940" opacity=".25"><circle cx="260" cy="83" r="8"/><circle cx="283" cy="109" r="13"/><circle cx="256" cy="105" r="4"/><circle cx="289" cy="73" r="6"/></g>
 ${o.due?'<path transform="translate('+x+' '+y+') rotate('+(p*100-50)+')" d="M10 0L-6 -6L-3 0L-6 6Z" fill="#ffcf76"/>':''}</svg>
 <h2>${title} · ${m?m[1]:'Network complete'}</h2>
 <p>${m?m[4]:'All four expeditions completed.'}</p>
 ${m?o.due?'<progress value="'+p+'" max="1"></progress><p>'+(link?'Arrival '+s.date(o.due):'Awaiting surveillance uplink')+'</p>':'<button class="btn" data-a="deepFlight">Launch · $'+m[2]+'B · 1 chip · '+m[3]+' days</button>'+(link?'':'<p>Surveillance satellite offline</p>'):''}
 <p>${o.stage>=2?'Moon base online · +2 water and +1 metal monthly':'Moon base · awaiting construction'}${o.stage>=3?'<br>Robot repair online':''}${o.stage===4?'<br>Europa · +1 chip monthly':''}</p></section>`
}
for(const key of ['mil_orbit2100','mil_space']){
 const old=U.PN[key];U.PN[key]=()=>((U.sim.me&&U.mine())?sky(U.sim):'')+old()
}
// Alternate meshes share the original skeleton and weapon sockets.
K.nova=m=>{
 m.set(0x344467,20).slab([[26,0],[-16,18],[-12,4],[-18,0],[-12,-4],[-16,-18]],0,1.2,.9);
 m.set(0x8292a9,1).prof([[26,0],[6,3],[-14,2],[-17,-1],[6,-1.8]],-2,2);
 m.set(0x39dbff,3).ball(7,2.5,0,5,1.4,1.5,10,6);
 for(const i of [-1,1]){
  m.set(0x283248,20).cyl('x',-17,.4,3*i,1.9,1,17,10);
  m.set(0x52eeff,17).cyl('x',-18,.4,3*i,1.55,1.5,1.2,10);
  m.set(0xb5d8ff,16).prof([[-5,1],[-14,7],[-16,7],[-13,1]],i*6-.35,i*6+.35)
 }
};
K.titan=m=>{
 K.V.walker.b(m);
 for(const i of [-1,1]){
  m.set(0x394764,20).box(-8,11,i*6-2,6,17,i*6+2,{x:.75});
  for(let j=0;j<3;j++)m.set(0x78efff,17).box(-6+j*3,14,i*8-.25,-4+j*3,16,i*8+.25);
  m.set(0x8290a9,1).cyl('x',-3,17,i*6,1.25,.7,16,8)
 }
};
const arsenal={
 vectorJet:{n:'Vector · Mach 12',s:'Two plasma interceptors with rapid-fire cannons.',icon:'jet',cd:54,r:165,color:'#77ffea'},
 spear:{n:'Helix hypersonic missiles',s:'Three staggered impacts. Kinetic meshes can intercept the flight.',icon:'lance',cd:51,r:64,color:'#ffb261'},
 titanDrop:{n:'Titan AI detachment',s:'An armored walker and two autonomous drone swarms. Aim at clear ground.',icon:'bolt',cd:74,r:44,color:'#a7a4ff'},
 arcNet:{n:'Arc cascade',s:'Chain lightning jumps between up to six machines, briefly disabling them.',icon:'pulse',cd:42,r:118,color:'#71edff'}
};
Object.assign(D.ABIL,arsenal);Object.assign(D.ARSENAL,arsenal);
D.flight3.spear=(p,q,g,y0)=>({m:'cruise',s:1.25,y:g+3+95*(1-q)+26*Math.sin(q*Math.PI),dz:0,dx:Math.sin(q*Math.PI*2)*10});
const ability=B.ability;
B.ability=function(k,x,y,s=0){
 if(k==='titanDrop'&&(!this.ok(x,y,'trk')||this.units.some(v=>v.hp>0&&Math.hypot(x-v.x,y-v.y)<v.r+14)))return false;
 return ability.apply(this,arguments)
};
const launch=D.launchSupport;
D.launchSupport=function(b,k,x,y,s){
 if(k==='vectorJet'){
  const i=b.units.length;
  launch(b,'hyperJet',x,y,s);
  for(const u of b.units.slice(i)){u.sp=455;u.rt=1.65;u.dm=19;u.fuel=b.t+15}
  return true
 }
 if(!Object.hasOwn(arsenal,k))return launch(...arguments);
 b.emit('launch',{x,y,s,weapon:k,r:arsenal[k].r});
 if(k==='spear'){
  if(b.cover?.[1-s]&&b.r.chance(b.cover[1-s])){b.emit('say',{s,x,y,x2:'Mesh interception'});return true}
  for(let i=-1;i<=1;i++){
   const T=.68+.15*i;
   b.proj.push({x:260+i*115,y:s?-20:840,tx:D.clamp(x+32*i,5,515),ty:D.clamp(y-14*i,5,815),t:T,T,dm:176,spl:45,s,vs:[.85,1,1.25,0],bomb:1,weapon:k})
  }
 }else if(k==='titanDrop'){
  for(let i=-1;i<=1;i++){
   const u=b.mk(i?'swarm':'walker',s,D.clamp(x+i*33,12,508),y,{i:-1,x:18,h:1});
   u.mode='adv';if(!i){u.titan=true;u.hp=u.mx*=1.35;u.dm*=1.3;u.rg*=1.2}
  }
 }else{
  let prev=null;
  for(let j=0;j<6;j++){
   let target=null,d=prev?94:118;
   for(const v of b.units){
    if(v.hp<=0||v.s===s||!v.ar||v.arcAt===b.t)continue;
    const a=Math.hypot(x-v.x,y-v.y);if(a<d){target=v;d=a}
   }
   if(!target)break;
   target.arcAt=b.t;target.offline=Math.max(target.offline||0,b.t+3);
   (b.rays??=[]).push({x:target.x,y:target.y,from:prev,color:'#65eaff',end:b.t+.55});
   x=target.x;y=target.y;prev={x,y};b.hurt(target,105-j*9,s)
  }
 }
 return true
};
const battle=D.battleFrom;
D.battleFrom=function(s,f,side){
 const b=battle.apply(this,arguments);
 b.repair=(side==='A'?[f.an,f.bn]:[f.bn,f.an]).map(i=>s.n(i).deepSpace?.stage>=3);
 return b
};
const brain=B.brain;
B.brain=function(s,dt){
 if(s===1&&this.c.sides[s].ai&&this.cd1.strike<=0&&!(this.nextNova>this.t)){
  this.nextNova=this.t+4;
  const foe=this.units.find(v=>!v.s&&v.hp>0&&v.y>0&&v.y<820&&v.ar);
  if(foe){
   const key=foe.ar===3?'vectorJet':this.r.pick(['arcNet','spear']);
   if(this.ability(key,foe.x,foe.y,1))this.cd1.strike=arsenal[key].cd
  }
 }
 return brain.call(this,s,dt)
};
const step=B.step;
B.step=function(dt){
 step.call(this,dt);
 if(this.phase!=='fight'||this.nextBot>this.t)return;
 this.nextBot=this.t+1;
 for(const u of this.units){
  if(u.hp<=0||u.offline>this.t||!['walker','swarm','scout'].includes(u.t))continue;
  if(this.repair?.[u.s]&&this.t-u.hit>4)u.hp=Math.min(u.mx,u.hp+3);
  if(u.titan&&u.mode!=='gone'){
   for(const v of this.units)if(v.hp>0&&v.s===u.s&&v.t==='swarm'&&Math.hypot(v.x-u.x,v.y-u.y)<110)v.hp=Math.min(v.mx,v.hp+5)
  }
 }
};
})(globalThis.D);
