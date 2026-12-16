(async()=>{const t=await require('./shot')('index.html',{dir:'new',d:1.5});const full=async(nm,ms=480)=>{await t.wait(ms);await t.shot(nm)};
await t.act('mode:lead');await t.wait(300);await t.ev(()=>{D.ui.ngo.seed='amber-harbor-12';D.ui.build()});await t.act('pick:1');await t.act('begin');await t.wait(900);await t.act('brief');await t.wait(500);
await t.ev(()=>document.querySelector('[data-a^="ambset:"]').click());await full('b01-map',900);
await t.ev(()=>{D.ui.ACT.spd('5')});await t.wait(1600);await full('b02-step2',100);await t.ev(()=>{D.ui.ACT.spd('0')});
console.log(await t.act('tip:build'));await full('b03-build');
await t.ev(()=>{const U=D.ui;U.go('world');U.fs.off=1;for(let i=0;i<360*9;i++){U.sim.step();U.events(U.sim.drain());U.mq=[];for(;U.sim.S.dec.length;)U.sim.decide(0)}U.modal=0;U.hud();U.map.dirty=true;U.map.nation(1)});await full('b04-later',900);
await t.ev(()=>{D.ui.go('gov','over')});await t.ev(()=>{const e=[...document.querySelectorAll('#pb h3')].find(x=>/life/.test(x.textContent));e.scrollIntoView()});await full('b05-work');
await t.ev(()=>{D.ui.go('news','hist')});await full('b06-years');
await t.ev(()=>{document.querySelector('#tlc button').click()});await t.wait(2600);await full('b07-play',10);await t.wait(9000);
await t.ev(()=>{D.ui.go('world');D.ui.menu()});await full('b08-menu');console.log(await t.act('retire'));await full('b09-retire');console.log(await t.act('retired'));await full('b10-last',900);await t.ev(()=>document.querySelector('#sh .shb').scrollTop=560);await full('b11-last2');
console.log(await t.act('lpt'));await full('b12-title',900);console.log(await t.act('hall'));await full('b13-hall');await t.ev(()=>D.ui.shut());await t.act('whatsnew');await full('b14-new');
console.log(t.errs);await t.close()})()
