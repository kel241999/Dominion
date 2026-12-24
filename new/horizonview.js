/* ==== horizonview.js ==== */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,P=U.PN,E=U.esc;
const view=()=>U.sim.n(U.vn),head=()=>U.mine()&&U.sim.authorizeTreasury(view());
const button=(act,title,off=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${off?'disabled':''}>${title}</button>`;
const order=(k,title,off,style)=>head()?button('hz:'+k,title,off,style):'';
const row=(a,b)=>`<div class="accountRow"><span>${a}</span><b>${b}</b></div>`;
const card=(title,html)=>`<div class="console"><b class="hzTitle">${title}</b>${html}</div>`;
const section=(n,tag,html)=>`<section class="ops accounts hz"><div class="signal">${tag} · ${E(n.name)} · ${D.money(n.ec.tre)}</div>${html}</section>`;
const num=v=>Math.round(v*1e6).toLocaleString('en-US');
const meter=(v,warn=false)=>`<div class="hzMeter"><i style="width:${Math.min(100,v)}%;background:${warn?'#ff9a78':'#75dbcb'}"></i></div>`;
const go=(t,p,label)=>button('tab:'+t+':'+p,label);
const join=(xs)=>xs.map(E).join(' · ');
function done(text){
 const s=U.sim;if(U.modal)U.close(true);
 U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast(text);
}
function confirm(act,t,detail){
 U.modalOpen(`<div class="mt"><span>National order</span><h2>${E(t)}</h2></div><div class="mc"><p class="say">${E(detail)}</p></div><div class="mf">${button('mclose','Cancel')}${button('hz:'+act+':yes','Confirm',false,'pri')}</div>`,'#164659');
}
A.hz=args=>{
 if(!head())return;
 const [k,id,ok]=Array.isArray(args)?args:[args],s=U.sim,n=s.me,h=n.hz,w=s.S.wars.find(w=>w.id===+id);
 if(k==='annex'){
  const b=+ok,q=s.conquest(w,b);
  if(!q||q.reason)return done(q?.reason||'Occupation changed');
  if(args[3]!=='yes')return confirm('annex:'+id+':'+b,'Annex '+s.n(b).name+'?',
   'All '+q.held+' regions will become part of '+n.name+', including any held by your allies. Their government falls and all remaining forces surrender, including units abroad. '+(q.last?'This ends the war.':'The other countries keep fighting.'));
  return done(s.annex(w,b)?'Annexation complete':'Occupation changed');
 }
 if(!ok){
  if(k==='test')return confirm(k+':'+id,'Certify the arsenal','Consume one weapon and publicly reveal the program. '+(s.testGround(n,s.n(+id))?.nm||'The site')+' will suffer five years of fallout, heavy damage and higher pollution.');
  if(k==='cartel'&&id==='war')return confirm('cartel:war','Begin a domestic war','Spend $1B. The cartel will seize states and troops. You can lose the government or permanently divide the country.');
  if(k==='endorse')return confirm(k+':'+id,'Choose '+s.successor(n,id).nm,D.GOV[n.gov].demo?'You will sit out the next election if the nomination succeeds. A victory continues your save under this candidate.':'You will retire now and continue as your child on this save.');
  if(k==='joinA'||k==='joinB')return confirm(k+':'+id,'Enter the war','Your country will join the fighting and lose agreements with opposing countries.');
 }
 const actions={
  borrow:()=>s.borrowInput(n,id),invest:()=>s.investIndustry(n,id),
  auto:()=>{h.auto=!h.auto;return h.auto?'Automatic borrowing on':'Automatic borrowing off'},
  asylum:()=>{h.asylum=!h.asylum;return h.asylum?'Asylum open':'Ordinary asylum paused'},
  event:()=>s.outreach(n,id),cartel:()=>s.cartelOrder(n,id)&&h.result,
  endorse:()=>s.endorse(n,id),test:()=>s.testArsenal(n,s.n(+id)),
  buy:()=>s.tradeAsset(n,id,true),sell:()=>s.tradeAsset(n,id,false),contract:()=>s.commerce(n),
  summon:()=>s.callCoalition(w,+ok),council:()=>s.requestCouncil(w),joinA:()=>s.enterConflict(w,'A',n.i),joinB:()=>s.enterConflict(w,'B',n.i)
 };
 const result=actions[k]?.();
 done(typeof result==='string'?result:result?'Order confirmed':'Order unavailable · check requirements');
};
P.econ_resources=()=>{
 const s=U.sim,n=view(),h=n.hz,q=h.stock,y=s.yields(n),day=s.S.day;
 const reserves=D.inputs.map(k=>{
  const debts=h.loans.filter(l=>l.k===k),b=s.supplier(n,k);
  return `<div class="hzSupply">${row(D.cap(k)+' · +'+y[k]+'/mo',q[k]+' / 24')}${meter(q[k]*100/24,q[k]<3)}
  ${debts.map(l=>'<small>6 due to '+E(s.n(l.from).name)+' · '+s.date(l.due)+' · '+D.money(l.cost)+'/missing unit</small>').join('<br>')+order('borrow:'+k,b?'Borrow 6 · '+E(b.name):'No surplus supplier',!b||q[k]>18||debts.length>=6)}</div>`;
 }).join('');
 return section(n,'Strategic reserves',card('Supply lines',`
  ${row('Oil demand',s.atWar(n.i)?'2 per month':'1 per month')}
  ${row('Field readiness',h.dry?'−35% · fuel shortage':'Fueled')}
  ${row('Arms production',q.metal?'1 metal per month':'Halted · no metal')}
  <p>Borrow for 12 months. Up to six loans per resource. Return stock first, then pay for missing units. Allies offer a discount.</p>
  ${order('auto','Auto-borrow · '+(h.auto?'On':'Off'))}${reserves}`)+
  card('AI chips',`${row('Chips in reserve',q.chips+(q.chips>24?'':' / 24'))}${meter(q.chips*100/24,q.chips<2)}
  <p>Only a few countries have foundries. ${s.lines(n.i)?'Yours make '+s.lines(n.i)*D.chipLines+' chips a month.':h.dark?'None of them sells to you right now.':'Buy from them, or take the land.'} Drones, robots, satellites and cyber shields use chips.</p>${go('econ','chips','Open the chips desk')}`)+
  card('Advanced programs',`${row('Scientists',h.science+' / 3 teams')}${row('Cyber engineers',h.cyber+' / 2 teams')}
  ${h.science<3?order('invest:science','Hire scientists · $800M',n.ec.tre<.8):''}
  ${h.cyber<2?order('invest:cyber','Hire cyber engineers · $650M',n.ec.tre<.65):''}
  <p>AI needs 3 water per month including civilian demand, 2 chips to activate and 1 every month. Both programs pause for shortages.</p>
  ${row('AI',s.projectGap(n,true)||'Supplied')}${row('Arsenal',s.projectGap(n,false)||'Supplied')}
  ${go('mil','command','Military command')}`));
};
P.gov_society=()=>{
 const s=U.sim,n=view(),h=n.hz,d=s.S.day,rate=D.sum(h.inflow),a=s.allies(n.i).map(i=>s.n(i)).find(b=>!s.atWar(b.i));
 const spread=h.shares.map((v,i)=>[D.peoples[i],v]).sort((a,b)=>b[1]-a[1]);
 const event=(k,label)=>order('event:'+k,h[k]>d?'Active until '+s.date(h[k]):label+' · $250M',h[k]>d||n.ec.tre<.25);
 const bar=spread.map(([name,v],i)=>`<i style="width:${v*100}%;background:${['#72ded2','#75a8ed','#d5a369','#ad89da','#8aa0af','#cfa8aa','#efeacc','#a5ca84'][i]}"></i>`).join('');
 const faith=s.S.faiths[h.faith];
 return section(n,'Domestic affairs',card('Race relations · '+Math.round(h.relations)+'/100',`<div class="hzMix">${bar}</div>
  ${spread.slice(0,3).map(([name,v])=>row(name,(100*v).toFixed(1)+'%')).join('')}
  <details><summary>All communities</summary>${spread.slice(3).map(([name,v])=>row(name,(100*v).toFixed(1)+'%')).join('')}</details>
  <p>Housing, jobs and the pace of arrivals affect relations. Community talks raise trust for six months.</p>${event('outreach','Fund community talks')}`)+
  card('Immigration & asylum',`${row('Arrivals · last 12 months',rate.toFixed(2)+'%')}${row('This month',num(h.arrivals)+' in · '+num(h.fled)+' out')}
  ${row('Granted asylum',num(h.protected||0))}${h.origin!=null?row('Recent arrivals from',E(s.n(h.origin).name)):''}
  ${h.destination!=null?row('Seeking safety in',E(s.n(h.destination).name)):''}
  ${row('Revolt pressure',Math.round(h.pressure)+' pts')}${meter(h.pressure,true)}
  <p>${join(n.parties.filter(p=>s.borderParty(n,p)).map(p=>p.nm))||'No organized bloc'} · border opposition. High inflows can drive a right-wing civil war.</p>
  ${h.mandate>d?'<p class="bad">Mandatory work visas until '+s.date(h.mandate)+' · lower-cost jobs and housing pressure. Savings from public works help the treasury. Ordinary limits are suspended.</p>':'<p>Emergency work visas kick in after a 10% population loss or a budget deficit with at least 10% unemployment.</p>'}
  ${order('asylum','Wartime asylum · '+(h.asylum?'Open':'Paused'),h.mandate>d)}${go('gov','laws','Immigration law')}`)+
  card(E(h.gang)+' · drug cartel',`${row('Cartel power',Math.round(h.cartel)+'/100')}${meter(h.cartel,true)}
  ${row('Leader approval',Math.round(n.appr)+'%')}${row('Compromised officials',Math.round(h.dirty)+'%')}
  <p>${h.cartel>n.appr?'Cartel power exceeds government approval. ':''}Corruption distorts field reports and weakens ministers. Audits and allied operations can fail.</p>
  ${h.result?'<p>'+E(h.result)+'</p>':''}
  ${n.civ?go('mil','wars','Open domestic front'):h.next>d?'<small>Next operation · '+s.date(h.next)+'</small>':
   order('cartel:audit','Independent audit · $250M',!h.cartel||n.ec.tre<.25)+order('cartel:aid',a?'Ask '+E(a.name)+' to intervene · $450M':'No available ally',!a||!h.cartel||n.ec.tre<.45)+order('cartel:war','Launch domestic war · $1B',n.ec.tre<1||!h.cartel||s.own(n.i).filter(x=>x.ctrl===n.i&&x.id!==n.cap).length<3,'war')}`)+
  card(faith.name,`${row(E(faith.leader),h.reach.toFixed(1)+'% audience')}${meter(h.reach)}
  ${row('Happiness','+'+(h.reach*.035).toFixed(1))}${row('Pride','+'+(h.reach*.003).toFixed(2)+'/mo')}
  ${event('visiting','Host a six-month visit')}
  <details><summary>World faith leaders</summary>${s.S.faiths.map(f=>`<p><b>${f.name} · ${E(f.leader)}</b><br>${join(f.hosts.map(i=>s.n(i).name))}</p>`).join('')}</details>`));
};
P.gov_succession=()=>{
 const s=U.sim,n=view(),h=n.hz,demo=D.GOV[n.gov].demo;
 const pick=k=>{
  const x=s.successor(n,k);if(!x)return '<p>No adult child is eligible yet.</p>';const title=k==='deputy'?D.postName(n,k):k==='royal'?'Royal heir':x.sex==='f'?'Daughter':'Son';
  return card(E(x.nm),`${row(title,'Age '+s.age(x))}${row('Character',E(D.TRAIT[x.k].n))}
   ${order('endorse:'+k,!demo?'Hand over power now':k==='deputy'?'Stand down and endorse':'Request council nomination',h.retry>s.S.day||n.nomination===n.tid)}`);
 };
 return section(n,'Succession',card(E(n.leader.nm),`<p>${demo?'Endorse a successor to sit out the next election. Their party gets 42% more vote weight. They still need to win. Family candidates need a council majority.':'Stay in office or transfer power to your child today. Your campaign continues either way.'}</p>
 ${h.vote?'<p>'+E(h.vote)+'</p>':''}${h.retry>s.S.day?'<p>Next vote · '+s.date(h.retry)+'</p>':''}
 ${h.ballot?row('Endorsed',E(h.ballot.nm)):''}${go('gov','cabinet','Line of succession')}`)+
 (h.ballot?'':(demo?pick('deputy'):'')+(n.gov==='mon'?pick('royal'):'')+pick('child')));
};

P.econ_assets=()=>{
 const s=U.sim,n=view(),h=n.hz,b=h.firms?n:s.partnerFirm(n),board=s.S.board;
 const tick=k=>{
  const x=board[k],v=h.holdings[k]*x.price,c=x.change||0;
  return `<div class="hzSupply">${row(E(x.name),x.price.toFixed(2))}
  ${row('Monthly move',(c>=0?'+':'')+(100*c).toFixed(2)+'%')}${v?row('Position',D.money(v)):''}
  <div class="hzPair">${order('buy:'+k,'Buy $100M',n.ec.tre<.1)}${v?order('sell:'+k,'Sell all'):''}</div></div>`;
 };
 const companies=s.live().filter(b=>b.hz.firms).sort((a,b)=>a===n?-1:b===n?1:b.ec.gdp-a.ec.gdp).map(b=>{
  const list=Object.keys(board).filter(k=>board[k].issuer===b.i);
  return `<details ${n===b?'open':''}><summary>${E(b.name)} · ${list.length}</summary>${list.map(tick).join('')}</details>`;
 }).join('');
 return section(n,'Exchange',card('Listed businesses',`${row('Domestic firms',h.firms)}${row('Contractor',b?E(b.name):'Ally required')}
 <p>Each $160B of GDP supports another listing, up to six. A one-year contract improves productivity and employment. Without local firms you need an allied provider.</p>
 ${order('contract',h.contract>s.S.day?'Contract until '+s.date(h.contract):'Commission work · $200M',!b||n.ec.tre<.2||h.contract>s.S.day)}`)+
 card('Gold, diamonds & crypto',`${row('Households holding Orbit',h.adoption.toFixed(1)+'%')}
 ${row('Household holdings',D.money(h.cryptoValue||0))}<p>Household gains and losses affect confidence. Treasury positions trade separately. Sales cost 0.5%. Delisted shares lose their value.</p>
 ${['gold','diamond','coin'].map(tick).join('')}`)+
 card('Company shares',companies||'No listings')+go('econ','budget','Budget & national indexes'));
};
U.returnClauses=w=>{
 const s=U.sim;
 return `<h3>Return occupied states</h3><p class="say">By default the current holder keeps every occupied state. Select exceptions to return them to their former owner.</p>
 <div class="chips">${s.worldLands(w).map(x=>`<button class="chip ${U.pt.cede.some(c=>c[0]===x.id)?'on':''}" data-a="pt:${x.id}:${x.owner}">${E(x.nm)} → ${E(s.n(x.owner).name)}</button>`).join('')}</div>`;
};
U.occupation=(w,detail=false)=>{
 if(w.civil||!head())return '';
 const s=U.sim,i=view().i;
 return w[w.A.includes(i)?'B':'A'].map(b=>{
  const q=s.conquest(w,b);if(!q)return '';
  const name=E(s.n(b).name),total=q.lands.length;
  if(!detail)return row(name+' · your side',q.held+' / '+total)+(q.reason?'<p>'+q.reason+'</p>':order('annex:'+w.id+':'+b,'Annex '+name,false,'pri'));
  const pending=q.pending.map(x=>E(x.nm)+' · held by '+E(s.n(x.ctrl).name)+((w.A.includes(i)?w.A:w.B).includes(x.sg?.n)?' · siege underway':''));
  const reason=q.reason==='Their other war must end first'?q.reason+' ('+s.S.wars.filter(z=>z!==w&&(z.A.includes(b)||z.B.includes(b))).map(z=>E(z.nm)).join(', ')+')':q.reason;
  return `<div style="margin-top:14px;padding-top:12px;border-top:1px solid #84bbce44">
   <b>${name} · Your side holds ${q.held} / ${total}</b>
   <p style="font-size:15px;color:var(--soft);margin:6px 0">You ${q.held-q.allied} · Allies ${q.allied} · Annexation goes to ${E(s.n(q.leader).name)}</p>
   ${reason?`<p style="font-size:15px;color:var(--soft);margin:6px 0">${reason}</p>`:order('annex:'+w.id+':'+b,'Annex '+name,false,'pri')}
   ${pending.length?`<details ${pending.length<4?'open':''}><summary>Regions still needed (${pending.length})</summary><div style="font-size:15px;line-height:1.5">${pending.join('<br>')}</div></details>`:''}
  </div>`;
 }).join('');
};
const wars=P.mil_wars;
P.mil_wars=()=>{
 const s=U.sim,n=view(),S=s.S;
 const lines=S.wars.filter(w=>!w.civil).map(w=>{
  const mine=w.A.includes(n.i)||w.B.includes(n.i);
  return card(E(w.nm),`${['A','B'].map(a=>row(a,join(w[a].map(i=>s.n(i).name)))).join('')}
  ${w.world?`<p>${w.unEnd?'Council ceasefire · peace on '+s.date(w.unEnd):'Only a signed treaty, an isolated nuclear casualty or a Council ceasefire can end this war.'}</p>
  ${s.worldLands(w).map(x=>row(E(x.nm),'→ '+E(s.n(x.ctrl).name))).join('')}
  ${order('council:'+w.id,S.council.cur?'Council in session':'Call UN ceasefire vote',!!w.unEnd||!!S.council.cur||w.petition>S.day)}
  ${head()&&mine?button('peace:'+w.id,'Negotiate borders'):''}`:''}
  ${mine?U.occupation(w):''}
  ${mine&&!w.cf?s.allies(n.i).filter(i=>!s.atWar(i)).map(i=>order('summon:'+w.id+':'+i,'Call '+E(s.n(i).name)+' · 5 influence',S.me?.pc<5)).join(''):''}
  ${mine||w.cf?'':order('joinA:'+w.id,'Join '+E(s.n(w.A[0]).name))+order('joinB:'+w.id,'Join '+E(s.n(w.B[0]).name))}`);
 }).join('');
 return section(n,'Coalitions','<p>Three participants make a regional war. Six make a world war. Neutrality, alliances or a truce can block entry.</p>'+lines)+wars();
};
U.arsenalTest=(s,n)=>{
 const h=n.hz,gap=s.projectGap(n,false);
 return `<p class="say">${h.tested?'Arsenal certified':'A first test consumes one weapon and reveals the program.'} · ${gap||'Teams and metal ready'}</p>
 ${go('econ','resources','Teams & resources')}
 ${!h.tested&&s.stock(n)?[n,...s.allies(n.i).map(i=>s.n(i))].map(b=>{
  const x=s.testGround(n,b);return order('test:'+b.i,x?'Test in '+E(x.nm)+' · '+E(b.name):E(b.name)+' · site unavailable',!x);
 }).join(''):''}`;
};
for(const [key,t,p,name] of [['gov_people','gov','society','Race relations, asylum, cartels & faith'],['gov_cabinet','gov','succession','Choose a successor'],['econ_trade','econ','resources','Strategic reserves & chips'],['mil_armory','econ','resources','Metal, chips & supplies']]){
 const before=P[key];P[key]=()=>`<div class="hz">${go(t,p,name)}</div>`+before();
}
})(globalThis.D);
