/* ==== foundryview.js ==== The AI chips desk: who makes them, who sells to you, and what yours earn. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,P=U.PN,E=U.esc,ic=D.ic;
D.ICONS.chip='M7 7h10v10H7ZM10.500 10.500h3v3h-3ZM9.500 7V3.500M14.500 7V3.500M9.500 20.500V17M14.500 20.500V17M3.500 9.500H7M3.500 14.500H7M17 9.500h3.500M17 14.500h3.500';
Object.assign(D.DK,{chipAsk:['chip','#1d5a5f']});
const btn=(a,l,off,cls='')=>`<button class="btn ${cls}" data-a="${a}" ${off?'disabled':''}>${l}</button>`;
const done=(msg,snd='tap')=>{const s=U.sim;D.audio.play(snd);U.events(s.drain());U.hud();U.panel();U.reSheet();U.autosave(1);if(msg)U.toast(msg)};
const no=t=>{D.audio.play('no');U.toast(t)};
const price=v=>D.money(v);
/* a small line of prices. fill: soft shade below it */
U.spark=(h,c='#79e8e0',cls='')=>{
 if(!h||h.length<3)return '';
 const a=Math.min(...h),b=Math.max(...h),k=b-a;if(k<Math.abs(b)*.004)return '';
 const p=h.map((v,i)=>(i/(h.length-1)*100).toFixed(1)+' '+(38-(v-a)/k*33).toFixed(1)).join('L');
 return `<svg class="mkline ${cls}" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true"><path d="M0 42L${p}L100 42Z" fill="${c}" opacity=".13"/><path d="M${p}" fill="none" stroke="${c}" stroke-width="2.200" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
};
const lines=l=>`<span class="fabs" aria-label="${l.lv} of ${D.chipMax} lines">${Array.from({length:D.chipMax},(_,i)=>`<i class="${i<l.lv?'on':''}">${ic('chip')}</i>`).join('')}</span>`;

P.econ_chips=()=>{
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),head=mine&&s.authorizeTreasury(n),F=s.foundries(),q=s.stores(n).chips,own=s.chipLands(n.i),make=s.lines(n.i)*D.chipLines;
 const deals=F.deals.filter(d=>d.a===n.i),coming=D.sum(deals.map(d=>d.q)),use=n.nationalAI?1:0,open=s.chipSellers(n.i).filter(o=>!o.why).length,dir=F.px-F.was;
 const say=own.length?(make?`Your foundries make ${make} chips a month. Keep what you need and sell the rest.`:'Your foundry is standing still.')
  :open?`${open} of ${F.lands.length} foundries will sell to you.`:'No foundry sells to you. Without a trade pact or land of your own, AI stops when the shelf is empty.';
 const card=l=>{
  const x=s.S.R[l.r],b=s.n(x.ctrl),yours=b===n,stop=s.chipStop(l),why=yours?'':s.chipAccess(n.i,b.i),deal=deals.find(d=>d.b===b.i),lock=s.chipDealLock(n,b.i),p=s.chipPrice(n.i,b.i),pact=/trade pact/.test(why);
  return `<div class="console fab ${yours?'yours':''}"><div class="row"><span class="fabic">${ic('chip')}</span><div class="g"><b>${E(x.nm)}</b><p>${U.fl(b)} ${E(b.name)}${yours?' · yours':''}</p></div>${lines(l)}</div>
  <p class="${stop?'bad':'ok'}">${stop||`Running · ${l.lv*D.chipLines} chips a month`}${l.grow?` · new line opens ${s.date(l.grow)}`:''}</p>
  ${yours?(head?btn('chipGrow:'+l.r,l.lv>=D.chipMax?'Fully built':'Add a line · '+D.money(s.expandCost(l)),!!s.expandLock(n,l),'pri'):''):
  mine?`<div class="accountRow"><span>${why?E(why):'Open to you'}</span><b>${why?'':price(p)+' a chip'}</b></div>
   ${deal?`<p class="ok">Two chips a month until ${s.date(deal.until)} at ${price(deal.p)} each</p>`:''}
   <div class="paths">${why?btn('nation:'+b.i,pact?'Ask for a trade pact':'Talk to '+E(b.name)):btn('chipBuy:'+b.i,'Buy 3 now · '+price(p*3),!head||n.ec.tre<p*3||q>21||s.stores(b).chips<3)}
   ${why?btn('chipWar:'+b.i+':'+l.r,'Take the land',!head||b.i===n.i||s.P(n.i,b.i).al||!!s.war(n.i,b.i),'war'):btn('chipDeal:'+b.i,deal?'Contract signed':'2-year contract · 6 influence',!!lock)}</div>
   ${!why&&head&&!s.P(n.i,b.i).al&&!s.war(n.i,b.i)?`<button class="lnk" data-a="chipWar:${b.i}:${l.r}">Or take it by force</button>`:''}`:''}
  <button class="lnk" data-a="where:${l.r}">Show on the map</button></div>`;
 };
 let book='';
 if(own.length&&mine){
  const ask=F.ask[n.i]??1,rest=s.live().filter(b=>b!==n&&!s.lines(b.i)).sort((a,b)=>b.ec.gdp-a.ec.gdp);
  book=`<h3>Your price</h3><div class="console"><div class="ask3">${D.chipAsk.map(([t,k],i)=>`<button data-a="chipAsk:${i}" class="${i===ask?'on':''}" ${head?'':'disabled'}><b>${t}</b><small>${price(s.chipPrice(n.i,n.i)/D.chipAsk[ask][1]*k)}</small></button>`).join('')}</div>
  <p>A friendly price warms every customer a little each month. A squeeze earns more and sours them.</p><div class="accountRow"><span>Chip sales last month</span><b class="ok">${D.money(n.ec.ib?.chipSales||0)}</b></div></div>
  <h3>Who may buy from you</h3><div class="card">${rest.map(b=>{const ban=s.chipBan(n.i,b.i),d=F.deals.find(d=>d.a===b.i&&d.b===n.i),why=ban?'Banned':s.war(n.i,b.i)?'At war':s.P(n.i,b.i).sa?'Sanctions':d?'Contract until '+s.date(d.until):s.P(n.i,b.i).tr||s.P(n.i,b.i).al?'Buying':'No trade pact';
   return `<div class="li" style="min-height:52px">${U.fl(b)}<div class="g"><b>${E(b.name)}</b><span class="${ban?'bad':d||why==='Buying'?'ok':''}">${why}</span></div><button class="chip ${ban?'on':''}" data-a="chipBan:${b.i}" ${head?'':'disabled'}>${ban?'Lift ban':'Ban'}</button></div>`}).join('')}</div>`;
 }
 return `<section class="ops accounts"><div class="signal">AI CHIPS</div>
 <div class="console fxhero"><div class="row"><div class="g"><b class="big">${q}</b><p>chips on the shelf</p></div><div class="g" style="text-align:right"><b class="mid">${price(D.chipBase*F.px)}</b><p class="${dir>.02?'bad':dir<-.02?'ok':''}">world price${dir>.02?', rising':dir<-.02?', falling':''}</p></div></div>${U.spark(F.h,'#f2c86b')}
 <div class="accountRow"><span>National AI uses</span><b>${use?'1 a month':'nothing yet'}</b></div>${coming?`<div class="accountRow"><span>Contracts bring</span><b class="ok">${coming} a month</b></div>`:''}
 <p class="${!own.length&&!open?'bad':''}">${say}</p></div>
 <p>National AI, drones, robots, satellites and cyber shields all need chips. Only ${F.lands.length} places on Earth can make them. Trade with those countries, or take the ground and sell chips yourself.</p>
 ${book}<h3>${own.length?'All foundries':'Where chips come from'}</h3>${F.lands.slice().sort((a,b)=>(s.S.R[b.r].ctrl===n.i)-(s.S.R[a.r].ctrl===n.i)).map(card).join('')}</section>`;
};
const go=f=>{const s=U.sim;if(!U.mine())return;f(s,s.me)};
A.chipBuy=i=>go((s,n)=>s.buyChips(n,+i)?done('3 chips delivered','coin'):no('They cannot deliver right now'));
A.chipDeal=i=>go((s,n)=>{const why=s.chipDealLock(n,+i);if(why)return no(why);s.chipDeal(+i);done('Two chips a month, for two years','gavel')});
A.chipGrow=r=>go((s,n)=>s.expandFoundry(n,+r)?done('The new line opens in six months','build'):no(s.expandLock(n,s.chipLand(+r))||'Not now'));
A.chipAsk=k=>go(s=>s.setChipAsk(+k)?done():0);
A.chipBan=i=>go(s=>{const v=s.toggleChipBan(+i);if(v)done(v==='ban'?s.n(+i).name+' gets no more chips':'Sales to '+s.n(+i).name+' are open','gavel')});
/* the usual war council, with the foundry as the stated goal */
A.chipWar=([i,r])=>go(s=>{
 const a=U.dipActs(+i).find(a=>a.k==='war');
 if(!a||a.off)return no(!a?'You cannot attack an ally':U.sim.reach(s.me.i,+i)?(s.S.me.pc<25?'War needs 25 influence':a.s):'Your armies cannot reach them');
 U.go('world');U.dip('war',+i);if(U.wr)U.wr.r=+r;
});
/* the region sheet and the map know where the foundries are */
const region=U.region;
U.region=function(id){
 region(id);const s=U.sim,l=s.S.foundry?.lands.find(l=>l.r===id);if(!l||!U.sheet)return;
 const f=U.sheet.f;U.sheet.f=()=>{const r=f();if(!r)return r;const stop=s.chipStop(l);r.b=`<div class="card command fabnote"><b>${ic('chip')} AI chip foundry</b><p class="${stop?'bad':''}">${stop||`Makes ${l.lv*D.chipLines} chips a month for ${E(s.n(s.S.R[id].ctrl).name)}`}</p>${s.S.me?'<button class="btn" data-a="tab:econ:chips">Open the chips desk</button>':''}</div>`+r.b;return r};
 U.reSheet(true);
};
})(globalThis.D);
