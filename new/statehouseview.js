/* The Leaders tab: governors and the House, and the pacts that buy them. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,PN=U.PN;
const btn=(a,l,off,cls='')=>`<button class="btn ${cls}" data-a="${a}" ${off?'disabled':''}>${l}</button>`;
const wc=(n,w)=>n.parties.find(p=>p.id===w)?.c||'#93a9bb';
const card=(s,n,o,mine)=>{
 const x=o.x,day=s.S.day,live=x.pact&&x.pact.until>day,to=s.answersTo(x),m=s.S.me,P=mine?n.parties[m.party]:null,can=P&&['dem','rep'].includes(P.id);
 const c=can?s.pactPrice(n,x,o.kind,P.id):0,turned=live&&x.pact.w!==x.w;
 return `<div class="console post" style="border-left:4px solid ${wc(n,to)}"><div class="row"><div class="face">${D.face(x.nm,wc(n,x.w),false)}</div><div class="g"><small>${o.kind==='gov'?'Governor':'Representative'} · ${E(o.st)}${o.kind==='house'?' · '+(x.seats||1)+' seat'+((x.seats||1)>1?'s':''):''}</small><b>${E(x.nm)}</b><p>${D.wingOf(x.w)} · ${s.age(x)} · ${E(D.TRAIT[x.k]?.n||'')} ${U.pips?'<span style="white-space:nowrap">'+U.pips(x.sk)+'</span>':''}</p></div></div>
 <p class="${turned?'bad':live?'ok':''}">${live?`Pact with the ${D.wingOf(x.pact.w).toLowerCase()} until ${s.date(x.pact.until)}${turned?' · voting against their own party':''}`:'No pact · free to be bought'}${o.kind==='gov'&&n.sh.defy&&n.sh.defy.ids.includes(x.r)?' · <span class="bad">Defying the capital</span>':''}</p>
 ${can&&c?btn('buyPact:'+o.kind+':'+x.r,(live?'Buy out the deal':'Offer a pact')+' · '+c+' influence',m.pc<c):''}</div>`;
};
PN.gov_leaders=()=>{
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),m=s.S.me;
 if(n.gov!=='pres')return `<section class="ops"><h3>Governors and the House</h3><p>${E(n.name)} is a ${D.GOV[n.gov].n.toLowerCase()}. Only a union of states has governors with their own powers and a House of Representatives.</p></section>`;
 const H=s.statehouse(n);if(!H)return '<section class="ops"><p>No states to govern.</p></section>';
 const all=s.officials(n),G=all.filter(o=>o.kind==='gov'),R=all.filter(o=>o.kind==='house').sort((a,b)=>b.x.seats-a.x.seats);
 const count=w=>all.filter(o=>s.answersTo(o.x)===w).length,P=mine?n.parties[m.party]:null,can=P&&['dem','rep'].includes(P.id);
 const seats=w=>R.filter(o=>s.answersTo(o.x)===w).reduce((t,o)=>t+(o.x.seats||1),0);
 return `<section class="ops">
 <div class="signal">STATEHOUSES AND THE HOUSE</div>
 <div class="console"><p>Every state has a governor with powers of its own. A governor pulls the state toward their side at election time and can refuse to enforce a federal law. Each state's House delegation leader brings that state's seats with them.</p>
 <p>Both wings buy these leaders with two-year pacts. A bought leader answers to whoever paid, even against their own party, and a rival can buy them out for more.</p>
 <p><b style="color:${wc(n,'dem')}">Left wing · ${count('dem')} leaders · ${seats('dem')} House seats</b><br><b style="color:${wc(n,'rep')}">Right wing · ${count('rep')} leaders · ${seats('rep')} House seats</b></p>
 ${mine?(can?`<p>You buy for the ${D.wingOf(P.id).toLowerCase()}. You have ${Math.floor(m.pc)} influence. About one deal in ten leaks.</p>`:'<p>Your party is not one of the two wings, so you cannot make pacts.</p>'):''}</div>
 ${H.defy?`<div class="console"><b class="bad">${H.defy.ids.length} governor${H.defy.ids.length>1?'s':''} defying the ${E(D.LAWS[H.defy.k].n.toLowerCase())} law until ${s.date(H.defy.until)}</b><p>Each defiant state chips at stability every month.</p>${mine&&m.office==='head'?btn('fedOrder','Federal order · 10 influence, costs approval',m.pc<10,'war'):''}</div>`:''}
 <h3>Governors</h3>${G.map(o=>card(s,n,o,mine)).join('')}
 <h3>House of Representatives</h3><p>${n.chamber} seats. Delegation leaders, largest states first.</p>${R.map(o=>card(s,n,o,mine)).join('')}
 </section>`;
};
A.buyPact=([k,r])=>{
 const s=U.sim;if(!U.mine())return;const v=s.buyOfficial(k,+r);if(!v)return;
 D.audio.play('gavel');U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast(v==='leak'?'Deal signed, but the papers leaked':'Pact signed');
};
A.fedOrder=()=>{const s=U.sim;if(!U.mine()||!s.federalOrder())return;U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast('Governors ordered to comply')};
})(globalThis.D);
