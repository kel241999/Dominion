/* ==== statecraftview.js ==== Government › Security (camps), Government › Private talks,
   Military › Space (satellites) and the counterintelligence card in Military › Intel. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,P=U.PN,E=U.esc,C=D.clamp;
const btn=(act,label,lock=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${lock?'disabled':''}>${label}</button>`;
const row=(a,b,c='')=>`<div class="accountRow"><span>${a}</span><b class="${c}">${b}</b></div>`;
const meter=(v,c='#75dbcb')=>`<div class="hzMeter"><i style="width:${C(v,0,100)}%;background:${c}"></i></div>`;
const view=()=>U.sim.n(U.vn);
const cash=v=>'$'+D.money(v);
const people=k=>(Math.round(k)*1000).toLocaleString('en-US');
const select=(label,key,value,items)=>`<label>${label}<select data-c="${key}">${items.map(([v,t])=>`<option value="${v}" ${String(value)===String(v)?'selected':''}>${E(t)}</option>`).join('')}</select></label>`;
Object.assign(U.bookNames,{camps:'Camp operations',campBuild:'Camp construction',counterintel:'Counterintelligence',space:'Space command'});
D.DK.privateCall=['mail','#3b3f6e'];
/* keep the open tab in view in the swipeable tab row */
const panel=U.panel;
U.panel=function(){
 const out=panel.apply(this,arguments),row=document.querySelector('#pt'),b=row?.querySelector('button.on');
 if(row&&b)row.scrollLeft=b.offsetLeft-(row.clientWidth-b.offsetWidth)/2;
 return out;
};
function done(text){
 if(U.modal)U.close(true);
 U.events(U.sim.drain());U.hud();U.panel();if(U.sheet)U.reSheet();U.autosave(1);if(text)U.toast(text);
}
function confirm(tag,title,body,act,label,color='#3a2a2c'){
 U.modalOpen(`<div class="mt"><span>${tag}</span><h2>${E(title)}</h2></div><div class="mc ops accounts">${body}</div><div class="mf">${btn('mclose','Cancel')}${btn(act,label,false,'pri')}</div>`,color);
}
function notice(tag,title,text,color='#24415a'){
 U.modalOpen(`<div class="mt"><span>${tag}</span><h2>${E(title)}</h2></div><div class="mc"><p>${E(text)}</p></div><div class="mf">${btn('mclose','Close',false,'pri')}</div>`,color);
}

