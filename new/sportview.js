/* ==== sportview.js ==== Tables, finals, funding and the national team. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,PN=U.PN,ic=D.ic,S=()=>U.sim.S,me=()=>S().me;
Object.assign(D.ICONS,{ball:'M4 20C3 11 11 3 20 4c1 9-7 17-16 16ZM9 15l6-6M9.500 11.500l3 3M11.500 9.500l3 3',soccer:'M12 3a9 9 0 1 0 .01 0ZM12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400ZM12 8V3.200M15.800 10.800l4.700-1.500M14.300 15.200l2.800 4M9.700 15.200l-2.800 4M8.200 10.800L3.500 9.300'});
const btn=(act,label,off,cls='')=>`<button class="btn ${cls}" data-a="${act}" ${off?'disabled':''}>${label}</button>`;
const done=msg=>{U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);if(msg)U.toast(msg)};
let lv='hs';
const crest=t=>`<i class="crest" style="background:linear-gradient(90deg,${t.c[0]} 50%,${t.c[1]} 50%)"></i>`;

const YOU='<em class="you">YOU</em>';
/* your team at each level, chosen by tapping the table. Kept with the campaign */
const myTeam=(q,g)=>{const i=g.t.findIndex(t=>t.nm===q.my?.[lv]);return i<0?0:i};
A.myteam=i=>{const s=U.sim;if(!s.me)return;const q=s.sports(s.me),t=s.league(s.me,lv).t[+i];if(!U.mine()||!t)return;(q.my??={})[lv]=t.nm;done(t.nm+' is your team')};
PN.gov_sports=()=>{
  const s=U.sim,n=s.n(U.vn),q=s.sports(n),mine=U.mine(),head=mine&&me().office==='head',k=q.k,g=s.league(n,lv),st=s.seasonStage(n,lv),o=D.placing(k,g.t),F=g.fin,open=F&&!F.s,mood=s.sportMood(n),y=n.blocs.youth,c=S().cup,fb=k==='fb',my=mine?myTeam(q,g):-1,tag=i=>i===my?YOU:'';
  const w=x=>mine?s.sportWait(x):0,cost=v=>{const was=q.f[lv];q.f[lv]=v;const z=s.sportCost(n,lv);q.f[lv]=was;return z};
  return `<section class="ops">
  <div class="signal">NATIONAL SPORT · ${D.SPORT[k].n.toUpperCase()}</div>
  ${c&&!c.done&&mine&&(c.a===n.i||c.b===n.i)?`<div class="console cup"><small>${D.SPORT[c.k].cup} ${c.y}</small><h2>${E(s.n(c.a).name)} against ${E(s.n(c.b).name)}</h2><p>The whole world is watching. Win it and the country will not sleep for a week.</p>${btn('cupplay','Play the final',false,'pri')}${btn('cupsim','Watch it on television')}</div>`:''}
  <div class="seg">${D.LVS.map(x=>{const f=q.lg?.[x]?.fin;return `<button data-a="slv:${x}" class="${x===lv?'on':''}">${D.LV[x].n}${mine&&f&&!f.s?' ●':''}</button>`}).join('')}</div>
  ${open&&mine?`<div class="console cup"><small>${D.cap(D.LV[lv].title)}</small><h2>${crest(g.t[F.a])}${E(g.t[F.a].nm)}${tag(F.a)}</h2><h2>${crest(g.t[F.b])}${E(g.t[F.b].nm)}${tag(F.b)}</h2><p>Pick a side and play it, or let them settle it. ${{hs:'Teenagers remember who showed up.',col:'The student section has been in line since Tuesday.',pro:'Nobody in the country is doing anything else tonight.'}[lv]}</p><div class="paths">${btn('finalplay:a','Play as '+E(g.t[F.a].nm),false,'pri')}${btn('finalplay:b','Play as '+E(g.t[F.b].nm),false,'pri')}</div>${btn('finalsim','Just watch')}</div>`:''}
  <div class="console"><b>${D.LV[lv].n} ${D.SPORT[k].n.toLowerCase()}</b><p>${E(st.t)}</p>${mine?`<p class="gold">Your team: ${E(g.t[my].nm)}. Tap another team to switch.</p>`:''}
  <table class="lg"><thead><tr><th></th><th>W</th>${fb?'':'<th>D</th>'}<th>L</th><th>${fb?'PF':'GF'}</th><th>${fb?'PA':'GA'}</th></tr></thead><tbody>${o.map((i,j)=>{const t=g.t[i];return `<tr class="${j===3?'cut':''}${i===g.ch?' champ':''}${i===my?' my':''}" ${mine?`data-a="myteam:${i}"`:''}><td><div class="tm">${crest(t)}<span><b>${E(t.nm)}${tag(i)}</b>${t.m?`<small>${t.m}</small>`:''}</span></div></td><td>${t.w}</td>${fb?'':`<td>${t.d}</td>`}<td>${t.l}</td><td>${t.f}</td><td>${t.a}</td></tr>`}).join('')}</tbody></table>
  ${g.last.length&&g.ch<0&&!F?`<p>Last week: ${g.last.map(([a,b,x,y])=>`${E(g.t[a].nm)} ${x}, ${E(g.t[b].nm)} ${y}`).slice(0,2).join(' · ')}</p>`:''}
  ${g.semi?`<p>Semifinals: ${g.semi.map(z=>`${E(g.t[z.a].nm)} ${z.s[0]}, ${E(g.t[z.b].nm)} ${z.s[1]}`).join(' · ')}</p>`:''}
  ${F&&F.s?`<p class="gold">Final: ${E(g.t[F.a].nm)} ${F.s[0]}, ${E(g.t[F.b].nm)} ${F.s[1]}${F.s[2]?' on penalties':''}</p>`:''}</div>
  ${mine?`<h3>Students and youth</h3><div class="console"><div class="row"><b>Their mood</b><span class="num ${y.s<40?'bad':y.s>60?'ok':''}">${Math.round(y.s)}</span></div>${U.bar(y.s,y.s<40?'var(--war)':y.s>60?'var(--ok)':'')}
  <p>Sports ${mood>=.03?'are lifting':mood<=-.03?'are letting down':'are not moving'} the young${Math.abs(mood)>=.03?` by about ${Math.abs(mood*8).toFixed(1)} points`:''}. ${Math.round(y.v[me().party]*100)}% of them back your party.</p>
  <div class="paths">${btn('attend',w('g'+lv)?'Back in '+w('g'+lv)+' days':'Go to a game · 4 influence',!!w('g'+lv)||me().pc<4)}${btn('practice','Play for fun')}</div>
  ${btn('schol',w('schol')?'Scholarships given this year':'Give 1,000 scholarships · '+D.money(s.scholarCost(n)),!head||!!w('schol')||n.ec.tre<s.scholarCost(n))}</div>`:''}
  <h3>${D.LV[lv].n} program</h3><div class="console"><div class="row"><b>Quality</b><span class="num">${Math.round(q.q[lv])}</span></div>${U.bar(q.q[lv],'var(--gold)')}
  <p>${{hs:'Coaches, buses and lights for Friday night. Everything else grows from here.',col:'Good high schools feed good colleges, a few years later.',pro:'The pros are only as good as the players colleges send them.'}[lv]}</p>
  <div class="fund">${D.FUND.map((t,i)=>`<button data-a="fund:${i}" class="${q.f[lv]===i?'on':''}" ${head?'':'disabled'}><b>${t}</b><small>${i?D.money(cost(i))+'/mo':'Free'}</small></button>`).join('')}</div></div>
  ${mine?`<h3>The national team</h3><div class="console"><p>Rated ${Math.round(s.teamRating(n))}, ${D.ord(s.live().filter(b=>s.sports(b).k===k).sort((a,b)=>s.teamRating(b)-s.teamRating(a)).indexOf(n)+1)} of ${s.live().filter(b=>s.sports(b).k===k).length} ${D.SPORT[k].n.toLowerCase()} nations. The ${D.SPORT[k].cup} comes every four years, next in ${(()=>{let z=s.year();const mo=s.S.mo%12;while(!(k==='sc'?z%4===2&&(z>s.year()||mo<5):z%4===0&&(z>s.year()||mo<6)))z++;return z})()}.</p>
  <b>Invite a country</b><p>A friendly match warms relations and lowers tension. 6 influence, once a year each.</p>
  ${s.live().filter(b=>b!==n&&!s.war(n.i,b.i)).sort((a,b)=>s.P(n.i,b.i).t-s.P(n.i,a.i).t).slice(0,4).map(b=>`<div class="why inv">${U.fl(b)}<span>${E(b.name)} · tension ${Math.round(s.P(n.i,b.i).t)}</span>${btn('friendly:'+b.i,w('f'+b.i)?'Played':'Invite',!!w('f'+b.i)||me().pc<6)}</div>`).join('')}</div>`:''}
  ${q.won.length?`<h3>Champions</h3><div class="card">${q.won.slice(0,9).map(z=>`<div class="li" style="min-height:44px">${ic(D.SPORT[k].i)}<div class="g"><b>${E(z.nm)}</b><span>${D.LV[z.lv].n}, ${z.y} · ${z.s}</span></div></div>`).join('')}</div>`:''}
  </section>`;
};
A.slv=k=>{lv=k;D.audio.play('tap');U.panel(true)};
A.fund=i=>{if(U.sim.fundSport(U.sim.me,lv,+i)){D.audio.play('tap');U.panel()}};
A.attend=()=>{const t=U.sim.attend(lv);if(t){D.audio.play('rally');done(t)}};
A.schol=()=>{if(U.sim.scholarships()){D.audio.play('goal');done('A thousand letters went out this morning')}};
const side=(t,s)=>({nm:t.nm,c:t.c,s:s??t.s});
A.practice=()=>{const s=U.sim,n=s.me,g=s.league(n,lv),o=D.placing(n.sport.k,g.t);U.gameDay({k:n.sport.k,lv,us:side(g.t[myTeam(n.sport,g)]),them:side(g.t[o.find(i=>i!==myTeam(n.sport,g))]),after:'Back to work',done(){U.panel()},quit(){U.panel()}})};
A.finalplay=x=>{
  const s=U.sim,n=s.me,g=s.league(n,lv),f=g.fin;if(!f||f.s)return;const a=x==='a'?f.a:f.b,b=x==='a'?f.b:f.a,L=lv;
  U.gameDay({k:n.sport.k,lv:L,us:side(g.t[a]),them:side(g.t[b]),after:'Hand over the trophy',done(r){const z=r.s,t=x==='a'?z:[z[1],z[0],z[2]==='a'?'b':z[2]==='b'?'a':''];s.settleFinal(n,L,t);s.earned(L,r.win);done(r.win?'Champions. You will be in every photo':'You lost, and they loved you for playing')},quit(){U.toast('The final waits until the end of the month')}});
};
A.finalsim=()=>{const s=U.sim,g=s.settleFinal(s.me,lv);if(g){D.audio.play('win');done(D.teamName(g.t[g.ch])+' are champions')}};
A.friendly=i=>{const s=U.sim,n=s.me,b=s.n(+i);if(!b)return;
  U.modalOpen(`<div class="mt">${ic(D.SPORT[n.sport.k].i,'big')}<span>Friendly match</span><h2>${E(n.name)} against ${E(b.name)}</h2></div><div class="mc"><p>Win or lose, two governments spend an evening in the same box. Tension falls by 7.</p></div><div class="mf">${btn('frplay:'+i,'Play it yourself',false,'pri')}${btn('frsim:'+i,'Just watch')}${btn('mclose','Not now')}</div>`,'#2c6150')};
