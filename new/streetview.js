/* ==== streetview.js ==== Two screens: the companies you run, and the Street with its billionaires. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,P=U.PN,E=U.esc,ic=D.ic,C=D.clamp;
D.ICONS.street='M3 20h18M5 16l4.500-5 3.500 3 6-8M19 11V6h-5';
D.ICONS.biz='M4 20V9h7v11M11 20V4h9v16M3 20h18M7 12.500v0M7 16v0M14 8h3M14 12h3M14 16h3';
D.ICONS.crown='M4 18h16M4.500 14.500 3 6.500l5 3.500 4-6 4 6 5-3.500-1.500 8Z';
Object.assign(D.DK,{crash:['street','#6e2430'],hearing:['gavel','#4a4372']});
const btn=(a,l,off,cls='')=>`<button class="btn ${cls}" data-a="${a}" ${off?'disabled':''}>${l}</button>`;
const pc=(v,d=1)=>{const t=Math.abs(v*100).toFixed(d);return (+t?v>0?'+':'−':'')+t+'%'},tone=v=>v>.0005?'ok':v<-.0005?'bad':'';
const done=(msg,snd='tap')=>{const s=U.sim;D.audio.play(snd);U.events(s.drain());U.hud();U.panel();U.reSheet();U.autosave(1);if(msg)U.toast(msg)};
const no=t=>{D.audio.play('no');U.toast(t)};
const face=(z,cls='')=>`<div class="face ${cls}">${D.face(z.nm,D.richCol[z.k]||'#6c8aa0',false)}</div>`;
D.richCol={builder:'#d9973c',shark:'#4f7fb8',showman:'#c25b8c',recluse:'#6f7d86',heir:'#8a6fc0'};
const id=v=>U.sim.street().rich.find(z=>z.id===+v);
const mood=v=>v<18?'Panic':v<36?'Fear':v<62?'Calm':v<78?'Greed':'Euphoria';
/* change over the last year, from the monthly history */
const year=h=>h&&h.length>1?h[h.length-1]/Math.max(.01,h[Math.max(0,h.length-13)])-1:0;
const feel=f=>f>=60?'Loyal friend':f>=30?'Friend':f>=8?'Friendly':f>-8?'Neutral':f>-35?'Cold':'Enemy';
const bar=v=>`<i class="feel" style="--p:${C((v+100)/2,2,98).toFixed(0)}%"></i>`;

