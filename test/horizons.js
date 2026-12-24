/* node test/horizons.js [unpacked previous campaign] */
const assert=require('node:assert/strict'),fs=require('node:fs'),D=require('./eng')('new');
require('../new/store');
const world=(gov='pres',shape=14)=>{
 const s=D.newGame({seed:'test',me:0,shape,sb:{gov:[gov]}});
 s.modernize();return s;
};
const reload=s=>D.revive(JSON.stringify(s.save()));
const advance=(s,d)=>{for(let i=0;i<d;i++){s.step();s.drain()}};
const clean=s=>{s.S.compacts=[];for(const p of Object.values(s.S.P))Object.assign(p,{al:0,sa:0,na:0,tu:0})};
function coalition(s,alone=false){
 clean(s);s.declare(0,1,['Test'],s.n(1).cap);
 const w=s.war(0,1);
 s.join(w,2,'A');assert(w.regional);assert(!w.world);
 for(const i of [3,4,5])s.join(w,i,alone||i%2===0?'A':'B');
 assert(w.world);return w;
}
if(process.argv[2]){
 const raw=fs.readFileSync(process.argv[2],'utf8'),old=JSON.parse(raw),s=D.revive(raw);
 s.modernize();
 assert.deepEqual(s.S.R.map(x=>x.owner),old.R.map(x=>x.owner));
 assert.equal(s.me.ec.tre,old.N[old.me.n].ec.tre);assert.equal(s.S.day,old.day);
 advance(s,90);assert.equal(reload(s).S.day,old.day+90);
 console.log('Prior campaign loaded and advanced');
}
for(const shape of [14,15]){
 const s=world('pres',shape);
 assert(s.G.oceans.length>6);assert(new Set(s.G.land.map(c=>c.comp)).size>5);
 for(const x of s.G.land)assert(x.r===0||D.route(s.G,0,x.r));
 assert.deepEqual(s.S.R,reload(s).S.R);
 for(const f of s.S.faiths)assert([2,3].includes(f.hosts.length)&&f.leader);
}
{
 const s=world(),w=coalition(s),[x,y]=s.own(1).filter(x=>x.id!==s.n(1).cap);
 s.capture(x,0);s.capture(y,2);w.ws=100;w.days=1000;s.talks(w);assert(s.war(0,1));
 assert.equal(s.endWar(w,{}),false);assert(s.war(0,1));
 s.endWar(w,{signed:true,cede:[[x.id,1]]});
 assert(!s.war(0,1));assert.equal(x.owner,1);assert.equal(y.owner,2);assert.equal(y.ctrl,2);
}
{
 let s=world(),w=coalition(s);
 const x=s.own(1).find(x=>x.id!==s.n(1).cap);s.capture(x,0);
 assert(s.requestCouncil(w));s.cVote=()=>-1;s.councilEnd();assert(!w.unEnd);
 s.S.day=180;assert(s.requestCouncil(w));s.cVote=()=>1;s.councilEnd();assert(s.cfire(0,1));
 s=reload(s);w=s.war(0,1);s.S.day=w.unEnd-1;s.worldTick();assert(s.war(0,1));
 s.S.day++;s.worldTick();assert(!s.war(0,1));assert.equal(s.S.R[x.id].owner,0);
}
for(const isolated of [false,true]){
 const s=world(),w=coalition(s,true),n=s.me,b=s.n(1);
 n.ec.gdp=10000;n.deterrent=4;n.hz.tested=true;
 if(!isolated)s.P(1,7).al=1;
 w.warnings={'0_1':{ready:0,expires:90,counter:false}};
 assert(s.nuclearExchange(n,b,b.cap));assert.equal(s.stock(n),3);
 assert.equal(!!s.war(0,1),!isolated);
 if(!isolated){for(const i of s.allies(1))s.P(1,i).al=0;s.worldTick();assert(!s.war(0,1))}
}
console.log('Regional escalation, treaty exceptions, Council votes, isolation and settlements passed');
{
 const s=world(),n=s.me,h=n.hz,q=h.stock;
 n.ec.gdp=5000;n.ec.tre=800;n.reactor=n.compute=true;
 h.science=h.cyber=1;assert(!s.acquire(n,'deterrent'));assert(!s.fundAI(n));
 for(const k of ['science','science','cyber'])assert(s.investIndustry(n,k));
 q.chips=0;assert(!s.fundAI(n));assert(!s.cyberShield(n));assert(s.recruitOk(n,'scout'));
 q.chips=3; // chips come from the foundry countries, see test/foundry.js
 assert(s.acquire(n,'deterrent'));s.S.day=n.nuclearDue;s.nuclearClock();
 assert.equal(s.stock(n),1);assert(!s.armed(n));clean(s);const host=s.n(1);
 assert(!s.testArsenal(n,host));s.P(0,1).al=1;s.S.O[1][0]=50;
 assert(s.testArsenal(n,host));assert.equal(s.stock(n),0);
 assert(s.S.R[h.testSite].fallout>s.S.day);assert(!s.testArsenal(n,host));
 assert(s.acquire(n,'deterrent'));assert.equal(n.nuclearDue,s.S.day+360);
 s.S.day=n.nuclearDue;s.nuclearClock();assert(s.armed(n));const again=reload(s);assert(again.armed(again.me));
 assert(s.fundAI(n));const due=n.aiDue;
 s.yields=()=>({oil:0,metal:0,water:0,silicon:0,copper:0});q.water=0;q.oil=0;
 s.industryMonth();assert.equal(n.aiDue,due+30);assert(h.dry);
 q.water=10;q.chips=6;s.S.day=n.aiDue;s.aiClock();assert(n.nationalAI);
 q.water=0;s.S.day+=30;s.industryMonth();assert(!n.nationalAI&&h.offline);
 q.water=12;s.S.day+=30;s.industryMonth();assert(n.nationalAI&&!h.offline);
 q.metal=0;s.warMonth();assert.equal(n.mil.mk,0);assert(s.refitOffer(n,'inf').reason);
 host.hz.stock.metal=16;assert(s.borrowInput(n,'metal'));assert.equal(q.metal,6);q.metal=0;
 const before=n.ec.tre;s.S.day+=360;s.industryMonth();assert(n.ec.tre<before);assert(!h.loans.length);
}
{
 const s=world(),n=s.me,h=n.hz;
 for(const k of ['gold','diamond','coin',Object.keys(s.S.board).find(k=>k.startsWith('f'))]){
  assert(s.tradeAsset(n,k,true));assert(h.holdings[k]);assert(s.tradeAsset(n,k,false));assert(!s.tradeAsset(n,k,false));
 }
 clean(s);h.firms=0;assert(!s.commerce(n));s.P(0,1).al=1;s.n(1).hz.firms=1;assert(s.commerce(n));assert.equal(h.provider,1);
 s.businessMonth();assert(s.live().every(n=>n.hz.wallet>0));
}
console.log('Supply interruptions, trading, partner firms, research staff and certification passed');
for(const gov of ['pres','mon','parl','junta','one']){
 let s=world(gov),n=s.me;
 const kind=gov==='pres'?'deputy':gov==='mon'?'royal':'child';
 const x=s.successor(n,kind);n.appr=n.coh=99;
 assert.equal(s.endorse(n,kind),true);
 if(D.GOV[gov].demo){
  assert.equal(s.voteFactor(n,n.parties[n.pm]),1.42);s=reload(s);n=s.me;
  for(const p of n.parties)p.sup=p.i===n.pm?.98:.001;
  s.S.day=450;s.election(n);assert(!n.hz.ballot);
 }
 assert.equal(n.leader.nm,x.nm);assert.equal(n.leader.k,x.k);assert.equal(s.S.me.office,'head');
}
{
 const s=world(),n=s.me,h=n.hz;clean(s);
 const pop=()=>D.sum(s.S.R.map(x=>x.pop)),before=pop();
 for(const b of s.live())b.hz.asylum=b===n;
 s.declare(1,2,['Test'],s.n(2).cap);s.migrate();
 assert(h.protected>0);assert(Math.abs(pop()-before)<1e-8);
 assert(Math.abs(D.sum(h.shares)-1)<1e-8);
 h.peak=s.pop(0)*1.5;s.migrate();assert(h.mandate>s.S.day);
 h.inflow=[11];h.relations=15;s.communityMonth(n);assert(h.pressure>30);
 const rebel=s.civilWar(n,'anti-immigration revolt','border');assert(rebel);assert.equal(rebel.laws.immig.e,0);assert.notEqual(rebel.hz,h);
}
{
 const s=world(),n=s.me;clean(s);n.ec.tre=100;
 assert(!s.cartelOrder(n,'aid'));s.P(0,2).al=1;
 assert(s.cartelOrder(n,'aid'));assert(!s.cartelOrder(n,'audit'));
 s.S.day=120;n.hz.cartel=85;assert(s.cartelOrder(n,'war'));
 const w=s.S.wars.find(w=>w.cartel);assert(w.civil);s.civilEnd(w,'loyal');assert.equal(n.hz.cartel,4);
 advance(s,60);assert.equal(reload(s).S.day,180);
}
console.log('Successors, asylum, migration pressure and cartel campaigns passed');
