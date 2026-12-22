/* CIA missions abroad, the FBI at home, and the teams that defend home soil */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const make=(seed='spies')=>{const s=D.newGame({seed,shape:6,me:0}),a=s.me,b=s.live().find(n=>n!==a&&s.coastal(n.i)&&D.GOV[n.gov].demo);a.ec.tre=b.ec.tre=80;return {s,a,b}};
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G),sure=(s,v,f)=>{const c=s.r.chance;s.r.chance=()=>v;try{return f()}finally{s.r.chance=c}};
const run=(s,a,b,k,win=true)=>{const l=s.spyLock(a,b,k);assert.equal(l,'',k+': '+l);assert(s.spyLaunch(a,b,k));const z=a.spyOps.at(-1);s.S.day=z.due;let first=true;const c=s.r.chance;/* the first roll is success, the second is exposure */s.r.chance=()=>{const v=first?win:!win;first=false;return v};try{s.spyDay()}finally{s.r.chance=c}assert(!a.spyOps.includes(z))};
{ /* every mission does what its card says */
 const {s,a,b}=make();assert.equal(s.spyLock(a,b,'net'),'Establish the CIA first');a.cia=true;assert.equal(s.spyLock(a,b,'mole'),'Needs an agent network at level 1');
 const cash=a.ec.tre;run(s,a,b,'net');assert.equal(a.net[b.i],1);assert(Math.abs(a.ec.tre-(cash-1))<1e-9);assert.equal(a.ec.oq.espionage,1);
 const vague=s.est(a.i,b.i,50,'navy');run(s,a,b,'mole');assert(a.moles[b.i]>s.S.day);assert.deepEqual(s.est(a.i,b.i,50,'navy'),{lo:50,hi:50,mid:50,ok:1});assert(vague.hi-vague.lo>0);
 b.navy=8;b.subs=3;run(s,a,b,'fleet');assert(a.trk[b.i]>s.S.day);assert(Math.abs(s.fleetPower(a,b)/s.fleetPower(a)-1.15)<1e-9);
 a.navy=8;const f=s.seaFight(a.i,b.i);assert(f.units.filter(u=>u.k==='sub'&&u.s===1).every(u=>u.vis),'a tracked fleet cannot hide its submarines');
 s.S.day+=40;const st=b.stab;run(s,a,b,'split');assert(b.stab<st);
 const c=s.bestFriend(b,a),op=s.O(c.i,b.i);run(s,a,b,'smear');assert(s.O(c.i,b.i)<op);
 b.nq=[{d:s.S.day+90,k:2,t:'dd'}];b.cvq=[{nm:'Slip',d:0,due:s.S.day+300}];const due=b.cvq[0].due;run(s,a,b,'yard');assert.equal(b.nq.length,0);assert.equal(b.cvq[0].due,due+180);
 b.tech.sig=a.tech.sig+3;const p=a.tech.p;run(s,a,b,'tech');assert(a.tech.p>p);
 s.S.day+=40;run(s,a,b,'net');const r=s.fieldReady(b);run(s,a,b,'general');assert(Math.abs(s.fieldReady(b)/r-.85)<1e-9);
 assert(a.spyLog.length>=8&&a.spyLog.every(z=>z.ok));assert(s.spyLock(a,b,'general').length>0);
 const t=reload(s);assert.deepEqual(t.me.net,a.net);assert.deepEqual(t.me.moles,a.moles);
}
{ /* getting caught costs you there, and a double agent springs the trap */
 const {s,a,b}=make('caught');a.cia=b.cia=b.fbi=true;a.net={[b.i]:2};const op=s.O(b.i,a.i),t=s.P(a.i,b.i).t;run(s,a,b,'net',false);assert.equal(a.net[b.i],1);assert(s.O(b.i,a.i)<op);assert(s.P(a.i,b.i).t>t);assert(!a.spyLog[0].ok);
 s.S.day+=120;assert(s.fbiLaunch(b,'dbl'));s.S.day+=31;s.spyDay();assert(b.dbl>s.S.day);const e=s.est(a.i,b.i,40,'navy');assert(e.mid>0&&!e.ok);
 a.spyCd={};assert(s.spyLaunch(a,b,'net'));s.S.day=a.spyOps[0].due;const c=s.r.chance;s.r.chance=()=>true;s.spyDay();s.r.chance=c;assert.equal(a.net[b.i],0,'the double agent ruined it');assert.equal(b.dblCharge,0);
}
{ /* a mole hunt clears the ministries and names the country behind it */
 const {s,a,b}=make('hunt');a.fbi=b.cia=true;b.net={[a.i]:3};b.moles={[a.i]:s.S.day+300};assert(s.fbiLaunch(a,'hunt'));s.S.day+=46;sure(s,true,()=>s.spyDay());assert.equal(b.net[a.i],0);assert(!b.moles[a.i]);assert.equal(a.caught,1);assert(s.fbiLock(a,'hunt').startsWith('Next one'));
}
{ /* odds stay honest: what the card says is what happens */
 const {s,a,b}=make('odds');a.cia=true;a.net={[b.i]:1};let said=0,won=0;const n=1500;for(let i=0;i<n;i++){a.net[b.i]=1;a.spyCd={};a.spyOps=[];a.ec.tre=80;b.dbl=0;const q=s.spyOdds(a,b,'smear');said+=q.success;assert(s.spyLaunch(a,b,'smear'));const z=a.spyOps[0];z.due=s.S.day;const k=a.spyLog?.length||0;a.spyLog=[];s.spyDay();won+=a.spyLog[0].ok}
 console.log('Missions, said and won:',(said/n).toFixed(2),(won/n).toFixed(2));assert(Math.abs(said/n-won/n)<.045);
}
{ /* on your own ground the FBI and CIA fight beside the army, for free, and need time after a loss */
 const s=D.newGame({seed:'soil',shape:6,me:0}),n=s.me,x=s.S.R[n.cap],foe=s.live().find(b=>b!==n);n.fbi=n.cia=true;foe.fbi=foe.cia=true;
 s.S.wars.push({id:3,A:[foe.i],B:[n.i],cas:{},nm:'the test war',why:['x'],ws:0,days:0,pt:0,goal:x.id});
 const a=s.newArmy(foe.i,x.id,[s.unit('inf',10),s.unit('arm',10)]);for(const z of s.S.armies)if(z.n===n.i)z.r=s.own(n.i).find(q=>q.id!==x.id)?.id??z.r;const g=[s.unit('def',10)];
 s.fight(a,[],x,g);const f=s.S.fights.at(-1);assert.deepEqual(f.ag.B.map(u=>u.t),['fbi','fbi','cia']);assert(!f.ag.A,'the attacker is far from home');
 const p=s.sidePow(f,'B'),ag=f.ag;delete f.ag;assert(p>s.sidePow(f,'B'));f.ag=ag;
 const b=D.battleFrom(s,f,'B');assert(b.roster(0).fbi.n===2&&b.roster(0).cia.n===1);b.supply[0]=2500;for(let i=0;i<40;i++)b.aiPlace(0,0);for(const t of D.agents){const u=b.units.find(u=>u.s===0&&u.t===t);assert(u&&u.hp>0&&u.dm>0,t);assert.equal(b.upg(u).length,2)}
 b.start();for(let i=0;i<900;i++){b.step(1/30);b.brain(0,1/30);b.drain()}assert(b.units.every(u=>Number.isFinite(u.x+u.y+u.hp)));
 const hp=Object.fromEntries([...f.ag.B,...f.g,...a.u].map(u=>[u.i,f.ag.B.includes(u)?0:.8]));const rep=s.settle(f,{win:true,hp,xp:{}});assert(rep);assert(n.fbiDown>s.S.day&&n.ciaDown>s.S.day);assert.equal(s.agentUnits(n,x,foe).length,0);s.S.day+=61;assert.equal(s.agentUnits(n,x,foe).length,3);
 assert.equal(s.agentUnits(n,s.S.R[foe.cap],foe).length,0);assert.equal(D.service('fbi'),'special');
}
{ /* eight years with everyone spying on everyone */
 const s=D.newGame({seed:'shadow',shape:6,me:0});s.S.me.auto=1;s.me.cia=s.me.fbi=true;let k=0;const l=s.spyResolve;s.spyResolve=function(a,z){k++;return l.call(this,a,z)};
 for(let i=0;i<2880;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}
 for(const n of s.live()){assert((n.spyOps||[]).length<=3);assert((n.spyLog||[]).length<=14);assert(Number.isFinite(n.ec.tre)&&Number.isFinite(n.stab));for(const v of Object.values(n.net||{}))assert(v>=0&&v<=3)}
 console.log('Eight years: '+k+' missions by computer nations');assert(k>3);
}
console.log('Missions, exposure, double agents, mole hunts, honest odds and home-soil teams passed');
