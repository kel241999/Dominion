const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/battleview');
D.audio={play(){}};
function field(){
 const b=new D.Battle({seed:'escape',type:'field',me:0,sides:[{units:[]},{units:[]}]});
 b.phase='fight';b.g.fill(0);b.sites=[];return b;
}
const add=(b,t,h=1,s=0)=>b.mk(t,s,250,400,{i:-1,x:0,h});
{
 const b=field(),v=add(b,'arm',.4);
 b.warn.push({x:250,y:400,t:2});b.unit_(v,1/30);
 const u=b.units[1];assert.equal(v.hp,0);assert.equal(u.t,'inf');assert.equal(u.survivors,4);
 for(let i=0;i<45;i++){b.t+=1/30;b.tk++;b.unit_(u,1/30)}
 assert(Math.hypot(u.x-250,u.y-400)>40);assert.equal(b.stats[0].escaped,4);
 assert.equal(b.units.length,2);assert.equal(b.kills[1],1);
}
{
 const b=field(),v=add(b,'ifv',.33,1);
 b.proj.push({s:0,bomb:1,t:.7,tx:250,ty:400,spl:42});b.unit_(v,1/30);
 assert.equal(b.units.filter(u=>u.t==='inf').length,2);assert.equal(b.stats[1].dismounts,1);
}
{
 const b=field(),v=add(b,'arm');b.r.chance=()=>true;
 b.land({s:1,bomb:1,tx:250,ty:400,spl:52,dm:3000,vs:[1,1,1,0]});
 assert.equal(b.units.length,2);assert.equal(b.units[1].hp,b.units[1].mx);
 assert.equal(b.ev.find(e=>e.k==='die').blast,42);
}
{
 const b=field(),u=add(b,'arm');
 const view=Object.assign(Object.create(D.BattleView.prototype),{b,sel:u,s:1,ox:0,oy:0,flatten:1,hint(){},say(){}});
 view.navigate('plan');view.navigate('3');view.navigate('2');view.navigate('undo');view.waypoint(310,300);
 assert.deepEqual(view.plot.points,[[310,400],[310,300]]);view.navigate('go');
 b.warn.push({x:250,y:400});b.unit_(u,1/30);assert(u.escape);b.warn=[];
 let passed=false;
 for(let i=0;i<600;i++){b.t+=1/30;b.tk++;b.unit_(u,1/30);if(Math.hypot(u.x-310,u.y-400)<10)passed=true}
 assert(passed);assert(Math.hypot(u.x-310,u.y-300)<10);assert.equal(u.mode,'hold');
 view.navigate('auto');assert.equal(u.mode,'adv');view.navigate('hold');assert.equal(u.mode,'hold');
}
console.log('Crew, strike response, IFV passengers, blast and route controls passed');
