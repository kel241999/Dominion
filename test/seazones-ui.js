/* sea zones on screen: tap the water, send a patrol, hold the sea, blockade, fight. node test/seazones-ui.js */
const assert=require('node:assert/strict');
(async()=>{
 for(const [shape,terrain] of [[7,true],[1,true],[7,false]]){
  const t=await require('./shot')('index.html',{dir:'seas',h:850}),nm=shape+(terrain?'-3d':'-flat');
  await t.wait(300);await t.act('mode:lead');await t.wait(300);
  await t.ev(shape=>{D.ui.ngo.seed='tags'+shape;D.ui.ngo.shape=shape;D.ui.ngo.sb.shape=shape;D.ui.build()},shape);
  await t.act('pick:1');await t.wait(600);await t.act('begin');await t.wait(900);await t.act('brief');await t.wait(500);
  await t.ev(()=>{const e=document.querySelector('[data-a^="ambset:"]');if(e)e.click()});await t.wait(2600);
  await t.ev(on=>{if(D.display.terrain!==on)D.ui.ACT.dimension();D.ui.shut(true);D.ui.map.fit(true)},terrain);await t.wait(900);
  /* a real tap on open water */
  const p=await t.ev(()=>{const m=D.ui.map,s=D.ui.sim,b=m.f.getBoundingClientRect();
   for(const z of s.seas().filter(z=>s.onShore(s.me.i,z)))for(const id of z.cells){const c=s.G.cells[id],[x,y]=m.screen(c.x,c.y),e=document.elementFromPoint(b.left+x,b.top+y);if(e===m.f&&m.hit(x,y)?.[0]==='sea')return {x:b.left+x,y:b.top+y,nm:z.nm}}return null});
  assert(p,'no open water to tap');await t.p.touchscreen.tap(p.x,p.y);await t.wait(700);
  const text=()=>t.ev(()=>document.querySelector('#sh').textContent);
  assert((await text()).includes(p.nm),'the tap did not open '+p.nm);await t.shot(nm+'-card');
  for(let i=0;i<5;i++)assert.equal(await t.act('seaPat:1'),'ok');
  assert(/5 warships/.test(await text()));
  await t.ev(nm=>{const s=D.ui.sim;s.zoneMonth();D.ui.events(s.drain());D.ui.reSheet()},p.nm);await t.wait(300);assert(/Held by/.test(await text()));await t.shot(nm+'-held');
  /* some rivals, a war and a blockade */
  const foe=await t.ev(nm=>{const U=D.ui,s=U.sim,z=s.seaNamed(nm);for(const n of s.live())if(n!==s.me){const q=s.seas().find(q=>q!==z&&s.onShore(n.i,q)&&!s.zoneHeld(q));if(q){s.setPatrol(n,q,3);s.settleZone(q)}}
   const b=s.live().find(n=>n!==s.me&&s.onShore(n.i,z)&&!s.pal(n.i,s.me.i));if(!b)return null;s.declare(s.me.i,b.i,[],null);s.drain();U.mq.length=0;s.setPatrol(b,z,1);U.close?.(true);U.seaZone(nm);return b.i},p.nm);
  if(foe!=null){await t.wait(300);assert.equal(await t.act('seaBlk'),'ok');await t.wait(400);assert(/Under blockade/.test(await text()));await t.shot(nm+'-blockade');
   assert.equal(await t.act('seaZoneFight:'+foe),'ok');await t.wait(500);assert(await t.ev(()=>/Let the admirals/.test(document.querySelector('#md').textContent)));await t.shot(nm+'-fight');
   assert.equal(await t.act('seaGo:auto'),'ok');await t.wait(500);await t.act('mclose')}
  await t.ev(()=>{D.ui.close?.(true);D.ui.mq.length=0});await t.act('seaList');await t.ev(()=>D.ui.ACT.seaList());await t.wait(500);await t.shot(nm+'-list');
  await t.ev(()=>{D.ui.ACT.lense('sea');D.ui.map.fit(true);D.ui.map.dirty=true});await t.wait(2500);await t.shot(nm+'-lens');
  await t.ev(()=>{D.ui.ACT.lense('pol')});await t.wait(700);await t.shot(nm+'-map');
  const ms=await t.ev(async()=>{const m=D.ui.map,f=n=>{const g=m.g,a=performance.now();for(let i=0;i<20;i++)D.drawZones(m,g,i/30);return(performance.now()-a)/20};const a=f();m.lens='sea';const b=f();m.lens='pol';return[a,b]});
  console.log(nm,p.nm,'draw ms',ms.map(v=>v.toFixed(2)).join(' / '));
  await t.ev(()=>{D.ui.vn=D.ui.sim.me.i;document.body.insertAdjacentHTML('beforeend','<button id=go data-a="tab:mil:navy"></button>');document.querySelector('#go').click()});await t.wait(500);assert(/Sea zones/.test(await t.ev(()=>document.querySelector('#pn').textContent)),'not on the Navy screen');await t.ev(()=>[...document.querySelectorAll('#pn h3')].find(e=>e.textContent==='Sea zones').scrollIntoView());await t.wait(300);await t.shot(nm+'-navy');
  assert.deepEqual(t.errs,[]);await t.close();
 }
 console.log('sea zone screens ok');
})().catch(e=>{console.error(e);process.exit(1)});
