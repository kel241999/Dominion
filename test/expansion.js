/* node test/expansion.js [optional path to an unpacked pre-expansion save] */
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const reload=s=>D.revive(JSON.stringify(s.save()));
const days=(s,n)=>{for(let t=0;t<n;t++){s.step();s.drain()}};
const check=(s,count=14)=>{
  const S=s.S;
  assert.equal(S.N.length,count);
  assert.equal(Object.keys(S.P).length,count*(count-1)/2);
  assert.equal(S.R.length,s.G.land.length);
  for(const k of ['name','cur','col','cap'])assert.equal(new Set(S.N.map(n=>n[k])).size,count);
  for(const n of S.N){
    assert.equal(S.O[n.i].length,count);
    assert.equal(S.flow[n.i].length,count);
    assert(Number.isFinite(n.ec.gdp));
    if(n.alive)assert(s.own(n.i).length);
    assert(D.route(s.G,0,n.cap));
  }
  for(const f of D.timeline(s))assert.equal(f.o.length,S.R.length);
};
const seen=new Set();
for(let i=0;i<24;i++){
  const seed='new'+i,shape=i%6,me=i%14;
  const s=D.newGame({seed,shape,me,mode:i%2?'lead':'sandbox'}),m=s.S.me;
  check(s);
  assert.equal(s.me.i,me);
  assert.equal(s.S.R[s.me.cap].owner,me);
  assert.equal(new Set(m.goals.map(g=>g.k)).size,5);
  assert(m.goals.filter(g=>D.goalHints[g.k]).length>=2);
  for(const g of m.goals){assert(s.goalP(g)<1);seen.add(g.k)}
  const z=reload(s);assert.deepEqual(z.S.me.goals,JSON.parse(JSON.stringify(m.goals)));
  days(z,30);check(z);
  for(const id of [6,7,12,13])assert(z.S.flow[id].some(v=>v>0));
}
for(const k of Object.keys(D.goalHints))assert(seen.has(k),k);
function expand(old){
  const before=JSON.stringify(old.save()),x=D.expandWorld(old);
  assert.equal(JSON.stringify(old.save()),before);
  check(x,8);
  const prev=JSON.parse(before);
  assert.deepEqual(x.S.R.slice(0,prev.R.length),prev.R);
  assert.deepEqual(x.S.armies.slice(0,prev.armies.length),prev.armies);
  assert.deepEqual(x.S.me,prev.me);
  assert.deepEqual(x.S.wars,prev.wars);
  assert.deepEqual(x.straits(),old.straits());
  const y=reload(x);
  assert.deepEqual(y.G.adj,x.G.adj);
  assert.deepEqual(y.G.lanes,x.G.lanes);
  for(let i=6;i<8;i++)assert(y.S.armies.some(a=>a.n===i&&a.u.length));
  days(y,390);check(y,8);
}
if(process.argv[2])expand(D.revive(require('fs').readFileSync(process.argv[2],'utf8')));
for(let i=0;i<5;i++)expand(D.newGame({seed:'old'+i,classicMap:true,me:i===4?-1:i,shape:i}));
const sim=D.newGame({seed:'metrics',me:7}),n=sim.me;
const g={k:'projects',x:'Build twice',b:0,v:2};
sim.S.me.goals=[g];sim.S.day=90;
for(let i=1;i<=2;i++){
  sim.startBuild(n,'homes');n.queue[0].left=.1;sim.build(n);
  assert.equal(sim.goalP(g),i/2);
}
sim.term();const score=sim.S.me.leg;sim.meMonth();assert.equal(score,sim.S.me.leg);
assert.deepEqual(sim.S.me.rec[0].k,[g.x]);
sim.newAgenda();assert.equal(sim.S.me.goals.length,5);
for(const k of ['strike','salvo','pulse','lance','sky']){
  const b=new D.Battle({seed:k,type:'field',terr:'plains',me:0,sides:[0,1].map(()=>({units:D.standArmy()}))});
  // Weapons alone: no house nearby to fall on anyone.
  b.houses.length=0;b.hmap.fill(-1);
  const unit=(t,x,y,s=1)=>b.mk(t,s,x,y,{x:0,h:1,i:-1});
  const tank=unit('arm',250,300),air=unit('air',267,310),foot=unit('inf',230,310),ally=unit('arm',260,300,0);
  b.start();assert(!b.ability(k,260,300));b.cd.strike=0;
  assert(!b.ability(k,-1,300));
  if(D.ARSENAL[k].miss)assert(!b.ability(k,30,800));
  assert.equal(b.cd.strike,0);assert(b.ability(k,260,300));
  assert(!b.ability('strike',260,300));assert.equal(b.cd.smoke,5);
  assert.equal(b.cd.strike,D.ARSENAL[k].cd);
  assert(D.fieldReport(b).some(line=>line.includes(D.ARSENAL[k].n)));
  if(k==='pulse'){
    assert.equal(tank.offline,6);assert.equal(air.offline,6);assert(!foot.offline&&!ally.offline);
    const cd=tank.cd;b.unit_(tank,.1);assert.equal(tank.cd,cd);
    b.t=7;b.unit_(tank,.1);assert.notEqual(tank.cd,cd);
  }else{
    assert.equal(b.proj.length,{strike:7,salvo:9,lance:1,sky:1}[k]);
    for(const p of b.proj)b.land(p);
    assert.equal(ally.hp,ally.mx);
    if(k==='sky'){assert(air.hp<air.mx);assert.equal(tank.hp,tank.mx)}
    else{assert(tank.hp<tank.mx);assert.equal(air.hp,air.mx)}
  }
}
console.log('Every map size, map expansion and reload, ten new goal types and five strikes passed');