/* ================= Government › Security ================= */
let campKind='work',campSite=null;
U.INP.campSite=v=>{campSite=+v;U.panel()};
A.campKind=k=>{if(D.CAMPS[k]){campKind=k;U.panel()}};
function leakOdds(s,n,k){
 return Math.round(100*((k==='work'?.012:.009)+.006*Math.max(0,s.L(n,'lib')-1)+(n.hz?.fled>.01?.008:0)));
}
function campCard(s,n,c,mine){
 const z=D.CAMPS[c.k],x=s.S.R[c.r],seen=Object.keys(c.seen||{}).length,ci=mine?s.ciTier(n):0;
 const status=c.exposed?`<strong class="bad">Exposed · ${s.date(c.exposed)}</strong>`:
  seen&&ci>=2?`<strong class="bad">Secret · ${seen} foreign service${seen>1?'s have':' has'} seen it</strong>`:'<small>Secret</small>';
 return `<div class="console"><b>${z.n} · ${E(x?.nm||'')}</b>${status}
  ${row('Held',people(s.held(c)))}${row('Opened',s.date(c.d))}${row('Running cost',cash(z.run)+'/mo')}
  ${c.court?`<p class="say">The high court rules on the decree by ${s.date(c.court)}.</p>`:''}
  ${mine?btn('campClose:'+c.id,'Close the camp',s.S.me.office!=='head'):''}</div>`;
}
P.gov_security=()=>{
 const s=U.sim,n=view(),mine=U.mine(),list=s.camps(n),rule=s.campRule(n),g=D.GOV[n.gov],head=mine&&s.S.me.office==='head';
 const pm=g.demo&&n.gov!=='pres';
 const who=!g.demo?`As ${g.head} of a ${g.n.toLowerCase()} you can order camps without a vote.`:
  n.gov==='pres'?'The states, the courts and the constitution stop any president from opening camps. Only dictatorships and prime ministers ruling by decree can.':
  rule?'A prime minister can only open camps by ruling by decree: raise Emergency powers to Broad decrees or Martial law under Laws first.':
  'You are ruling by decree. Each camp costs coalition support and party standing, brings the day elections are cancelled closer, and can be struck down by the high court within 90 days unless civil liberties are Restricted.';
 let order='';
 if(mine&&!rule){
  const sites=s.campSites(n);
  if(!sites.some(x=>x.id===campSite))campSite=sites[0]?.id??null;
  const z=D.CAMPS[campKind],lock=s.campLock(n,campKind,campSite??undefined);
  order=`<h3>Give the order</h3><div class="console">
   <div class="chips">${Object.entries(D.CAMPS).map(([k,v])=>`<button class="chip ${k===campKind?'on':''}" data-a="campKind:${k}">${v.n}</button>`).join('')}</div>
   <p>${z.s}</p>
   <div class="perks">${z.on.map(x=>row(x,'','ok')).join('')}${z.off.map(x=>row(x,'','bad')).join('')}</div>
   ${sites.length?select('State','campSite',campSite,sites.map(x=>[x.id,x.nm+(x.id===n.cap?' · capital':'')+' · '+x.pop.toFixed(1)+'M people'])):''}
   ${row('Construction',cash(z.build))}${row('Running cost',cash(z.run)+' a month')}
   ${row('Chance it leaks each month','about '+leakOdds(s,n,campKind)+'%')}
   <small>Foreign spies and satellites can also find it. If the world finds out, democracies cut ties, sanctions follow and the Council votes on human rights.</small>
   ${btn('campReview',lock||'Review the order · '+cash(z.build),!!lock||!head,'pri')}</div>`;
 }
 const others=s.live().filter(b=>b!==n).map(b=>[b,s.knownCamps(n,b)]).filter(([,L])=>L.length);
 const watch=(s.S.rights||[]).slice(0,8).map(r=>`<div class="console"><small>${s.date(r.d)}</small><b>${E(s.n(r.n).name)} · ${D.CAMPS[r.k].n}</b><p>${E(s.S.R[r.r]?.nm||'')}${r.by>=0?' · revealed by '+E(s.n(r.by).name):''}</p></div>`).join('');
 return `<section class="ops accounts"><div class="signal">INTERNAL SECURITY · ${E(n.name)}</div>
  <div class="console"><b>${pm&&list.length?'Rogue prime minister':g.head}</b><p>${who}</p>
  ${mine?row('Influence',Math.floor(s.S.me.pc)):''}${row('Division',Math.round(s.division(n).v)+' · '+D.divisionWord(s.division(n).v))}</div>
  <h3>Camps · ${list.length}</h3>${list.map(c=>campCard(s,n,c,mine)).join('')||'<p class="say">No camps are open.</p>'}
  ${order}
  <h3>Human rights watch</h3>
  ${others.length?`<div class="console">${others.map(([b,L])=>row(E(b.name),L.length+' camp'+(L.length>1?'s':'')+(L.some(c=>!c.exposed)?' · known to your services':''),'bad')).join('')}</div>`:'<p class="say">Your services know of no camps abroad. CIA missions and surveillance satellites can find hidden ones.</p>'}
  ${watch}</section>`;
};
A.campReview=()=>{
 const s=U.sim,n=s.me;if(!U.mine())return;
 const z=D.CAMPS[campKind],lock=s.campLock(n,campKind,campSite??undefined);
 if(lock){U.toast(lock);return}
 const x=s.S.R[campSite],pm=D.GOV[n.gov].demo;
 confirm(pm?'Rule by decree':'Order of the '+D.GOV[n.gov].head,'Open a '+z.n.toLowerCase()+' in '+x.nm+'?',
  `<p>${z.s}</p>${row('Construction',cash(z.build))}${row('Running cost',cash(z.run)+' a month')}${row('Held at first','about '+people(x.pop*z.per*.3))}
  ${pm?'<p class="bad">Coalition cohesion −15. Your party takes a hit. The high court reviews the decree within 90 days.</p>':''}
  <small>History remembers this. Survivors, spies and satellites can expose it at any time.</small>`,
  'campOpen','Give the order');
};
A.campOpen=()=>{const s=U.sim;if(U.mine()&&s.openCamp(s.me,campKind,campSite))done(D.CAMPS[campKind].n+' opened')};
A.campClose=id=>{
 const s=U.sim,n=s.me,c=n&&s.camps(n).find(c=>c.id===+id);if(!U.mine()||!c)return;
 confirm('Internal security','Close the '+D.CAMPS[c.k].n.toLowerCase()+'?',`<p>About ${people(s.held(c))} people go free. Stability falls for a while${c.exposed?'. Democracies soften a little toward you':''}.</p>`,'campShut:'+id,'Close it','#24415a');
};
A.campShut=id=>{const s=U.sim;if(U.mine()&&s.closeCamp(s.me,+id))done('Camp closed')};

