/* ==== war.js ==== */
/* war: armies on the map, battles between AIs, occupation, exhaustion, peace */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype,U=D.UNIT;
/* Commissioned officers have careers independent of squad veterancy. */
D.grades=['Colonel','Brigadier General','Major General','Lieutenant General','General'];
D.merit=[0,3,8,16,27];
D.grade=g=>{let k=-1;for(const x of D.merit)if(g.xp>=x)k++;return k};
D.specialties=[
 ['Artillery officer',['art','def']],['Air commander',['air','scout','swarm']],
 ['Maneuver expert',['arm','rec','walker','ifv']],['Infantry officer',['inf',...D.special,'marine','rpg']],
 ['Quartermaster',['sup','med']]
];
M.officer=function(a){
 if(a.officer)return a.officer;
 const id=a.id+'-'+(a.rotation||0),r=new D.Rng(this.S.seed+'staff'+id);
 return a.officer={id,nm:r.pick(D.FIRST)+' '+r.pick(D.LAST),age:r.i(42,56),skill:r.i(0,4),months:0,xp:0,w:0,l:0};
};
M.commandFactor=function(a,t){
 if(!a||a.gar)return 1;
 const g=this.officer(a),n=this.n(a.n);
 return 1+.02*D.grade(g)+(D.specialties[g.skill][1].includes(t)?.06:0)+(n.defenseMinister?.03:0);
};
M.citation=function(a,win,xp){
 const g=this.officer(a),old=D.grade(g);
 if(win)this.fieldMedal(a,xp);
 g[win?'w':'l']++;g.xp+=win?3:1;
 if(D.grade(g)>old&&this.isMe(a.n))this.news('war',a.n,g.nm+' promoted to '+D.grades[D.grade(g)],a.nm+' now has a '+D.grade(g)*2+'% command bonus.',{r:a.r});
};
M.canRetire=function(a){
 const g=this.officer(a);
 return !a.f&&!a.mv&&a.u.length&&(g.months>=12||g.w+g.l>=3);
};
M.retireOfficer=function(a,disband=false){
 if(!disband&&!this.canRetire(a))return false;
 const n=this.n(a.n),g=this.officer(a);
 if(disband&&!g.w&&!g.l&&g.months<12)return false;
 g.retired=this.S.day;g.army=a.nm;
 (n.veterans??=[]).unshift(g);
 a.rotation=(a.rotation||0)+1;delete a.officer;
 if(!disband)this.officer(a);
 this.news('war',a.n,D.grades[D.grade(g)]+' '+g.nm+' retires',a.nm+' · '+g.w+' wins, '+g.l+' losses. The retiring officer is available for civilian office.',{r:a.r});
 return g;
};
M.civilOffice=function(n,id,role){
 const g=n.veterans?.find(x=>x.id===id),me=this.isMe(n.i)?this.S.me:null;
 if(!g||g.role)return false;
 if(role==='minister'){
   if(me&&me.office!=='head')return false;
   const old=n.veterans.find(x=>x.id===n.defenseMinister);
   if(old)delete old.role;
   n.defenseMinister=id;
 }else if(role==='nominee'){
   if(!D.GOV[n.gov].demo||n.nomination===n.tid)return false;
   const p=n.parties[me?me.party:n.parties.find(q=>q.i!==n.pm)?.i];
   if(!p)return false;
   const old=n.veterans.find(x=>x.id===p.veteran);
   if(old)old.role='former';
   p.ld=g.nm;p.veteran=g.id;n.nomination=n.tid;g.party=p.i;
   p.mom+=C((g.w-g.l)*.02,-.1,.15);
 }else return false;
 g.role=role;
 this.news('elect',n.i,g.nm+(role==='minister'?' becomes defense minister':' leads '+n.parties[g.party].nm),D.grades[D.grade(g)]+' (ret.) · '+g.w+' victories and '+g.l+' defeats in command of '+g.army+'.',{r:n.cap});
 return true;
};
M.staffMonth=function(n){
 if(!this.isMe(n.i)&&this.S.mo%6===0&&n.ec.tre>n.ec.gdp*.018+4){
   const k=Object.keys(D.branches).find(k=>(k!=='space'||n.space?.surv||n.space?.war)&&!this.branchLock(n,k));
   if(k)this.foundBranch(n,k);
 }
 for(const a of this.S.armies){
  if(a.n!==n.i||!a.u.length)continue;
  const g=this.officer(a);
  if(++g.months%12===0){g.age++;g.xp++}
  if(g.age>=65&&this.canRetire(a))this.retireOfficer(a);
 }
 if(!this.isMe(n.i)){
   const g=n.veterans?.find(v=>!v.role);
   if(g)this.civilOffice(n,g.id,D.GOV[n.gov].demo&&n.nomination!==n.tid?'nominee':'minister');
 }
};
M.unit=function(t,x=0,h=1){return{i:this.S.uid++,t,x,h}};
M.uPow=(n,u)=>U[u.t].pw*D.unitBonus(n,u.t)*u.h*(1+u.x/190)*(1+.055*n.tech.mil);
/* uPow times commandFactor, summed. Both depend only on the type of squad, so they are looked up once per type and army. Same factors in the same order */
M.aPow=function(a){const n=this.n(a.n),K=[],P=[],F=[],tech=1+.055*n.tech.mil;let s=0;
  for(const u of a.u){let k=K.indexOf(u.t);if(k<0){k=K.push(u.t)-1;P[k]=U[u.t].pw*D.unitBonus(n,u.t);F[k]=this.commandFactor(a,u.t)}s+=P[k]*u.h*(1+u.x/190)*tech*F[k]}
  return s*(.55+.45*a.mor)*this.fieldReady(n)*(1+.03*Math.min(6,K.length-1))};
