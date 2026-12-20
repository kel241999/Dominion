const assert=require('node:assert/strict'),game=require('./eng')('new');
for(const t of ['ranger','pathfinder']){
  assert.equal(game.service(t),'special');
  assert(game.special.includes(t)&&game.formations.includes(t));
  assert(game.UPG[t].every(path=>path.length===3));
}
const side=types=>({units:types.map((t,i)=>({t,i,x:0,h:1})),ready:1,mor:1});
const b=new game.Battle({seed:'guard',type:'field',terr:'plains',me:0,sides:[side(['ranger','pathfinder','battery']),side(['inf','arm'])]});
b.units=[];
const add=(t,s,x)=>b.mk(t,s,x,350,{i:-1,h:1,x:0});
const gun=add('battery',0,100),ally=add('inf',0,110),air=add('air',1,120),far=add('arm',1,400);
b.batteryGuard(gun,.1);
assert.equal(air.hp,air.mx);
assert.equal(ally.hp,ally.mx);
assert.equal(far.hp,far.mx);
const near=add('inf',1,210);
gun.cd=0;
b.unit_(gun,.3);
assert(near.hp<near.mx);
assert.equal(gun.tg,far);
assert.equal(b.proj.length,1);
const hp=near.hp;
b.unit_(gun,.1);
assert.equal(near.hp,hp);
b.unit_(gun,.5);
assert(near.hp<hp);
assert.equal(add('ranger',0,100).capture,2);
assert.equal(add('pathfinder',0,100).mark,.22);
console.log('Special Operations and simultaneous gun/missile fire passed');