/* ================= Wall Street ================= */
let pickList='big';
const LISTS={big:'Biggest',home:'Home',mine:'Your shares',up:'Rising',down:'Falling',chip:'Chips and AI'};
const firmRow=(s,n,{k,x,cap})=>{const b=s.founderOf(k),st=s.stakeOf(n,k);return `<button class="li firm" data-a="firm:${k}">${U.fl(s.n(x.issuer))}<div class="g"><b>${E(x.name)}</b><span>${b?E(b.nm):x.own!=null?'State company':'Widely held'}${st>.0005?` · you own ${st<.01?'under 1':Math.round(st*100)}%`:''}</span></div><div class="r ${tone(x.change||0)}">${pc(x.change||0)}<small>${D.money(cap)}</small></div></button>`};
P.econ_wall=()=>{
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),T=s.street(),R=s.richList(),all=s.companies(),y=year(T.h),held=k=>s.stakeOf(n,k)>0;
 const L=({big:all,home:all.filter(q=>q.x.issuer===n.i),mine:all.filter(q=>held(q.k)),up:all.slice().sort((a,b)=>(b.x.change||0)-(a.x.change||0)),down:all.slice().sort((a,b)=>(a.x.change||0)-(b.x.change||0)),chip:all.filter(q=>q.x.chip||q.x.ai)}[pickList]).slice(0,12);
 const tick=all.slice().sort((a,b)=>Math.abs(b.x.change||0)-Math.abs(a.x.change||0)).slice(0,9).map(q=>`<span>${E(q.x.name)} <b class="${tone(q.x.change||0)}">${pc(q.x.change||0)}</b></span>`).join('');
 const mineV=D.sum(all.map(q=>s.stakeOf(n,q.k)*q.cap)),lock=mine?s.levyLock(n):'x';
 return `<section class="ops accounts street"><div class="signal">WALL STREET</div>
 <div class="tickr"><div>${tick}${tick}</div></div>
 <div class="console fxhero"><div class="row"><div class="g"><b class="big">${Math.round(T.ix).toLocaleString('en-US')}</b><p class="${tone(T.move)}">${pc(T.move)} this month${T.h.length>12?` · <span class="${tone(y)}">${pc(y,0)} in a year</span>`:''}</p></div><div class="g" style="text-align:right"><b class="mid">${mood(T.mood)}</b><p>on the floor</p></div></div>${U.spark(T.h,T.move>=0?'#69e7c4':'#ff9a78','tall')}
 <div class="moodbar"><i style="left:${T.mood.toFixed(0)}%"></i></div><div class="accountRow"><small>Panic</small><small>Euphoria</small></div>
 ${mine?`<div class="accountRow"><span>Your shares</span><b>${mineV?D.money(mineV):'None yet'}</b></div>`:''}</div>
 <h3>The billionaires</h3><p>Their fortunes rise and fall with the companies they own. Befriend them and they build, lobby and pay. Cross them and they fund your rivals or leave.</p>
 <div class="card">${R.map(({z,v},i)=>`<button class="li rich" data-a="tycoon:${z.id}"><b class="no">${i+1}</b>${face(z)}<div class="g"><b>${E(z.nm)}</b><span>${U.fl(s.n(z.home))} ${E(s.n(z.home).name)}${mine&&Math.abs(s.favor(z,n.i))>=8?` · <i class="${s.favor(z,n.i)>0?'ok':'bad'}">${feel(s.favor(z,n.i))}</i>`:''}</span></div><div class="r">${D.money(v)}<small class="${tone(year(z.h))}">${pc(year(z.h),0)}</small></div></button>`).join('')}</div>
 ${mine?`<div class="console"><b>One-time wealth levy</b><p>Takes 8% of every fortune at home. Popular with voters. The rich will not forget it, and some may leave.</p>${btn('richLevy',lock&&lock!=='x'?lock:'Raise '+D.money(s.levyYield(n))+' · 10 influence',!!lock,'war')}</div>`:''}
 <h3>Companies</h3><div class="chips">${Object.entries(LISTS).filter(([k])=>k!=='mine'||mine).map(([k,l])=>`<button class="chip ${pickList===k?'on':''}" data-a="wallList:${k}">${l}</button>`).join('')}</div>
 <div class="card">${L.map(q=>firmRow(s,n,q)).join('')||'<p class="say">Nothing here yet.</p>'}</div>
 <h3>The tape</h3><div class="card">${T.tape.slice(0,9).map(t=>`<div class="li tape"><i class="${t.u>0?'ok':t.u<0?'bad':''}">${t.u>0?'▲':t.u<0?'▼':'●'}</i><div class="g"><span>${E(t.x)}</span></div><small>${s.date(t.d)}</small></div>`).join('')||'<p class="say">The first trades come in with the next month.</p>'}</div>
 <div class="paths">${btn('tab:econ:biz','Your companies')}${btn('tab:econ:assets','Gold and crypto')}</div></section>`;
};
A.wallList=k=>{pickList=k;D.audio.play('tap');U.panel()};
A.richLevy=()=>{
 const s=U.sim,n=s.me;if(!U.mine()||s.levyLock(n))return;const L=s.street().rich.filter(z=>z.home===n.i);
 U.modalOpen(`<div class="mt">${ic('crown','big')}<span>${s.date()}</span><h2>Tax the billionaires?</h2></div><div class="mc"><p>${E(D.list(L.map(z=>z.nm)))} would pay about ${D.money(s.levyYield(n))} between them.</p><p>Approval goes up. Friendship with each of them drops by 35, business confidence dips, and roughly one in three packs a suitcase.</p></div><div class="mf">${btn('richLevyGo','Send the bill · 10 influence',false,'war')}${btn('mclose','Leave them alone')}</div>`,'#5b4a22');
};
A.richLevyGo=()=>{U.close(true);const v=U.sim.levy();if(v)done('The levy raised '+D.money(v),'coin')};

