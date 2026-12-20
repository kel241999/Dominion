/* Headless simulation budget. Node timing excludes graphics and device input. */
const D=require('./eng')('new'),assert=require('node:assert/strict');
const types=['arm','inf','ifv','sup','rpg','air','med','rec','art','marine'];
function load(seed){
 const side={units:[],ready:1,tech:2,res:0};
 const b=new D.Battle({type:'field',seed,terr:'plains',me:0,sides:[side,side]});
 b.phase='fight';b.brain=()=>{};b.rules=()=>{};
 for(let s=0;s<2;s++)for(let i=0;i<60;i++){
  const u=b.mk(types[i%10],s,48+38*(i%12),s?235+Math.floor(i/12)*35:585-Math.floor(i/12)*35,{x:2,h:1,i:i+s*60});
  u.hp=u.mx*=5;
 }
 const times=[];
 for(let i=0;i<600;i++){
  const t=performance.now();b.step(1/30);b.drain();times.push(performance.now()-t);
 }
 assert(b.units.every(u=>Number.isFinite(u.hp+u.x+u.y)));
 return times;
}
load('warmup');
const t=[0,1,2].flatMap(i=>load('load'+i)).sort((a,b)=>a-b);
console.log('120 starting units, 1800 ticks, mean ms', (D.sum(t)/t.length).toFixed(3),'p95 ms',t[Math.floor(t.length*.95)].toFixed(3));