/* ================= Government › Private talks ================= */
const bondColor=v=>v>=30?'#75dbcb':v>=0?'#b9d98a':v>-30?'#ffc978':'#ff9a78';
const dealLabel=(s,t,k)=>{const v=t.deals[k];if(k==='against')return 'Against '+(s.n(v.id)?.name||'a rival');return D.TALKS[k].n};
function leaderRow(s,n,b){
 const t=s.tie(n.i,b.i),bond=Math.round(t?.bond||0),deals=t?s.activeDeals(t):[],w=s.war(n.i,b.i);
 const lock=s.talkLock(n,b,'rapport');
 return `<div class="console talkRow"><div class="row"><div class="face s">${D.face(b.leader.nm,b.parties[b.pm]?.c||b.col,b.gov==='junta')}</div>
  <div class="g"><b>${E(b.leader.nm)}</b><small>${E(D.GOV[b.gov].head)} · ${U.fl(b)} ${E(b.name)}${w?' · at war':s.P(n.i,b.i).al?' · ally':''}</small></div></div>
  ${row('Personal bond',(bond>0?'+':'')+bond)}${meter(50+bond/2,bondColor(bond))}
  ${row('Their opinion of your country',Math.round(s.S.O[b.i][n.i]))}
  ${deals.length?`<div class="chips">${deals.map(k=>`<span class="chip on">${E(dealLabel(s,t,k))}</span>`).join('')}</div>`:''}
  ${t?.exposed?'<small class="bad">This channel was exposed '+s.date(t.exposed)+'</small>':t?.known.length?'<small>Known to '+t.known.map(i=>E(s.n(i)?.name||'')).join(', ')+'</small>':''}
  ${btn('talkOpen:'+b.i,lock&&lock.startsWith('Next')?lock:'Private call',!!lock&&lock.startsWith('Next'))}</div>`;
}
P.gov_talks=()=>{
 const s=U.sim,n=view();
 if(!U.mine())return `<section class="ops accounts"><div class="signal">PRIVATE TALKS</div><p class="say">Private channels between leaders cannot be seen from outside.</p></section>`;
 const tier=s.ciTier(n),others=s.live().filter(b=>b!==n).sort((a,b)=>s.bond(n.i,b.i)-s.bond(n.i,a.i)||s.S.O[b.i][n.i]-s.S.O[a.i][n.i]);
 const seen=s.visibleTies(n);
 return `<section class="ops accounts"><div class="signal">PRIVATE TALKS · ${Math.floor(s.S.me.pc)} INFLUENCE</div>
  <p>Call another leader one on one. No aides, no record. The personal bond you build is separate from relations between your countries, but it still moves them: opinions drift, deals come easier and wars get harder to start. Each call costs ${D.talkCost} influence. One call per leader every 60 days. A bond ends when either of you leaves office.</p>
  ${others.map(b=>leaderRow(s,n,b)).join('')}
  <h3>Secret channels abroad</h3>
  ${tier>=3?(seen.length?seen.map(t=>{const a=s.n(t.a),b=s.n(t.b),d=s.activeDeals(t);return `<div class="console"><b>${E(a.leader.nm)} · ${E(b.leader.nm)}</b><small>${E(a.name)} and ${E(b.name)}</small>${row('Bond',(t.bond>0?'+':'')+Math.round(t.bond))}${d.length?'<p>'+d.map(k=>E(dealLabel(s,t,k))).join(' · ')+'</p>':''}</div>`}).join(''):'<p class="say">Your counterintelligence has not uncovered any channel yet. It checks every month.</p>')
  :`<div class="console"><b>Counterintelligence · ${D.CI[tier]}</b><p>Only a top-tier counterintelligence service can see private channels between other leaders.</p>${btn('tab:mil:intel','Military › Intel')}</div>`}
 </section>`;
};
function talkSheet(){
 const s=U.sim,n=s.me,b=s.n(U.sheet.who);
 if(!n||!b?.alive||!U.mine())return null;
 const t=s.tie(n.i,b.i),rivals=s.live().filter(c=>c!==n&&c!==b).sort((x,y)=>s.S.O[b.i][x.i]-s.S.O[b.i][y.i]);
 if(!rivals.some(c=>c.i===U.sheet.rival))U.sheet.rival=rivals[0]?.i;
 const items=Object.entries(D.TALKS).map(([k,z])=>{
  const x=k==='against'?U.sheet.rival:undefined,lock=s.talkLock(n,b,k,x),odds=Math.round(100*s.talkOdds(n.i,b.i,k,x));
  if(z.war&&!s.war(n.i,b.i))return '';
  return `<div class="console"><b>${z.n}</b><p>${z.s}</p>
   ${k==='against'&&rivals.length?select('Rival','talkRival',U.sheet.rival,rivals.map(c=>[c.i,c.name+' · their view '+Math.round(s.S.O[b.i][c.i])])):''}
   ${lock?`<small>${E(lock)}</small>`:`<small>${odds}% likely to agree</small>`}
   ${btn('talkGo:'+k,'Call · '+D.talkCost+' influence',!!lock,k==='rapport'?'pri':'')}</div>`;
 }).join('');
 const log=(t?.log||[]).map(l=>`<div class="accountRow"><span>${s.date(l.d)} · ${E(D.TALKS[l.k]?.n||l.k)}${l.by!==n.i?' · their call':''}</span><b class="${l.ok?'ok':'bad'}">${l.ok?'Agreed':'No deal'}</b></div>`).join('');
 return {t:'Private call',s:E(b.leader.nm)+' · '+E(b.name),pre:`<div class="face">${D.face(b.leader.nm,b.parties[b.pm]?.c||b.col,b.gov==='junta')}</div>`,
  b:`<section class="ops accounts"><div class="console">${row('Personal bond',Math.round(t?.bond||0))}${row('Their opinion of your country',Math.round(s.S.O[b.i][n.i]))}${row('Leader',D.TRAIT[b.leader.k]?.n||'')}</div>${items}
  ${log?`<h3>Earlier calls</h3><div class="console">${log}</div>`:''}</section>`};
}
A.talkOpen=i=>{if(U.mine())U.open(talkSheet,{who:+i})};
U.INP.talkRival=v=>{if(U.sheet){U.sheet.rival=+v;U.reSheet()}};
A.talkGo=k=>{
 const s=U.sim,n=s.me,b=s.n(U.sheet?.who);if(!U.mine()||!b)return;
 const r=s.privateTalk(n,b,k,k==='against'?U.sheet.rival:undefined);
 done();
 if(r.why)U.toast(r.why);else notice('Private call · '+b.name,r.ok?'Agreed':'No deal',r.text,r.ok?'#24515a':'#4a3a2c');
};

