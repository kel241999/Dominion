/* ==== folkview.js ==== Men and women, the election map, your ballot and election night. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,PN=U.PN,ic=D.ic,C=D.clamp,S=()=>U.sim.S,me=()=>S().me,my=()=>S().N[me().n];
const btn=(act,label,off,cls='')=>`<button class="btn ${cls}" data-a="${act}" ${off?'disabled':''}>${label}</button>`;
const pc=v=>Math.round(v*100)+'%',LEFT='#5b9bff',MID='#93a9bb',RIGHT='#ff7468';
const lite=c=>D.mix(c,'#ffffff',.32);
const tint=w=>w<0?LEFT:w>0?RIGHT:MID;
const stack=L=>`<div class="stack">${L.filter(x=>x[0]>.004).map(([v,c,t])=>`<i style="flex:${v.toFixed(4)};background:${c}">${v>.13&&t?`<em>${t}</em>`:''}</i>`).join('')}</div>`;
const backs=(n,v)=>n.parties.map((p,i)=>[v[i],p]).sort((a,b)=>b[0]-a[0]);

/* ================= the people ================= */
PN.gov_people=()=>{
  const s=U.sim,n=s.n(U.vn),f=s.folk(n),F=s.bySex(n,'f'),M=s.bySex(n,'m'),d=s.division(n),risk=s.civilRisk(n),lean=s.leaning(n),pop=s.pop(n.i);
  const side=(x,t,share)=>`<div class="sexrow"><div class="row"><b>${t}</b><span>${pc(share)} of people · ${(pop*share).toFixed(1)}M</span></div>${stack([[x.left,LEFT,'Left '+pc(x.left)],[1-x.left-x.right,MID,pc(1-x.left-x.right)],[x.right,RIGHT,'Right '+pc(x.right)]])}<p>${D.GOV[n.gov].demo?'Today they back ':'They lean toward '}${backs(n,x.v).slice(0,2).map(([v,p])=>`<b style="color:${lite(p.c)}">${E(D.short(p))} ${pc(v)}</b>`).join(' and ')}. ${pc(C(x.turn*1.05+.08,.3,.95))} would turn out.</p></div>`;
  return `<section class="ops">
  <div class="signal">${pop.toFixed(1)} MILLION PEOPLE</div>
  <div class="console">${side(F,'Women',f.w)}${side(M,'Men',1-f.w)}
  <p class="key"><i style="background:${LEFT}"></i>Left wing <i style="background:${MID}"></i>Center <i style="background:${RIGHT}"></i>Right wing · The country leans ${Math.abs(lean)<1.5?'neither way':(lean<0?'left':'right')+' by '+Math.abs(lean).toFixed(0)+' points'}.</p></div>
  <h3>How divided are we</h3>
  <div class="console"><div class="row"><b class="c">${D.divisionWord(d.v)}</b><span class="num ${d.v>=55?'bad':d.v<20?'ok':''}">${Math.round(d.v)}</span></div>
  <div class="gauge"><i style="left:${d.v.toFixed(1)}%"></i></div>
  ${d.why.slice(0,4).map(([t,v])=>`<div class="why"><span>${t}</span><b>+${Math.round(v)}</b></div>`).join('')||'<p>Nothing is pulling the country apart right now.</p>'}
  <p class="${risk?'bad':''}">${n.civ?'The country is at war with itself.':risk?`Civil war could start. The odds are about ${Math.max(1,Math.round(100*(1-Math.pow(1-risk,12))))}% within a year.`:'Above 55, part of the country may break away and fight. Keep people happy and the government stable.'}</p></div>
  <h3>Seven kinds of people</h3><p>Everyone's life changes them slowly. Long wars make Protectors, lost jobs make Organizers, free schools make Free spirits.</p>
  ${D.FOLKS.map(k=>{const q=D.FOLK[k],a=f.mix.f[k],b=f.mix.m[k],top=backs(n,f.v[k])[0];return `<div class="console kind" style="--tint:${tint(q.w)}"><div class="row"><b>${q.n}</b><small>${q.w<0?'Left wing':q.w>0?'Right wing':'Center'}</small></div><p>${q.s}.</p>
   <div class="twin"><span>Women ${pc(a)}</span><u><i style="width:${(a*330).toFixed(0)}%"></i></u><span>Men ${pc(b)}</span><u><i style="width:${(b*330).toFixed(0)}%"></i></u></div>
   <p>Mood ${Math.round(f.mood?.[k]??50)} · Most back <b style="color:${lite(top[1].c)}">${E(D.short(top[1]))}</b> (${pc(top[0])})</p></div>`}).join('')}
  </section>`;
};

