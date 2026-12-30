/* ==== orbital.js ==== Satellites. Only a nation with an operational National AI
   can build, launch and run them. Surveillance satellites watch every other
   nation. Warfare satellites support armies, most of all far from home. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.SATS={
 surv:{n:'Surveillance satellite',cost:6,chips:2,metal:0,days:180,run:.12,max:4,
  s:'Watches every other nation. Sharper estimates of armies, fewer false field reports, hidden camps found, and a free intelligence survey of a rival every quarter.'},
 war:{n:'Warfare satellite',cost:14,chips:3,metal:2,days:270,run:.25,max:3,
  s:'Targeting, navigation and strike support for your forces. Worth more the farther a battle is from your capital. A rival constellation blunts it.'}
};
M.space=function(n){return n.space??={surv:0,war:0,q:[]}};
/* satellites need the national AI to fly them */
M.sats=function(n,k){return n?.nationalAI&&n.space?n.space[k]||0:0};
// Era modules register their own missions. Only the order is persisted.
// Check live assets on each use so a broken link suspends the order automatically.
D.spaceDuties={
 recon:{name:'Reconnaissance',sat:'surv',effect:'+8 points of intelligence certainty about other nations.'},
 relay:{name:'Combat communications',sat:'war',effect:'Increase the orbital battle support bonus by 25%.'}
};
M.spaceDutyLock=function(n,k){
 if(!Object.hasOwn(D.spaceDuties,k))return 'Unknown mission';
 if(!n?.alive||!n.branches?.space)return 'Establish Space Force';
 if(!n.nationalAI)return 'Requires an online National AI';
 const d=D.spaceDuties[k];
 if(!this.sats(n,d.sat))return 'Launch a '+D.SATS[d.sat].n.toLowerCase();
 return d.lock?.(this,n)||''
};
M.spaceActive=function(n,k){
 return n?.space?.duty===k&&!this.spaceDutyLock(n,k)
};
M.assignSpace=function(n,k){
 if(this.spaceDutyLock(n,k)||this.isMe(n.i)&&this.may('budget')||n.space.duty===k)return false;
 n.space.duty=k;
 return true
};
M.spaceIntel=function(n){
 return 5*Math.min(3,this.sats(n,'surv'))+(this.spaceActive(n,'recon')?8:0)
};
M.spaceSupport=function(n){
 const w=this.sats(n,'war');
 return w?(.04+.035*Math.min(3,w))*(this.spaceActive(n,'relay')?1.25:1):0
};
M.satLock=function(n,k){
 const z=D.SATS[k];if(!z)return 'Unknown satellite';
 if(!n?.alive)return 'No government';
 if(!n.nationalAI)return n.hz?.offline?'National AI is offline':n.aiDue?'National AI is still training':'Requires an operational National AI';
 const s=this.space(n);
 if(s[k]+s.q.filter(q=>q.k===k).length>=z.max)return 'Constellation full · '+z.max;
 if(s.q.length>=2)return 'Two launches already scheduled';
 if((n.hz?.stock.chips||0)<z.chips)return 'Needs '+z.chips+' chips';
 if(z.metal&&(n.hz?.stock.metal||0)<z.metal)return 'Needs '+z.metal+' metal';
 if(n.ec.tre<z.cost)return 'Needs $'+z.cost+'B in cash';
 if(this.isMe(n.i)&&this.S.me.office!=='head')return 'Only the head of government can order a launch';
 return '';
};
M.launchSat=function(n,k){
 if(this.satLock(n,k))return false;
 const z=D.SATS[k],s=this.space(n),S=this.S;
 D.payOnce(n,'space',z.cost);n.hz.stock.chips-=z.chips;if(z.metal)n.hz.stock.metal-=z.metal;
 const after=s.q.length?Math.max(...s.q.map(q=>q.due)):S.day;
 s.q.push({k,due:Math.max(S.day,after)+z.days});
 return true;
};
const books=M.books;
M.books=function(n,L){
 const o=books.call(this,n,L),s=n.space;
 if(s&&(s.surv||s.war))o.xb.space=s.surv*D.SATS.surv.run+s.war*D.SATS.war.run;
 return o;
};
/* 0 at home, 1 on the far side of the world */
M.farness=function(n,r){
 const G=this.G,a=G.land[n.cap],b=G.land[r];if(!a||!b)return 0;
 const c=this.cache;
 if(c.spanDay!==this.S.day){
  let m=1;const caps=this.live().map(x=>G.land[x.cap]).filter(Boolean);
  for(const p of caps)for(const q of caps)m=Math.max(m,D.dist(p.x,p.y,q.x,q.y));
  c.span=m;c.spanDay=this.S.day;
 }
 return C((D.dist(a.x,a.y,b.x,b.y)/c.span-.15)/.55,0,1);
};
M.orbitBonus=function(n,r){
 const base=this.spaceSupport(n);if(!base||r==null||r<0)return 0;
 return base*(.35+.65*this.farness(n,r));
};
/* a rival constellation over the same battle cancels half of yours */
M.orbitNet=function(n,foe,r){
 if(!n)return 0;
 return Math.max(0,this.orbitBonus(n,r)-(foe?.5*this.orbitBonus(foe,r):0));
};
const sidePow=M.sidePow;
M.sidePow=function(f,s){
 const p=sidePow.call(this,f,s);
 const n=this.n(s==='A'?f.an:f.bn),foe=this.n(s==='A'?f.bn:f.an);
 const b=n?.space?this.orbitNet(n,foe,f.r):0;
 return b?p*(1+b):p;
};
const sure=M.sure;
M.sure=function(i,b){
 const v=sure.call(this,i,b);
 return i===b?v:Math.min(100,v+this.spaceIntel(this.n(i)));
};
const fieldReport=M.fieldReport;
M.fieldReport=function(i,j){
 const f=fieldReport.call(this,i,j),k=this.sats(this.n(i),'surv');
 if(!k||f.verified)return f;
 const risk=f.risk*(1-.18*Math.min(3,k));
 const roll=D.hash([this.S.seed,'report',f.period,i,j].join('/'))/4294967296;
 return {...f,risk,error:roll<risk?(roll<risk/2?.56:1.52):1,source:f.source+' · satellite checked'};
};
const dipMonth=M.dipMonth;
M.dipMonth=function(){
 dipMonth.call(this);
 for(const a of this.live()){
  const k=this.sats(a,'surv');if(!k)continue;
  for(const b of this.live())if(b!==a){
   const v=a.intel[b.i]||0,goal=Math.min(98,v+7*Math.min(3,k));
   a.intel[b.i]=v+(goal-v)*.25;
  }
 }
};
M.spaceMonth=function(){
 const S=this.S;
 for(const n of this.live()){
  const s=n.space;
  if(s?.q.length){
   const done=s.q.filter(q=>q.due<=S.day);
   s.q=s.q.filter(q=>q.due>S.day);
   for(const q of done){
    s[q.k]++;
    if(this.isMe(n.i))this.news('tech',n.i,D.SATS[q.k].n+' reaches orbit',[n.name+' now flies '+s.surv+' surveillance and '+s.war+' warfare satellites.'],{i:2});
   }
  }
  if(!this.isMe(n.i)){
   this.spaceAI(n);
   if(n.branches?.space&&n.nationalAI){
    const order=this.atWar(n.i)?['warning','relay','recon']:['recon','warning','relay'];
    const next=order.find(k=>!this.spaceDutyLock(n,k));
    if(next)this.assignSpace(n,next)
   }
  }
  const k=this.sats(n,'surv');
  if(!k)continue;
  /* the cameras find what is hidden on the ground */
  for(const b of this.live())if(b!==n&&b.camps?.some(c=>!c.exposed&&!c.seen?.[n.i])&&this.r.chance(Math.min(.6,.18*k)))this.campSeen(n,b,'sat');
  if(k>=2&&S.mo%3===0){
   const b=this.live().filter(b=>b!==n).sort((x,y)=>this.P(n.i,y.i).t-this.P(n.i,x.i).t||x.i-y.i).find(b=>!(n.files?.[b.i]?.day>S.day-170));
   if(b)this.survey(n,b);
  }
 }
};
M.spaceAI=function(n){
 if(!n.nationalAI||n.ec.tre<25||!this.r.chance(.08))return;
 const s=this.space(n),k=s.surv<2?'surv':(this.atWar(n.i)||n.leader.t.agg>.55)&&s.war<2?'war':s.surv<3?'surv':null;
 if(k&&!this.satLock(n,k))this.launchSat(n,k);
};
const month=M.month;
M.month=function(){month.call(this);this.spaceMonth()};
})(globalThis.D);
