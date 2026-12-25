/* the pop-up message stays one small pill on every tab. node test/toast.js */
const assert=require('node:assert/strict');
(async()=>{
 const t=await require('./shot')(process.argv[2]||'index.html',{dir:'toast',h:850});
 await t.wait(300);await t.act('mode:lead');await t.wait(300);await t.act('pick:1');await t.wait(600);await t.act('begin');await t.wait(900);await t.act('brief');await t.wait(500);
 await t.ev(()=>{D.ui.mq.length=0;D.ui.close?.(true);D.ui.shut(true)});
 for(const tab of ['world','gov','econ','mil','news']){
  await t.ev(tab=>{D.ui.go(tab,tab==='mil'?'force':undefined);if(tab==='mil')document.querySelector('.ug2')?.scrollIntoView();D.ui.toast('Army helicopter in training')},tab);await t.wait(450);
  const r=await t.ev(()=>{const b=document.querySelector('#toast').getBoundingClientRect();return{top:b.top,bottom:b.bottom,h:b.height,vh:innerHeight}});
  await t.shot(tab);console.log(tab,JSON.stringify(r));
  assert(r.h<80&&r.top>=0&&r.bottom<=r.vh,'message is stretched or off screen on '+tab);
 }
 assert.deepEqual(t.errs,[]);await t.close();console.log('toast ok');
})().catch(e=>{console.error(e);process.exit(1)});
