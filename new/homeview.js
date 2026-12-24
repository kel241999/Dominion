/* Home front screens */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,P=U.PN,E=U.esc;
U.bookNames.exercises='Joint exercises';
U.bookNames.asylumFee='Government evacuation';
const btn=(act,label,off=false)=>`<button class="btn" data-a="${act}" ${off?'disabled':''}>${label}</button>`;
const card=(label,body)=>`<section class="ops"><article class="console"><b>${label}</b>${body}</article></section>`;
const refresh=msg=>{U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);U.toast(msg)};
U.orderText=bill=>Object.entries(bill).map(([k,v])=>v+' '+k).join(' · ');
U.requirements=(n,bill)=>{
 const s=U.sim,q=s.stores(n),missing=s.shortage(n,bill);
 return '<p class="say">In stock / needed<br>'+Object.entries(bill).map(([k,v])=>
  '<span class="'+(q[k]<v?'bad':'ok')+'">'+D.cap(k)+' '+q[k]+'/'+v+'</span>').join(' · ')+'</p>'+
  (missing&&U.mine()?btn('tab:econ:resources','Find imports'):'');
};
function market(s,n){
 const q=s.stores(n);
 return card('Military supplies · '+q.parts+' parts',
 '<p>Factories and arms plants make '+s.partsOutput(n)+' parts a month. Arms production uses 1 part and 1 metal per active month. Each purchase below delivers 3 units immediately.</p>'+
 '<details><summary>Import supplies · '+D.money(n.ec.tre)+'</summary>'+
 ['parts',...D.inputs,'chips'].map(k=>{
  const o=s.offerImport(n,k);
  return '<p>'+D.cap(k)+' · '+q[k]+' in stock</p>'+btn(o?'importStores:'+k+':'+o.b.i+':'+o.cost:'',
  o?'Buy 3 · '+E(o.b.name)+' · '+D.money(o.cost):q[k]>21?'Storage full':k==='chips'?'Needs a trade pact with a chip country':'No available exporter',!o||o.cost>n.ec.tre||!s.authorizeTreasury(n));
 }).join('')+'</details>');
}
A.importStores=([k,id,cost])=>refresh(U.sim.buyInput(U.sim.me,k,+id,+cost)?'Imported 3 '+k:'Offer changed · review suppliers');
function civic(s,n){
 const c=s.civicProfile(n),score=s.resilience(n),active=c.open&&score>=85,ready=c.next<=s.S.day;
 return card('Population resilience · '+score+'/100',
 `<progress max="100" value="${score}"></progress><p>${c.open?'Open':'Restricted'} carry · ${c.reason}</p>
 <p>${active?'Two volunteer units join home defenses.':'Volunteers require open carry and 85 resilience.'} Stability, pride and community relations raise resilience. War weariness lowers it.</p>`+
 (s.authorizeTreasury(n)?ready?'<p>A majority decides. Either result stands for four years.</p>'+
 btn('gunLaw:vote','Hold referendum · '+s.gunVote(n)+'% forecast')+btn('gunLaw:court','Request Supreme Court ruling'):
 '<small>Next review · '+s.date(c.next)+'</small>':''));
}
A.gunLaw=k=>{const s=U.sim;if(s.decideGuns(s.me,k))refresh(s.civicProfile(s.me).reason)};
U.escapePanel=(s,n,inBattle=false)=>{
 if(n.exile)return '<p>Governing from '+E(s.n(n.exile.host).name)+' · no frontline bonus</p>';
 if(!s.authorizeTreasury(n)||!s.atWar(n.i)||s.S.R[n.cap].ctrl!==n.i)return '';
 const list=s.asylumOptions(n);
 return '<p>Evacuate before the capital falls. You keep office but lose personal command until you return. Allies charge 5% of GDP ($5B minimum) unless your personal bond reaches 70.</p>'+
 (list.length?list.map(({b,cost})=>btn('seekRefuge:'+b.i+':'+cost+':'+Number(inBattle),
 'Flee to '+E(b.name)+' · '+(cost?D.money(cost):'Fee waived'),cost>Math.max(n.ec.tre,0))).join(''):'<small>No secure allied capital available.</small>');
};
A.seekRefuge=([id,cost,battle])=>{
 const s=U.sim;if(!s.evacuate(s.me,+id,+cost))return U.toast('Safe passage unavailable');
 if(+battle){const f=U.bf.f;U.close(true);U.mBattle({f});U.autosave(1)}
 else refresh('Government evacuated');
};
function drills(s,n){
 const ids=s.allies(n.i);
 return card('Joint exercises','<p>At 60 mutual opinion or after joint training, a ready allied formation one land region away can reinforce each side in a shared war. Ready allies can also enter a new war together. Your nearby armies join automatically only under AI orders.</p>'+
 (ids.length?ids.map(i=>{
  const p=s.P(n.i,i),trained=p.drillUntil>s.S.day;
  return '<p>'+E(s.n(i).name)+' · '+(s.jointReady(n.i,i)?'Ready':'Untrained')+' · Mutual opinion '+Math.floor(Math.min(s.O(i,n.i),s.O(n.i,i)))+'</p>'+
   (trained?'<small>Trained through '+s.date(p.drillUntil)+'</small>':s.authorizeTreasury(n)?btn('trainAllies:'+i,'Train together · $500M / 2 years',n.ec.tre<.5):'');
 }).join(''):'<small>Form an alliance first.</small>'));
}
A.trainAllies=id=>refresh(U.sim.exercise(U.sim.me.i,+id)?'Joint training complete':'Both allies need an idle formation and the sponsor needs $500M');
function command(s,n){
 const people=(s.S.captives||[]).filter(p=>p.from===n.i||p.by===n.i);
 return card('Wartime command',U.escapePanel(s,n)+
 '<p>Defeated officers risk capture. If the capital falls, the successor replaces a captured leader. Prisoners go free at peace.</p>'+
 people.map(p=>'<p>'+E(p.rank+' '+p.name)+' · held by '+E(s.n(p.by).name)+' since '+s.date(p.day)+'</p>').join(''));
}
function air(s,n){
 return card('Branch air defense','<p>Communications I unlocks independent defenses for each service. Deployed units can intercept strikes and gain strength against aircraft.</p>'+
 Object.entries(D.services).map(([k,title])=>{
  const id='aa_'+k,reason=s.eligible(n,id);
  return D.hasSystem(n,id)?'<p class="ok">'+title+' · Protected</p>':btn('equip:'+id,title+' · '+(reason||D.money(s.price(n,id))),!!reason||!U.mine());
 }).join('')+U.requirements(n,D.systemOrder(D.systems.aa_army)));
}
for(const [key,extra] of Object.entries({
 gov_bench:civic,gov_people:civic,mil_wars:(s,n)=>command(s,n)+drills(s,n),mil_branches:(s,n)=>drills(s,n)+air(s,n),
 econ_resources:(s,n)=>U.mine()?market(s,n):''
})){
 const prior=P[key];P[key]=()=>extra(U.sim,U.sim.n(U.vn))+prior();
}
})(globalThis.D);
