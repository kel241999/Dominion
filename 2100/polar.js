// Meridian • national systems and polar shipping. Dates use the campaign clock.
(function(D){
'use strict';
const M=D.Sim.prototype,B=D.Battle.prototype,U=D.ui;
const net=n=>n.polar??={down:{},gear:{}};
const down=(s,n,k)=>net(n).down[k]>s.S.day;
const sites={
 cable:['Undersea cables','Internet outage · AI and orbital links suspended'],
 pipe:['Pipelines','Lose 5 oil · reduced power capacity'],
 port:['Ports','Trade access halved · Arctic freight suspended'],
 power:['Power grid','Lose 3 chips · AI and energy weapons offline'],
 water:['Water grid','Lose 7 water · civil unrest and chip shortages']
};
const gear={
 beam:['Intergalactic laser',14,'Satellite strike in field battles. Requires a military satellite and connected AI.'],
 hel:['High-energy laser',6,'Automatically fires at hostile aircraft every 4 seconds.'],
 hpm:['High-power microwave',5,'Disables nearby drones and robots for 5 seconds every 12 seconds.'],
 ew:['Electronic warfare',4,'Reduces trade disruption and covert attack success. Jams incoming drones.'],
 mesh:['Kinetic interceptor mesh',7,'75% chance to stop each guided rocket or missile.']
};
function report(s,title,body,ids){
 const o=s.S.orbit2100;
 if(ids&&s.me&&!ids.includes(s.me.i))return;
 o.journal.unshift({date:s.date(),title,body});o.journal.length=Math.min(18,o.journal.length);
 s.news('tech',ids||s.live().map(n=>n.i),title,[body],{i:2})
}
const gap=M.projectGap;
M.projectGap=function(n,ai){
 if(ai&&(down(this,n,'cable')||down(this,n,'power')))return 'Restore internet and power links';
 return gap.call(this,n,ai)
};
const access=M.access;
M.access=function(a,b){
 let factor=1;
 for(const n of [this.n(a),this.n(b)]){
  if(down(this,n,'port'))factor*=.5;
  if(down(this,n,'cable'))factor*=net(n).gear.ew?.85:.65;
  if(down(this,n,'power'))factor*=.8
 }
 return access.call(this,a,b)*factor
};
const supply=M.supplyMonth;
M.supplyMonth=function(n){
 supply.call(this,n);
 const q=n.hz.stock;
 if(down(this,n,'water')||down(this,n,'power'))q.chips=Math.max(0,q.chips-2);
 if(down(this,n,'pipe'))q.oil=Math.max(0,q.oil-2);
 if(down(this,n,'water'))q.water=Math.max(0,q.water-3)
};
const books=M.books;
M.books=function(n,L){
 const b=books.call(this,n,L);
 let loss=0;
 for(const key in sites)if(down(this,n,key))loss+=key==='power'?.025:.01;
 if(loss)b.xb['Infrastructure disruption']=n.ec.gdp*loss/12;
 return b
};
M.polarRoutes=function(){
 const seas=this.seas().filter(z=>z.cells.length).sort((a,b)=>a.y-b.y).slice(0,3);
 return seas.map((z,i)=>({z,day:[60,360,900][i],resource:['oil','metal','silicon'][i]}))
};
M.polarIncident=function(a,b,k){
 const d=this.S.day,g=net(a),h=net(b);
 if(!Object.hasOwn(sites,k)||!b.alive||a===b||this.pal(a.i,b.i)||g.cool>d||down(this,b,k)||a.ec.tre<2)return false;
 D.payOnce(a,'operations',2);g.cool=d+45;
 const stopped=this.r.chance(h.gear.ew?.55:.15),known=this.r.chance(h.gear.ew?.65:.25);
 const o=this.S.orbit2100;
 o.heat=Math.min(100,o.heat+(known?7:2));
 if(known){this.op(b.i,a.i,-22);a.rep=Math.max(0,a.rep-4)}
 if(!stopped){
  h.down[k]=d+90;
  const q=b.hz.stock;
  if(k==='pipe')q.oil=Math.max(0,q.oil-5);
  if(k==='water'){q.water=Math.max(0,q.water-7);this.mod(b,'hap',-4,2,'water interruptions')}
  if(k==='power')q.chips=Math.max(0,q.chips-3);
  if((k==='cable'||k==='power')&&b.nationalAI){b.nationalAI=false;b.hz.offline=true}
  b.ec.shock+=.012
 }
 report(this,b.name+' · '+sites[k][0],(stopped?'Disruption blocked. ':sites[k][1]+'. Repairs due '+this.date(d+90)+'. ')+(known?'Attributed to '+a.name+'.':'Source unconfirmed.'),[a.i,b.i]);
 return true
};
M.polarOrder=function(k,id){
 const n=this.me;if(!this.authorizeTreasury(n))return false;
 const g=net(n),q=n.hz.stock;
 if(Object.hasOwn(sites,k)){const b=this.n(id);return !!b&&this.polarIncident(n,b,k)}
 if(k==='route'){
  const route=this.polarRoutes().find(r=>r.z.i===id);
  if(!route||route.day>this.S.day||down(this,n,'port'))return false;
  const z=route.z;
  return this.setPatrol(n,z,this.patrolAt(n,z)+1)
 }
 if(k==='repair'){
  const key=Object.keys(sites)[id];if(!down(this,n,key)||n.ec.tre<3)return false;
  D.payOnce(n,'operations',3);delete g.down[key];
  if(n.hz.offline&&!this.projectGap(n,true)){n.hz.offline=false;n.nationalAI=true}
  return true
 }
 if(!Object.hasOwn(gear,k)||g.gear[k]||n.ec.tre<gear[k][1]||q.chips<1)return false;
 D.payOnce(n,'operations',gear[k][1]);q.chips--;g.gear[k]=true;return true
};
M.settleArctic=function(){
 const S=this.S;
 for(const {z,day:open,resource} of this.polarRoutes()){
  if(S.day<open)continue;
  if(S.day===open)report(this,'Ice retreat · '+z.nm,'A shipping channel and '+resource+' deposits are accessible. Patrol the sea to collect freight.');
  const h=this.zoneHeld(z);if(!h)continue;
  const n=this.n(h.by);
  if(h.con!=null){
   const rival=this.n(h.con);if(!rival?.alive)continue;
   this.op(n.i,rival.i,-3);S.orbit2100.heat=Math.min(100,S.orbit2100.heat+2);
   if(!this.isMe(rival.i)&&this.r.chance(.22))this.polarIncident(rival,n,this.r.pick(['port','pipe','cable']));
   continue
  }
  if(!down(this,n,'port')){
   n.hz.stock[resource]+=2;n.ec.tre+=1
  }
 }
};
const day=M.dayParts;
M.dayParts=function*(){
 const d=this.S.day;yield* day.call(this);
 const S=this.S;if(S.day===d||S.day%30||!S.orbit2100)return;
 this.settleArctic();
 for(const a of this.live()){
  if(this.isMe(a.i)||a.ec.tre<15)continue;
  const g=net(a);
  if(this.r.chance(.18)&&a.hz.stock.chips>2){
   const key=this.r.pick(['hel','hpm','ew','mesh']);
   if(!g.gear[key]){D.payOnce(a,'operations',gear[key][1]);a.hz.stock.chips--;g.gear[key]=true}
  }
  if(!this.r.chance(.12))continue;
  const b=this.live().filter(n=>n!==a&&!this.pal(a.i,n.i)&&S.O[a.i][n.i]<-35).sort((x,y)=>S.O[a.i][x.i]-S.O[a.i][y.i])[0];
  if(b)this.polarIncident(a,b,this.r.pick(Object.keys(sites)))
 }
};
// The support tray shares a cooldown across all weapons.
const add={
 hyperJet:{n:'Mach 8 interceptors',s:'Two hypersonic aircraft make high-speed passes for 18 seconds.',cd:46,r:165,icon:'jet',color:'#73eeff'},
 starbeam:{n:'Intergalactic laser',s:'A satellite fires a concentrated beam. Requires an online orbital link in campaigns.',cd:68,r:66,icon:'bolt',color:'#f5baff'}
};
Object.assign(D.ABIL,add);Object.assign(D.ARSENAL,add);
D.spaceDuties.warning={name:'Missile warning',sat:'surv',effect:'Raise kinetic interception from 75% to 85% in field battles.',
 lock:(s,n)=>n.polar?.gear?.mesh?'':'Install the kinetic interceptor mesh'};
D.spaceDuties.beam={name:'Laser coordination',sat:'war',effect:'Cut the support cooldown after a satellite laser strike by 25%.',
 lock:(s,n)=>n.polar?.gear?.beam?s.projectGap(n,true):'Install the intergalactic laser'};
const build=D.battleFrom;
D.battleFrom=function(s,f,side,watch){
 const b=build.apply(this,arguments);
 b.layers=(side==='A'?[f.an,f.bn]:[f.bn,f.an]).map(i=>{
  const n=s.n(i),g={...net(n).gear};
  if(down(s,n,'power'))g.hel=g.hpm=g.ew=false;
  if(down(s,n,'pipe'))g.hel=false;
  g.beam=!!(g.beam&&s.sats(n,'war')&&!s.projectGap(n,true));
  g.fastBeam=g.beam&&s.spaceActive(n,'beam');
  g.warning=s.spaceActive(n,'warning');
  return g
 });
 b.cover=b.layers.map(g=>g.mesh?(g.warning?.85:.75):0);
 return b
};
const ability=B.ability;
B.ability=function(k,x,y,s=0){
 if(k==='starbeam'&&this.layers&&!this.layers[s].beam){
  this.emit('say',{x,y,s,x2:'Needs laser, military satellite and online AI'});return false
 }
 const last=this.blockedAt,ok=ability.apply(this,arguments);
 if(ok&&s===0&&k==='starbeam'&&this.layers?.[s]?.fastBeam){
  this.cd.strike*=.75;this.strikeTimer=this.cd.strike
 }
 if(ok&&this.blockedAt!==last)this.emit('say',{x,y,s:1-s,x2:'Kinetic interception'});
 return ok
};
function ray(b,x,y,from,color){
 (b.rays??=[]).push({x,y,from,color,end:b.t+(from?.22:.78)});
}
const launch=D.launchSupport;
D.launchSupport=function(b,k,x,y,s){
 if(k==='hyperJet'){
  const start=b.units.length;
  if(!launch(b,'capJet',x,y,s))return false;
  for(const u of b.units.slice(start))Object.assign(u,{hyper:true,sp:365,fuel:b.t+18,rt:2.8,dm:15});
  return true
 }
 if(k!=='starbeam')return launch(...arguments);
 ray(b,x,y,null,'#ce75ff');
 b.emit('launch',{x,y,s,weapon:k,r:66});b.emit('boom',{x,y,r:66,big:true});
 for(const v of b.units.slice()){
  const d=Math.hypot(v.x-x,v.y-y);
  if(v.s!==s&&v.hp>0&&d<66)b.hurt(v,330-3*d,s)
 }
 return true
};
const step=B.step;
B.step=function(dt){
 step.call(this,dt);
 if(this.phase!=='fight'||!this.layers)return;
 for(const [s,g] of this.layers.entries()){
  if(!g.hel&&!g.hpm&&!g.ew||g.scan>this.t)continue;
  g.scan=this.t+.5;
  const home=this.hq?.[s]||{x:260,y:s?40:780};
  const enemies=this.units.filter(v=>v.hp>0&&v.s!==s&&v.mode!=='gone');
  const near=v=>Math.hypot(v.x-home.x,v.y-home.y)<340;
  const bots=enemies.filter(v=>['walker','scout','swarm'].includes(v.t)&&near(v));
  if(g.ew)for(const v of bots)if(v.t!=='walker')v.offline=Math.max(v.offline||0,this.t+.65);
  if(g.hpm&&bots.length&&!(g.pulse>this.t)){
   g.pulse=this.t+12;
   for(const v of bots)v.offline=Math.max(v.offline||0,this.t+5);
   this.emit('pulse',{...home,s,count:bots.length,r:340})
  }
  if(g.hel&&!(g.fire>this.t)){
   const v=enemies.find(v=>v.ar===3&&near(v));
   if(v){g.fire=this.t+4;ray(this,v.x,v.y,{x:home.x,y:home.y},'#43edff');this.hurt(v,85,s)}
  }
 }
};
const V=D.BattleView.prototype,draw=V.drawRoute;
V.drawRoute=function(){
 draw.apply(this,arguments);
 const b=this.b,g=this.g;if(!b.rays?.length)return;
 b.rays=b.rays.filter(q=>q.end>b.t);
 g.save();g.setTransform(this.d,0,0,this.d,0,0);g.globalCompositeOperation='lighter';
 for(const q of b.rays){
  const [x,y]=this.P(q.x,q.y),[a,c]=q.from?this.P(q.from.x,q.from.y):[x-42,-10];
  g.globalAlpha=Math.min(1,(q.end-b.t)*5);
  g.beginPath();g.moveTo(a,c);g.lineTo(x,y);
  g.strokeStyle=q.color;g.shadowColor=q.color;g.shadowBlur=15;g.lineWidth=q.from?3:11;g.stroke();
  g.strokeStyle='white';g.lineWidth=q.from?1:3;g.stroke()
 }
 g.restore()
};
const E=U.esc;
function button(key,id,label,off=false){
 return '<button class="btn" data-a="polar:'+key+':'+id+'" '+(off?'disabled':'')+'>'+label+'</button>'
}
U.ACT.polar=([key,id])=>{
 const s=U.sim;
 if(!s.polarOrder(key,+id))return U.toast('Check treasury, authority, patrol reach and available ships');
 U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast('Order processed · see Orbital command for reports')
};
U.PN.mil_polar=()=>{
 const s=U.sim,n=s.me;if(!n||!U.mine())return '<p>National command only.</p>';
 const g=net(n),d=s.S.day;
 let html='<div class="axdesk"><small>MERIDIAN / '+s.date()+'</small><h2>Polar command</h2><p>AI '+(n.nationalAI?'online':'offline')+' · '+n.hz.stock.chips+' chips · '+s.sats(n,'war')+' military satellites</p>';
 html+='<h3>Arctic corridors</h3><p>Each uncontested lane pays $1B and 2 resource units monthly. Rival patrols can block deliveries and provoke subsea incidents.</p>';
 for(const {z,day,resource} of s.polarRoutes()){
  const h=s.zoneHeld(z),open=d>=day;
  html+='<div class="card"><b>'+E(z.nm)+' · '+resource+'</b><p>'+(open?(h?E(s.n(h.by).name)+(h.con!=null?' · contested':' · in control'):'Unclaimed'):'Ice retreat · '+s.date(day))+'</p>';
  if(!open)html+='<progress max="'+day+'" value="'+d+'"></progress>';
  else html+=button('route',z.i,'Add patrol · '+s.patrolAt(n,z)+' assigned',!s.patrolFree(n)||!s.seaReach(n,z)||down(s,n,'port'));
  html+='</div>'
 }
 html+='<p>Patrols need a free ship and access from shore or a neighboring sea you hold.</p><h3>National infrastructure</h3>';
 Object.entries(sites).forEach(([k,[title,desc]],i)=>{
  html+='<p>'+title+' · '+(down(s,n,k)?'down until '+s.date(g.down[k])+'<br>'+desc+button('repair',i,'Repair · $3B'):'online')+'</p>'
 });
 html+='<h3>Field systems</h3><p>One chip per installation. Mach 8 aircraft are already in the battlefield support tray.</p>';
 for(const [key,[title,cost,desc]] of Object.entries(gear)){
  html+='<p><b>'+title+'</b> · '+(g.gear[key]?'Installed':button(key,0,'Install · $'+cost+'B'))+'<br>'+desc+'</p>'
 }
 html+='<h3>Covert disruption</h3><p>$2B per attempt · 45-day cooldown · 90-day outages. Attribution costs reputation and raises tension without automatically starting a war.</p>';
 if(g.cool>d)html+='Ready '+s.date(g.cool);
 else for(const b of s.live().filter(b=>!s.pal(n.i,b.i))){
  html+='<details><summary>'+E(b.name)+'</summary>';
  for(const [k,[name,desc]] of Object.entries(sites))html+=button(k,b.i,name,down(s,b,k))+'<p>'+desc+'</p>';
  html+='</details>'
 }
 return html+'</div>'
};
const orbit=U.PN.mil_orbit2100;
U.PN.mil_orbit2100=()=>'<button class="btn" data-a="sub:polar">Polar command · weapons and infrastructure</button>'+orbit();
})(globalThis.D);
