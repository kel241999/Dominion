/* ==== backchannel.js ==== Private talks between world leaders.
   A one-on-one call builds a personal bond that is separate from the official
   relationship between the two nations. The bond still moves both nations:
   opinions drift, deals come easier, wars get harder to start. Nobody else
   knows unless a top-tier counterintelligence service uncovers it. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const key=(a,b)=>Math.min(a,b)+'_'+Math.max(a,b);
D.CI=['None','Basic','Advanced','Top tier'];
D.ciCost=6;D.ciRun=.2;D.talkCost=3;
D.TALKS={
 rapport:{n:'Build personal trust',need:-100,s:'An off-the-record conversation, leader to leader. Raises your personal bond.'},
 peace:{n:'Secret peace feelers',need:-100,war:1,s:'Float terms quietly. Raises the pressure for peace in the war between you.'},
 nap:{n:'No-strike understanding',need:20,s:'Neither of you starts a crisis or a war against the other while you both lead. Breaking it ends the relationship.'},
 trade:{n:'Quiet commerce',need:15,s:'Unannounced trade help for a year. Both economies gain a little productivity.'},
 intel:{n:'Share intelligence',need:30,s:'Pool what your services know for a year. Your picture of every other nation improves.'},
 vote:{n:'Ask for a Council vote',need:25,s:'For a year their delegation votes the way you vote in the International Council.'},
 against:{n:'Coordinate against a rival',need:35,third:1,s:'For a year they cool toward a nation you name and back measures against it.'}
};
/* ---------------- counterintelligence ---------------- */
M.ciTier=function(n){
 if(!n?.fbi)return 0;
 if(n.ciDirectorate&&n.cia)return 3;
 return n.cia||n.sweep>this.S.day?2:1;
};
M.ciLock=function(n){
 if(n.ciDirectorate)return 'Operational';
 if(!n.fbi)return 'Establish the FBI first';
 if(!n.cia)return 'Establish the CIA first';
 if(!n.nationalAI&&(n.tech?.sig||0)<4)return 'Needs National AI or Signals research level 4';
 if(n.ec.tre<D.ciCost)return 'Needs $'+D.ciCost+'B in cash';
 if(this.isMe(n.i)&&this.S.me.office!=='head')return 'Only the head of government can authorize this';
 return '';
};
M.foundCI=function(n){
 if(this.ciLock(n))return false;
 D.payOnce(n,'intelOps',D.ciCost);n.ciDirectorate=true;return true;
};
const books=M.books;
M.books=function(n,L){
 const o=books.call(this,n,L);
 if(n.ciDirectorate)o.xb.counterintel=D.ciRun;
 return o;
};
/* ---------------- ties ---------------- */
M.ties=function(){return this.S.ties??={}};
M.tie=function(a,b,make){
 if(a===b)return null;
 const T=this.ties(),k=key(a,b),A=this.n(Math.min(a,b)),B=this.n(Math.max(a,b));
 if(!A||!B)return null;
 let t=T[k];
 /* the bond is personal: it ends when either leader leaves office */
 if(t&&(!A.alive||!B.alive||t.la!==A.leader?.nm||t.lb!==B.leader?.nm)){delete T[k];t=null}
 if(!t&&make&&A.alive&&B.alive)t=T[k]={a:A.i,b:B.i,la:A.leader.nm,lb:B.leader.nm,bond:0,talks:0,d:this.S.day,last:-9999,next:0,deals:{},known:[],log:[]};
 return t||null;
};
M.bond=function(a,b){return this.tie(a,b)?.bond||0};
const until=v=>v&&typeof v==='object'?v.until:v||0;
M.deal=function(a,b,k){const t=this.tie(a,b),v=t?.deals[k];return v&&until(v)>this.S.day?v:null};
M.activeDeals=function(t){return Object.keys(t.deals).filter(k=>until(t.deals[k])>this.S.day)};
M.knowsTie=function(n,t){return !!t&&(n.i===t.a||n.i===t.b||t.exposed||t.known.includes(n.i))};
/* who can see a channel between two other leaders */
M.visibleTies=function(n){
 return Object.values(this.ties()).map(t=>this.tie(t.a,t.b)).filter(t=>t&&this.knowsTie(n,t)&&n.i!==t.a&&n.i!==t.b);
};
M.talkOdds=function(a,b,k,x){
 const A=this.n(a),B=this.n(b),S=this.S,bond=this.bond(a,b),tr=B.leader.t,o=S.O[b][a],p=this.P(a,b);
 const ideo=D.pdist(A._cab||this.cabinet(A),B._cab||this.cabinet(B));
 let v=.5+bond/140+o/260+(tr.opn-.5)*.35+(tr.hon-.5)*.15-p.t/260-ideo*.25;
 if(k==='rapport')v+=.25;
 if(k==='peace'){const w=this.war(a,b);v+=w?this.endWish(w,b)*.45-.12:-1}
 if(k==='against'){v+=-S.O[b][x]/160-(this.P(b,x).al?.6:0)+(this.war(b,x)?.3:0)}
 if(k==='trade'&&p.sa)v-=1;
 if(this.war(a,b)&&k!=='peace'&&k!=='rapport')v-=1;
 return C(v,.03,.95);
};
M.talkLock=function(n,b,k,x){
 const T=D.TALKS[k],S=this.S;
 if(!T)return 'Unknown topic';
 if(!b?.alive||b===n||!n?.alive)return 'No such leader';
 if(this.isMe(n.i)){
  if(S.me.office!=='head')return 'Only the head of government holds private talks';
  if(S.me.pc<D.talkCost)return 'Needs '+D.talkCost+' influence';
 }
 const t=this.tie(n.i,b.i),bond=t?.bond||0,w=this.war(n.i,b.i);
 if(t?.next>S.day)return 'Next call '+this.date(t.next);
 if(k==='peace'&&!w)return 'Only during a war between you';
 if(k!=='peace'&&k!=='rapport'&&w)return 'Not while at war';
 if(bond<T.need)return 'Needs a bond of '+T.need;
 if(k==='against'){const c=this.n(x);if(!c?.alive||c===n||c===b)return 'Choose a rival'}
 if(k==='vote'&&!this.isMe(n.i))return 'Only for your government';
 if(t&&k!=='rapport'&&k!=='peace'&&this.deal(n.i,b.i,k))return 'Already agreed';
 return '';
};
M.privateTalk=function(n,b,k,x){
 const lock=this.talkLock(n,b,k,x);
 if(lock)return {ok:false,why:lock};
 const S=this.S,t=this.tie(n.i,b.i,true),odds=this.talkOdds(n.i,b.i,k,x),ok=this.r.chance(odds),them=b.leader.nm;
 if(this.isMe(n.i))S.me.pc-=D.talkCost;
 t.talks++;t.last=S.day;t.next=S.day+60;
 let text='';
 if(ok){
  t.bond=C(t.bond+(k==='rapport'?7+b.leader.t.opn*9:4),-100,100);
  const year=S.day+360;
  if(k==='rapport')text=them+' talked for an hour. Your personal bond is now '+Math.round(t.bond)+'.';
  else if(k==='peace'){
   const w=this.war(n.i,b.i);w.press=Math.min(1,(w.press||0)+.2);
   text=them+' is open to ending '+w.nm+'. Pressure for peace rises on both sides.';
  }else if(k==='nap'){t.deals.nap=S.day+720;text=them+' agreed. Neither of you will move first while you both lead.'}
  else if(k==='trade'){t.deals.trade=year;text=them+' will quietly smooth customs and contracts for a year.'}
  else if(k==='intel'){t.deals.intel=year;text=them+' will share intelligence with your services for a year.'}
  else if(k==='vote'){t.deals.vote={by:n.i,until:year};text=them+' will tell their delegation to vote with yours for a year.'}
  else if(k==='against'){t.deals.against={by:n.i,id:x,until:year};text=them+' will turn against '+this.n(x).name+' for a year.'}
 }else{
  t.bond=C(t.bond-4,-100,100);
  text=them+' listened and promised nothing.';
  if(b.leader.t.hon<.4&&t.bond<0&&this.r.chance(.2)){this.leakTie(t,b.i,them+' leaked the call');text+=' Then the call leaked.'}
 }
 t.log.unshift({d:S.day,by:n.i,k,x,ok});t.log.length=Math.min(t.log.length,8);
 return {ok,text,odds};
};
/* A secret that comes out embarrasses both leaders and angers anyone it was aimed at. */
M.leakTie=function(t,by,how){
 if(!t||t.exposed)return false;
 const S=this.S,A=this.n(t.a),B=this.n(t.b),deals=this.activeDeals(t);
 t.exposed=S.day;
 for(const n of [A,B]){
  n.rep=C(n.rep-3,0,100);n.stab=C(n.stab-2,0,100);
  if(D.GOV[n.gov].demo)this.parPen(n,-.2,'secret talks',12);
  if(this.isMe(n.i))S.me.pc=Math.max(0,S.me.pc-6);
 }
 const ag=t.deals.against;
 if(ag&&until(ag)>S.day){
  const c=this.n(ag.id);
  if(c?.alive)for(const n of [A,B]){this.op(c.i,n.i,-15);const p=this.P(c.i,n.i);if(!this.war(c.i,n.i))p.t=C(p.t+10,0,100)}
 }
 t.bond=C(t.bond-10,-100,100);
 const what=deals.length?D.list(deals.map(k=>D.TALKS[k].n.toLowerCase())):'a private friendship';
 this.news('scandal',[A.i,B.i],'Secret channel between '+A.leader.nm+' and '+B.leader.nm,[(how||'The story leaked.')+' Records show '+what+' kept from both parliaments and the public.','Both offices say the talks were routine.'],{i:2,r:A.cap});
 return true;
};
/* ---------------- what the bond does ---------------- */
const opT=M.opT;
M.opT=function(a,b,pass){
 const v=opT.call(this,a,b,pass),t=this.S.ties&&this.tie(a,b);
 return t?C(v+t.bond*.25+(this.deal(a,b,'nap')?6:0),-100,100):v;
};
const casus=M.casus;
M.casus=function(a,b){
 const out=casus.call(this,a,b),t=this.S.ties&&this.tie(a,b);
 if(t){out.v-=Math.max(0,t.bond)/100*.5-Math.max(0,-t.bond)/100*.35;if(this.deal(a,b,'nap'))out.v-=1.5}
 return out;
};
const want=M.want;
M.want=function(b,a,k){
 const w=want.call(this,b,a,k),t=this.S.ties&&this.tie(a,b);
 if(t&&Math.abs(t.bond)>3){
  const v=t.bond/110;
  w.R.push([v,v>0?'Private rapport between leaders':'Private feud between leaders']);
  w.R.sort((x,y)=>Math.abs(y[0])-Math.abs(x[0]));
  w.v+=v;w.p=C(1/(1+Math.exp(-w.v*5.5)),.02,.98);
 }
 return w;
};
const cVote=M.cVote;
M.cVote=function(n,q){
 let v=cVote.call(this,n,q);
 const S=this.S;if(!S.ties)return v;
 if(S.me&&q===S.council.cur&&q.me!=null&&!this.isMe(n.i)){
  const d=this.deal(n.i,S.me.n,'vote');
  if(d&&d.by===S.me.n)return q.me*1.2;
 }
 if(q.on>=0)for(const t of Object.values(S.ties)){
  const ag=t.deals.against;
  if(!ag||until(ag)<=S.day||ag.id!==q.on||(t.a!==n.i&&t.b!==n.i)||ag.by===n.i)continue;
  if(['sanc','arms','rights'].includes(q.k))v+=.45;else if(q.k==='relief')v-=.45;
 }
 return v;
};
const declare=M.declare;
M.declare=function(a,b,why,goal){
 const t=this.S.ties&&this.tie(a,b),nap=t&&this.deal(a,b,'nap');
 const out=declare.apply(this,arguments);
 if(nap&&this.war(a,b)){
  t.deals={};t.bond=-70;
  this.mem(b,a,'betray',-20,this.n(a).leader.nm+' broke a private promise',150);
  if(this.r.chance(.5))this.leakTie(t,b,this.n(b).leader.nm+' released the record of their private promise');
 }
 return out;
};
/* ---------------- the month ---------------- */
M.tieMonth=function(){
 const S=this.S,T=this.ties(),L=this.live();
 for(const k of Object.keys(T)){
  const t=this.tie(T[k].a,T[k].b);if(!t)continue;
  const A=this.n(t.a),B=this.n(t.b);
  t.bond=C(t.bond*.985+((S.O[t.a][t.b]+S.O[t.b][t.a])/2-t.bond)*.004,-100,100);
  if(this.deal(t.a,t.b,'trade')){A.ec.tfp*=1.0004;B.ec.tfp*=1.0004}
  if(this.deal(t.a,t.b,'intel'))for(const c of L)if(c!==A&&c!==B){
   A.intel[c.i]=Math.max(A.intel[c.i]||0,(B.intel[c.i]||0)*.92);
   B.intel[c.i]=Math.max(B.intel[c.i]||0,(A.intel[c.i]||0)*.92);
  }
  const ag=t.deals.against;
  if(ag&&until(ag)>S.day){
   const who=ag.by===t.a?B:A,c=this.n(ag.id);
   if(c?.alive&&c!==who){this.op(who.i,c.i,-3);if(!this.war(who.i,c.i)){const p=this.P(who.i,c.i);p.t=C(p.t+1.5,0,100)}}
  }
  for(const d of Object.keys(t.deals))if(until(t.deals[d])<=S.day)delete t.deals[d];
  /* top-tier counterintelligence uncovers channels that matter */
  if(t.exposed||!(this.activeDeals(t).length||Math.abs(t.bond)>40))continue;
  for(const c of L){
   if(c===A||c===B||t.known.includes(c.i)||this.ciTier(c)<3||!this.r.chance(this.ciTier(A)>=3||this.ciTier(B)>=3?.025:.05))continue;
   t.known.push(c.i);
   if(this.isMe(c.i))this.emit('toast','Counterintelligence · secret channel between '+A.name+' and '+B.name);
   const me=S.me?.n;
   if((t.a===me||t.b===me)&&!this.isMe(c.i)&&S.me)this.emit('toast',c.name+' may know about your private talks');
   const hostile=Math.min(S.O[c.i][t.a],S.O[c.i][t.b])<-10;
   if(!this.isMe(c.i)&&hostile&&this.r.chance(.3)){this.leakTie(t,c.i,c.name+' published intercepted records.');break}
  }
  if(!t.exposed&&this.r.chance(.003+(A.corr+B.corr)*.004))this.leakTie(t,-1,'An aide talked to reporters.');
 }
 this.aiTalks();
 this.aiCalls();
 for(const n of L)if(!this.isMe(n.i)&&!n.ciDirectorate&&n.fbi&&n.cia&&n.ec.tre>14&&(n.nationalAI||n.tech.sig>=4)&&this.r.chance(.05))this.foundCI(n);
};
/* Leaders who like each other, or share an enemy, talk behind closed doors. */
M.aiTalks=function(){
 const S=this.S,L=this.live().filter(n=>!this.isMe(n.i));
 if(L.length<2)return;
 const q=new D.Rng(S.seed+'/talks/'+S.mo);
 for(let i=0;i<2;i++){
  const a=q.pick(L),b=q.weighted(L.filter(z=>z!==a),z=>Math.max(.05,1+S.O[a.i][z.i]/40+(this.war(a.i,z.i)?.8:0)+a.leader.t.opn));
  if(!b)continue;
  const t=this.tie(a.i,b.i),bond=t?.bond||0,w=this.war(a.i,b.i);
  let k='rapport',x;
  if(w)k=q.chance(.6)?'peace':'rapport';
  else if(bond>=35&&q.chance(.4)){
   const foe=this.live().filter(c=>c!==a&&c!==b&&S.O[a.i][c.i]<-25).sort((u,v)=>S.O[a.i][u.i]-S.O[a.i][v.i])[0];
   if(foe){k='against';x=foe.i}
  }
  if(k==='rapport'&&!w&&bond>=20)k=q.pick(['nap','trade','intel','rapport']);
  if(!this.talkLock(a,b,k,x))this.privateTalk(a,b,k,x);
 }
};
/* Foreign leaders sometimes ring you directly. */
M.aiCalls=function(){
 const S=this.S,m=S.me,n=this.me;
 if(!m||!n||m.office!=='head'||S.dec.some(d=>d.k==='privateCall')||(m.callNext||0)>S.day||S.dec.length>2)return;
 const pool=this.live().filter(b=>b!==n&&!(this.tie(n.i,b.i)?.next>S.day)).map(b=>{
  const w=this.war(n.i,b.i),bond=this.bond(n.i,b.i),o=S.O[b.i][n.i];
  const topic=w?(this.endWish(w,b.i)>.45?'peace':null):bond>=30&&!this.deal(n.i,b.i,'intel')?'intel':bond>=18&&!this.deal(n.i,b.i,'nap')?'nap':o>20&&!this.deal(n.i,b.i,'trade')?'trade':o>5?'rapport':null;
  return {b,topic,v:(o+40)/80+bond/50+(w?1:0)};
 }).filter(z=>z.topic);
 if(!pool.length||!this.r.chance(.22))return;
 const z=this.r.weighted(pool,z=>Math.max(.05,z.v));
 m.callNext=S.day+150;
 S.dec.push({k:'privateCall',a:z.b.i,topic:z.topic});this.emit('decision');
};
const month=M.month;
M.month=function(){month.call(this);this.tieMonth()};
/* the call itself, as a decision on the desk */
D.DEC.privateCall={
 t:(s,n,d)=>s.n(d.a).leader.nm+' asks for a private call',
 x:(s,n,d)=>{
  const b=s.n(d.a);
  const ask={rapport:'No aides, no notes. '+b.leader.nm+' wants to get to know you.',peace:b.leader.nm+' wants to talk about ending the war, off the record.',nap:b.leader.nm+' proposes a private understanding: neither of you will strike first while you both lead.',trade:b.leader.nm+' offers to quietly smooth trade between your countries for a year.',intel:b.leader.nm+' offers to pool intelligence with your services for a year.'}[d.topic];
  return ask+' Nobody outside the call will know unless a foreign counterintelligence service finds out. Personal bond today: '+Math.round(s.bond(n.i,b.i))+'.';
 },
 o:[
  ['Take the call','Agree, and the bond grows',(s,n,d)=>{
   const b=s.n(d.a),t=s.tie(n.i,b.i,true),S=s.S;if(!b?.alive||!t)return;
   t.bond=C(t.bond+10,-100,100);t.talks++;t.last=S.day;t.next=S.day+60;
   if(d.topic==='peace'){const w=s.war(n.i,b.i);if(w)w.press=Math.min(1,(w.press||0)+.25)}
   else if(d.topic==='nap')t.deals.nap=S.day+720;
   else if(d.topic==='trade'||d.topic==='intel')t.deals[d.topic]=S.day+360;
   t.log.unshift({d:S.day,by:b.i,k:d.topic,ok:true});t.log.length=Math.min(t.log.length,8);
   s.emit('toast','Private call with '+b.leader.nm+' · bond '+Math.round(t.bond));
  }],
  ['Listen, promise nothing','A smaller bond, no commitment',(s,n,d)=>{const t=s.tie(n.i,d.a,true);if(t){t.bond=C(t.bond+3,-100,100);t.next=s.S.day+60}}],
  ['Decline the call','They take it personally',(s,n,d)=>{const t=s.tie(n.i,d.a,true);if(t)t.bond=C(t.bond-6,-100,100)}]
 ]
};
})(globalThis.D);
