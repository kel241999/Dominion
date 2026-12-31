// Sea Guard, civic programs and cross-market Pulse effects.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D}=load('../index.html'),U=D.ui;
const s=U.sim=D.newGame({me:0,seed:'Aurora',mode:'lead',shape:-2}),n=s.me;U.vn=0;
const rival=s.n(2),ally=s.n(1);
s.P(0,1).al=true;s.P(0,2).al=false;s.S.O[1][0]=40;s.S.O[2][0]=-30;
const board=s.listings(),firm=Object.values(board).find(x=>x.issuer===0),coin=board.coin.price,stock=firm.price,approval=n.appr;
assert(s.pulseWrite('Time for peace <b>now</b>'));
const post=s.S.pulse.posts[0],price=s.exchangeIndex(n).price;
assert(post.impact.summary.includes(ally.name)&&post.impact.summary.includes(rival.name));
assert(board.coin.price>coin&&price>1000&&firm.price>stock&&n.appr>approval);
assert(s.O(1,0)>40&&s.O(2,0)>-30);
assert.match(U.PN.news_pulse(),/&lt;b&gt;now/);
assert(s.pulseWrite('Sell now'));assert(s.S.pulse.posts[0].impact.quiet);
assert(s.pulseWrite('Sell',post.id));assert.equal(s.exchangeIndex(n).price,price);
s.S.day+=6;assert(s.pulseWrite('An attack is coming'));assert(s.exchangeIndex(n).price<price);
assert(s.O(2,0)<-30);
console.log(post.out);
assert(s.civicChoose('labs'));assert(!s.civicChoose('bad'));
const p=n.tech.p;s.civicMonth(n);s.civicMonth(n);
assert.equal(n.tech.p,p+s.civicPlan(n).gain);
assert.match(U.PN.gov_commons(),/Citizen labs/);
assert(!s.buyGuard('manta'));
n.ec.tre=500;n.tech.mil=6;n.hz.stock.chips=50;
assert(!s.buyGuard('eclipse'));
for(const k of ['manta','eclipse','warden']){
 assert(s.buyGuard(k));assert(!s.buyGuard(k));
 const m=new D.G3.MB();D.K3[k](m);const q=m.pack();
 assert(Number.isFinite(q.R)&&q.n>0&&q.n/3<2200);
 assert(D.forces.model(k,[n.col,n.col2]).base.data.length)
}
assert.equal(n.ec.tre,348);assert.equal(n.hz.stock.chips,35);
const z=s.guardStation(n);assert(z);assert(!D.watchPoint(s,z,n).land);
assert(s.setPatrol(n,z,1));const strong=s.zoneForce(n,z);n.nationalAI=false;
assert(strong>s.zoneForce(n,z));assert(!s.guardLoadout(n,z.shore[0]).warden);n.nationalAI=true;
assert(!s.guardLoadout(n,-1).warden);
assert.match(U.PN.mil_watch(),/Find on map/);
const cv=s.addCarrier(n,'Solstice'),power=s.fleetPower(n),base=s.seaFight(0,1,true).deck(0).mx;
assert(s.loadCore(cv.id));assert(!s.loadCore(cv.id));assert.equal(n.ec.tre,300);
assert(s.fleetPower(n)>power);
const sea=s.seaFight(0,1,true);assert(sea.deck(0).mx>base);assert(sea.run().cv);
const f={an:0,bn:1,r:z.shore[0],A:[s.S.armies.find(a=>a.n===0).id],B:[s.S.armies.find(a=>a.n===1).id],id:134,ty:'field'};
const b=D.battleFrom(s,f,'A');
assert(b.guardAvailable('warden'));assert(!b.guardAvailable('manta',1));
assert(!D.battleFrom(s,f,'B').guardAvailable('eclipse'));
b.start();
for(const k of ['warden','manta','eclipse']){
 b.cd.strike=0;
 let ok=false;
 for(let x=60;x<475&&!ok;x+=30)ok=b.ability(k,x,510);
 assert(ok,k);assert(b.units.some(u=>u.frame===k));assert(b.cd.strike>0);
 assert(!b.ability(k,200,440))
}
for(let i=0;i<210;i++)b.step(1/30);
assert(b.units.every(u=>Number.isFinite(u.x+u.y+u.hp)));
const copy=D.revive(JSON.stringify(s.save()));
assert(copy.guardStation(copy.me).nm===z.nm&&copy.coreReady(copy.me));
assert.equal(copy.me.commons.key,'labs');assert.equal(copy.me.pulseImpact.next,n.pulseImpact.next);
assert.equal(copy.S.pulse.posts.find(x=>x.id===post.id).out,post.out);
copy.S.day=cv.core;assert(!copy.coreReady(copy.me));assert(copy.loadCore(cv.id));
console.log('Civic life, flight decks, campaign support, patrols, cooldowns and restore passed');
// Optional hook loads against the modern API without rebuilding the modern game.
const modern=load('../../index.html').D;
vm.runInNewContext(fs.readFileSync(new URL('../../new/pulse-impact.js',import.meta.url),'utf8'),{D:modern});
const sim=modern.newGame({me:0,seed:'Aurora',mode:'lead',shape:-2});
const effect=modern.pulseImpact(sim,'An investment in trade');
assert(effect.stocks>0&&effect.crypto>0);
console.log('Shared Pulse hook verified in the modern simulation');
