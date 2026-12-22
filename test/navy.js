/* the navy: ships, submarines and carriers, honest odds, the war at sea, and campaigns saved by older versions */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const world=(seed='sail')=>{const s=D.newGame({seed,shape:6,me:0}),[a,b]=s.live().filter(n=>s.coastal(n.i));return {s,a,b}};
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
const base={ships:4,power:5,guard:false,seal:false,wings:0,subs:0};
{ /* a submarine is hidden until it is heard or fires, and only ships and cutters can hit it */
 const b=new D.FleetBattle('quiet',[{...base,wings:1},{...base,subs:2,subPower:3}]),v=b.units.find(u=>u.k==='sub'),jet=b.units.find(u=>u.k==='jet'),dd=b.units[0];
 b.step();assert(!v.vis);assert(!b.command(0,'focus',v));
 v.x=dd.x+40;v.y=dd.y;b.listen();assert(v.vis);assert(b.command(0,'focus',v));
 assert.equal(b.choose(dd),v);assert.notEqual(b.choose(jet),v);assert(!b.command(0,'strike'));
 v.x=dd.x;v.y=30;v.held=-9;v.loud=-9;b.time=50;b.listen();assert(!v.vis);assert.notEqual(b.target(0),v);
 v.cd=0;const w=b.units[0];w.x=v.x;w.y=v.y+80;b.fire(v,w);b.listen();assert(v.vis,'a torpedo gives it away');
 const t=new D.FleetBattle('seen',[base,{...base,subs:2,subPower:3,tracked:true}]);assert(t.units.filter(u=>u.k==='sub').every(u=>u.vis));
}
{ /* one ship on its own orders, until a fleet order calls it back */
 const b=new D.FleetBattle('helm',[{...base,subs:1,subPower:1.35},base]),u=b.units[0];for(const q of b.units)q.hp=q.mx=9e5;
 assert(b.command(0,'go',{u,x:60,y:400}));for(let i=0;i<360;i++)b.step();assert(Math.hypot(u.x-60,u.y-400)<8,'arrived');
 const foe=b.units.find(q=>q.s===1);assert(!b.command(0,'go',{u:foe,x:9,y:9}));assert(b.command(0,'aim',{u,v:foe}));assert(!u.go);
 const sub=b.units.find(q=>q.k==='sub');assert(b.command(0,'go',{u:sub,x:300,y:300}));assert(b.command(0,'push'));assert(!sub.go&&!u.aim);
}
{ /* the odds on the card are the odds at sea */
 const r=new D.Rng('honest'),bins=[0,0,0,0,0].map(()=>[0,0,0]);
 for(let i=0;i<900;i++){
  const side=()=>{const ships=r.i(2,9),tech=r.r(1,1.6),decks=r.chance(.3)?1:0,subs=r.chance(.6)?r.i(1,6):0;return {ships,tech,power:ships*tech,subs,subPower:1.35*subs*tech,decks,deck:!!decks,wings:decks,guard:r.chance(.3),seal:r.chance(.2)}};
  const A=side(),B=side();B.ships=A.ships;B.power=A.power*r.r(.8,1.25);
  const p=D.seaOdds(A,B),o=new D.FleetBattle('h'+i,[A,B],true).run(),k=Math.min(4,Math.floor(p*5));bins[k][0]++;bins[k][1]+=p;bins[k][2]+=o.win;
 }
 for(const[n,p,w]of bins)if(n>40)assert(Math.abs(p/n-w/n)<.13,`said ${(p/n).toFixed(2)}, won ${(w/n).toFixed(2)} of ${n}`);
 console.log('Fleet odds, said and won:',bins.map(([n,p,w])=>n?`${Math.round(p/n*100)}→${Math.round(w/n*100)}`:'-').join(' '));
 const f={...base,ships:6,power:8};assert(Math.abs(D.seaOdds(f,f)-.5)<1e-9);assert(D.seaOdds({...f,subs:3,subPower:4},f)>.5);
}
{ /* shipyards, carriers and what they cost */
 const {s,a}=world();a.navy=6;a.branches={navy:true};a.ec.tre=500;a.ec.gdp=900;
 assert.equal(s.cvLock(a),'Unlocks at $1T GDP');a.ec.gdp=1200;assert(s.orderCarrier(a));assert.equal(a.ec.oq.carrier,D.CV.cost);assert.equal(s.cvLock(a),'Second carrier unlocks at $2T GDP');
 assert(s.orderShips(a,'dd')&&s.orderShips(a,'ss'));const n0=s.navy(a),s0=s.subs(a);s.S.day+=120;s.straitMonth();assert.equal(a.navy,n0+2);assert.equal(a.subs,s0+2);
 const p=s.fleetPower(a);s.S.day+=D.CV.months*30;s.navyMonth();assert.equal(a.cv.length,1);assert(s.fleetPower(a)>p+6);
 const c=a.cv[0];c.stay=true;assert(!s.carrierReady(a));assert.equal(s.fleetGroup(a).decks,0);c.stay=false;assert(s.carrierReady(a));
 assert.equal(s.books(a,k=>a.laws[k].e).xb.carriers,D.CV.run);
}
{ /* a carrier knocked out limps home. A second beating before it is whole sinks it */
 const {s,a,b}=world('deck');s.S.wars.push({id:77,A:[a.i],B:[b.i],cas:{},nm:'the test war',why:['x'],ws:0,days:0});
 a.navy=8;b.navy=8;a.cv=[{id:1,nm:'Anvil',hp:1,air:1}];a.cvN=1;
 const hit={win:false,la:1,lb:0,subs:[1,0],cv:[[{id:1,left:0}],[]],wings:[1,0]};a.subs=3;
 s.naval(a.i,b.i,null,{...hit});assert.equal(a.cv.length,1);assert(!s.carrierReady(a));assert.equal(a.subs,2);assert.equal(a.navy,7);
 assert.equal(a.navLog[0].lost.dd,1);assert.equal(b.navLog[0].sank.ss,1);
 s.S.day+=95;s.navyMonth();assert(s.carrierReady(a));assert(a.cv[0].hp<.8);
 a.cv[0].hp=.5;const out=s.naval(a.i,b.i,null,{...hit});assert.deepEqual(out.ka.cv,['Anvil']);assert.equal(a.cv.length,0);assert.deepEqual(a.cvLost,['Anvil']);
 s.cvName(a)!=='Anvil'||assert.fail('a lost name is not used again');
}
{ /* the player is asked. Holding back costs some of the sea, the computer never waits */
 const {s,a,b}=world('ask');const w={id:5,A:[b.i],B:[a.i],cas:{},nm:'the test war',why:['x'],ws:0,days:0};s.S.wars.push(w);a.navy=b.navy=6;
 const q=s.seaClash(w,b.i,a.i);assert.equal(s.seaPending(),q);assert.equal(s.seaClash(w,b.i,a.i),null);
 const s2=reload(s);assert.equal(s2.seaPending().id,q.id);
 const e0=s.seaEdge(w,a.i);s.seaResolve(q,'avoid');assert(s.seaEdge(w,a.i)<e0);assert.equal(s.seaPending(),null);
 const w2=s2.S.wars.find(z=>z.id===5),r=s2.seaResolve(s2.seaPending(),'auto');assert(r&&(w2.sea!==0));assert.equal(s2.S.navalQ.length,0);
 s.S.me.auto=1;assert(s.seaClash(w,b.i,a.i).ka);
}
{ /* a battle the player fought is booked from the player's side, even when the enemy sailed first */
 const {s,a,b}=world('side');const w={id:8,A:[b.i],B:[a.i],cas:{},nm:'the test war',why:['x'],ws:0,days:0};s.S.wars.push(w);a.navy=9;b.navy=9;a.subs=b.subs=3;
 const q=s.seaClash(w,b.i,a.i),e=s.seaEdge(w,a.i);s.seaResolve(q,'cmd',{win:true,la:0,lb:4,subs:[0,2],cv:[[],[]],decks:[false,false],wings:[0,0]});
 assert.deepEqual([a.navy,a.subs,b.navy,b.subs],[9,3,5,1]);assert(a.navLog[0].win&&a.navLog[0].cmd&&!b.navLog[0].win);assert(s.seaEdge(w,a.i)>e);assert(!(a.fleetDue>0)&&!(b.fleetDue>0));
}
{ /* blockades come and go with control of the sea */
 const {s,a,b}=world('ports');const w={id:6,A:[a.i],B:[b.i],cas:{},nm:'the test war',why:['x'],ws:0,days:0};s.S.wars.push(w);
 a.navy=30;b.navy=2;b.subs=0;s.seaWar(w);assert.equal(w.blk.by,'A');a.navy=2;a.subs=0;b.navy=3;s.seaWar(w);assert(!w.blk);
}
{ /* older campaigns: the single flagship becomes a named ship, and the other version's own books still read */
 const {s,a}=world('old');a.navy=9;a.projectsAI=[1,0,2];a.deckRepair=s.S.day+40;
 const s2=reload(s),n=s2.n(a.i);assert.equal(s2.carriers(n).length,1);assert(!s2.carrierReady(n));assert.deepEqual(n.projectsAI,[0,0,2]);s2.S.day+=41;assert(s2.carrierReady(n));
 const {s:t,a:c,b:d}=world('fork');Object.assign(c,{navy:7,subs:4,cv:[{id:2,nm:'Resolute',hp:.8,air:.5,d:0}],cvN:2,cvq:[{nm:'Unity',d:0,due:60}],cvLost:['Vigilant'],navLog:[{d:1,vs:d.i,win:true,where:'Cape',lost:{dd:0,ss:0,cv:0},sank:{dd:2,ss:0,cv:0},cmd:true}]});
 const w={id:9,A:[c.i],B:[d.i],cas:{},nm:'the test war',why:['x'],ws:0,days:0,pt:0,goal:d.cap,sea:64,blk:{by:'A',d:0},nb:2};t.S.wars.push(w);t.S.navalQ=[{id:44,w:9,a:c.i,b:d.i,r:d.cap,d:0,seek:false}];t.S.day=30;
 const u=reload(t);assert(Math.abs(u.seaLead(u.S.wars[0]))<=.8);assert(u.seaPending());for(let i=0;i<120;i++){u.step();u.drain();while(u.S.dec.length)u.decide(0)}
 assert.equal(u.n(c.i).cv.length,2);assert(Number.isFinite(u.n(c.i).ec.tre));
}
{ /* ten years of a busy world: nothing breaks, navies stay in sensible numbers */
 const s=D.newGame({seed:'decade',shape:6,me:0});s.S.me.auto=1;let battles=0;
 for(let i=0;i<3600;i++){s.step();for(const e of s.drain())if(e.t==='seaDone')battles++;while(s.S.dec.length)s.decide(0)}
 for(const n of s.live()){assert(Number.isInteger(n.navy??0)&&(n.navy??0)>=0&&(n.navy??0)<90,n.name+' '+n.navy);assert(Number.isInteger(n.subs??0)&&(n.subs??0)>=0);for(const c of n.cv||[])assert(c.hp>=0&&c.hp<=1)}
 console.log('Ten years: '+battles+' battles at sea, '+s.live().filter(n=>n.cv?.length).length+' navies with a carrier, '+D.sum(s.live().map(n=>n.subs||0))+' submarines');
}
console.log('Submarines, single-ship orders, honest odds, carriers, blockades, calls to battle and older campaigns passed');
