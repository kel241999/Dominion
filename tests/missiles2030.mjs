import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
let approved=false;
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={confirm:()=>approved,console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D,source}=load('../index.html'),K=D.K3,U=D.ui;D.audio.play=noop;
const sim=U.sim=D.newGame({seed:'orbital',mode:'lead',me:0,shape:5}),n=sim.me,S=sim.S;
U.vn=n.i;U.live=true;U.map={sel:-1};n.ec.tre=100;
assert(source.includes("['missiles','Missiles']"));
assert.match(U.PN.mil_missiles(),/Build a military base/);
assert(sim.opsOrder(n,'base',n.cap));
assert.match(U.PN.mil_operations(),/tab:mil:missiles/);
const peers=sim.live().filter(x=>x!==n).sort((a,b)=>sim.strikeRange(n,a)-sim.strikeRange(n,b));
const b=peers[0],id=b.i,r=b.cap;
sim.P(n.i,id).al=0;b.neu=n.neu=0;S.me.office='head';
assert(sim.strikeRange(n,b)<6500);
const region=S.R.find(x=>x.owner===id&&x.id!==r);
U.go=(t,k)=>{assert.equal(t,'mil');assert.equal(k,'missiles')};
if(region){
 U.ACT.target2030(String(region.id));
 assert(U.PN.mil_missiles().includes('launch2030:horizon:'+id+':'+region.id))
}
U.panel=noop;U.INP.strikeRegion(String(r));
const ui=U.PN.mil_missiles();
assert(!/undefined|NaN/.test(ui));
assert(ui.includes('strikeRegion'));
const saved=JSON.stringify(sim.save());
for(const [type,cost,days,wait] of [['cruise',2,3,14],['arc',4,1,23],['icbm',5,2,30],['horizon',9,3,45]]){
 assert(ui.includes('launch2030:'+type+':'+id+':'+r));
 const s=U.sim=D.revive(saved),a=s.me,T=s.S,day=T.day,tre=a.ec.tre;
 assert(type==='icbm'?s.gridOrder(a,'fire',id):s.launch2030(a,type,id,r));
 assert(s.war(a.i,id));assert.equal(a.ec.tre,tre-cost);assert.equal(a.commandGrid.next,day+wait);
 assert(!s.launch2030(a,'horizon',id,r));assert.equal(T.inbound.length,1);
 assert(U.PN.mil_missiles().includes('Outbound'));
 assert.equal(T.inbound[0].due,day+days);
 const copy=D.revive(JSON.stringify(s.save()));
 assert.equal(copy.S.inbound[0].type,type);
 for(let i=1;i<=days;i++){copy.step();copy.drain();assert.equal(copy.S.inbound.length,i<days?1:0)}
 const q=T.inbound[0];s.intercept=()=>true;assert.match(s.resolve2030(q),/intercepted/);
 s.intercept=()=>false;const foe=s.n(id);foe.mil.arms=42;
 s.resolve2030(q);assert(foe.mil.arms<42);
 T.R[r].ctrl=n.i;assert.match(s.resolve2030(q),/vacated/);
 console.log(type,'launch, cost, cooldown, reload, impact, interception and changed control passed')
}
const far=peers.at(-1);
if(sim.strikeRange(n,far)>6500)assert(!sim.launch2030(n,'cruise',far.i,far.cap));
assert(!sim.launch2030(n,'horizon',n.i,n.cap));
sim.P(n.i,id).al=1;assert(!sim.launch2030(n,'horizon',id,r));sim.P(n.i,id).al=0;
n.ec.tre=1;assert(!sim.launch2030(n,'cruise',id,r));assert(!S.inbound?.length);
S.inbound=[{from:n.i,to:id,r,due:S.day+1}];
const old=D.revive(JSON.stringify(sim.save()));old.step();assert.equal(old.S.inbound.length,0);
console.log('Range, treasury, alliances and legacy flight passed')

U.sim=D.revive(saved);U.events=U.toast=U.hud=U.autosave=noop;
const args=['icbm',String(id),String(r)];
U.ACT.launch2030(args);assert(!U.sim.S.inbound?.length);
approved=true;U.ACT.launch2030(args);assert.equal(U.sim.S.inbound.length,1);
let paths=0,marks=0;
const ctx={save:noop,restore:noop,setLineDash:noop,beginPath:noop,stroke:noop,moveTo:noop,fill:noop,
 quadraticCurveTo(){paths++},arc(x,y){assert(Number.isFinite(x+y));marks++}};
const map={S:U.sim.S,G:U.sim.G,screen:(x,y)=>[x,y]};
D.tracks2030(map,ctx,.5);assert.equal(paths,1);assert.equal(marks,2);
map.S.me.n=id;D.tracks2030(map,ctx,.5);assert.equal(paths,1);assert.equal(marks,3);
map.S.me=null;D.tracks2030(map,ctx,.5);assert.equal(marks,3);
console.log('Cancel, confirm, outbound path and hidden enemy launch site passed')
