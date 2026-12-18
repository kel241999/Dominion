/* Run with node test/landmarks.js */
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const make=()=>D.newGame({seed:'halls',me:0});
const reload=s=>D.revive(JSON.stringify(s.save()));
const check=s=>{
  const styles=new Set();
  for(const n of s.live()){
    const regions=s.own(n.i);
    assert.deepEqual(regions.filter(x=>x.seat).map(x=>x.id),[n.cap]);
    assert(regions.some(x=>x.temple));
    styles.add(s.S.R[n.cap].seat.style);
  }
  assert.equal(styles.size,s.live().length);
};
{
  const s=make();check(s);
  const legacy=JSON.parse(JSON.stringify(s.save()));
  for(const x of legacy.R){delete x.seat;delete x.temple}
  const upgraded=D.revive(JSON.stringify(legacy));check(upgraded);
  assert.deepEqual(upgraded.S.R.map(D.sites),s.S.R.map(D.sites));
  assert.deepEqual(upgraded.r.s,s.r.s);
}
{
  const s=make(),n=s.me,x=s.S.R[n.cap];
  n.appr=70;n.pride=10;
  s.hitSites(x);assert.equal(n.appr,58);assert.equal(n.pride,-14);
  const twin=reload(s);delete twin.S.R[n.cap].seat;
  s.polls(n);twin.polls(twin.me);
  assert(Math.abs(twin.me.appr-n.appr-12)<1e-6);
  s.hitSites(x);assert.equal(n.pride,-38);assert.equal(s.landmarkPenalty(n),25);
  const snapshot=[n.pride,n.appr];
  assert.deepEqual(s.hitSites(x,true),[]);assert.deepEqual([n.pride,n.appr],snapshot);
  x.ctrl=1;s.restoreSites();assert.equal(x.seat.left,24);
  assert(!s.fundSite(x.id,'seat'));x.ctrl=0;n.ec.tre=0;assert(!s.fundSite(x.id,'seat'));
  n.ec.tre=100;assert(s.fundSite(x.id,'seat'));assert(n.ec.tre<100);
  assert(!s.fundSite(x.id,'seat'));
  const revived=reload(s);assert(revived.S.R[n.cap].seat.funded);
  for(let i=0;i<8;i++)revived.restoreSites();
  assert.equal(revived.S.R[n.cap].seat.level,0);assert.equal(revived.landmarkPenalty(revived.me),0);
}
{
  const s=make(),n=s.me,x=s.own(n.i).find(x=>x.temple);
  n.appr=75;n.pride=0;
  s.hitSites(x);assert.equal(n.appr,69);assert.equal(n.pride,-12);
  s.hitSites(x);assert.equal(n.appr,63);assert.equal(n.pride,-24);
  s.cede(x,1,0);assert.equal(s.landmarkPenalty(s.n(1)),0);check(s);
  s.cede(s.S.R[n.cap],1,0);check(s);check(reload(s));
}
{
  const s=make(),n=s.me,x=s.S.R[n.cap];
  s.declare(1,0,['dispute'],x.id);
  const battle=()=>({an:1,bn:0,A:[],B:[],ty:'city',r:x.id});
  s.settle(battle(),{win:false,hp:{},xp:{}});assert.equal(x.seat.level,0);
  const rep=s.settle(battle(),{win:true,hp:{},xp:{}});
  assert.equal(x.seat.level,1);assert(rep.landmarks.length);
  assert(!s.S.me.pass);
  s.capture(x,1);assert.equal(x.seat.level,2);assert(s.S.me.pass);
}
{
  const s=make(),a=s.n(1),b=s.me,x=s.S.R[b.cap];
  a.ec.gdp=10000;a.deterrent=1;a.hz.tested=true;
  s.declare(1,0,['dispute'],x.id);
  s.war(1,0).warnings={'1_0':{ready:s.S.day,expires:s.S.day+90,counter:false}};
  assert(s.nuclearExchange(a,b,x.id));assert.equal(x.seat.level,2);
  assert(!s.S.me.pass);
}
console.log('Landmarks, migration, approval, repairs, transfers, battles, capital loss and city strikes passed');
