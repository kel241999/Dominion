// Field works, nerve, fire and movement, and generals with a plan. node test/tactics.js
const assert=require('node:assert/strict'),D=require('./eng')('new'),hyp=Math.hypot;
const side=(p,L)=>({units:L.map((t,i)=>({i:p+i,t,x:12,h:1})),res:2,name:p,col:'#5f86d8',col2:'#2b4587',tech:1,ready:1,mor:1});
const make=(type,seed='t',o={})=>new D.Battle({seed,type,terr:'plains',ground:'country',river:false,relief:false,me:0,hard:1,sides:[side('a',['inf','inf','arm','rec','art','med']),side('b',['inf','inf','arm','ifv','rec','arm','inf','inf'])],...o});
const step=(b,s)=>{for(let i=0;i<s*30;i++)b.step(1/30)};
/* an empty field with nobody giving orders */
const bare=(type='field',seed='bare')=>{const b=make(type,seed);b.supply=[2000,2000];b.start();b.brain=()=>{};for(const u of b.units){u.hp=0;u.gone=1}b.works.length=0;b.trenches.length=0;b.houses=[];b.g.fill(0);b.flow={};b.sites=[];b.rules=()=>{};b.siteTick=()=>{};b.hmap?.fill(-1);b.tall=null;return b};
const put=(b,t,s,x,y,o={})=>Object.assign(b.mk(t,s,x,y,{i:-1,x:12,h:1},1),{mode:'hold',px:x,py:y},o);
/* building: costs, limits, zones, undo */
{const b=make('field');assert.deepEqual(b.eng,[90,90]);{const c=b.supply[0];assert.equal(D.works.raise(b,0,'nest',{x:100,y:700}),'');assert.equal(b.supply[0],c,'engineers pay first');assert.equal(b.eng[0],45);D.works.undo(b);assert.equal(b.eng[0],90)}b.eng=[0,0];b.supply[0]=1000;const a=b.supply[0];assert.equal(D.works.raise(b,0,'nest',{x:260,y:650}),'');assert.equal(b.supply[0],a-D.WORKS.nest.c);assert(D.works.raise(b,0,'nest',{x:262,y:652}));assert(D.works.raise(b,0,'wire',{x:200,y:200},{x:300,y:200}),'not in their half');
 assert.equal(D.works.raise(b,0,'base',{x:120,y:740}),'');assert(D.works.raise(b,0,'base',{x:420,y:740}),'one base');assert(D.works.undo(b));assert(D.works.undo(b));assert.equal(b.supply[0],a);assert.equal(D.works.undo(b),'');
 b.supply[0]=20;assert(/supply/.test(D.works.raise(b,0,'nest',{x:260,y:650})));console.log('Building: passed')}
/* during the fight it takes time, somebody to do it, and no enemy close by */
{const b=bare();assert(/Nobody/.test(D.works.raise(b,0,'nest',{x:260,y:650})));const u=put(b,'inf',0,250,680);assert.equal(D.works.raise(b,0,'nest',{x:260,y:650}),'');const w=b.works[0];assert(w.wait>0&&!D.works.done(w));step(b,9);assert(D.works.done(w));put(b,'inf',1,380,620);assert(/enemy/.test(D.works.raise(b,0,'aid',{x:330,y:660})));
 assert.equal(D.squads.dig(b,0,{x:200,y:700},{x:260,y:700}),'');assert(b.trenches[0].wait>0);console.log('Building under way: passed')}
