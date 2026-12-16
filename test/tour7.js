(async()=>{const t=await require('./shot')('index.html',{dir:'new',d:1.5});const full=async(nm,ms=480)=>{await t.wait(ms);await t.shot(nm)};
await t.act('quick');await full('e01-quick',700);await t.act('qt:last');await full('e02-last',300);await t.act('stand');await full('e03-field',900);
await t.ev(()=>{const bv=D.ui.bv,b=bv.b;b.autoDeploy(0);bv.hn=0});await t.wait(200);await t.ev(()=>document.querySelector('[data-b=start]').click());
const fast=n=>t.ev(n=>{const bv=D.ui.bv,b=bv.b;b.c.auto0=0;for(let i=0;i<n&&b.phase==='fight';i++){b.step(1/30);if(i%40===0){b.aiPlace(0,0);if(b.phase==='fight'){b.ai[0].t=0;const a=b.c.auto0;b.brain(0,.1)}}if(b.phase!=='pick'&&i<n-40)b.ev=b.ev.filter(e=>e.k==='gift'||e.k==='end')}bv.hn=0;return[b.phase,b.wi,b.core.hp.toFixed(0)]},n);
console.log(await fast(900));await full('e04-wave',300);for(let i=0;i<20;i++){const r=await fast(600);if(r[0]==='pick')break}await full('e05-gift',500);
await t.ev(()=>document.querySelector('[data-b=gift]').click());await full('e06-after',400);
for(let i=0;i<90;i++){const r=await fast(900);if(r[0]==='pick')await t.ev(()=>document.querySelector('[data-b=gift]')?.click());if(r[0]==='end'){console.log(r);break}await t.wait(30)}await full('e07-end',600);await full('e08-result',1700);await t.act('mclose');await full('e09-best',400);
/* a star with the shake */
await t.act('title');await t.wait(400);await t.act('mode:god');await t.wait(300);await t.act('begin');await t.wait(900);await t.ev(()=>{const U=D.ui;U.strike('star',U.sim.S.N[0].cap)});await t.wait(760);await t.shot('e10-shake');
console.log(t.errs);await t.close()})()