const team=(n)=>({nm:n.name,c:[n.col,'#f4efe2'],s:U.sim.teamRating(n)});
A.frsim=i=>{U.close(true);const r=U.sim.friendly(+i);if(r)done(`${r[0]}–${r[1]} against ${U.sim.n(+i).name}`)};
A.frplay=i=>{U.close(true);const s=U.sim,n=s.me;U.gameDay({k:n.sport.k,lv:'pro',us:team(n),them:team(s.n(+i)),done(r){const z=s.friendly(+i,r.s);if(z)done(r.win?'A win, and a warmer border':'A loss, and a warmer border')},quit(){}})};
A.cupsim=()=>{const w=U.sim.settleCup();if(w){D.audio.play(U.isMe(w.i)?'win':'lose');done(w.name+' wins the cup')}};
A.cupplay=()=>{const s=U.sim,n=s.me,c=S().cup;if(!c||c.done)return;const a=c.a===n.i,o=s.n(a?c.b:c.a);U.gameDay({k:c.k,lv:'pro',us:team(n),them:team(o),after:'Lift the cup',done(r){const z=r.s;s.settleCup(a?z:[z[1],z[0],z[2]==='a'?'b':z[2]==='b'?'a':'']);s.earned('pro',r.win);done(r.win?'World champions':'Second in the world')},quit(){U.toast('The final waits until the end of the month')}})};
})(globalThis.D);
