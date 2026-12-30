// Long campaigns must never throw. A month that throws loses everything after it: decisions, graphs, new year.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{setProperty:noop},dataset:{},querySelector:()=>el,querySelectorAll:()=>[]};
const page=process.argv[2]?new URL(process.argv[2],'file://'+process.cwd()+'/'):new URL('../index.html',import.meta.url),source=fs.readFileSync(page,'utf8');
const script=source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),data=new Map();
const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};
vm.runInNewContext(script,x);
const {D}=x,U=D.ui;U.open=noop;U.reSheet=noop;U.shut=noop;U.toast=noop;D.audio.play=noop;
for(const [seed,mode] of [['perf1','lead'],['a','sandbox'],['b','lead']]){
 const s=U.sim=D.newGame({me:0,seed,mode,shape:-2});U.vn=0;const n=s.live()[3],h0=n.h.gdp.length;let months=0;
 for(let k=0;k<360*5;k++){
  s.step();for(const e of s.drain())if(e.t==='month')months++;
  for(let j=0;j<12&&s.S.dec.length;j++){const d=s.S.dec[0],r=D.DEC[d.k]||D.EV[d.k];assert.ok(r,'no rule for '+d.k);s.decide(Math.max(0,r.o.findIndex(o=>!o[3]||o[3](s,s.me,d))))}
 }
 assert.equal(months,60,'every month reaches its end');assert.ok(n.h.gdp.length>=Math.min(144,h0+58),'graphs keep growing');
}
/* the two questions that once shared a name: can an army walk there, and how far does a missile fly */
const s=D.newGame({me:0,seed:'reach',shape:-2}),a=s.S.N[0],near=[...s.neigh(0)][0];
assert.equal(typeof s.reach(0,1),'boolean');if(near!==undefined)assert.equal(s.reach(0,near),true);
if(s.strikeRange)assert.equal(typeof s.strikeRange(a,s.S.N[1]),'number');
console.log('Three campaigns of five years ran every month to its end');
