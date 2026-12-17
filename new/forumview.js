/* ==== forumview.js ==== */
(function(D){
'use strict';
const U=D.ui,esc=U.esc,old=U.PN.gov_elect;
function candidate(s,n,p){
  const c=s.candidate(n,p);
  return `<details class="card lab"><summary class="row"><div class="face">${D.face(c.name,p.c,false)}</div>
   <div class="g"><b>${esc(c.name)}</b><div class="sm">${esc(p.nm)} · ${Math.round(p.sup*100)}%</div><div class="sm">${s.age(s.bio(n,p))} years old · ${D.wingName(D.wing(p))}</div></div></summary>
   <div class="console"><b>${D.IDEO[p.id].n}</b><span>${c.job} · ${c.years} years in politics</span>
   <span>${c.style} · Debate ${c.skill} · Charisma ${c.charm} · Reputation ${c.reputation}</span>
   <span>Support base · ${D.BLOC[c.group].n} and the ${c.ally}</span>
   ${c.platform.map(v=>'<small>'+esc(v)+'</small>').join('')}</div></details>`;
}
U.PN.gov_elect=function(){
  const s=U.sim,n=s.n(U.vn),polls=old();
  if(!D.GOV[n.gov].demo)return polls;
  const f=s.forum(n),q=s.question(n);
  const election=n.gov==='pres'?'Presidential':'Parliamentary';
  return `<div class="signal">${election.toUpperCase()} ELECTION · ${s.date(n.nextEl)}</div>
  ${q&&U.mine()?`<button class="btn pri" style="width:100%" data-a="studio">Join debate ${f.rounds.length+1} of 3 · ${q.t}</button>
  <p class="say">Each answer becomes a pledge if you win. The press checks it after one year.</p>`:
  `<p class="say">${f?'The debate series is complete.':'Debates open in the last five months of the campaign.'}</p>`}
  ${f?.rounds.map(r=>`<div class="li"><b>${esc(r.t)}</b><div class="g">${esc(r.label)}</div><small>${esc(r.winning)} led</small></div>`).join('')||''}
  ${n.record?.length?'<h3>Mandate tracker</h3>'+n.record.map(r=>`<div class="li"><div class="g">${esc(r.t)} · ${esc(r.label)}</div><b>${esc(r.status||s.date(r.due))}</b></div>`).join(''):''}
  <h3>Candidates</h3>${n.parties.slice().sort((a,b)=>b.sup-a.sup).map(p=>candidate(s,n,p)).join('')}${polls}`;
};
U.ACT.studio=id=>{
 const s=U.sim,n=s.me,q=n&&s.question(n);if(!q)return;
 const rivals=n.parties.filter(p=>p.i!==s.S.me.party).sort((a,b)=>b.sup-a.sup);
 const p=rivals.find(p=>p.i===+id)||rivals[0];
 if(!p)return;
 U.open(()=>({t:q.t,s:'National debate · '+(n.forum.rounds.length+1)+' of 3',b:`
   <div class="chips">${rivals.map(b=>`<button class="chip ${b===p?'on':''}" data-a="studio:${b.i}">${esc(b.ld)}</button>`).join('')}</div>
   ${candidate(s,n,p)}<h3 style="margin:18px 0 8px">${esc(q.q)}</h3>
   <p class="say">Current policy · ${esc(q.now)}</p>
   <div class="console">${q.choices.map(c=>`<button class="btn" data-a="respond:${p.i}:${c.d}">${c.d===0?'Keep · ':''}${esc(c.label)}</button>`).join('')}</div>
   <p class="say">A pledge does not change the law. You still need the votes or the budget to deliver it.</p>`}));
};
U.ACT.respond=([i,d])=>{
 const s=U.sim,n=s.me,r=s.exchange(n,+i,+d);if(!r)return;
 U.events(s.drain());U.panel();U.hud();
 U.open(()=>({t:esc(r.winning)+' leads',s:'After the debate · '+r.t,b:`
   <div class="console"><b>${esc(r.name)}</b><p>“${esc(r.answer)}”</p></div>
   <h3 style="margin:16px 0">Your poll shift · ${U.sg(r.swing,2)} points</h3><p>${esc(r.group)} are more likely to turn out.</p>
   <p class="say">Your pledge · ${esc(r.label)}</p>
   <button class="btn pri" data-a="${s.question(n)?'studio':'shut'}">${s.question(n)?'Next debate':'Back to the polls'}</button>`}));
};
})(globalThis.D);
