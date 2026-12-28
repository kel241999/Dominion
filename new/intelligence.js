(function(D){
const M=D.Sim.prototype,U=D.ui,A=U.ACT,E=U.esc,C=D.clamp;
M.assignLeaders=function(f){
 const x=this.S.R[f.r],a=this.n(f.an),b=this.n(f.bn),home=x.ctrl===x.owner&&this.war(f.an,x.ctrl);
 const join=(!f.A.some(i=>this.army(i)?.n===this.S.me?.n)||this.S.me?.office!=='head')&&this.r.chance(.12+.52*a.leader.t.agg);
 f.command={A:join&&!a.exile?a.leader.nm:null,B:b.exile?null:home?this.n(x.owner).leader.nm:(x.ctrl===b.i||this.r.chance(.4)?b.leader.nm:null)}
 if(x.id===b.cap&&x.ctrl===b.i&&!b.exile&&!this.isMe(b.i)&&this.r.chance(.35+b.leader.t.cau*.5)){
  const o=this.asylumOptions(b)[0];if(o&&this.evacuate(b,o.b.i,o.cost))f.command.B=null;
 }
};
A.leadfront=()=>{
 const {f,s}=U.bf,m=U.sim.S.me;
 if(U.sim.me.exile||s!=='A'||m.office!=='head'||!U.sim.S.fights.includes(f))return;
 f.command.A=f.command.A?null:U.sim.me.leader.nm;
 U.close(true);U.mBattle({f})
};
D.FRONT_RISK=.1;
const settle=M.settle;
M.settle=function(f,o){
 const m=this.S.me;
 if(m?.office==='head'&&f.command?.A===this.me.leader.nm&&f.A.some(i=>this.army(i)?.n===m.n)){
  m.pc=C(m.pc+(o.win?5:-8),0,150);this.emit('toast',o.win?'Frontline victory · +5 influence':'Frontline defeat · −8 influence');
  /* leading from the front is brave because it is dangerous */
  if(!o.win&&this.r.chance(D.FRONT_RISK)){const x=this.S.R[f.r],n=this.me,rep=settle.call(this,f,o);if(n.alive&&!m.pass)this.leaderGone(n,'front',x);return rep}
 }
 return settle.call(this,f,o)
};

M.forceIntel=function(id){
 const viewer=this.S.me;
 return !viewer||viewer.n===id||!!this.me.files?.[id]||this.sure(viewer.n,id)>=60;
};
M.spotsArmy=function(a){
 if(this.forceIntel(a.n))return true;
 const home=this.S.me.n;
 return this.S.R[a.r].ctrl===home||this.G.adj[a.r].some(e=>!e.sea&&this.S.R[e.r].ctrl===home);
};
M.knows=function(a,b){return a===b||b.declared||!!a.files?.[b.i]?.stock};
M.scanOdds=function(a,b){
 return C(.38+(a.spy||0)*.08+(a.intel[b.i]||0)*.003+(a.cia?.12:0)-(b.fbi?.16:0)-(b.sweep>this.S.day?.22:0),.12,.94)
};
M.survey=function(a,b){
 const day=this.S.day,files=a.files??={},result=this.reactorState(b)||'No reactor found';
 const report=files[b.i]={day,result,stock:this.stock(b),due:b.nuclearDue||0,ai:b.nationalAI?'National AI operational':b.aiDue?'AI program funded':b.compute?'AI data center online':this.computeState(b)?'AI data center under construction':'No AI data center'};
 if(this.isMe(a.i))this.emit('toast',b.name+' · '+result+(report.due?' · Program confirmed':''));
 this.nuclearRelations()
};
M.mission=function(a,b){
 if(!a.cia||a.mission||a.ec.tre<1||a===b||!b?.alive)return false;
 D.payOnce(a,'intelOps',1);a.mission={id:b.i,due:this.S.day+(a.nationalAI?30:60)};return true
};
const cases=[
 ['Campaign donors bought access','A donor ledger links private dinners to appointments in your cabinet.'],
 ['Emergency funds went missing','Auditors traced relief payments to an empty office owned by a minister’s brother.'],
 ['The opposition was watched','A leaked memo shows government investigators tracked opposition candidates during the campaign.'],
 ['A defense contract was rigged','A procurement official sent sealed bids to a company run by a cabinet aide.']
];
D.DEC.inquest={t:(s,n,d)=>cases[d.story][0],x:(s,n,d)=>cases[d.story][1]+' Reporters want an answer before tonight’s broadcast.',o:[
 ['Publish the records','Lose 6 influence. Reduce corruption and take a short polling hit.',(s,n)=>{s.S.me.pc-=6;n.corr=Math.max(0,n.corr-.06);s.parPen(n,-.12,'public inquiry',4);s.news('scandal',n.i,'Cabinet releases records',['An independent inquiry begins.'],{i:2})},s=>s.S.me.pc>=6],
 ['Open an FBI investigation','Pay $1B. Findings arrive in 90 days. A conviction restores support.',(s,n,d)=>{D.payOnce(n,'intelOps',1);n.inquiry={story:d.story,day:s.S.day+90,open:true}},(s,n)=>n.fbi&&n.ec.tre>=1],
 ['Bury the story','No immediate penalty. A leak in 90 days could cost 15 influence and 8 stability.',(s,n,d)=>{n.inquiry={story:d.story,day:s.S.day+90,open:false};n.corr=C(n.corr+.04,0,1)}]
]};
M.resolveIntel=function(){
 const day=this.S.day;
 for(const n of this.S.N){
  if(!n.alive||!n.mission)continue;
  const mine=this.isMe(n.i);
  const op=n.mission;
  if(op&&op.due<=day){
   delete n.mission;const b=this.n(op.id);
   if(b?.alive&&this.r.chance(this.scanOdds(n,b))){
    if(op.bunker&&b.operations?.vault)b.operations.vault.known[n.i]=true;this.survey(n,b);n.latest=b.name+' · Report filed'
   }else{
    n.latest='No reliable intelligence from '+(b?.name||'this nation');
    if(mine)this.emit('toast',n.latest);
    if(b?.alive&&this.r.chance(b.fbi?.75:.32)){
     this.op(b.i,n.i,-12);const p=this.P(n.i,b.i);p.t=C(p.t+12,0,100);
     this.news('inc',[b.i,n.i],b.name+' expels '+n.adj+' agents',['Diplomatic tensions rise after a failed intelligence operation.'],{i:2})
    }
   }
  }
 }
};
M.intelMonth=function(){
 const day=this.S.day,m=this.S.me;
 for(const n of this.live()){
  const mine=this.isMe(n.i);
  if(!mine&&day%180===0&&n.ec.tre>8){
   const key=!n.cia?'cia':'fbi';if(!n[key]){n[key]=true;D.payOnce(n,'intelOps',3)}
  }
  if(!mine&&n.cia&&!n.mission&&n.ec.tre>4&&this.r.chance(.22)){
   const targets=this.live().filter(b=>b!==n);
   if(targets.length)this.mission(n,this.r.weighted(targets,b=>1+(this.rich(b)?4:0)+this.P(n.i,b.i).t/25))
  }
  if(!mine)continue;
  const q=n.inquiry;
  if(q&&day>=q.day){
   delete n.inquiry;
   const leak=!q.open&&this.r.chance(C(.35+n.corr*.4+this.L(n,'lib')*.06,.35,.9));
   const cleared=q.open&&this.r.chance(.8);
   if(leak){m.pc=Math.max(0,m.pc-15);n.stab=Math.max(0,n.stab-8);this.parPen(n,-.55,'exposed cover-up',18)}
   if(cleared){n.corr=Math.max(0,n.corr-.08);this.parPen(n,.18,'successful prosecution',8)}
   if(q.open&&!cleared)this.parPen(n,-.15,'inconclusive inquiry',6);
   const msg=leak?'Cover-up exposed':cleared?'FBI secures a conviction':q.open?'Investigation ends without charges':'The story faded';
   if(leak||q.open)this.news('scandal',n.i,msg,[cases[q.story][0]],{i:3,hist:true});
   this.emit('toast',msg)
  }
  if(m.office==='head'&&!n.inquiry&&!this.S.dec.length&&day>=(n.caseDue||180)&&this.r.chance(.08+.14*n.corr)){
   const story=this.r.pick([0,1,2,3].filter(i=>i!==n.lastCase));n.lastCase=story;n.caseDue=day+360;
   this.S.dec.push({k:'inquest',story});this.emit('decision')
  }
 }
};
const month=M.month;M.month=function(){month.call(this);this.intelMonth();this.cyberMonth()};
const intel=U.PN.mil_intel;
U.PN.mil_intel=function(){
 const base=intel();if(!U.mine())return base;
 const s=U.sim,n=s.me,d=s.S.day,head=s.S.me.office==='head';
 const btn=(a,t,lock)=>'<button class="btn" data-a="bureau:'+a+'" '+(lock||!head?'disabled':'')+'>'+t+'</button>';
 const card=(k,title,desc)=>'<div class="card command"><b>'+title+'</b><p class="say">'+desc+'</p>'+(n[k]?'<strong class="ok">Operational</strong>':btn(k,'Establish · $3B',n.ec.tre<3))+'</div>';
 return '<div class="signal">CLASSIFIED · '+D.money(n.ec.tre)+' available</div>'+
 (!head?'<p class="say">Only the head of government can authorize operations.</p>':'')+
 card('cia','CIA · Foreign intelligence','Investigate AI, reactors and stockpiles. '+(n.nationalAI?'National AI · 30 days per mission. Intelligence updates twice as fast.':'60 days per mission. National AI cuts this to 30.')+' Higher spy budgets improve the odds.')+
 card('fbi','FBI · Domestic investigations','Reduce foreign detection odds by 16 points and investigate cabinet scandals. A security sweep adds 22 points of protection for 180 days.')+
 (n.fbi?btn('sweep',n.sweep>d?'Protected until '+s.date(n.sweep):'Security sweep · $1B',n.sweep>d||n.ec.tre<1):'')+
 (n.inquiry?'<p class="say">'+(n.inquiry.open?'FBI findings':'Cover-up review')+' · '+s.date(n.inquiry.day)+'</p>':'')+
 '<h3>Foreign dossiers</h3><div class="card command">'+
 (n.mission?'<p class="ok">'+E(s.n(n.mission.id).name)+' · Due '+s.date(n.mission.due)+'</p>':'<p class="say">'+E(n.latest||'One operation at a time. Captured agents raise tension.')+'</p>')+
 s.live().filter(b=>b!==n).map(b=>{
 const q=n.files?.[b.i];
 return '<div style="padding:12px 0;border-bottom:1px solid #8298ae33"><b>'+E(b.name)+'</b><p class="say">'+(b.declared?'Public nuclear threat · ':'')+(q?s.date(q.day)+' · '+q.result+' · '+q.stock+' weapons'+(q.due?' · Program due '+s.date(q.due):'')+(q.ai?' · '+E(q.ai):''):'No verified report')+'</p>'+(n.cia?btn('scan:'+b.i,'Investigate · $1B · '+Math.round(100*s.scanOdds(n,b))+'%',n.mission||n.ec.tre<1):'')+'</div>'
 }).join('')+'</div>'+base
};
A.bureau=arg=>{
 const [k,id]=Array.isArray(arg)?arg:[arg],s=U.sim,n=s.me;
 if(!U.mine()||s.S.me.office!=='head')return;
 if(k==='scan'){if(!s.mission(n,s.n(+id)))return}
 else if(k==='sweep'&&n.fbi&&!(n.sweep>s.S.day)&&n.ec.tre>=1){D.payOnce(n,'intelOps',1);n.sweep=s.S.day+180}
 else if(['cia','fbi'].includes(k)&&!n[k]&&n.ec.tre>=3){D.payOnce(n,'intelOps',3);n[k]=true}
 else return;
 U.hud();U.panel();U.autosave(1);U.toast(k==='scan'?'Operation launched':k==='sweep'?'Sweep active':k.toUpperCase()+' established')
};
})(globalThis.D);
(function(D){
const U=D.ui,prev=U.PN.mil_intel;
U.ACT.checkField=id=>{
 const s=U.sim;if(U.mine()&&s.checkReport(s.me,+id)){
   U.hud();U.panel();U.autosave(1);U.toast(s.me.checked[id].corrected?'False report corrected':'Report confirmed')
 }
};
U.PN.mil_intel=()=>{
 if(!U.mine())return prev();
 const s=U.sim,n=s.me;
 const rows=s.live().filter(b=>b!==n).sort((a,b)=>s.P(n.i,b.i).t-s.P(n.i,a.i).t).map(b=>{
   const f=s.fieldReport(n.i,b.i),q=s.est(n.i,b.i,s.pow(b.i),'pow');
   return `<div class="console"><b>${U.esc(b.name)} · Strength ${q.ok?Math.round(q.mid):Math.round(q.lo)+'–'+Math.round(q.hi)}</b>
   <small>${U.esc(f.source)}</small>
   ${f.verified?`<strong class="ok">${f.corrected?'False report corrected':'Confirmed'} · Verified this quarter</strong>`:
   `<p>${Math.round(f.risk*100)}% risk of a false report</p><button class="btn" data-a="checkField:${b.i}" ${n.ec.tre<.25?'disabled':''}>Cross-check · $250M</button>`}</div>`;
 }).join('');
 return `<section class="ops"><details class="card lab"><summary>Field intelligence · Army reports</summary>
 <p>Junior officers, poor readiness, losses and low morale can distort foreign strength estimates. Better spies reduce the risk. Cross-checks last until ${s.date((Math.floor(s.S.day/90)+1)*90)}.</p>${rows}</details></section>`+prev();
};
})(globalThis.D);
