// after build.py: families, affairs, scars, the See, save round trip
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const raw=fs.readFileSync(require.resolve('../index.html'),'utf8');global.window=global;
global.document={querySelector:()=>({classList:{contains:()=>true}}),createElement:()=>({style:{},getContext:()=>({})}),getElementById:()=>({}),addEventListener(){}};
global.addEventListener=()=>{};global.matchMedia=()=>({matches:false,addEventListener(){}});global.innerWidth=390;global.innerHeight=844;
vm.runInThisContext(raw.slice(raw.indexOf('/* ==== core.js'),raw.indexOf('\nD.ui.boot();')));
const s=D.newGame({seed:'house',shape:3,me:0}),n=s.me,S=s.S,U=D.ui;U.sim=s;U.vn=0;
const go=d=>{while(d--){s.step();s.drain();while(S.dec.length)s.decide(0)}};
go(40);for(const l of ['hs','col','pro']){U.panel=U.hud=U.events=U.autosave=U.toast=()=>{};D.audio.play=()=>{};U.ACT.slv(l);U.ACT.myteam(2);const h=U.PN.gov_sports();assert.equal((h.match(/ my"/g)||[]).length,1);assert(h.includes('YOU'))}let gd;const G0=U.gameDay;U.gameDay=o=>gd=o;U.ACT.practice();assert(gd.us.nm!==gd.them.nm);U.gameDay=G0;assert(S.see&&s.n(S.see.host).alive);
for(const x of s.live()){U.vn=x.i;assert(U.PN.gov_family().includes('FIRST FAMILY'));U.PN.gov_see();U.PN.gov_succession()}U.vn=0;
const can=()=>{S.me.pc=100;n.ec.tre=100;s.home(n).cd={}};
if(s.home(n).sp){can();assert.equal(s.houseOrder(n,'divorce'),'Divorced')}
can();assert.equal(s.houseOrder(n,'marry',0),'Married');can();assert(s.houseOrder(n,'time'));can();assert(s.houseOrder(n,'adopt'));
can();s.houseOrder(n,'divorce');const b=s.live().find(x=>x!==n&&s.couples(x)[0]),c=s.couples(b)[0],op=s.O(b.i,0);
can();assert(s.houseOrder(n,'court',b.i,c.id));n.love.heat=80;can();assert(s.houseOrder(n,'elope'));
assert.equal(s.home(n).sp.nm,c.sp.nm);assert(s.O(b.i,0)<op&&S.scars.length===1);assert(s.casus(b.i,0).W.some(w=>w[2].startsWith('the loss of')));
assert(U.PN.gov_family().includes('Scars'));S.see.fav[0]=90;can();assert(s.houseOrder(n,'heal'));
go(360*12);for(const x of s.live())assert(Number.isFinite(s.houseVote(x))&&Number.isFinite(x.hap)&&Number.isFinite(x.ec.gdp));
const z=new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);assert.deepEqual(z.home(z.me),z.me.home);
console.log('House passed · scars',S.scars.length,'· See in',s.n(S.see.host).name);
