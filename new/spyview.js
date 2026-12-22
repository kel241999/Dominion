/* Military, Intel: the espionage desk. Abroad, at home, and what came back */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,S=()=>U.sim.S;
const btn=(act,label,lock=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${lock?'disabled':''}>${label}</button>`;
const cash=x=>'$'+D.money(x);
const lvl=n=>['None','Level 1','Level 2','Level 3'][n||0];
const prev=U.PN.mil_intel;
U.PN.mil_intel=function(){
 const base=prev();if(!U.mine())return base;
 const s=U.sim,n=s.me,d=S().day,ops=(n.spyOps||[]),fbi=(n.fbiOps||[]),moles=Object.entries(n.moles||{}).filter(([,u])=>u>d),nets=Object.entries(n.net||{}).filter(([,v])=>v>0);
 const line=[];
 for(const z of ops)line.push(`<div class="justice">${E(D.SPY[z.k].n)} · ${E(s.n(z.b).name)}<span>${s.date(z.due)}</span></div>`);
 for(const z of fbi)line.push(`<div class="justice">FBI · ${E(D.FBI[z.k].n)}<span>${s.date(z.due)}</span></div>`);
 return `<section class="ops"><div class="console cyberDesk"><div class="signal">ESPIONAGE · CIA AND FBI</div>
 <p>${n.cia?`${ops.length} of ${s.spySlots(n)} field teams at work.`:'Establish the CIA to run operations abroad.'} ${moles.length?`Moles in ${D.list(moles.map(([k])=>E(s.n(+k).name)))}.`:''} ${nets.length?`Networks in ${nets.length} ${nets.length>1?'countries':'country'}.`:''} ${n.dbl>d?'A double agent is feeding rivals false reports.':''}</p>
 ${line.join('')}${homeLine(s,n)}${n.spyLog?.[0]?`<small>${s.date(n.spyLog[0].d)} · ${E(n.spyLog[0].t)}</small>`:''}
 ${btn('spyOpen','Open the espionage desk',false,'pri')}</div></section>`+base;
};
/* on home soil the agencies send people to fight beside the army, see agents.js */
function homeLine(s,n){const d=S().day,st=(on,down,ready)=>!on?'not established':down>d?'regrouping until '+s.date(down):ready;
 return `<div class="justice">Home soil · FBI<span>${st(n.fbi,n.fbiDown,'tactical teams ready')}</span></div><div class="justice">Home soil · CIA<span>${st(n.cia,n.ciaDown,'officers ready')}</span></div>`}
function target(s,n){
 const L=s.live().filter(b=>b!==n).sort((a,b)=>s.P(n.i,b.i).t-s.P(n.i,a.i).t);
 return L.find(b=>b.i===U.sheet.rival)||L[0];
}
function moleReport(s,n,b){
 const d=S().day;if(!(n.moles?.[b.i]>d))return '';
 const t=s.warTalk(b,n);
 return `<div class="console boss"><b>Inside the ${E(b.adj)} cabinet · until ${s.date(n.moles[b.i])}</b>
 <div class="justice">Army strength<span>${Math.round(s.pow(b.i))} · yours ${Math.round(s.pow(n.i))}</span></div>
 <div class="justice">Fleet<span>${s.coastal(b.i)?`${s.navy(b)} warships · ${s.subs(b)} submarines · ${s.carriers(b).length} carriers`:'None'}</span></div>
 <div class="justice">Treasury<span>${cash(b.ec.tre)} · debt ${Math.round(b.ec.debt/b.ec.gdp*100)}% of GDP</span></div>
 <div class="justice">Talk of war with you<span class="${t.lvl==='high'?'bad':t.lvl==='rising'?'gold':'ok'}">${D.cap(t.lvl)}</span></div>
 ${t.lvl!=='none'&&t.lvl!=='low'&&t.why.length?`<small>They cite ${E(D.list(t.why))}.</small>`:''}</div>`;
}
function abroad(s,n){
 const d=S().day,head=s.authorizeTreasury(n);
 if(!n.cia)return `<div class="console"><b>No foreign service yet</b><p>The CIA runs every operation abroad.</p>${btn('bureau:cia','Establish the CIA · $3B',!head||n.ec.tre<3,'pri')}</div>`;
 const b=target(s,n);if(!b)return '<p>No other nations remain.</p>';
 const L=s.live().filter(z=>z!==n).sort((a,c)=>s.P(n.i,c.i).t-s.P(n.i,a.i).t);
 let h=`<div class="console"><label>Target<select data-c="spyTarget">${L.map(z=>`<option value="${z.i}" ${z===b?'selected':''}>${E(z.name)} · tension ${Math.round(s.P(n.i,z.i).t)}</option>`).join('')}</select></label>
 <div class="flagrow">${U.fl(b)}<b>${E(b.name)}</b><span>Network ${lvl(n.net?.[b.i])}</span>${n.trk?.[b.i]>d?'<span class="ok">Fleet tracked</span>':''}${b.fbi?'<span class="bad">FBI on guard</span>':''}</div>
 <small>${s.spySlots(n)-(n.spyOps||[]).length} of ${s.spySlots(n)} field teams free · ${n.nationalAI?'National AI cuts every operation by 40%':'National AI would cut every operation by 40%'}</small></div>`;
 h+=moleReport(s,n,b);
 for(const[k,o]of Object.entries(D.SPY)){
  const lock=s.spyLock(n,b,k),q=s.spyOdds(n,b,k),days=Math.round(o.days*(n.nationalAI?.6:1));
  h+=`<div class="console"><b>${E(o.n)}</b><p>${E(o.s)}</p>${lock?'':`<div class="cyberOdds"><span>${Math.round(q.success*100)}% success</span><span>${Math.round(q.trace*100)}% exposure</span></div>`}
  ${btn('spyReview:'+b.i+':'+k,lock&&lock!=='Needs $'+o.cost+'B'?lock:`${lock?'Need':'Review'} · ${cash(o.cost)} · ${days} days`,!!lock)}</div>`;
 }
 return h;
}
function home(s,n){
 const d=S().day,head=s.authorizeTreasury(n);
 let h=`<div class="console"><b>Counterintelligence</b><p>${n.fbi?`${n.caught||0} foreign operation${n.caught===1?'':'s'} stopped so far.`:'The FBI protects you from foreign spies.'} ${n.sweep>d?'Security sweep active until '+s.date(n.sweep)+'.':''}</p>
 ${n.fbi?btn('bureau:sweep',n.sweep>d?'Sweep active until '+s.date(n.sweep):'Security sweep · $1B · 180 days',n.sweep>d||n.ec.tre<1||!head):btn('bureau:fbi','Establish the FBI · $3B',!head||n.ec.tre<3,'pri')}</div>`;
 h+=`<div class="console"><b>Defending home soil</b><p>When a battle comes to your own ground, your core lands or a civil war, the FBI sends tactical teams (two at the capital or against rebels) and the CIA sends paramilitary officers. They fight beside the army at no cost. A team that is wiped out needs two months to regroup.</p>${homeLine(s,n)}</div>`;
 for(const[k,o]of Object.entries(D.FBI)){const lock=s.fbiLock(n,k);
  h+=`<div class="console"><b>${E(o.n)}</b><p>${E(o.s)}</p>${btn('fbiGo:'+k,lock||`Start · ${cash(o.cost)} · ${o.days} days`,!!lock)}</div>`}
 return h;
}
function reports(s,n){
 return (n.spyLog||[]).map(r=>`<div class="console"><small>${s.date(r.d)}</small><b class="${r.ok?'':'gold'}">${E(r.t)}</b><p>${E(r.x)}</p></div>`).join('')||
  '<div class="console"><b>No reports yet</b><p>Results of every operation, and anything your counterintelligence notices at home, land here.</p></div>';
}
function desk(){
 if(!U.mine())return null;const s=U.sim,n=s.me,page=U.sheet.page||0;
 return {t:'Espionage',s:cash(n.ec.tre)+' available',b:`<section class="ops">
 <div class="seg">${['Abroad','At home','Reports'].map((k,i)=>`<button class="${page===i?'on':''}" data-a="spyTab:${i}">${k}</button>`).join('')}</div>
 ${s.authorizeTreasury(n)?'':'<p>Only the head of government can authorize operations.</p>'}
 ${[abroad,home,reports][page](s,n)}</section>`};
}
function refresh(msg){U.events(U.sim.drain());U.hud();U.panel();if(U.sheet)U.reSheet();U.autosave(1);if(msg)U.toast(msg)}
A.spyOpen=i=>{if(U.mine())U.open(desk,{page:0,rival:i!=null&&i!==''?+i:undefined})};
/* the way in from a nation's own page */
const acts=U.dipActs,dip=U.dip;
U.dipActs=function(i){
 const o=acts(i),s=U.sim,n=s.me;if(S().me.office!=='head')return o;
 const k=(n.spyOps||[]).filter(z=>z.b===i).length,at=o.findIndex(a=>a.k==='spy');
 o.splice(at<0?o.length:at+1,0,{k:'missions',t:'CIA missions',s:!n.cia?'Establish the CIA to run missions there':k?`${D.cap(D.num(k))} under way there now`:'Networks, moles, fleet tracking, sabotage',c:'',off:false});return o;
};
U.dip=function(k,i){return k==='missions'?A.spyOpen(i):dip(k,i)};
A.spyTab=v=>{U.sheet.page=+v;U.reSheet(true)};
U.INP.spyTarget=v=>{if(!U.sheet)return;U.sheet.rival=+v;U.reSheet()};
A.spyReview=([id,k])=>{
 const s=U.sim,n=s.me,b=s.n(+id),o=D.SPY[k],lock=s.spyLock(n,b,k);if(lock){U.toast(lock);return}
 const q=s.spyOdds(n,b,k),days=Math.round(o.days*(n.nationalAI?.6:1));
 U.modalOpen(`<div class="mt"><span>CIA · ${E(b.name)}</span><h2>${E(o.n)}</h2></div><div class="mc ops"><p>${E(o.s)}</p><b>${Math.round(q.success*100)}% success · ${Math.round(q.trace*100)}% exposure</b>
 <p>Report on ${s.date(S().day+days)}. If your people are caught, ${E(b.name)} loses 15 opinion of you and tension rises 15, and your network there shrinks.</p><small>Cash after launch · ${cash(n.ec.tre-o.cost)}</small></div>
 <div class="mf">${btn('mclose','Cancel')}${btn('spyGo:'+id+':'+k,'Launch · '+cash(o.cost),false,'pri')}</div>`,'#124458');
};
A.spyGo=([id,k])=>{const s=U.sim,ok=s.spyLaunch(s.me,s.n(+id),k);if(U.modal)U.close(true);D.audio.play(ok?'tap':'no');refresh(ok?'Operation launched':'Operation unavailable')};
A.fbiGo=k=>{const s=U.sim,ok=s.fbiLaunch(s.me,k);D.audio.play(ok?'tap':'no');refresh(ok?(k==='dbl'?'Double agent in play':'Mole hunt under way'):s.fbiLock(s.me,k)||'Unavailable')};
/* the existing bureau buttons refresh the desk too */
const bureau=A.bureau;A.bureau=arg=>{bureau(arg);if(U.sheet&&U.sheet.f===desk)U.reSheet()};
})(globalThis.D);
