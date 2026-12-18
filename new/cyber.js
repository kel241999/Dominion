/* Cyber operations are timed orders between simulated nations.
   Only the attacker stores the order. Public reports require attribution. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const ops=D.cyberOps={
 market:{name:'Exchange shock',cost:1,penalty:0,effect:'Subtract 8 percentage points from the next monthly stock return. All holders share the loss.'},
 labs:{name:'Research blackout',cost:1.5,penalty:5,effect:'Pause core and specialist research for two monthly cycles. Existing progress stays intact.'},
 army:{name:'Command disruption',cost:2,penalty:10,effect:'Cut effective readiness by 15% in new battles and automatic combat for 60 days.'}
};
const state=n=>n.cyber??={};
const enabled=n=>n.cia||D.hasSystem(n,'net');
const shielded=(s,n)=>n.cyber?.shield>s.S.day;
const eligible=(s,n)=>n?.alive&&s.n(n.i)===n;
const origin=n=>n.rebel?.d||0;
const duration=n=>n.nationalAI?15:30;
M.cyberActive=function(n,k){
 const hit=n.cyber?.hit;
 return hit?.k===k&&hit.until>=this.S.day;
};
M.fieldReady=function(n){return n.mil.ready*(n.hz?.dry?.65:1)*(this.cyberActive(n,'army')?.85:1)};
M.cyberIncoming=function(n){
 return this.S.N.find(a=>a.alive&&a.cyber?.order?.id===n.i&&a.cyber.order.origin===origin(n))?.cyber.order;
};
function protectedByTreaty(s,a,b){
 const p=s.P(a.i,b.i),day=s.S.day;
 if(p.al||s.partners(a.i).includes(b.i))return 'Allied nation';
 if(s.war(a.i,b.i)?.cf>day||p.tu>day||p.na>day)return 'Ceasefire or nonaggression pact';
 if(s.isNeu(a.i)||s.isNeu(b.i))return 'Neutrality in force';
 return '';
}
M.cyberTargetLock=function(a,b){
 if(!eligible(this,a)||!eligible(this,b)||a===b)return 'Invalid target';
 const peace=protectedByTreaty(this,a,b);
 if(peace)return peace;
 if(this.cyberIncoming(b))return 'Already targeted';
 if(b.cyber?.safe>this.S.day)return 'Recovering until '+this.date(b.cyber.safe);
 return '';
};
function lock(s,a,b,k){
 if(!Object.hasOwn(ops,k))return 'Unknown order';
 const why=s.cyberTargetLock(a,b);
 if(why)return why;
 if(s.isMe(a.i)&&!s.authorizeTreasury(a))return 'Head of government required';
 if(!enabled(a))return 'Establish the CIA or equip Cyber command';
 if(a.cyber?.order)return 'Operation in progress';
 if(a.cyber?.next>s.S.day)return 'Next launch on '+s.date(a.cyber.next);
 if(!(a.ec.tre>=ops[k].cost))return 'Insufficient cash';
 return '';
}
// Separate rolls allow an attack to be both successful and publicly exposed.
M.cyberOdds=function(a,b,k){
 const defense=(b.fbi?10:0)+(b.sweep>this.S.day?12:0)+(D.hasSystem(b,'guard')?15:0)
  +(shielded(this,b)?30:0)+(b.nationalAI?5:0);
 const skill=Math.min(12,3*(a.spy||0))+Math.round((a.intel?.[b.i]||0)/10)+(D.hasSystem(a,'net')?10:0);
 return {success:C(60+skill-ops[k].penalty-defense,5,95),
  trace:C(30+ops[k].penalty+Math.round(defense*.6)-Math.round(skill*.5),8,90)};
};
M.cyberQuote=function(a,b,k){
 const why=lock(this,a,b,k);
 if(why)return {why};
 return {...this.cyberOdds(a,b,k),due:this.S.day+duration(a),cost:ops[k].cost};
};
const canShield=(s,n)=>s.horizon(n).stock.chips>0&&eligible(s,n)&&(!s.isMe(n.i)||s.authorizeTreasury(n))&&!shielded(s,n)&&n.ec.tre>=.5;
function shield(s,n){
 if(!canShield(s,n))return false;
 n.hz.stock.chips--;D.payOnce(n,'cyberOps',.5);state(n).shield=s.S.day+180;return true;
}
M.cyberShield=function(n){return this.authorizeTreasury(n)&&shield(this,n)};
D.DEC.cyberAlert={
 t:()=> 'Cyberattack detected',
 x:(s,n,d)=>'An unknown rival has targeted us. '+ops[d.kind].name+' is due '+s.date(d.due)+'. If successful, the attack will '+ops[d.kind].effect.replace(/^./,c=>c.toLowerCase()),
 o:[
  ['Raise the shield · $500M','Cut their success chance by up to 30 points and improve attribution for 180 days.',
   (s,n,d)=>{if(n.i===d.id)s.cyberShield(n)},(s,n,d)=>n.i===d.id&&canShield(s,n)],
  ['Rely on current defenses','Keep your cash and let existing safeguards handle the attack.',()=>{}]
 ]
};
function launch(s,a,b,k){
 const q=s.cyberQuote(a,b,k);if(q.why)return false;
 D.payOnce(a,'cyberOps',q.cost);
 const c=state(a);
 c.order={id:b.i,k,due:q.due,origin:origin(b)};
 c.next=s.S.day+120;
 if(s.isMe(b.i)){
  if(s.authorizeTreasury(b)&&!shielded(s,b)){
   s.S.dec.push({k:'cyberAlert',id:b.i,kind:k,due:q.due});s.emit('decision');
  }else s.emit('toast','Cyberattack incoming · '+ops[k].name+' · '+s.date(q.due));
 }else if(b.ec.tre>8&&canShield(s,b)&&s.r.chance(.15+.25*b.leader.t.cau))shield(s,b);
 return true;
}
M.launchCyber=function(a,b,k){return this.authorizeTreasury(a)&&launch(this,a,b,k)};
function log(s,n,title,info){
 if(!s.isMe(n.i))return;
 const list=state(n).log??=[];
 list.unshift({day:s.S.day,title,info});list.length=Math.min(8,list.length);
 s.emit('toast',title+' · '+info);
}
function resolve(s,a,b,k){
 const day=s.S.day,q=s.cyberOdds(a,b,k),z=ops[k],c=state(b);
 const hit=s.r.chance(q.success/100),traced=s.r.chance(q.trace/100);
 // A nation only faces one order at a time and gets four months to recover.
 c.safe=day+120;
 if(hit)c.hit={k,until:k==='market'?day+30-day%30:day+60};
 const result=hit?'Succeeded':'Blocked';
 if(traced){
  const p=s.P(a.i,b.i);
  p.t=C(p.t+18,0,100);s.op(b.i,a.i,-15);s.mem(b.i,a.i,'spy',-12,a.name+' launched a cyberattack',36);
  s.news('inc',[b.i,a.i],b.name+' traces cyberattack to '+a.name,
   [z.name+' · '+result+'.','Diplomatic relations deteriorate.'],{i:2});
 }
 const timing=hit?' · '+(k==='market'?'Close ':'Until ')+s.date(c.hit.until):'';
 log(s,a,z.name+' · '+b.name,result+(traced?' · Exposed':' · Untraced')+timing);
 log(s,b,z.name+' · '+(hit?'Hit':'Blocked'),(traced?a.name:'Source unknown')+timing);
}
M.cyberDay=function(){
 const day=this.S.day;
 for(const a of this.S.N){
  const c=a.cyber;if(!c)continue;
  if(!a.alive){delete a.cyber;continue}
  // Monthly processing precedes this clock, including on the last affected day.
  if(c.hit&&day>=c.hit.until)delete c.hit;
  const o=c.order;if(!o)continue;
  const b=this.n(o.id);
  if(!b?.alive||origin(b)!==o.origin||protectedByTreaty(this,a,b)){
   delete c.order;log(this,a,ops[o.k].name+' · Aborted','Target unavailable or protected. Funds spent.');
   if(b?.alive&&origin(b)===o.origin)log(this,b,'Incoming attack canceled','Diplomatic protection');
  }else if(day>=o.due){
   delete c.order;resolve(this,a,b,o.k);
  }
 }
};
M.cyberMonth=function(){
 const day=this.S.day;
 if(day<180||day%90||!this.S.set.aggr)return;
 const nations=this.live();
 for(const a of nations){
  if(this.isMe(a.i)||!enabled(a)||a.ec.tre<8||a.cyber?.order||a.cyber?.next>day)continue;
  const targets=nations.filter(b=>b!==a&&(this.war(a.i,b.i)||this.P(a.i,b.i).t>=65)&&!this.cyberTargetLock(a,b));
  if(!targets.length||!this.r.chance(C(.14*this.S.set.aggr,0,.6)))continue;
  const b=this.r.weighted(targets,b=>this.war(a.i,b.i)?4:1);
  launch(this,a,b,this.war(a.i,b.i)&&this.r.chance(.6)?'army':this.r.pick(['labs','market']));
 }
};
})(globalThis.D);
