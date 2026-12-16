/* picture of every battle type: deploying, mid-fight, upgrade panel */
(async()=>{const file=process.argv[2]||'orig.html',dir=process.argv[3]||'orig';const t=await require('./shot')(file,{dir,d:1.5});
let i=0;for(const[ty,terr]of[['city','plains'],['fort','hills'],['conq','forest'],['skir','desert'],['conv','tundra'],['field','farm']]){
 await t.ev(([ty,terr])=>{const U=D.ui;U.quick();U.qk={ty,terr,d:1,a:{inf:4,arm:2,def:2,rec:1,art:1,sup:1,air:1,med:1}};const d=Date.now;Date.now=()=>1234567;U.qFight();Date.now=d},[ty,terr]);await t.wait(700);
 await t.ev(()=>{const b=D.ui.bv.b;for(let k=0;k<14;k++)b.aiPlace(0,60)});await t.wait(250);await t.shot(`b${i}-a-${ty}`);
 await t.ev(()=>{const bv=D.ui.bv,b=bv.b;b.start();for(let i=0;i<30*38;i++){b.step(1/30);if(i%30===0){b.c.auto0=1;b.brain(0,1);b.c.auto0=0}if(i<30*34)b.drain()}bv.hn=0});await t.wait(350);await t.shot(`b${i}-b-${ty}`);
 await t.ev(()=>{const bv=D.ui.bv,b=bv.b;const u=b.units.find(u=>u.s===0&&u.hp>0&&u.t!=='trk');bv.sel=u;bv.hn=0});await t.wait(350);await t.shot(`b${i}-c-${ty}`);
 await t.ev(()=>{D.ui.endBattle()});await t.wait(500);i++}
console.log(t.errs);await t.close()})()
