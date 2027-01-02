/* Invasions from the sea, in battle and in the campaign. Run: node tests/sea2030.mjs [page.html] */
import assert from 'node:assert/strict';
import {load,side,run,play} from './page2030.mjs';
const D=load(),hyp=Math.hypot;
const A=['inf','inf','marine','seal','arm','ifv','rec','med','art','helo'],Z=['inf','inf','arm','def','rec','inf','rpg'];
const mk=(seed,s,o={})=>new D.Battle({seed,type:o.ty||(s?'city':'conq'),terr:o.terr||'plains',me:o.me??0,hard:1,odds:.5,p0:20,sky:'clear',landing:{s,town:!!o.town,dd:o.dd||(s?[0,1]:[1,0]),gb:o.gb||(s?[1,2]:[2,1])},sides:[side('a',s?Z:A),side('b',s?A:Z)]});
const wet=(b,u)=>b.g[Math.floor(u.y/20)*26+Math.floor(u.x/20)]===3;
const first=(b,t,x,y,R=120)=>{for(let i=0;i<300;i++){const a=i*2.4,d=Math.sqrt(i/300)*R,u=b.deploy(t,x+Math.cos(a)*d,y+Math.sin(a)*d,0);if(typeof u==='object')return u}return null};

{/* whoever invades starts on the water */
  const b=mk('a',0);assert.equal(b.posts.length,3,'beach, town, headquarters');const sh=b.sea.shore;assert.equal(typeof b.canPlace('inf',260,sh(260)-60,0),'string');assert.notEqual(b.canPlace('inf',260,sh(260)-60,0),'','nobody starts on land');assert.notEqual(b.canPlace('inf',260,sh(260)+40,0),'','nor right at the beach');
  const want={inf:'craft',marine:'amtrac',seal:'rib',arm:'hover',ifv:'amtrac',art:'hover'},L=[];b.supply[0]=3000;for(const t of Object.keys(want)){const u=first(b,t,260,700,230);assert(u,'room for '+t);assert(wet(b,u),t+' is on the water');assert.equal(u.boat?.k,want[t],t+' rides in '+want[t]);L.push(u)}
  const h=first(b,'helo',260,700,230);assert(h&&!h.boat,'aircraft need no boat');const g=first(b,'gunboat',260,700,230),d=first(b,'destroyer',260,760,230);assert(g&&d,'warships');assert.notEqual(b.canPlace('destroyer',260,sh(260)+30,0),'','a destroyer needs depth');
  for(const w of b.works.filter(w=>w.k==='coast'))w.cd=1e9;b.start();b.order(0,'adv');run(b,1.5);assert(L.every(u=>u.boat||u.hp<=0),'still at sea after a second and a half');let t=0;while(t++<60*30&&L.some(u=>u.hp>0&&(u.boat||u.swim)))b.step(1/30);assert(t/30>3.5,'the crossing takes its time: '+(t/30).toFixed(1));
  const ashore=L.filter(u=>u.hp>0);assert(ashore.length>=3,'most get there');for(const u of ashore){assert(!u.boat);assert.notEqual(u.k,'swim',u.t+' is no boat on land')}assert(b.stats[0].landed>=3);
  run(b,20);for(const u of b.units)if(u.hp>0&&['gunboat','destroyer'].includes(u.t))assert(wet(b,u),u.t+' stays on the water')
}
{/* boats sink, men swim, tanks do not */
  const b=mk('sink',0);b.supply[0]=3000;const m=first(b,'inf',200,720,160),t=first(b,'arm',320,720,160);b.start();run(b,.5);b.hurt(m,400,1,null);assert(m.hp>0&&!m.boat&&m.swim,'swimming');const v=m.sp;b.hurt(t,700,1,null);assert(t.hp<=0,'the tank goes down with its hovercraft');run(b,40);assert(m.hp<=0||!m.swim,'they reach the beach or drown trying');if(m.hp>0)assert(m.sp>v*1.5,'and walk at their own speed again');assert(b.stats[0].boats>=1);
}
{/* coastal guns hit what floats and nothing else, naval guns need a destroyer */
  const b=mk('guns',0);b.supply[0]=3000;const u=first(b,'inf',260,690,200);b.start();const w=b.works.filter(w=>w.k==='coast');assert(w.length>=2&&w.every(w=>w.s===1));b.emit=((f)=>function(k,q){if(k==='cannon'&&q.coast)b.shots=(b.shots||0)+1;return f.call(this,k,q)})(b.emit);run(b,8);assert(b.shots>0,'the guns fire');
  assert.match(D.weaponLock(b,'naval'),/destroyer/i);const d=first(b,'destroyer',260,760,230);assert(d);assert.equal(D.weaponLock(b,'naval'),'');b.cd.strike=0;const t=w[0],hp=t.hp;assert(b.ability('naval',t.a.x,t.a.y,0));run(b,6);assert(t.hp<hp,'shells from the sea reach the gun');
}
{/* the other way round: they come out of the sea */
  const b=mk('def',1);b.start();let boats=0,land=0;const seen=new Set();for(let i=0;i<30*90&&b.phase==='fight';i++){b.step(1/30);for(const u of b.units)if(u.s===1&&!seen.has(u.id)){seen.add(u.id);if(u.boat)boats++}}assert(boats>=5,'they arrive in boats: '+boats);assert(b.stats[1].landed>0,'and some get ashore');assert(D.btOf(b).n==='Beach defense');assert(D.btOf(mk('x',0)).n==='Sea invasion');
}
{/* whole battles end, for every type, terrain and town */
  let n=0;const wins=[0,0];for(const[ty,s]of[['conq',0],['city',1],['fort',1]])for(let i=0;i<8;i++){const b=mk('whole'+ty+i,s,{ty,me:-1,town:i%2===0,terr:Object.keys(D.TERR)[i%8]});play(b,520);assert.equal(b.phase,'end',ty+i);assert(b.out&&b.out.fleet.length===2);wins[s?1-b.win:b.win]++;n++}assert(wins[0]>2&&wins[1]>2,'both sides win some: '+wins);
}
/* ---------- the campaign ---------- */
let tried=0,beach=0;
for(let w=0;w<8;w++){
  const s=D.newGame({seed:'cross'+w,me:0,office:'head'});s.drain();const me=s.me;if(!s.coastal(me.i))continue;const E=s.S.N.find(n=>n.i!==me.i&&n.alive&&s.coastal(n.i)&&!s.P(me.i,n.i).al);if(!E)continue;s.declare(E.i,me.i,['a test'],null);assert(s.war(me.i,E.i));
  const shore=s.S.R.filter(x=>x.ctrl===E.i&&s.G.land[x.id].coast&&x.id!==E.cap),port=s.S.R.find(x=>x.ctrl===me.i&&s.G.land[x.id].coast),inland=s.S.R.find(x=>!s.G.land[x.id].coast&&x.ctrl===E.i),a=s.S.armies.find(a=>a.n===me.i&&a.u.length&&!a.f&&D.corps(a)!=='guard');if(!shore.length||!port||!a)continue;
  a.r=port.id;a.mv=null;a.cd=0;const to=shore[shore.length-1].id;if(inland)assert.match(s.landLock(a,inland.id),/no coast/);const navy=me.navy,esc=me.escorts;me.navy=0;me.escorts=0;assert.match(s.landLock(a,to),/warships/);assert.equal(s.sendSea([a.id],to),false);me.navy=navy;me.escorts=esc;if(s.landLock(a,to))continue;
  assert(s.sendSea([a.id],to));assert.equal(a.mv.cv,'sea');assert(!s.cvPassengers(me,{id:1}).length,'no carrier is taken');tried++;let f=null;for(let d=0;d<70&&!f;d++){s.step();for(const e of s.drain())if(e.t==='battle'&&e.x.A.includes(a.id))f=e.x}
  assert(f,'every landing is a battle');assert(D.overSea(s,f));const b=D.battleFrom(s,f,'A');assert(b.sea&&b.sea.s===0&&b.ty==='conq'&&b.terra.k==='landing');beach++;
  const ships=me.navy;s.fleetLost(f,'A',{fleet:[{destroyer:1},{}]});assert(Math.abs(me.navy-(ships-1))<1e-9,'a ship lost in battle is gone');
  s.settle(f,{win:false,hp:{},xp:{}});if(a.u.length)assert.equal(a.r,port.id,'beaten, they sail home');assert.equal(a.sf,undefined);
  const J=JSON.stringify(s.S);assert(!/"undefined"|NaN/.test(J));
}
assert(tried>=4&&beach===tried,`landings ${tried}`);
{/* they come for you too, not too often, and only with ships */
  let warn=0,worlds=0,own=0;for(let w=0;w<5;w++){const s=D.newGame({seed:'raid'+w,me:0,office:'head'});s.drain();const me=s.me,E=s.S.N.find(n=>n.i!==me.i&&n.alive&&s.coastal(n.i)&&!s.P(me.i,n.i).al);if(!s.coastal(me.i)||!E)continue;worlds++;s.declare(E.i,me.i,['a test'],null);me.navy=1;me.escorts=0;E.navy=14;let last=-999;for(let d=0;d<720&&s.war(me.i,E.i);d++){s.step();for(const e of s.drain()){if(e.t==='toast'&&/landing force is heading/.test(e.x)){warn++;assert(s.S.day-last>=140,'room to breathe');last=s.S.day}if(e.t==='battle'&&s.S.fights.includes(e.x)){const g=e.x;if(D.overSea(s,g)&&!g.A.some(i=>s.army(i)?.n===me.i)){own++;assert.equal(D.battleFrom(s,g,'B').sea.s,1)}s.auto(g)}}}}
  assert(warn>=2,'fleets do come: '+warn+' in '+worlds+' worlds');assert(own>=1,'and end on the beach '+own);
}
{/* an old save without any of this loads and runs */
  const s=D.newGame({seed:'old',me:0});for(const a of s.S.armies)delete a.sf;for(const n of s.S.N)delete n.ls;const t=D.Sim.load?D.Sim.load(JSON.parse(JSON.stringify(s.S))):s;for(let i=0;i<60;i++)t.step();assert(t.S.day>=60);
}
console.log('sea: boats, ships, guns, landings in the campaign pass');
