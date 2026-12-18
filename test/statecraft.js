/* node test/statecraft.js · camps, private talks, satellites, listed companies and the new combat, in Chrome */
const assert=require('node:assert/strict');
(async()=>{
 const t=await require('./shot')('index.html',{d:1,wait:400,dir:'statecraft'});
 try{
  await t.ev(()=>{const u=D.ui;u.play(D.newGame({me:0,seed:'statecraft',sb:{gov:['one']}}),'1');const n=u.sim.me;n.ec.tre=400;n.fbi=n.cia=true;n.compute=true;u.sim.listings()});
  for(const [tab,sub] of [['gov','security'],['gov','talks'],['mil','space'],['mil','intel'],['econ','budget']]){
   await t.ev(([a,b])=>D.ui.go(a,b),[tab,sub]);await t.wait(150);
   if(sub==='budget')await t.act('booksPage:stocks');
   await t.shot(tab+'-'+sub);
  }
  await t.ev(()=>D.ui.go('gov','security'));
  assert.equal(await t.act('campReview'),'ok');assert.equal(await t.act('campOpen'),'ok');
  assert.equal(await t.ev(()=>D.ui.sim.me.camps.length),1);
  await t.ev(()=>D.ui.go('gov','talks'));await t.act('talkOpen:1');await t.wait(150);await t.shot('talk-sheet');
  await t.act('talkGo:rapport');await t.wait(150);await t.shot('talk-result');
  await t.ev(()=>{D.ui.close(true);D.ui.shut(true)});
  for(const solid of [false,true]){
   await t.ev(s=>{D.display.combat3d=s;if(D.ui.bv)D.ui.endBattle();D.ui.quick();D.ui.qk.ty='field';D.ui.qFight()},solid);
   await t.wait(300);
   await t.ev(()=>{const B=D.ui.bv.b;B.autoDeploy(0);B.start()});
   await t.wait(4000);await t.shot('battle-'+(solid?'3d':'2d'));
   const k=await t.ev(()=>{const v=D.ui.bv,B=v.b;return {t:Math.round(B.t),units:B.units.filter(u=>u.t==='ifv'||u.t==='rpg').length}});
   assert(k.t>0);
  }
  assert.deepEqual(t.errs,[]);
  console.log('Statecraft screens and combat passed');
 }finally{await t.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
