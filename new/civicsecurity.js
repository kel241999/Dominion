/* ==== civicsecurity.js ==== */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,C=D.clamp;
const donors=[['Mira Sol','Port concession',5,2,8],['Ari Venn','Public contract',8,4,12],['Dev Orin','Bank guarantee',12,7,16,true],['Lena Kade','Rail subsidy',6,3,10]];
const headlines=[
 ['opens a shipping hub','suspends port expansion'],
 ['wins an export deal','loses a major contract'],
 ['recapitalizes a bank','warns of a credit squeeze'],
 ['finances a freight line','cancels a rail project']
];
M.investorShock=function(n){
 const z=n.civicSec,r=new D.Rng(this.S.seed+'|investors|'+this.S.mo+'|'+n.i);
 const decision=z?.marketDecision,active=z&&this.S.day<z.until;
 if(decision)delete z.marketDecision;
 if(!decision&&!r.chance(active?.18:.09))return null;
 const i=((active||decision)?z.debt?.i??z.sponsor:null)??r.i(0,donors.length-1);
 const odds=decision==='honor'?.77:decision==='refuse'?.20:active&&z.boost<0?.32:.5;
 const up=r.chance(odds),move=(.065+r.f()*.095)*(up?1:-1);
 return [donors[i][0]+' '+headlines[i][up?0:1],move];
};
const org=['Grey Banner','Cinder League','Hollow Crown'];
const names=['Taren','Iris','Renn','Zora','Vico','Merel','Oren','Keir','Juno','Bren'];
function state(n){
 if(n.civicSec)return n.civicSec;
 const seed=D.hash(n.name);
 return n.civicSec??={service:[0,0,0],until:0,log:'',groups:org.map((title,i)=>({
 title,leader:names[(seed+i)%10]+' '+['Var','Dale','Rho','Senn','Kell'][(seed+i*3)%5],
 power:[22,48,77][i]+seed%13,lock:0}))};
}
D.securityState=state;
function shares(n){
 const d=n.laws.draft.l;
 return d>=4?[50,32,18]:d>=2?[57,33,10]:[66,34,0];
}
M.recordService=function(n,count){
 if(!(count>0))return;
 const z=state(n);
 shares(n).forEach((p,i)=>z.service[i]+=count*p/100);
 if(this.atWar(n.i))n.wear=C(n.wear+count*shares(n)[0]/Math.max(1,this.pop(n.i))*.08,0,100);
};
const vote=M.voteFactor,casus=M.casus,month=M.month;
M.voteFactor=function(n,p){
 const z=n.civicSec;
 const backlash=z?.straitCrisis;
 const shift=backlash&&backlash.until>this.S.day&&backlash.party===p.i?1-.08*(backlash.until-this.S.day)/180:1;
 return vote.call(this,n,p)*shift*(z?.party===p.i&&z.until>this.S.day?1+z.boost/100:1);
};
M.casus=function(a,b){
 const out=casus.call(this,a,b),w=this.n(a).civicSec?.war;
 if(w?.target===b&&w.until>this.S.day){
 const v=.75*(w.until-this.S.day)/360;
 out.W.unshift(['grudge',v,'public demands for a response to '+w.group]);out.v+=v;
 }
 return out;
};
function report(s,n,z,msg){
 z.log=msg;
 if(s.isMe(n.i))s.news('battle',n.i,'National security',[msg],{i:3,hist:true});
}
M.civicOrder=function(n,k,i){
 const z=state(n),day=this.S.day,g=z.groups[i],e=n.ec;
 if(k==='pact'){
 const d=donors[i];if(!d||z.debt||day<z.until)return false;
 D.payIn(n,'civicFunds',d[2]);z.party=this.S.me?.n===n.i?(this.S.me.party??n.pm):n.pm;
 z.sponsor=i;z.until=day+360;z.boost=d[4];z.debt={i,due:day+90};z.notice='';
 }else if(k==='honor'||k==='refuse'){
 if(!z.debt)return false;
 const d=donors[z.debt.i];
 if(k==='honor'&&e.tre<d[3])return false;
 z.sponsor=z.debt.i;z.marketDecision=k;
 if(k==='honor'){
 D.payOnce(n,'civicFunds',d[3]);
 if(d[5]){n.corr=C(n.corr+.09,0,.95);n.appr=Math.max(0,n.appr-5)}
 z.notice=d[0]+' received the favor. Funding continues.';
 }else{z.boost=-6;n.appr=Math.max(0,n.appr-2);z.notice=d[0]+' is funding the opposition.'}
 delete z.debt;
 }else if(k==='guard'){
 if(z.guard||e.tre<3)return false;
 D.payOnce(n,'intelOps',3);z.guard=true;
 }else{
 if(!g||g.power<=0||day<g.lock||!['cia','fbi'].includes(k)||!n[k]||e.tre<1)return false;
 D.payOnce(n,'intelOps',1);g.lock=day+90;
 g.power=Math.max(0,g.power-(k==='cia'?24:15));
 if(k==='fbi'||g.power<65)delete g.plot;
 report(this,n,z,g.title+(g.power?' weakened by the '+k.toUpperCase()+(g.plot?'. Threat remains.':'. No active plot.'):' dismantled. '+g.leader+' detained.'));
 }
 return true;
};
M.securityMonth=function(n){
 const z=state(n),day=this.S.day,sat=this.sats(n,'surv'),r=new D.Rng('security:'+this.S.seed+':'+day+':'+n.i);
 // One regional faction per world. Existing campaigns acquire it on the next monthly tick.
 if(this.S.straitHost==null){
  const ports=this.live().filter(b=>this.coastal(b.i));
  if(ports.length)this.S.straitHost=ports.reduce((a,b)=>D.hash(this.S.seed+'/strait/'+a.i)<D.hash(this.S.seed+'/strait/'+b.i)?a:b).i;
 }
 if(n.i===this.S.straitHost&&!z.groups.some(g=>g.strait))
  z.groups.push({title:'Covenant of the Strait',leader:'Iven Orra',power:88,lock:0,strait:true});
 if(z.debt&&day>=z.debt.due){const who=donors[z.debt.i][0];this.civicOrder(n,'refuse');report(this,n,z,'The favor for '+who+' expired unpaid. '+who+' is now funding the opposition.')}
 // Computer-run governments with a CIA strike the most dangerous group they can reach.
 if(!this.isMe(n.i)&&n.cia&&n.ec.tre>6){
 const k=z.groups.reduce((b,g,i)=>g.power>=75&&day>=g.lock&&(b<0||g.power>z.groups[b].power)?i:b,-1);
 if(k>=0)this.civicOrder(n,'cia',k);
 }
 this.visitorMonth(n,z);
 for(const g of z.groups){
 if(!g.power)continue;
 if(day>=g.lock&&r.chance(.22))g.power=Math.min(100,g.power+(g.strait?5:3));
 if(!g.plot&&g.power>=65&&day>=g.lock&&r.chance(g.strait?.12:.055)){
 const rivals=this.live().filter(b=>b!==n&&this.S.O[b.i][n.i]<-35&&!this.P(n.i,b.i).al);
 g.plot={due:day+90,maritime:!!g.strait,faith:!g.strait&&r.chance(.5),backer:rivals.length&&r.chance(.45)?r.pick(rivals).i:null};
 }
 const p=g.plot;if(!p)continue;
 if(day<p.due){
 if(!p.seen&&(sat||r.chance((n.cia?.22:0)+(n.fbi?.16:0)))){
 p.seen=true;report(this,n,z,(sat?'AI satellite warning':'Agency warning')+' · '+g.title+' threatens '+(p.maritime?'merchant shipping':p.visitor?'a tourist district':p.faith?'a faith community':'a civic building')+' by '+this.date(p.due)+'. Review Military / Intel.');
 }
 if(!this.isMe(n.i)&&p.seen&&n.fbi)this.civicOrder(n,'fbi',z.groups.indexOf(g));
 continue;
 }
 delete g.plot;g.lock=day+360;
 // Every attempt costs the group members, so strength cannot only rise over a long campaign.
 g.power=Math.max(1,g.power-6);
 if(r.chance(Math.min(.94,(p.visitor?this.visitorMarket(n).shield:0)+(z.guard?.38:0)+(n.fbi?.13:0)+(n.cia?.09:0)+(sat?.22:0)+(n.sweep>day?.12:0)))){
 report(this,n,z,g.title+' attack prevented by security services.');continue;
 }
 if(p.maritime){
  z.straitCrisis={until:day+180,party:n.pm};
  const incumbent=n.parties.find(p=>p.i===n.pm);if(incumbent)incumbent.mom-=.14;
  if(!this.isMe(n.i))this.news('inc',n.i,'Merchant traffic disrupted in '+n.name,[g.title+' claimed responsibility. Foreign shippers face six months of disruption at its ports.'],{i:2});
  const h=this.horizon(n);h.relations=C(h.relations-6,0,100);
  n.appr=C(n.appr-3,0,100);
  report(this,n,z,g.title+' claimed a port disruption in the name of its religious charter. Shipping delays and scapegoating hurt community relations. Support for the governing party falls for six months.');
  continue;
 }
 if(p.visitor){
  n.tour.hit=day+180;n.stab=Math.max(0,n.stab-6);n.appr=Math.max(0,n.appr-4);
  report(this,n,z,g.title+' attacked a tourist district. Travel warnings cut arrivals for six months.');
  continue;
 }
 const kind=p.faith?'temple':'seat',x=this.own(n.i).find(x=>x.ctrl===n.i&&x[kind]?.level<2);
 if(x)this.hitSites({...x,[p.faith?'seat':'temple']:null});
 else n.pride=C(n.pride-10,-80,80);
 let msg=g.title+' attacked '+(p.faith?'a faith community':'a public building')+'. ';
 const b=p.backer==null?null:this.n(p.backer);
 if(b?.alive){
 z.war={target:b.i,until:day+360,group:g.title};
 this.op(n.i,b.i,-25);msg+='Confirmed sponsor '+b.name+'. Calls for war are rising.';
 }else msg+='No foreign sponsor confirmed. Citizens demand action against the group.';
 report(this,n,z,msg);
 }
};
M.month=function(){month.call(this);for(const n of this.live())this.securityMonth(n)};
if(!U?.PN)return;
const E=U.esc;
if(U.bookNames)U.bookNames.civicFunds='Private funding and favors';
U.ACT.civic=([k,i])=>{
 const s=U.sim;if(!U.mine()||s.S.me.office!=='head'||!s.civicOrder(s.me,k,+i))return;
 U.hud();U.panel();U.autosave(1);U.toast('Order recorded');
};
function panel(key,render){
 const prev=U.PN[key];U.PN[key]=function(){
 const base=prev();if(!U.mine())return base;
 const s=U.sim,n=s.me,z=state(n),day=s.S.day;
 const btn=(k,i,label,off)=>'<button class="btn" data-a="civic:'+k+':'+i+'" '+(off||s.S.me.office!=='head'?'disabled':'')+'>'+label+'</button>';
 return '<div class="card command">'+render(s,n,z,day,btn)+'</div>'+base;
 };
}
panel('gov_people',(s,n,z,day,btn)=>{
 const total=D.sum(z.service);
 let h='<h3>Class & service</h3><p class="say">New recruits and replacements · '+E(D.LAWS.draft.lv[n.laws.draft.l])+'</p>';
 shares(n).forEach((v,i)=>h+='<div class="row"><b>'+['Lower','Middle','Upper'][i]+' class</b><span>'+v+'% now'+(total?' · '+Math.round(z.service[i]/total*100)+'% to date':'')+'</span></div>');
 h+='<p class="say">Upper class service begins at selective draft. A heavier lower class burden raises wartime fatigue.</p><h3>Billionaire pacts</h3>';
 if(day<z.until)h+='<p>'+E(D.short(n.parties[z.party]))+' vote weight '+(z.boost>0?'+':'')+z.boost+'% until '+s.date(z.until)+'</p>';
 if(z.debt){
 const d=donors[z.debt.i];
 return h+'<p>'+d[0]+' requests '+d[1]+' before '+s.date(z.debt.due)+'. Refusal or expiry costs 2 approval and turns support into a 6% penalty.'+(d[5]?' Corrupt deal · +9 points corruption, −5 approval.':'')+'</p>'+btn('honor',0,'Grant · $'+d[3]+'B',n.ec.tre<d[3])+btn('refuse',0,'Refuse');
 }
 if(z.notice)h+='<p>'+z.notice+'</p>';
 if(day<z.until)return h;
 return h+'<p class="say">One year of campaign support. Treasury receives funds now. A favor is due in 90 days. Sponsors can move the stock market. Granting a favor makes a rally more likely, while refusal raises sell-off risk.</p>'+donors.map(([name,f,c,cost,v,bad],i)=>'<p><b>'+name+'</b> · '+f+' $'+cost+'B'+(bad?' · Corrupt, +9 corruption and −5 approval':'')+'</p>'+btn('pact',i,'Accept $'+c+'B · +'+v+'% vote weight')).join('');
});
panel('mil_intel',(s,n,z,day,btn)=>{
 const sat=s.sats(n,'surv'),host=s.S.straitHost==null?null:s.n(s.S.straitHost);
 const regional=host?.alive&&host!==n?'<p>Covenant of the Strait · '+E(host.name)+' · '+(host.civicSec?.groups.find(g=>g.strait)?.power??88)+'/100 strength</p>':'';
 return regional+'<h3>Terrorist groups &amp; protective intelligence</h3>'+(z.guard?'<b>Secret Service active · +38 points prevention</b>':btn('guard',0,'Establish Secret Service · $3B',n.ec.tre<3))+
 '<p class="say">'+(sat?'AI satellite watch online · 90 days of warning':'For early warning, bring National AI and a surveillance satellite online.')+'</p>'+
 (z.straitCrisis?.until>day?'<p>Port disruption · overseas deliveries −20%. Governing-party vote penalty fades by '+s.date(z.straitCrisis.until)+'.</p>':'')+(z.log?'<p>'+E(z.log)+'</p>':'')+(z.war?.until>day?'<p>War pressure against '+E(s.n(z.war.target).name)+' fades by '+s.date(z.war.until)+'</p>':'')+
 '<p class="say">Groups at 65+ can attack. CIA reduces strength by 24. FBI cancels a plot and removes 15. Each mission locks that group for 90 days.</p>'+
 z.groups.map((g,i)=>'<div style="border-top:1px solid #8298ae44;padding:12px 0"><b>'+g.title+' · '+(g.power?g.power+'/100':'Dismantled')+'</b><p>'+g.leader+(g.strait?' · Sectarian maritime faction seeking religious rule over the strait':'')+(g.plot?.seen?' · ⚠ '+(g.plot.maritime?'Merchant shipping':g.plot.visitor?'Tourist district':g.plot.faith?'Faith community':'Public building')+' · '+s.date(g.plot.due):'')+'</p>'+
 (!g.power?'':day<g.lock?'Available '+s.date(g.lock):['cia','fbi'].map(k=>btn(k,i,k.toUpperCase()+(n[k]?' · $1B':' required'),!n[k]||n.ec.tre<1)).join(''))+'</div>').join('');
});
})(globalThis.D);
