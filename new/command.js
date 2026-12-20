/* Command careers and national projects */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,A=U.ACT,E=U.esc,money=D.money;
const badges=g=>[[1,'First Victory'],[3,'Bronze Star'],[6,'Silver Star'],[10,'Gold Star'],[20,'Grand Cross']].filter(([w])=>g.w>=w).map(x=>x[1]);
const pay=g=>[1,4,10,22,40][D.grade(g)]/1000+badges(g).length*.003;
const medals=u=>u.trooper?.medals||0;
function recruit(u){
 const r=new D.Rng('field'+u.i+u.t+(u.promotions||0));
 return {nm:r.pick(D.FIRST)+' '+r.pick(D.LAST),medals:0,age:r.i(25,36)};
}
M.fieldMedal=function(a,xp){
 const score=u=>(xp?.[u.i]||0)*1000+u.x;
 let best;
 for(const u of a.u)if(u.h>.1&&(!best||score(u)>score(best)))best=u;
 if(best)(best.trooper??=recruit(best)).medals++;
};
function candidate(a,u){
 const t=u.trooper;
 return {nm:t.nm,id:a.id+'-'+((a.rotation||0)+1),skill:Math.max(0,D.specialties.findIndex(z=>z[1].includes(u.t))),age:t.age,months:0,xp:Math.min(27,t.medals*3),w:0,l:0,field:t.medals};
}
M.replaceStaff=function(a,unit){
 if(!a||!this.S.me||a.n!==this.me.i)return false;
 return commission(this,a,unit);
};
function commission(sim,a,unit){
 if(a.gar||a.f||a.mv||!a.u.length)return false;
 const u=unit==null?null:a.u.find(v=>v.i===unit&&medals(v));
 if(unit!=null&&!u)return false;
 const next=u&&candidate(a,u);
 a.rotation=(a.rotation||0)+1;delete a.officer;
 if(next){a.officer=next;u.promotions=(u.promotions||0)+1;delete u.trooper}else sim.officer(a);
 return true;
};
const projects=[
 ['Fleet carrier',0,32,.18,0,'One flagship on coastal patrol. +25% fleet strength with supporting ships.'],
 ['AI logistics',2060,100,.6,8,'+5% command for every field army.'],
 ['Autonomous public services',2065,225,1,14,'Cut monthly administration costs by 20%.'],
 ['Orbital civil network',2070,450,2,24,'Recover 0.6 stability and 0.3 national pride each month.']
];
const active=(n,i)=>n.projectsAI?.[i]===1&&(!i||n.nationalAI);
function lock(s,n,i){
 const [,year,cost,,chips]=projects[i],owned=n.projectsAI?.[i];
 if(owned===1)return '';
 if(i===0){
  if(!n.branches?.navy||!s.coastal(n.i)||!s.navy(n))return 'Needs a coastal navy with ships';
 }else{
  if(s.year()<year)return 'Unlocks in '+year;
  if(!n.nationalAI)return 'Needs National AI online';
  if(!owned&&(n.hz?.stock?.chips||0)<chips)return 'Needs '+chips+' chips';
 }
 return !owned&&n.ec.tre<cost?'Insufficient treasury':'';
}
M.toggleProject=function(n,i){
 if(!projects[i]||n!==this.me||lock(this,n,i))return false;
 const p=n.projectsAI??={},[, ,cost,,chips]=projects[i];
 if(!p[i]){D.payOnce(n,'capitalProjects',cost);if(chips)n.hz.stock.chips-=chips}
 p[i]=p[i]===1?2:1;return true;
};
const books=M.books,staff=M.staffMonth,command=M.commandFactor,fleet=M.fleetPower;
M.books=function(n,L){
 const b=books.call(this,n,L),x=b.xb;
 let wages=0;
 for(const a of this.S.armies||[])if(a.n===n.i&&a.u.length&&!a.gar)wages+=pay(this.officer(a));
 if(wages)x.officerPay=wages;
 if(active(n,2))x.admin*=.8;
 const run=projects.reduce((v,p,i)=>v+(active(n,i)?p[3]:0),0);
 if(run)x.projectOps=run;
 return b;
};
M.staffMonth=function(n){
 staff.call(this,n);
 if(!this.isMe(n.i))for(const a of this.S.armies){
  if(a.n!==n.i||a.gar||a.f||a.mv||!a.u.length)continue;
  const g=this.officer(a);
  let best;
  for(const u of a.u)if(medals(u)>=3&&medals(u)>medals(best||{}))best=u;
  if(best&&D.grade(candidate(a,best))>D.grade(g)&&(g.l>g.w||g.age>=60||g.months<2))
   commission(this,a,best.i);
 }
 if(n.alive&&active(n,3)){n.stab=Math.min(100,n.stab+.6);n.pride=Math.min(100,n.pride+.3)}
};
M.commandFactor=function(a,t){return command.call(this,a,t)*(a&&!a.gar&&active(this.n(a.n),1)?1.05:1)};
M.fleetPower=function(n){return fleet.call(this,n)*(active(n,0)&&this.navy(n)?1.25:1)};
Object.assign(U.bookNames,{officerPay:'Officer payroll',projectOps:'Flagship & AI operations',capitalProjects:'National projects'});
const btn=(a,t,d=false)=>'<button class="btn" data-a="'+a+'" '+(d?'disabled':'')+'>'+t+'</button>';
let pending='';
U.commandCard=a=>{
 const g=a.officer,off=a.f||a.mv,key=a.id+':'+a.rotation;
 const option=(id,title)=>btn('postOfficer:'+a.id+':'+id+':'+(a.rotation||0),pending===key+':'+id?'Confirm · '+title:title,off);
 return '<p><b>'+D.doctrine(g).name+'</b> · '+D.doctrine(g).desc+'</p><p><b>'+money(pay(g))+'/mo</b> · '+money(pay(g)*12)+'/yr including peace</p><p style="color:#edc774">'+(g.field?'Field medals ×'+g.field+' · ':'')+(badges(g).join(' · ')||'First badge at 1 win')+'</p>'+
 option('new','Dismiss & replace · 1M/mo')+(off?'<small>Wait for movement or battle to end.</small>':'')+
 '<details><summary>Field promotions · '+a.u.filter(medals).length+'</summary><p>Each victory awards a medal to a soldier in the surviving unit with the most battle XP. 1 medal → Brigadier General · 3 → Major General · 6 → Lieutenant General · 9 → General. Promotion replaces the commander. The unit stays intact.</p>'+
 a.u.filter(medals).map(u=>{const c=candidate(a,u);return '<p>'+E(c.nm)+' · '+D.UNIT[u.t].n+' · ★ '+c.field+' · '+D.specialties[c.skill][0]+'</p>'+option(u.i,'Promote to '+D.grades[D.grade(c)]+' · '+money(pay(c))+'/mo')}).join('')+'</details>';
};
function refresh(msg){U.hud();U.panel();U.autosave(1);U.toast(msg)}
A.postOfficer=([id,k,r])=>{
 const s=U.sim,a=s.army(+id);
 if(!U.mine()||!a||a.n!==s.me.i||+r!==(a.rotation||0))return;
 const key=a.id+':'+a.rotation+':'+k;
 if(pending!==key){pending=key;U.panel();for(const d of document.querySelectorAll('details'))if(d.querySelector('[data-a="postOfficer:'+id+':'+k+':'+r+'"]'))d.open=true;return}
 pending='';
 if(s.replaceStaff(a,k==='new'?null:+k))refresh(a.officer.nm+' takes command');
};
A.natProject=id=>{if(U.mine()&&U.sim.toggleProject(U.sim.me,+id))refresh(projects[id][0]+' updated')};
function card(i){
 const s=U.sim,n=s.me,[title,year,cost,run,chips,desc]=projects[i],p=n.projectsAI?.[i],reason=lock(s,n,i);
 return '<div class="console"><b>'+title+'</b><p>'+desc+'</p><small>'+(p?'Built':money(cost)+(chips?' · '+chips+' chips':''))+' · '+money(run)+'/mo'+(p===1&&!active(n,i)?' · Offline':'')+'</small>'+btn('natProject:'+i,reason||(p===1?'Suspend':p?'Resume':'Commission'),!!reason)+'</div>';
}
for(const [tab,ids] of [['mil_branches',[0]],['mil_lab',[1,2,3]]]){
 const prior=U.PN[tab];
 U.PN[tab]=function(...args){
  const html=prior.apply(this,args);
  return U.mine()?'<section class="ops"><div class="signal">'+(ids.length>1?'NATIONAL AI · 2060+':'NAVAL COMMAND')+'</div>'+ids.map(card).join('')+'</section>'+html:html;
 };
}
})(globalThis.D);
(function(D){
D.drawCarriers=function(m,g,t){
 for(const n of m.S.N){
  if(!n.alive||n.projectsAI?.[0]!==1||!n.navy)continue;
  const port=m.S.R.find(r=>r.owner===n.i&&r.ctrl===n.i&&m.G.land[r.id].coast);
  if(!port)continue;
  const a=m.G.land[port.id],b=m.G.cells[a.nb.find(i=>!m.G.cells[i].land)];
  if(!b)continue;
  const f=.74+(D.display.reduced?0:.12*Math.sin(.35*t+n.i));
  const [x,y]=m.screen(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
  g.save();g.translate(x,y);g.scale(1.1,1.1);
  g.strokeStyle='#08192d';g.lineWidth=2;g.fillStyle=n.col;
  g.beginPath();g.moveTo(-16,-6);g.lineTo(13,-6);g.lineTo(18,-1);g.lineTo(13,6);g.lineTo(-16,6);g.closePath();g.fill();g.stroke();
  g.fillStyle='#102737';g.fillRect(-14,-4,26,8);
  g.fillStyle='#fff';g.fillRect(-12,0,23,1);g.fillRect(2,-8,6,4);
  g.font='bold 10px sans-serif';g.textAlign='center';g.strokeText('CV',0,17);g.fillText('CV',0,17);g.restore();
 }
};
})(globalThis.D);