/* one billionaire */
const tycoon=z=>()=>{
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),v=s.worth(z),rank=s.richList().findIndex(o=>o.z===z)+1;if(!rank)return null;
 const h=s.n(z.home),f=mine?s.favor(z,n.i):0,own=Object.keys(z.own).filter(k=>s.S.board[k]).sort((a,b)=>z.own[b]*s.capOf(b)-z.own[a]*s.capOf(a)),[t,x]=D.tycoonKind[z.k];
 const act=(k,l,d)=>{const w=s.tycoonLock(z,k);return `<div class="act">${btn('rich:'+z.id+':'+k,l,!!w)}<small>${w||d}</small></div>`};
 const sen=(n.sen?.list||[]).filter(x=>x.don===z.id);
 return {pre:face(z,'s'),t:E(z.nm),s:`${U.fl(h)} ${E(h.name)} · ${D.ord(rank)} richest in the world`,b:`<div class="ops accounts"><div class="kp"><div><span>Fortune</span><b>${D.money(v)}</b><small class="${tone(year(z.h))}">${pc(year(z.h),0)} in a year</small></div><div><span>Cash</span><b>${D.money(z.cash)}</b><small>ready to spend</small></div></div>${U.spark(z.h,'#f2c86b')}
 <p><b>${t}.</b> ${x}. Age ${s.age(z)}.</p>
 ${mine?`<div class="console"><div class="accountRow"><span>With you</span><b class="${f>=8?'ok':f<=-8?'bad':''}">${feel(f)}</b></div>${bar(f)}
  ${act('dinner','Invite to dinner · 4 influence','A warmer friendship')}${act('invest','Ask for a factory · 8 influence',Math.round(s.investOdds(z,n)*100)+'% chance · '+D.money(s.investSize(n))+' of their money, jobs for a year and a half')}
  ${z.home===n.i?act('break','Break up a company · 12 influence','Approval up, an enemy for life'):act('move','Bring them home · 15 influence','Confidence and their next investments come along')}
  ${z.don!=null?`<div class="act">${btn('tab:gov:people','Campaign deals')}<small>${E(z.nm.split(' ')[0])} pays for campaigns, and always asks for something back</small></div>`:''}</div>`:''}
 <h3>Companies</h3><div class="card">${own.map(k=>`<button class="li firm" data-a="firm:${k}"><div class="g"><b>${E(s.S.board[k].name)}</b><span>Owns ${Math.round(z.own[k]*100)}%</span></div><div class="r ${tone(s.S.board[k].change||0)}">${D.money(z.own[k]*s.capOf(k))}<small>${pc(s.S.board[k].change||0)}</small></div></button>`).join('')||'<p class="say">Sold everything. For now.</p>'}</div>
 ${sen.length?`<h3>Senators on the payroll</h3><p>${E(D.list(sen.map(x=>x.nm)))}. They lean toward low taxes, cheap labor and open markets.</p><button class="btn" data-a="tab:gov:senate">See the Senate</button>`:''}</div>`};
};
A.tycoon=v=>{const z=id(v);if(z)U.open(tycoon(z))};
A.rich=([v,k])=>{const s=U.sim,z=id(v);if(!U.mine()||!z)return;const w=s.tycoonLock(z,k);if(w)return no(w);const r=s.tycoonAct(z.id,k);if(r)done(r,/said no/.test(r)?'fail':k==='break'?'gavel':'coin')};

