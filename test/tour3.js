/* sheets and modals */
(async()=>{const file=process.argv[2]||'orig.html',dir=process.argv[3]||'orig';const t=await require('./shot')(file,{dir,d:1.5});
const full=async nm=>{await t.wait(480);await t.shot(nm)};
await t.act('mode:lead');await t.wait(300);await t.ev(()=>{D.ui.ngo.seed='amber-harbor-12';D.ui.build()});await t.act('pick:1');await t.wait(300);await t.act('begin');await t.wait(700);await t.act('brief');await t.wait(300);
await t.ev(()=>{const U=D.ui;U.autosave=()=>{};for(let i=0;i<400;i++){U.sim.step();U.events(U.sim.drain());U.sim.S.dec.length=0;U.mq=[]}U.hud();U.map.dirty=true});
await t.ev(()=>D.ui.region(D.ui.sim.me.cap));await full('s01-region');await t.ev(()=>D.ui.shut());
await t.ev(()=>D.ui.nation(2));await full('s02-nation');await t.ev(()=>D.ui.shut());
await t.ev(()=>D.ui.armySheet(D.ui.sim.S.armies.find(a=>a.n===D.ui.sim.S.me.n).id));await full('s03-army');await t.ev(()=>D.ui.shut());
await t.ev(()=>{D.ui.ACT.law('health');D.ui.ls.t=3;D.ui.reSheet()});await full('s04-law');await t.ev(()=>D.ui.shut());
await t.ev(()=>D.ui.mBill('health',3));await full('s05-bill');
await t.act('bcall');await t.wait(3600);await full('s06-vote');await t.act('mclose');
await t.ev(()=>{const s=D.ui.sim;s.S.dec.push({k:'strike'});});await t.wait(300);await t.ev(()=>D.ui.mDecide());await full('s07-event');await t.ev(()=>{D.ui.sim.S.dec.length=0;D.ui.close()});
await t.ev(()=>D.ui.councilSheet());await full('s08-council');await t.ev(()=>D.ui.shut());
await t.ev(()=>D.ui.menu());await full('s09-menu');await t.ev(()=>D.ui.slots());await full('s10-slots');await t.ev(()=>D.ui.shut());
await t.ev(()=>{const U=D.ui,s=U.sim,e=s.election(s.me);U.events(s.drain())});await t.wait(1700);await full('s11-elect');await t.act('mclose');
await t.ev(()=>{D.ui.mq=[];const n=D.ui.sim;const b=n.neigh(n.S.me.n)[0];D.ui.dipActs(b);n.S.me.pc=150;D.ui.dip('war',b)});await full('s12-war');await t.act('mclose');
await t.ev(()=>{D.ui.title()});await t.wait(300);await t.act('mode:god');await t.wait(700);await full('s13-godset');await t.act('begin');await t.wait(700);await full('s14-god');
await t.ev(()=>{D.ui.title()});await t.wait(300);await t.act('mode:sandbox');await t.wait(700);await full('s15-sand');
await t.ev(()=>{D.ui.title()});await t.wait(300);await t.act('quick');await t.wait(700);await full('s16-quick');
console.log(t.errs);await t.close()})()
