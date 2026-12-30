// Industrial Third, epoch.js and works.js. Existing 2030 care, outbreaks and population scale.
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui;
const programs={
 sanitation:['Clean water & sanitation',3,4,'Cuts outbreak risk by 80% and severity by 45%.'],
 medicine:['Regional hospital network',6,6,'Cuts severity by 82%. Recovery rises from 2 to 5 points per month.'],
 vaccine:['Vaccination program',2,2,'Halves outbreak risk. Vaccine platforms halve the project cost.'],
 sewers:['Wastewater upgrades',4,5,'Cuts severity by 40% and restores 10 health on completion.'],
 antibiotics:['Antibiotic reserves',2,2,'Halves outbreak severity.'],
 relief:['Emergency medical teams',1,0,'Restore 8 health immediately. One deployment per month during recovery.']
};
const state=n=>n.publicHealth??={health:100};
const rate=n=>n.publicHealth?.medicine?5:2;
const cost=(n,k)=>programs[k][1]*(k==='vaccine'&&n.tech.soc>=5?.5:1);
M.infectionRisk=function(n){
 const h=n.publicHealth;
 return (h?.sanitation?.2:1)*(h?.vaccine?.5:1)
};
M.medicalGuard=function(n){
 const h=n.publicHealth;
 return (h?.medicine?.18:1)*(h?.sanitation?.55:1)*(h?.sewers?.6:1)*(h?.antibiotics?.5:1)*(n.laws.health.e>=3?.75:1)
};
M.workforceHealth=n=>(n.publicHealth?.health??100)/100;
function forecast(s,n){
 const h=state(n);
 n.epi=h.health===100?0:s.S.day+30*Math.ceil((100-h.health)/rate(n))
}
M.medicalHit=function(n,k){
 const h=state(n);
 h.health=Math.max(35,h.health-Math.max(1,Math.round(16*k)));
 h.last=this.S.day;forecast(this,n);
 this.mod(n,'stab',-Math.min(8,(100-h.health)*.15),3,'Hospital pressure');
 if(this.isMe(n.i))this.news('nature',n.i,'Public health falls to '+h.health+'/100',['Factory output is down '+(100-h.health)+'%. Open Economy › Medicine to send emergency teams.'],{i:2})
};
function available(s,n,k){
 const h=n.publicHealth;
 if(!Object.hasOwn(programs,k)||!n.alive||n.ec.tre<cost(n,k))return false;
 if(k==='relief')return h?.health<100&&h.sent!==s.S.mo;
 return !h?.job&&!h?.[k]
}
M.medicalOrder=function(n,k){
 if(!available(this,n,k)||(this.isMe(n.i)&&this.may('budget')))return false;
 const h=state(n);D.payOnce(n,'health',cost(n,k));
 if(k==='relief'){
  h.sent=this.S.mo;h.health=Math.min(100,h.health+8);forecast(this,n)
 }else h.job={k,left:programs[k][2]};
 return true
};
M.medicineMonth=function(){
 for(const n of this.live()){
  const h=state(n);
  if(h.month===this.S.mo)continue;
  h.month=this.S.mo;
  const sick=h.health<100;
  if(h.job&&--h.job.left<=0){
   const k=h.job.k;h[k]=true;delete h.job;
   if(k==='sewers')h.health=Math.min(100,h.health+10);
   if(this.isMe(n.i))this.news('tech',n.i,programs[k][0]+' operational',[programs[k][3]],{i:2})
  }
  if(sick){
   h.health=Math.min(100,h.health+rate(n));forecast(this,n);
   if(h.health===100&&this.isMe(n.i))this.news('econ',n.i,'Public health restored',['Factories are back to normal output.'],{i:1})
  }
  if(!this.isMe(n.i)&&n.ec.tre>12&&(this.S.mo+n.i)%6===0){
   const k=h.health<90?'relief':Object.keys(programs).find(k=>k!=='relief'&&!h[k]);
   if(k)this.medicalOrder(n,k)
  }
 }
};
U.ACT.medicalOrder=k=>{
 const s=U.sim;
 if(!U.mine()||!s.medicalOrder(s.me,k))return U.toast('Check budget authority, funds and active projects');
 U.hud();U.panel();U.autosave(1);U.toast(k==='relief'?'Medical teams deployed':'Health project funded')
};
U.PN.econ_medicine=()=>{
 const s=U.sim,n=s.n(U.vn),h=n.publicHealth||{health:100},own=U.mine(),pct=v=>Math.round(100*v)+'%';
 const cards=Object.entries(programs).map(([k,[name,,months,desc]])=>{
  const busy=h.job?.k===k;
  const status=h[k]?'Operational':busy?h.job.left+' months left':k==='relief'?(h.health===100?'No emergency':h.sent===s.S.mo?'Deployed this month':'Ready'):months+' months';
  const button=own&&!busy&&!h[k]?'<button class="btn pri" data-a="medicalOrder:'+k+'" '+(!available(s,n,k)||s.may('budget')?'disabled':'')+'>'+(k==='relief'?'Deploy':'Fund')+' · $'+cost(n,k)+'B</button>':'';
  return '<div class="console"><b>'+name+'</b><small>'+status+'</small><p>'+desc+'</p>'+button+'</div>'
 });
 return '<section class="ops"><div class="signal">PUBLIC HEALTH · '+U.esc(n.name)+'</div><h3>'+h.health+' / 100 · '+(h.health===100?'Stable':'Recovering')+'</h3><progress style="width:100%" max="100" value="'+h.health+'"></progress><p>Outbreaks temporarily lower stability. Factory output at '+h.health+'% of normal. '+(h.health<100?Math.ceil((100-h.health)/rate(n))+' months to recover at current capacity.':'')+'</p><p>Outbreak risk reduced by '+pct(1-s.infectionRisk(n))+'. Severity reduced by '+pct(1-s.medicalGuard(n))+'. Protections combine multiplicatively. Universal coverage reduces severity by 25%.</p><p>One public health project at a time. Emergency teams can deploy during construction.</p>'+(h.health<100?cards.pop():'')+cards.join('')+'</section>'
};
})(globalThis.D);
