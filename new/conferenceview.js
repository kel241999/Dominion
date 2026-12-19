/* ==== conferenceview.js ==== */
(function(D){
'use strict';
const U=D.ui,P=U.PN,A=U.ACT,E=U.esc,view=()=>U.sim.n(U.vn);
const btn=(k,l,off=false,style='')=>`<button class="btn ${style}" data-a="${k}" ${off?'disabled':''}>${l}</button>`;
const row=(l,v)=>`<div class="accountRow"><span>${l}</span><b>${v}</b></div>`;
const card=(label,body)=>`<article class="console"><small>${label}</small>${body}</article>`;
const page=(title,body)=>`<section class="ops"><div class="signal">${title}</div>${body}</section>`;
const list=ns=>ns.map(n=>E(n.name)).join(' · ');
const finish=msg=>{if(U.modal)U.close(true);U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);U.toast(msg)};
const review=(title,body,action,label)=>U.modalOpen(`<div class="mt"><span>Government order</span><h2>${title}</h2></div><div class="mc"><p>${body}</p></div><div class="mf">${btn('mclose','Cancel')+btn(action,label,false,'war')}</div>`,'#623b32');
Object.assign(U.bookNames,{rearm:'Rearmament',takeover:'Foreign intervention'});
D.DK.conference=['world','#14516a'];D.DK.rearm=['mil','#703728'];
P.gov_conferences=()=>{
 const s=U.sim,n=view(),S=s.S,groups=s.blocsForTalks();
 const next=(start,period)=>s.date(start+Math.max(0,Math.floor((S.day-start)/period)+1)*period);
 const log=(S.conferences||[]).slice(0,10).map(c=>card(s.date(c.d)+' · '+D.conferenceNames[c.kind],
  `<b>${D.conferenceVotes[c.choice][0]}</b><p>${E(c.result)}</p><details><summary>${c.names.length} invited · ${c.present.length} attended</summary>${E(c.names.join(' · '))}</details>`)).join('');
 return page('CONFERENCE CALENDAR',card('Next sessions',
  row('Annual allies',next(180,360))+row('Joint alliances',next(450,720))+row('G20 · All nations',next(270,1440))+
  '<p>Invitations pause the clock. Support trade or peace, or boycott over war, sanctions or the arms race.</p>')+
  '<h3>Alliance delegations</h3>'+groups.map(ids=>card(ids.includes(n.i)?'Your delegation':'Foreign delegation',list(ids.map(i=>s.n(i))))).join('')+
  (!groups.some(ids=>ids.includes(n.i))?'<p>Join an alliance or defense pact for annual meetings. All nations receive a G20 invitation.</p>':'')+
  '<p>Two separate alliances meet in alternating years when both are available.</p><div class="paths">'+btn('tab:econ:silk','Silk Roads')+btn('tab:gov:summits','Give a speech')+'</div><h3>Conference record</h3>'+(log||'<p>No conferences held yet.</p>'));
};
P.econ_silk=()=>{
 const s=U.sim,n=view(),{roads,blocked}=s.silkRoads(),mine=r=>r.ids?.includes(n.i)||r.a===n.i||r.b===n.i;
 const route=r=>card(r.fast+' days · Save '+(r.days-r.fast)+' days',
  '<b>'+E(s.S.R[r.stops[0]].nm)+' → '+E(s.S.R[r.stops.at(-1)].nm)+'</b><p>'+list(r.ids.map(i=>s.n(i)))+'</p>'+
  '<details><summary>'+r.stops.length+' stops · View itinerary</summary>'+r.stops.map(i=>E(s.S.R[i].nm)).join(' → ')+'</details>');
 return page('SILK ROADS',card('Alliance transport',row('Active corridors',roads.filter(mine).length)+
  '<p>Gold lines connect allied capitals. Armies move in about 40% less time along each segment. Trade access rises by up to 10 points.</p><p>Routes open automatically through friendly territory. Occupation, blockades and sanctions can cut them.</p>')+
  (roads.filter(mine).map(route).join('')||'<p>No open route. Secure a continuous path through your alliance or defense pact.</p>')+
  blocked.filter(mine).map(r=>card('Route unavailable',list([s.n(r.a),s.n(r.b)]))).join('')+
  btn('tab:gov:conferences','View alliances')+'<h3>Other routes</h3>'+roads.filter(r=>!mine(r)).map(route).join(''));
};
const price=n=>'Spend '+D.money(n.ec.gdp*D.rearmRate/12)+' per month at current GDP. Arms production and training speed double, and recruit growth rises 50% for up to three years. Lose the next war and pay 8% of GDP to its victors, even after the boost expires.';
P.mil_rearm=()=>{
 const s=U.sim,n=view(),r=n.revenge,w=s.S.wars.find(w=>w.id===r?.war),ready=s.canRearm(n)&&U.mine();
 const status=r?.active?s.mobilizing(n)?'Rearming through '+s.date(r.until):'Production boost expired':r&&r.deadline>s.S.day?'Defeated in '+E(r.name):'No recent defeat';
 const payments=(s.S.reparations||[]).filter(x=>x.from===n.i||x.winners.includes(n.i));
 return page('REARMAMENT',card(status,row('Arms per month',(n.mil.mk||0).toFixed(1))+row('Training speed',s.mobilizing(n)?'2×':'1×')+
  (r?.active?'<b>Liability · '+E(w?.nm||'Next international war')+'</b>':'')+
  U.requirements(n,D.orders.rearm)+'<p>'+price(n)+'</p>'+(ready?btn('rearmReview','Rearm before '+s.date(r.deadline),!!s.shortage(n,D.orders.rearm),'war'):!r?.active?'<p>Available for one year after losing a war, while at peace.</p>':'')+
  '<div class="paths">'+btn('tab:mil:force','Train units')+btn('tab:econ:budget','Budget')+'</div>')+
  '<h3>Mandatory reparations</h3><p>Every victorious country gets an equal share. Unfunded amounts become debt. These payments are in addition to treaty terms.</p>'+
  (payments.map(x=>card(s.date(x.d)+' · '+E(x.name),'<b>'+E(x.payer)+' paid '+D.money(x.total)+'</b><p>'+E(x.payees.join(' · '))+'</p>'+row('Each received',D.money(x.share))+row('New debt',D.money(x.borrowed)))).join('')||'<p>No payments yet.</p>'));
};
A.rearmReview=()=>review('Authorize rearmament?',price(U.sim.me),'rearmGo','Authorize');
A.rearmGo=()=>finish(U.sim.startRearm(U.sim.me)?'Rearmament authorized':'No longer eligible');
P.gov_coups=()=>{
 const s=U.sim,n=view(),head=U.mine()&&s.S.me.office==='head',parent=s.sponsor(n);
 const clients=s.live().filter(b=>s.sponsor(b)===n);
 const control=b=>card('Backed until '+s.date(b.patron.until),'<b>'+E(b.name)+' · '+E(b.leader.nm)+'</b><p>Current order · '+D.directives[b.patron.order]+'</p>'+
  (head?Object.entries(D.directives).map(([k,v])=>btn('directLeader:'+b.i+':'+k,v,b.patron.order===k||b.patron.next>s.S.day)).join(''):'')+
  (b.patron.next>s.S.day?'<small>Next order · '+s.date(b.patron.next)+'</small>':''));
 const candidates=s.live().filter(b=>b!==n&&!clients.includes(b)).map(b=>({b,...s.coupPlan(n,b)})).sort((x,y)=>Number(!!x.lock)-Number(!!y.lock)||x.b.stab-y.b.stab);
 return page('FOREIGN-BACKED COUPS',(parent?card('Foreign control',E(parent.name)+' · '+D.directives[n.patron.order]):'')+
  (clients.length?'<h3>Governments you control</h3>'+clients.map(control).join('')+'<p>Orders can change every 90 days. Trade requires open borders. Army expansion sets a 5% defense budget floor. Council delegates can mirror your vote.</p>':'')+
  card('Balance of power','<p>Back a change of leader if your army or economy is larger. The target needs low stability or approval. Control lasts up to four years and ends if the leader changes, your advantage disappears or you go to war with them.</p>'+
  row('Cost per attempt',D.money(n.ec.gdp*.006)+' · 15 influence')+row('Reputation','−8'))+
  candidates.map(({b,lock,odds})=>card(E(b.name)+' · '+E(b.leader.nm),row('Stability / Approval',Math.round(b.stab)+' / '+Math.round(b.appr)+'%')+
  (lock?'<p>'+E(lock)+'</p>':head?btn('coupReview:'+b.i,'Back coup · '+Math.round(odds*100)+'% chance',false,'war'):''))).join(''));
};
A.coupReview=id=>{
 const s=U.sim,b=s.n(+id),p=s.coupPlan(s.me,b);
 if(p.lock)return U.toast(p.lock);
 review('Replace '+E(b.leader.nm)+'?',Math.round(p.odds*100)+'% chance to install a military government in '+E(b.name)+'. Spend '+D.money(p.cost)+', 15 influence and 8 reputation either way. A failure raises tension by 25.','coupGo:'+id,'Back coup');
};
A.coupGo=id=>{const s=U.sim,v=s.backCoup(s.me,s.n(+id));finish(v==='installed'?'New government installed':v==='failed'?'Coup failed':'No longer eligible')};
A.directLeader=([id,k])=>{const s=U.sim;finish(s.directive(s.me,s.n(+id),k)?'Order delivered':'Order unavailable')};
const over=P.gov_over;
P.gov_over=()=>page('FOREIGN AFFAIRS','<div class="paths">'+btn('tab:gov:conferences','Conferences')+btn('tab:gov:coups','Coups')+'</div><div class="paths">'+btn('tab:econ:silk','Silk Roads')+btn('tab:mil:rearm','Rearmament')+'</div>')+over();
})(globalThis.D);
