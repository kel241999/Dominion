import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D,source}=load('../index.html'),K=D.K3,U=D.ui;D.audio.play=noop;
const tris=f=>{const b=new D.G3.MB();f(b);assert(b.i.length>0,'empty mesh');for(const v of b.v)for(let i=0;i<7;i++)assert(Number.isFinite(v[i]),'bad vertex');return b.i.length/3};
let sum=0;
for(const t in K.V){const v=K.V[t];for(const p of['b','h','h2','leg','rotor'])if(v[p]){const n=tris(v[p]);assert(n<(t==='destroyer'?2600:2200),t+' is too heavy: '+n);sum+=n}}
for(const k of['rifle','special','medic','rocket','sniper','crew','fbi','cia'])for(const lo of[true,false])assert(tris(K.man(k,lo))<1300);
for(const b of Object.values(K.H).flat())tris(b.f);for(const k in K.P)tris(K.P[k]);for(const k in K.B)tris(K.B[k].f);
for(const k in D.SEAKIT)tris(D.SEAKIT[k].b);
const s=U.sim=D.newGame({me:0,seed:'Third',mode:'lead',shape:-2});U.vn=0;U.live=true;
const run=n=>{for(let i=0;i<n;i++){s.step();s.drain();for(let j=0;j<9&&s.S.dec.length;j++){const d=s.S.dec[0],r=D.DEC[d.k]||D.EV[d.k];s.decide(Math.max(0,r.o.findIndex(o=>!o[3]||o[3](s,s.me,d))))}}};
run(40);const feed=D.feed2030(s);assert(feed.length>5);assert(feed.some(p=>p.e)&&feed.some(p=>p.row?.kind==='citizen'));
const html=U.PN.news_pulse();assert.match(html,/pMoves/);assert.match(html,/followers/);assert.match(html,/pPost/);assert(!/undefined|NaN/.test(html),'broken text in the feed');
assert(D.trends2030(s).every(t=>/^#\w+$/.test(t.tag)));assert(!/undefined|NaN/.test(U.PN.news_trends()));
U.ACT.pulseThread(s.S.news[0].id);const th=U.sheet?.f();if(th){assert.equal(th.t,'Pulse');assert(!/undefined|NaN/.test(th.b))}
// A post costs influence, does something, and then the account needs a rest.
const me=s.S.me;me.pc=50;s.S.pulse.next=0;const youth=s.me.blocs.youth.s,r=s.pulsePost('rally');assert(r&&me.pc===46);assert.notEqual(s.me.blocs.youth.s,youth);assert.equal(s.pulsePost('rally'),null);assert(s.pulseWait()>0);
s.S.pulse.next=0;const rel=s.live().map(n=>s.O(n.i,0)).reduce((a,b)=>a+b);assert(s.pulsePost('call'));assert(s.live().map(n=>s.O(n.i,0)).reduce((a,b)=>a+b)<rel);
// A lie appears, survives a save, and can be answered in two ways or left to burn.
s.S.pulse.rumor=null;s.S.pulse.lie=0;run(1);assert(s.S.pulse.rumor);const back=D.revive(JSON.stringify(s.save()));assert.deepEqual(JSON.parse(JSON.stringify(back.S.pulse.rumor)),JSON.parse(JSON.stringify(s.S.pulse.rumor)));
me.pc=50;assert.equal(s.answerRumor('proof').k,'proof');assert.equal(s.S.pulse.rumor,null);assert.equal(me.pc,44);
s.S.pulse.lie=0;run(1);s.me.nationalAI=true;s.me.ec.tre=50;const cash=s.me.ec.tre;assert(s.answerRumor('trace'));assert(s.me.ec.tre<cash);
s.S.pulse.lie=0;run(1);const end=s.S.pulse.rumor.end;run(end-s.S.day+1);assert(!s.S.pulse.rumor||s.S.pulse.rumor.end>end);assert(s.S.pulse.posts.length<=80);
console.log('Pulse: feed, trends, threads, your own posts and rumors passed');
assert(U.PN.news_wire().length);
assert(s.pulseWrite('<script>'));
const p=s.S.pulse.posts[0];
assert(s.pulseWrite('Reply',p.id));
assert.match(U.PN.news_pulse(),/&lt;script&gt;/);
const restored=D.revive(JSON.stringify(s.save()));
assert.equal(restored.S.pulse.posts[0].replies[0],s.me.name+'  Reply');
U.panel=U.autosave=noop;
U.ACT.pulseFollow('1');assert(s.S.pulse.follow.includes(1));
U.ACT.pulseHeart(String(p.id));assert(p.liked);
assert(D.feed2030(s,'follow').every(row=>row.n===1));
assert.equal(U.sub.news,'pulse');
const scene=new D.Landscape(s.G);
for(const c of s.G.land){
 const region=s.S.R[c.r],cap=c.r===s.S.N[region.owner].cap;
 const t=scene.region(c,region,cap,s.S);
 const far=D.skyline2030(t,c,region,cap);
 assert(far.data.length<=t.city.data.length);
 assert(far.data.every(Number.isFinite))
}
delete s.S.pulse;
const legacy=D.revive(JSON.stringify(s.save()));
assert(legacy.pulseWrite('First post'));
assert.equal(legacy.S.pulse.posts.filter(p=>p.kind==='mine').length,1);
assert(legacy.S.pulse.posts.some(p=>p.kind==='citizen'));
console.log('Legacy saves, follow, likes and city meshes passed');
{
 const sim=U.sim=D.newGame({me:0,seed:'Crew',mode:'lead',shape:5}),n=sim.me;
 U.vn=n.i;U.live=true;n.ec.tre=100;
 assert(!sim.flyCrew('orbit'));assert(sim.opsOrder(n,'rocket'));
 Object.assign(n.hz.stock,{oil:4,water:3,metal:3});
 assert(sim.flyCrew('orbit'));assert(sim.flyCrew('moon'));assert(!sim.flyCrew('orbit'));
 assert.equal(n.ec.tre,84);assert.equal(n.hz.stock.water,0);
 assert.match(U.PN.mil_space(),/Lunar flyby #2/);
 sim.step();
 const saved=U.sim=D.revive(JSON.stringify(sim.save()));
 for(let i=0;i<17;i++)saved.step();
 assert.equal(saved.me.operations.agency.done,2);
 assert(saved.street().rich.some(z=>z.carrier?.trips));
 assert(saved.S.pulse.posts.some(p=>p.founder));
 assert.match(U.PN.news_pulse(),/followers/);
 console.log('Concurrent astronaut launches, resource lock, reload, returns and private flights passed')
}
