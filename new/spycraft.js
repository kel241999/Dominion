/* The CIA and FBI at full stretch. The CIA builds agent networks, plants moles, steals research, tracks fleets, funds
   oppositions, forges papers, burns shipyards and turns generals. The FBI hunts the moles other nations plant here
   and runs double agents. Rivals do all of it too. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.SPY={
 net:{n:'Build an agent network',cost:1,days:45,odds:.64,trace:.16,s:'Recruit sources in their ministries. Each level, up to three, sharpens what you know about them and helps every other operation there.'},
 fleet:{n:'Track their fleet',cost:1,days:30,odds:.66,trace:.14,coast:1,s:'Follow their warships for six months. Exact numbers, +15% in every battle at sea against them, and their submarines show on your screen.'},
 tech:{n:'Steal research',cost:1.5,days:60,odds:.5,trace:.24,need:1,s:'Copy their lab notes. Your current research program jumps ahead.'},
 mole:{n:'Plant a mole in their cabinet',cost:2.5,days:75,odds:.42,trace:.28,need:1,s:'For a year you see their army, fleet and treasury exactly, you fight them 5% better, and you hear when their cabinet talks of war with you.'},
 split:{n:'Fund their opposition',cost:2,days:60,odds:.5,trace:.32,demo:1,s:'Quiet money and leaks for the other side. Their government loses support for a year.'},
 smear:{n:'Spread forged papers',cost:1,days:45,odds:.56,trace:.22,s:'Documents “prove” they spied on their closest friend. That friendship cools fast.'},
 yard:{n:'Sabotage their shipyards',cost:1.5,days:45,odds:.48,trace:.27,coast:1,s:'Fires in their docks. Ships on order are lost and a carrier being built slips six months.'},
 general:{n:'Turn one of their generals',cost:3,days:90,odds:.38,trace:.3,need:2,s:'A general on your payroll. Their armies fight at 85% readiness for six months.'}
};
D.FBI={
 hunt:{n:'Hunt for moles',cost:1,days:45,s:'Search the ministries for foreign agents. Every network and mole found is shut down, and the country behind it is named in public.'},
 dbl:{n:'Run a double agent',cost:1.5,days:30,s:'Feed rivals false reports for a year. They overrate your forces by 30%, and the next operation against you fails and is traced.'}
};
const FIELD={ind:'industry',soc:'society',mil:'arms',sig:'signals'};
/* the same operations, as the country on the receiving end would put it */
const AIM={net:'build a spy network here',fleet:'track our fleet',tech:'steal our research',mole:'plant a mole in our cabinet',split:'fund our opposition',smear:'spread forged papers about us',yard:'sabotage our shipyards',general:'turn one of our generals'};
M.spySlots=function(a){return a.nationalAI?3:2};
M.techGap=function(a,b){let best=null;for(const k of Object.keys(D.TECH)){const d=(b.tech[k]||0)-(a.tech[k]||0);if(d>0&&(!best||d>best.d))best={k,d}}return best};
M.spyLock=function(a,b,k){
 const o=D.SPY[k],day=this.S.day;if(!o||!b?.alive||!a?.alive||a===b)return 'Unavailable';
 if(!a.cia)return 'Establish the CIA first';
 if(this.isMe(a.i)&&!this.authorizeTreasury(a))return 'Only the head of government can authorize it';
 if(o.need&&(a.net?.[b.i]||0)<o.need)return `Needs an agent network at level ${o.need}`;
 if(o.coast&&!this.coastal(b.i))return 'They have no coast';
 if(o.demo&&!D.GOV[b.gov].demo)return 'They hold no free elections';
 if(k==='net'&&(a.net?.[b.i]||0)>=3)return 'Network at full strength';
 if(k==='mole'&&a.moles?.[b.i]>day)return 'A mole is already in place';
 if(k==='fleet'&&a.trk?.[b.i]>day)return 'Already tracking them';
 if(k==='tech'&&!this.techGap(a,b))return 'Their labs are not ahead of yours';
 if(k==='yard'&&!(b.nq?.length||b.cvq?.length))return 'Their shipyards are idle';
 if(k==='general'&&b.turned>day)return 'A general there already works for someone';
 if((a.spyOps||[]).some(z=>z.b===b.i&&z.k===k))return 'Already under way';
 if((a.spyOps||[]).length>=this.spySlots(a))return 'Every field team is busy';
 if((a.spyCd?.[k+'_'+b.i]||0)>day)return 'Your people are lying low until '+this.date(a.spyCd[k+'_'+b.i]);
 if(a.ec.tre<o.cost)return 'Needs $'+o.cost+'B';
 return '';
};
M.spyOdds=function(a,b,k){
 const o=D.SPY[k],day=this.S.day,net=a.net?.[b.i]||0,ci=this.ciTier?this.ciTier(b):0,surv=this.L(b,'surv')-2;
 return {success:C(o.odds+.05*(a.spy||0)+.06*net+(a.nationalAI?.05:0)+.025*((a.tech.sig||0)-(b.tech.sig||0))-(b.fbi?.08:0)-(b.sweep>day?.08:0)-.03*ci-.035*surv,.08,.92),
  trace:C(o.trace+.05*ci+(b.fbi?.05:0)+(b.sweep>day?.06:0)-.04*net-.03*(a.spy||0)+.03*surv,.04,.8)};
};
M.spyLaunch=function(a,b,k){
 if(this.spyLock(a,b,k))return false;
 const o=D.SPY[k];D.payOnce(a,'espionage',o.cost);
 (a.spyOps??=[]).push({k,b:b.i,d:this.S.day,due:this.S.day+Math.round(o.days*(a.nationalAI?.6:1)),...this.spyOdds(a,b,k)});
 return true;
};
M.fbiLock=function(n,k){
 const o=D.FBI[k],day=this.S.day;if(!o||!n?.alive)return 'Unavailable';
 if(!n.fbi)return 'Establish the FBI first';
 if(k==='dbl'&&!n.cia)return 'Needs the CIA as well';
 if(this.isMe(n.i)&&!this.authorizeTreasury(n))return 'Only the head of government can authorize it';
 if((n.fbiOps||[]).some(z=>z.k===k))return 'Already under way';
 if(k==='dbl'&&n.dbl>day)return 'A double agent is working until '+this.date(n.dbl);
 if((n.fbiCd?.[k]||0)>day)return 'Next one from '+this.date(n.fbiCd[k]);
 if(n.ec.tre<o.cost)return 'Needs $'+o.cost+'B';
 return '';
};
M.fbiLaunch=function(n,k){if(this.fbiLock(n,k))return false;D.payOnce(n,'espionage',D.FBI[k].cost);(n.fbiOps??=[]).push({k,due:this.S.day+D.FBI[k].days});return true};
M.spyNote=function(n,title,text,ok){if(!this.isMe(n.i))return;const L=n.spyLog??=[];L.unshift({d:this.S.day,t:title,x:text,ok:ok?1:0});if(L.length>14)L.length=14;this.emit('toast',title)};
M.bestFriend=function(b,a){let c=null,v=-1e9;for(const z of this.live()){if(z===a||z===b)continue;const w=this.O(z.i,b.i)+(this.P(z.i,b.i).al?40:0)+(this.partners(b.i).includes(z.i)?30:0);if(w>v){v=w;c=z}}return c};
/* what a success does */
M.spyEffect=function(a,b,k){
 const day=this.S.day,r=this.r;
 if(k==='net'){(a.net??={})[b.i]=Math.min(3,(a.net[b.i]||0)+1);return `The network in ${b.name} now reaches level ${a.net[b.i]}.`}
 if(k==='fleet'){(a.trk??={})[b.i]=day+180;return `Tracking the ${b.adj} fleet until ${this.date(day+180)}: ${this.navy(b)} warships, ${this.subs(b)} submarines, ${this.carriers(b).length} carriers.`}
 if(k==='tech'){const g=this.techGap(a,b);if(!g)return 'Their labs had nothing new.';const t=a.tech,f=t.fo||g.k;t.p+=this.techCost(t[f]||0)*(.45+.1*Math.min(3,g.d));return `Their ${FIELD[g.k]} lab notes are ours. The ${FIELD[f]||'current'} program jumped ahead.`}
 if(k==='mole'){(a.moles??={})[b.i]=day+360;(a.intel??={})[b.i]=Math.max(a.intel[b.i]||0,80);return `A source inside the ${b.adj} cabinet reports to us until ${this.date(day+360)}.`}
 if(k==='split'){this.parPen(b,-.4,'a wave of damaging leaks',12);b.stab=C(b.stab-2,0,100);if(this.isMe(b.i))this.spyNote(b,'Leaks are hurting the government','Someone is feeding the press. The FBI could find out who.',0);return `Leaks and quiet money are hurting the ${b.adj} government.`}
 if(k==='smear'){const c=this.bestFriend(b,a);if(!c)return 'They have no friends worth turning.';this.op(c.i,b.i,-22);const p=this.P(b.i,c.i);p.t=C(p.t+12,0,100);this.mem(c.i,b.i,'spy',-14,`papers showing ${b.name} spied on us`,120);return `${c.name} now believes ${b.name} spied on it.`}
 if(k==='yard'){const n=(b.nq||[]).length;b.nq=[];for(const q of b.cvq||[])q.due+=180;const sunk=Math.min(this.navy(b),r.i(0,2));b.navy=this.navy(b)-sunk;
  if(this.isMe(b.i))this.spyNote(b,'Fire in our shipyards','Ship orders were lost. Investigators suspect sabotage.',0);
  this.news('inc',b.i,`Fires Sweep ${b.adj} Shipyards`,[`${n?D.cap(D.num(n))+' ship order'+(n>1?'s were':' was'):'Work'} lost in the blaze${(b.cvq||[]).length?' and a carrier on the slipway will be months late':''}.`,'Investigators have not ruled out sabotage.'],{i:this.isMe(b.i)||this.isMe(a.i)?2:1,r:b.cap});
  return `The ${b.adj} docks burned. ${n} order${n===1?'':'s'} lost${(b.cvq||[]).length?', a carrier delayed six months':''}.`}
 if(k==='general'){b.turned=day+180;b.turnedBy=a.i;if(this.isMe(b.i))this.spyNote(b,'Our battle plans are leaking','Readiness is down. Someone inside the army may be selling plans.',0);return `A ${b.adj} general works for us now. Their armies fight at 85% readiness until ${this.date(day+180)}.`}
 return '';
};
M.spyExposed=function(a,b,k,turned){
 const p=this.P(a.i,b.i);p.t=C(p.t+15,0,100);this.op(b.i,a.i,-15);this.mem(b.i,a.i,'spy',-16,`${a.adj} spies caught in ${this.year()}`,120);a.rep=C(a.rep-3,0,100);
 if(a.net?.[b.i])a.net[b.i]--;if(k==='mole'&&a.moles)delete a.moles[b.i];
 this.news('inc',[b.i,a.i],turned?`${b.name} Turns ${a.adj} Spies`:this.r.pick([`${b.name} Catches ${a.adj} Agents`,`${a.adj} Spy Ring Broken in ${b.name}`]),[`${turned?'A double agent fed them false reports for months. ':''}Counterintelligence officers in ${this.S.R[b.cap].nm} say the group worked for ${a.name}.`,`${a.name} denies it. ${b.leader.nm} has called in the ambassador.`],{i:this.isMe(a.i)||this.isMe(b.i)?2:1,r:b.cap});
 if(this.isMe(b.i)){this.S.me.pc=C(this.S.me.pc+3,0,150);b.caught=(b.caught||0)+1;this.spyNote(b,`${a.adj} agents caught`,`Our counterintelligence caught agents of ${a.name} trying to ${AIM[k]||'spy on us'}. +3 influence.`,1)}
};
M.spyResolve=function(a,z){
 const b=this.n(z.b),day=this.S.day,o=D.SPY[z.k];
 if(!b?.alive){this.spyNote(a,'Operation called off',`${b?.name||'The target'} no longer exists.`,0);return}
 let ok=this.r.chance(z.success),traced=this.r.chance(ok?z.trace*.6:z.trace),turned=false;
 if(b.dbl>day&&b.dblCharge){b.dblCharge=0;ok=false;traced=true;turned=true}
 if(traced)this.spyExposed(a,b,z.k,turned);
 const txt=ok?this.spyEffect(a,b,z.k):`${o.n} in ${b.name} came to nothing.`;
 (a.spyCd??={})[z.k+'_'+b.i]=day+(ok?30:90);
 this.spyNote(a,(ok?'Success · ':'Failed · ')+o.n,txt+(traced?(turned?' It was a trap: they had a double agent.':ok?' Some of our people were identified, and it cost us there.':' Our people were identified.'):''),ok);
};
M.fbiResolve=function(n,z){
 const day=this.S.day;(n.fbiCd??={})[z.k]=day+(z.k==='dbl'?360:120);
 if(z.k==='dbl'){n.dbl=day+360;n.dblCharge=1;this.spyNote(n,'Double agent in place',`Rivals will overrate our forces until ${this.date(n.dbl)}. The next operation against us will fail.`,1);return}
 const odds=C(.55+.1*(this.ciTier?this.ciTier(n):0)+.04*(n.spy||0),.3,.95);let found=0;
 for(const a of this.live()){if(a===n)continue;const has=a.moles?.[n.i]>day||(a.net?.[n.i]||0)>0||(a.spyOps||[]).some(q=>q.b===n.i);if(!has||!this.r.chance(odds))continue;
  found++;if(a.moles)delete a.moles[n.i];if(a.net)a.net[n.i]=0;a.spyOps=(a.spyOps||[]).filter(q=>q.b!==n.i);
  a.rep=C(a.rep-5,0,100);this.op(n.i,a.i,-12);const p=this.P(a.i,n.i);p.t=C(p.t+12,0,100);this.mem(n.i,a.i,'spy',-14,`a ${a.adj} spy network in our ministries`,120);
  this.news('inc',[n.i,a.i],`${n.name} Unmasks a ${a.adj} Spy Network`,[`Agents were arrested in ${this.S.R[n.cap].nm} after a months-long hunt. Prosecutors say they reported to ${a.name}.`,`${a.name} calls the arrests theater.`],{i:this.isMe(n.i)||this.isMe(a.i)?2:1,r:n.cap})}
 if(this.isMe(n.i)){this.S.me.pc=C(this.S.me.pc+4*found,0,150);n.caught=(n.caught||0)+found;this.spyNote(n,found?`Mole hunt found ${D.num(found)} network${found>1?'s':''}`:'Mole hunt finished',found?`Foreign agents were arrested and named. +${4*found} influence.`:'The ministries look clean, for now.',1)}
};
M.spyDay=function(){
 const day=this.S.day;
 for(const a of this.S.N){
  if(!a.alive)continue;
  if(a.spyOps?.length)a.spyOps=a.spyOps.filter(z=>{if(z.due>day)return true;this.spyResolve(a,z);return false});
  if(a.fbiOps?.length)a.fbiOps=a.fbiOps.filter(z=>{if(z.due>day)return true;this.fbiResolve(a,z);return false});
 }
};
/* what their cabinet says about war with you, as a mole hears it */
M.warTalk=function(b,a){const c=this.casus(b.i,a.i),v=c.v;return {v,lvl:v>.22?'high':v>.08?'rising':v>-.1?'low':'none',why:c.W.slice(0,2).map(w=>w[2])}};
M.spyMonth=function(){
 const S=this.S,day=S.day,r=this.r;
 for(const a of this.live()){
  if(this.isMe(a.i)||!a.cia||(a.spyOps||[]).length>=1||a.ec.tre<6)continue;
  if(!r.chance(.06*(.5+a.leader.t.agg)*(S.set.aggr||1)))continue;
  const F=this.live().filter(b=>b!==a&&!this.pal(a.i,b.i)&&(this.P(a.i,b.i).t>40||S.O[a.i][b.i]<-20||this.war(a.i,b.i)||this.rich(b)));if(!F.length)continue;
  const b=r.pick(F),war=!!this.war(a.i,b.i),ks=Object.keys(D.SPY).filter(k=>!this.spyLock(a,b,k));if(!ks.length)continue;
  this.spyLaunch(a,b,r.weighted(ks,k=>({net:3,fleet:war?2:.5,tech:1.5,mole:1.2,smear:.8,yard:war?1:.3,general:war?1.2:.2,split:.5})[k]));
 }
 for(const n of this.live())if(!this.isMe(n.i)&&n.fbi&&n.ec.tre>5&&r.chance(.03))this.fbiLaunch(n,'hunt');
 /* a mole in their cabinet warns you before they move */
 const me=this.me;if(me)for(const [k,until] of Object.entries(me.moles||{})){const b=this.n(+k);if(!b?.alive||until<=day||this.war(me.i,b.i))continue;
  const t=this.warTalk(b,me);if(t.lvl==='high'&&(me.warned?.[k]||0)<=day){(me.warned??={})[k]=day+150;this.spyNote(me,`Mole: ${b.name} is talking about war`,`Their cabinet blames ${D.list(t.why)||'you'}. Shore up the border or talk to them now.`,0)}}
};
const ri=M.resolveIntel;M.resolveIntel=function(){ri.call(this);this.spyDay()};
const im=M.intelMonth;M.intelMonth=function(){im.call(this);this.spyMonth()};
/* a mole means you know; a network means you know more */
const sure=M.sure;M.sure=function(i,b){const n=this.n(i);if(i!==b&&n?.moles?.[b]>this.S.day)return 100;return Math.min(100,sure.call(this,i,b)+10*(n?.net?.[b]||0))};
const est=M.est;M.est=function(i,b,v,k){
 const n=this.n(i),t=this.n(b);
 if(i!==b&&n?.moles?.[b]>this.S.day&&!(t?.dbl>this.S.day))return {lo:v,hi:v,mid:v,ok:1};
 const e=est.call(this,i,b,v,k);
 if(i!==b&&t?.dbl>this.S.day)return {lo:e.lo*1.3,hi:e.hi*1.3,mid:e.mid*1.3,ok:0};
 return e;
};
const fr=M.fieldReady;M.fieldReady=function(n){return fr.call(this,n)*(n.turned>this.S.day?.85:1)};
const sp=M.sidePow;M.sidePow=function(f,s){const p=sp.call(this,f,s),i=s==='A'?f.an:f.bn,j=s==='A'?f.bn:f.an,n=this.n(i);return n?.moles?.[j]>this.S.day?p*1.05:p};
})(globalThis.D);