/* ================= a map of the states, colored by who leads ================= */
U.stateMap=(n,L,o={})=>{
  const G=U.sim.G.land,P=L.map(s=>G[s.r].poly);let a=1e9,b=1e9,x=-1e9,y=-1e9;for(const p of P)for(const [u,v] of p){a=Math.min(a,u);b=Math.min(b,v);x=Math.max(x,u);y=Math.max(y,v)}
  const w=x-a,h=y-b,k=340/Math.max(w,h*1.35),f=v=>v.toFixed(1),big=24/k/2.1;
  return `<svg class="smap" viewBox="${f(a-6)} ${f(b-6)} ${f(w+12)} ${f(h+12)}" style="max-height:${o.h||250}px" role="img" aria-label="${o.label||'Map of the states'}">${L.map((s,i)=>`<path data-i="${i}" d="M${P[i].map(p=>f(p[0])+' '+f(p[1])).join('L')}Z" fill="${o.fill(s,i)}" stroke="#071422" stroke-width="${f(2.2/k)}"/>`).join('')}${L.map(s=>`<text x="${f(G[s.r].x)}" y="${f(G[s.r].y)}" font-size="${f(Math.max(big,15))}" text-anchor="middle" dominant-baseline="central">${s.shut?'×':s.ev}</text>`).join('')}</svg>`;
};
const call=g=>g<.03?'Toss-up':g<.09?'Leans':'Safe';
const shade=(n,s)=>{if(s.shut)return '#3a4654';const p=n.parties[s.win];return s.gap<.03?D.mix(p.c,'#c9b98a',.62):s.gap<.09?D.mix(p.c,'#0d2033',.42):D.mix(p.c,'#0d2033',.08)};
const race=(n,ev,need,total)=>{const L=n.parties.map((p,i)=>[ev[i],p]).filter(x=>x[0]).sort((a,b)=>D.wing(a[1])-D.wing(b[1]));return `<div class="race"><div class="stack">${L.map(([v,p])=>`<i style="flex:${v};background:${p.c}"><em>${v}</em></i>`).join('')}</div><s style="left:${(need/total*100).toFixed(1)}%"></s></div><p class="key">${L.map(([v,p])=>`<i style="background:${p.c}"></i>${E(D.short(p))} ${v}`).join(' &nbsp; ')} &nbsp; ${need} to win</p>`};

