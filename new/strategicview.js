(function(D){
const U=D.ui,E=U.esc,A=U.ACT;
const button=(action,label,off=false,style='')=>`<button class="btn ${style}" data-a="${action}" ${off?'disabled':''}>${label}</button>`;
const head=()=>U.mine()&&U.sim.S.me.office==='head';
const done=msg=>{U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);U.toast(msg)};
U.assentButtons=(n,b)=>`<p class="say">${D.override(n,b)?'Two thirds voted yes. A veto will be overridden.':'A veto costs 4 cohesion.'} ${D.unconstitutional(U.sim,n,b)?'The Supreme Court will block this measure.':''}</p><div style="display:flex;gap:8px">${button('assent:'+b.id+':yes','Sign',false,'pri')}${button('assent:'+b.id+':no','Veto',false,'war')}</div>`;
A.assent=([id,v])=>{
 if(U.sim.S.me?.office!=='head')return;
 const s=U.sim,n=s.me,b=n.bills.find(x=>x.id===+id);
 if(b?.status!=='Pending')return;
 const result=s.assent(n,b,v==='no');if(U.modal)U.close(true);done(result);
};
const chamber=U.PN.gov_chamber;
U.PN.gov_chamber=()=>{
 const s=U.sim,n=s.n(U.vn);
 return `<h3>${D.institution(n)}</h3><div class="card"><p class="say">${D.GOV[n.gov].demo?'A two-thirds vote ('+Math.ceil(n.chamber*2/3)+' seats) overrides the leader’s veto.':'The leader has final veto power.'} ${n.gov==='pres'?'The court blocks fully restricted liberties and broad emergency powers in peacetime.':''} Unsigned bills take effect after 30 days unless blocked.</p>
 ${head()?n.bills.filter(b=>b.status==='Pending').map(b=>`<b>${D.LAWS[b.k].n} · ${D.LAWS[b.k].lv[b.t]}</b>${U.assentButtons(n,b)}`).join(''):''}</div>`+U.floorPanel(n)+chamber()
};
const glyph={
 bomber:'M32 3 63 31 44 27 40 32 32 27 24 32 20 27 1 31Z',
 corvette:'M2 21H62L51 31H13ZM14 19V14H24L28 7H38V14H45V19ZM32 6V1H34V6Z',
 deterrent:'M29 20A4 4 0 1 1 35 20A4 4 0 0 1 29 20M25 17H13A19 19 0 0 1 23 1L29 12ZM35 12 41 1A19 19 0 0 1 51 17H39ZM29 23 23 33H41L35 23Z'
};
U.PN.econ_bank=function(){
 const s=U.sim,n=s.n(U.vn),e=n.ec,rate=D.policyRate(e),auto=e.policy==null,reserve=e.reserve??10;
 const fmt=x=>x.toFixed(2)+'%',cost=r=>D.money(e.debt*(1+.62*r)/1200);
 const risk=e.risk||0,target=rate+risk,next=e.rate+.18*(target-e.rate);
 const panel=(label,v,sub)=>`<div><span>${label}</span><b>${v}</b><small>${sub}</small></div>`;
 const group=items=>`<div style="display:grid;grid-template-columns:repeat(${items.length},minmax(0,1fr));gap:5px">${items.join('')}</div>`;
 return `<h3>Federal Reserve</h3>
 <div class="card command"><div class="signal">${auto?'AUTOMATIC':'MANUAL'} · POLICY RATE</div>
 <strong style="font-size:34px;display:block;margin:8px 0">${fmt(rate)}</strong>
 ${head()?group([-1,-.25,.25,1].map(x=>button('bank:rate:'+x,(x>0?'+':'−')+Math.abs(x).toFixed(2),x>0?rate>=28:rate<=0)))+`<p class="say">Adjust in percentage points. Your rate stays in force until changed.</p>`+button('bank:auto:0',(auto?'Automatic policy':'Restore automatic policy')+' · '+fmt(D.autoRate(e)),auto):'<p class="say">Only the head of government can set policy.</p>'}
 <p class="say">Higher rates cool demand and price growth, but can slow hiring and raise debt costs. Lower rates encourage borrowing.</p></div>
 <div class="kp">${panel('Inflation',fmt(e.inf),'Annual pace')}${panel('Unemployment',fmt(e.un),'Labor force')}${panel('Market rate',fmt(e.rate),'Next month ≈ '+fmt(next))}${panel('Debt interest',cost(e.rate),'Monthly · next ≈ '+cost(next))}</div>
 <p class="say">Markets move gradually toward the policy rate plus ${fmt(risk)} for risk. Estimates hold debt and risk steady.</p>
 <h3>Federal banking</h3><div class="card command"><b>Bank reserve requirement · ${reserve}%</b>
 <p class="say">Banks holding more cash in reserve lend less. This affects business investment and household demand.</p>
 ${head()?group([5,10,20].map(r=>button('bank:reserve:'+r,r+'%',reserve===r,reserve===r?'pri':''))):''}
 <p class="say">Private lending rate · <b>${fmt(D.loanRate(e))}</b></p></div>`
};
A.bank=([k,v])=>{
 const s=U.sim;if(!head()||!s.bankOrder(s.me,k,+v))return;
 done(k==='reserve'?'Bank reserves set to '+v+'%':k==='auto'?'Automatic policy restored':'Policy rate set to '+s.me.ec.policy.toFixed(2)+'%')
};
U.PN.mil_command=()=>{
 const s=U.sim,n=s.n(U.vn),foes=s.live().filter(b=>s.hostile(n,b)),fleet=n.corvette&&s.coastal(n.i);
 const card=(k,title,cost,desc,lock='')=>`<div class="card command"><div style="display:flex;align-items:center;gap:12px"><svg width="53" height="32" viewBox="0 0 64 36" fill="${k==='deterrent'?'#ffbd83':'#87d5f4'}"><path d="${glyph[k]}"/></svg><b>${title}</b></div><p class="say">${desc}</p>${!n[k]&&head()?U.requirements(n,D.orders[k]):''}${n[k]?`<strong class="${lock?'bad':'ok'}">${lock?'Offline · '+lock:'In service'}</strong>`:head()?button('procure:'+k,lock||s.shortage(n,D.orders[k])||((k==='deterrent'?'Fund program':'Acquire')+' · $'+cost+'B'),!!lock||!!s.shortage(n,D.orders[k])||n.ec.tre<cost):''}</div>`;
 const wait=Math.max(0,(n.patrolDue||0)-s.S.day);
 const left=Math.max(0,(n.nuclearDue||0)-s.S.day),percent=Math.floor(100*(1-left/(n.hz.tested?360:D.programDays)));
 const program=n.nuclearDue?`<div class="card command"><b>Nuclear program · ${percent}%</b>
 <p class="say">$50B funded · ${Math.ceil(left/30)} months left</p>
 <progress style="width:100%;accent-color:#ffbd83" max="100" value="${percent}"></progress>
 <p class="say">Completion · ${s.date(n.nuclearDue)}${s.rich(n)?'':' · Will remain offline until eligible'}</p></div>`:'';
 const policy='Reactors and programs stay secret. Spies can discover them. Tests and public threats reveal your arsenal. Once aware, allies and regional defense partners have 100 trust. Non-allies face 100 tension unless protected by a defense pact of three or more. Armed nations retaliate automatically.';
 return `<div class="signal">TREASURY · ${D.money(n.ec.tre)} &nbsp; GDP · ${D.money(n.ec.gdp)}</div>
 ${!head()?'<p class="say">Only the head of government can issue orders.</p>':''}
 ${U.aiCard(n)}
 ${card('bomber','Stealth bomber',12,'One flying wing per nation. Open Arsenal in battle for a wide bombing run. Adds 9% strength to simulated battles.')}
 ${card('corvette','Patrol corvette',2,'Adds 12% naval strength. Contest one enemy convoy every 90 days during war.',s.coastal(n.i)?'':'Coast required')}
 ${fleet&&head()?foes.filter(b=>s.coastal(b.i)).map(b=>button('patrol:'+b.i,wait?'Patrol ready in '+wait+' days':'Intercept · '+E(b.name)+' · '+Math.round(100*D.interceptChance(n,b))+'%',!!wait)).join(''):''}
 ${program}
 <p class="say">${policy}</p>
 ${strategicPanel(s,n,foes)}
 <h3>Regional defense</h3><p class="say">Nearby powers defend any member attacked from outside. Offensive wars receive no automatic support.</p>
 ${s.S.compacts?.map(p=>`<div class="card command"><b>${E(p.name)}</b>${p.ids.map(i=>`<div class="li">${U.fl(s.n(i))}<span>${E(s.n(i).name)}</span></div>`).join('')}</div>`).join('')||'<p class="say">No qualifying trio this year.</p>'}
 <h3>Known deterrents</h3><p class="say">${s.live().filter(b=>b===n||b.declared?s.armed(b):s.knows(n,b)).map(b=>E(b.name)+(b===n?' × '+s.stock(b):b.declared?' · public':' · last reported')).join(' · ')||'None confirmed'}</p>`
};
A.procure=k=>{const s=U.sim;if(head()&&s.acquire(s.me,k))done(k==='deterrent'?'Program funded · Ready '+s.date(s.me.nuclearDue):'Acquired and in service')};
A.patrol=i=>{const s=U.sim;if(head())done(s.skirmish(s.me,s.n(+i))||'Patrol unavailable')};
function chamberOrders(s,a,b){
 const z=s.warningFor(a,b),day=s.S.day;
 if(!s.cityTargets(b).length)return '<p class="say">No uncontaminated cities under their control.</p>';
 if(!z&&s.P(a.i,b.i).nextWarning>day)return '<p class="say">Another warning is possible on '+s.date(s.P(a.i,b.i).nextWarning)+'.</p>';
 if(!z)return button('ultn:'+b.i,'Threaten nuclear use · '+E(b.name),false,'war');
 return `<div class="card command"><b>${E(b.name)} · Ultimatum refused</b>
 <p class="say">${z.counter&&s.armed(b)?'Counter-threat active. Your capital faces automatic retaliation. ':''}Warning expires ${s.date(z.expires)}.</p>
 ${day<z.ready?`<p>Return to World and advance ${z.ready-day} days for review.</p>`:button('citylist:'+b.i,'Review cities',false,'war')}
 ${button('withdrawn:'+b.i,'Withdraw threat')}</div>`
}
function strategicPanel(s,n,foes){
 const day=s.S.day,full=s.stock(n)>=12,armed=s.armed(n),own=head();
 const nearby=s.live().filter(b=>s.canPressure(n,b));
 const talks=s.live().filter(b=>b!==n&&s.P(n.i,b.i).recovery?.from===n.i&&!s.P(n.i,b.i).al&&!s.war(n.i,b.i));
 return `<h3>Strategic arsenal</h3><div class="card command">
 <div style="display:flex;align-items:center;gap:12px"><svg width="45" height="30" viewBox="0 0 64 36" fill="#ffbd83"><path d="${glyph.deterrent}"/></svg><b>${s.stock(n)} / 12 weapons · ${armed?'Active':s.stock(n)?'Offline':'Empty'}</b></div>
 <div style="display:flex;gap:5px;margin:12px 0">${Array.from({length:12},(_,i)=>`<i style="height:6px;border-radius:2px;flex:1;background:${i<s.stock(n)?'#ffbd83':i===s.stock(n)&&n.nuclearDue?'#87d5f4':'#344758'}"></i>`).join('')}</div>
 <p class="say">Each weapon costs $50B and takes 30 months before certification, 12 afterward. Each requires two metal. Requires a reactor and a top-two economy of $1T or more. Only one program can run at a time.</p>
 ${U.arsenalTest(s,n)}
 ${own&&!n.nuclearDue&&!full?button('procure:deterrent',!n.reactor?s.reactorState(n)||'Reactor required':!s.rich(n)?'Wealth threshold unmet':s.projectGap(n,false)||'Fund program · $50B',!!s.projectGap(n,false)||!n.reactor||!s.rich(n)||n.ec.tre<50):''}
 ${!n.reactor&&own?button('tab:econ:build','View reactor in Build'):''}</div>
 ${armed&&own?`<h3>Wartime ultimatum</h3><p class="say">Demand peace before a strike. A refusal starts a seven-day wait. Each launch needs a fresh threat.</p>
 ${foes.map(b=>chamberOrders(s,n,b)).join('')||'<p class="say">No active enemy.</p>'}
 <h3>Regional pressure</h3><p class="say">Your arsenal gives you leverage in nearby trade and non-aggression talks. A forced trade demand costs 6 reputation. Refusal can unite rivals.</p>
 ${nearby.map(b=>button('leanon:'+b.i,'Demand trade · '+E(b.name)+' · '+Math.round(s.coercion(n,b)*100)+'%')).join('')||'<p class="say">No eligible neighbors.</p>'}`:''}
 ${own&&talks.length?'<h3>Reconstruction diplomacy</h3>'+talks.map(b=>{
  const q=s.P(n.i,b.i).recovery,early=q.after>day,neutral=s.isNeu(n.i)||s.isNeu(b.i);
  return `<div class="card command"><b>${E(b.name)}</b><p class="say">Aid repairs damage and cuts fallout by one year. They can accept aid and decline an alliance.</p>${button('recovernation:'+b.i,early?'Talks open '+s.date(q.after):neutral?'Neutrality in force':'Offer $5B aid and an alliance',early||neutral||n.ec.tre<5)}</div>`
 }).join(''):''}
 ${n.lastCrisis?button('lastcrisis','Last strike report · '+s.date(n.lastCrisis.day)):''}`
}
function crisisDialog(title,body,actions,tag='STRATEGIC COMMAND'){
 U.modalOpen(`<div class="mt"><span>${tag}</span><h2>${E(title)}</h2></div><div class="mc">${body}</div><div class="mf">${actions}</div>`,'#713823')
}
const cancel=()=>button('mclose','Stand down');
function crisisResult(msg){
 U.close(true);done('Command updated');
 crisisDialog('Diplomatic response',`<p>${E(msg||'Conditions changed. Review your orders.')}</p>`,button('mclose','Close'))
}
A.ultn=i=>{
 const s=U.sim,b=s.n(+i);if(!head())return;
 crisisDialog('Demand peace from '+b.name+'?',`<p>This reveals your arsenal worldwide and costs 8 reputation. ${s.war(s.me.i,b.i)?.world?'A threat alone cannot end a world war.':'Acceptance ends the war for both sides.'} Refusal may bring them a new ally or a counter-threat.</p><p>This warning alone does not launch a weapon.</p>`,cancel()+button('issueult:'+i,'Issue threat',false,'war'))
};
A.issueult=i=>{const s=U.sim;if(head())crisisResult(s.nuclearWarning(s.me,s.n(+i)))};
A.withdrawn=i=>{
 const s=U.sim;if(!head())return;const w=s.war(s.me.i,+i);if(w?.warnings){delete w.warnings[s.me.i+'_'+i];done('Threat withdrawn')}
};
A.leanon=i=>{
 if(!head())return;
 crisisDialog('Pressure '+U.sim.n(+i).name+'?', '<p>A nuclear trade demand reveals your arsenal worldwide. You lose 6 reputation and damage relations. You can make this demand once a year. This does not authorize a strike.</p>',cancel()+button('forcetrade:'+i,'Issue trade demand'))
};
A.forcetrade=i=>{const s=U.sim;if(head())crisisResult(s.regionalDemand(s.me,s.n(+i)))};
A.recovernation=i=>{const s=U.sim;if(head())crisisResult(s.reconcile(s.me,s.n(+i)))};
A.citylist=i=>{
 const s=U.sim,b=s.n(+i),z=s.warningFor(s.me,b);
 if(!head()||!z||z.ready>s.S.day)return;
 crisisDialog(b.name+' · City review',s.cityTargets(b).map(x=>button('authorize:'+i+':'+x.id,E(x.nm)+(x.id===b.cap?' · Capital':'')+' · '+x.pop.toFixed(2)+'M')).join(''),cancel())
};
A.authorize=([i,r])=>{
 const s=U.sim,b=s.n(+i),x=s.S.R[+r];if(!head()||!s.warningFor(s.me,b))return;
 crisisDialog(x.nm+' · '+b.name,`<p class="bad">${s.armed(b)?'Counter-threat active. Their response will hit your capital.':'The war may continue after the strike.'}</p><p>One weapon will be spent. The city will lose 32% of its population. Infrastructure, farmland and industry will suffer severe damage, with five years of fallout.</p><p>−35 reputation · −10 stability · Worldwide condemnation. This decision is permanent.</p>`,cancel()+button('release:'+i+':'+r+':'+Number(s.armed(b)),'Confirm strike',false,'war'),'FINAL AUTHORIZATION')
};
function showReport(report,animate){
 const h=report.hits[0];
 const sky=Array.from({length:34},(_,i)=>{const y=150-(i*37%49);return `<path d="M${10*i} 172V${y}h9V172Z"/>`}).join('');
 const plumes=Array.from({length:15},(_,i)=>`<circle cx="${170+Math.sin(i*4)*54}" cy="${54+Math.cos(i*4)*11}" r="${15+i%5}"/>`).join('');
 const scene=`<svg class="${animate?'shockscene':''}" style="width:100%;border-radius:12px" viewBox="0 0 340 170" role="img" aria-label="Fallout over the city skyline">
 <defs><radialGradient id="glow"><stop stop-color="#fff6bc"/><stop offset=".4" stop-color="#f78939"/><stop offset="1" stop-color="#3a1920" stop-opacity="0"/></radialGradient><linearGradient id="ash" x2="0" y2="1"><stop stop-color="#783622"/><stop offset="1" stop-color="#ffb251"/></linearGradient></defs>
 <rect width="340" height="170" fill="#151d2a"/><circle class="flare" cx="170" cy="132" r="175" fill="url(#glow)"/>
 <g class="cloud" fill="url(#ash)"><path d="M130 153Q178 97 140 52H200Q162 97 210 153Z"/>${plumes}</g>
 <ellipse class="wave" cx="170" cy="148" rx="186" ry="35" fill="none" stroke="#ffdfa6" stroke-width="3"/>
 <g fill="#10151e">${sky}</g></svg>`;
 crisisDialog(report.response?'Nuclear exchange':h.name+' devastated',scene+report.hits.map(x=>`<p><b>${E(x.name)}</b> · ${x.lost.toLocaleString('en-US')} residents lost</p>`).join('')+`<p>${E(report.result)}</p>`,button('mclose','Close')+button('where:'+h.id,'View city').replace('where:','groundzero:'),'AFTERMATH · '+U.sim.date(report.day));
 if(animate)D.audio.play('big')
}
A.groundzero=i=>{U.close(true);A.where(i)};
A.lastcrisis=()=>showReport(U.sim.n(U.vn).lastCrisis,false);
A.release=([i,r,armed])=>{
 const s=U.sim,b=s.n(+i);U.close(true);if(!head())return;
 const report=Number(s.armed(b))===+armed&&s.nuclearExchange(s.me,b,+r);
 done(report?'Strike recorded':'Conditions changed. Review the warning.');
 if(report)showReport(report,true)
};
})(globalThis.D);
/* Constitutional institutions and international addresses */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc;
const btn=(act,label,disabled=false)=>`<button class="btn pri" data-a="${act}" ${disabled?'disabled':''}>${label}</button>`;
const refresh=msg=>{U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);U.toast(msg)};
const bio=(n,title,p)=>`<div class="row"><div class="face">${D.face(p.nm,n.col,n.gov==='junta')}</div><div class="g"><small>${title}</small><b>${E(p.nm)}</b><p>${D.TRAIT[p.k].n} · ${D.voices[p.k][2]} +12 pts</p></div></div>`;
const overview=U.PN.gov_over;
U.PN.gov_over=()=>{
 const s=U.sim,n=s.n(U.vn),e=s.executive(n),v=e?.main;
 return `<section class="ops"><div class="console">${bio(n,D.GOV[n.gov].head+' · '+s.age(s.vital(n)),n.leader)}<!--line-->
 ${v?(n.gov==='mon'?bio(n,v.title+' · '+v.age,v):'')+`<p>“${D.voices[v.k][0]}”</p><small>${n.gov==='mon'?'The crown':v.nm} · ${D.officeEffect(v.k)} a year</small>
 ${n.gov==='mon'?`<p>Heir · ${E(e.next.nm)} · ${D.TRAIT[e.next.k].n}. The crown passes at 80.</p>`:
 ``}`:''}
 <div class="paths">${btn('tab:gov:cabinet','Cabinet')+btn('tab:gov:summits','Summits')}</div><div class="paths">${btn('tab:gov:bench','Supreme Court')+btn('tab:gov:chamber',n.gov==='pres'?'Congress':'Lawmakers')}</div></div></section>`+overview()
};
A.changeVP=()=>{if(U.mine()&&U.sim.replaceVP(U.sim.me))refresh('Vice president appointed')};
A.challengeLaw=k=>{const s=U.sim;if(!U.mine())return;const v=s.petition(s.me,k);if(v)refresh(v.block?'Law overturned':'Law upheld')};
U.PN.gov_bench=()=>{
 const s=U.sim,n=s.n(U.vn);
 const docket=(n.docket||[]).map(v=>`<details class="console"><summary><b>${D.LAWS[v.k].n} · ${v.block?'Struck down':'Upheld'}</b><br>${v.against}–${7-v.against} to overturn · ${s.date(v.day)}</summary><p>${E(v.leader)} · ${D.LAWS[v.k].lv[v.t]}</p><p>${v.why}</p>${v.votes.map(j=>`<div class="justice">${E(j.nm)}<span>${j.no?'Overturn':'Uphold'}</span></div>`).join('')}</details>`).join('');
 return `<section class="ops"><div class="signal">SUPREME COURT · SEVEN JUSTICES</div>
 <p>Four votes can block a ruler, even after a veto override. Justices review civil liberties, surveillance, conscription, immigration and emergency powers. In unions of states they also hear challenges to federal economic and social policies. Wartime exceptions face review when peace returns.</p>
 <div class="console">${D.bench(s,n).map(j=>`<div class="justice"><div><b>${E(j.nm)}</b><p>${j.style[0]} · ${j.style[1]}</p></div><span>${['Rights','Centrist','Executive'][j.lean]} · ${Math.ceil(j.months/12)}y</span></div>`).join('')}</div>
 <h3>Constitutional challenges</h3>
 ${D.reviewKeys.map(k=>{
 const t=n.laws[k].l,issue=D.challenge(s,n,{k,t});if(!issue)return '';
 const wait=n.docket?.some(v=>v.k===k&&v.t===t&&s.S.day-v.day<360);
 return `<div class="console"><b>${D.LAWS[k].n} · ${D.LAWS[k].lv[t]}</b><p>${issue[1]} If overturned, the standard becomes ${D.LAWS[k].lv[issue[2]]} and the government loses 3 cohesion.</p>${U.mine()?btn('challengeLaw:'+k,wait?'Reviewed this year':'Petition the court',wait):''}</div>`}).join('')||'<p>No current laws qualify for a challenge.</p>'}
 <h3>Case history</h3>${docket||'<p>No decisions yet.</p>'}</section>`;
};
let venue='assembly',target,speaker,topic,opening='',world,cycle;
const select=(label,key,value,items)=>`<label>${label}<select data-c="${key}">${items.map(([v,t])=>`<option value="${v}" ${value===v?'selected':''}>${E(t)}</option>`).join('')}</select></label>`;
U.INP.diplomat=v=>{speaker=v;U.panel()};
U.INP.partnerNation=v=>{target=+v;topic=null;U.panel()};
U.INP.messageType=v=>{topic=v;U.panel()};
U.INP.salute=v=>{opening=v};
A.venue=k=>{venue=k;topic=null;opening='';U.panel()};
A.deliver=()=>{
 const s=U.sim;if(!U.mine())return;
 const ev=s.address(s.me,target,venue,speaker,topic,opening);
 if(ev){opening='';refresh(ev.result)}
};
U.PN.gov_summits=()=>{
 const s=U.sim,n=s.n(U.vn),others=s.live().filter(z=>z!==n),session=D.session(s);
 if(world!==s||cycle!==session){world=s;cycle=session;target=null;topic=null;opening='';speaker='leader';venue='assembly'}
 const list=s.delegates(n);
 if(!list.some(d=>d.id===speaker))speaker='leader';
 if(!others.some(z=>z.i===target))target=others.find(z=>s.war(n.i,z.i))?.i??others[0]?.i;
 const who=list.find(d=>d.id===speaker),topics=s.speechOptions(n,s.n(target),venue,who),item=topics.find(t=>t.id===topic)||topics.find(t=>t.id!=='warn')||topics[0];
 topic=item?.id;
 const used=n.spoken?.[venue]===session;
 const log=(s.S.addresses||[]).map(v=>`<article class="console"><small>${D.venues[v.venue]} · ${s.date(v.d)}</small><b>${E(v.who)} · ${E(s.n(v.a).name)}</b><p>“${E(v.words)}”</p><strong>${E(v.result)}</strong></article>`).join('');
 return `<section class="ops"><div class="signal">SUMMITS · NEXT SESSION ${s.date((session+1)*180)}</div>
 <p>One speech at each forum every six months. Your topic determines the proposal. Speaker and relations affect the response.</p>
 <div class="paths">${Object.entries(D.venues).map(([k,title])=>`<button data-a="venue:${k}" aria-pressed="${k===venue}">${title}<small>${n.spoken?.[k]===session?'Delivered':'Floor open'}</small></button>`).join('')}</div>
 ${U.mine()&&!used&&item?`<div class="console">
 ${select('Speaker','diplomat',speaker,list.map(v=>[v.id,v.nm]))}
 ${select('Address','partnerNation',target,others.map(z=>[z.i,z.name+(s.war(n.i,z.i)?' · At war':s.P(n.i,z.i).al?' · Ally':'')]))}
 ${select('Topic','messageType',topic,topics.map(x=>[x.id,x.title]))}
 <label>Opening line · optional<textarea maxlength="180" rows="2" data-i="salute" placeholder="Members of the assembly…">${E(opening)}</textarea></label>
 <blockquote>“${E(item.words)}”</blockquote><p>${E(item.effect)}</p>
 ${item.odds!==undefined?`<small>${Math.round(item.odds*100)}% chance of acceptance</small>`:''}
 ${btn('deliver','Deliver address')}</div>`:used?'<p>Your delegation has spoken at this forum.</p>':!others.length?'<p>No other delegations remain.</p>':''}
 <h3>From the floor</h3>${log||'<p>No speeches yet.</p>'}</section>`;
};
})(globalThis.D);
