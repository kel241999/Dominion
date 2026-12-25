/* every strait on screen keeps a tag, however far out the map is, in 3D and flat, and a tap on it opens its card. node test/straits.js */
const assert=require('node:assert/strict');
(async()=>{
 for(const shape of [0,4,8]){
  const t=await require('./shot')(process.argv[2]||'index.html',{dir:'straits',h:850});
  await t.wait(300);await t.act('mode:lead');await t.wait(300);
  await t.ev(shape=>{D.ui.ngo.seed='tags'+shape;D.ui.ngo.shape=shape;D.ui.build()},shape);
  await t.act('pick:1');await t.wait(600);await t.act('begin');await t.wait(900);await t.act('brief');await t.wait(500);
  await t.ev(()=>{const e=document.querySelector('[data-a^="ambset:"]');if(e)e.click()});await t.wait(500);
  for(const terrain of [true,false]){
   await t.ev(on=>{if(D.display.terrain!==on)D.ui.ACT.dimension();D.ui.shut(true)},terrain);
   for(const zoom of ['fit','mid','near']){
    const r=await t.ev(async zoom=>{
     const U=D.ui,m=U.map,s=U.sim,q=s.straits()[0];U.shut?.(true);m.fit(true);
     if(zoom!=='fit'){m.c.x=q.x;m.c.y=q.y;m.c.z=m.zf*(zoom==='mid'?1.6:4)}
     await new Promise(r=>setTimeout(r,900));
     const seen=s.straits().filter(q=>{const [x,y]=m.screen(q.x,q.y);return x>0&&y>0&&x<m.w&&y<m.h}).map(q=>q.l);
     return{shape:s.G.shape,seen,hits:m.straitHits.map(h=>({...h,got:m.hit(h.x,h.y)})),k:m.c.z};
    },zoom);
    await t.shot(`${shape}-${terrain?'3d':'flat'}-${zoom}`);
    console.log(shape,terrain?'3D':'flat',zoom,r.shape,r.k.toFixed(2),r.seen.length+' on screen',r.hits.map(h=>h.d<h.w||h.d<14?'ship':'name').join(' '),JSON.stringify(r.hits.map(h=>h.got)));
    for(const l of r.seen)assert(r.hits.some(h=>h.id===l),`shape ${shape} ${zoom}: strait ${l} has no tag`);
    if(zoom==='mid'){
     const h=r.hits.find(h=>h.got?.[0]==='strait'),box=await t.ev(()=>{const b=D.ui.map.f.getBoundingClientRect();return[b.left,b.top]});assert(h,'no tag can be tapped');
     await t.p.touchscreen.tap(box[0]+h.x,box[1]+h.y);await t.wait(700);
     const txt=await t.ev(()=>document.querySelector('#sh')?.textContent||'');assert(/Whoever holds a shore/.test(txt),'the tap did not open the strait: '+txt.slice(0,80));
    }
   }
  }
  assert.deepEqual(t.errs,[]);await t.close();
 }
 console.log('straits ok');
})().catch(e=>{console.error(e);process.exit(1)});