/* ================= elections ================= */
{const base=PN.gov_elect;PN.gov_elect=()=>{
  const s=U.sim,n=s.n(U.vn);if(!D.GOV[n.gov].demo)return base();
  const mine=U.mine(),v=mine?s.myBallot():null,us=n.gov==='pres';let h='<section class="ops">';
  if(mine&&n.camp&&!v)h+=`<div class="signal">YOUR BALLOT</div><div class="console"><p>${us?`You vote in ${E(S().R[s.homeState(n)].nm)}, your home state. A leader's own vote moves a state by about 2.5 points, and the rest of the country by half a point.`:'Your own vote moves the national count by about a point.'} Voting for the other side wins you 10 influence and the respect of Pragmatists, but it helps your rivals.</p><div class="vote2">${s.onBallot(n).map(p=>`<button data-a="early:${p.i}" style="--c:${p.c}"><b>${E(D.short(p))}</b><span>${D.wingName(D.wing(p))}${p.i===me().party?' · your party':''}</span></button>`).join('')}</div></div>`;
  else if(v)h+=`<div class="signal">YOUR BALLOT</div><div class="console"><p class="ok">${v.p<0?'You are sitting this one out.':`You voted ${E(D.short(n.parties[v.p]))}. The photo made every front page.`}</p></div>`;
  if(us){
    const t=s.tally(n,{still:1,ballot:v&&v.p>=0?v:null}),sw=t.states.filter(z=>!z.shut&&z.gap<.06).sort((a,b)=>a.gap-b.gap);
    h+=`<div class="signal">ELECTORAL VOTES · IF THEY VOTED TODAY</div><div class="console">${U.stateMap(n,t.states,{fill:z=>shade(n,z),label:'Electoral map'})}${race(n,t.ev,t.need,t.total)}
    <p>Win a state and you take all its votes. Big states have more. Pale states are close.</p>
    ${sw.length?`<b>Battleground states</b>${sw.slice(0,4).map(z=>`<div class="why"><span>${E(z.nm)} · ${z.ev} votes</span><b style="color:${lite(n.parties[z.win].c)}">${E(D.short(n.parties[z.win]))} +${(z.gap*100).toFixed(1)}</b></div>`).join('')}`:'<p>No state is close today.</p>'}</div>`;
  }
  const F=s.bySex(n,'f'),M=s.bySex(n,'m');
  h+=`<div class="console"><b>Women and men</b>${[['Women',F],['Men',M]].map(([t,x])=>`<div class="duo"><span>${t}</span>${stack(backs(n,x.v).sort((a,b)=>D.wing(a[1])-D.wing(b[1])).map(([v,p])=>[v,p.c,pc(v)]))}</div>`).join('')}${mine&&n.camp?btn('meet',`Meet the voters · 8 influence`,me().pc<8||s.sportWait('meet')>0):''}${btn('tab:gov:people','See who they are')}</div></section>`;
  return h+base();
}}
A.early=i=>{const s=U.sim,n=s.me;if(!U.mine()||!n.camp||!s.castBallot(+i))return;D.audio.play('aye');U.hud();U.panel();U.autosave(1);U.toast('Your ballot is in the box')};
let pick='f';
A.meet=()=>{const s=U.sim,n=s.me,f=s.folk(n);U.open(()=>({t:'Meet the voters',s:'One room, one group, one honest hour',b:`<div class="seg"><button data-a="meetsex:f" class="${pick==='f'?'on':''}">Women</button><button data-a="meetsex:m" class="${pick==='m'?'on':''}">Men</button></div><div class="card">${D.FOLKS.map(k=>{const q=D.FOLK[k],w=(pick==='f'?f.w:1-f.w)*f.mix[pick][k];return `<button class="li" data-a="meetgo:${k}"><i class="pdot" style="background:${tint(q.w)}"></i><div class="g"><b>${q.n}</b><span>${q.s}. ${pc(f.v[k][me().party])} back you</span></div><div class="r">${pc(w)}<small>of voters</small></div></button>`}).join('')}</div>`}))};
A.meetsex=x=>{pick=x;D.audio.play('tap');U.reSheet()};
A.meetgo=k=>{const t=U.sim.meetVoters(pick,k);U.shut(true);if(t){D.audio.play('goal');U.toast(t)}U.hud();U.panel()};

/* ================= election day ================= */
{const base=U.mDecide;U.mDecide=function(){if(S().dec[0]?.k==='ballot')return U.mBallot();base()}}
U.mBallot=function(){
  const s=U.sim,n=my(),L=s.onBallot(n),us=n.gov==='pres',home=S().R[s.homeState(n)];
  U.modalOpen(`<div class="mt">${ic('vote','big')}<span>${s.date()}</span><h2>Election Day. Your vote?</h2></div><div class="mc"><p>${us?`You are voting in ${E(home.nm)}. It counts for about 2.5 points here and half a point in every other state.`:'The cameras are outside. Your own vote moves the count by about a point.'}</p>
  <div class="cands">${L.map((p,i)=>{const b=s.bio(n,p);return `<button class="cand" data-a="decide:${i}" style="--c:${p.c}"><div class="face">${D.face(p.ld,p.c,false)}</div><span><b>${E(p.ld)}${p.i===me().party?' (you)':''}</b><i>${E(p.nm)}</i><small>${D.wingName(D.wing(p))} · ${s.age(b)} years old · polls ${pc(p.sup)}</small></span><em>Vote</em></button>`}).join('')}</div></div><div class="mf"><button class="btn" data-a="decide:${L.length}">Stay home</button></div>`,'#23435e');D.audio.play('news');
};

