// Run with node test/war-map.js. Exercise the real map projection with a no-op canvas.
const assert=require('node:assert/strict');
const game=require('./eng')('new');
game.WorldCamera=class {};
require('../new/mapview');
const sim=game.newGame({seed:'wartest',me:-1});
const view=Object.assign(Object.create(game.MapView.prototype),{
  sim,S:sim.S,G:sim.G,c:{z:.4},w:390,h:844,t:0,screen:(x,y)=>[x*.1,y*.1]
});
const noop=()=>{};
const ctx=new Proxy({},{get:(_,k)=>k==="measureText"?()=>({width:40}):noop});
game.display={terrain:true};
game.forces={mapUnit:noop,fleets:noop};
game.ui.live=true;
game.twilight=noop;
Object.assign(view,{g:ctx,d:1,plane:noop,size:noop,chip:noop,sel:-1,
  routes:[],wv:[],puff:[],cl:[],ed:sim.G.edges.filter(e=>e.b>=0)
    .map(e=>({a:sim.G.cells[e.a].r,b:sim.G.cells[e.b].r}))});
game.sprite=()=>({z:20});
game.hasTurret=()=>false;
game.rr=noop;
game.mix=noop;
for(let i=0;i<12;i+=2)sim.declare(i,i+1,['test']);
let peak=0,frames=0;
for(let day=0;day<720;day++){
  sim.step();sim.drain();
  const fights=sim.S.fights;
  if(!fights.length)continue;
  peak=Math.max(peak,fights.length);
  for(const terrain of [true,false]){
    game.display.terrain=terrain;
    view.frame(1/30,0);
    const expected=view.ed.filter(e=>e.a>=0&&e.b>=0&&sim.S.R[e.a].ctrl!==sim.S.R[e.b].ctrl&&
      sim.war(sim.S.R[e.a].ctrl,sim.S.R[e.b].ctrl));
    if(sim.S.wars.length)assert.deepEqual(view.frontEdges,expected);
    for(const a of sim.S.armies.filter(a=>a.f&&a.u.length)){
      const f=fights.find(f=>f.id===a.f);
      if(!f)continue;
      const pin=view.tok.find(t=>t.id===a.id);
      assert.ok(pin);
      const land=sim.G.land[f.r];
      assert.equal(pin.y,land.y*.1+6*(view.far(1)?.84:1)*.8);
      assert.equal(pin.x<land.x*.1,f.A.includes(a.id));
    }
    frames++;
  }
}
assert.ok(peak>=2&&frames>0);
console.log({peak,frames});
