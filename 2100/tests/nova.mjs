import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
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
const {D,U}=device('Odyssey');
D.audio.play=noop;
for(const k of ['nova','titan']){
 const m=new D.G3.MB();D.K3[k](m);const mesh=m.pack();assert(mesh.n>0&&Number.isFinite(mesh.R));console.log(k,mesh.n/3,'triangles');
}
let s=U.sim=D.newGame({me:0,seed:'Solar',mode:'lead',shape:-2});U.vn=0;
s.me.ec.tre=500;
for(let i=0;i<4;i++){
 assert(s.launchDeep());assert(!s.launchDeep());
 const json=JSON.stringify(s.save());s=U.sim=D.revive(json);
 assert.match(U.PN.mil_orbit2100(),/Arrival/);
 s.S.day=s.me.deepSpace.due-1;s.step();assert.equal(s.me.deepSpace.stage,i+1)
}
assert(!s.launchDeep());console.log('Expeditions and save restoration passed');
const side=(name,i)=>({name,col:D.NCOL[i][0],col2:D.NCOL[i][1],res:3,units:D.standArmy().map((u,j)=>({...u,i:j}))});
const times=[];
for(let round=0;round<5;round++){
 const b=new D.Battle({seed:'Orbit'+round,type:'field',terr:'plains',me:0,drill:true,sides:[side('Harbor',3),{...side('Ridge',0),ai:true}]});
 b.start();
 for(let i=0;i<48;i++){
  const v=b.mk(['inf','walker','swarm','arm'][i%4],i<24?0:1,50+i%8*59,(i<24?590:120)+Math.floor(i%24/8)*41,{i:-1,x:0,h:1});v.mode='adv'
 }
 for(const key of ['titanDrop','vectorJet','spear','arcNet']){
  b.cd.strike=0;assert(b.ability(key,245,key==='titanDrop'?490:160),key)
 }
 assert.equal(b.proj.filter(p=>p.weapon==='spear').length,3);
 assert(b.units.some(u=>u.titan));assert(b.units.some(u=>u.sp===455));assert(b.rays.length);
 for(let i=0;i<600&&b.phase==='fight';i++){
  const start=performance.now();b.step(1/30);const dt=performance.now()-start;
  if(round)times.push(dt);b.ev?.splice?.(0)
 }
 assert(b.units.every(u=>Number.isFinite(u.x+u.y+u.hp)));
}
times.sort((a,b)=>a-b);assert(times.length>=1000);
console.log(times.length,'simulation ticks, milliseconds', [0.5,.95,.99].map(q=>times[Math.floor(q*times.length)].toFixed(3)));
