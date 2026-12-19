// Run after python3 build.py. Use deterministic work counts instead of machine-specific timing thresholds.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const raw=fs.readFileSync(require.resolve('../index.html'),'utf8');
global.window=global;
global.document={querySelector:()=>({classList:{contains:()=>true}}),createElement:()=>({style:{},getContext:()=>({})}),getElementById:()=>({}),addEventListener(){}};
global.addEventListener=()=>{};
global.matchMedia=()=>({matches:false,addEventListener(){}});
global.innerWidth=390;global.innerHeight=844;
vm.runInThisContext(raw.slice(raw.indexOf('/* ==== core.js'),raw.indexOf('\nD.ui.boot();')));
(async()=>{
 const u=D.ui;
 u.map={size(){},set(){},frame(){}};u.showcase=()=>{};
 u.demo();assert.equal(u.sim.S.day,0);
 const sim=D.newGame({seed:'performance',shape:6,me:0});
 u.sim=sim;u.vn=0;u.live=true;
 assert.match(u.PN.gov_people(),/Billionaire pacts/);
 assert.match(u.PN.mil_intel(),/Secret Service/);
 u.acc=4.5;u.spd=0;u.pump=u.beat=()=>{};u.frame(.1);assert.equal(sim.S.day,0);
 const pow=sim.pow,op=sim.opT;let calls=0,inside=false;
 sim.pow=function(i){if(inside)calls++;return pow.call(this,i)};
 sim.opT=function(...args){inside=true;try{return op.apply(this,args)}finally{inside=false}};
 sim.dipMonth();assert.equal(calls,sim.live().length);
 const data=JSON.stringify(sim.save()),packed=await D.store.pack(data);
 for(const encoded of [packed,'r'+data]){
  const restored=D.revive(await D.store.unpack(encoded));
  assert.equal(restored.S.seed,sim.S.seed);assert.equal(restored.S.day,sim.S.day);
  assert.deepEqual(restored.S.N[0].civicSec,sim.S.N[0].civicSec);
  assert.deepEqual(restored.G.land.map(x=>x.id),sim.G.land.map(x=>x.id));
 }
 console.log('Title, pause, panels, diplomacy and save loading passed');
})().catch(e=>{console.error(e);process.exitCode=1});
