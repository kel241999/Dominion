/* ==== future.js ==== */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,B=D.Battle.prototype;
const grid=n=>n.commandGrid??={sites:{}};
const bases=(s,n)=>s.S.R.filter(x=>s.baseOwner(x.id)===n.i);
const shield=(s,n)=>bases(s,n).some(x=>grid(n).sites[x.id]);
const km=(s,i,j)=>{
 const a=s.G.land[i],b=s.G.land[j];
 return Math.round(20000*Math.hypot(a.x-b.x,a.y-b.y)/Math.hypot(s.G.W,s.G.H))
};
M.radar=function(n){return shield(this,n)};
D.spaceDuties.warning={name:'Missile warning',sat:'surv',effect:'+5 percentage points to strategic missile and nuclear interception.',
 lock:(s,n)=>s.radar(n)?'':'Install air defense at a military base'};
M.interceptRate=function(n,nuclear=false){
 return (nuclear?.6:.8)+(grid(n).focus==='shield'?.1:0)+(this.spaceActive(n,'warning')?.05:0)
};
M.intercept=function(n,nuclear=false){
 return shield(this,n)&&this.r.chance(this.interceptRate(n,nuclear))
};
/* kilometers from the nearest base to a foreign capital. Not to be confused with M.reach in dip.js: can an army walk there */
M.strikeRange=function(n,b){
 return Math.min(...bases(this,n).map(x=>km(this,x.id,b.cap)))
};
M.gridOrder=function(n,k,id){
 const g=grid(n),b=this.n(id),day=this.S.day;
 const buy=v=>{if(n.ec.tre<v)return false;D.payOnce(n,'operations',v);return true};
 if(k==='site'&&this.baseOwner(id)===n.i&&!g.sites[id]&&buy(8)){g.sites[id]=true;this.emit('map');return true}
 if(k==='core'&&this.year()>=2070&&!g.core&&buy(60)){g.core=true;g.focus='field';return true}
 if(g.core&&['field','shield','civil'].includes(k)){g.focus=k;return true}
 if(k==='manual'){g.manual=!g.manual;return true}
 if(k!=='fire'||!b?.alive||n===b||g.next>day||this.strikeRange(n,b)>12000||this.P(n.i,id).al||this.cfire(n.i,id)||this.isNeu(n.i)||this.isNeu(id)||n.ec.tre<5)return false;
 if(!this.war(n.i,id)){
  if(this.isMe(n.i)&&this.may('war',id))return false;
  this.declare(n.i,id,['Intercontinental missile launch'],b.cap);
  if(!this.war(n.i,id))return false
 }
 buy(5);g.next=day+30;
 (this.S.inbound??=[]).push({from:n.i,to:id,r:b.cap,due:day+2});
 this.news('war',[n.i,id],(shield(this,b)?'Radar alert · ':'')+'Missile inbound to '+this.S.R[b.cap].nm,[n.name+' launched a conventional ICBM. Impact expected '+this.date(day+2)+'.'],{i:3,r:b.cap,hist:true});
 return true
};
M.gridImpact=function(a,b,r){
 const x=this.S.R[r];if(!b.alive||x.owner!==b.i)return 'Target vacated';
 if(this.intercept(b))return x.nm+' · intercepted';
 b.mil.arms=Math.max(0,b.mil.arms-4);x.fac*=.9;x.inf=Math.max(0,x.inf-.4);b.ec.shock+=.02;
 this.emit('map');return x.nm+' · industry and military stores hit'
};
M.networkCrisis=function(a,b,flash){
 if(this.year()<2070||!a.alive||!b.alive||a===b||this.P(a.i,b.i).al||this.cfire(a.i,b.i)||this.isNeu(a.i)||this.isNeu(b.i))return false;
 if(flash){
  if([a,b].some(n=>grid(n).manual||!shield(this,n)))return false;
  if(!this.war(a.i,b.i))this.declare(a.i,b.i,['Automated border escalation'],b.cap);
  if(!this.war(a.i,b.i))return false;
  const report=['A border probe triggered both defense networks in milliseconds. Six missiles launched per side before leaders could respond.'];
  for(const [n,t] of [[a,b],[b,a]]){
   let stopped=0;
   for(let i=0;i<6;i++)if(this.gridImpact(n,t,t.cap).endsWith(' · intercepted'))stopped++;
   report.push(t.name+' intercepted '+stopped+' of 6.')
  }
  this.news('war',[a.i,b.i],'Flash War · '+a.name+' / '+b.name,report,{i:3,hist:true})
 }else{
  const safe=grid(b).focus==='civil',x=this.S.R[b.cap];
  x.nrg*=safe?.98:.88;b.stab=Math.max(0,b.stab-(safe?1:6));
  this.mod(b,'hap',safe?-1:-5,3,'Grid outage and disinformation');
  this.op(b.i,a.i,-15);
  this.news('war',[a.i,b.i],'Blurred frontline · '+b.name,[this.gridImpact(a,b,b.cap),'A coordinated power outage and automated rumors hit civilians. '+(safe?'Civil safeguards limited losses.':'Power output −12% in the capital. Stability −6.')+' Public happiness affected for three months.'],{i:3,hist:true,r:x.id})
 }
 return true
};
const days=M.dayParts;
M.dayParts=function*(){
 const S=this.S,d=S.day;yield* days.call(this);if(S.day===d)return;
 if(S.inbound?.length)S.inbound=S.inbound.filter(q=>{
  if(q.due>S.day)return true;
  this.news('war',[q.from,q.to],'ICBM report',[this.gridImpact(this.n(q.from),this.n(q.to),q.r)],{i:3,hist:true,r:q.r});return false
 });
 if(this.year()<2070||S.day%90)return;
 const live=this.live();
 for(const n of live)if(!this.isMe(n.i)&&!shield(this,n)&&n.ec.tre>=20){
  if(!bases(this,n).length)this.opsOrder(n,'base',n.cap);
  if(this.baseOwner(n.cap)===n.i)this.gridOrder(n,'site',n.cap)
 }
 for(const a of live)for(const b of live){
  if(a===b||S.O[a.i][b.i]>-35||!shield(this,a))continue;
  const border=this.own(a.i).some(x=>this.G.adj[x.id].some(e=>!e.sea&&S.R[e.r].owner===b.i));
  if(border&&!this.war(a.i,b.i)&&this.r.chance(.012)&&this.networkCrisis(a,b,true))return;
  if(this.strikeRange(a,b)<=12000&&this.r.chance(.009)&&this.networkCrisis(a,b,false))return
 }
};
const battle=D.battleFrom;
D.battleFrom=function(s,f,side,watch){
 const b=battle.apply(this,arguments),ns=(side==='A'?[f.an,f.bn]:[f.bn,f.an]).map(i=>s.n(i));
 b.cover=ns.map(n=>s.baseOwner(f.r)===n.i&&grid(n).sites[f.r]?(grid(n).focus==='shield'?.9:.8):0);
 b.override=!watch&&grid(ns[0]).focus==='field';
 if(b.override)for(const u of b.units)b.takeover(u);
 return b
};
B.takeover=function(u){
 if(u.s===1&&['walker','scout','swarm'].includes(u.t)){u.s=0;u.tg=null;u.mode='hold';u.hijacked=true}
};
const mk=B.mk;
B.mk=function(){const u=mk.apply(this,arguments);if(this.override)this.takeover(u);return u};
const brain=B.brain;
B.brain=function(side,dt){
 if(side===1&&this.override&&this.directive)return;
 return brain.call(this,side,dt)
};
B.directNetwork=function(mode){
 if(!this.override||!['def','adv','ret','auto'].includes(mode))return;
 this.directive=mode==='auto'?null:mode;
 if(this.directive)this.order(1,mode)
};
if(!U.PN)return;
const panel=U.PN.mil_operations;
const btn=(k,t,i=0)=>'<button class="btn" data-a="grid:'+k+':'+i+'">'+t+'</button>';
U.ACT.grid=([k,i])=>{
 const s=U.sim;if(!U.mine()||s.may('budget'))return U.toast('Budget authority required');
 if(k==='fire'&&!confirm('Launch at '+s.n(+i).name+' for $5B? '+(s.war(s.me.i,+i)?'':'This starts a war.')))return;
 if(!s.gridOrder(s.me,k,+i))return U.toast('Check funds, range, authority and treaties');
 U.events(s.drain());U.hud();U.panel();U.autosave(1)
};
U.PN.mil_operations=()=>{
 if(!U.mine())return panel();
 const s=U.sim,n=s.me,g=grid(n),list=bases(s,n),E=U.esc;
 let h='<section class="ops"><h3>Strategic command</h3><p>Base radar · '+Math.round(s.interceptRate(n)*100)+'% missile interception, '+Math.round(s.interceptRate(n,true)*100)+'% nuclear. National strategic coverage. Tactical protection at the equipped base.</p>';
 for(const x of list)h+=g.sites[x.id]?'<p>◈ '+E(x.nm)+' · radar online</p>':btn('site','Air defense · '+E(x.nm)+' · $8B',x.id);
 h+='<details><summary>Conventional ICBM · 12,000 km · $5B</summary><p>Nearest base to foreign capital. Two days to impact. Firing in peace starts a war.</p>';
 if(!list.length)h+='Build a base below.';
 else if(g.next>s.S.day)h+='Ready '+s.date(g.next);
 else for(const b of s.live().filter(b=>b!==n).sort((a,b)=>s.strikeRange(n,a)-s.strikeRange(n,b))){
  const d=s.strikeRange(n,b),label=E(b.name)+' · '+d.toLocaleString()+' km';
  h+=d>12000?'<p>'+label+' · out of range</p>':s.P(n.i,b.i).al||s.cfire(n.i,b.i)||s.isNeu(n.i)||s.isNeu(b.i)?'<p>'+label+' · treaty protected</p>':btn('fire',(s.war(n.i,b.i)?'Strike ':'Start war · ')+label,b.i)
 }
 h+='</details><h3>Singularity · 2070</h3>';
 h+=g.core?'<p>Active · '+g.focus+'</p>'+btn('field','Take robots and drones · direct enemy AI')+btn('shield','Interception +10 points')+btn('civil','Protect power and public trust'):s.year()<2070?'Available in 2070 · $60B':btn('core','Create Singularity · $60B');
 if(s.year()>=2070)h+='<p>Automatic retaliation risks Flash Wars with hostile neighbors. Manual authorization keeps interception active.</p>'+btn('manual',g.manual?'Manual · enable automatic retaliation':'Automatic · require human approval');
 return h+'</section>'+panel()
};
})(globalThis.D);
