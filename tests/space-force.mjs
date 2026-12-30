import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
for(const era of [2030,2100]){
const source=fs.readFileSync(new URL(era===2030?'../index.html':'../2100/index.html',import.meta.url),'utf8');
const script=source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();'));

function device(user){
 const data=new Map(),events={};
 let x={console,crypto,fetch:noop,
 navigator:{userAgent:''},document:{querySelector:()=>el,createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:(k,f)=>events[k]=f,setTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;
 vm.runInNewContext(script,x);
 const U=x.D.ui;
 U.open=f=>{U.sheet={f}};U.reSheet=noop;U.shut=noop;U.toast=noop;U.play=(s,k)=>{U.sim=s;U.slot=k};
 return {D:x.D,U,X:x.D.store,events};
}
const {D,U}=device();
D.audio.play=noop;
U.live=true;U.vn=0;
const s=U.sim=D.newGame({me:0,seed:'Starlight',mode:'lead',shape:-2}),n=s.me;
const rival=s.live().find(o=>o!==n);
n.ec.tre=1000;n.tech.mil=1;n.ec.gdp=499;
s.coastal=()=>false;
assert.match(U.PN.mil_space(),/establish:space/);
assert(!s.foundBranch(n,'space'));
n.tech.mil=2;
U.hud=U.events=U.panel=U.autosave=noop;
U.ACT.establish('space');
assert(n.branches.space);
assert(!s.foundBranch(n,'space'));
assert.equal(n.ec.tre,995);
assert(!s.foundBranch(n,'navy'));
assert(!s.assignSpace(n,'bogus'));
n.nationalAI=true;
const sp=s.space(n);
sp.surv=sp.war=0;
assert(!s.assignSpace(n,'recon'));
assert(!s.assignSpace(n,'relay'));
sp.surv=sp.war=1;
n.intel[rival.i]=0;
const intel=()=>s.sure(n.i,rival.i),before=intel();
const support=()=>s.orbitBonus(n,n.cap),base=support();
U.ACT.spaceTask('recon');
assert(s.spaceActive(n,'recon'));
assert.equal(intel(),before+8);
assert.match(U.PN.mil_space(),/spaceTask:relay/);
assert(s.assignSpace(n,'relay'));
assert.equal(intel(),before);
assert(Math.abs(support()-base*1.25)<1e-8);
const copy=D.revive(JSON.stringify(s.save()));
assert(copy.spaceActive(copy.me,'relay'));
n.nationalAI=false;
assert.equal(support(),0);
assert.match(U.spaceStatus(s,n),/Suspended/);
n.nationalAI=true;
assert(s.spaceActive(n,'relay'));
assert(!s.assignSpace(n,'warning'));
if(era===2030){
 assert(!s.assignSpace(n,'beam'));
 assert.doesNotMatch(U.PN.mil_space(),/spaceTask:beam/);
 assert(s.opsOrder(n,'base',n.cap));assert(s.gridOrder(n,'site',n.cap));
 assert(s.assignSpace(n,'warning'));
 s.r.chance=p=>p>=.65;
 assert(s.intercept(n,true));
 assert.equal(Math.round(s.interceptRate(n)*100),85);
 delete n.operations.bases[n.cap];
 assert(!s.intercept(n,true));assert(!s.spaceActive(n,'warning'));
}else{
 assert.match(U.PN.mil_orbit2100(),/tab:mil:space/);
 assert(!s.assignSpace(n,'beam'));
 assert(s.polarOrder('mesh',0));assert(s.polarOrder('beam',0));
 assert(s.assignSpace(n,'warning'));
 const armies=i=>s.S.armies.filter(a=>a.n===i).slice(0,1).map(a=>a.id);
 const battle=()=>D.battleFrom(s,{id:37,r:n.cap,an:n.i,bn:rival.i,ty:'field',A:armies(n.i),B:armies(rival.i)},'A',false);
 assert.equal(battle().cover[0],.85);
 assert(s.assignSpace(n,'beam'));
 const b=battle();
 assert.equal(b.cover[0],.75);assert(b.layers[0].fastBeam);
 b.start();b.cd.strike=0;
 assert(b.ability('starbeam',260,410));assert.equal(b.cd.strike,51);
 n.polar.down.cable=s.S.day+90;
 assert(!s.spaceActive(n,'beam'));assert(!battle().layers[0].beam);
}
rival.nationalAI=true;
rival.ec.tre=100;rival.tech.mil=2;
s.space(rival).surv=1;
assert(s.foundBranch(rival,'space'));
s.spaceMonth();
assert(rival.space.duty);
console.log(era,'Space Force branch, orders, persistence, outages and combat passed');
}
