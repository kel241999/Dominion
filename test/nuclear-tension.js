/* node test/nuclear-tension.js : owning a weapon adds no tension; allies keep nuclear trust */
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const s=D.newGame({seed:'test',me:0,shape:14,sb:{gov:['pres']}});s.modernize();
s.S.compacts=[];for(const p of Object.values(s.S.P))Object.assign(p,{al:0,sa:0,na:0,tu:0});
s.P(0,1).t=20;s.P(0,2).al=1;
const a=s.n(0);a.deterrent=4;a.declared=true;a.hz.tested=true;a.ec.gdp=1e6;assert(s.armed(a));
s.nuclearRelations();
assert.equal(s.P(0,1).t,20);assert(!s.P(0,1).nuclear);
assert.equal(s.P(0,2).t,0);assert.equal(s.P(0,2).nuclear.mode,'trust');
// a save written under the old rule was pinned at 100
s.P(0,1).t=100;s.P(0,1).nuclear={mode:'tension',t:20,ij:s.S.O[0][1],ji:s.S.O[1][0]};
const r=D.revive(JSON.stringify(s.save()));r.nuclearClock();
assert.equal(r.P(0,1).t,20);assert(!r.P(0,1).nuclear);
console.log('Nuclear tension checks passed');
