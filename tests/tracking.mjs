import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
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
const {D,U}=device('demo');D.face=()=>'';U.live=true;
const s=U.sim=D.newGame({seed:'Ground',shape:5,me:0}),n=s.me;
U.vn=0;U.live=true;
const desk=mode=>{U.ACT.orbitDesk(mode);return U.sheet.f().b};
const before=JSON.stringify(s.S);
assert.match(desk('moon'),/Moon · Locked/);
assert.match(desk('moon'),/data-track="earth"/);
assert.equal(before,JSON.stringify(s.S));
n.ec.tre=100;n.nationalAI=true;n.hz.stock.chips=12;n.hz.stock.metal=10;
assert(s.launchSat(n,'surv'));assert(s.launchSat(n,'war'));
assert.match(desk('earth'),/Flight schedule/);
assert(s.opsOrder(n,'rocket'));assert(s.opsOrder(n,'mine'));
assert.match(desk('moon'),/In transit/);
U.sim=D.revive(JSON.stringify(s.save()));
assert.match(desk('moon'),/In transit/);
U.sim=s;s.S.day=90;s.warMonth();assert.match(desk('moon'),/Active · \+2 metal/);
s.S.day=450;s.spaceMonth();assert.match(desk('earth'),/1 active \/ 1 in orbit/);
n.nationalAI=false;assert.match(desk('earth'),/0 active \/ 1 in orbit/);
n.nationalAI=true;
assert.match(U.PN.mil_space(),/View tracking map/);
assert.doesNotMatch(script,/Meridian observatory|skyMap:galaxy|launchDeep/);
console.log('Orbit progress, AI outage, launch queues and save restoration passed');
// Exercise the built sheet and inputs without a GPU or browser.
let labels=[],home,selected;
const g=new Proxy({
 createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
 arc:(x,y,r)=>{if(r===9)home={clientX:x,clientY:y,pointerId:1}},
 fillText:(str,x,y)=>labels.push({str,x,y})
},{get:(t,k)=>t[k]??noop});
const canvas={getContext:()=>g,dataset:{track:'earth'},getBoundingClientRect:()=>({left:0,top:0,width:600,height:530}),setPointerCapture:noop};
const shadow=device('sheet'),ui=shadow.U;
ui.sim=s;ui.ACT.where=r=>selected=r;
vm.runInNewContext(script.slice(script.indexOf('/* ==== tracking.js')), {D:shadow.D,document:{querySelector:()=>canvas}});
ui.ACT.orbitDesk('earth');ui.reSheet();
canvas.onpointerdown(home);canvas.onpointerup(home);assert.equal(selected,n.cap);
assert.deepEqual(labels.map(p=>p.str),['S1','W1']);
canvas.onkeydown({key:'ArrowRight',preventDefault:noop});
assert.notEqual(labels[0].x,undefined);
canvas.dataset.track='moon';ui.ACT.orbitDesk('moon');ui.reSheet();
assert(labels.some(p=>p.str==='MINE ONLINE'));
console.log('Globe navigation, satellite IDs and lunar status passed');
