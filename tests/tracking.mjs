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
vm.runInNewContext(script.slice(script.indexOf('/* ==== tracking.js')), {D:shadow.D,requestAnimationFrame:f=>f(),document:{querySelector:()=>canvas}});
ui.ACT.orbitDesk('earth');ui.reSheet();
canvas.onpointerdown(home);canvas.onpointerup(home);assert.equal(selected,n.cap);
assert.deepEqual(labels.map(p=>p.str),['S1','W1']);
canvas.onkeydown({key:'ArrowRight',preventDefault:noop});
assert.notEqual(labels[0].x,undefined);
canvas.dataset.track='moon';ui.ACT.orbitDesk('moon');ui.reSheet();
assert(labels.some(p=>p.str==='MINE ONLINE'));
console.log('Globe navigation, satellite IDs and lunar status passed');
// The polar tab and the ice on Earth work with a locked Moon and a scaled touch canvas.
ui.sim=D.revive(JSON.stringify(s.save()));ui.sim.me.operations.rocket=false;
const routes=ui.sim.polarRoutes();
assert(routes.length);
canvas.getBoundingClientRect=()=>({left:10,top:50,width:330,height:291.5});
const touch=(x,y)=>({clientX:10+x*.55,clientY:50+y*.55,pointerId:3});
const click=p=>{canvas.onpointerdown(p);canvas.onpointerup(p)};
let zone;ui.ACT.seaZone=id=>zone=id;
canvas.dataset.track='earth';ui.ACT.orbitDesk('earth');ui.reSheet();
for(let i=0;i<10;i++)canvas.onkeydown({key:'ArrowUp',preventDefault:noop});
click(touch(300,265));
assert.match(ui.sheet.f().b,/data-track="arctic"/);
canvas.dataset.track='arctic';
for(const day of [179,180,269,270]){
 ui.sim.S.day=day;labels=[];
 const snapshot=JSON.stringify(ui.sim.save());
 ui.reSheet();
 const open=day>=180&&day<270;
 assert(labels.some(p=>p.str.includes(open?'SUMMER PASSAGE':'PACK ICE')));
 for(const r of routes){
  const label=labels.find(p=>p.str==='0'+r.number);assert(label);
  assert(ui.sheet.f().b.includes('data-a="seaZone:'+r.z.i+'"'));
  zone=null;click(touch(label.x,label.y));assert.equal(zone,r.z.i)
 }
 zone=null;
 canvas.onpointerdown(touch(300,265));canvas.onpointermove(touch(550,10));canvas.onpointerup(touch(550,10));
 assert.equal(zone,null);assert.equal(JSON.stringify(ui.sim.save()),snapshot)
}
console.log('Earth ice, Arctic rotation, seasonal labels, scaled patrol taps and save isolation passed');
