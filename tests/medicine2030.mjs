import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D,source}=load('../index.html'),K=D.K3,U=D.ui;D.audio.play=noop;
const s=U.sim=D.newGame({me:0,mode:'lead',seed:'Clinics',shape:5}),n=s.me;
U.live=true;U.vn=n.i;
assert.match(source,/\['medicine','Medicine'\]/);
assert.match(U.PN.econ_medicine(),/100 \/ 100/);
assert.equal(s.workforceHealth(n),1);
n.ec.tre=0;assert(!s.medicalOrder(n,'medicine'));
n.ec.tre=50;n.hea=1.5;
const pop=s.pop(n.i);
s.plague(n);assert(s.pop(n.i)<pop);assert(s.workforceHealth(n)<1);
assert(s.medicalOrder(n,'medicine'));assert(!s.medicalOrder(n,'vaccine'));
assert(s.medicalOrder(n,'relief'));assert(!s.medicalOrder(n,'relief'));
assert.equal(n.ec.tre,43);
const old=n.publicHealth.health;
s.S.day=29;s.step();assert.equal(n.publicHealth.health,old+2);
const t=U.sim=D.revive(JSON.stringify(s.save())),b=t.me;
assert.equal(b.publicHealth.job.left,5);
const month=()=>{t.S.mo++;t.S.day+=30;t.medicineMonth();t.medicineMonth()};
for(let i=0;i<5;i++)month();
assert(b.publicHealth.medicine);assert.equal(t.workforceHealth(b),1);
t.medicalHit(b,1);month();assert.equal(b.publicHealth.health,89);
for(const k of ['vaccine','sanitation','sewers','antibiotics']){
 assert(t.medicalOrder(b,k));while(b.publicHealth.job)month()
}
assert.equal(t.infectionRisk(b),.1);assert(t.medicalGuard(b)<.03);
assert.match(U.PN.econ_medicine(),/Operational/);
assert.equal(t.workforceHealth(b),1);
console.log('Medicine budgets, outbreak, monthly recovery, project persistence and combined protections passed');
