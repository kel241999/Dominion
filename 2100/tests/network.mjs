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
const s=U.sim=D.newGame({me:0,seed:'Aurora',mode:'lead',shape:-2});
U.vn=0;U.live=true;
const bots=s.live().filter(n=>n.leader.robot);
assert(bots.length>0);
for(const n of bots){
 assert(D.GOV[n.gov].demo&&n.elog.length);
 assert(n.elog.at(-1).pm===n.pm);
 assert(s.S.pulse.ballots.some(v=>v.n===n.i&&v.won&&v.name===n.leader.nm));
 assert.match(D.face(n.leader.nm),/AI robot/);
 assert(Number.isFinite(n.leader.t.cau))
}
assert.equal(s.me.leader.robot,undefined);
assert.match(U.PN.news_councilAI(),/Elected/);
assert(s.pulseWrite('<b>Campaign only</b>'));
const p=s.S.pulse.posts[0];assert(s.pulseWrite('reply',p.id));
assert.match(U.PN.news_pulse(),/&lt;b&gt;Campaign/);
s.step();assert(p.likes>0&&p.replies.length===2);
const copy=D.revive(JSON.stringify(s.save()));
assert.equal(copy.S.pulse.posts.find(x=>x.id===p.id).text,p.text);
const prior=JSON.parse(JSON.stringify(s.save()));delete prior.pulse;
const before=prior.N.map(n=>n.leader.nm);
const older=D.revive(JSON.stringify(prior));assert.equal(older.S.N.map(n=>n.leader.nm).join(),before.join());
const n=bots[0],party=n.parties[n.pm];
const normal=s.voteFactor(n,party);n.nationalAI=false;
assert(s.voteFactor(n,party)<normal);
for(const q of n.parties)q.sup=q===party?.001:.9;
s.election(n,'test');assert(!n.leader.robot);assert(!s.S.pulse.ballots[0].won);
console.log('Mandates, defeat, portraits, simulated network, persistence and migration passed');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]??noop});
el.getContext=()=>ctx;
D.packIce(ctx,s.G);D.snowfield(ctx,s.G);
const scene=new D.Landscape(s.G);
for(const c of s.G.land.filter(c=>c.y<=D.iceLine(s.G))){
 const t=scene.region(c,s.S.R[c.r],false,s.S);assert(t.land)
}
U.menu();assert.match(U.sheet.f().b,/skyMap:galaxy/);assert.match(U.sheet.f().b,/systems/);
U.ACT.systems();assert.match(U.sheet.f().b,/Save slots/);
for(const mode of ['cosmos','moon','galaxy']){
 U.ACT.skyMap(mode);assert.match(U.sheet.f().b,new RegExp('data-survey="'+mode+'"'));
 const nodes={};
 const canvas={getContext:()=>ctx,addEventListener:noop,parentNode:{querySelector:q=>nodes[q]??={dataset:{}}}};
 D.renderSurvey(canvas,mode,s);
 nodes['[data-scale="up"]'].onclick();assert.equal(nodes['.skyZoom'].textContent,'1.4×');
 nodes.select.onchange({target:{value:'2'}});assert(nodes['.skyReadout'].innerHTML.length>25)
}
console.log('Polar terrain, settings, galaxy, solar and Moon chart controls passed');