/* wire slows men, traps slow wheels and tracks, a tank flattens wire */
const walk=(t,k)=>{const b=bare(),u=put(b,t,1,260,300,{mode:'move'});if(k){b.phase='deploy';b.stats[0].works=0;assert.equal(D.works.raise(b,0,k,{x:215,y:560},{x:305,y:560}),'');b.phase='fight'}u.y=u.py=520;u.way=[[260,620]];const y=u.y;step(b,2.2);return{d:u.y-y,b}};
{assert(walk('inf','wire').d<walk('inf').d*.75,'wire');assert(walk('arm','hog').d<walk('arm').d*.8,'traps');const q=walk('arm','wire');step(q.b,2);assert(!q.b.works.length||q.b.works[0].hp<q.b.works[0].mx);console.log('Wire and tank traps: passed')}
/* mines go off once each, under the enemy only */
{const b=bare();b.phase='deploy';assert.equal(D.works.raise(b,0,'mine',{x:260,y:600}),'');b.phase='fight';const w=b.works[0],p=w.pts[1],m=put(b,'inf',0,p.x,p.y);step(b,1);assert.equal(w.pts.length,4);m.hp=0;const e=put(b,'arm',1,p.x,p.y);const h=e.hp;step(b,1);assert(e.hp<h&&w.pts.length<4);console.log('Mines: passed')}
/* a gun nest fires while infantry stands by it, and falls silent without */
{const b=bare();b.phase='deploy';assert.equal(D.works.raise(b,0,'nest',{x:260,y:600}),'');b.phase='fight';const e=put(b,'inf',1,260,500,{rt:0,rg:1});const h=e.hp;step(b,3);assert.equal(e.hp,h,'nobody mans it');const m=put(b,'med',0,275,625,{dm:0});step(b,4);assert(e.hp<h);assert.equal(D.squads.cover(b,{x:262,y:606,s:0}),'Gun nest');console.log('Gun nest: passed')}
/* an aid tent heals, a forward base lets you bring troops in, and it blows up on its owner */
{const b=bare();b.phase='deploy';assert.equal(D.works.raise(b,0,'aid',{x:260,y:700}),'');b.phase='fight';const u=put(b,'inf',0,260,740,{hp:40});step(b,8);assert(u.hp>55);
 const q=bare();q.sites=[{k:'depot',x:260,y:300,o:0,v:1,r:40}];const g=put(q,'inf',0,260,320);assert(!q.zone(240,340));assert.equal(D.works.raise(q,0,'base',{x:230,y:330}),'');step(q,12.5);assert(q.zone(240,340),'zone around the base');g.x=g.px=240;g.y=g.py=345;const h=g.hp;D.works.harm(q,q.works[0],9999,1);step(q,.3);assert(g.hp<h,'explosion');assert(!q.zone(240,340));console.log('Aid tent and forward base: passed')}
/* nerve: squads break, run, and rally. Cut off, they surrender, and count as beaten */
{const b=bare('field','nerve'),u=put(b,'inf',0,260,500),m=put(b,'inf',0,300,520);put(b,'inf',1,260,400,{rt:0});u.nv=5;const y=u.y;step(b,1);assert(u.rout&&!u.rout.ord);assert.equal(D.mood(b,u),'Broken');step(b,8);assert(!u.rout&&u.y>y+20&&u.hp>0);assert.equal(b.stats[0].broke,1);assert.equal(b.stats[0].rallied,1);
 const q=bare('field','alone'),v=put(q,'inf',0,260,300,{hp:40,nv:3,rt:0});put(q,'inf',1,260,240,{rt:0});put(q,'inf',1,300,260,{rt:0});const k=q.kills[1];step(q,1);assert.equal(v.taken,1);assert.equal(q.kills[1],k+1);assert.equal(q.stats[0].taken,1);assert(!q.units.includes(v)||v.hp===0);console.log('Nerve and surrender: passed')}