/* while somebody only looks at the balance of power (see peek), nobody's strength changes, so it is added up once */
M.pow=function(i){const L=this.looking;if(L&&L.pow[i]!==undefined)return L.pow[i];let s=1;for(const a of this.S.armies)if(a.n===i)s+=this.aPow(a);if(L)L.pow[i]=s;return s};
M.peek=function(f){if(this.looking)return f();this.looking={pow:[],forces:[]};try{return f()}finally{this.looking=null}};
M.army=function(id){return this.S.armies.find(a=>a.id===id)};
M.newArmy=function(i,r,us){const n=this.n(i);n.ac=(n.ac||0)+1;const a={id:this.S.uid++,n:i,r,u:us||[],nm:`${D.ord(n.ac)} ${this.S.R[r].nm}`,mv:null,mor:1,cd:0,f:0,au:!this.isMe(i)};this.S.armies.push(a);return a};
const MIX={inf:.34,arm:.13,def:.15,rec:.09,art:.11,sup:.06,air:.06,med:.06};
// Separate legacy mixed formations without rerolling personnel or losing battle references.
M.divideServices=function(list){
 for(const a of list.slice()){
  if(!a.u.length)continue;
  const groups=new Map();
  for(const u of a.u){const k=D.service(u.t);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(u)}
  if(!a.solo&&groups.has('special')){
   const alone=groups.get('special').filter(u=>{const h=D.isTeam(u)&&D.hosts[u.t].find(k=>groups.has(k));if(h)groups.get(h).push(u);return !h});
   if(alone.length)groups.set('special',alone);else groups.delete('special');
  }
  if(groups.size===1)continue;
  const keep=groups.has('army')?'army':D.corps(a);
  a.u=groups.get(keep);groups.delete(keep);
  for(const units of groups.values()){
   const b=this.newArmy(a.n,a.r,units);
   Object.assign(b,{mor:a.mor,cd:a.cd,au:a.au,f:a.f,mv:a.mv?{...a.mv,p:a.mv.p.slice()}:null});
   const f=this.S.fights.find(f=>f.id===a.f);
   if(f)for(const side of ['A','B'])if(f[side].includes(a.id))f[side].push(b.id);
  }
 }
};
/* The squad a team should join: one in the same region if there is one, then by the team's favorite service. */
M.teamHost=function(u,from){
 const rank=b=>(b.r===from.r?0:10)+D.hosts[u.t].indexOf(D.corps(b));
 return this.S.armies.filter(b=>b!==from&&b.n===from.n&&!b.f&&!b.mv&&b.u.length<12&&D.takes(b,u.t))
  .sort((p,q)=>rank(p)-rank(q)||p.u.length-q.u.length).find(b=>b.r===from.r||this.path(from,b.r));
};
/* Teams left on their own join a regular squad, unless they were sent out on a stealth mission. */
M.attachTeams=function(){
 for(const a of this.S.armies.slice()){
  if(a.solo||a.f||a.mv||!a.u.length||!a.u.every(D.isTeam))continue;
  for(const u of a.u.slice()){
   const b=this.teamHost(u,a);
   if(b){a.u.splice(a.u.indexOf(u),1);b.u.push(u)}
  }
  if(!a.u.length){this.retireOfficer(a,true);this.S.armies=this.S.armies.filter(v=>v!==a)}
 }
};
M.stealthSplit=function(a){
 if(a.f||a.mv)return false;
 const teams=a.u.filter(D.isTeam);
 if(!teams.length)return false;
 if(teams.length===a.u.length){a.solo=true;a.au=0;return a}
 a.u=a.u.filter(u=>!D.isTeam(u));
 const b=this.newArmy(a.n,a.r,teams);
 Object.assign(b,{solo:true,au:0,mor:a.mor,cd:a.cd});
 return b;
};
M.canDeploy=function(a,r,foe=this.S.R[r].ctrl){
 if(D.corps(a)!=='guard')return true;
 const cap=this.n(a.n).cap,x=this.S.R[r];
 if(r===cap||x.owner===a.n&&this.G.adj[cap]?.some(e=>!e.sea&&e.r===r))return true;
 return foe!==a.n&&!!this.war(a.n,foe)?.cartel;
};
M.canMoveThrough=function(a,r){
 return this.canDeploy(a,r)||this.S.R[r].ctrl===a.n&&!this.S.fights.some(f=>f.r===r)&&
  !this.S.armies.some(b=>b.r===r&&b.u.length&&this.war(a.n,b.n));
};
/* Keep the actual unit (including health, medals and experience) on the roster. */
M.transferLock=function(a,u,b){
 if(!a||!this.isMe(a.n)||!u||!a.u.includes(u))return 'Unit unavailable';
 if(a.f||a.mv)return a.f?'In battle':'Halt this squad first';
 if(!b||a===b||b.n!==a.n||!b.u.length||!(D.corps(b)===D.service(u.t)||D.isTeam(u)&&D.takes(b,u.t)))return 'Choose another squad in this branch';
 if(b.f||b.mv)return b.f?'In battle':'On the move';
 if(b.u.length>=12)return 'Full';
 if(b.r!==a.r&&!this.path(a,b.r))return 'No open route';
 return '';
};
M.transferUnit=function(from,uid,to){
 const a=this.army(from),b=this.army(to),u=a?.u.find(v=>v.i===uid);
 if(this.transferLock(a,u,b))return false;
 a.u.splice(a.u.indexOf(u),1);
 b.u.push(u);
 if(!a.u.length){
  this.retireOfficer(a,true);
  this.S.armies=this.S.armies.filter(v=>v!==a);
 }
 return true;
};
M.wings=function(a){
 if(a.f||a.mv||!a.u.length)return [];
 const k=D.corps(a);
 return this.S.armies.filter(b=>{
  if(b.n!==a.n||b.r!==a.r||b.f||b.mv||!b.u.length)return false;
  const j=D.corps(b);
  return j!==k&&(j===D.partner[k]||j==='special'||k==='special');
 }).sort((b,c)=>Number(D.corps(c)===D.partner[k])-Number(D.corps(b)===D.partner[k]));
};
M.wing=function(a){return this.wings(a)[0]};
M.jointOrder=function(a,to,id){
 const wings=this.wings(a),b=id?wings.find(v=>v.id===id):wings[0];
 if(!b)return false;
 const group=[a,b],extra=wings.find(v=>D.corps(v)==='special');
 if(extra&&extra!==b)group.push(extra);
 const lead=group.find(v=>D.corps(v)==='guard')||a;
 if(!this.order(lead,to))return false;
 for(const v of group){v.mv={...lead.mv,p:lead.mv.p.slice()};v.au=0}
 return true;
};
M.genArmies=function(r,nations=this.S.N){for(const n of nations){const tot=C(Math.round(Math.sqrt(n.ec.gdp)*.4*(n.mil.bud/2.2)),6,20),us=[];us.push('inf','inf','def','arm','art');while(us.length<tot)us.push(r.weighted(Object.keys(MIX),k=>MIX[k]));
  const k=C(Math.round(tot/5.5),2,4),bd=r.shuffle(this.S.R.filter(x=>x.owner===n.i&&this.G.adj[x.id].some(e=>this.S.R[e.r].owner!==n.i))).sort((a,b)=>b.pop-a.pop),at=[n.cap];for(const x of bd){if(at.length>=k)break;if(!at.includes(x.id))at.push(x.id)}
  const A=at.map(x=>this.newArmy(n.i,x));us.forEach((t,i)=>A[i%A.length].u.push(this.unit(t,r.i(0,18))));A.forEach(a=>a.au=1);this.divideServices(A)}};
D.branches={
 special:['Special Operations',1,2,'SEAL raiding boats, Delta Force, Rangers and Pathfinders'],
 navy:['Navy',2,4,'Submarines, aircraft carriers and missile batteries. +20% fleet strength, +8% patrol strength'],
 marines:['Marine Corps',2,3,'Infantry, shield Marines, amphibious mortars and fleet escorts. Deployed Marines reduce the sea assault penalty (20% to 5%)'],
 guard:['Coast Guard',1,1.5,'Fleet air defense, capital patrols and anti-cartel operations'],
 space:['Space Force',2,5,'Direct active satellites from Military › Space Force. Choose one mission at a time.']
};
M.branchLock=function(n,k){
 const b=D.branches[k];if(!b||n.branches?.[k])return 'Already established';
 if(k!=='special'&&k!=='space'&&!this.coastal(n.i))return 'Coast required';
 if(n.tech.mil<b[1]&&n.ec.gdp<500)return 'Arms '+b[1]+' or $500B GDP';
 if(this.isMe(n.i)&&this.may('budget'))return 'Cabinet controls budget';
 return n.ec.tre<b[2]?'Insufficient funds':'';
};
M.foundBranch=function(n,k){
 if(this.branchLock(n,k))return false;
 D.payOnce(n,'procurement',D.branches[k][2]);(n.branches??={})[k]=true;
 return true;
};
D.interceptChance=(a,b)=>Math.max(.1,(b.corvette?.5:.7)+(a.branches?.navy?.08:0));
M.teamCount=function(n,t){
  return (n.tq||[]).filter(q=>q.t===t).length+this.S.armies.reduce((v,a)=>v+(a.n===n.i?a.u.filter(u=>u.t===t).length:0),0);
};
M.recruitOk=function(n,t,count){
  const missing=this.shortage(n,D.unitOrder(t));if(missing)return missing;
  if(t==='walker'&&!n.nationalAI)return 'Complete National AI in Military / Command';
  const branch=D.service(t);if(D.branches[branch]&&!n.branches?.[branch])return 'Establish '+D.services[branch]+' in Branches';
  if(D.special.includes(t)&&!n.branches?.special)return 'Establish Special Operations in Branches';
  if(D.special.includes(t)&&this.teamCount(n,t)>=2)return 'Two '+U[t].n+' units already active or training';
  const u=U[t],m=this.uCost(n,t);return n.mil.man<u.man?'Not enough recruits':n.mil.arms<u.arms?'Not enough weapons in store':n.ec.tre<m?'Not enough money':n.cap_>this.S.day&&(count??this.cnt(n.i))>=(n.capN||99)?'Council arms limits':''};
M.uCost=(n,t)=>U[t].money*(1+.05*n.tech.mil)*1.15;
M.cnt=function(i){let s=0;for(const a of this.S.armies)if(a.n===i)s+=a.u.length;return s+(this.n(i).tq||[]).length};
M.recruit=function(n,t,aid){if(this.recruitOk(n,t))return false;const u=U[t],m=this.uCost(n,t);this.issue(n,D.unitOrder(t));n.mil.man-=u.man;this.recordService?.(n,u.man);n.mil.arms-=u.arms;n.ec.tre-=m;const oq=n.ec.oq||(n.ec.oq={});oq.rec=(oq.rec||0)+m;(n.tq=n.tq||[]).push({t,a:aid||0,left:Math.max(1,Math.round(u.mo*(this.L(n,'emerg')>1?.6:1))),tot:u.mo})};
/* ---- moving ---- */
M.baseTravel=function(from,e){const x=this.S.R[e.r],c=this.G.land[e.r];return Math.round((12*D.TERR[c.terr].mv/(.72+.06*x.inf)+(e.riv?3:0))*(e.sea?1.7:1)+(e.sea?9:0)+(x.dev>.4?3:0))};
M.canEnter=function(i,r,from){
  const c=this.S.R[r].ctrl,e=this.G.adj[from]?.find(z=>z.r===r),block=e?.sea&&this.closed(e.lane);
  if(block&&!this.pal(i,block.by))return false;
  return this.pal(i,c)||(e&&this.silkPass(i,from,r))||(!!this.war(i,c)&&!this.cfire(i,c))};
/* true while two sides at war have agreed to hold their lines */
/* Two countries can face each other in two wars at once. A ceasefire in one of them holds between the two in both. */
M.cfire=function(a,b){for(const w of this.S.wars)if(w.cf&&(w.A.includes(a)&&w.B.includes(b)||w.B.includes(a)&&w.A.includes(b)))return true;return false};
/* the day a ceasefire starts: battles not yet fought are called off, sieges lifted, columns halted at the line */
M.holdLines=function(w){const S=this.S,P=[...w.A,...w.B],hold=(a,b)=>P.includes(a)&&P.includes(b)&&this.cfire(a,b);
  for(const f of S.fights.slice())if(!f.w&&hold(f.an,f.bn)){for(const s of['A','B'])for(const id of f[s]){const q=this.army(id);if(q){q.f=0;q.mv=null;q.cd=Math.max(q.cd,10)}}S.fights=S.fights.filter(z=>z!==f)}
  for(const x of S.R)if(x.sg&&hold(x.sg.n,x.ctrl))x.sg=null;
  for(const a of S.armies)if(P.includes(a.n)&&a.mv&&a.mv.p.some(r=>{const c=S.R[r].ctrl;return c!==a.n&&hold(a.n,c)}))a.mv=null};
