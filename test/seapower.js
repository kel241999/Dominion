// Run with node test/seapower.js. A carrier holds a closed strait, leaves it when she is sunk or sent home, and trade feels it.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.window=global;global.document={querySelector:()=>null,createElement:()=>({style:{},getContext:()=>({})}),getElementById:()=>({}),addEventListener(){}};global.addEventListener=()=>{};global.matchMedia=()=>({matches:false,addEventListener(){}});global.innerWidth=390;global.innerHeight=844;
const raw=fs.readFileSync(require.resolve('../index.html'),'utf8');vm.runInThisContext(raw.slice(raw.indexOf('/* ==== core.js'),raw.indexOf('\nD.ui.boot();')));
const s=D.newGame({seed:'channel',shape:6,me:0}),q=s.straits()[0],a=s.n(s.shores(q)[0]);
a.navy=14;a.cv=[];s.closeStrait(a.i,q.l);assert(s.closed(q.l)&&s.cvAt(q.l)===null,'no carrier, patrol boats only');
const far=s.live().filter(b=>b.i!==a.i&&!s.pal(b.i,a.i)),pair=[far[0].i,far.find((b,i)=>i&&s.S.R)?.i],plain=s.access(...pair);
const c=s.addCarrier(a,'Dauntless');assert.equal(s.postCarrier(q.l),c);assert.equal(s.cvAt(q.l),c);assert.equal(s.cvPost(a,c),q.l);assert(!s.cvFree(a),'she cannot be in two places');
if(plain)assert(s.access(...pair)<plain,'a carrier turns back more trade');
assert(D.laneShut(s,...pair,{sea:true,lane:q.l})&&!D.laneShut(s,a.i,a.i,{sea:true,lane:q.l}));
const t=D.revive(JSON.stringify(s.save()));assert.equal(t.cvAt(q.l)?.nm,'Dauntless','she is still there after loading');
c.fix=s.S.day+90;assert.equal(s.cvAt(q.l),null,'in dry dock');delete c.fix;c.stay=true;assert.equal(s.cvAt(q.l),null,'called home');c.stay=false;a.cv=[];assert.equal(s.cvAt(q.l),null,'sunk');
s.openStrait(q.l,'quiet');assert(!s.closed(q.l));s.addCarrier(a,'Unity');s.closeStrait(a.i,q.l);assert.equal(s.cvAt(q.l).nm,'Unity','closing sends the carrier at once');
/* every channel has water in the middle, and the ships that wait are afloat */
for(const shape of [0,2,4,6,8]){const w=D.newGame({seed:'wet'+shape,shape,me:0}),on=(x,y)=>w.G.land.some(z=>D.inPoly(z.poly,x,y));for(const p of w.straits()){const k=D.passage(w.G,p);assert(k.u1>k.u0&&Number.isFinite(k.span));for(const o of k.wait)assert(!on(o.x,o.y))}
 const v=D.assets(w.S,w.G,w);for(const r in v)assert(w.S.R[r]&&v[r].length)}
/* ten years with straits and carriers in play */
const y=D.newGame({seed:'channel-years',shape:6,me:0});y.S.me.auto=1;for(const n of y.live())if(y.coastal(n.i)&&n.i%2)y.addCarrier(n,'Test '+n.i);let held=0;for(let i=0;i<3600;i++){y.step();y.drain();while(y.S.dec.length)y.decide(0);for(const l in y.S.st||{})if(y.cvAt(+l))held++}
console.log('Carrier in the channel, saves, dry dock, trade, open water and ten years passed. Days with a carrier across a strait: '+held);
process.exit(0);
