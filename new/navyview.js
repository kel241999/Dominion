/* Military, Navy: the fleet, the carriers, the shipyards and the war at sea.
   Also the call to battle when two fleets meet, and the battle's mark on the map. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,PN=U.PN,C=D.clamp,ic=D.ic,S=()=>U.sim.S,me=()=>S().me;
const btn=(act,label,lock=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${lock?'disabled':''}>${label}</button>`;
const cash=x=>'$'+(x>=1000&&x%1000===0?x/1000+'T':x>=1&&x%1===0&&x<1000?x+'B':D.money(x));
Object.assign(D.ICONS,{ship:'M2.500 15.500h19L19 20.500H6ZM5.500 15.500v-3H9l1.500-4h4l1 4h3v3M12.500 8.500v-5M12.500 5h3.500',sub:'M2.500 16c0-2.400 3.200-3.800 9.500-3.800s9.500 1.400 9.500 3.800-3.200 3.800-9.500 3.800S2.500 18.400 2.500 16ZM9.500 12.300V8.500h5l1 3.800M12.500 8.500V5.500H15'});
const ICON={
 dd:'<path d="M2 20h60l-9 7H12z"/><path d="M16 19v-4h9l3-6h9v6h7v4z"/><path d="M31 8V3h2v5z"/>',
 ss:'<path d="M3 21c6-5 50-5 58 0c-8 5-52 5-58 0z"/><path d="M33 16v-6h8l2 6z"/><path d="M35 10V6h2v4z"/>',
 cv:'<path d="M1 19h62l-6 8H8z"/><path d="M3 16h58v3H3z"/><path d="M40 16V8h6v8z"/><path d="M42 8V3h2v5z"/>'
};
const ship=(k,c='#87d5f4')=>`<svg width="56" height="30" viewBox="0 0 64 30" fill="${c}" aria-hidden="true">${ICON[k]}</svg>`;
const words=k=>{const q=[];if(k.dd)q.push(k.dd+' ship'+(k.dd>1?'s':''));if(k.ss)q.push(k.ss+' submarine'+(k.ss>1?'s':''));if(k.cv)q.push(k.cv+' carrier'+(k.cv>1?'s':''));return q.length?D.list(q):'no ships'};
Object.assign(U.bookNames,{shipyard:'Shipyards',carrier:'Aircraft carrier construction',carriers:'Carrier operations'});
/* ---------------- the Navy screen ---------------- */
function slots(s,n,head){
 const g=n.ec.gdp,cv=s.carriers(n),cvq=n.cvq||[],d=S().day,lock=s.cvLock(n);
 const slot=i=>{
  const need=D.CV.gdp[i],c=cv[i],b=!c&&cvq[i-cv.length],open=g>=need;let body;
  if(c){const fix=c.fix>d,passengers=s.cvPassengers(n,c);
   body=`<b>${E(c.nm)} <small>CV-${c.id}</small></b><progress aria-label="Hull" max="1" value="${C(c.hp,0,1)}"></progress><small>Hull ${Math.round(c.hp*100)}% · air wing ${Math.round((c.air??1)*100)}% · ${fix?'in dry dock until '+s.date(c.fix):c.stay?'kept in port':s.atWar(n.i)?'at sea':'on patrol'}</small>
   ${!fix&&c.hp<.65?'<small class="bad">Damaged. Another beating now could sink it.</small>':''}${passengers.length?`<small class="ok">${passengers.length}/2 squads en route to ${E(S().R[passengers[0].mv.p[0]].nm)} · ${passengers[0].mv.left} days</small>`:head&&!fix?btn('cvStay:'+c.id,c.stay?'Send back to sea':'Keep in port'):''}`}
  else if(b){const left=Math.max(0,b.due-d);body=`<b>${E(b.nm)} <small>under construction</small></b><progress aria-label="Construction" max="1" value="${C(1-left/(D.CV.months*30),0,1)}"></progress><small>${Math.ceil(left/30)} months left · ready ${s.date(b.due)}</small>`}
  else body=`<b>${open?'Slot open':'Locked'}</b><progress aria-label="GDP toward the threshold" max="1" value="${Math.min(1,g/need)}"></progress><small>${open?'Your economy can carry this carrier.':`Unlocks at ${cash(need)} of GDP. Yours is ${cash(g)}.`}</small>`;
  return `<div class="cvslot ${c?'on':open||b?'':'off'}"><span class="tag">${i?'Second':'First'} carrier · ${cash(need)} GDP</span>${body}</div>`;
 };
 return `<h3>Aircraft carriers</h3><div class="card command"><div class="shiphead">${ship('cv')}<b>A floating airfield</b></div>
 <p class="say">The first carrier unlocks at $1T of GDP and the second at $2T. At sea it brings its own fighters, a drone and air strikes. On land its jets add 7% to every battle on the coast and shorten airstrike cooldowns in battles you command there. ${cash(D.CV.cost)} and ${D.CV.months} months to build, ${cash(D.CV.run)} a month to run.</p>
 <p class="say">No open road? Tap a region or give marching orders. A carrier with a warship or Marine escort can deploy up to two squads together, even inland.</p>
 ${slot(0)}${slot(1)}
 ${head?btn('cvReview',lock||`Order a carrier · ${cash(D.CV.cost)}`,!!lock,'pri'):''}</div>`;
}
PN.mil_navy=function(){
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),head=mine&&s.authorizeTreasury(n);
 if(!s.coastal(n.i)&&!s.navy(n))return `<section class="ops"><div class="signal">NO COASTLINE</div><div class="card command"><b>No navy without a port</b><p class="say">${E(n.name)} has no coast. Its armies can still cross the sea where an ally holds the far shore.</p></div></section>`;
 const dd=s.navy(n),ss=s.subs(n),cv=s.carriers(n),cvq=n.cvq||[],q=t=>(n.nq||[]).filter(o=>!o.escort&&(o.t||'dd')===t),pw=s.fleetPower(n),f=s.fleetGroup(n);
 let h=`<section class="ops navy"><div class="signal">FLEET STRENGTH ${Math.round(pw)} · ${D.ord(s.seaRank(n)).toUpperCase()} AT SEA</div>`;
 h+=`<div class="card command navyfleet">${[['dd','Warships',dd,q('dd')],['ss','Submarines',ss,q('ss')],['cv','Carriers',cv.length,cvq]].map(([k,l,v,Q])=>`<div class="nv">${ship(k)}<b>${v}</b><span>${l}</span><small>${Q.length?'+'+(k==='cv'?Q.length:D.sum(Q.map(o=>o.k)))+' building':'&nbsp;'}</small></div>`).join('')}</div>
 <p class="say">Sailing with them: ${D.list([n.escorts?n.escorts+' Marine escort'+(n.escorts>1?'s':''):'',f.guard?'the Coast Guard':'',f.seal?'a SEAL boat':'',f.wings?f.wings+' fighter wing'+(f.wings>1?'s':''):''].filter(Boolean))||'no one yet. Marine escorts, the Coast Guard, SEAL teams and Air Force jets all join a fleet when you have them'}.</p>`;
 /* the war comes first when there is one */
 const wars=s.warsOf(n.i).filter(w=>!w.civil&&(w.A.includes(n.i)?w.B:w.A).some(i=>s.n(i).alive&&s.coastal(i)));
 if(wars.length){
  h+=`<h3>War at sea</h3>`;
  for(const w of wars){
   const p=s.seaSupply(w,n.i),c=p.edge,foes=(w.A.includes(n.i)?w.B:w.A).filter(i=>s.n(i).alive&&s.coastal(i)),wait=(n.fleetDue||0)-S().day;
   h+=`<div class="console"><b>${E(D.cap(w.nm))}</b><div class="seabar" role="img" aria-label="Sea control ${Math.round((c+1)*50)} percent"><i style="width:${(c+1)*50}%"></i></div>
   <p>${c>.55?'You rule the sea. Their ports are under blockade.':c>.2?'You have the upper hand at sea.':c<-.55?'They rule the sea. Your ports are under blockade.':c<-.2?'Their navy has the upper hand.':'The sea is contested.'} Landings from the sea ${c>=0?'+':'−'}${Math.round(Math.abs(c)*16)}%.</p><p>${D.convoyText(p)}</p>
   ${head?foes.map(i=>{const b=s.n(i),lk=w.cf?'Ceasefire in effect':!f.ships?'You need warships':wait>0?'Fleet regrouping · '+wait+' days':!s.navy(b)&&!s.subs(b)&&!b.escorts?E(b.name)+' has no fleet left':'';return btn('fleetFight:'+i,lk||`Seek battle · ${E(b.name)} · ${Math.round(s.seaOdds(n.i,b.i)*100)}%`,!!lk)}).join(''):''}</div>`;
  }
 }
 h+=slots(s,n,head);
 const yard=(t,l,txt)=>{const y=D.SHIPYARD[t],lock=s.shipLock(n,t);return `<div class="console"><div class="shiphead">${ship(t)}<b>${l}</b></div><p>${txt}</p>${head?btn('navyOrder:'+t,lock&&lock!=='Not enough money'?lock:`Order ${y.k} ${y.n} · ${D.money(y.cost(n))} · ${y.days/30} months`,!!lock):''}</div>`};
 h+=`<h3>Shipyards</h3>`+yard('dd','Warships','Destroyers with guns, missiles and sonar. Nothing else finds a submarine and sinks it.')+yard('ss','Submarines','Hidden until a destroyer hears them. Their torpedoes go for the biggest ship, and in a war they raid enemy shipping every month.');
 if(head)h+=`<div class="console"><b>Marine escorts · ${n.escorts||0} ready</b><p>A fleet of warships and escorts gets +15% strength.</p>${btn('escorts',s.escortLock(n)||'Order 2 escorts · '+D.money(n.ec.gdp*.003)+' · 3 months',!!s.escortLock(n))}</div>`;
 const log=n.navLog||[];
 if(log.length)h+=`<h3>Battles at sea</h3><div class="card">${log.map(z=>`<div class="li"><div class="g"><b class="${z.win?'ok':'bad'}">${z.win?'Won':'Lost'} off ${E(z.where)}</b><span>${s.date(z.d)} · against ${E(s.n(z.vs).name)}${z.cmd?' · you commanded':''}</span><span>Lost ${words(z.lost)}. Sank ${words(z.sank)}.</span></div></div>`).join('')}</div>`;
 h+=`<p class="say">Whoever holds the sea supplies their front, lands troops more easily and can blockade the other side's ports. Win battles to swing it. The gain fades over six months.</p>${mine?btn('seaDrill','Practice a fleet battle'):''}`;
 return h+'</section>';
};
/* a short word about the sea on the Wars screen, with the way to the rest */
{const prior=PN.mil_wars;PN.mil_wars=function(...a){
 const html=prior.apply(this,a);if(!U.mine())return html;
 const s=U.sim,n=s.me,wars=s.warsOf(n.i).filter(w=>!w.civil);if(!s.coastal(n.i)||!wars.length)return html;
 return `<section class="ops"><div class="signal">SEA CONTROL</div><div class="console">${wars.map(w=>{const p=s.seaSupply(w,n.i);return `<p><b>${E(D.cap(w.nm))}</b> · ${p.edge>.2?'Superior':p.edge<-.2?'Outmatched':'Contested'}<br>${D.convoyText(p)}</p>`}).join('')}${btn('tab:mil:navy','Open the Navy')}</div></section>`+html;
}}
function done(msg){U.events(U.sim.drain());U.hud();if(U.tab!=='world')U.panel();if(U.sheet)U.reSheet();U.autosave(1);if(msg)U.toast(msg)}
const row=(k,v,c='')=>`<div class="accountRow"><span>${k}</span><b class="${c}">${v}</b></div>`;
A.navyOrder=t=>{const s=U.sim,n=s.me;if(!U.mine()||!D.SHIPYARD[t])return;const y=D.SHIPYARD[t];if(s.orderShips(n,t)){D.audio.play('build');done(`${D.cap(D.num(y.k))} ${y.n} ordered`)}else{D.audio.play('no');U.toast(s.shipLock(n,t)||'Order unavailable')}};
A.cvReview=()=>{const s=U.sim,n=s.me;if(!U.mine())return;const lock=s.cvLock(n);if(lock){U.toast(lock);return}
 U.modalOpen(`<div class="mt"><span>Naval command</span><h2>Order an aircraft carrier?</h2></div><div class="mc accounts">${row('Cost',cash(D.CV.cost))+row('Cash after the order',D.money(n.ec.tre-D.CV.cost))+row('In service',s.date(S().day+D.CV.months*30))+row('Running cost',cash(D.CV.run)+' a month')+row('Name',E(s.cvName(n)))}<p>Paid up front. Building continues even if GDP falls later. Neighbors with a coast will notice.</p></div><div class="mf">${btn('mclose','Cancel')}${btn('cvOrder','Order the carrier',false,'pri')}</div>`,'#124458')};
