/* ==== officeview.js ==== The cabinet, the line of succession, and the day somebody new takes the oath. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,PN=U.PN,ic=D.ic,S=()=>U.sim.S,me=()=>S().me;
const btn=(act,label,off,cls='')=>`<button class="btn ${cls}" data-a="${act}" ${off?'disabled':''}>${label}</button>`;
const done=msg=>{U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);if(msg)U.toast(msg)};
const trait=k=>D.TRAIT[k]?D.TRAIT[k].n.replace('The ',''):'';
/* five small marks, three is average */
const pips=k=>`<span class="pips" role="img" aria-label="Skill ${k} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=k?'on':''}"></i>`).join('')}</span>`;
U.pips=pips;
const years=d=>{const y=Math.floor(d/360);return y<1?'less than a year':y===1?'a year':y+' years'};
const face=(p,n,cls='')=>`<div class="face ${cls}">${D.face(p.nm,n.parties[n.pm]?.c||n.col,n.gov==='junta')}</div>`;

/* ================= the cabinet ================= */
PN.gov_cabinet=()=>{
  const s=U.sim,n=s.n(U.vn),l=s.vital(n),mine=U.mine(),head=mine&&me().office==='head',L=s.succession(n),age=s.age(l),h=s.health(l),down=mine?s.canStepDown():'x';
  const roll=(n.roll||[]).slice().reverse();
  return `<section class="ops">
  <div class="signal">CHAIN OF COMMAND</div>
  <div class="console boss">
    <div class="row">${face(l,n,'big')}<div class="g"><small>${D.GOV[n.gov].head}${mine&&head?' · you':''}</small><b>${E(l.nm)}</b><p>${age} years old · ${trait(l.k)}</p><p>In office ${years(Math.max(0,S().day-l.d))} · <span class="${h==='Good'?'ok':h==='Fair'?'':'bad'}">Health: ${h.toLowerCase()}</span></p></div></div>
    ${head?btn('stepdown','Hand over to '+E(L[0].p.nm.split(' ')[0])+' and step down',!!down):''}
    ${head&&down?`<p>${down}.</p>`:''}
  </div>
  <h3>Next in line</h3>
  <p>${mine&&head?'If you die or step down, number 1 takes the oath and you carry on as them.':'Who takes over, in order.'} Skill 3 is average. Better people help every month, worse ones cost you.</p>
  ${L.map((z,i)=>`<div class="console post"><div class="row"><b class="no">${i+1}</b>${face(z.p,n)}<div class="g"><small>${z.title}</small><b>${E(z.p.nm)}</b><p>${s.age(z.p)} · ${trait(z.p.k)} ${pips(z.p.sk)}</p></div></div>
    <p class="${z.p.sk>3?'ok':z.p.sk<3?'bad':''}">${D.postEffect(n,z.k,z.p.sk)}${z.p.vet?' · Armies +3% command':''}</p>
    ${head?btn('chair:'+z.k,s.canAppoint(n,z.k)||'Replace · '+D.APPOINT+' influence',!!s.canAppoint(n,z.k)):''}</div>`).join('')}
  ${roll.length?`<h3>Who came before</h3><div class="card">${roll.map(r=>`<div class="li">${'<div class="face s">'+D.face(r.fc||r.nm,r.c||n.col,false,{sex:r.sex,age:r.age,seed:r.fc})+'</div>'}<div class="g"><b>${E(r.nm)}${r.me?' · you':''}</b><span>${s.year(r.a)} to ${s.year(r.b)} · ${D.ENDING[r.how]||'Left office'} at ${r.age}</span></div></div>`).join('')}</div>`:''}
  </section>`;
};
A.chair=k=>{
  const s=U.sim,n=s.me;if(!U.mine()||s.canAppoint(n,k))return;
  const L=s.shortlist(n,k),now=s.holder(n,k);
  U.open(()=>({t:D.postName(n,k),s:`${D.APPOINT} influence · you have ${Math.floor(me().pc)}`,b:`<section class="ops"><p>Now: ${E(now.nm)}, ${s.age(now)} ${pips(now.sk)} ${D.postEffect(n,k,now.sk)}</p>
  ${L.map((p,i)=>`<div class="console"><div class="row">${face(p,n)}<div class="g"><b>${E(p.nm)}</b><p>${s.age(p)} · ${trait(p.k)} ${pips(p.sk)}</p></div></div><p class="${p.sk>3?'ok':p.sk<3?'bad':''}">${D.postEffect(n,k,p.sk)}</p>${btn('seat:'+k+':'+i,'Appoint '+E(p.nm.split(' ')[0]),false,'pri')}</div>`).join('')}</section>`}));
};
A.seat=([k,i])=>{const s=U.sim;if(!U.mine())return;const p=s.appoint(s.me,k,+i);if(!p)return;U.shut(true);D.audio.play('gavel');done(p.nm+' sworn in')};
A.stepdown=()=>{
  const s=U.sim,n=s.me;if(!U.mine()||s.canStepDown())return;const p=s.succession(n)[0];
  U.modalOpen(`<div class="mt">${ic('star','big')}<span>${s.date()}</span><h2>Hand over power?</h2></div><div class="mc"><div class="row">${face(p.p,n,'big')}<div class="g"><small>${p.title}</small><b>${E(p.p.nm)}</b><p>${s.age(p.p)} · ${trait(p.p.k)}</p></div></div><p style="margin-top:12px">${E(n.leader.nm)} retires with honor. You carry on as ${E(p.p.nm)}, with the same country, promises and wars. An orderly handover earns 6 legacy and calms the country.</p></div><div class="mf">${btn('stepyes','Step down',false,'pri')}${btn('mclose','Not yet')}</div>`,'#5b4a22');D.audio.play('open');
};
A.stepyes=()=>{const s=U.sim;U.close(true);if(s.canStepDown())return;s.leaderGone(s.me,'quit');done()};

/* ================= a new leader takes the oath ================= */
const SAD={age:'is dead',ill:'is dead',plot:'has been assassinated',front:'was killed at the front',capital:'died defending the capital',quit:'steps down'};
U.mPass=function(){
  const s=U.sim,m=me(),p=m.pass,h=p.heir,quit=p.how==='quit',y=p.age?` at ${p.age}`:'';
  const pic=(nm,sex,age,c,fc)=>`<div class="face big">${D.face(nm,c,my().gov==='junta',{sex,age,seed:fc})}</div>`;
  const text=quit?`${E(p.nm)} leaves office${y} after ${years(p.to-p.from)}.`:{age:`${E(p.nm)} died in office${y}, after ${years(p.to-p.from)} in power.`,ill:`The illness won. ${E(p.nm)} was ${p.age}, and had led for ${years(p.to-p.from)}.`,plot:`${E(p.nm)}, ${p.age}, was shot leaving a public event. The country has stopped.`,front:`${E(p.nm)}, ${p.age}, was leading the attack in person when the line broke.`,capital:`${E(p.nm)} refused to leave ${E(p.place||'the capital')} and died when it fell.`}[p.how];
  U.modalOpen(`<div class="mt">${ic('star','big')}<span>${s.date(p.to)}</span><h2>${E(p.nm)} ${SAD[p.how]||'is gone'}</h2></div><div class="mc">
  <div class="row gone">${pic(p.nm,p.sex,p.age,h.c,p.fc)}<div class="g"><p>${text}</p></div></div>
  ${p.order.length>1?`<h3>The line of succession</h3><ol class="order">${p.order.slice(0,4).map((o,i)=>`<li class="${i?'':'on'}"><b>${E(o.nm)}</b><span>${o.t}, ${o.age}</span></li>`).join('')}</ol>`:''}
  <div class="row heir">${pic(h.nm,h.sex,h.age,h.c)}<div class="g"><small>You are now</small><b class="c">${E(h.nm)}</b><p>${h.title}, ${h.age}. ${D.TRAIT[h.k]?.n||''}.</p></div></div>
  <p>The country, its promises and its enemies are the same. ${m.office==='head'?`${quit?'Most':'Some'} of your influence came with the old name and is gone.`:'You lead the party from today.'}</p></div>
  <div class="mf">${btn('oath','Take the oath as '+E(h.nm),false,'pri')}${btn('lastpage','End my story with '+E(p.nm.split(' ')[0]))}</div>`,quit?'#5b4a22':'#33262b');
  D.audio.play(quit?'win':'lose');
};
const my=()=>S().N[me().n];
A.oath=()=>{const m=me();if(!m?.pass)return;delete m.pass;D.faces={};U.close(true);U.hud();U.panel();U.map.dirty=true;U.autosave(1);D.audio.play('gavel');U.toast('So help you. Back to work')};
A.lastpage=()=>{U.close(true);A.retired()};
{const f=U.enshrine;U.enshrine=function(fell){const m=me(),had=U.hall.length,e=f(fell);if(m&&m.pass&&U.hall.length>had){const z=U.hall.find(h=>h.at===U.hz);if(z){z.fc=m.pass.fc||z.fc;z.sex=m.pass.sex;z.age=m.pass.age;D.store.keep('hall',U.hall)}}return e}}
{const p=A.retired;A.retired=()=>{p();const m=me();if(m)delete m.pass}}

/* ================= the overview says who is in charge, and who is next ================= */
{const base=PN.gov_over;PN.gov_over=()=>{
  const s=U.sim,n=s.n(U.vn);s.vital(n);
  return base().replace('<!--line-->',(()=>{const z=s.succession(n)[0];return `<div class="row">${face(z.p,n)}<div class="g"><small>Next in line · ${z.title}</small><b>${E(z.p.nm)}</b><p>${s.age(z.p)} · ${trait(z.p.k)}</p></div></div>`})());
}}
})(globalThis.D);
