'use strict';
const assert=require('node:assert/strict'),D=require('./eng')('new');
function field(sea){
 const b=new D.Battle({type:'field',seed:'district',terr:'plains',river:false,me:0,
  sides:[{units:[],sea},{units:[]}]});
 b.phase='fight';b.brain=()=>{};b.rules=()=>{};
 return b;
}
function add(b,t,x,y,s=0){return b.mk(t,s,x,y,{x:0,h:1,i:b.id})}
function step(b,n){for(let i=0;i<n;i++)b.step(1/30)}
for(const t of ['arm','rpg']){
 const b=field(),[x,y]=b.houses[0],u=add(b,t,x,y+70);
 assert.equal(D.urban.orderHouse(b,u,0),'Firing on building');
 step(b,240);
 assert.equal(b.cell(x,y),8);assert.equal(b.houses[0][6],0);
 assert.equal(b.stats[0].collapsed,1);assert.equal(u.breachHouse,null);
}
for(const t of ['inf','rec','ifv']){
 const b=field(),[x,y]=b.houses[0],u=add(b,t,x,y+40);
 assert.equal(D.urban.orderHouse(b,u,0),'Moving to cover');
 step(b,130);assert.equal(D.urban.houseAt(b,u.x,u.y),0,t);
 const hp=u.hp;b.hurt(u,20,1,null);assert(hp-u.hp<14);
 assert.equal(D.urban.orderHouse(b,add(b,'arm',x,y+74),0),'Friendly troops in the blast area');
 D.urban.collapse(b,0,1);step(b,1);assert.equal(u.shelterHouse,null);
}
{
 const b=field(),[x,y]=b.houses[0],u=add(b,'arm',x,y+90),v=add(b,'inf',x,y,1);
 add(b,'inf',x+20,y+30,1);
 assert.equal(b.pick(u),v);
 D.urban.orderHouse(b,u,0);b.move(u,x+50,y+60);assert.equal(u.breachHouse,null);
}
const fleet={ships:4,power:5,deck:true,seal:true,guard:true,wings:2};
const battle=()=>new D.FleetBattle('radar',[fleet,fleet]);
{
 const b=battle();b.step();
 const v=b.target(0),to=v.to;
 assert(b.command(0,'scan'));assert(!b.command(0,'scan'));
 assert(b.command(0,'focus',v));assert(b.command(0,'strike'));assert(!b.command(0,'strike'));
 assert.equal(b.units.at(-1).mark,v);
 while(b.tick<to.at)b.step();
 assert(Math.abs(v.x-to.x)<1e-7&&Math.abs(v.y-to.y)<1e-7);
 b.deck(0).hp=0;b.time=35;assert(!b.command(0,'scan'));assert(!b.command(0,'strike'));
}
{
 const b=battle(),jet=b.units.find(u=>u.k==='jet');
 assert.equal(b.choose(jet).k,'jet');
 const boat=b.units.find(u=>u.k==='seal'),ship=b.units[0];assert(boat.dmg>2*ship.dmg&&boat.sp>ship.sp&&boat.mx<ship.mx);
 assert.deepEqual(battle().run(),battle().run());
}
{
 const s=D.newGame({seed:'sail',shape:6,me:0}),[a,b,c]=s.live().filter(n=>s.coastal(n.i));
 const w={A:[a.i,c.i],B:[b.i],cas:{},regional:true};s.S.wars.push(w);
 a.navy=12;b.navy=5;c.navy=4;a.ec.sat.f=b.ec.sat.f=1;
 a.projectsAI=[1];a.branches={navy:true,guard:true,special:true};
 const army=s.S.armies.find(k=>k.n===a.i);army.u.push(s.unit('seal',1),s.unit('air',1));
 const group=s.fleetGroup(a);assert(group.guard&&group.seal&&group.deck&&group.wings===2);
 army.f=3;assert(!s.fleetGroup(a).seal);army.f=0;
 const strong=s.seaSupply(w,a.i),weak=s.seaSupply(w,b.i);
 assert(strong.cargo>1&&strong.food>1&&weak.factor<1&&weak.cargo<1);
 w.world=true;assert(s.seaSupply(w,a.i).cargo>strong.cargo);
 assert(field(strong).inc[0]>field(weak).inc[0]);
 s.supplyMonth(a);s.supplyMonth(b);assert(a.rationRate>b.rationRate);
 const result={win:true,la:1,lb:2,decks:[true,false]};
 s.naval(a.i,b.i,null,result);
 assert.equal(a.navy,11);assert.equal(b.navy,3);assert(w.sea>0);assert(!s.carrierReady(a));
 const restored=new D.Sim(JSON.parse(JSON.stringify(s.save())));
 assert.deepEqual(restored.seaSupply(restored.S.wars[0],a.i),s.seaSupply(w,a.i));
 s.S.day+=180;assert(s.carrierReady(a));assert.equal(s.seaLead(w),0);
 const q=s.straits()[0];s.S.st={[q.l]:{by:b.i,d:s.S.day}};
 s.naval(a.i,b.i,q,{...result,decks:[]});assert(!s.closed(q.l));
 a.corvette=true;assert(s.skirmish(a,b,result));assert(!s.skirmish(a,b,result));
}
console.log('Cover, demolition, targeting, air combat, UAV, campaign supply, fleet losses, repairs and saves passed');
