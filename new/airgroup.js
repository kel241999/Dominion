/* ==== airgroup.js ==== Fighter sections & fleet ordnance, on simulation time. */
(function(D){
'use strict';
const B=D.Battle.prototype,F=D.FleetBattle.prototype,C=D.clamp,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const support={
 paraDrop:{n:'Airborne team',icon:'jet',s:'Two human paratroopers and a combat robot descend together. Choose clear ground.',cd:67,r:30,color:'#8be4ba'},
 capJet:{n:'Fighter patrol',icon:'jet',s:'Two fighters patrol a sector for 24s. Hunt aircraft first, then strafe.',cd:48,r:165,color:'#73ddff'},
 sweepJet:{n:'Strike fighters',icon:'jet',s:'Two fast jets make cannon passes against ground units for 16s.',cd:41,r:124,color:'#f8c680'},
 jammer:{n:'Electronic warfare',icon:'jet',s:'A jamming aircraft disrupts hostile vehicles and air defenses for 15s.',cd:39,r:112,color:'#bcafff'},
 barrage:{n:'Howitzer barrage',icon:'salvo',s:'Five delayed shells hit the area and slow surviving vehicles.',cd:33,r:73,color:'#ffb675'},
 incendiary:{n:'Incendiary mortars',icon:'salvo',s:'A short line of burning ground denies a crossing.',cd:37,r:52,color:'#ff8c55'}
};
Object.assign(D.ARSENAL,support);Object.assign(D.ABIL,support);
D.dropSites=function(b,x,y){
 const team=['ranger','ranger','walker'],places=[];
 for(const [i,t] of team.entries()){
   const spots=[[0,0],[-21,8],[21,8],[0,-25],[-32,-19],[32,-19],[0,32]];
   const spot=spots.map(([dx,dy])=>({x:x+dx,y:y+dy,t})).find(p=>p.x>12&&p.x<508&&p.y>14&&p.y<806&&
    b.ok(p.x,p.y,D.BU[t].k)&&!places.some(q=>dist(q,p)<18)&&!b.units.some(q=>q.hp>0&&dist(q,p)<q.r+5));
   if(!spot)return null;
   places.push({...spot,delay:2.5+i*.5});
 }
 return places;
};
const battleStep=B.step;
B.step=function(dt){
 battleStep.call(this,dt);
 if(this.phase!=='fight'||!this.airDrops?.length)return;
 for(const p of this.airDrops)if(!p.landed&&this.t>=p.due){
   p.landed=true;
   const u=this.mk(p.t,p.s,p.x,p.y,{i:-1,x:12,h:1});
   u.mode='adv';u.airborne=true;
   this.emit('say',{x:p.x,y:p.y,s:p.s,x2:p.t==='walker'?'Robot landed':'Paratrooper landed'});
 }
 this.airDrops=this.airDrops.filter(p=>!p.landed);
};
D.launchSupport=function(b,k,x,y,s){
 const a=support[k];if(!a)return false;
 b.emit('launch',{x,y,r:a.r,weapon:k,s});
 if(k==='paraDrop'){
  const sites=D.dropSites(b,x,y);if(!sites)return false;
  (b.airDrops??=[]).push(...sites.map(p=>({...p,s,due:b.t+p.delay})));return true
 }
 if(k==='barrage'||k==='incendiary'){
  const fire=k==='incendiary';
  for(let i=0;i<5;i++){
   const tx=C(x+(fire?(i-2)*26:i?Math.cos(i*2.7)*48:0),5,515),ty=C(y+(fire?0:i?Math.sin(i*2.7)*47:0),8,812);
   const t=1.2+i*.33;
   b.proj.push({x:tx-64,y:s?-20:840,tx,ty,t,T:t,dm:fire?44:85,spl:fire?37:46,s,vs:fire?[1.3,1,.35,0]:[1,1,1.12,0],arc:true,burn:fire,shock:fire?0:1.8});
  }
 }else{
  const jammer=k==='jammer',patrol=k==='capJet';
  for(let j=0;j<(jammer?1:2);j++){
   const u=b.mk('air',s,C(x+(j?47:-47),27,493),s?15:805,{i:-1,x:0,h:1},1);
   Object.assign(u,{flight:k,center:{x,y},mode:'adv',fuel:b.t+(jammer?15:patrol?24:16),wing:j,
    sp:jammer?96:152,rg:patrol?175:128,rt:5.5,hp:jammer?180:145,mx:jammer?180:145,
    dm:patrol?9:12,vs:patrol?[.48,.49,.23,1.58]:[1.1,1,.64,.38],r:14,spl:0,sh:0,
    a:s?Math.PI/2:-Math.PI/2,go:0,bank:0,modules:[],ward:0,cd:0});
   b.emit('say',{x:u.x,y:u.y,s,x2:jammer?'Jammer airborne':j?'Wingman':'Fighters inbound'})
  }
 }
 return true
};
const act=B.unit_;
B.unit_=function(u,dt){
 if(!u.flight)return act.call(this,u,dt);
 if(this.t>=u.fuel){this.leave(u);return}
 const jam=u.flight==='jammer',cap=u.flight==='capJet',off=u.offline>this.t;
 u.cd-=dt;u.go-=dt;
 if(u.go<=0||u.tg?.hp<=0){
  u.go=.18;u.tg=null;let best=Infinity;
  for(const v of this.units){
   if(v.s===u.s||v.hp<=0||v.y<0||v.y>820||v.ls<0)continue;
   if(jam){
    if(!off&&v.ar>0&&dist(u,v)<112)v.offline=Math.max(v.offline||0,this.t+.27);
    continue
   }
   const delta=dist(v,u.center);
   if(delta>(cap?220:166))continue;
   const value=dist(u,v)+delta*.66-((v.ar===3)===cap?400:0);
   if(value<best){best=value;u.tg=v}
  }
 }
 const phase=this.t*1.45+u.wing*Math.PI,uTurn=u.wing?1:-1;
 const hold={x:C(u.center.x+Math.cos(phase)*71,22,498),y:C(u.center.y+Math.sin(phase)*91,22,798)};
 const g=u.tg||hold,d=dist(g,u);
 const a=Math.atan2(g.y-u.y,g.x-u.x),old=u.a;
 let want=a+(u.tg&&d<52?uTurn*1.14:0);
 if(u.x<14||u.y<14||u.x>506||u.y>806)want=Math.atan2(410-u.y,260-u.x);
 const da=Math.atan2(Math.sin(want-old),Math.cos(want-old));
 u.bank=C(da,-.82,.82);u.a+=C(da,-dt*3.55,dt*3.55);
 u.ta=u.a;u.mv=this.t;
 const sp=u.sp*(off?.51:this.sky==='dust'||this.sky==='rain'?.85:1);
 u.x=C(u.x+Math.cos(u.a)*sp*dt,4,516);u.y=C(u.y+Math.sin(u.a)*sp*dt,4,816);
 if(!off&&u.tg&&u.cd<=0&&d<u.rg&&Math.cos(a-u.a)>.58){
  u.ta=a;this.fire(u,g,d);
 }
};
// Air-equipped opponents contest the player's first deployment. Use the
// ordinary strike timer, so a counter-patrol replaces their next airstrike.
const brain=B.brain;
B.brain=function(s,dt){
 if(s===1&&!this.c.drill&&!this.c.endless&&this.cd1.strike<=0&&
   (this.c.sides[1].cv||this.c.sides[1].units.some(u=>u.t==='air'))){
  const threat=this.units.find(u=>u.flight&&u.hp>0&&!u.s);
  if(threat&&this.ability('capJet',threat.center.x,threat.center.y,1))this.cd1.strike=48
 }
 return brain.call(this,s,dt)
};
const isAir=u=>u.k==='jet'||u.k==='strike',escort=u=>u.k==='ship'||u.k==='guard';
const systems={
 mines:['Sea mines','Deploy three temporary mine markers near an escort',24],
 sweep:['Minesweeper','Assign an escort to clear nearby hostile mine markers for 18s',22],
 flak:['CIWS burst','Close defense against aircraft',11],
 sonarNet:['Sonobuoys','Reveal submarines for 9s',21],
 depthRun:['Depth charges','Hit a detected sub',16],
 torpRun:['Heavy torpedo','Submarine attack on a hull',21],
 deckGuns:['Naval guns','Concentrate destroyer fire',13],
 patrolJet:['Fighter cover','Launch a carrier interceptor',28],
 chaff:['Decoys','Reduce incoming damage for 6s',24],
 raidJet:['Sea strike','Fighters attack the marked hull',15]
};
F.weaponInfo=function(s,k){
 const own=this.units.filter(u=>u.s===s&&u.hp>0),foe=this.units.filter(u=>u.s!==s&&u.hp>0);
 const ship=own.find(escort),sub=own.find(u=>u.k==='sub'),deck=this.deck(s),jets=own.filter(u=>u.k==='jet');
 const hulls=foe.filter(u=>!isAir(u)&&u.k!=='sub'),mark=this.target(s),hull=hulls.includes(mark)?mark:hulls[0];
 const near=(L,u,r)=>u&&L.filter(v=>dist(v,u)<r).sort((a,b)=>dist(a,u)-dist(b,u))[0];
 const timer=Math.ceil((this.orders[s][k]||0)-this.time);
 if(timer>0)return {why:timer+'s'};
 let u=ship,v;
 switch(k){
 case 'mines':case 'sweep':v=u;break;
 case 'flak':
  for(const a of own.filter(escort)){v=near(foe.filter(isAir),a,225);if(v){u=a;break}}
  break;
 case 'sonarNet':v=u;break;
 case 'depthRun':v=foe.find(v=>v.k==='sub'&&v.vis);u=near(own.filter(escort),v,155)||ship;if(v&&u&&dist(v,u)>155)v=null;break;
 case 'torpRun':u=sub;v=hull&&sub&&dist(sub,hull)<300?hull:null;break;
 case 'deckGuns':u=near(own.filter(x=>x.k==='ship'),hull,315)||own.find(x=>x.k==='ship');v=u&&hull&&dist(u,hull)<315?hull:null;break;
 case 'patrolJet':u=deck;v=u;break;
 case 'chaff':u=ship||deck;v=u;break;
 case 'raidJet':u=jets[0];v=hull;break;
 }
 const why=!u?({torpRun:'Need sub',patrolJet:'Need carrier',raidJet:'Need fighter',deckGuns:'Need destroyer'}[k]||'Need escort'):
  !v?({depthRun:'No nearby contact',flak:'No plane in range'}[k]||'No hull in range'):'';
 return {why,u,v,jets}
};
const command=F.command;
F.command=function(s,k,v){
 if(!Object.hasOwn(systems,k))return command.call(this,s,k,v);
 if(this.out)return false;
 const z=this.weaponInfo(s,k);if(z.why)return false;
 const o=this.orders[s],u=z.u,t=z.v;
 o[k]=this.time+systems[k][2];
 if(k==='mines'){
  const hazards=this.hazards??=[];
  for(const dx of [-26,0,26])hazards.push({s,x:C(u.x+dx,12,408),y:C(u.y+(s?32:-32),12,608),until:this.time+48});
 }else if(k==='sweep'){u.sweepUntil=this.time+18;o.sweeper=u.id}
 else if(k==='sonarNet'){
  for(const a of this.units)if(a.s!==s&&a.k==='sub'&&a.hp>0){a.vis=true;a.held=Math.max(a.held||0,this.time+9)}
 }else if(k==='chaff')o.protectedUntil=this.time+6;
 else if(k==='raidJet'){for(const j of z.jets){j.task=t;j.until=this.time+8}}
 else if(k==='patrolJet'){
  const j=this.add(s,'jet',u.x,u.y,1);j.h0=j.hp;j.extra=true;j.fuel=this.time+18;j.guard=u;
 }else{
  const torp=k==='torpRun',deep=k==='depthRun';
  if(torp)u.loud=this.time;
  const amount={flak:53,torpRun:81,depthRun:65,deckGuns:44}[k];
  t.hp=Math.max(0,t.hp-amount*this.form[s]*(this.orders[t.s].protectedUntil>this.time?.48:1));
  if(!t.hp){if(isAir(t))o.air++;else o.kills++}
  if(!this.auto)this.fx.push({x:u.x,y:u.y,X:t.x,Y:t.y,t:this.time,s,hit:true,torp,deep,down:!t.hp})
 }
 return true
};
const fleetStep=F.step;
F.step=function(){
 if(!this.out&&this.hazards?.length){
  this.hazards=this.hazards.filter(m=>{
   if(m.until<=this.time)return false;
   const nearby=this.units.filter(u=>u.s!==m.s&&u.hp>0&&!isAir(u)&&u.k!=='sub');
   if(nearby.some(u=>u.sweepUntil>this.time&&dist(u,m)<82)){const o=this.orders[1-m.s];o.cleared=(o.cleared||0)+1;return false}
   const hit=nearby.find(u=>dist(u,m)<27);
   if(!hit)return true;
   hit.hp=Math.max(0,hit.hp-42);if(!hit.hp)this.orders[m.s].kills++;
   if(!this.auto)this.fx.push({x:m.x,y:m.y,X:hit.x,Y:hit.y,t:this.time,s:m.s,hit:true,down:!hit.hp});
   return false;
  });
 }
 fleetStep.call(this);
};
const choose=F.choose;
F.choose=function(u){
 if(u.extra&&u.fuel<=this.time){u.hp=0;u.returned=true;return null}
 if(u.k==='jet'&&u.until>this.time&&u.task?.hp>0)return u.task;
 if(u.guard){
  const targets=this.units.filter(v=>isAir(v)&&v.s!==u.s&&v.hp>0);
  if(targets.length)return targets.sort((a,b)=>dist(a,u)-dist(b,u))[0];
  if(u.guard.hp>0){this.fly(u,u.guard);return null}
 }
 return choose.call(this,u)
};
const fire=F.fire;
F.fire=function(u,v){
 const mod=(this.orders[v.s].protectedUntil>this.time?.48:1)*(u.until>this.time?1.45:1);
 if(mod===1)return fire.call(this,u,v);
 const dmg=u.dmg;u.dmg*=mod;
 try{return fire.call(this,u,v)}finally{u.dmg=dmg}
};
const admiral=F.admiral;
F.admiral=function(s){
 admiral.call(this,s);
 if(this.time<3||this.tick%60!==0)return;
 if(this.hazards?.some(m=>m.s!==s)&&this.command(s,'sweep'))return;
 if(this.tick%240===0&&this.command(s,'mines'))return;
 for(const k of ['flak','depthRun','torpRun','patrolJet','deckGuns','sonarNet','chaff','raidJet']){
  if(this.command(s,k))break
 }
};
D.fleetPanel=function(view){
 const b=view.b,menu=view.root.querySelector('.navWeapons');
 if(!menu)return;
 menu.innerHTML='<style>.navWeapons:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start;pointer-events:auto}.ocean .navWeapons button{height:auto;padding:14px 8px;touch-action:pan-y;white-space:normal}.ocean .navWeapons button small{display:block;letter-spacing:0;line-height:1.3;color:#aad3dc;margin-top:5px}</style>'+Object.entries(systems).map(([k,[name,desc]])=>{
  const z=b.weaponInfo(0,k);
  return '<button data-sea="'+k+'" '+(z.why?'disabled':'')+'><b>'+name+'</b><small>'+(z.why||desc)+'</small></button>'
 }).join('')+'<button data-sea="closeStores" style="grid-column:1/-1">Back to fleet</button>';
};
D.fleetMenu=function(view,k){
 const menu=view.root.querySelector('.navWeapons');
 if(k==='stores'&&menu.hidden){
  view.before=view.pause;view.pause=true;D.fleetPanel(view);menu.hidden=false;return true
 }
 if(menu.hidden)return false;
 if(k!=='closeStores'&&(!Object.hasOwn(systems,k)||!view.b.command(0,k)))return true;
 if(systems[k]){D.audio.play(k==='patrolJet'?'jet':'tap');view.say=[systems[k][0]+' deployed',view.b.time+3]}
 menu.hidden=true;view.pause=view.before;view.draw();view.hud();return true
};
})(globalThis.D);
