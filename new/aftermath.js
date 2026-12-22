/* ==== aftermath.js ==== Defeat, revenge and foreign-backed changes of government. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const canRule=(s,n)=>n?.alive&&(!s.isMe(n.i)||s.S.me.office==='head');
const other=side=>side==='A'?'B':'A';
D.rearmRate=.06;
D.reparationRate=.08;
M.mobilizing=function(n){return !!n.revenge?.active&&this.S.day<=n.revenge.until};
M.canRearm=function(n){
 return !!(canRule(this,n)&&n.revenge&&!n.revenge.active&&this.S.day<n.revenge.deadline&&!this.atWar(n.i));
};
M.startRearm=function(n){
 if(!this.canRearm(n)||!this.issue(n,D.orders.rearm))return false;
 const r=n.revenge;
 r.active=true;r.until=this.S.day+1080;
 n.ec.shock+=.025;
 for(const j of r.foes)if(this.n(j)?.alive){
  const p=this.P(n.i,j);p.t=C(p.t+18,0,100);
  this.mem(n.i,j,'war',-24,'revenge for '+r.name,72);
 }
 this.news('war',[n.i,...r.foes],n.name+' begins rearmament',
  ['After losing '+r.name+', '+n.leader.nm+' has pledged 6% of GDP a year to rebuild the armed forces.',
   'Another defeat will trigger mandatory payments to every victor.'],{i:2});
 return true;
};
D.DEC.rearm={
 t:()=> 'Rearm after defeat?',
 x:(s,n,d)=>d.name+' is over. Double arms output and training speed, with 50% more recruits for up to three years. Costs 6% of GDP annually. Lose your next war and pay 8% of GDP split among all winners, even if the program has expired.',
 o:[['Begin rearmament','4 parts, 4 metal, 3 oil, 2 copper plus monthly costs',(s,n)=>s.startRearm(n),(s,n)=>s.canRearm(n)&&!s.shortage(n,D.orders.rearm)],
    ['Rebuild peacefully','You can reconsider under Military → Rearmament for one year.',()=>{}]]
};
// Bind liability on entry, so a second simultaneous war cannot settle it.
M.revengeEntry=function(w,i){
 const n=this.n(i),r=n.revenge;
 if(!r||w.civil||r.war!=null)return;
 if(r.active)r.war=w.id;else delete n.revenge;
};
M.settleRevenge=function(w,win){
 const S=this.S;
 for(const side of ['A','B'])for(const i of w[side]){
  const n=this.n(i),r=n.revenge,lost=win===other(side);
  if(r?.war===w.id){
   if(lost){
    const winners=Array.from(new Set(w[win])).filter(j=>this.n(j).alive);
    if(winners.length){
     const total=n.ec.gdp*D.reparationRate,share=total/winners.length;
     const cash=Math.min(total,Math.max(0,n.ec.tre));
     D.payOnce(n,'reparations',cash);n.ec.debt+=total-cash;n.ec.shock+=.035;
     for(const j of winners)D.payIn(this.n(j),'reparations',share);
     const rec={id:w.id,d:S.day,name:w.nm,from:i,winners,share,total,borrowed:total-cash,
       payer:n.name,payees:winners.map(j=>this.n(j).name)};
     const log=S.reparations??=[];log.unshift(rec);log.length=Math.min(log.length,36);
     this.news('peace',[i,...winners],n.name+' owes reparations to every victor',
      [D.money(total)+' paid after '+w.nm+'. '+D.list(rec.payees)+' each received '+D.money(share)+'.',
       rec.borrowed>0?D.money(rec.borrowed)+' was added to the defeated nation’s debt.':'The treasury covered the payment.'],{i:3});
    }
   }
   delete n.revenge;
  }
  if(!lost||!n.alive||n.revenge?.active||this.atWar(i))continue;
  n.revenge={name:w.nm,foes:w[win].slice(),deadline:S.day+360};
  if(this.isMe(i)&&this.canRearm(n)){
   S.dec.push({k:'rearm',name:w.nm});this.emit('decision');
  }else if(!this.isMe(i)&&n.ec.debt<n.ec.gdp*1.6&&
    (n.leader.t.agg>.56||n.pride<-30||this.r.chance(.22)))this.startRearm(n);
 }
};
const books=M.books;
M.books=function(n,L){
 const b=books.call(this,n,L);
 if(this.mobilizing(n))b.xb.rearm=n.ec.gdp*D.rearmRate/12;
 return b;
};
// Foreign influence is attached to one incumbent. It does not pass to a successor.
M.leverage=function(a,b){
 if(!a?.alive||!b?.alive||a===b)return 0;
 return Math.max(this.pow(a.i)/Math.max(1,this.pow(b.i)),a.ec.gdp/Math.max(.01,b.ec.gdp));
};
M.sponsor=function(n){
 const p=n?.patron,a=this.n(p?.by);
 if(!p||p.until<=this.S.day||p.leader!==n.leader.nm||n.gov!=='junta'||a?.name!==p.name||
    this.war(a.i,n.i)||this.leverage(a,n)<=1)return null;
 return a;
};
M.coupPlan=function(a,b){
 const cost=a.ec.gdp*.006,power=this.leverage(a,b),S=this.S;
 let lock='';
 if(!canRule(this,a)||!b?.alive||a===b)lock='Requires a head of government';
 else if(power<=1)lock='Need a larger army or economy';
 else if(this.war(a.i,b.i)||this.treatyFriends(a.i).includes(b.i))lock='Choose a country outside your alliances and wars';
 else if(this.sponsor(b)||b.patron?.until>S.day&&b.patron.leader===b.leader.nm)lock='Already backed by a foreign government';
 else if(b.stab>=50&&b.appr>30)lock='Requires stability below 50 or approval at 30% or lower';
 else if(b.cd.takeover>S.day)lock='Security alert until '+this.date(b.cd.takeover);
 else if(a.ec.tre<cost)lock='Treasury shortfall';
 else if(this.isMe(a.i)&&S.me.pc<15)lock='Need 15 influence';
 const odds=C(.21+(50-b.stab)*.008+Math.min(3,power-1)*.105+(a.intel[b.i]||0)/400-(b.fbi?.12:0),.08,.88);
 return {cost,odds,power,lock};
};
M.backCoup=function(a,b){
 const plan=this.coupPlan(a,b);
 if(plan.lock)return false;
 D.payOnce(a,'takeover',plan.cost);
 if(this.isMe(a.i))this.S.me.pc-=15;
 b.cd.takeover=this.S.day+720;
 a.rep=C(a.rep-8,0,100);
 if(!this.r.chance(plan.odds)){
  this.mem(b.i,a.i,'betray',-38,'an attempted coup',100);this.op(b.i,a.i,-32);
  this.P(a.i,b.i).t=C(this.P(a.i,b.i).t+25,0,100);
  this.news('coup',[a.i,b.i],b.name+' foils a foreign-backed coup',a.name+' was implicated. The government remains in office.',{i:2});
  return 'failed';
 }
 this.coup(b);
 b.patron={by:a.i,name:a.name,leader:b.leader.nm,until:this.S.day+1440,order:'trade',next:this.S.day};
 this.op(b.i,a.i,40);this.P(a.i,b.i).t=12;this.enforcePatron(a,b);
 this.news('coup',[a.i,b.i],a.name+' installs '+b.leader.nm+' in '+b.name,
  'The new military council answers to '+a.name+' for up to four years. Its first priority is trade with its sponsor.',{i:3});
 return 'installed';
};
D.directives={trade:'Open trade',arms:'Expand the army',vote:'Follow Council votes'};
M.directive=function(a,b,k){
 if(!canRule(this,a)||this.sponsor(b)!==a||!Object.hasOwn(D.directives,k)||b.patron.next>this.S.day)return false;
 b.patron.order=k;b.patron.next=this.S.day+90;
 this.enforcePatron(a,b);
 this.news('treaty',[a.i,b.i],b.leader.nm+' accepts orders from '+a.name,D.directives[k],{i:1});
 return true;
};
M.enforcePatron=function(a,b){
 const p=this.P(a.i,b.i),order=b.patron.order;
 if(order==='trade'&&!p.sa)p.tr=1;
 if(order==='arms')b.mil.bud=Math.max(5,b.mil.bud);
};
M.foreignPressure=function(){
 const S=this.S,L=this.live();
 for(const b of L)if(b.patron){
  const a=this.sponsor(b);
  if(!a){
   this.news('lead',b.i,b.name+' leaves '+b.patron.name+'’s sphere','Foreign orders have ended.');
   delete b.patron;continue;
  }
  if(!this.isMe(a.i)&&S.day>=b.patron.next&&S.day%180===0)
   this.directive(a,b,this.atWar(a.i)?'arms':S.council.cur?'vote':'trade');
  this.enforcePatron(a,b);
 }
 if(S.day%180!==0)return;
 // At most one foreign attempt per half-year. AI targets unstable rivals.
 for(const b of L.filter(n=>n.stab<38||n.appr<=22)){
  const a=L.find(z=>z!==b&&!this.isMe(z.i)&&!z.patron&&z.leader.t.agg>.52&&
    this.O(z.i,b.i)<-20&&!this.coupPlan(z,b).lock);
  if(a&&this.r.chance(.14)){this.backCoup(a,b);break}
 }
};
})(globalThis.D);
