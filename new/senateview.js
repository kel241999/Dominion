/* ==== senateview.js ==== Congress on one screen, the Senate's part of every bill, and a page for each senator. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,P=U.PN,E=U.esc,ic=D.ic,C=D.clamp;
const btn=(a,l,off,cls='')=>`<button class="btn ${cls}" data-a="${a}" ${off?'disabled':''}>${l}</button>`;
const done=(msg,snd='tap')=>{const s=U.sim;D.audio.play(snd);U.events(s.drain());U.hud();U.panel();U.reSheet();U.autosave(1);if(msg)U.toast(msg)};
const no=t=>{D.audio.play('no');U.toast(t)};
const face=(n,x,cls='')=>`<div class="face ${cls}">${D.face(x.nm,n.parties[x.p].c,false)}</div>`;
const donor=(s,x)=>x.don&&s.S.street?.rich.find(z=>z.id===x.don);
/* the half circle. fill: colors of the dots, ring: colors of the outlines */
const arc=(L,label)=>{
 const N=L.length,rows=N<13?1:N<28?2:N<46?3:4,gap=rows>3?25:30,rs=Array.from({length:rows},(_,i)=>rows===1?138:100+i*gap+(rows===2?14:0)),sum=D.sum(rs),pts=[];let left=N,R=rows===1?15:gap*.43;
 rs.forEach((r,i)=>{const k=i===rows-1?left:Math.round(N*r/sum);left-=k;if(k>1)R=Math.min(R,Math.PI*r/(k-1)*.44);for(let j=0;j<k;j++){const a=Math.PI-(k>1?j/(k-1):.5)*Math.PI;pts.push([200+Math.cos(a)*r,186-Math.sin(a)*r,a])}});
 pts.sort((a,b)=>b[2]-a[2]);const top=Math.max(0,186-rs[rows-1]-R-8);
 return `<svg class="hemi sen" viewBox="0 ${top.toFixed(0)} 400 ${(206-top).toFixed(0)}" role="img" aria-label="${label}">${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(R-1.5).toFixed(1)}" fill="${L[i][0]}" stroke="${L[i][1]}" stroke-width="3"/>`).join('')}<text x="200" y="186" text-anchor="middle" fill="#f4efe2" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="50">${N}</text></svg>`;
};
const order=(n,L)=>L.slice().sort((a,b)=>n.parties[a.p].p.econ-n.parties[b.p].p.econ||a.p-b.p);
let pick='all';
P.gov_senate=()=>{
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),H=s.senate(n),m=s.S.me;
 if(!H)return `<section class="ops accounts"><div class="signal">CONGRESS</div><div class="console"><b>No Congress sits in ${E(n.name)}</b><p>${E(n.name)} is a ${D.GOV[n.gov].n.toLowerCase()}. ${E(n.leader.nm)} answers to nobody with a vote. Raise civil liberties and hold them there, and elections return. The Senate comes back with them.</p>${mine?btn('tab:gov:laws','Open the laws'):''}</div></section>`;
 const T=H.list.length,seats=s.senateSeats(n),gov=s.senateHeld(n),low=D.lowerHouse(n),hgov=D.sum([n.pm,...n.co].map(i=>n.parties[i].seats)),left=Math.max(1,Math.round((H.next-s.S.day)/30)),upN=H.list.filter(x=>x.c===H.cls).length,paid=H.list.filter(x=>donor(s,x)).length;
 const parties=n.parties.map((p,i)=>({p,v:seats[i]})).filter(o=>o.v).sort((a,b)=>b.v-a.v);
 const row=x=>{const p=n.parties[x.p],z=donor(s,x);return `<button class="li senr" style="--c:${p.c}" data-a="senator:${x.id}">${face(n,x)}<div class="g"><b>${E(x.nm)}</b><span>${E(s.S.R[x.r].nm)} · ${E(D.short(p))}</span>${z?`<span class="gold">Paid by ${E(z.nm)}</span>`:''}</div><div class="r">${mine&&Math.abs(x.rel)>=6?`<small class="${x.rel>0?'ok':'bad'}">${x.rel>35?'Ally':x.rel>0?'Warm':x.rel>-35?'Cool':'Foe'}</small>`:''}${x.c===H.cls?'<small>Up next</small>':''}</div></button>`};
 const F={all:['All',()=>1],mine:['Your side',x=>s.inGov(n,x.p)],opp:['Opposition',x=>!s.inGov(n,x.p)],paid:['Paid by the rich',x=>donor(s,x)],up:['Up next',x=>x.c===H.cls]};if(!F[pick])pick='all';
 const L=H.list.filter(F[pick][1]).sort((a,b)=>s.S.R[a.r].nm.localeCompare(s.S.R[b.r].nm)||a.s-b.s),bills=n.bills.filter(b=>b.sen).slice(0,6);
 return `<section class="ops accounts"><div class="signal">${n.gov==='pres'?'CONGRESS':'PARLIAMENT AND SENATE'}</div>
 <div class="console senhero">${arc(order(n,H.list).map(x=>[n.parties[x.p].c,n.parties[x.p].c]),'Senate seats by party')}
 <div class="partyline">${parties.map(o=>`<span><i style="background:${o.p.c}"></i>${E(D.short(o.p))} <b>${o.v}</b></span>`).join('')}</div>
 <div class="accountRow"><span>The Senate</span><b class="${gov*2>T?'ok':'bad'}">${gov} of ${T} with the government</b></div><div class="accountRow"><span>The ${low}</span><b class="${hgov*2>n.chamber?'ok':'bad'}">${hgov} of ${n.chamber} with the government</b></div><div class="accountRow"><span>Next Senate races</span><b>${upN} seats in ${D.mos(left)}</b></div></div>
 <p>Every ${n.gov==='pres'?'state':'region'} sends two senators for six years. A bill must pass the ${low} and then the Senate. A tie goes to ${E(n.leader.nm)}. ${n.gov==='pres'?'Two thirds of both can override a veto.':'Sixty percent of the chamber can overrule the Senate.'}</p>
 ${H.war&&s.S.day-H.war.d<720?`<div class="console"><b class="${H.war.ok?'ok':'bad'}">The Senate ${H.war.ok?'backed':'opposed'} the war, ${H.war.y} to ${H.war.n}</b><small>${s.date(H.war.d)}</small></div>`:''}
 ${mine?`<div class="paths">${btn('tab:gov:laws','Propose a law')}${btn('tab:gov:chamber','The '+low)}</div>`:''}
 ${bills.length?`<h3>On the record</h3><div class="card">${bills.map(b=>`<div class="li">${ic(b.k)}<div class="g"><b>${D.LAWS[b.k].n} to ${D.LAWS[b.k].lv[b.t].toLowerCase()}</b><span>${low} ${b.y}–${b.n} · Senate ${b.sen.y}–${b.sen.n}</span></div><div class="r ${b.ok?'ok':'bad'}"><small>${b.status||(b.ok?'Passed':'Failed')}</small></div></div>`).join('')}</div>`:''}
 <h3>The senators</h3>${paid?`<p>${paid} of them take money from billionaires. They lean toward low taxes, cheap labor and open markets.</p>`:''}
 <div class="chips">${Object.entries(F).map(([k,[l]])=>`<button class="chip ${pick===k?'on':''}" data-a="senList:${k}">${l}</button>`).join('')}</div>
 <div class="card">${L.map(row).join('')||'<p class="say">Nobody fits that.</p>'}</div></section>`;
};
A.senList=k=>{pick=k;D.audio.play('tap');U.panel()};

/* one senator */
const page=id=>()=>{
 const s=U.sim,n=s.n(U.vn),H=s.senate(n),x=H?.list.find(x=>x.id===id);if(!x)return null;
 const p=n.parties[x.p],z=donor(s,x),mine=U.mine(),st=s.S.R[x.r],yrs=Math.floor((s.S.day-x.d)/360),T=D.TRAIT[x.k];
 const act=(k,l,d)=>{const w=s.senatorLock(x,k);return `<div class="act">${btn('senAct:'+id+':'+k,l,!!w)}<small>${w||d}</small></div>`};
 return {pre:face(n,x,'s'),t:'Senator '+E(x.nm),s:`${E(st.nm)} · <span style="color:${p.c}">●</span> ${E(p.nm)}`,b:`<div class="ops accounts"><div class="kp"><div><span>Age</span><b>${s.age(x)}</b><small>${E(T?.n||'')}</small></div><div><span>In office</span><b>${yrs<1?'New':yrs+' yr'+(yrs>1?'s':'')}</b><small>${x.c===H.cls?'up for election next':'safe for now'}</small></div></div>
 <div class="console"><div class="accountRow"><span>Skill</span><b>${U.pips?U.pips(x.sk):x.sk}</b></div><div class="accountRow"><span>Money</span><b class="${z?'gold':''}">${z?'Paid by '+E(z.nm):'Small donors only'}</b></div>${mine?`<div class="accountRow"><span>With you</span><b class="${x.rel>6?'ok':x.rel<-6?'bad':''}">${x.rel>35?'Ally':x.rel>6?'Warm':x.rel>-6?'Neutral':x.rel>-35?'Cool':'Foe'}</b></div><i class="feel" style="--p:${C((x.rel+100)/2,2,98).toFixed(0)}%"></i>`:''}</div>
 ${mine?act('meet','Have a coffee · 3 influence','A warmer relationship makes them easier to win')+act('probe','File an ethics complaint · 6 influence','62% chance the money has to go back'):''}
 ${z?`<button class="btn" data-a="tycoon:${z.id}">Who is ${E(z.nm)}?</button>`:''}</div>`};
};
A.senator=v=>U.open(page(+v));
A.senAct=([v,k])=>{const s=U.sim;if(!U.mine())return;const x=s.senate(s.me)?.list.find(x=>x.id===+v),w=x&&s.senatorLock(x,k);if(!x||w)return no(w||'Not possible');const r=s.senatorAct(+v,k);if(r)done(r,'tap')};

/* ================= the Senate inside a bill ================= */
const word=o=>o>.85?'Should pass':o>.6?'Likely to pass':o>.4?'Too close to call':o>.15?'Likely to fail':'Headed for defeat';
/* one line for the law page */
U.senateLine=(n,b)=>{const w=U.sim.senateWhip(n,b);return w?`<div class="li" style="min-height:42px">${ic('council')}<div class="g"><b>The Senate</b><span>${w.yes} of ${w.L.length} expected, ${w.need} needed</span></div><div class="r ${w.odds>.6?'ok':w.odds<.4?'bad':''}">${word(w.odds)}</div></div>`:''};
let open=0;
U.senateBill=(n,b)=>{
 const s=U.sim,w=s.senateWhip(n,b);if(!w)return '';
 // The ones still in play come first. The rest have made up their minds.
 const L=w.L.slice().sort((a,c)=>Math.abs(a.q-.5)-Math.abs(c.q-.5)),show=L.slice(0,open?14:4);
 return `<h3 class="senh">Then the Senate</h3><div class="row" style="justify-content:space-between"><b class="c" style="font-size:20px">${word(w.odds)}</b><span style="color:var(--dim);font-size:14px">${w.yes} expected, ${w.need} needed</span></div>
 <i class="bar" style="height:14px;margin-top:8px;position:relative"><em style="width:${w.yes/w.L.length*100}%;background:${w.odds>.5?'var(--ok)':'var(--war)'}"></em><u style="position:absolute;left:${w.need/w.L.length*100}%;top:0;bottom:0;width:2px;background:#fff"></u></i>
 ${n.gov==='pres'?'':'<p style="font-size:14px;color:var(--dim);margin-top:6px">Sixty percent of the chamber can overrule it.</p>'}
 <div style="margin-top:10px">${show.map(({x,q})=>{const ch=s.senatorChips(b,x),z=donor(s,x);return `<div class="li senr" style="--c:${n.parties[x.p].c};flex-wrap:wrap">${face(n,x)}<div class="g"><b>${E(x.nm)}</b><span>${E(s.S.R[x.r].nm)}${z?' · paid by '+E(z.nm):''}</span></div><div class="r ${q>.6?'ok':q<.4?'bad':''}">${q>.8?'For':q>.6?'Leaning for':q>.4?'Undecided':q>.2?'Leaning against':'Against'}</div>
 ${ch.length&&q<.93?`<div class="chips" style="flex-basis:100%">${ch.map(c=>`<button class="chip" style="${c.ok?'':'opacity:.4;'}flex-direction:column;align-items:flex-start;gap:2px;padding:7px 12px" data-a="senChip:${x.id}:${c.k}"><span>${E(c.t)}</span><span style="font:400 13px Barlow,sans-serif;color:var(--dim)">${c.s}</span></button>`).join('')}</div>`:''}</div>`}).join('')}</div>
 ${L.length>4?`<button class="btn" data-a="senMore">${open?'Show fewer':'Show more senators'}</button>`:''}`;
};
A.senMore=()=>{open=open?0:1;D.audio.play('tap');U.mBillDraw()};
A.senChip=([id,k])=>{const s=U.sim,b=U.bl?.b;if(!U.mine()||!b)return;const x=s.senate(s.me)?.list.find(x=>x.id===+id),c=x&&s.senatorChips(b,x).find(c=>c.k===k);if(!c?.ok)return no(k==='favor'?'Not enough influence':k==='road'?'Not enough money':'They do not owe you anything');s.senatorChip(b,+id,k);D.audio.play('coin');U.mBillDraw();U.hud()};
/* after the first count: every senator, colored by party, filled in by vote */
U.senateCount=(n,b)=>{
 if(!b.sen)return '';
 const H=n.sen?.list||[],by=new Map((b.sen.v||[]).map(v=>[v.id,v.v])),L=order(n,H.filter(x=>by.has(x.id)));
 return `<div class="sencount"><b>${b.sen.y}–${b.sen.n} in the Senate</b>${L.length?arc(L.map(x=>[by.get(x.id)>0?'#79d9a8':by.get(x.id)<0?'#ff7a5a':'#6d8783',n.parties[x.p].c]),'How senators voted'):''}<p>${b.sen.tie?`A tie. ${E(n.leader.nm)} ${b.sen.tie>0?'broke it in favor.':'broke it against.'}`:b.sen.over?'The Senate said no. Sixty percent of the chamber overruled it.':b.sen.ok?'Both houses agree.':'The Senate stopped it.'}</p></div>`;
};
})(globalThis.D);
