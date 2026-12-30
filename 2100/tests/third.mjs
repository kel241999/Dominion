// The third look of 2100: its army, its cities, its map and its network, checked against the rules they must not change.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
// 2030 has houses of its own by now: the shared ones are the ones to compare with.
const {D,source}=load('../index.html'),old=load('../../index.html').D,K=D.K3,O={...old.K3,H:{...old.K3.H,...old.H2030.was}},U=D.ui;D.audio.play=noop;
const tris=f=>{const b=new D.G3.MB();f(b);assert(b.i.length>0,'empty mesh');for(const v of b.v)for(let i=0;i<7;i++)assert(Number.isFinite(v[i]),'bad vertex');return b.i.length/3};
// Every machine: solid, light enough for a phone, and its muzzle where the rules expect it.
let sum=0;
for(const t in K.V){const v=K.V[t],o=O.V[t];for(const p of['b','h','h2','leg','rotor'])if(v[p]){const n=tris(v[p]);assert(n<2200,t+' is too heavy: '+n);sum+=n}for(const q of['hx','hy','mz','my'])if(o?.[q]!==undefined&&v[q]!==undefined)assert(Math.abs(v[q]-o[q])<=2.6,t+'.'+q+' moved '+o[q]+' to '+v[q])}
for(const k of['rifle','special','medic','rocket','sniper','crew','fbi','cia'])for(const lo of[true,false])assert(tris(K.man(k,lo))<1300);
for(const k of['rocket','cruise','bomb','shell','fpv','nova','titan','stretcher','hall','keep','post','navalGun','patrolDrone'])tris(K[k]);
// Every building stands on the same ground and offers the same roof as the one it replaces.
for(const k in O.H){assert.equal(K.H[k].length,O.H[k].length,k+' variants');K.H[k].forEach((b,i)=>{const o=O.H[k][i];tris(b.f);assert.equal(b.w,o.w,k+' width');assert.equal(b.d,o.d,k+' depth');assert.equal(b.top??0,o.top??0,k+' roof');assert.equal(b.fl??0,o.fl??0,k+' floors')})}
for(const b of K.H.mega)tris(b.f);for(const k in K.P)tris(K.P[k]);for(const k in K.B)tris(K.B[k].f);
for(const k in D.SEAKIT){tris(D.SEAKIT[k].b);for(const q of['L','B','T'])assert.equal(D.SEAKIT[k][q],old.SEAKIT[k][q])}
console.log('Army, cities and fleet: '+Math.round(sum)+' triangles across all vehicles, sockets and roofs unchanged');
// The map: every province gets a city, and picking still finds the ground.
const s=U.sim=D.newGame({me:0,seed:'Third',mode:'lead',shape:-2});U.vn=0;U.live=true;
const land=new D.Landscape(s.G);let peak=0;for(const c of s.G.land){const x=s.S.R[c.r],t=land.region(c,x,s.S.N[x.owner].cap===c.r,s.S);assert(t.city.data.length>0);for(let i=0;i<t.city.data.length;i+=7){assert(Number.isFinite(t.city.data[i+2]));peak=Math.max(peak,t.city.data[i+2]);assert([0,1,2,3,4].includes(t.city.data[i+6]))}assert(t.city.data.length/21<9000)}
assert(peak>12&&peak<60);for(const t of['arm','jug','art','ifv','rec','trk','sup','battery','mortar','def','walker','air','helo','jet','bomber','scout','swarm','inf','med','rpg','fbi','ship','cargo'])assert(D.forces.model(t,['#77aacc','#334455']).base.data.length>0,t);
console.log('Campaign map: '+s.G.land.length+' cities, tallest '+peak.toFixed(0)+', every unit has a map model');
// The network: no wire, no papers. Everything is a post.
assert(!/The Meridian Wire'|The papers call you|biggest paper|the Wire ranks/.test(source.slice(source.indexOf('news_wire=function')+9e3).replace(/story\(id\)\{.{0,900}/,'')));
const run=n=>{for(let i=0;i<n;i++){s.step();s.drain();for(let j=0;j<9&&s.S.dec.length;j++){const d=s.S.dec[0],r=D.DEC[d.k]||D.EV[d.k];s.decide(Math.max(0,r.o.findIndex(o=>!o[3]||o[3](s,s.me,d))))}}};
run(40);const feed=D.feed2100(s);assert(feed.length>5);assert(feed.some(p=>p.e)&&feed.some(p=>p.row?.kind==='citizen'));
const html=U.PN.news_pulse();assert.match(html,/pMoves/);assert.match(html,/followers/);assert.match(html,/pPost/);assert(!/undefined|NaN/.test(html),'broken text in the feed');
assert(D.trends2100(s).every(t=>/^#\w+$/.test(t.tag)));assert(!/undefined|NaN/.test(U.PN.news_trends()));
U.ACT.story(s.S.news[0].id);const th=U.sheet?.f();if(th){assert.equal(th.t,'Pulse');assert(!/undefined|NaN/.test(th.b))}
// A post costs influence, does something, and then the account needs a rest.
const me=s.S.me;me.pc=50;s.S.pulse.next=0;const youth=s.me.blocs.youth.s,r=s.pulsePost('rally');assert(r&&me.pc===46);assert.notEqual(s.me.blocs.youth.s,youth);assert.equal(s.pulsePost('rally'),null);assert(s.pulseWait()>0);
s.S.pulse.next=0;const rel=s.live().map(n=>s.O(n.i,0)).reduce((a,b)=>a+b);assert(s.pulsePost('call'));assert(s.live().map(n=>s.O(n.i,0)).reduce((a,b)=>a+b)<rel);
// A lie appears, survives a save, and can be answered in two ways or left to burn.
s.S.pulse.rumor=null;s.S.pulse.lie=0;run(1);assert(s.S.pulse.rumor);const back=D.revive(JSON.stringify(s.save()));assert.deepEqual(JSON.parse(JSON.stringify(back.S.pulse.rumor)),JSON.parse(JSON.stringify(s.S.pulse.rumor)));
me.pc=50;assert.equal(s.answerRumor('proof').k,'proof');assert.equal(s.S.pulse.rumor,null);assert.equal(me.pc,44);
s.S.pulse.lie=0;run(1);s.me.nationalAI=true;s.me.ec.tre=50;const cash=s.me.ec.tre;assert(s.answerRumor('trace'));assert(s.me.ec.tre<cash);
s.S.pulse.lie=0;run(1);const end=s.S.pulse.rumor.end;run(end-s.S.day+1);assert(!s.S.pulse.rumor||s.S.pulse.rumor.end>end);assert(s.S.pulse.posts.length<=80);
console.log('Pulse: feed, trends, threads, your own posts and rumors passed');
