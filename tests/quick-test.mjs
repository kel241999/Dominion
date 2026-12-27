import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
const source=fs.readFileSync(fs.existsSync('game.html')?'game.html':new URL('../index.html',import.meta.url),'utf8');
const script=source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();'));

function device(){
 const data=new Map(),events={};
 let x={console,crypto,fetch:noop,
 navigator:{userAgent:''},document:{querySelector:()=>el,createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:(k,f)=>events[k]=f,setTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;
 vm.runInNewContext(script,x);
 const U=x.D.ui;
 U.open=f=>{U.sheet={f}};U.reSheet=noop;U.shut=noop;U.toast=noop;U.play=(s,k)=>{U.sim=s;U.slot=k};
 return {D:x.D,U,X:x.D.store,events};
}
// Drive the title-screen handler, including the preview built before "To the field".
const {D,U}=device();
D.audio.play=D.audio.mood=noop;
D.unitURI=()=>''; // No canvas in the console test.
let preview,battle;
U.groundCard=b=>{preview=b;return '<div class="recon"></div>'};
U.battle=b=>{battle=b};
U.ACT.quick();
assert.match(el.innerHTML,/data-a="qgo"/);
assert.ok(preview instanceof D.Battle);
let count=0;
for(const ty of Object.keys(D.BT)){
 U.ACT.qt(ty);
 for(const map of ['',...Object.keys(D.groundKinds)]){
  U.ACT.qm(map);
  U.ACT.qgo();
  assert.equal(battle.ty,ty);
  assert.equal(battle.c.seed,preview.c.seed);
  assert.deepEqual(battle.c.sides,preview.c.sides);
  assert.deepEqual(battle.g,preview.g);
  assert.equal(battle.phase,'deploy');
  battle.start();
  for(let i=0;i<30;i++)battle.step(1/30);
  assert.equal(battle.phase,'fight');
  assert.ok(battle.t>.9);count++;
 }
}
console.log('Quick battle menu, preview, deployment and first second passed for',count,'setups');
U.ACT.qt('last');assert.match(el.innerHTML,/data-a="stand"/);U.ACT.stand();assert.ok(battle.c.endless);
U.ACT.rescuedrill();assert.ok(battle.c.drill);
D.SeaView=class{constructor(host,b){battle=b}};
U.ACT.seaDrill();assert.ok(battle instanceof D.FleetBattle);battle.step();
console.log('Last stand, rescue and fleet drills opened');
