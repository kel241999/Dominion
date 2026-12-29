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
U.bridge();
assert.match(el.innerHTML,/Lead a nation/);
for(const action of ['mode:lead','slots','quick','flightModes'])assert.ok(el.innerHTML.includes('data-a="'+action+'"'));
U.modalOpen=html=>el.innerHTML=html;
for(const [i,follow] of ['Inquiry','Witness','Leak'].entries()){
 let s=D.newGame({me:i,seed:'Black Sky '+i,mode:'lead',shape:-2});
 s.modernize();s.nuclearClock();U.sim=s;U.vn=i;
 assert.equal(s.year(),2100);
 assert.equal(s.S.N.length,20);
 assert.ok(s.S.N.every(n=>n.space.surv&&n.nationalAI));
 assert.ok(s.S.armies.some(a=>a.n===i&&a.u.some(u=>u.t==='walker')));
 assert.equal(s.S.dec[0].k,'axImpact');
 U.mBrief();assert.match(el.innerHTML,/Answer the call/);
 U.mDecide();assert.match(el.innerHTML,/rescue tug/);
 assert.ok(s.orbitalOrder(i));assert.equal(s.orbitalOrder(i),false);
 assert.match(U.PN.mil_orbit2100(),/Next order in 20/);
 s.decide(i);let skirmish=s.drain().find(e=>e.t==='skirmish');
 if(!i){
  assert.ok(skirmish);
  let active;U.battle=b=>active=b;U.mSmall({ty:'skir',d:skirmish.x});
  active.start();for(let k=0;k<90;k++)active.step(1/30);assert.ok(active.t>2);
  s.smallBattle(skirmish.x,true,'skir')
 }
 const json=JSON.stringify(s.save());
 assert.throws(()=>D.revive(json.replace('"y0":2100','"y0":2030')));
 s=U.sim=D.revive(json);assert.equal(s.S.orbit2100.next,follow);
 let seen=false;
 for(let k=0;k<120;k++){
  s.step();s.drain();
  if(s.S.day===8)console.log('Day 8 wars',s.S.wars.length);
  for(let j=0;j<10&&s.S.dec.length;j++){
   const d=s.S.dec[0];
   if(d.k==='ax'+follow)seen=true;
   const rule=D.DEC[d.k]||D.EV[d.k];if(!rule)throw Error(d.k);
   const idx=rule.o.findIndex(o=>!o[3]||o[3](s,s.me,d));
   s.decide(Math.max(0,idx))
  }
 }
 assert.ok(seen);assert.ok(Number.isFinite(s.me.ec.tre));assert.ok(s.S.orbit2100.handled>=3);
 console.log(follow,s.date(),s.S.orbit2100.handled,'calls',s.S.wars.length,'wars');
}
console.log('Meridian bridge, tactical start, ship orders, all branches and restore passed');
