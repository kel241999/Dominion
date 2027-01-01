/* Orbital encounters. Ratings are game units. No renderer, DOM or wall clock.
   Save only construction, inventory, readiness and the last few encounters. */
(function(D){
'use strict';
const M=D.Sim.prototype;
const types=D.orbitTypes={
 drone:{name:'Interceptor drones',role:'Fast against bots',cost:3,chips:1,metal:1,days:30,run:.04,max:5,beats:'bot',power:2},
 bot:{name:'Guard bots',role:'Protect satellites and counter spacecraft',cost:5,chips:1,metal:2,days:60,run:.06,max:4,beats:'craft',power:2},
 craft:{name:'Combat spacecraft',role:'Break up drone formations',cost:9,chips:2,metal:3,days:90,run:.12,max:3,beats:'drone',power:4}
};
const keys=Object.keys(types),empty=()=>({drone:0,bot:0,craft:0});
const inventory=n=>n?.space?.fleet||empty();
const count=f=>f.drone+f.bot+f.craft;
const sats=n=>(n?.space?.war||0)+(n?.space?.surv||0);
const active=n=>n?.alive&&n.branches?.space&&n.nationalAI;
function lock(s,n){
 if(!n?.alive||s.n(n.i)!==n)return 'Government unavailable';
 if(s.isMe(n.i)&&!s.authorizeTreasury(n))return 'Head of government required';
 if(!n.branches?.space)return 'Establish Space Force';
 if(!n.nationalAI)return 'National AI required';
 return ''
}
M.orbitBuildLock=function(n,k){
 if(!Object.hasOwn(types,k))return 'Unknown unit';
 const reason=lock(this,n);if(reason)return reason;
 const spec=types[k],q=n.space?.yard,stock=n.hz?.stock;
 if(q)return 'Yard busy until '+this.date(q.due);
 if(inventory(n)[k]>=spec.max)return 'At capacity';
 if(n.ec.tre<spec.cost)return 'Need $'+spec.cost+'B';
 if((stock?.chips||0)<spec.chips)return 'Need '+spec.chips+' chips';
 if((stock?.metal||0)<spec.metal)return 'Need '+spec.metal+' metal';
 return ''
};
M.buildOrbiter=function(n,k){
 if(this.orbitBuildLock(n,k))return false;
 const t=types[k],sp=this.space(n);
 D.payOnce(n,'space',t.cost);n.hz.stock.chips-=t.chips;n.hz.stock.metal-=t.metal;
 sp.yard={k,due:this.S.day+t.days};
 return true
};
const books=M.books;
M.books=function(n,L){
 const b=books.call(this,n,L),f=n.space?.fleet;
 if(f)b.xb.space=(b.xb.space||0)+keys.reduce((v,k)=>v+types[k].run*f[k],0);
 return b
};
M.orbitFightLock=function(a,b,goal){
 const why=lock(this,a);if(why)return why;
 if(!b?.alive||b===a||this.n(b.i)!==b)return 'Choose an opponent';
 const w=this.war(a.i,b.i);
 if(!w||w.civil||w.unEnd||this.cfire(a.i,b.i)||this.isNeu(a.i)||this.isNeu(b.i)||this.P(a.i,b.i).al)return 'No active war';
 if(!['fleet','war','surv'].includes(goal))return 'Unknown mission';
 if(!count(inventory(a)))return 'Build a fleet first';
 if(a.space.ready>this.S.day)return 'Ready '+this.date(a.space.ready);
 if(goal==='fleet'?!count(inventory(b)):!b.space?.[goal])return 'No target in orbit';
 return ''
};
// Both sides fire from the same round snapshot. The damaged side loses at
// most one unit per round. An intact guard can absorb an entire satellite raid.
function volley(f,foe,guard,rng){
 const targets=keys.filter(k=>foe[k]);if(!targets.length||!count(f))return '';
 let power=guard,focus='',best=-1;
 for(const k of keys)if(f[k]){
  const t=types[k],adv=foe[t.beats]>0;
  power+=f[k]*(t.power+(adv?1.4:0));
  if(adv&&f[k]>best){focus=t.beats;best=f[k]}
 }
 const target=focus||rng.pick(targets),armor=target==='craft'?5:target==='bot'?3:2;
 return rng.chance(Math.min(.93,power/(power+armor+1)))?target:''
}
function record(sp,r){
 const recent=sp.encounters??=[];recent.unshift(r);recent.length=Math.min(recent.length,6)
}
M.fightOrbit=function(a,b,goal){
 if(this.orbitFightLock(a,b,goal))return null;
 const day=this.S.day,A=a.space,B=b.space,rng=new D.Rng([this.S.seed,'orbit',day,a.i,b.i,goal].join('/'));
 const f=A.fleet,g=B.fleet||empty(),online=!!active(b);
 const r={day,a:a.i,b:b.i,goal,start:[{...f},{...g}],rounds:[],sat:'',online};
 for(let i=0;i<3&&count(f)&&count(g);i++){
  const lossB=volley(f,g,0,rng),lossA=online?volley(g,f,g.bot*.9,rng):'';
  if(lossB)g[lossB]--;if(lossA)f[lossA]--;
  r.rounds.push([lossA,lossB])
 }
 if(goal!=='fleet'&&count(f)&&(!online||!g.bot)){
  const force=f.drone+f.bot+f.craft*2,def=online?count(g)*1.5+B.war:0;
  if(rng.chance(force/(force+def))){B[goal]--;r.sat=goal}
 }
 r.loss=[count(r.start[0])-count(f),count(r.start[1])-count(g)];
 r.success=goal==='fleet'?r.loss[1]>0&&(!count(g)||r.loss[1]>r.loss[0]):!!r.sat;
 A.ready=day+30;record(A,r);record(B,r);
 this.news('battle',[a.i,b.i],a.name+' and '+b.name+' clash in orbit',[
  a.name+' lost '+r.loss[0]+' fleet units. '+b.name+' lost '+r.loss[1]+'.',
  r.sat?b.name+' lost a '+(r.sat==='war'?'warfare':'surveillance')+' satellite.':goal==='fleet'?'Both sides pulled back.':'The satellite survived.'
 ],{i:2});
 return r
};
M.orbitLaunches=function(){
 for(const n of this.live()){
  const sp=n.space,q=sp?.yard;
  if(!q||q.due>this.S.day||!active(n))continue;
  const f=sp.fleet??=empty();f[q.k]++;delete sp.yard;
  if(this.isMe(n.i))this.news('tech',n.i,types[q.k].name+' deployed','Your orbital fleet is on guard. Open Space Force to issue orders.',{i:2})
 }
};
const day=M.dayParts;
M.dayParts=function*(){
 const d=this.S.day;yield*day.call(this);
 if(this.S.day!==d)this.orbitLaunches()
};
const month=M.spaceMonth;
M.spaceMonth=function(){
 month.call(this);this.orbitLaunches();
 const live=this.live();
 for(const n of live){
  if(this.isMe(n.i)||!n.nationalAI)continue;
  const war=this.atWar(n.i);
  if(!n.branches?.space&&war&&n.ec.tre>32&&!this.branchLock(n,'space'))this.foundBranch(n,'space');
  if(!active(n))continue;
  const f=inventory(n),rng=new D.Rng([this.S.seed,'fleet',this.S.day,n.i].join('/'));
  if(n.ec.tre>24&&!n.space?.yard&&count(f)<(war?7:2)&&rng.chance(war?.84:.24)){
   const k=(f.drone?['bot','craft','drone']:['drone','bot','craft'])
    .sort((a,b)=>f[a]-f[b]).find(k=>!this.orbitBuildLock(n,k));
   if(k)this.buildOrbiter(n,k)
  }
  if(!war||!count(f)||!rng.chance(.38))continue;
  const enemies=live.filter(b=>b!==n&&(count(inventory(b))||sats(b))&&this.war(n.i,b.i));
  for(const b of rng.shuffle(enemies)){
   const target=count(inventory(b))?'fleet':b.space.war?'war':'surv';
   if(this.fightOrbit(n,b,target))break
  }
 }
};
})(globalThis.D);