M.path=function(a,to){return D.route(this.G,a.r,to,(u,v,e)=>{const c=this.S.R[v].ctrl;if(c===a.n)return this.stepDays(a,u,e);if(this.war(a.n,c))return this.cfire(a.n,c)?Infinity:this.stepDays(a,u,e)*1.6+(v===to?0:9);if(this.P(a.n,c).al)return this.stepDays(a,u,e)*1.1;return Infinity})};
M.order=function(a,to){if(a.f||a.mv?.cv)return false;const p=this.path(a,to);if(!p||!p.length)return false;const e=this.G.adj[a.r].find(x=>x.r===p[0]),d=this.stepDays(a,a.r,e);if(a.mv&&a.mv.p[0]===p[0])a.mv.p=p;else a.mv={p,left:d,tot:d};return true};
M.goHome=function(a){const S=this.S,own=S.R.filter(x=>x.ctrl===a.n&&x.owner===a.n);a.mv=null;a.f=0;if(!own.length){a.u=[];return}const c=this.G.land[a.r];own.sort((x,y)=>D.dist(this.G.land[x.id].x,this.G.land[x.id].y,c.x,c.y)-D.dist(this.G.land[y.id].x,this.G.land[y.id].y,c.x,c.y));a.r=own[0].id;a.cd=Math.max(a.cd,10)};
M.foes=function(i,r){return this.S.armies.filter(b=>b.r===r&&b.n!==i&&b.u.length&&this.canDeploy(b,r,i)&&this.war(i,b.n)&&!this.cfire(i,b.n))};
M.armiesDay=function(){for(const _ of this.armiesParts());};
M.armiesParts=function*(){
  this.resolveCustody();
  const S=this.S;
  const rates=[];
  for(const a of S.armies.slice()){if(!a.u.length||a.f)continue;if(a.cd>0)a.cd--;
    const rate=rates[a.n]??=(this.n(a.n).rationRate!=null&&this.atWar(a.n)?this.n(a.n).rationRate:1);
    a.mor=Math.min(1,a.mor+.0035*rate);
    if(a.mv?.cv)this.checkTransport(a);
    if(a.mv&&--a.mv.left<=0){const to=a.mv.p.shift();if(!a.mv.cv&&(!this.canMoveThrough(a,to)||!this.canEnter(a.n,to,a.r))){a.mv=null;continue}const from=a.r;a.r=to;if(this.canDeploy(a,to))this.arrive(a,from);
      if(a.mv&&!a.f&&a.mv.p.length){const e=this.G.adj[a.r].find(x=>x.r===a.mv.p[0]);if(S.R[a.r].sg){a.mv=null}else a.mv.tot=a.mv.left=this.stepDays(a,a.r,e)}else if(!a.f)a.mv=null}}
  for(const x of S.R)if(x.sg){const h=S.armies.filter(a=>a.r===x.id&&a.u.length&&this.canDeploy(a,x.id)&&!this.war(a.n,x.sg.n)&&this.war(a.n,x.ctrl));if(!h.length||this.cfire(x.sg.n,x.ctrl))x.sg=null;else if(!h.some(a=>a.f)&&--x.sg.d<=0)this.capture(x,x.sg.n)}
  for(const f of S.fights.slice())if(!f.w&&S.day>=f.e){if(this.cfire(f.an,f.bn)){const w=this.war(f.an,f.bn);if(w)this.holdLines(w)}else this.auto(f);yield}
  if(S.day%8===0)for(const n of this.live())if(this.atWar(n.i)){this.generals(n);yield}
  for(const a of S.armies)if(!a.u.length&&!a.f&&a.officer)this.retireOfficer(a,true);
  S.armies=S.armies.filter(a=>a.u.length||a.f);
  this.attachTeams();
};
M.big=function(x){const R=this.S.R.filter(r=>r.owner===x.owner).sort((a,b)=>b.pop-a.pop);return x.id===this.n(x.owner).cap||R.indexOf(x)<Math.max(1,Math.round(R.length*.25))};
M.arrive=function(a,from){const S=this.S,x=S.R[a.r],on=S.fights.find(f=>f.r===x.id);
  if(on){const sd=this.war(a.n,on.an)?'B':'A',lead=sd==='A'?on.an:on.bn,foe=sd==='A'?on.bn:on.an;
    if(!this.canDeploy(a,x.id,foe)){a.r=from;a.mv=null;return}
    if(a.n!==lead&&(!this.jointReady(lead,a.n)||this.war(a.n,foe)!==this.war(lead,foe)||this.cfire(a.n,foe))){a.r=from;a.mv=null;return}
    if(a.n!==lead)(on.support??=[]).push(a.n);on[sd].push(a.id);a.f=on.id;a.mv=null;return}
  const E=this.foes(a.n,x.id).filter(b=>!b.f);
  if(!this.canDeploy(a,x.id,E[0]?.n??x.ctrl)){a.r=from;a.mv=null;return}
  if(E.length){this.fight(a,E,x,null,from);return}
  if(this.war(a.n,x.ctrl)&&!this.cfire(a.n,x.ctrl)){a.mv=a.mv&&a.mv.p.length?a.mv:null;
    if(this.militia(x)&&x.fort<1&&!this.big(x)){this.fight(a,[],x,[],from);return}
    if(!x.gd&&(x.fort>=1||this.big(x))){const g=[];const n=this.n(x.ctrl);for(let k=0;k<1+x.fort;k++)g.push(this.unit('def',15,.9));for(let k=0;k<(this.big(x)?2:1);k++)g.push(this.unit('inf',5,.8));if(x.fort>1)g.push(this.unit('art',5,.8));this.fight(a,[],x,g,from);return}
    x.sg={n:a.n,d:Math.round(12+x.pop*1.4+x.fort*7)}}
};
M.fight=function(a,E,x,g,from){const S=this.S,w=this.war(a.n,E.length?E[0].n:x.ctrl),A=[a,...S.armies.filter(b=>b!==a&&b.r===x.id&&b.u.length&&this.canDeploy(b,x.id,E[0]?.n??x.ctrl)&&!b.f&&!this.war(b.n,a.n)&&this.war(b.n,E.length?E[0].n:x.ctrl))];
  const atk=this.war(a.n,x.ctrl)||!E.length;/* the side standing on its own ground defends */
  const SA=atk?A:E,SB=atk?E:A,an=atk?a.n:E[0].n,bn=atk?(E.length?E[0].n:x.ctrl):a.n;
  if(!SA.length&&!SB.length)return;
  const support=[this.jointSupport(SA,an,bn,x,w),this.jointSupport(SB,bn,an,x,w)].filter(Boolean).map(a=>a.n);
  const volunteers=bn===x.owner&&this.war(an,bn)&&this.militia(x);
  if(volunteers)g=[...(g||[]),this.unit('inf',8,.75),this.unit('inf',8,.75)];
  const cp=x.id===this.n(x.owner).cap,ty=cp?'city':x.fort>=2?'fort':this.big(x)?'city':g||x.fort>=1?'fort':'field';
  const home=this.isMe(x.ctrl)&&x.ctrl===x.owner&&this.war(an,x.ctrl);
  const me=S.me&&((!S.me.auto&&([...SA,...SB].some(b=>this.isMe(b.n))||g&&this.isMe(x.ctrl)))||home);
  const f={id:S.uid++,r:x.id,support,volunteers:!!volunteers,A:SA.map(b=>b.id),B:SB.map(b=>b.id),an,bn,g:g||null,ty,d:S.day,e:S.day+this.r.i(7,12),w:me?1:0,fr:from??-1};
  for(const b of[...SA,...SB]){b.f=f.id;b.mv=null}this.assignLeaders(f);S.fights.push(f);w.bt=(w.bt||0)+1;
  if(me)this.emit('battle',f);else this.emit('fight',f)};
M.sideU=function(f,s){const o=[];for(const id of f[s]){const a=this.army(id);if(a)for(const u of a.u)o.push([u,a])}if(s==='B'&&f.g)for(const u of f.g)o.push([u,{n:f.bn,mor:.9,gar:1}]);return o};
D.joint=(types,t)=>(types.has(D.partner[D.service(t)])||
 (D.service(t)==='special'?[...types].some(k=>k!=='special'):types.has('special')))?1.15:1;
