/* every main panel of a fresh game, on a phone */
(async()=>{const file=process.argv[2]||'orig.html',dir=process.argv[3]||'orig';const t=await require('./shot')(file,{dir});
const full=async nm=>{await t.wait(420);await t.shot(nm)};
await t.act('mode:lead');await t.wait(300);await t.ev(()=>{D.ui.ngo.seed='amber-harbor-12';D.ui.build()});await t.act('pick:1');await t.wait(300);await t.act('begin');await t.wait(700);await t.act('brief');await t.wait(300);
/* run two years quickly */
await t.ev(()=>{const U=D.ui;U.autosave=()=>{};for(let i=0;i<720;i++){U.sim.step();U.events(U.sim.drain());U.sim.S.dec.length=0;U.mq=[]}U.hud();U.map.dirty=true});
await full('10-map');
for(const[g,subs]of[['gov',['over','chamber','laws','elect']],['econ',['over','build','budget','trade']],['mil',['force','wars','lab','intel']],['news',['wire','rank','hist']]])for(const s of subs){await t.ev(([g,s])=>D.ui.go(g,s),[g,s]);await full(`2${'gov econ mil news'.split(' ').indexOf(g)}-${g}-${subs.indexOf(s)}${s}`)}
console.log(t.errs);await t.close()})()
