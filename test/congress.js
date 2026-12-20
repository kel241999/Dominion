/* node test/congress.js — engine, save and screen checks */
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const fresh=()=>{
 const s=D.newGame({seed:'silk',me:0,shape:5});s.modernize();
 s.S.compacts=[];s.S.dec=[];
 for(const p of Object.values(s.S.P))Object.assign(p,{al:0,sa:0,tr:0,tu:0});
 return s;
};
const reload=s=>D.revive(JSON.stringify(s.save()));
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' differs from '+b);
function war(s,a,b){s.declare(a,b,['Test'],s.n(b).cap);return s.war(a,b)}
{
 let s=fresh();s.P(0,1).al=s.P(2,3).al=1;
 for(const d of [180,270,450,540,630,990,1350,1710]){
  s.S.day=d;s.conferenceDay();s.conferenceDay();
  if([630,990,1350].includes(d)){assert(!s.S.dec.length);continue}
  assert.equal(s.S.dec.length,1);s=reload(s);
  const c=s.S.dec[0].c;
  if(d===450){assert.equal(c.kind,'joint');assert.deepEqual(c.ids,[0,1,2,3])}
  if(c.kind==='world')assert.equal(c.ids.length,s.live().length);
  const pride=s.me.pride;s.decide(d===270?2:0);
  if(d===270){assert.equal(s.me.pride,pride+4);assert(!s.S.conferences[0].present.includes(0))}
  else assert.equal(s.P(0,1).conferenceTrade,d+360);
  assert.equal(s.concludeConference(c,'trade'),false);
 }
 assert.deepEqual(s.S.conferences.filter(c=>c.kind==='world').map(c=>c.d),[1710,270]);
}
{
 let s=fresh(),w=war(s,1,0);s.endWar(w,{win:'A'});
 assert(s.canRearm(s.me));s.decide(0);assert(s.mobilizing(s.me));assert(!s.startRearm(s.me));
 const n=s.me;n.mil.arms=0;n.hz.stock.metal=10;n.tq=[{t:'inf',left:2,tot:2}];
 const base=reload(s);delete base.me.revenge;
 near(s.books(n,k=>s.L(n,k)).xb.rearm,n.ec.gdp*.06/12);
 s.warMonth();base.warMonth();near(n.mil.mk,base.me.mil.mk*2);assert.equal(n.tq.length,0);assert.equal(base.me.tq[0].left,1);
 s.S.day+=1200;assert(!s.mobilizing(n));w=war(s,2,3);s.join(w,0,'B');s.join(w,4,'A');
 const secondary=war(s,5,0);s.endWar(secondary,{win:'A'});assert(!s.S.reparations);
 s=reload(s);w=s.war(0,2);s.me.ec.tre=0;
 const before=[s.n(2).ec.tre,s.n(4).ec.tre],debt=s.me.ec.debt,total=s.me.ec.gdp*.08;
 s.endWar(w,{win:'A'});s.endWar(w,{win:'A'});
 near(s.me.ec.debt,debt+total);assert.equal(s.S.reparations.length,1);
 for(const [j,i] of [2,4].entries())near(s.n(i).ec.tre,before[j]+total/2);
}
{
 const s=fresh();s.endWar(war(s,1,0),{win:'A'});s.startRearm(s.me);
 const w=war(s,0,1);for(const i of [2,3,4,5])s.join(w,i,i%2?'B':'A');
 assert.equal(s.endWar(w,{}),false);assert(s.me.revenge);
 const x=s.own(0).find(x=>x.id!==s.me.cap);x.ctrl=1;
 s.endWar(w,{signed:true});assert.deepEqual(s.S.reparations[0].winners,[1,3,5]);
}
for(const result of ['failed','installed']){
 let s=fresh(),a=s.me,b=s.n(1);a.ec.gdp=b.ec.gdp*2;a.ec.tre=a.ec.gdp;
 b.stab=12;const old=b.leader.nm;
 const chance=s.r.chance;s.r.chance=()=>result==='installed';
 assert.equal(s.backCoup(a,b),result);s.r.chance=chance;assert.equal(s.S.me.pc,45);
 if(result==='failed'){assert.equal(b.leader.nm,old);assert(!s.backCoup(a,b));continue}
 s=reload(s);a=s.me;b=s.n(1);assert.notEqual(old,b.leader.nm);assert.equal(s.sponsor(b),a);
 assert(s.directive(a,b,'arms'));assert(b.mil.bud>=5);assert(!s.directive(a,b,'vote'));
 s.S.day+=90;assert(s.directive(a,b,'vote'));
 s.S.council.cur={k:'trade',on:-1,by:1,me:-1,lob:{}};s.councilEnd();
 assert.equal(s.S.council.log[0].V.find(([i])=>i===1)[1],-1);
 const leader=b.leader.nm;s.coup(b);assert.notEqual(b.leader.nm,leader);assert(!s.sponsor(b));
}
{
 const s=fresh(),i=s.neigh(0)[0];s.P(0,i).al=1;
 const r=s.silkRoads().roads[0];assert(r&&r.fast<r.days);
 const a={n:0,r:s.me.cap,u:[{t:"inf"}]},e=s.G.adj[a.r].find(z=>z.r===r.stops[1]);
 assert(s.stepDays(a,a.r,e)<s.baseTravel(a.r,e));assert(s.path(a,s.n(i).cap));
 s.P(0,i).sa=1;assert(!s.silkRoads().roads.length);assert.equal(s.access(0,i),0);
 s.P(0,i).sa=0;s.P(0,i).al=0;assert(!s.path(a,s.n(i).cap));
 s.S.compacts=[{ids:[0,i]}];assert(s.path(a,s.n(i).cap));
 s.S.R[s.n(i).cap].ctrl=0;assert(!s.silkRoads().roads.length);
}
{
 const s=fresh();D.ui={PN:{gov_over:()=>''},ACT:{},bookNames:{},esc:String,sim:s,vn:0,mine:()=>true,requirements:()=>''};D.DK={};
 require('../new/conferenceview');
 for(const k of ['gov_over','gov_conferences','econ_silk','gov_coups','mil_rearm']){
  const html=D.ui.PN[k]();assert(html.length>150);assert(!/undefined|NaN/.test(html));
 }
}
console.log('Conference dates, boycotts, reload, training, coalition payouts, coups, votes, routes and panels passed');
