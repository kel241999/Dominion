const assert=require('node:assert/strict');
const engine=require('./eng')('new');
function checkRoutesAndVotes(D,sim){
 for(const k of ['whl','trk'])for(const automatic of [true,false]){
  const b=Object.create(D.Battle.prototype);
  Object.assign(b,{g:new Uint8Array(26*41),flow:{},t:0,spd:()=>50,ty:'conq'});
  for(let x=0;x<26;x++){if(x!==22)b.g[26*20+x]=3;if(x!==3)b.g[26*14+x]=7}
  const u={k,t:k==='whl'?'rec':'arm',id:1,x:250,y:650,a:0,wk:0,mode:automatic?'adv':'move'};
  if(!automatic)b.move(u,250,90);
  for(let i=0;i<2400&&Math.hypot(u.x-250,u.y-90)>2;i++){
   b.t+=.04;
   if(automatic)b.drift(u,250,90,.04);else b.go(u,...u.way[0],.04);
   assert.ok(b.ok(u.x,u.y,k));
  }
  assert.ok(Math.hypot(u.x-250,u.y-90)<3,k+' stalled');
 }
 const n=sim.S.N.find(n=>n.gov==='pres');
 const P=n.parties;
 for(const p of P)p.sup=p.i===n.pm?.56:p.minor?.04/(P.length-2):.40;
 const shares=[];
 for(let j=0;j<100;j++){n.nextEl+=1440;const t=sim.tally(n);shares.push(t.pop[n.pm]);assert.equal(t.win,n.pm)}
 assert.ok(Math.max(...shares)-Math.min(...shares)<.035);
 for(const p of P)p.sup=p.i===n.pm?.32:p.minor?.04/(P.length-2):.64;
 assert.notEqual(sim.tally(n).win,n.pm);
 console.log('Vehicle routes passed. Incumbent share range',Math.min(...shares),Math.max(...shares));
}
checkRoutesAndVotes(engine,engine.newGame({me:0,seed:'phone',shape:5}));
