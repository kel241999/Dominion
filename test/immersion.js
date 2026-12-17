const assert=require('node:assert/strict');
(async()=>{
 const t=await require('./shot')('index.html',{d:1,wait:350});
 try{
  await t.shot('title');
  assert.equal(await t.ev(()=>{
    const u=D.ui;u.play(D.newGame({me:0,seed:'orbital'}),'1');
    for(const k of ['pol','pop','infra','sat','rel','eco','mil','res','joy']){
      u.map.lens=k;u.map.dirty=true;u.map.frame(.03,0)
    }
    u.map.lens='sat';u.map.nation(0);return u.sim.year()
  }),2030);
  await t.wait(600);await t.shot('map');
  await t.ev(()=>D.ui.menu());await t.act('display:quality:Low');
  assert.equal(await t.ev(()=>D.display.quality),'Low');
  await t.act('display:reduced');assert(await t.ev(()=>D.display.reduced));
  await t.ev(()=>{D.ui.shut(true);D.ui.ACT.display('reduced');D.ui.shut(true)});
  assert.deepEqual(t.errs,[]);
  console.log('Mobile checks passed');
 }finally{await t.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