/* one company */
const firm=k=>()=>{
 const s=U.sim,n=s.n(U.vn),x=s.S.board?.[k];if(!x)return null;
 const mine=U.mine(),cap=s.capOf(k),h=s.n(x.issuer),b=s.founderOf(k),v=mine?(n.hz.holdings[k]||0)*x.price:0,why=mine?s.listingLock(n,k,true):'',lots=[.1,.5,Math.max(1,Math.round(n.ec.tre*.1*10)/10)].filter((v,i,a)=>a.indexOf(v)===i),fair=s.fairCap(k);
 const owners=s.street().rich.filter(z=>z.own[k]).sort((a,c)=>c.own[k]-a.own[k]);
 return {pre:U.fl(h),t:E(x.name),s:`${E(h.name)} · ${x.chip?'AI chips':x.ai?'Artificial intelligence':D.trades[x.sector]?.s||'Listed company'}`,b:`<div class="ops accounts"><div class="kp"><div><span>Worth</span><b>${D.money(cap)}</b><small class="${tone(x.change||0)}">${pc(x.change||0)} this month</small></div><div><span>Price</span><b>${cap>fair*1.3?'High':cap<fair*.77?'Low':'Fair'}</b><small>against its earnings</small></div></div>
 ${mine?`<div class="console"><div class="accountRow"><span>You own</span><b>${v?D.money(v)+' · '+(s.stakeOf(n,k)*100).toFixed(1)+'%':'Nothing yet'}</b></div><div class="lots">${lots.map(a=>btn('buyFirm:'+k+':'+a,'Buy '+D.money(a),!!why||n.ec.tre<a)).join('')}</div>${why?`<small>${E(why)}</small>`:''}${v?btn('sellFirm:'+k,'Sell everything · '+D.money(v*.995),!s.authorizeTreasury(n)):''}<p>Shares pay about 3% a year into the treasury. A company that closes takes your money with it.</p></div>`:''}
 <h3>Who owns it</h3><div class="card">${owners.map(z=>`<button class="li rich" data-a="tycoon:${z.id}">${face(z)}<div class="g"><b>${E(z.nm)}</b><span>${z===b?'Largest owner':'Holds a stake'}</span></div><div class="r">${Math.round(z.own[k]*100)}%</div></button>`).join('')||`<p class="say">${x.own!=null?'The state holds 51%. The rest is spread over thousands of small investors.':'Thousands of small investors. Nobody has control.'}</p>`}</div></div>`};
};
A.firm=k=>{if(U.sim.S.board?.[k])U.open(firm(k))};
A.buyFirm=([k,v])=>{const s=U.sim;if(U.mine()&&s.buyShares(k,+v))done('Bought '+D.money(+v)+' of '+s.S.board[k].name,'coin');else no('The trade did not go through')};
A.sellFirm=k=>{const s=U.sim;if(U.mine()&&s.tradeListing(s.me,k,false))done('Sold','coin')};