M.sidePow=function(f,s){let p=0;const L=this.sideU(f,s),types=new Set(L.filter(([,a])=>!a.gar).map(([u])=>D.service(u.t)));for(const[u,a]of L){const n=this.n(a.n);p+=(a.gar?1:D.joint(types,u.t))*this.uPow(n,u)*this.commandFactor(a,u.t)*(.55+.45*a.mor)*this.fieldReady(n)}if(L.some(([u,a])=>D.hasSystem(this.n(a.n),'aa_'+D.service(u.t)))&&this.sideU(f,s==='A'?'B':'A').some(([u])=>D.service(u.t)==='air'))p*=1.12;
  const k=new Set(L.map(x=>x[0].t)).size;p*=1+.03*Math.min(6,k-1);if(s==='B'){const x=this.S.R[f.r],c=this.G.land[f.r];p*=D.TERR[c.terr].df*(1+.1*x.fort)*(this.big(x)?1.05:1);if(x.owner===f.bn)p*=1.03}else{const e=f.fr>=0&&this.G.adj[f.fr].find(z=>z.r===f.r);if(e&&e.sea)p*=types.has('marines')?.95:.8;else if(e&&e.riv)p*=.9}const sea=this.frontSupply(f,s==='A'?f.an:f.bn);
  return Math.max(.3,p*(sea?.factor??1))};
M.winOdds=function(f){const q=Math.pow(this.sidePow(f,'A')/this.sidePow(f,'B'),1.75);return q/(1+q)};
M.auto=function(f){const r=this.r,p=this.winOdds(f),win=r.chance(p),cl=1-Math.abs(p-.5)*2,hp={},xp={};
  for(const s of['A','B'])for(const[u]of this.sideU(f,s)){const w=(s==='A')===win;let l=w?r.r(.05,.16)+cl*.16:r.r(.24,.42)+(1-cl)*.2+cl*.06;if(u.t==='art'||u.t==='sup'||u.t==='med')l*=.7;hp[u.i]=C(u.h-l,0,1);xp[u.i]=w?r.i(9,15):r.i(5,9)}
  const report=[D.TERR[this.G.land[f.r].terr].n+' · fortification '+this.S.R[f.r].fort,
    'Attacking / defending force rating '+['A','B'].map(side=>this.sidePow(f,side).toFixed(1)).join(' / '),
    'Attacker win estimate '+Math.round(p*100)+'%',
    'Ratings include formation mix, experience, equipment, readiness and morale. Terrain and fortifications affect the defense.'];
  for(const i of [f.an,f.bn]){const sea=this.frontSupply(f,i);if(sea)report.push(this.n(i).name+' · '+D.convoyText(sea))}
  return this.settle(f,{win,hp,xp,auto:1,report})};
/* every battle, commanded or not, lands here */
M.settle=function(f,o){
  const S=this.S,x=S.R[f.r],w=this.war(f.an,f.bn),losses={},rep={report:o.report,win:o.win,r:f.r,ty:f.ty,lost:{A:[],B:[]},men:{A:0,B:0},an:f.an,bn:f.bn},val={A:0,B:0};S.fights=S.fights.filter(z=>z!==f);
  for(const s of['A','B'])for(const[u,a]of this.sideU(f,s)){const h=o.hp[u.i]??u.h,d=Math.max(0,u.h-h);const casualties=Math.round(U[u.t].man*1000*d*.32);rep.men[s]+=casualties;losses[a.n]=(losses[a.n]||0)+casualties;val[s]+=U[u.t].pw*d;u.h=h;const r0=D.rank(u.x);u.x=Math.min(140,u.x+(o.xp[u.i]||0));if(h>.1&&D.rank(u.x)>r0&&this.isMe(a.n))(rep.up=rep.up||[]).push([u.t,D.rank(u.x)]);if(h<=.1)rep.lost[s].push(u.t)}
  for(const s of['A','B'])for(const id of f[s]){const a=this.army(id);if(!a)continue;this.citation(a,(s==='A')===o.win,o.xp);a.u=a.u.filter(u=>u.h>.1);a.f=0;a.mor=C(a.mor+((s==='A')===o.win?.06:-.3),.2,1);a.cd=(s==='A')===o.win?9:24}
  const W=o.win?f.an:f.bn,L=o.win?f.bn:f.an;
  if(w){for(const [id,count] of Object.entries(losses)){const i=+id;w.cas[i]=(w.cas[i]||0)+count;const n=this.n(i);n.wear=C(n.wear+count/1000/Math.max(4,this.pop(i))*9*(D.GOV[n.gov].demo?1.15:.85),0,100)}
    const sg=w.A.includes(W)?1:-1;w.pt=C((w.pt||0)+sg*(2.5+Math.max(0,(o.win?val.B-val.A:val.A-val.B))*1.1),-45,45)}
  {const wn=this.n(W);wn.pride=C(wn.pride+this.glory(wn,3+(this.big(x)?3:0)),-80,80)}this.n(L).pride=C(this.n(L).pride-3-(this.big(x)?3:0),-80,80);
  const ls=o.win?'B':'A';for(const id of f[ls]){const a=this.army(id);if(a&&a.u.length)this.retreat(a,x)}
  if(w)this.takeOfficers(f,o.win);
  if(f.support?.length)(rep.report??=[]).push('Joint forces · '+D.list([...new Set(f.support)].map(i=>this.n(i).name)));
  if(f.volunteers)(rep.report??=[]).push('Two local volunteer units defended '+x.nm+'.');
  x.dev=C(x.dev+.07+(f.ty==='city'?.08:0),0,1);
  // A repelled raid spares the landmarks unless the fighting was severe.
  if(o.win || rep.men.A+rep.men.B>=2500)rep.landmarks=this.hitSites(x);
  if(o.win){if(f.g)x.gd=1;const own=f.A.map(id=>this.army(id)).filter(a=>a&&a.u.length);if(own.length&&this.war(f.an,x.ctrl)){x.sg={n:f.an,d:f.g||f.ty!=='field'?4:Math.round(9+x.pop*.9)}}}
  else x.sg=null;
  const wn=this.n(W),ln=this.n(L);rep.tot=rep.men.A+rep.men.B;
  this.news('battle',[W,L],`${wn.name} ${o.win?this.r.pick(['Storms','Breaks Through at','Wins the Field at']):this.r.pick(['Holds','Throws Back Attack on','Stands Firm at'])} ${x.nm}`,[`The fighting around ${x.nm} cost about ${rep.tot.toLocaleString('en-US')} casualties on both sides. ${ln.name} ${rep.lost[ls].length?`lost ${rep.lost[ls].length===1?`${D.an(U[rep.lost[ls][0]].n.toLowerCase())} formation`:`${D.num(rep.lost[ls].length)} formations, ${D.list([...new Set(rep.lost[ls])].map(t=>U[t].n.toLowerCase()))} among them`}`:o.win?'gave ground but kept its formations':'fell back with its formations intact'}.`,o.win&&w?(this.pal(W,x.owner)?`Its columns are now within reach of freeing ${x.nm}.`:`The road into ${this.n(x.owner).name} lies open, for now.`):`Winning here does not end the war. ${w?`${D.cap(w.nm)} is in month ${Math.max(1,Math.round(w.days/30))}.`:''}`],{i:this.isMe(W)||this.isMe(L)||this.big(x)?2:1,r:x.id,hist:rep.tot>2500||this.isMe(W)||this.isMe(L)});
  this.emit('settled',{f,rep});return rep};
M.pal=function(i,j){return i===j||!!this.P(i,j).al};
/* pride won in war: the more wars lately, and the prouder already, the less a new win adds. Losses always hurt in full */
M.glory=function(n,v){return v<=0?v:v/(1+.7*(n.wq||0))*C(1-Math.max(0,n.pride)/100,.2,1)};
M.retreat=function(a,x){const S=this.S,o=this.G.adj[x.id].filter(e=>this.pal(a.n,S.R[e.r].ctrl)&&!this.foes(a.n,e.r).length).sort((p,q)=>(p.sea?1:0)-(q.sea?1:0)||S.R[q.r].pop-S.R[p.r].pop);
  if(o.length){a.r=o[0].r;a.mv=null;return}
  if(x.ctrl===a.n&&!this.foes(a.n,x.id).length)return;
  const c=S.R.filter(r=>r.ctrl===a.n&&!this.foes(a.n,r.id).length);
  if(!c.length||this.r.chance(.35)){this.hist('battle',a.n,`The ${a.nm} corps surrenders at ${x.nm}`,{r:x.id});a.u=[]}else{this.goHome(a);a.u.forEach(u=>u.h*=.7);a.cd=30}};
