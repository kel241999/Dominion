import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={Path2D:class{moveTo(){}lineTo(){}addPath(){}quadraticCurveTo(){}closePath(){}},confirm:()=>false,console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D,source}=load('../index.html'),U=D.ui;D.audio.play=noop;
U.live=true;U.vn=0;
U.open=f=>{U.sheet={f}};U.reSheet=U.hud=U.panel=U.toast=U.autosave=noop;
const make=()=>U.sim=D.newGame({seed:'Chain',shape:14,me:0,mode:'lead'});
const save=s=>D.revive(JSON.stringify(s.save()));
{
 const s=make(),S=s.S;
 const w={id:72,nm:'Test',A:[0,2],B:[1],goal:s.n(1).cap,why:['Test'],days:0,cas:{},ws:0};
 S.wars.push(w);s.classifyWar(w);assert(w.regional);
 for(let i=3;i<9;i++){s.join(w,i,i%2?'A':'B');assert(!w.world)}
 w.A.push(1);s.classifyWar(w);assert(!w.world);w.A.pop();
 const civil={...w,A:[...w.A,9],civil:true};s.classifyWar(civil);assert(!civil.world);
 s.join(w,9,'B');assert.equal(w.world,true);assert.equal(S.worldCount,1);
 s.join(w,10,'A');s.classifyWar(w);assert.equal(S.worldCount,1);
 assert(S.news.some(e=>e.b[0]?.startsWith('10 countries have entered')));
 assert.match(U.PN.mil_wars(),/10 or more/);
 const legacy={...w,A:[0,2,4],B:[1,3,5]};S.wars=[legacy];assert(save(s).S.wars[0].world);
 assert.doesNotMatch(source,/Six make a world war|Six participants start a world war/);
 console.log('Coalitions at 3, 6, 9, 10 and 11, duplicate IDs, civil war and legacy treaty status passed')
}
{
 const s=make(),a=s.me;
 assert(!s.buildOrbiter(a,'craft'));a.branches={...a.branches,space:true};
 assert(!s.buildOrbiter(a,'bot'));a.nationalAI=true;
 a.ec.tre=100;a.hz.stock.chips=10;a.hz.stock.metal=10;
 assert(!s.buildOrbiter(a,'__proto__'));s.S.me.office='opposition';assert(!s.buildOrbiter(a,'craft'));s.S.me.office='head';
 U.ACT.orbitFleet();assert.match(U.sheet.f().b,/Guard bots/);
 assert(!/NaN|undefined/.test(U.sheet.f().b));
 for(const [k,d] of Object.entries(D.orbitTypes)){
  const before=a.ec.tre,metal=a.hz.stock.metal;
  assert(s.buildOrbiter(a,k));assert(!s.buildOrbiter(a,k));
  assert.equal(a.ec.tre,before-d.cost);assert.equal(a.hz.stock.metal,metal-d.metal);
  const c=save(s);assert.equal(c.me.space.yard.k,k);
  s.S.day+=d.days-1;s.orbitLaunches();assert(a.space.yard);
  s.S.day++;a.nationalAI=false;s.orbitLaunches();assert(a.space.yard);
  a.nationalAI=true;s.orbitLaunches();assert.equal(a.space.fleet[k],1);assert(!a.space.yard)
 }
 assert(Math.abs(s.books(a,k=>a.laws[k].e).xb.space-.22)<1e-6);
 const b=s.n(1);b.branches={...b.branches,space:true};b.nationalAI=true;b.neu=a.neu=0;
 s.P(0,1).al=0;Object.assign(s.space(b),{war:1,surv:1,fleet:{drone:2,bot:1,craft:0}});
 assert(!s.fightOrbit(a,b,'fleet'));assert(!s.fightOrbit(a,a,'fleet'));
 const w={id:47,nm:'Test',A:[0],B:[1],goal:b.cap,days:0,ws:0,cas:{},cf:350};
 s.S.wars.push(w);assert(!s.fightOrbit(a,b,'war'));w.cf=0;
 const twin=save(s),r=s.fightOrbit(a,b,'fleet');assert(r);assert(r.rounds.length>0&&r.rounds.length<=3);
 assert.deepEqual(r,twin.fightOrbit(twin.me,twin.n(1),'fleet'));
 assert(!s.fightOrbit(a,b,'surv'));assert.deepEqual(save(s).me.space.encounters[0],r);
 U.ACT.orbitReport(0);assert.match(U.sheet.f().b,/orbitReplay/);
 D.display.reduced=true;assert.doesNotMatch(U.sheet.f().b,/<animate|<set /);D.display.reduced=false;
 b.space.fleet={drone:0,bot:0,craft:0};a.space.fleet={drone:5,bot:4,craft:3};
 for(const goal of ['war','surv']){
  for(let i=0;i<15&&b.space[goal];i++){
   s.S.day+=30;U.ACT.orbitReview(['1',goal]);assert.match(U.sheet.f().f,/orbitFight/);
   U.ACT.orbitFight(['1',goal])
  }
  assert.equal(b.space[goal],0);assert(!s.fightOrbit(a,b,goal))
 }
 assert.equal(s.spaceSupport(b),0);assert.equal(s.spaceIntel(b),0);
 s.S.wars=[];s.S.day+=60;assert(!s.fightOrbit(a,b,'fleet'));
 console.log('Space Force budgets, launch schedule, AI outage, deterministic combat, ceasefire, reports and satellite losses passed')
}
{
 const s=make(),n=s.me,b=s.n(1);
 for(const x of [n,b]){x.neu=0;x.nationalAI=true;x.branches={...x.branches,space:true};x.ec.tre=100;x.hz.stock.chips=x.hz.stock.metal=50}
 s.space(n).war=2;s.P(0,1).al=0;
 s.S.wars.push({id:15,nm:'Test',A:[0],B:[1],goal:b.cap,days:1,ws:0,cas:{}});
 for(let i=0;i<30&&!n.space.encounters;i++){s.S.day+=30;s.spaceMonth()}
 assert(b.space.fleet);assert(n.space.encounters?.length);
 console.log('AI built an orbital fleet and engaged an opponent')
}
{
 const s=make(),n=s.me;n.nationalAI=true;n.branches={...n.branches,space:true};
 n.ec.tre=100;n.hz.stock.chips=n.hz.stock.metal=10;
 assert(s.buildOrbiter(n,'drone'));n.space.yard.due=s.S.day+1;
 s.step();assert.equal(n.space.fleet.drone,1);
 assert(!U.PN.news_pulse().includes('class="pTags"'));
 assert(s.pulseWrite('Testing <free posts>'));U.ACT.pulseFeed('mine');
 assert.match(U.PN.news_pulse(),/Testing &lt;free posts&gt;/);
 U.ACT.pulseFeed('follow');assert.match(U.PN.news_pulse(),/Find countries to follow/);
 console.log('Daily launch and Pulse navigation passed')
}
{
 const s=make(),m={G:s.G,S:s.S,lens:'sat',riv:[],p2:[]},state={};
 const run=()=>D.inkMap(m,state,{detail:true,cold:0});
 const finish=it=>{for(const _ of it){}};
 for(const x of s.S.R)x.inf=4;
 finish(run());const old=state.ink;
 for(const x of s.S.R)x.inf=0;
 const canceled=run();assert(!canceled.next().done);canceled.return();assert.equal(state.ink,old);
 const gen=run();let frames=0;
 for(const _ of gen){frames++;assert.equal(state.ink,old)}
 assert(frames>1);assert.notEqual(state.ink.c,old.c);assert.notEqual(state.ink.key,old.key);
 assert.equal(state.ink.c2,old.c2);const roads=state.ink.c;
 finish(run());assert.equal(state.ink.c,roads);
 console.log('Canceled, pending, complete and unchanged road layers passed')
}
{
 function scene(wet,still){
  const s={v:{still},at:()=>0,soil:[110,99,90],wx:.1,wz:.2,b:{terra:{wet:()=>wet?2:-3}},time:1,shake:noop};
  return Object.assign(Object.create(D.Fx3.prototype),{s,marks:{put:noop},pool:[],L:[],max:1300,lights:[],chunks:[]})
 }
 const fx=scene(false,false);fx.boom(0,0,40,'bomb');
 assert(fx.L.some(p=>p.tex<4&&p.t<0));assert(fx.L.some(p=>p.tex>=4&&p.tex<8));
 fx.slabImpact(0,0,0,.8,.6,30,[112,112,120],true);
 assert(fx.chunks.length);for(let i=0;i<50;i++)fx.boom(0,0,40,'bomb');
 assert(fx.L.length<=fx.max&&fx.chunks.length<=90);
 for(let i=0;i<210;i++){fx.tick(1/30);assert(fx.L.every(p=>Number.isFinite(p.x+p.y+p.z)))}
 assert.equal(fx.L.length+fx.chunks.length+fx.lights.length,0);
 const water=scene(true,false);water.boom(0,0,30);assert(water.L.some(p=>p.tex===13));assert(!water.chunks.length);
 const quiet=scene(false,true);quiet.boom(0,0,40);assert.equal(quiet.L.length,1);assert(!quiet.lights.length);
 console.log('Fire, smoke, water, debris budgets, cleanup and reduced effects passed')
}
