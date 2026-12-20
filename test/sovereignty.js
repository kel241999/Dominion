const assert=require('node:assert/strict'),D=require('./eng')('new');
const s=D.newGame({seed:'check',me:0,shape:6}),n=s.me,S=s.S,m=S.me;
m.pc=100;n.ec.tre=100;n.cap_=720;n.capN=1;
assert(s.review().cap);
for(const {b} of s.review().votes){S.O[b.i][0]=-60;s.P(0,b.i).al=false}
assert(!s.reviewOrder('appeal'));
const b=s.review().votes[0].b;
assert(s.reviewOrder('lobby',b.i));assert(!s.reviewOrder('lobby',b.i));
S.day=180;assert(!s.review().votes[0].yes);
s.sanction(b.i,0,true);
for(const {b} of s.review().votes)S.O[b.i][0]=55;
assert(s.reviewOrder('appeal'));assert(!s.review().cap&&!s.review().embargo.length);
n.cap_=900;assert(s.reviewOrder('deal'));assert.equal(n.ec.tre,95);
n.cap_=900;const rep=n.rep;S.O[b.i][0]=-80;
assert(s.reviewOrder('defy'));assert.equal(n.rep,rep-25);assert(s.P(0,b.i).sa);
n.ec.gdp=1e9;S.council.cur={k:'arms',on:0};assert(s.reviewOrder('veto'));assert(!S.council.cur);
S.council.cur={k:'arms',on:0};assert(!s.reviewOrder('veto'));
assert.equal(D.securityState(n).groups.length,3);
const z=JSON.parse(JSON.stringify(n));assert.deepEqual(D.securityState(z),n.civicSec);
console.log('Council and security checks passed')