/* ================= your companies ================= */
const winds=v=>v>1.35?['Booming','ok']:v>.85?['Good','ok']:v>.5?['Slow',''] :['Losing money','bad'];
P.econ_biz=()=>{
 const s=U.sim,n=s.n(U.vn),mine=U.mine(),L=n.biz||[],T=s.street();
 if(!mine)return `<section class="ops accounts"><div class="signal">BUSINESS</div><h3>Companies in ${E(n.name)}</h3><div class="card">${s.companies(n.i).map(q=>firmRow(s,n,q)).join('')||'<p class="say">Too small for a listed company.</p>'}</div></section>`;
 const val=D.sum(L.map(b=>s.bizValue(n,b)*b.own)),p=D.sum(L.map(b=>b.p||0)),lock=s.bizLock(n),free=D.trades.map((t,i)=>[t,i]).filter(([,i])=>!L.some(b=>b.t===i));
 const card=b=>{
  const t=D.trades[b.t],w=s.tradeWinds(n,b.t),[say,c]=winds(w),g=s.growLock(b),i=s.ipoLock(b),so=s.sellLock(b),o=so?null:s.bizBuyer(n,b),v=s.bizValue(n,b);
  return `<div class="console bizc"><div class="row"><span class="fabic">${ic('biz')}</span><div class="g"><b>${E(b.nm)}</b><p>${t.s}${b.key?' · on Wall Street':''}</p></div><span class="lvs" aria-label="Size ${b.lv} of 5">${[1,2,3,4,5].map(k=>`<i class="${k<=b.lv?'on':''}"></i>`).join('')}</span></div>
  <div class="accountRow"><span>Business is</span><b class="${c}">${say}</b></div><div class="hzMeter"><i style="width:${C(w/2.1*100,3,100)}%;background:${c==='bad'?'#ff9a78':'#75dbcb'}"></i></div>
  <div class="accountRow"><span>Worth${b.own<1?' · you hold 51%':''}</span><b>${D.money(v)}</b></div><div class="accountRow"><span>Profit last month</span><b class="${tone(b.p||0)}">${D.money(b.p||0)}</b></div><div class="accountRow"><span>Earned so far</span><b>${D.money(b.sum||0)}</b></div>
  <div class="paths">${btn('bizGrow:'+b.id,g&&!/^Needs/.test(g)?g:'Grow · '+D.money(b.v*.6),!!g,'pri')}${btn('bizIpo:'+b.id,b.key?'On Wall Street':i||'Go public · '+D.money(v*.49),!!i)}</div>
  ${btn('bizSell:'+b.id,o?`Sell to ${E(o.z.nm)} · ${D.money(o.v)}`:so,!o)}<small>${t.on}.</small></div>`};
 return `<section class="ops accounts"><div class="signal">BUSINESS</div>
 <div class="console fxhero"><div class="row"><div class="g"><b class="big">${val?D.money(val):'0'}</b><p>${L.length?`in ${L.length} compan${L.length>1?'ies':'y'}`:'No companies yet'}</p></div><div class="g" style="text-align:right"><b class="mid ${tone(p)}">${D.money(p)}</b><p>profit a month</p></div></div>
 <p>Start a company with public money, grow it, then keep the profit, list it on Wall Street, or sell it to a billionaire. Every company also puts people to work.</p></div>
 ${L.map(card).join('')}
 ${free.length&&L.length<5?`<h3>Start a company · ${D.money(s.bizCost(n))}</h3>${lock?`<p class="gold">${lock}</p>`:''}<div class="bc2">${free.map(([t,i])=>{const [say,c]=winds(s.tradeWinds(n,i));return `<button data-a="bizNew:${i}" class="${lock?'off':''}"><b>${t.k}</b><span>${t.s}</span><small>${t.on}</small><em class="${c}">Right now: ${say.toLowerCase()}</em></button>`}).join('')}</div>`:''}
 <h3>Listed companies at home</h3><div class="card">${s.companies(n.i).map(q=>firmRow(s,n,q)).join('')||'<p class="say">Each $160B of economy supports a listed company.</p>'}</div>
 <div class="paths">${btn('tab:econ:wall','Wall Street')}${btn('tab:econ:chips','AI chips')}</div></section>`;
};
const run=f=>v=>{const s=U.sim;if(U.mine())f(s,s.me,+v)};
A.bizNew=run((s,n,t)=>{const w=s.bizLock(n);if(w)return no(w);const b=s.foundBiz(t);if(b)done(b.nm+' is open','build')});
A.bizGrow=run((s,n,i)=>{const b=s.growBiz(i);if(b)done(b.nm+' is hiring','build')});
A.bizIpo=run((s,n,i)=>{const v=s.goPublic(i);if(v)done('Wall Street paid '+D.money(v),'goal')});
A.bizSell=run((s,n,i)=>{const o=s.sellBiz(i);if(o)done(o.z.nm+' paid '+D.money(o.v),'coin')});

/* the campaign money page points to where the money comes from */
const people=P.gov_people;
P.gov_people=()=>{const h=people();return U.mine()?h.replace('<h3>Billionaire pacts</h3>','<h3>Billionaire pacts</h3><button class="btn" data-a="tab:econ:wall">See their companies on Wall Street</button>'):h};
})(globalThis.D);