/* ================= Military › Intel · counterintelligence ================= */
const intel=P.mil_intel;
P.mil_intel=function(){
 const base=intel();if(!U.mine())return base;
 const s=U.sim,n=s.me,tier=s.ciTier(n),lock=s.ciLock(n),seen=s.visibleTies(n).length,head=s.S.me.office==='head';
 const step=(label,ok)=>row(label,ok?'Ready':'Missing',ok?'ok':'');
 return `<section class="ops accounts"><div class="console"><div class="signal">COUNTERINTELLIGENCE · ${D.CI[tier].toUpperCase()}</div>
  <p>Top tier uncovers private channels between other leaders and halves the chance foreign services find yours. You are warned when a foreign service learns of your private talks.</p>
  ${step('FBI',n.fbi)}${step('CIA',n.cia)}${step('National AI or Signals level 4',n.nationalAI||(n.tech.sig||0)>=4)}
  ${n.ciDirectorate?row('Directorate','Operational · '+cash(D.ciRun)+'/mo','ok')+row('Secret channels known',seen):btn('ciReview',lock==='Operational'?'Operational':(lock||'Found the directorate · '+cash(D.ciCost)),!!lock||!head,'pri')}
  ${btn('tab:gov:talks','Government › Private talks')}</div></section>`+base;
};
A.ciReview=()=>{
 const s=U.sim,n=s.me;if(!U.mine()||s.ciLock(n))return;
 confirm('Counterintelligence','Found the directorate?',`${row('Cost',cash(D.ciCost))}${row('Running cost',cash(D.ciRun)+' a month')}<p>Watches foreign leaders' private channels and protects your own.</p>`,'ciFound','Found it','#1f3a4e');
};
A.ciFound=()=>{const s=U.sim;if(U.mine()&&s.foundCI(s.me))done('Counterintelligence directorate operational')};