/* an orderly withdrawal: smoke, back, and then it stays */
{const b=bare(),u=put(b,'inf',0,260,480);put(b,'inf',1,260,390,{rt:0});assert.equal(b.withdraw(u),'');assert(b.zones.some(z=>z.k==='smoke'&&z.s===0));assert(b.withdraw(u));step(b,8);assert(u.y>530&&u.mode==='hold'&&u.manualHold);const n=u.y;b.move(u,260,500);assert(!u.rout);step(b,3);assert(u.y<n);console.log('Pulling back: passed')}
/* pairs take turns */
{const b=bare(),p=put(b,'inf',0,250,560,{mode:'adv'}),q=put(b,'inf',0,270,560,{mode:'adv'});put(b,'inf',1,260,470,{hp:9e5,mx:9e5,rt:0});let both=0,one=0;for(let i=0;i<30*14;i++){p.x=Math.max(225,p.x);q.x=Math.min(295,q.x);b.step(1/30);p.hp=p.mx;q.hp=q.mx;if(p.bud===q&&p.tg&&q.tg){const c=!!p.covering+!!q.covering;c===1?one++:both++}}assert(one>60&&one>both*4,`turns ${one} ${both}`);console.log('Fire and movement: passed')}
/* generals: several plans, works in depth on defense, and the same battle twice is the same battle */
{const plans=new Set();for(let i=0;i<60;i++){const b=make('field','p'+i,{ground:undefined,relief:undefined});b.start();plans.add(b.plan[1].k);if(b.plan[1].k==='wait')assert(b.works.some(w=>w.s===1)&&b.stance[1]==='def')}assert(plans.size>=4,[...plans].join());
 const c=make('conq','dep',{ground:undefined,relief:undefined});c.start();const W=c.works.filter(w=>w.s===1);assert(W.length>=4);const n=W.find(w=>w.k==='nest'),r=W.find(w=>w.k==='wire');assert(n&&r);
 const run=()=>{const b=make('field','same',{ground:undefined,relief:undefined});b.autoDeploy(0);b.start();step(b,60);return b.units.map(u=>[u.t,u.x.toFixed(3),u.y.toFixed(3),u.hp.toFixed(3)].join()).join('|')+b.works.length};assert.equal(run(),run());
 assert(D.counter({units:[...Array(4)].map(()=>({s:0,hp:1,ar:2,t:'arm',k:'trk'})),c:{}},1,'rpg')>3);console.log('Generals: passed')}
/* the endless last stand and the drill keep their own rules */
{const b=D.squads.drill();b.start();step(b,20);assert(!b.units.some(u=>u.rout));assert.equal(b.plan[1],null);console.log('Drill untouched: passed')}
/* found by four testers playing at once */
{let back=0,got=0;for(let i=0;i<30;i++){const b=bare('field','y'+i);b.orders=[];const u=b.deploy('inf',260,700,0);for(const q of b.units)if(q!==u){q.hp=0;q.gone=1}Object.assign(u,{x:260,y:480,hp:20,nv:1,mode:'hold',px:260,py:480,rt:0});for(const x of [230,290])put(b,'inf',1,x,440,{rt:0});for(let k=0;k<20&&!u.taken;k++)b.step(1/30);if(!u.taken)continue;got++;b.finish(0,'x');if(b.out.hp[u.u]>0)back++}assert(got>5);assert.equal(back,0,'captured squads stay captured');
 const b=bare(),u=put(b,'inf',0,260,500,{rt:0}),e=(put(b,'inf',0,300,520,{rt:0}),put(b,'inf',1,260,400,{rt:0}));u.nv=0;step(b,1);assert(u.rout);e.hp=0;e.gone=1;b.move(u,100,700);step(b,40);assert(hyp(u.x-100,u.y-700)<20,'orders to a running squad stand');
 const q=make('field','u');assert.equal(D.works.raise(q,0,'base',{x:300,y:524}),'');assert(typeof q.deploy('inf',300,452)==='object');q.eng[0]=0;D.works.undo(q);assert.equal(q.works.length,1,'no free ride forward');
 const m=bare();m.phase='deploy';for(const x of [230,290])assert.equal(D.works.raise(m,0,'nest',{x,y:600}),'');m.phase='fight';put(m,'med',0,260,612,{dm:0});step(m,2);assert.equal(m.works.filter(w=>w.on).length,1,'one crew, one nest');
 let plan=0;for(let i=0;i<4;i++){const f=make('field','pl'+i);f.autoDeploy(0);f.start();for(let k=0;k<30*24;k++){f.step(1/30);for(const v of f.drain())if(v.k==='plan'&&v.p)plan++}}assert(plan>=3,'the plan is announced');console.log('Tester findings: passed')}
