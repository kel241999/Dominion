(async()=>{const t=await require('./shot')('index.html',{dir:'new',d:1.5});const full=async(nm,ms=480)=>{await t.wait(ms);await t.shot(nm)};const clr=()=>t.ev(()=>{const U=D.ui;if(U.sim){U.sim.S.dec.length=0}U.mq=[];if(U.modal)U.close(true)});
await t.act('mode:lead');await t.wait(300);await t.ev(()=>{D.ui.ngo.seed='amber-harbor-12';D.ui.build()});await t.act('pick:1');await t.act('begin');await t.wait(900);await t.act('brief');await t.wait(500);
await t.ev(()=>document.querySelector('[data-a^="ambset:"]').click());
await t.ev(()=>{const U=D.ui;U.fs.off=1;for(let i=0;i<360*9;i++){U.sim.step();U.events(U.sim.drain());U.mq=[];for(;U.sim.S.dec.length;)U.sim.decide(0)}U.hud();U.map.dirty=true;U.map.nation(1)});await clr();await full('c01-later',900);
await t.ev(()=>{D.ui.go('gov','over')});await t.ev(()=>{const e=[...document.querySelectorAll('#pb h3')].find(x=>/life/.test(x.textContent));e.scrollIntoView()});await full('c02-work');
await t.ev(()=>{D.ui.go('news','hist')});await full('c03-years');await t.ev(()=>{document.querySelector('#tlc button').click()});await t.wait(2600);await full('c04-play',10);
await t.ev(()=>{D.ui.go('world');D.ui.menu()});await full('c05-menu');
await t.ev(()=>D.ui.title());await t.wait(500);await full('c06-title');
await t.act('mode:god');await t.wait(400);await t.ev(()=>{D.ui.ngo.seed='seven-field-56';D.ui.build()});await t.act('begin');await full('c07-god',1500);
await t.ev(()=>D.ui.ACT.spd('0'));await t.act('gods');await full('c08-powers');await t.act('gpick:star');await full('c09-armed',300);
await t.ev(()=>{const U=D.ui,r=U.sim.S.N[2].cap;U.strike('star',r)});await full('c10-star1',380);await full('c11-star2',520);await full('c12-star3',500);
for(const k of['rain','storm','drought','quake','plague','golden','drums','revolt']){await t.ev(k=>{const U=D.ui;U.map.fl=[];U.strike(k,U.sim.S.N[3].cap)},k);await full('d-'+k,650)}
console.log(t.errs);await t.close()})()