M.capture=function(x,i){const S=this.S,old=x.ctrl,w=this.war(i,old);x.sg=null;x.gd=0;const lib=this.pal(i,x.owner);x.ctrl=lib?x.owner:i;x.unr=C(x.unr+(lib?-.2:.3),0,1);x.dev=C(x.dev+.05,0,1);const n=this.n(i),o=this.n(x.owner);
  if(w){const sg=w.A.includes(i)?1:-1;w.pt=C((w.pt||0)+sg*2,-45,45)}n.pride=C(n.pride+this.glory(n,2+(x.core===i?6:0)),-80,80);if(!lib){o.pride=C(o.pride-4-(x.id===o.cap?16:0),-80,80);o.stab-=1+(x.id===o.cap?9:0)}
  const cap=x.id===o.cap&&!lib;if(!lib&&old===o.i&&w)this.hitSites(x,cap);
  if(cap&&old===o.i&&w)this.capitalTaken(o,x);this.news('terr',[i,old],lib?`${x.nm} Is Free Again`:cap?`${n.adj} Troops Enter ${x.nm}, Capital of ${o.name}`:this.r.pick([`${x.nm} Falls to ${n.name}`,`${n.name} Takes ${x.nm}`]),[lib?`Residents lined the roads as ${n.adj} columns pushed the occupiers out.`:`${n.adj} forces now control ${x.nm}, home to ${x.pop.toFixed(1)} million people. Many have already fled.`,cap?(o.exile?'The government is operating from '+this.n(o.exile.host).name+'.':'The successor has taken command.'):x.res&&!lib?`With it ${x.res==='rare'?'go':'goes'} the ${D.RES[x.res].toLowerCase()} that ${o.name} relied on.`:''],{i:cap?3:this.isMe(i)||this.isMe(old)?2:1,r:x.id,hist:true});this.emit('map')};
/* the name of a war inside a sentence: 'Regional war · Mareux' becomes 'the regional war over Mareux' */
D.warName=w=>/ · /.test(w.nm)?'the '+w.nm[0].toLowerCase()+w.nm.slice(1).replace(' · ',' over '):w.nm;
/* ---- friends do not fight friends ---- */
/* War ends a friendship the same day. Opinions used to sink only a little every month, so a country could be at war with you and "devoted" to you for half a year. */
M.sour=function(from,to,by,top){const S=this.S;if(from===to||!S.O[from])return;S.O[from][to]=C(Math.min(S.O[from][to]-by,top),-100,100)};
/* Would country i take up arms against foes for the sake of its friends? Not against somebody it likes, unless it likes the friends a good deal more. */
M.willFight=function(i,foes,friends){const O=this.S.O[i],L=friends.filter(j=>j!==i),f=L.length?Math.max(...L.map(j=>O[j]??0)):0;return foes.every(j=>(O[j]??0)<=30||(O[j]??0)<f-35)};
/* a member of a bloc that will not fight for it is out of it */
M.quitPact=function(i,b,foe){const S=this.S,p=this.pactOf(i),n=this.n(i),B=this.n(b);if(!p)return;p.ids=p.ids.filter(j=>j!==i);if(p.ids.length<2)S.compacts=S.compacts.filter(q=>q!==p);this.mem(b,i,'betray',-24,`${n.name} would not fight for us in ${this.year()}`,200);this.op(b,i,-22);n.rep=C(n.rep-6,0,100);
  this.news('war',[i,b],`${n.name} Refuses to Fight ${this.n(foe).name}`,[`${n.leader.nm} says ${n.name} has no quarrel with ${this.n(foe).name} and is leaving the ${p.name||'pact'}.`,`${B.name} called it a betrayal.`],{i:2,r:n.cap})};
/* One country leaves a war that goes on without it: its troops go home, what it held goes back, and a truce keeps it out. The two that started the war cannot do this. */
M.standDown=function(w,i){const S=this.S,s=w.A.includes(i)?'A':w.B.includes(i)?'B':null;if(!s||w[s].length<2||w[s][0]===i||w.world||w.civil)return false;
  const foe=w[s==='A'?'B':'A'],n=this.n(i),name=j=>this.n(j).name;w[s]=w[s].filter(j=>j!==i);
  for(const j of foe)if(!this.war(i,j)){const p=this.P(i,j);p.tu=S.day+720;p.t=30;p.cr=null}
  for(const f of S.fights.slice())if(!this.war(f.an,f.bn)){for(const k of['A','B'])for(const id of f[k]){const q=this.army(id);if(q)q.f=0}S.fights=S.fights.filter(z=>z!==f)}else for(const k of['A','B'])for(const id of f[k].slice()){const q=this.army(id);if(q&&q.n===i&&!this.atWar(i)){q.f=0;f[k]=f[k].filter(z=>z!==id)}}
  for(const x of S.R){if(x.sg&&(x.sg.n===i||x.ctrl===i)&&!this.war(x.sg.n,x.ctrl))x.sg=null;if((x.ctrl===i||x.owner===i)&&x.ctrl!==x.owner&&!this.war(x.ctrl,x.owner))x.ctrl=x.owner}
  for(const q of S.armies)if((q.n===i||foe.includes(q.n)&&S.R[q.r].owner===i)&&S.R[q.r].ctrl!==q.n&&!this.pal(q.n,S.R[q.r].ctrl)&&!this.war(q.n,S.R[q.r].ctrl))this.goHome(q);
  this.classifyWar(w);this.news('peace',[i,...foe],`${n.name} Pulls Out of the War`,[`"We have no quarrel with ${name(foe[0])}," said ${n.leader.nm}. ${n.adj} troops are on their way home.`,`${name(w[s][0])} fights on ${w[s].length>1?'with fewer friends':'alone'}.`],{i:2,r:n.cap});this.emit('map');return true};
/* Games saved before this rule: whoever was dragged into a war against a friend goes home, and enemies stop liking each other. */
M.oldFriends=function(){const S=this.S;for(const w of S.wars.slice())if(!w.civil)for(const s of['A','B'])for(const i of w[s].slice(1)){const foe=w[s==='A'?'B':'A'];
    if(!this.isMe(i)&&!this.willFight(i,foe,w[s])&&!S.R.some(x=>x.owner===i&&foe.includes(x.ctrl)||x.ctrl===i&&foe.includes(x.owner)))this.standDown(w,i)}
  for(const w of S.wars)for(const i of w.A)for(const j of w.B){this.sour(i,j,0,-36);this.sour(j,i,0,-36)}};
/* ---- declaring war ---- */
M.declare=function(a,b,why,goal){
  const S=this.S,A=this.n(a),B=this.n(b),x=S.R[goal]||S.R[B.cap];if(this.war(a,b))return;S.wn=S.wn||{};const wk=S.wn[x.nm]=(S.wn[x.nm]||0)+1;const nm=`the ${['','','Second ','Third ','Fourth ','Fifth ','Sixth '][wk]??wk+'th '}${x.nm} War`;
  if(this.partners(a).includes(b))S.compacts=S.compacts.filter(p=>!p.ids.includes(a));const w={id:S.uid++,nm,A:[a],B:[b],why,goal:x.id,d:S.day,days:0,pt:0,ws:0,cas:{},bt:0};
  const p=this.P(a,b);const hadNap=p.na>S.day,hadAl=p.al,neuB=this.isNeu(b);if(this.isNeu(a)){A.neu=0;A.rep-=9}if(neuB)B.neu=0;p.tr=0;p.al=0;p.na=0;p.sa=0;p.cr=null;p.t=100;S.wars.push(w);this.revengeEntry(w,a);this.revengeEntry(w,b);for(const y of S.R)if(!y.sg&&(y.ctrl===a||y.ctrl===b))y.gd=0;
  A.rep-=9+(hadNap?12:0)+(hadAl?16:0)+(neuB?10:0);this.mem(b,a,'war',-38,`${A.name} started ${nm}`,220);this.mem(a,b,'war',-12,nm,120);if(hadNap||hadAl)this.mem(b,a,'betray',-30,`${A.name} tore up our pact in ${this.year()}`,260);
  this.sour(b,a,70,-45);this.sour(a,b,40,-36);
  const habit=A.wq||0;
  if(D.GOV[A.gov].demo){if(habit<.6)this.mod(A,'hap',A._cab&&A._cab.hawk>.3?1.5:-1.5,5,'war fever');else{this.mod(A,'hap',-2,6,'another war');this.parPen(A,-.18*Math.min(2.5,habit),'starting another war',30);A.wear=C(A.wear+6*Math.min(2,habit),0,100)}}this.mod(B,'hap',1.5,6,'rally to the flag');A.ec.shock+=.012;B.ec.shock+=.02;
  for(const n of this.live()){if(n===A||n===B)continue;this.op(n.i,a,-7-(S.O[n.i][b]>20?8:0)-(neuB?9:0));if(neuB)this.mem(n.i,a,'war',-7,`${A.name} attacked neutral ${B.name}`,110);if(S.O[n.i][b]>35)this.mem(n.i,a,'war',-8,`${A.name}'s attack on ${B.name}`,80)}
  this.news('war',[a,b],this.r.pick([`${A.name} Declares War on ${B.name}`,`War: ${A.adj} Forces Cross into ${B.name}`]),[`${A.leader.nm} announced the attack before dawn. The causes are no mystery: ${D.list(why)}.`,`${B.leader.nm} has called up reserves and asked allies to honor their word.`,`The stated goal is ${x.nm}. Wars rarely stop at their stated goals.`],{i:3,r:x.id});
  for(const c of this.live()){if(c===A||c===B||this.atWar(c.i)&&this.war(c.i,a))continue;const pb=this.P(b,c.i),pa=this.P(a,c.i);
    if(this.partners(b).includes(c.i)){if(this.isMe(c.i)||this.willFight(c.i,[a],[b]))this.join(w,c.i,"B");else this.quitPact(c.i,b,a);continue}
    if(pb.al){if(this.isMe(c.i)){S.dec.push({k:'arms',a:b,foe:a,w:w.id});this.emit('decision');continue}const v=c.leader.t.hon*.75+S.O[c.i][b]/170-c.wear/90-(1-this.odds(c.i,a))*.35-(pa.al?.6:0)-(this.atWar(c.i)?.3:0)-Math.max(0,S.O[c.i][a]-10)/110;if(this.willFight(c.i,[a],[b])&&(this.jointReady(b,c.i)||v>.33+this.r.r(-.1,.1)))this.join(w,c.i,'B');else this.breakDeal(c.i,b,'ally')}
    else if(pa.al&&!this.isMe(c.i)&&this.willFight(c.i,[b],[a])&&(this.jointReady(a,c.i)&&!this.isNeu(c.i)||S.O[c.i][b]<-20&&c.leader.t.agg+this.r.f()*.4>.75))this.join(w,c.i,'A')}
  this.classifyWar(w);this.emit('war',w);this.emit('map');return w};
