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
const s=U.sim=D.newGame({me:0,seed:'Polar ice',mode:'lead',shape:-2}),a=s.me;
U.vn=0;a.ec.tre=500;
assert.match(U.PN.mil_polar(),/Ice retreat/);
for(const k of ['hel','hpm','ew','mesh','beam']){
 assert(s.polarOrder(k,0),k);assert(!s.polarOrder(k,0))
}
const enemy=s.live().find(n=>!s.pal(a.i,n.i));enemy.ec.tre=500;
const chance=s.r.chance;s.r.chance=()=>false;
for(const [i,k] of ['cable','pipe','port','power','water'].entries()){
 enemy.polar??={down:{},gear:{}};enemy.polar.cool=0;
 assert(s.polarIncident(enemy,a,k));assert(!s.polarIncident(enemy,a,k));
 if(k==='cable'||k==='power'){assert(!a.nationalAI);assert(s.projectGap(a,true))}
 const copy=D.revive(JSON.stringify(s.save()));assert.equal(copy.me.polar.down[k],90);
 assert(s.polarOrder('repair',i));assert(a.nationalAI)
}
s.r.chance=chance;
assert.equal(s.polarRoutes().length,3);
const route=s.polarRoutes()[0];assert(!s.polarOrder('route',route.z.i));
s.S.day=59;s.step();assert(s.S.orbit2100.journal.some(e=>e.title.includes('Ice retreat')));
const side=(name,i)=>({name,col:D.NCOL[i][0],col2:D.NCOL[i][1],res:3,units:D.standArmy().map((u,j)=>({...u,i:j}))});
 const b=new D.Battle({seed:'rescue',type:'city',terr:'plains',river:false,me:0,drill:true,sides:[side('Harbor',3),side('Ridge',0)]});
 b.deploy('inf',135,360);b.start();b.cd.strike=0;
b.layers=[{hel:true,hpm:true,ew:true,beam:false},{}];
assert(!b.ability('starbeam',260,410));
assert(b.ability('hyperJet',260,410));assert.equal(b.units.filter(u=>u.hyper&&u.sp===365).length,2);
const v=b.mk('swarm',1,260,620,{i:-1,x:0,h:1});b.step(1/30);assert(v.hp<v.mx);assert(v.offline>b.t);
b.layers[0].beam=true;b.cd.strike=0;assert(b.ability('starbeam',v.x,v.y));assert(v.hp<=0);
b.cover=[0,1];b.cd.strike=0;assert(b.ability('cruise',230,350));assert.equal(b.blockedAt,b.t);
console.log('Polar operations, restoration, aircraft, directed energy and mesh passed');
// Isolate monthly lane settlement from random events and ordinary production.
const f=D.newGame({me:0,seed:'Fjord',mode:'lead',shape:-2});
const shipper=f.me,channel=f.polarRoutes()[0],ore=channel.resource;
const h={by:shipper.i};
f.zoneHeld=z=>z===channel.z?h:null;
const stock=shipper.hz.stock,qty=stock[ore],money=shipper.ec.tre;
f.S.day=30;f.settleArctic();assert.equal(stock[ore],qty);
f.S.day=60;f.settleArctic();assert.equal(stock[ore],qty+2);assert.equal(shipper.ec.tre,money+1);
h.con=1;f.S.day=90;f.settleArctic();assert.equal(stock[ore],qty+2);
delete h.con;shipper.polar.down.port=180;f.S.day=120;f.settleArctic();assert.equal(stock[ore],qty+2);
console.log('Arctic opening, monthly cargo, port outages and contested routes passed');
