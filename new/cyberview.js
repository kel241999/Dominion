/* Military → Intel. Keep the target and the selected page local to this sheet. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,ops=D.cyberOps,old=U.PN.mil_intel;
const btn=(act,label,lock=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${lock?'disabled':''}>${label}</button>`;
const cash=x=>'$'+D.money(x);
const unlocked=n=>n.cia||D.hasSystem(n,'net');
function status(s,n){
 const c=n.cyber||{},incoming=s.cyberIncoming(n),d=s.S.day;
 const lines=[];
 if(incoming)lines.push(`<strong class="bad">Incoming · ${ops[incoming.k].name} · ${s.date(incoming.due)}</strong>`);
 if(c.hit)lines.push(`<strong class="bad">${ops[c.hit.k].name} · ${c.hit.k==='market'?'Close':'Until'} ${s.date(c.hit.until)}</strong>`);
 if(c.shield>d)lines.push(`<small>Shield active · ${c.shield-d} days left</small>`);
 if(c.order){
  const o=c.order;
  lines.push(`<b>${ops[o.k].name} · ${E(s.n(o.id).name)}</b><small>Report due ${s.date(o.due)} · ${o.due-d} days left</small>`);
 }else if(c.next>d)lines.push(`<small>Next launch · ${s.date(c.next)}</small>`);
 return lines.join('');
}
U.PN.mil_intel=function(){
 if(!U.mine())return old();
 const s=U.sim,n=s.me,t=status(s,n),last=n.cyber?.log?.[0];
 return `<section class="ops"><div class="console cyberDesk">
  <div class="signal">CYBER OPERATIONS</div>
  ${t||'<p>Disrupt a rival’s markets, research or army. Protect your own nation with a shield.</p>'}
  ${last?`<small>${s.date(last.day)} · ${E(last.title)} · ${E(last.info)}</small>`:''}
  ${btn('cyberOpen','Cyberattacks & defense',false,'pri')}</div></section>`+old();
};
// Explain a temporary setback on the screen where the player feels it.
for(const [panel,k,copy] of [
 ['mil_lab','labs','Research paused. Progress is preserved.'],
 ['mil_force','army','New battles use 85% of normal readiness.'],
 ['econ_budget','market','The next home market return takes an 8-point penalty.']
]){
 const draw=U.PN[panel];
 U.PN[panel]=function(){
  const s=U.sim,n=s.me,body=draw();
  if(!U.mine()||!s.cyberActive(n,k))return body;
  return `<section class="ops"><div class="console"><b>${ops[k].name} · ${s.date(n.cyber.hit.until)}</b><p>${copy}</p>${btn('cyberReports','Cyber reports')}</div></section>`+body;
 };
}
function attack(s,n){
 const day=s.S.day,c=n.cyber||{},head=s.authorizeTreasury(n);
 const choices=s.live().filter(b=>b!==n).map(b=>({b,lock:s.cyberTargetLock(n,b),t:s.P(n.i,b.i).t}))
  .sort((a,b)=>Number(!!a.lock)-Number(!!b.lock)||b.t-a.t);
 const target=choices.find(v=>v.b.i===U.sheet.rival)||choices[0];
 const time=n.nationalAI?'15 days with National AI':'30 days';
 let body='';
 if(!unlocked(n))body+=`<div class="console"><b>Foreign intelligence required</b>
  <p>Establish the CIA here or equip Cyber command in Military research. Defense is available immediately.</p>
  ${btn('cyberCIA','Establish CIA · $3B',!head||n.ec.tre<3)}</div>`;
 if(c.order||c.next>day)return body+'<p>One launch every 120 days. Check Reports for the outcome.</p>';
 if(!target)return body+'<p>No other nations remain.</p>';
 const b=target.b;
 body+=`<div class="console"><label>Target nation<select data-c="cyberTarget">${choices.map(v=>
  `<option value="${v.b.i}" ${v===target?'selected':''}>${E(v.b.name)} · ${v.lock||'Tension '+Math.round(v.t)}</option>`).join('')}</select></label>
  ${target.lock?`<p>${target.lock}</p>`:`<div class="flagrow">${U.fl(b)}<b>${E(b.name)}</b><span>${time}</span></div>
  <small>Report on ${s.date(day+(n.nationalAI?15:30))} · One launch every 120 days</small>`}</div>`;
 if(target.lock)return body;
 body+=`<p>Defenses can change the odds before the report arrives. Exposure costs 15 opinion and adds 18 tension, even on a failed attempt.</p>`;
 for(const [k,z] of Object.entries(ops)){
  const q=s.cyberQuote(n,b,k);
  body+=`<div class="console"><b>${z.name}</b><p>${z.effect}</p>
   ${q.why?'':`<div class="cyberOdds"><span>${q.success}% success</span><span>${q.trace}% exposure</span></div>`}
   ${btn('cyberReview:'+b.i+':'+k,(q.why==='Insufficient cash'?'Need ':'Review · ')+cash(z.cost),!!q.why)}</div>`;
 }
 return body;
}
function defend(s,n){
 const d=s.S.day,c=n.cyber||{},on=c.shield>d;
 return `${c.hit?`<div class="console"><b>Recovery underway</b><p>${ops[c.hit.k].effect}</p></div>`:''}
  <div class="console"><b>National shield</b>
  <p>For 180 days, lower incoming success by up to 30 points and increase the chance of identifying the attacker by up to 18 points. A shield can stop an incoming order. It cannot reverse a hit.</p>
  ${btn('cyberShieldReview',on?'Active until '+s.date(c.shield):!n.hz.stock.chips?'Need chips · Economy / Resources':'Raise shield · $500M + 1 chip',on||!n.hz.stock.chips||n.ec.tre<.5||!s.authorizeTreasury(n),'pri')}
  ${c.safe>d?`<small>Protected from new attacks until ${s.date(c.safe)}</small>`:''}</div>
  <div class="console"><b>Standing defenses</b>
  ${[['FBI',n.fbi,10],['FBI security sweep',n.sweep>d,12],['Resilient network',D.hasSystem(n,'guard'),15],['National AI',n.nationalAI,5]].map(([name,on,v])=>
   `<div class="justice">${name}<span>${on?'−'+v+' pts':'Inactive'}</span></div>`).join('')}
  <small>Defense reduces success odds to a minimum of 5%. Establish the FBI and run sweeps in Intel.</small></div>`;
}
function reports(s,n){
 return n.cyber?.log?.map(r=>`<div class="console"><small>${s.date(r.day)}</small><b>${E(r.title)}</b><p>${E(r.info)}</p></div>`).join('')||
  '<div class="console"><b>No reports yet</b><p>Your last eight outcomes appear here. The source of an incoming attack stays unknown unless your defenses identify it.</p></div>';
}
function desk(){
 if(!U.mine())return;
 const s=U.sim,n=s.me,t=status(s,n),page=U.sheet.page;
 return {t:'Cyber operations',s:cash(n.ec.tre)+' available',b:`<section class="ops">
  <div class="seg">${['Attack','Defense','Reports'].map((k,i)=>`<button class="${page===i?'on':''}" data-a="cyberTab:${i}">${k}</button>`).join('')}</div>
  ${s.authorizeTreasury(n)?'':'<p>Only the head of government can issue orders.</p>'}
  ${t?`<div class="console cyberDesk">${t}</div>`:''}
  ${[attack,defend,reports][page](s,n)}</section>`};
}
A.cyberOpen=()=>{if(U.mine())U.open(desk,{page:U.sim.cyberIncoming(U.sim.me)?1:0})};
A.cyberReports=()=>{if(U.mine())U.open(desk,{page:2})};
A.cyberTab=v=>{U.sheet.page=+v;U.reSheet(true)};
U.INP.cyberTarget=v=>{if(!U.sheet)return;U.sheet.rival=+v;U.reSheet()};
A.cyberCIA=()=>{A.bureau('cia');U.reSheet(true)};
function confirm(title,sub,body,act,label){
 U.modalOpen(`<div class="mt"><span>${sub}</span><h2>${E(title)}</h2></div>
  <div class="mc ops">${body}</div><div class="mf">${btn('mclose','Cancel')}${btn(act,label,false,'pri')}</div>`,'#124458');
}
A.cyberReview=([id,k])=>{
 const s=U.sim,n=s.me,b=s.n(+id),q=s.cyberQuote(n,b,k);
 if(q.why){U.toast(q.why);return}
 confirm(b.name,ops[k].name,`<p>${ops[k].effect}</p><b>${q.success}% success · ${q.trace}% exposure</b>
  <p>Report due ${s.date(q.due)}. If identified, lose 15 opinion and gain 18 tension.</p>
  <small>Cash after launch · ${cash(n.ec.tre-q.cost)}. The fee is spent even if a treaty cancels the order.</small>`,
  'cyberLaunch:'+id+':'+k,'Launch · '+cash(q.cost));
};
A.cyberShieldReview=()=>confirm('Raise national shield','Domestic defense',
 '<p>Spend $500M and one chip on protection for 180 days. This applies to incoming orders immediately.</p>','cyberShield','Raise shield');
function done(ok,msg){
 U.close(true);U.events(U.sim.drain());U.hud();U.panel();U.reSheet(true);
 if(ok)U.autosave(1);
 U.toast(ok?msg:'Order unavailable');
}
A.cyberLaunch=([id,k])=>done(U.sim.launchCyber(U.sim.me,U.sim.n(+id),k),'Operation launched');
A.cyberShield=()=>done(U.sim.cyberShield(U.sim.me),'National shield active');
})(globalThis.D);