M.join=function(w,i,s){if(w.unEnd)return;const S=this.S,n=this.n(i),foe=w[s==='A'?'B':'A'],fr=w[s];if(foe.includes(i)||fr.includes(i))return;for(const f of foe){const p=this.P(i,f);p.tr=0;p.al=0;p.na=0;p.sa=0;p.cr=null;p.t=100;this.mem(f,i,'war',-18,`${n.name} joined ${w.nm} against us`,140);this.sour(f,i,50,-36);this.sour(i,f,40,-36)}for(const f of fr){this.mem(f,i,'aid',16,`${n.name} stood with us in ${w.nm}`,180);this.op(f,i,10)}fr.push(i);this.revengeEntry(w,i);this.classifyWar(w);n.rep=C(n.rep+4,0,100);
  this.news('war',[i,...fr.filter(x=>x!==i)],`${n.name} Enters ${w.nm}`,[`Honoring its ties to ${this.n(fr[0]).name}, ${n.name} is sending troops. ${this.n(foe[0]).name} now faces ${fr.length} enemies.`],{i:2,r:n.cap})};
/* ---- each month of war ---- */
M.rval=function(x){const n=this.n(x.owner);return x.pop+(x.id===n.cap?this.pop(n.i)*.08+1:0)+(x.res?1.5:0)};
M.warMonth=function(){const S=this.S;
  for(const n of this.live()){const m=n.mil,us=S.armies.filter(a=>a.n===n.i),G=n.ec.gdp/12,up=D.sum(us.flatMap(a=>a.u.map(u=>U[u.t].money)))*.055,f=m.bud/100*G;
    m.ready+=(C(f/Math.max(.05,up*1.5),.5,1.15)-m.ready)*.15;m.up=up;const mx=this.pop(n.i)*(.35+.62*this.L(n,'draft'));m.mx=mx;const surge=this.mobilizing(n);m.man=C(m.man+mx*.035*(surge?1.5:1),0,Math.max(mx,m.man*.97));
    const fac=D.sum(S.R.filter(r=>r.ctrl===n.i).map(r=>r.fac*(1-r.dev)));m.mk=(m.plants*.42+fac*.018)*C(m.bud/2.2,.3,2.2)*n.ec.sat.m*(this.L(n,'emerg')>1?1.35:1);if(n.plantOffline){if(m.plants>0)delete n.plantOffline;else m.mk=0}if(surge)m.mk*=2;if(m.mk>0&&m.arms<40+m.plants*10&&!this.issue(n,D.orders.production))m.mk=0;
    m.arms=Math.min(40+m.plants*10,m.arms+m.mk);
    for(const a of us){if(a.f)continue;const x=S.R[a.r],ok=x.ctrl===n.i&&x.owner===n.i;for(const u of a.u)if(u.h<1&&(m.man>.2||!U[u.t].man)){const d=Math.min(1-u.h,ok?.13:.04);u.h+=d*C(m.ready,.5,1.1);u.h=Math.min(1,u.h);m.man-=U[u.t].man*d*.4;this.recordService?.(n,U[u.t].man*d*.4)}}
    if(n.tq){for(const q of n.tq)if((q.left-=surge?2:1)<=0){q.d=1;const team=D.isTeam(q),rank=a=>team?D.hosts[q.t].indexOf(D.corps(a)):0,eligible=us.filter(a=>a.u.length<12&&!a.f&&!a.mv&&S.R[a.r].owner===n.i&&(team?!a.solo&&D.takes(a,q.t):!a.u.length||D.corps(a)===D.service(q.t)));let a=eligible.find(a=>a.id===q.a)||eligible.sort((p,s)=>rank(p)-rank(s)||p.u.length-s.u.length)[0];if(!a){a=this.newArmy(n.i,n.cap);us.push(a)}a.u.push(this.unit(q.t))}n.tq=n.tq.filter(q=>!q.d)}}
  for(const w of S.wars.slice()){w.days+=30;w.pt*=.97;w.press=(w.press||0)*.9;const side=s=>w[s],tot=s=>D.sum(S.R.filter(x=>side(s).includes(x.owner)).map(x=>this.rval(x)))||1,occ=(s,o)=>D.sum(S.R.filter(x=>side(s).includes(x.owner)&&side(o).includes(x.ctrl)).map(x=>this.rval(x)))/tot(s)*100;
    const ob=occ('B','A'),oa=occ('A','B');w.oa=oa;w.ob=ob;w.ws=C(ob*1.1-oa*1.1+w.pt*.9,-100,100);
    for(const s of['A','B'])for(const i of side(s)){const n=this.n(i),sc=s==='A'?w.ws:-w.ws,home=S.R.some(x=>x.owner===i&&x.ctrl!==i);if(w.cf){n.wear*=.985;continue}n.wear=C(n.wear+(.9+Math.max(0,-sc)*.02+(w.days>720?.5:0))*(home?.7:1)*(this.L(n,'emerg')>1?.85:1)*(w[s][0]===i?1:.7),0,100)}
    if(w.cf&&w.world){if(!w.unEnd&&S.day>=w.cf)w.cf=0;continue}
    if(w.cf){if(S.day>=w.cf){if(this.r.chance(.6+(w.press||0)))this.endWar(w,{});else{w.cf=0;this.news('war',[...w.A,...w.B],`Peace Negotiations Collapse in ${w.nm}`,[`Talks ended with both delegations blaming the other. Guns were heard again by nightfall.`],{i:2,r:w.goal})}}continue}
    if(!this.warDiplomacy(w))this.talks(w)}
};
M.endWish=function(w,i){const s=w.A.includes(i)?'A':'B',n=this.n(i),sc=s==='A'?w.ws:-w.ws,t=n.leader.t,held=this.S.R[w.goal].ctrl===i;return n.wear/95-.06+Math.max(0,-sc)/72+(n.stab<35?.14:0)+(n.ec.debt>n.ec.gdp*1.2?.1:0)+(w.press||0)+(s==='A'&&held&&sc>8?.34:0)-t.agg*.26-(sc>22&&!held&&s==='A'?.14:0)+(n.nextEl&&n.nextEl-this.S.day<240&&n.appr<48?.1:0)+(D.GOV[n.gov].demo&&(n._cab||{}).hawk<-.1?.14:0)};
/* what a side would ask for, given the score */
/* Occupation is reversible until the player accepts capitulation. */
M.conquest=function(w,b){
 const S=this.S,i=S.me?.n;
 if(!w||!S.wars.includes(w)||w.civil||!this.n(b)?.alive||S.me?.office!=='head'||this.war(i,b)!==w)return null;
 const team=w.A.includes(i)?w.A:w.B,leader=team[0],lands=this.own(b);
 const pending=lands.filter(x=>!team.includes(x.ctrl)),held=lands.length-pending.length;
 const allied=held-lands.filter(x=>x.ctrl===i).length;
 if(!lands.length)return null;
 const side=w.A.includes(b)?'A':'B',last=w[side].length===1;
 let reason='';
 if(pending.length)reason='Your side must occupy every region';
 else if(leader!==i)reason='Only the war leader can annex. '+this.n(leader).name+' leads your side.';
 else if(w.cf||w.unEnd)reason='Ceasefire in effect';
 else if(S.wars.some(z=>z!==w&&(z.A.includes(b)||z.B.includes(b))))reason='Their other war must end first';
 else if(w.world&&last)reason='Settle the final borders by treaty';
 return {lands,held,side,last,reason,pending,allied,leader};
};
M.annex=function(w,b){
 const q=this.conquest(w,b);
 if(!q||q.reason)return false;
 const S=this.S,i=S.me.n,n=this.n(b),win=q.side==='A'?'B':'A';
 const cede=q.lands.sort((x,y)=>(x.id===n.cap)-(y.id===n.cap)).map(x=>[x.id,i]);
 const abroad=S.armies.filter(a=>a.n===b&&a.u.length&&S.R[a.r].owner!==b).length;
 S.dec=S.dec.filter(d=>d.w!==w.id||d.k!=='peace');
 if(q.last){
  this.endWar(w,{win,cede},true);
 }else{
  // Keep the other belligerents fighting, including a successor coalition leader.
  w[q.side]=w[q.side].filter(id=>id!==b);
  for(const f of S.fights.slice()){
   if(f.an===b||f.bn===b){
    for(const id of [...f.A,...f.B]){const a=this.army(id);if(a)a.f=0}
    S.fights=S.fights.filter(z=>z!==f);
   }else for(const side of ['A','B'])f[side]=f[side].filter(id=>this.army(id)?.n!==b);
  }
  for(const x of S.R){
   if(x.ctrl===b){x.ctrl=x.owner;x.sg=null;x.gd=0}
   if(x.sg?.n===b)x.sg=null;
  }
  for(const [r] of cede)this.cede(S.R[r],i,b);
 }
 n.tq=[];n.queue=[];
 this.news('terr',[i,b],this.n(i).name+' annexes '+n.name,[
  'All '+cede.length+' regions are now under permanent rule. The former government has fallen.',
  abroad?abroad+' formations abroad surrendered and disbanded.':'Remaining forces surrendered.'
 ],{i:3,r:n.cap});
 this.emit('map');return true;
};
M.terms=function(w,win){const S=this.S,s=win==='A'?w.ws:-w.ws,me=w[win],th=w[win==='A'?'B':'A'],P0=me[0],k=s<13?0:s<48?1:s<76?2:3;
  const c=S.R.filter(x=>th.includes(x.owner)&&(me.includes(x.ctrl)||x.id===w.goal||x.core===P0)).map(x=>[x,(x.core===P0?3:0)+(x.id===w.goal&&win==='A'?2.5:0)+(me.includes(x.ctrl)?2:0)+(x.res?.7:0)-(x.id===this.n(x.owner).cap&&s<80?9:0)]).filter(z=>z[1]>(s>58?1.5:2.4)).sort((a,b)=>b[1]-a[1]).slice(0,k).map(z=>[z[0].id,me.includes(z[0].ctrl)&&z[0].ctrl!==P0&&z[0].core!==P0?z[0].ctrl:P0]);
  return{win,cede:c,rep:s>30?Math.round(this.n(th[0]).ec.gdp*.012*(s/60)*10)/10:0}};
