/* Council review and national security briefing */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui;
M.review=function(){
 const n=this.me,S=this.S,d=S.day,L=this.live(),others=L.filter(b=>b!==n);
 const cap=n.cap_>d, embargo=others.filter(b=>{const p=this.P(b.i,n.i);return p.sa&&p.sb===b.i});
 const votes=others.map(b=>{
  const p=this.P(b.i,n.i),op=S.O[b.i][n.i];
  return {b,yes:!this.war(b.i,n.i)&&(p.al||op>=10||n.envoys?.[b.i]>d)};
 });
 const yes=votes.filter(v=>v.yes).length,need=Math.floor(others.length/2)+1;
 const power=others.filter(b=>b.ec.gdp>n.ec.gdp).length<3;
 return {cap,embargo,votes,yes,need,power};
};
M.reviewOrder=function(k,i){
 const S=this.S,m=S.me,n=this.me,d=S.day;
 if(!m||m.office!=='head')return false;
 const {cap,embargo,votes,yes,need,power}=this.review(),q=S.council.cur;
 const spend=(pc,cash=0)=>{
  if(m.pc<pc||(cash&&n.ec.tre<cash))return false;
  m.pc-=pc;if(cash)D.payOnce(n,'lobbying',cash);return true;
 };
 const lift=()=>{n.cap_=0;for(const b of embargo)this.sanction(b.i,n.i,false)};
 let msg;
 if(k==='veto'){
  if(!power||!q||!['arms','sanc'].includes(q.k)||n.nextVeto>d||!spend(30))return false;
  msg='Vetoed '+this.cText(q)[0];n.nextVeto=d+720;
  S.council.log.unshift({d,h:msg,V:[],ok:false});S.council.log.splice(16);S.council.cur=null;
 }else{
  if(!cap&&!embargo.length)return false;
  if(k==='lobby'){
   const v=votes.find(v=>v.b.i===i);
   if(!v||v.yes||this.war(n.i,i)||!spend(6))return false;
   (n.envoys??={})[i]=d+180;return 'Support secured for 180 days';
  }else if(k==='appeal'){
   if(yes<need||!spend(10))return false;
   lift();msg='Council appeal passed '+yes+' of '+votes.length+'. Restrictions lifted.';
  }else if(k==='deal'){
   if(!spend(20,5))return false;
   lift();n.pride=Math.max(0,n.pride-5);msg='Inspection agreement lifted restrictions.';
  }else if(k==='defy'&&cap){
   n.cap_=0;n.rep=Math.max(0,n.rep-25);
   for(const {b} of votes)if(!this.P(b.i,n.i).al){
    this.mem(b.i,n.i,'vote',-25,'defied Council arms limits',48);
    if(S.O[b.i][n.i]<-35&&!this.war(b.i,n.i)&&!this.P(b.i,n.i).sa)this.sanction(b.i,n.i,true);
   }
   msg='Arms limits defied. Hostile governments can cut trade.';
  }else return false;
  delete n.envoys;
 }
 this.news('council',[n.i],'International Council',[msg]);return msg;
};
if(!U?.PN)return;
const btn=(k,label,i=0,disabled=false)=>'<button class="btn" style="margin:4px 0;white-space:normal;height:auto;min-height:42px" data-a="review:'+k+':'+i+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
U.ACT.review=([k,i])=>{
 const s=U.sim;
 if(!U.mine()&&k!=='veto')return;
 const msg=s.reviewOrder(k,+i);
 if(!msg)return U.toast('Check influence, funds and eligibility');
 if(U.sheet)U.shut(true);
 U.hud();U.panel();U.autosave(1);U.toast(msg);
};
U.vetoControl=s=>{
 if(s.S.me?.office!=='head'||!['arms','sanc'].includes(s.S.council.cur?.k))return '';
 return !s.review().power?'<p>Veto requires a top-three GDP.</p>':s.me.nextVeto>s.S.day?'<p>Veto available '+s.date(s.me.nextVeto)+'</p>':btn('veto','Veto motion · 30 influence · 2 year cooldown',0,s.S.me.pc<30);
};
const force=U.PN.mil_force;
U.PN.mil_force=function(){
 const base=force();if(!U.mine())return base;
 const s=U.sim,n=s.me,d=s.S.day,pc=s.S.me.pc;
 const {cap,embargo,votes,yes,need}=s.review(),groups=D.securityState(n).groups;
 const active=groups.filter(g=>g.power),alerts=active.filter(g=>g.plot?.seen);
 let h='<div class="card"><b>Terrorist groups · '+active.length+' active</b><p class="say">'+
 (alerts.length?alerts.map(g=>'⚠ '+g.title+' · '+s.date(g.plot.due)).join(' · '):active.map(g=>g.title+' '+g.power).join(' · ')||'All groups dismantled')+
 '</p><button class="btn" data-a="tab:mil:intel">Review threats in Intel</button></div>';
 if(!cap&&!embargo.length)return h+base;
 h+='<div class="card"><b>International Council</b>'+
 (cap?'<p>Arms limit · '+s.cnt(n.i)+' / '+(n.capN||99)+' units including training · '+(n.cap_-d)+' days left · '+s.date(n.cap_)+'</p>':'')+
 (embargo.length?'<p>Trade sanctions · '+embargo.length+' governments · no fixed expiry</p>':'');
 if(s.S.me.office==='head'){
  h+='<details id="appealReview"><summary style="padding:12px 0">Appeal or negotiate · '+yes+' of '+need+' votes secured</summary><p>Appeals and inspections lift arms limits and incoming trade sanctions. Lobby neutral or hostile governments for 180 days of support.</p>'+
  btn('appeal','Submit majority appeal · 10 influence',0,yes<need||pc<10)+
  votes.map(({b,yes})=>yes?'<p>✓ '+U.esc(b.name)+'</p>':s.war(n.i,b.i)?'<p>'+U.esc(b.name)+' · at war</p>':btn('lobby','Lobby '+U.esc(b.name)+' · 6 influence',b.i,pc<6)).join('')+
  btn('deal','Accept inspections · $5B · 20 influence · −5 pride',0,pc<20||n.ec.tre<5)+'</details>'+
  (cap?'<details id="defyReview"><summary style="padding:12px 0">Defy arms limits</summary><p>Lose 25 reputation and 25 opinion with non-allies. Hostile states may impose trade sanctions.</p>'+btn('defy','Confirm defiance')+'</details>':'');
 }
 return h+'</div>'+base;
};
})(globalThis.D);
