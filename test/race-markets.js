const assert=require('node:assert/strict'),D=require('./eng')('new');
const game=()=>D.newGame({seed:'arms',me:1,shape:6});
function race(size){
 const s=game(),p=s.me,leaders=s.live().filter(n=>s.armsRace(n));
 assert.equal(leaders.length,5);
 p.tq=Array.from({length:size-s.cnt(p.i)},()=>({t:'inf',left:99,tot:99}));
 for(const n of leaders)s.P(n.i,p.i).al=false;
 s.S.me.auRec=false;
 for(let day=0;day<720;day++){
  s.step();s.drain();while(s.S.dec.length)s.decide(0);
 }
 assert(Number.isFinite(p.ec.rb['Market tax adjustment']));
 const counts=leaders.map(n=>s.cnt(n.i));
 console.log(size,'player units, foreign totals',counts);
 const n=leaders[0];s.P(n.i,p.i).al=true;
 assert.equal(s.armsRace(n).pressure,0);
 n.cap_=s.S.day+360;const before=s.cnt(n.i);s.recruitAI(n);assert.equal(s.cnt(n.i),before);
 return D.sum(counts);
}
assert(race(60)>race(14));
const s=game(),n=s.me;
assert(s.civicOrder(n,'pact',2));assert(s.civicOrder(n,'honor'));
const restored=new D.Sim(JSON.parse(JSON.stringify(s.save())));
for(const g of [s,restored])g.closeExchanges();
assert.deepEqual(n.bourse,restored.me.bourse);
assert(n.bourse.why.some(([label])=>label.includes('Dev Orin')));
assert(!n.civicSec.marketDecision);
const signs=new Set();
for(let i=1;i<240;i++){
 s.S.mo=i;s.S.day=i*30;
 const shock=s.investorShock(n);if(shock)signs.add(Math.sign(shock[1]));
}
assert.equal(signs.size,2);
for(const k of [-1,1]){
 n.bourse.move=k*.3;
 const rb=s.books(n,key=>s.L(n,key)).rb;
 assert.equal(rb['Market tax adjustment'],k*n.ec.gdp/12*.018);
}
console.log('Arms race, limits, sponsor, reload, both shock directions and tax caps passed');
