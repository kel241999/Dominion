/* a country that falls leaves every war it was in */
const assert=require('node:assert/strict'),D=require('./eng')('new');
let fell=0;
for(let q=0;q<12;q++){const s=D.newGame({seed:'dead'+q,shape:[-2,6,5][q%3],me:-1,sb:{aggr:1.5}});
 for(let i=0;i<13*360;i++){s.step();for(const e of s.drain())if(e.t==='news'&&/Ceases to Exist/.test(e.x.h))fell++;
  for(const w of s.S.wars){assert(w.A.length&&w.B.length);for(const j of [...w.A,...w.B])assert(s.n(j).alive,w.nm+' day '+s.S.day)}
  for(const f of s.S.fights)assert(s.n(f.an).alive&&s.n(f.bn).alive)}}
{ /* the last enemy standing falls: the war ends that day, with a winner */
 const s=D.newGame({seed:'bury',shape:6,me:0}),[a,b]=[s.n(1),s.n(2)];s.declare(1,2,['test'],b.cap);const w=s.war(1,2);assert(w);b.alive=false;s.S.armies=s.S.armies.filter(x=>x.n!==2);s.buryWars();assert(!s.S.wars.includes(w));assert(!s.atWar(1)||s.warsOf(1).every(z=>z!==w));
}
assert(fell>0);console.log('Wars bury their dead:',fell,'countries fell, none of them kept fighting');