/* ================= election night in the States ================= */
{const base=U.mElect;U.mElect=function(m){
  const r=m.r;if(!r.us){base(m);const b=document.querySelector('#md .mc');if(b)b.insertAdjacentHTML('beforeend',story(r)+poll(r));return}
  const n=my(),P=n.parties,us=r.us,off=r.off||['head','head'],won=off[1]==='head',w=P[us.win],L=us.states.filter(s=>!s.shut);
  U.modalOpen(`<div class="mt" style="--mc:${D.mix(w.c,'#000000',.35)}">${ic('vote','big')}<span>Election night, ${U.sim.year()}. Turnout ${Math.round(r.turn*100)}%</span><h2 id="ench">Counting the states</h2></div><div class="mc night">
  ${U.stateMap(n,us.states,{h:230,fill:s=>s.shut?'#3a4654':'#2a3f54',label:'Election night map'})}
  <div class="race live"><div class="stack" id="enr">${P.map(p=>`<i data-p="${p.i}" style="flex:0;background:${p.c}"><em></em></i>`).join('')}<i class="rest" style="flex:${us.total}"></i></div><s style="left:${(us.need/us.total*100).toFixed(1)}%"></s></div>
  <p class="key" id="enk">${us.need} of ${us.total} electoral votes to win</p>
  <div id="enx" hidden>${story(r)}
  <p><b>${E(w.ld)}</b> of the ${E(w.nm)} wins ${us.ev[us.win]} to ${Math.max(...us.ev.filter((_,i)=>i!==us.win),0)}. ${us.house?'Nobody reached a majority, so the House decided.':us.split?`More people voted for the other side, but the states went this way.`:''} ${r.maj?'The same party holds Congress.':'The other side holds Congress, so every bill will be a fight.'}</p>
  <div class="why"><span>Popular vote</span><b>${P.map((p,i)=>[r.v[i],p]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(([v,p])=>`<span style="color:${lite(p.c)}">${E(D.short(p))} ${(v*100).toFixed(1)}%</span>`).join(' · ')}</b></div>
  <div class="why"><span>Seats in Congress</span><b>${P.map((p,i)=>[r.seats[i],p]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(([v,p])=>`<span style="color:${lite(p.c)}">${v}</span>`).join(' · ')}</b></div>
  ${poll(r)}<p>${won?(off[0]==='head'?'You hold on to the presidency.':'You are president again.'):`${E(n.leader.nm)} takes the presidency and keeps you on as national strategist. Some powers are gone until you win them back.`}</p></div>
  </div><div class="mf"><button class="btn pri" data-a="enskip" id="enb">Skip to the result</button></div>`,D.mix(w.c,'#000000',.35));
  D.audio.play('drum');
  /* states are called smallest margin last, the way a long night really feels */
  const order=L.slice().sort((a,b)=>b.gap-a.gap),ev=P.map(()=>0),svg=document.querySelector('#md .smap');let i=0,done=false;
  const paint=s=>{const k=us.states.indexOf(s),e=svg&&svg.querySelector(`path[data-i="${k}"]`);if(e)e.setAttribute('fill',shade(n,s));ev[s.win]+=s.ev;const box=document.querySelector('#enr');if(!box)return;P.forEach(p=>{const q=box.querySelector(`[data-p="${p.i}"]`);q.style.flex=ev[p.i];q.firstChild.textContent=ev[p.i]>us.total*.07?ev[p.i]:''});box.querySelector('.rest').style.flex=Math.max(0,us.total-D.sum(ev));
    const k2=document.querySelector('#enk');if(k2)k2.textContent=`${s.nm} goes to the ${D.short(P[s.win])}${s.gap<.01?`, by ${s.by.toLocaleString('en-US')} votes`:''}`};
  const finish=()=>{if(done)return;done=true;clearTimeout(U.en);while(i<order.length)paint(order[i++]);const h=document.querySelector('#ench');if(!h)return;h.textContent=won?(off[0]==='head'?'You win the election':'You win it back'):`The ${D.short(w)} win`;const x=document.querySelector('#enx');x.hidden=false;const k2=document.querySelector('#enk');k2.innerHTML=P.map((p,j)=>[us.ev[j],p]).filter(z=>z[0]).map(([v,p])=>`<i style="background:${p.c}"></i>${E(D.short(p))} ${v}`).join(' &nbsp; ')+` &nbsp; ${us.need} to win`;const b=document.querySelector('#enb');b.dataset.a='mclose';b.textContent=won?'Begin the new term':'Carry on';D.audio.play(won?'win':'lose')};
  U.enEnd=finish;
  const tick=()=>{if(done||!document.querySelector('#enr'))return;if(i>=order.length){finish();return}paint(order[i++]);D.audio.play('tap');U.en=setTimeout(tick,D.display.reduced?10:C(2600/order.length,130,330)*(i>order.length-3?2:1))};
  U.en=setTimeout(tick,D.display.reduced?10:650);U.map.dirty=true;
}}
A.enskip=()=>U.enEnd&&U.enEnd();
const story=r=>{
  const n=my(),q=r.story;if(!q)return '<p class="mine">You did not vote this time.</p>';
  if(q.p<0)return '<p class="mine">You stayed home. People noticed.</p>';
  const p=D.short(n.parties[q.p]),c=n.parties[q.p].c;
  if(!r.us)return `<p class="mine" style="--c:${c}"><b>Your vote: ${E(p)}.</b> ${q.seats>0?`It was worth ${q.seats} seat${q.seats===1?'':'s'}.`:'It nudged the count, but no seat changed hands.'}</p>`;
  const h=q.home;
  return `<p class="mine" style="--c:${c}"><b>Your vote: ${E(p)}.</b> ${q.decided?'It decided the election. Without you, the other side wins.':q.flips.length?`It flipped ${E(D.list(q.flips.map(f=>f.nm)))} and ${D.sum(q.flips.map(f=>f.ev))} electoral votes.`:h?`${E(h.nm)} went to the ${E(D.short(n.parties[h.win]))} by ${h.by.toLocaleString('en-US')} votes.`:''}</p>`;
};
const poll=r=>{
  if(!r.exit)return '';const n=my(),P=n.parties,row=(t,v)=>`<div class="duo"><span>${t}</span>${stack(P.map((p,i)=>[v[i],p]).sort((a,b)=>D.wing(a[1])-D.wing(b[1])).map(([x,p])=>[x,p.c,pc(x)]))}</div>`;
  return `<h3>How they voted</h3>${row('Women',r.exit.f)}${row('Men',r.exit.m)}${D.FOLKS.map(k=>row(D.FOLK[k].n,r.exit.by[k])).join('')}`;
};