M.talks=function(w){if(w.world)return;const S=this.S,a=w.A[0],b=w.B[0],A=this.n(a),B=this.n(b);if(!A.alive||!B.alive){this.endWar(w,{});return}
  const ea=this.endWish(w,a),eb=this.endWish(w,b),capB=S.R[B.cap].ctrl!==b,capA=S.R[A.cap].ctrl!==a,me=S.me&&(this.isMe(a)||this.isMe(b));
  if(!me){
    if(w.ws>88||(capB&&w.ob>62)){this.endWar(w,this.terms(w,'A'),1);return}
    if(w.ws<-88||(capA&&w.oa>62)){this.endWar(w,this.terms(w,'B'),1);return}
    if(w.days<90)return;
    if(ea>.6&&eb>.6){const t=Math.abs(w.ws)<24?{}:this.terms(w,w.ws>0?'A':'B');if(Math.abs(w.ws)<24&&this.r.chance(.3)){w.cf=S.day+180;this.holdLines(w);this.news('peace',[...w.A,...w.B],`Ceasefire in ${w.nm}`,[`Both armies will hold their lines for six months while envoys talk. Nobody is calling it peace yet.`],{i:2,r:w.goal});return}this.endWar(w,t);return}
    if(w.ws>34&&eb>.72||w.ws<-34&&ea>.72){if(this.r.chance(.5))this.endWar(w,this.terms(w,w.ws>0?'A':'B'))}
    return}
  if(w.days<90||(w.ask||0)>S.day)return;const ai=this.isMe(a)?b:a,sd=w.A.includes(ai)?'A':'B',sc=sd==='A'?w.ws:-w.ws,e=this.endWish(w,ai);
  if(sc>70||e>.6){w.ask=S.day+150;const t=sc>13?this.terms(w,sd):sc<-20?this.terms(w,sd==='A'?'B':'A'):{};if(sc<-20&&t.cede)t.cede=t.cede.slice(0,Math.max(1,t.cede.length-1));S.dec.push({k:'peace',w:w.id,a:ai,t});this.emit('decision')}};
/* chance the enemy takes the player's terms */
M.peaceOdds=function(w,t){const S=this.S,i=S.me.n,sd=w.A.includes(i)?'A':'B',ai=w[sd==='A'?'B':'A'][0],sc=sd==='A'?w.ws:-w.ws,e=this.endWish(w,ai);let ask=0;for(const[r,to]of t.cede||[])ask+=(w[sd].includes(to)?1:-1)*(this.rval(S.R[r])/this.pop(ai)*1.6+(w[sd].includes(S.R[r].ctrl)?.06:.28));ask+=(t.rep||0)/this.n(ai).ec.gdp*14*(t.win===sd?1:-1);const v=e-.55+sc/95-ask;return C(1/(1+Math.exp(-v*6.5)),.01,.99)};
M.endWar=function(w,t,cap){
  if(!this.S.wars.includes(w))return false;
  if(w.world){
    if(!t.signed&&!(t.un&&w.unEnd&&this.S.day>=w.unEnd)&&!(t.isolation&&w.struck?.some(i=>this.isolated(w,this.n(i)))))return false;
    const clauses=new Map(t.signed?t.cede||[]:[]);
    for(const x of this.worldLands(w))if(!clauses.has(x.id))clauses.set(x.id,x.ctrl);
    t={...t,cede:[...clauses]};
    if(!t.win){
      const isolated=t.isolation&&w.struck?.find(i=>this.isolated(w,this.n(i)));
      const net=D.sum(t.cede.map(([id,to])=>{
        const from=this.S.R[id].owner;
        return w.A.includes(from)&&w.B.includes(to)?-1:w.B.includes(from)&&w.A.includes(to)?1:0;
      }));
      if(typeof isolated==='number')t.win=w.A.includes(isolated)?'B':'A';
      else if(net)t.win=net>0?'A':'B';
    }
    this.S.dec=this.S.dec.filter(d=>d.w!==w.id);
  }
  const S=this.S,a=w.A[0],b=w.B[0],A=this.n(a),B=this.n(b);for(const q of Object.values(w.nuclearHistory||{})){
    const pair=this.P(q.from,q.to);
    pair.recovery={from:q.from,after:S.day+360,strike:q.strike}
  }
  S.wars=S.wars.filter(z=>z!==w);const win=t.win||null,W=win?this.n(w[win][0]):null,L=win?this.n(w[win==='A'?'B':'A'][0]):null,names=[];
  for(const f of S.fights.slice())if([...w.A,...w.B].includes(f.an)&&[...w.A,...w.B].includes(f.bn)&&!this.war(f.an,f.bn)){for(const s of['A','B'])for(const id of f[s]){const q=this.army(id);if(q)q.f=0}S.fights=S.fights.filter(z=>z!==f)}
  for(const[r,to]of t.cede||[]){const x=S.R[r],from=x.owner;if(from===to)continue;names.push(x.nm);this.cede(x,to,from);this.mem(from,to,'land',-38,`${this.n(to).name} took ${x.nm} in ${this.year()}`,300)}
  /* only this war ends: a siege somebody lays in another war goes on, with the garrison it has already beaten */
  for(const x of S.R){if(x.ctrl!==x.owner&&!this.war(x.ctrl,x.owner))x.ctrl=x.owner;if(x.sg&&this.war(x.sg.n,x.ctrl))continue;x.sg=null;if([...w.A,...w.B].some(i=>i===x.owner||i===x.ctrl))x.gd=0}
  if(t.rep&&W&&L){D.payOnce(L,'reparations',t.rep);D.payIn(W,'reparations',t.rep);L.ec.shock+=.01}
  for(const i of w.A)for(const j of w.B){const p=this.P(i,j);p.tu=S.day+1800;p.t=50;const k=names.length?8:14;this.mem(i,j,'peace',k,`the peace of ${this.year()}`,90);this.mem(j,i,'peace',k,`the peace of ${this.year()}`,90)}
  for(const q of S.armies)if([...w.A,...w.B].includes(q.n)&&!q.f&&S.R[q.r].ctrl!==q.n&&!this.P(q.n,S.R[q.r].ctrl).al&&!this.war(q.n,S.R[q.r].ctrl))this.goHome(q);
  const cas=D.sum(Object.values(w.cas)),yrs=w.days/360;
  for(const s of['A','B'])for(const i of w[s]){const n=this.n(i),won=win===s,lost=win&&!won,hb=1+.7*(n.wq||0);n.pride=C(n.pride+(won?this.glory(n,22):lost?-26:-4),-80,80);if(won){this.mod(n,'hap',5/hb,10,'victory');this.mod(n,'hap',3/hb,20,'victory')}else this.mod(n,'hap',1.5,8,'peace');if(i===w[s][0]){if(lost)this.parPen(n,-.6,`losing ${w.nm}`,50);else if(s==='A'&&n.wear>48&&!won)this.parPen(n,-.5,`the pointless ${w.nm.replace('the ','')}`,50);else if(won)n.parties[n.pm].pen.push({w:.4/hb,d:S.day,h:18,x:`winning ${w.nm}`})}if(lost)n.stab-=7}
  this.settleRevenge(w,win);
  /* a habit of war: every war adds to it, the side that started one most of all. It fades over a few years */
  for(const i of[...w.A,...w.B])this.n(i).wq=(this.n(i).wq||0)+(i===a?1:.4);
  for(const i of[...w.A,...w.B]){const n=this.n(i);if(n.alive&&!this.atWar(i)){n.pq=S.day;this.mod(n,'conf',.03,24,'peace dividend')}}
  this.news('peace',[...w.A,...w.B],win?(cap?`${L.name} Surrenders, ${w.nm} Ends`:`${D.cap(w.nm)} Ends in ${W.adj} Victory`):`${D.cap(w.nm)} Ends Without a Winner`,[w.world?(t.un?'Council ceasefire completed. ':t.isolation?'An isolated nation suffered a nuclear strike. ':'Both coalitions signed a peace treaty. ')+(names.length?'New borders · '+t.cede.map(([r,to])=>S.R[r].nm+' → '+this.n(to).name).join(', '):'No territory changed hands.'):names.length?`Under the treaty ${D.list(names)} ${names.length>1?'pass':'passes'} to ${W.name}.${t.rep?` ${L.name} will also pay ${D.money(t.rep)} in reparations.`:''}`:`Borders return to where they were. ${w.days<360?'It lasted '+Math.round(w.days/30)+' months':'It took '+yrs.toFixed(1)+' years'} to change nothing.`,`About ${cas.toLocaleString('en-US')} people were killed or wounded across ${w.bt||0} battles.`,win?`${L.adj} schoolchildren will learn the name of ${names[0]||'this war'} for a long time.`:`Voters in both countries are asking what it was for.`],{i:3,r:w.goal});
  if(S.me&&[...w.A,...w.B].includes(S.me.n))this.emit('peace',{w,win,names});this.emit('map')};
