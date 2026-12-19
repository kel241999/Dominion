/* ==== programview.js ==== */
(function(D){
'use strict';
const U=D.ui,old=U.PN.mil_lab;
U.PN.mil_lab=function(){
  const s=U.sim,n=s.n(U.vn),p=s.program(n),own=U.mine();
  const k=p.focus,l=p.level[k]||0,progress=l===2?100:Math.floor(100*(p.work[k]||0)/(l?30:16));
  const details=Object.entries(D.fields).map(([id,title])=>{
    const level=p.level[id]||0;
    return `<details class="card lab"><summary>${title} · ${level}/2</summary>
      ${id==='ai'&&!s.aiEconomy(n)?'<p>Needs $750M GDP or top four.</p>':own&&level<2?`<button class="btn ${id===k?'pri':''}" data-a="study:${id}">${id===k?'Researching':'Prioritize'} · ${Math.floor(100*(p.work[id]||0)/(level?30:16))}%</button>`:''}
      ${Object.values(D.systems).filter(z=>z.field===id).map(z=>{
        const on=p.kit.includes(z.id),bought=p.owned.includes(z.id),reason=s.eligible(n,z.id);
        const host=z.aa?D.services[z.branch]:D.UNIT[z.host]?.n||({sea:'Navy',intel:'Intelligence'}[z.host]);
        return `<div class="console"><b>${z.symbol} &nbsp; ${z.name}</b><small>${host} · Level ${z.level} · ${bought?'Owned':D.money(s.price(n,z.id))}</small>
        <span>${z.role}</span>${own&&!bought?U.requirements(n,D.systemOrder(z)):''}${on?'<b class="ok">In service</b>':own?`<button class="btn" data-a="equip:${z.id}" ${reason?'disabled':''}>${reason||(bought?'Equip':'Acquire and equip')}</button>`:''}</div>`
      }).join('')}</details>`
  }).join('');
  return `${own?'<button class="btn" data-a="tab:mil:command">National AI · '+(n.nationalAI?'+50% research':n.aiDue?'View progress':'View requirements')+'</button>':''}<h3>Advanced programs</h3><p class="say">${D.fields[k]} · ${progress}% · ${p.kit.length} in service</p>
    <p class="say">Campuses specialize alongside core research. Allies can accelerate work. Each formation type carries one upgrade. Switching owned upgrades is free. Fleet and intelligence programs stack.</p>
    <div class="signal">TREASURY &nbsp; ${D.money(n.ec.tre)} &nbsp; / &nbsp; INDUSTRY ${n.tech.ind+n.mil.plants}</div>
    ${details}`+old();
};
for(const [key,action] of [['study','study'],['equip','equipSystem']]){
 U.ACT[key]=id=>{
   if(!U.mine())return;
   const open=[...document.querySelectorAll('.lab')].map(d=>d.open);
   const s=U.sim;if(!s[action](s.me,id))return;
   D.audio.play(key==='equip'?'build':'tap');U.panel();
   document.querySelectorAll('.lab').forEach((d,i)=>d.open=open[i]);
 };
}
})(globalThis.D);
/* Campaign armory, service branches and appointments. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc;
const btn=(act,label,off=false,on=false)=>`<button class="btn ${on?'pri':''}" data-a="${act}" ${off?'disabled':''}>${label}</button>`;
const finish=msg=>{U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);U.toast(msg)};
const selected=()=>U.sim.n(U.vn);
const icon=(n,t)=>`<img src="${D.unitURI(t,n.col,n.col2)}" alt="">`;
const mark=(n,t)=>D.marks[n.refits?.[t]?.level||0];
const planText=(a,i)=>`${a[i+1]>0?'+':''}${a[i+1]}% ${D.refitLabels[a[i]]}`;
let focus='art',path=1;
A.weapon=t=>{focus=t;path=selected().refits?.[t]?.path||1;U.panel(true)};
A.routeKit=i=>{path=+i;U.panel()};
A.buildKit=()=>{
 const s=U.sim;if(!U.mine()||s.may('budget')||!s.startRefit(s.me,focus,path))return;
 finish('Workshop started · '+D.UNIT[focus].n);
};
A.fitKit=()=>{const s=U.sim;if(U.mine()&&s.switchRefit(s.me,focus,path))finish('Loadout changed')};
U.PN.mil_armory=()=>{
 const s=U.sim,n=selected(),j=n.refitJob,t=focus,r=D.refits[t],l=n.refits?.[t]?.level||0,o=s.refitOffer(n,t);
 const a=r[path],current=n.refits?.[t]?.path||1,can=U.mine(),budget=can?s.may('budget'):'';
 const stats=D.applyRefit({...D.BU[t],mx:D.BU[t].hp,t},n.refits?.[t]);
 const upcoming=o?D.applyRefit({...D.BU[t],mx:D.BU[t].hp,t},{level:o.level,path}):null;
 const row=(k,label)=>`<div><small>${label}</small><b>${Math.round(stats[k])}${upcoming&&stats[k]!==upcoming[k]?' → '+Math.round(upcoming[k]):''}</b></div>`;
 const extra=['spl','spot','ward','feed','heal'].find(k=>stats[k])||'sp';
 return `<section class="ops"><div class="signal">ARMORY · ${D.money(n.ec.tre)} · ARMS ${n.tech.mil}</div>
 ${j?`<button class="job" data-a="weapon:${j.t}">${D.UNIT[j.t].n} ${D.marks[j.level]} · ${j.left} mo left<progress max="${j.months}" value="${j.months-j.left}"></progress></button>`:''}
 <div class="blueprint">${icon(n,t)}<div><small>${mark(n,t)}${l>=2?' · '+r[current][0]:''}</small><h2>${D.UNIT[t].n}</h2>${D.UNIT[t].s}</div></div>
 <div class="rating">${row('hp','Health')}${row('rg','Range')}${row(extra,D.refitLabels[extra])}</div>
 <div class="rack">${Object.keys(D.refits).map(k=>`<button data-a="weapon:${k}" aria-pressed="${t===k}">${icon(n,k)}${D.UNIT[k].n}<small>${D.services[D.service(k)]} · ${mark(n,k)}</small></button>`).join('')}</div>
 <p><b>Mk I · ${r[0][0]}</b> &nbsp; ${planText(r[0],1)}</p>
 <div class="paths">${[1,2].map(i=>`<button data-a="routeKit:${i}" aria-pressed="${path===i}"><b>${r[i][0]}</b><span>II &nbsp; ${planText(r[i],1)}</span><span>III &nbsp; ${planText(r[i],3)}</span></button>`).join('')}</div>
 ${can&&l>=2&&path!==current?btn('fitKit','Equip '+a[0]+' · Free',j?.t===t):''}
 ${can&&o?U.requirements(n,D.unitOrder(t,o.level)):''}
 ${can&&o?btn('buildKit',budget||o.reason||'Fund '+D.marks[o.level]+' · '+D.money(o.cost)+' · '+o.months+' mo',!!(budget||o.reason),true):l===3?'<b class="ok">Fully upgraded</b>':''}
 ${o&&n.tech.mil<o.level-1&&can?btn('focus:mil',n.tech.fo==='mil'?'Researching Arms':'Prioritize Arms research',n.tech.fo==='mil'):''}
 <p>Every existing and future unit gets the refit. Pick a path at Mk II and switch for free. Ratings show the chassis before crew and research bonuses.</p>
 <details class="card lab"><summary>Battle upgrades · ${D.UNIT[t].n}</summary><p>Spend supply in battle. Once you reach tier II, the other path stops at tier I.</p>
 ${D.UPG[t].map((list,i)=>`<h3>Path ${i+1}</h3>`+list.map(([nm,desc,c],idx)=>`<p><b>${idx+1} · ${nm} · ${c}</b><br>${desc}</p>`).join('')).join('')}</details></section>`;
};
A.establish=k=>{if(U.mine()&&U.sim.foundBranch(U.sim.me,k))finish(D.branches[k][0]+' established')};
U.PN.mil_branches=()=>{
 const s=U.sim,n=selected();
 return `<section class="ops"><div class="signal">SERVICE BRANCHES · ${D.money(n.ec.tre)}</div><p>Research Arms or reach $500B GDP to qualify. Maritime services also need a coast. Establishment is a one-time expense.</p>
 ${Object.entries(D.branches).map(([k,[name,tech,cost,desc]])=>{
 const lock=s.branchLock(n,k);
 return `<div class="console"><b>${name}</b><p>${desc}</p><small>Arms ${tech} or $500B GDP · ${D.money(cost)}</small>
 ${n.branches?.[k]?'<strong class="ok">Operational</strong>':U.mine()?btn('establish:'+k,lock||'Establish · '+D.money(cost),!!lock,true):''}</div>`}).join('')}
 ${btn('tab:mil:force','Recruit units')}${btn('tab:mil:lab','Arms research')}</section>`;
};
const record=g=>`${g.w} wins · ${g.l} losses · ${g.age} years old`;
const officer=(g,n)=>`<div class="row"><div class="face">${D.face(g.nm,n.col,true)}</div><div class="g"><small>${D.grades[D.grade(g)]}</small><b>${E(g.nm)}</b><p>${record(g)}</p></div></div>`;
let confirmId;
A.retireStaff=id=>{if(!U.mine())return;const s=U.sim,a=s.army(+id);if(!a||a.n!==U.vn)return;
 if(confirmId!==s.officer(a).id){confirmId=a.officer.id;U.panel();return}
 if(s.retireOfficer(a)){confirmId=null;finish('Retired to civilian life')}
};
A.vetJob=([id,role])=>{const s=U.sim;if(U.mine()&&s.civilOffice(s.me,id,role))finish('Appointment announced')};
U.PN.mil_staff=()=>{
 const s=U.sim,n=selected(),m=s.S.me,own=U.mine();
 return `<section class="ops"><div class="signal">OFFICER CORPS</div><p>Win +3 merit · Defeat +1 · Year served +1. Officers can retire after a year or three battles. At 65 they step down when available.</p>
 ${s.S.armies.filter(a=>a.n===n.i&&a.u.length).map(a=>{
 const g=s.officer(a),r=D.grade(g),skill=D.specialties[g.skill];
 return `<div class="console">${officer(g,n)}<b>${E(a.nm)}</b><p>${skill[0]} · +${r*2}% command, plus 6% for ${skill[1].map(k=>D.UNIT[k].n).join(', ')}.</p>
 <small>${g.xp} merit ${r<4?' / '+D.merit[r+1]+' for '+D.grades[r+1]:' · Highest rank'}</small>
 <progress max="${D.merit[r+1]||g.xp}" value="${g.xp}"></progress>
 ${own?U.commandCard(a):''}
 ${own?btn('retireStaff:'+a.id,confirmId===g.id?'Confirm retirement':'Retire officer',!s.canRetire(a)):''}</div>`}).join('')}
 <h3>Civilian careers</h3><p>A defense minister gives all armies +3% command. A nominee replaces your party leader for the next election. One nomination per term.</p>
 ${(n.veterans||[]).map(g=>`<div class="console">${officer(g,n)}${g.role?`<b>${g.role==='minister'?'Defense minister':g.role==='former'?'Former party leader':'Party leader · '+E(n.parties[g.party]?.nm||'')}</b>`:own?btn('vetJob:'+g.id+':minister',n.defenseMinister?'Replace defense minister':'Appoint defense minister',m.office!=='head')+(D.GOV[n.gov].demo?btn('vetJob:'+g.id+':nominee','Nominate for election',n.nomination===n.tid):''):''}</div>`).join('')||'<p>No retired officers yet.</p>'}</section>`;
};
})(globalThis.D);