A.cvOrder=()=>{const s=U.sim,n=s.me;if(U.modal)U.close(true);if(U.mine()&&s.orderCarrier(n)){D.audio.play('build');done('Carrier ordered · ready '+s.date(n.cvq.at(-1).due))}else U.toast(s.cvLock(n)||'Order unavailable')};
A.cvStay=id=>{const s=U.sim,n=s.me;if(!U.mine()||!s.authorizeTreasury(n))return;const c=s.carriers(n).find(c=>c.id===+id);if(!c||s.cvPassengers(n,c).length)return;c.stay=!c.stay;D.audio.play('tap');done(c.stay?`${c.nm} stays in port`:`${c.nm} rejoins the fleet`)};
/* ---------------- two fleets meet ---------------- */
const word=p=>p>.85?'Your admirals expect an easy day':p>.65?'Your admirals like the odds':p>.45?'It could go either way':p>.25?'Your admirals are worried':'Your admirals advise against it';
let call=null;
/* q comes from the war at sea ({id,w,a,b,r}) or from the player looking for a fight ({seek,a,b,r}), who may be forcing a strait (st) */
U.mSea=function(q){
 D.G3?.warm?.();
 const s=U.sim,i=me().n,n=s.n(i),b=s.n(q.a===i?q.b:q.a),x=S().R[q.r];if(!b||!x||q.a!==i&&q.b!==i){if(!q.seek)s.seaResolve(q,'auto');done();return}
 call=q;const o=s.seaOdds(i,b.i),A0=s.fleetGroup(n),B0=s.fleetGroup(b),seen=n.trk?.[b.i]>S().day;
 const guess=(v,k)=>{if(seen)return String(v);const e=s.est(i,b.i,v,'sea'+k);const lo=Math.max(0,Math.round(e.lo)),hi=Math.round(e.hi);return e.ok?String(Math.round(v)):lo>=hi?String(lo):lo+'–'+hi};
 const line=(l,v,w)=>v||w!=='0'&&w!==0?`<span>${l}</span><b>${v}</b><b>${w}</b>`:'';
 const tbl=`<div class="seatable"><span></span><b>${E(n.adj)}</b><b>${E(b.adj)}</b>${line('Warships and escorts',A0.ships,guess(B0.ships,'dd'))}${line('Submarines',A0.subs,guess(B0.subs,'ss'))}${line('Carriers',A0.decks,B0.decks)}${line('Fighter wings',A0.wings,guess(B0.wings,'air'))}</div>`;
 const nm=q.st?'the '+q.st.nm:'Battle off '+x.nm;
 U.modalOpen(`<div class="mt">${ic('ship','big')}<span>${q.seek?'You put to sea':'Fleets in contact'} · ${s.date()}</span><h2>${E(D.cap(nm))}</h2></div>
 <div class="mc"><div class="row" style="justify-content:space-between"><div class="row" style="gap:8px">${U.fl(n)}<b>${E(n.name)}</b></div><div class="row" style="gap:8px"><b>${E(b.name)}</b>${U.fl(b)}</div></div>
 ${U.bar(o*100,n.col,`height:14px;margin-top:9px;background:${b.col}`)}<p style="margin-top:9px;color:var(--ink);font-weight:500">${word(o)}. ${Math.round(o*100)}% if you leave it to them.</p>
 <div class="card command">${tbl}${seen?'<p class="ok">Your agents are tracking their fleet · +15%, and their submarines show on your screen</p>':''}</div>
 <p class="say">Take command and fight it yourself, or let the admirals decide. ${q.seek?q.st?'If you stand down, the strait stays closed.':'Standing down costs nothing.':'Holding back saves your ships but hands them some of the sea.'}</p></div>
 <div class="mf">${btn('seaGo:cmd',ic('mil')+'Take command','','pri')}${btn('seaGo:auto','Let the admirals fight')}${btn('seaGo:'+(q.seek?'cancel':'avoid'),q.seek?'Stand down':'Hold back in port')}</div>`,'#163e5c');
 D.audio.play('horn');
};
function aftermath(r,foe){
 done();if(!r)return;const won=r.win,L=r.ka,K=r.kb,w=k=>words({dd:k.dd,ss:k.ss,cv:k.cv.length}),bt=me().bt;if(bt)bt[won?'w':'l']++;
 D.audio.play(won?'win':'lose');
 U.modalOpen(`<div class="mt">${ic(won?'flag':'skull','big')}<span>Battle off ${E(S().R[r.r].nm)}</span><h2>${won?'Victory at sea':'Defeat at sea'}</h2></div>
 <div class="mc"><p style="color:var(--ink)">You lost ${w(L)}. ${E(foe.name)} lost ${w(K)}.</p>${K.cv.length?`<p class="ok">The ${E(K.cv.join(' and the '))} went down.</p>`:''}${L.cv.length?`<p class="bad">The carrier ${E(L.cv.join(' and the '))} was lost.</p>`:''}</div>
 <div class="mf">${btn('mclose','Continue','','pri')}</div>`,won?'#1d4f3c':'#5a2f28');
}
A.seaGo=k=>{
 const s=U.sim,q=call;call=null;if(U.modal)U.close(true);if(!q)return;
 const i=me().n,foe=s.n(q.a===i?q.b:q.a),live=q.seek?s.hostile(s.n(i),foe):s.seaPending()===q;
 if(!live){done('The moment has passed');return}
 if(k==='cancel'){done('The fleet stands down');return}
 if(k==='avoid'){s.seaResolve(q,'avoid');done('The fleet stays in port. They gain some of the sea.');return}
 if(k==='auto'){const r=q.seek?s.naval(i,foe.i,q.st||null,null,{r:q.r}):s.seaResolve(q,'auto');aftermath(r,foe);return}
 U.startFleet(foe.i,q.st||null,false,q.seek?null:q);
};
/* the Navy screen and the strait both lead to the same card */
A.fleetFight=id=>{
 const s=U.sim,n=s.me,b=s.n(+id);if(!U.mine()||me().office!=='head'||n.exile||!b||!s.hostile(n,b)||!s.coastal(n.i)||!s.coastal(b.i))return;
 if(!s.fleetGroup(n).ships||n.fleetDue>S().day)return U.toast('Fleet unavailable');
 U.mSea({seek:true,a:n.i,b:b.i,r:s.seaSpot(n.i,b.i)});
};
U.forceStrait=(id,q)=>U.mSea({seek:true,a:me().n,b:id,r:q.b,st:q});
/* the clock waits while fleets wait for your orders */
const held=U.held;U.held=()=>held()||!!U.sim?.seaPending();
const pump=U.pump;
U.pump=function(){
 if(U.modal||U.bv||U.busy||!U.live||U.gd)return;
 const m=me();
 if(m&&!m.side&&!m.pass&&!U.mq.length&&!S().fights.some(f=>f.w)){const q=U.sim.seaPending();if(q){U.mSea(q);return}}
 pump();
};
/* a battle at sea shows on the map */
const events=U.events;
U.events=function(L,later){
 events(L,later);
 for(const e of L){
  if(e.t==='naval'&&U.live){if(later)U.hudDue=1;else U.hud()}
  if(e.t==='seaDone'&&U.live&&D.display.terrain&&!D.display.reduced&&U.tab==='world'&&(!me()||U.isMe(e.x.a)||U.isMe(e.x.b))){const x=e.x;U.map.engagement={x:x.x,y:x.y,a:x.a,b:x.b,win:x.win,start:U.map.t};U.map.dirty=true}
 }
};
/* the land battle card says when a carrier is offshore */
const mb=U.mBattle;
U.mBattle=function(o){
 mb.call(this,o);
 const f=o.f,s=U.sim;if(!S().fights.includes(f)||!s.G.land[f.r]?.coast)return;const k=s.cvReady(s.me);if(!k)return;
 document.querySelector('#md .mc')?.insertAdjacentHTML('afterbegin',`<p class="ok">${k>1?'Two carriers are':'A carrier is'} offshore · +${7*k}% and faster airstrikes</p>`);
};
})(globalThis.D);