/* ================= choosing which party you lead in the States ================= */
{const base=U.ngDraw;U.ngDraw=function(){
  base();const o=U.ngo,s=U.sim,n=o.sel>=0?S().N[o.sel]:null;if(!n||o.mode==='god')return;
  const z=document.querySelector('.ngb .kp'),p=n.parties[n.pm];s.vital(n);
  if(z&&n.gov==='pres')z.insertAdjacentHTML('afterend',`<div class="vote2" style="margin-top:12px">${n.parties.filter(q=>!q.minor).map(q=>`<button data-a="lead:${q.i}" style="--c:${q.c}" class="${q.i===n.pm?'on':''}"><b>${E(D.short(q))}</b><span>${D.wingName(D.wing(q))}</span></button>`).join('')}</div>`);
  const t=[...document.querySelectorAll('.ngb .row .g')].find(e=>/^You govern as/.test(e.textContent));
  if(t)t.innerHTML=`You govern as ${E(n.leader.nm)}, ${s.age(n.leader)}, of the ${E(p.nm).replace(/^The /,'')}. ${D.wingName(D.wing(p))}. Next in line: ${E(s.succession(n)[0].p.nm)}.<br><span style="color:var(--dim)">National sport: ${D.SPORT[s.sports(n).k].n.toLowerCase()} · Money: the ${E(s.coinName(n))}</span>`;
}}
A.lead=i=>{const o=U.ngo,sel=o.sel,n=S().N[sel];if(!n||n.pm===+i)return;const id=n.parties[+i].id,mk=o.mk;U.build();o.sel=sel;o.side=id;U.sim.takeLead(S().N[sel],id);if(mk){o.mk={...mk,party:undefined};U.sim.christen(sel,o.mk);D.faces={[o.mk.leader]:o.mk.face}}U.map.nation(sel);D.audio.play('tap');U.ngDraw()};
{const b=U.build;U.build=function(){if(U.ngo)U.ngo.side=null;b()};const p=A.pick;A.pick=i=>{if(U.ngo&&U.ngo.sel!==+i)U.ngo.side=null;p(i)}}
})(globalThis.D);
