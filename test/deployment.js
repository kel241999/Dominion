/* Run with node test/deployment.js. Uses the actual road network and arrival code. */
const assert=require('node:assert/strict'),D=require('./eng')('new');
function campaign(){
 const s=D.newGame({seed:'sail',shape:6,me:0}),n=s.me,[a,b]=s.S.armies;
 const to=s.n(1).cap;
 n.navy=2;
 const w={id:7777,A:[0],B:[1],cas:{},nm:'test',why:['x'],ws:0,days:0};
 s.S.wars.push(w);
 assert.equal(s.path(a,to),null);
 return {s,n,a,b,w,to};
}
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
{
 const {s,n,a,b,to}=campaign(),tank=s.unit('arm',56,.42),other=s.unit('arm',7,.8);
 tank.medals=3;a.u.push(tank,other);
 const foreign=s.S.armies.find(v=>v.n===1),wing=s.newArmy(n.i,a.r,[s.unit('air')]);
 const full=s.newArmy(n.i,a.r,Array.from({length:12},()=>s.unit('inf')));
 const isolated=s.newArmy(n.i,to,[s.unit('inf')]);
 const move=(z=b)=>s.transferUnit(a.id,tank.i,z.id);
 for(const z of [foreign,wing,full,isolated,a])assert(!move(z));
 for(const z of [a,b]){
  z.f=123;assert(!move());z.f=0;
  z.mv={p:[to]};assert(!move());z.mv=null;
 }
 const total=s.cnt(n.i);
 assert.notEqual(a.r,b.r);assert(move());assert(!move());
 assert(a.u.includes(other)&&!a.u.includes(tank)&&b.u.includes(tank));
 assert.equal(s.cnt(n.i),total);
 assert.deepEqual(reload(s).army(b.id).u.find(u=>u.i===tank.i),tank);
 const one=s.newArmy(n.i,b.r,[s.unit('def')]);
 assert(s.transferUnit(one.id,one.u[0].i,b.id));assert(!s.army(one.id));
 console.log('Passed individual transfers, identity, capacity, branch, location and save checks');
}
{
 const {s,n,a,b,w,to}=campaign(),ids=[a.id,b.id];
 assert(!s.sendCarrier(ids,to,1));assert(!s.order(a,to));
 const c=s.addCarrier(n,'Resolute');
 const third=s.newArmy(0,a.r,[s.unit('art')]);
 for(const invalid of [[],[a.id,a.id],[...ids,third.id],[a.id,99999],[s.S.armies.find(v=>v.n===1).id]])assert(!s.sendCarrier(invalid,to,c.id));
 assert(!s.sendCarrier([a.id],b.r,c.id));assert(!s.sendCarrier(ids,s.n(4).cap,c.id));
 n.navy=0;n.escorts=0;assert(!s.sendCarrier(ids,to,c.id));n.navy=1;
 c.stay=true;assert(!s.sendCarrier(ids,to,c.id));delete c.stay;
 c.fix=s.S.day+90;assert(!s.sendCarrier(ids,to,c.id));delete c.fix;
 w.cf=1;assert(!s.sendCarrier(ids,to,c.id));delete w.cf;
 b.f=123;assert(!s.sendCarrier(ids,to,c.id));assert(!a.mv);b.f=0;
 assert(s.sendCarrier(ids,to,c.id));assert.equal(a.mv.left,b.mv.left);
 assert(!s.sendCarrier([third.id],to,c.id));assert(!s.order(a,b.r));
 const t=reload(s),days=t.army(a.id).mv.left;
 for(let i=0;i<days;i++){t.S.day++;t.armiesDay()}
 const f=t.S.fights.find(f=>f.r===to);
 assert(f&&ids.every(id=>f.A.includes(id)&&t.army(id).r===to&&!t.army(id).mv));
 assert.equal(t.transportDeck(t.me).id,c.id);
 console.log('Passed two-squad landing, battle, save, diplomacy, fleet readiness and double-booking checks');
}
{
 const {s,a,b,n,to,w}=campaign(),c=s.addCarrier(n,'Anvil');
 assert(s.sendCarrier([a.id],to,c.id));c.hp=0;s.armiesDay();assert(!a.mv&&a.r!==to);
 c.hp=1;assert(s.sendCarrier([a.id],to,c.id));w.cf=1;s.armiesDay();assert(!a.mv);
 delete w.cf;
 assert(s.order(a,b.r));assert(!a.mv.cv);a.mv=null;
 s.S.wars=[];s.P(0,1).al=1;
 assert(s.sendCarrier([a.id],to,c.id));
 for(let i=a.mv.left;i>0;i--)s.armiesDay();
 assert.equal(a.r,to);assert(!a.mv&&!a.f);
 console.log('Passed mid-trip cancellation, ordinary road orders and allied landings');
}