/* ---- AI generals ---- */
/* Hop counts from one region over every map edge, stopping at 6. The map never changes, so results are kept per region. */
D.hops=function(G,from){
  const all=G._hops||(G._hops=[]);if(all[from])return all[from];
  const h=new Uint8Array(G.land.length).fill(6);h[from]=0;let q=[from];
  for(let k=1;k<6&&q.length;k++){const nx=[];for(const u of q)for(const e of G.adj[u])if(h[e.r]===6&&e.r!==from){h[e.r]=k;nx.push(e.r)}q=nx}
  return all[from]=h;
};
const doctrines=[
 {name:'Vanguard',desc:'Presses closer odds and targets capitals',floor:.37,odds:-.07,home:0,cap:1.4,travel:.8},
 {name:'Guardian',desc:'Defends home territory and withdraws earlier',floor:.54,odds:.06,home:2,cap:0,travel:.93},
 {name:'Methodical',desc:'Favors short routes and decisive odds',floor:.48,odds:.09,home:.4,cap:0,travel:1.16},
 {name:'Expeditionary',desc:'Pursues distant objectives',floor:.43,odds:0,home:0,cap:.6,travel:.56}
];
D.doctrine=g=>doctrines[D.hash(g.nm)%4];
M.generals=function(n){const S=this.S,G=this.G,t=n.leader.t,us=S.armies.filter(a=>a.n===n.i&&a.au&&!a.f&&a.u.length);if(!us.length)return;
  const en=new Set();for(const w of this.warsOf(n.i))if(!w.cf)for(const i of w.A.includes(n.i)?w.B:w.A)en.add(i);if(!en.size)return;
  const tgt=new Set(),foes=new Map(),none=[];
  // Enemy armies by region, in the original order. Orders below change routes, not positions.
  for(const b of S.armies)if(b.u.length&&en.has(b.n)){const l=foes.get(b.r);if(l)l.push(b);else foes.set(b.r,[b])}
  for(const a of us){if(a.cd>0||a.mv)continue;const hp=D.sum(a.u.map(u=>u.h))/a.u.length;if(S.R[a.r].sg&&S.R[a.r].sg.n===n.i)continue;const plan=D.doctrine(this.officer(a));if(hp<plan.floor||a.mor<plan.floor){if(S.R[a.r].ctrl!==n.i||S.R[a.r].owner!==n.i){const h=S.R.filter(x=>x.owner===n.i&&x.ctrl===n.i);if(h.length){const c=G.land[a.r];h.sort((x,y)=>D.dist(G.land[x.id].x,G.land[x.id].y,c.x,c.y)-D.dist(G.land[y.id].x,G.land[y.id].y,c.x,c.y));this.order(a,h[0].id)}}continue}
    let best=null,bv=-1e9;const mp=this.aPow(a),hop=D.hops(G,a.r);
    for(const x of S.R){if(!this.canDeploy(a,x.id))continue;const foe=foes.get(x.id)||none,hostile=en.has(x.ctrl);if(!foe.length&&!hostile)continue;
      // A route can never take fewer steps than the map's hop count, so this skips only searches that would be rejected below.
      if(hop[x.id]>5)continue;
      const p=x.id===a.r?[]:this.path(a,x.id);if(!p||p.length>5)continue;const fp=D.sum(foe.map(b=>this.est(n.i,b.n,this.aPow(b),'a'+b.id).mid)),gp=(!x.gd&&(x.fort>=1||this.big(x)))?2.2+x.fort*2.2:0,q=mp/Math.max(.4,(fp+gp)*D.TERR[G.land[x.id].terr].df*(hostile?1+.1*x.fort:.92)),pw=Math.pow(q,1.7)/(1+Math.pow(q,1.7));
      if(pw<.4+plan.odds+t.cau*.16-t.agg*.12)continue;let v=this.rval(x)*.13+pw*2.2-p.length*plan.travel+(x.owner===n.i?1.6+plan.home:0)+(x.core===n.i?.9:0)+S.wars.some(w=>w.goal===x.id)*.9+(x.id===this.n(x.owner).cap?.15+plan.cap:0)-(tgt.has(x.id)?1.1:0)+this.r.f()*.5;if(v>bv){bv=v;best=x}}
    if(best&&best.id!==a.r){if(this.order(a,best.id))tgt.add(best.id)}
    else if(!best){const own=S.R.filter(x=>x.owner===n.i&&x.ctrl===n.i&&G.adj[x.id].some(e=>en.has(S.R[e.r].ctrl)));if(own.length&&!own.some(x=>x.id===a.r)){own.sort((x,y)=>this.rval(y)-this.rval(x));this.order(a,own[Math.min(own.length-1,this.r.i(0,1))].id)}}}
};
M.garrison=function(n){const S=this.S,us=S.armies.filter(a=>a.n===n.i&&a.au&&!a.f&&!a.mv);if(!us.length)return;const b=S.R.filter(x=>x.owner===n.i&&x.ctrl===n.i).map(x=>{let v=x.id===n.cap?22:0;for(const e of this.G.adj[x.id]){const o=S.R[e.r].owner;if(o!==n.i)v=Math.max(v,this.P(n.i,o).t+(x.core!==n.i?9:0)+x.pop*.8)}return[x,v]}).sort((p,q)=>q[1]-p[1]);const want=b.slice(0,us.length).map(x=>x[0].id);const free=us.filter(a=>!want.includes(a.r)),open=want.filter(r=>!us.some(a=>a.r===r));free.forEach((a,i)=>{if(open[i]!==undefined)this.order(a,open[i])})};
})(globalThis.D=globalThis.D||{});
/* stepping out of a battle before it starts */
(function(D){'use strict';const C=D.clamp,M=D.Sim.prototype;
M.canLeave=function(f,s){const a=this.army(f[s][0]);if(!a)return false;const x=this.S.R[f.r];return this.G.adj[x.id].some(e=>this.pal(a.n,this.S.R[e.r].ctrl)&&!this.foes(a.n,e.r).length)};
M.withdraw=function(f,s){const S=this.S,x=S.R[f.r];S.fights=S.fights.filter(z=>z!==f);for(const q of['A','B'])for(const id of f[q]){const a=this.army(id);if(!a)continue;a.f=0;a.cd=q===s?16:4;if(q===s){a.mor=C(a.mor-.12,.2,1);a.u.forEach(u=>u.h=Math.max(.12,u.h-.05));this.retreat(a,x)}}
  if(s==='B'){const w=f.A.map(i=>this.army(i)).filter(a=>a&&a.u.length);if(w.length&&this.war(f.an,x.ctrl))x.sg={n:f.an,d:Math.round(8+x.pop)}}const n=this.n(s==='A'?f.an:f.bn);n.pride=C(n.pride-3,-80,80);this.emit('map')};
})(globalThis.D);
