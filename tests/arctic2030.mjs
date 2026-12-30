import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D,source}=load('../index.html'),K=D.K3,U=D.ui;D.audio.play=noop;
const mesh=new D.G3.MB();K.glacier(mesh);assert(mesh.pack().n>0);
const game=shape=>D.newGame({me:0,seed:'Northlight',shape,mode:'lead'});
const s=U.sim=game(-2),G=s.G,n=s.me;
U.vn=n.i;U.live=true;
for(const sim of [s,game(5),game(1)]){
 const world=sim.G,north=D.iceLine(world),routes=sim.polarRoutes();
 assert(world.land.filter(c=>c.y<=north).length>=world.land.length*.18);
 assert(routes.length>0&&routes.length<=3);
 for(const {anchor,z} of routes){
  assert(anchor.y<=north&&!anchor.land&&z.shore.length);
  assert.equal(D.zoneAt(world,anchor.x,anchor.y),z)
 }
 console.log(sim.G.shape,world.land.length,'regions',routes.length,'Arctic corridors')
}
for(const day of [0,180,270])D.packIce(g2,G,day);
const near=G.land.find(c=>c.y<=D.iceLine(G)),far=G.land.find(c=>c.y>D.iceLine(G));
const rival=s.live().find(b=>b!==n);
const armies=i=>s.S.armies.filter(a=>a.n===i).slice(0,1).map(a=>a.id);
const battle=c=>D.battleFrom(s,{id:37,r:c.r,an:n.i,bn:rival.i,ty:'field',A:armies(n.i),B:armies(rival.i)},'A',false);
const b=battle(near);
assert.equal(b.sky,'snow');assert.equal(b.c.terr,'tundra');assert(b.c.arctic);
const south=battle(far);assert(!south.c.arctic);assert.equal(south.c.terr,far.terr);
const unit={k:'foot',sp:8,t:'inf',x:80,y:220,s:0};
b.t=29;const normal=b.spd(unit);
b.t=30;assert(normal>0);assert(Math.abs(b.spd(unit)/normal-.78)<1e-6);
assert.equal(b.spd({...unit,k:'air'}),8);
assert.equal(b.spd({...unit,t:'walker'}),normal);
b.t=40;assert.equal(b.spd(unit),normal);
assert.match(U.PN.mil_arctic(),/Pack ice/);
const {z,resource}=s.polarRoutes()[0];
s.S.seaZ={[z.nm]:{by:n.i,d:1}};
const cash=n.ec.tre,stock=n.hz.stock[resource];
s.S.day=150;s.arcticFreight();assert.equal(n.ec.tre,cash);
s.S.day=180;s.arcticFreight();s.arcticFreight();
assert.match(U.PN.mil_arctic(),/Summer passage/);
assert.equal(n.hz.stock[resource],stock+1);assert.equal(n.ec.tre,cash+.5);
const copy=D.revive(JSON.stringify(s.save()));copy.arcticFreight();
assert.equal(copy.me.hz.stock[resource],stock+1);
assert.equal(copy.polarRoutes()[0].z.nm,z.nm);
s.S.seaZ[z.nm].con=rival.i;s.S.day=210;s.arcticFreight();assert.equal(n.ec.tre,cash+.5);
delete s.S.seaZ[z.nm].con;s.S.day=240;s.arcticFreight();
s.S.day=270;s.arcticFreight();assert.equal(n.ec.tre,cash+1);
assert.equal(n.hz.stock[resource],stock+2);
assert(!D.arcticOpen(539));assert(D.arcticOpen(540));
console.log('Snow combat, seasonal freight, disputed waters and save restoration passed');
U.qk={seed:'Ice station',ty:'city',terr:'arctic',a:{inf:2,arm:1,med:1},d:1};
const quick=U.qBattle();
assert.equal(quick.sky,'snow');assert.equal(quick.terra.tr,'tundra');assert(quick.c.arctic);
quick.start();for(let i=0;i<1050;i++)quick.step(1/30);
const last=D.standBattle('ice','arctic',D.NCOL[0],D.NCOL[1],'A','B');
assert.equal(last.sky,'snow');assert(last.c.arctic);
console.log('Arctic Quick Battle and Last Stand passed');
// Start just before July on a pre-Arctic campaign and let the normal monthly hooks run.
const old=game(5);old.S.day=179;
const july=D.revive(JSON.stringify(old.save()));
const lane=july.polarRoutes()[0];
const owner=july.n(july.S.R[lane.z.shore[0]].ctrl);
july.patrolAI=()=>{};
owner.navy=5;assert(july.setPatrol(owner,lane.z,2));
july.step();
assert.equal(july.S.arcticPaid,180);
assert.equal(july.zoneHeld(lane.z)?.by,owner.i);
assert(july.S.news.some(e=>e.h.includes('Summer shipping')));
console.log('July settlement via the normal campaign clock passed');
// A patrol sheet may be opened from a panel. Its map action must dismiss both.
const m=U.map=new D.WorldCamera();
Object.assign(m,{G,sim:s,w:393,h:760,bb:[0,0,G.W,G.H],lens:'pol'});
m.angles(0,0);m.fit(true);
U.tab='mil';U.sub.mil='arctic';U.open=f=>U.sheet={f};U.hud=noop;U.settle=noop;U.fl=()=>'';
D.display.reduced=true;
for(const {z,anchor} of s.polarRoutes()){
 U.tab='mil';U.ACT.seaZone(String(z.i));
 assert(U.sheet.f().b.includes('data-a="locateSea:'+z.i+'"'));
 U.ACT.locateSea(String(z.i));
 assert.equal(U.tab,'world');assert.equal(U.sheet,null);assert.equal(m.lens,'sea');
 assert.equal(m.c.x,anchor.x);assert.equal(m.c.y,anchor.y);
 D.drawArcticRoutes(m,g2);
 const target=m.iceHits.find(q=>q.zone===z.i);
 if(target){
  U.tap('region',0,target.x,target.y+(target.width?25:0));
  assert.equal(U.sheet.f().t,z.nm);U.shut()
 }
}
U.ACT.locateSea('-1');assert.equal(m.lens,'sea');assert.equal(m.c.z,m.zf);
console.log('Patrol sheet, map focus and Arctic marker navigation passed');
