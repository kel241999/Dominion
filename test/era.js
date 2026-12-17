const assert=require('node:assert/strict'),D=require('./eng')('new');
const modern=D.newGame({seed:'old',me:0}),before=JSON.stringify(modern.save());
let r=D.Realm.create(1600,'crown'),a=r.s.realms[0],p=r.land(0)[0];
assert.equal(r.date(),'Spring 1600');assert(r.order(0,'farm',p.i));assert(!r.order(0,'castle',p.i));
r.next();assert.equal(r.date(),'Summer 1600');assert(!r.order(0,'shot',p.i));
const foreign=r.s.provinces.find(q=>q.owner&&r.front(0,q));
assert(foreign);assert(r.order(0,'treaty',foreign.i));r.next();
assert.equal(r.needs(0,'siege',foreign.i),'Truce in effect');
const loaded=new D.Realm(JSON.parse(JSON.stringify(r.save())));
for(let i=0;i<160;i++){r.next();loaded.next()}
assert.deepEqual(r.save(),loaded.save());assert(r.s.end);assert(r.s.realms.some(n=>n.reign>1));
assert.equal(before,JSON.stringify(modern.save()));
console.log(r.date(),r.s.end,r.s.realms.map(a=>[a.reign,a.colony]));