/* ================= Military › Space ================= */
U.spaceStatus=(s,n)=>{
 if(!n?.branches?.space)return 'Establish branch';
 const k=n.space?.duty;
 if(!k||!Object.hasOwn(D.spaceDuties,k))return 'Choose mission';
 return D.spaceDuties[k].name+(s.spaceActive(n,k)?' · Active':' · Suspended')
};
U.spaceDesk=(s,n)=>{
 if(!U.mine())return '';
 const founded=n.branches?.space,lock=s.branchLock(n,'space'),cost=D.branches.space[2];
 const orders=Object.entries(D.spaceDuties).map(([k,d])=>{
  const chosen=n.space?.duty===k,reason=s.spaceDutyLock(n,k);
  const state=chosen?(reason?'Suspended':'Active'):'Assign';
  return `<div class="console"><b>${d.name}</b><p>${d.effect}</p>
   <small>${reason||D.SATS[d.sat].n+' online'}</small>
   ${btn('spaceTask:'+k,state,chosen||reason||s.may('budget'),chosen&&!reason?'pri':'')}</div>`
 }).join('');
 return `<section class="ops accounts"><div class="signal">SPACE FORCE · ${founded?'MISSION CONTROL':'SERVICE COMMAND'}</div>
  ${founded?`<p>One mission at a time. Orders resume when lost links return. Field battles use the mission in effect at deployment.</p>${orders}`:
    `<div class="console"><b>Establish Space Force</b><p>${Object.values(D.spaceDuties).map(d=>d.name).join(' · ')}</p>
    <small>Arms 2 or $500B GDP · Missions require an online National AI and satellites.</small>
    ${btn('establish:space',lock||'Establish · '+cash(cost),!!lock,'pri')}</div>`}
 </section>`
};
A.spaceTask=k=>{
 const s=U.sim;
 if(U.mine()&&s.assignSpace(s.me,k))done('Space Force · '+D.spaceDuties[k].name)
};
P.mil_space=()=>{
 const s=U.sim,n=view(),mine=U.mine(),sp=n.space||{surv:0,war:0,q:[]},online=!!n.nationalAI,head=mine&&s.S.me.office==='head';
 const status=online?'National AI operational':n.hz?.offline?'National AI offline · satellites grounded':n.aiDue?'National AI training':'No National AI';
 const base=s.spaceSupport(n);
 const fronts=s.S.fights.filter(f=>f.an===n.i||f.bn===n.i).slice(0,6).map(f=>{const foe=s.n(f.an===n.i?f.bn:f.an);return row(E(s.S.R[f.r].nm)+' · vs '+E(foe.name),'+'+Math.round(100*s.orbitNet(n,foe,f.r))+'%')}).join('');
 const card=k=>{
  const z=D.SATS[k],lock=s.satLock(n,k);
  return `<div class="console"><b>${z.n} · ${sp[k]} / ${z.max}</b><p>${z.s}</p>
   ${row('Launch',cash(z.cost)+' · '+z.chips+' chips'+(z.metal?' · '+z.metal+' metal':''))}${row('Build and launch',Math.round(z.days/30)+' months')}${row('Running cost',cash(z.run)+' a month each')}
   ${mine?btn('satReview:'+k,lock||'Review launch',!!lock||!head,'pri'):''}</div>`;
 };
 const known=s.live().filter(b=>b!==n).map(b=>{
  const sure=s.sure(n.i,b.i),o=b.space;
  return row(E(b.name),sure>=70?(o?.surv||o?.war?o.surv+' surveillance · '+o.war+' warfare':'None'):'Unknown · intelligence '+Math.round(sure));
 }).join('');
 return `<section class="ops accounts"><div class="signal">SPACE COMMAND · ${E(n.name)}</div>
  <div class="console"><b>${status}</b><p>Satellites are built, launched and flown by your National AI. Without it they cannot be launched and those in orbit go dark.</p>
  ${row('Surveillance satellites',sp.surv)}${row('Warfare satellites',sp.war)}
  ${sp.q.map(q=>row(D.SATS[q.k].n,'Launch '+s.date(q.due))).join('')}
  ${!online&&mine?btn('tab:mil:command','National AI · Military › Command'):''}</div>
  ${sp.surv?`<div class="console"><b>Watching the world</b>${row('Estimate certainty','+'+s.spaceIntel(n)+' points')}${row('False field reports','−'+Math.round(18*Math.min(3,s.sats(n,'surv')))+'%')}${row('Free survey each quarter',sp.surv>=2?'Yes':'Needs 2')}${row('Hidden camps','Searched every month')}</div>`:''}
  ${sp.war?`<div class="console"><b>Orbital support</b>${row('Near your capital','+'+Math.round(base*35)+'%')}${row('Halfway across the world','+'+Math.round(base*67)+'%')}${row('Far side of the world','+'+Math.round(base*100)+'%')}
   <small>Applies to battle strength and to every unit you command in the field. A rival constellation over the same battle cancels half.</small>${fronts?'<h3>Current fronts</h3>'+fronts:''}</div>`:''}
  ${card('surv')}${card('war')}
  <h3>Foreign constellations</h3><div class="console">${known}</div></section>`;
};
A.satReview=k=>{
 const s=U.sim,n=s.me,z=D.SATS[k];if(!U.mine()||!z)return;
 const lock=s.satLock(n,k);if(lock){U.toast(lock);return}
 const sp=s.space(n),after=sp.q.length?Math.max(...sp.q.map(q=>q.due)):s.S.day;
 confirm('Space command','Launch a '+z.n.toLowerCase()+'?',`${row('Cost',cash(z.cost))}${row('Chips',z.chips)}${z.metal?row('Metal',z.metal):''}${row('In orbit',s.date(Math.max(s.S.day,after)+z.days))}${row('Cash after',cash(n.ec.tre-z.cost))}<p>${z.s}</p>`,'satGo:'+k,'Launch','#1f3a4e');
};
A.satGo=k=>{const s=U.sim;if(U.mine()&&s.launchSat(s.me,k))done(D.SATS[k].n+' scheduled')};
})(globalThis.D);
