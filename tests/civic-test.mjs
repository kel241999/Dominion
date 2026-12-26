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
const seed='phone',shape=5,me=D.newGame({seed,shape,me:0}).S.N.find(n=>n.gov==='pres').i;
const s=U.sim=D.newGame({me,seed,shape}),n=s.n(me);
U.vn=me;s.S.me.office='head';s.S.me.pc=50;
const sen=s.senate(n),H=s.statehouse(n),roster=s.districts(n);
for(const st of s.states(n)){
 assert.equal(roster[st.r].length,st.h);
 assert.equal(sen.list.filter(j=>j.r===st.r).length,2);
 assert.match(U.cityBrief(s,n,s.S.R[st.r]),/All representatives/);
}
for(const p of n.parties)assert.equal(Object.values(roster).flat().filter(j=>j.p===p.i).length,p.seats);
assert.match(U.PN.gov_senate(),/Delegations by state/);
assert.match(U.PN.gov_bench(),/NINE JUSTICES/);
console.log('State & Senate views passed',Object.values(roster).flat().length,sen.list.length);
const h=s.hearing(n),yes=h.choices.find(q=>q.yes>=h.need);
assert.equal(s.nominateJustice(n,yes.index),'Confirmed');
assert.equal(s.nominateJustice(n,yes.index),false);
assert.equal(D.bench(s,n)[h.j.i].nm,h.j.nm);
s.S.mo=12;s.S.day=360;s.courtMonth(n);
assert.equal(D.bench(s,n)[h.j.i].nm,yes.c.nm);
const r=s.rule(n,{k:'lib',t:0});assert.equal(r.against,9);assert.ok(r.block);
assert.match(U.PN.gov_bench(),/Opinion by/);
console.log('Confirmation, succession and court passed');
const L=new D.Landscape(s.G);let vertices=0;
for(const c of s.G.land){
 const x=s.S.R[c.r],cap=s.S.N[x.owner].cap===c.r,t=L.region(c,x,cap,s.S);
 const m=D.districtMesh(c,x,t,s.S,cap);
 assert.ok(m.data.every(Number.isFinite));vertices+=m.data.length;
}
assert.ok(vertices>0);console.log('Map passed',s.G.land.length,vertices);
const side=(name,i)=>({name,col:D.NCOL[i][0],col2:D.NCOL[i][1],res:3,units:D.standArmy().map((u,j)=>({...u,i:j}))});
for(const k of ['capJet','sweepJet','jammer','barrage','incendiary']){
 const b=new D.Battle({seed:'rescue',type:'city',terr:'plains',river:false,me:0,drill:true,sides:[side('Harbor',3),side('Ridge',0)]});
 b.deploy('inf',135,360);b.start();b.cd.strike=0;
 const target=b.mk(k==='capJet'?'air':'arm',1,260,410,{i:-1,x:0,h:1},1);
 if(['barrage','incendiary'].includes(k))target.sp=0;
 assert.ok(b.ability(k,260,410));assert.ok(!b.ability(k,260,410));
 let shots=0;const fire=b.fire;b.fire=function(u,...a){if(u.flight)shots++;return fire.call(this,u,...a)};
 let jammed=false;for(let i=0;i<810;i++){b.step(1/30);if(target.offline>b.t)jammed=true}
 if(k==='jammer')assert.ok(jammed);else assert.ok(target.hp<target.mx);
 assert.ok(!b.units.some(u=>u.flight&&u.hp>0));
 assert.ok(b.units.every(u=>Number.isFinite(u.x+u.y+u.hp)));console.log(k,shots,b.t,target.hp);
 if(k.endsWith('Jet'))assert.ok(shots);
}
const wing={ships:3,power:3,guard:true,decks:1,tech:1,subs:1,wings:1};
const fleet=new D.FleetBattle('wake',[wing,wing]);
for(const u of fleet.units){u.x=210;u.y=290+u.s*62}
for(const k of ['sonarNet','depthRun','torpRun','deckGuns','chaff','patrolJet','raidJet','flak']){
 assert.ok(fleet.command(0,k),k);assert.equal(fleet.command(0,k),false);
}
fleet.run();assert.ok(fleet.out);console.log('Fleet battle passed',fleet.time);
