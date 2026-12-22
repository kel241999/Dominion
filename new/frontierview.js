/* National AI and the two views of Economy / Budget. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc;
const button=(act,label,lock=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${lock?'disabled':''}>${label}</button>`;
const current=()=>U.sim.n(U.vn);
const money=v=>Math.abs(v)<.0000005?'0':Math.abs(v)<.0005?(v<0?'−':'')+Math.round(Math.abs(v)*1e6)+'k':D.money(v);
const sign=v=>(v>0?'+':'')+money(v);
const pc=v=>(v>0?'+':'')+(100*v).toFixed(2)+'%';
const tone=v=>v>0?'ok':v<0?'bad':'';
const row=(k,v,c='')=>`<div class="accountRow"><span>${k}</span><b class="${c}">${v}</b></div>`;
const stat=(label,val,c='')=>`<div><small>${label}</small><strong class="${c}">${val}</strong></div>`;
function finish(text){
 if(U.modal)U.close(true);
 U.events(U.sim.drain());U.hud();U.panel();U.autosave(1);U.toast(text);
}
function confirmOrder(title,tag,body,action,label){
 U.modalOpen(`<div class="mt"><span>${tag}</span><h2>${E(title)}</h2></div>
  <div class="mc accounts">${body}</div><div class="mf">${button('mclose','Cancel')}${button(action,label,false,'pri')}</div>`,'#124458');
}
U.aiCard=function(n){
 const s=U.sim,online=n.nationalAI,due=n.aiDue,site=n.queue.find(q=>q.k==='compute'),left=due?Math.max(0,due-s.S.day):0;
 if(!U.mine())return '';
 const rank=s.live().sort((a,b)=>b.ec.gdp-a.ec.gdp).indexOf(n)+1;
 const status=n.hz.offline?'Suspended · supply shortage':online?'Operational':due?(left?'Training':'Ready · Awaiting GDP threshold'):site?'Construction':n.compute?'Ready to fund':'Planning';
 const lock=s.aiLock(n),head=s.authorizeTreasury(n);
 const phase=due?1-left/D.programDays:site?1-site.left/site.tot:0;
 return `<section class="ops accounts"><div class="card aiCard">
 <div class="row"><img class="botArt" src="${D.unitURI('walker',n.col,n.col2)}" alt=""><div class="g"><small>${status}</small><b class="headline">National AI</b></div></div>
 ${!online?`<div>${row('Data center',n.compute?'Online':site?Math.ceil(site.left)+' mo left':'$10B · 18 mo')}
 ${row('AI program',due?'Funded':'$50B · 30 mo')}
 ${row('GDP rank · top 4','#'+rank,rank<=4?'ok':'')}
 ${row('OR GDP · $750M minimum',money(n.ec.gdp),n.ec.gdp>=.75?'ok':'')}</div>
 ${site||due?`<progress aria-label="Project progress" max="1" value="${phase}"></progress><small>${Math.floor(phase*100)}% ${due?'trained'+(left?' · '+s.date(due):''):'built'}</small>`:''}
 <p>${due?'Activation requires $750M GDP or a top-four economy. Funding is secure if your rank falls.':'The facility and project stay classified unless discovered. The separate AI research track develops equipment.'}</p>`:''}
 <p>${s.projectGap(n,true)||'Scientific teams and supplies ready'}</p>${button('tab:econ:resources','Manage teams & reserves')}
 <div class="perks">${row('Research and specialization','+50%')+row('CIA mission time','60 to 30 days')+row('Intel updates','2× speed')+row('Education','+30 pts · max 100')+row('Army unlock','Combat robots')}</div>
 <small>${online?'Running cost':'Once online'} · 0.12% of GDP per year · ${money(D.aiUpkeep(n))}/mo today</small>
 ${online?button('robotArmy','View Army formations',false,'pri'):!head?'<p>Only the head of government can fund this program.</p>':!n.compute?button('tab:econ:build',site?'View construction':'View data center in Build'):!due?button('aiReview',lock||'Fund National AI · $50B',!!lock,'pri'):''}
 </div></section>`;
};
A.aiReview=()=>{
 const s=U.sim,n=current();
 if(!s.authorizeTreasury(n)||s.aiLock(n))return;
 confirmOrder('Fund National AI?','STRATEGIC COMMAND',
 row('Program cost','$50B')+row('Cash after funding',money(n.ec.tre-D.aiCost))+row('Training ends',s.date(s.S.day+D.programDays))+
 '<p>Funding is paid up front. The program activates once training is complete and GDP qualifies. Benefits are permanent after activation.</p>','aiFund','Fund AI');
};
A.aiFund=()=>{
 const s=U.sim,n=current();
 if(s.authorizeTreasury(n)&&s.fundAI(n))finish('National AI funded · '+s.date(n.aiDue));
};
let owner,view='budget',selected,size=.5,period=12;
function reset(n){
 if(owner===n)return;
 owner=n;selected=n.i;size=.5;period=12;view='budget';
}
U.resetBudget=()=>{view='budget'};
A.booksPage=v=>{view=v;U.panel(true)};
A.openIndex=id=>{reset(current());selected=+id;view='stocks';U.go('econ','budget')};
A.indexPeriod=p=>{period=+p;U.panel()};
A.issueSize=v=>{size=+v;U.panel()};
function bondPanel(s,n){
 const e=n.ec,borrow=s.bondQuote(n,size),repay=s.bondQuote(n,-size);
 const option=(q,d)=>button('bondReview:'+d,`${d>0?'Borrow':'Repay'} ${money(q.amount)}<span>${q.reason||(d>0?'+':'−')+money(q.interest)+' interest/mo'}</span>`,!!q.reason);
 return `<h3>Government bonds</h3><div class="card bookBlock">
 ${row('Debt outstanding',money(e.debt))}${row('Debt to GDP',(100*e.debt/e.gdp).toFixed(1)+'%',e.debt>.75*e.gdp?'bad':'')}
 ${row('Annual interest rate',(100*D.bondRate(e)).toFixed(2)+'%')}
 ${row('Monthly interest now',money(D.bondInterest(e)))}
 ${s.authorizeTreasury(n)?`<div class="seg">${[.25,.5,1].map((v,i)=>`<button data-a="issueSize:${v}" aria-pressed="${v===size}">${['Small','Medium','Large'][i]}</button>`).join('')}</div>
 <div class="paths">${option(borrow,size)}${option(repay,-size)}</div>
 <small>Repayment stops at the cash floor. New bond issues stop at 210% of GDP. Interest changes with rates.</small>`:'<p>The head of government manages the debt.</p>'}
 </div>`;
}
A.bondReview=v=>{
 const s=U.sim,n=current(),d=+v,q=s.bondQuote(n,d),e=n.ec;
 if(!s.authorizeTreasury(n)||!q||q.reason)return;
 const delta=Math.sign(d)*q.amount;
 confirmOrder((d>0?'Borrow ':'Repay ')+money(q.amount)+'?','GOVERNMENT BONDS',
 row('Cash after order',money(e.tre+delta))+row('Debt after order',money(e.debt+delta))+
 row('Interest per month',money(D.bondInterest(e)+q.interest*Math.sign(d)))+
 row('Change in monthly cost',sign(q.interest*Math.sign(d)),tone(-d)),'bondPlace:'+d,d>0?'Borrow':'Repay');
};
A.bondPlace=v=>{
 const s=U.sim;if(s.bondOrder(current(),+v))finish(+v>0?'Bonds issued':'Debt repaid');
};
function ledger(title,z){
 if(!z)return '';
 return `<details class="card receipts"><summary>${title} <b class="${tone(z.closed-z.opened)}">${sign(z.closed-z.opened)}</b></summary>
 ${row('Starting cash',money(z.opened))}${Object.entries(z.rows).filter(([,v])=>Math.abs(v)>1e-7).map(([k,v])=>row(k,sign(v),tone(v))).join('')}
 ${row('Closing cash',money(z.closed))}</details>`;
}
function budget(s,n){
 const e=n.ec,x=s.exchangeIndex(n),rw=s.runway(n),net=rw.net,ob=e.ob||{},ib=e.ib||{},orders=e.oq||{},income=e.iq||{},h=U.gapWhy(n);
 const name=k=>U.bookNames[k]||U.incomeNames?.[k]||k;
 /* running costs, one-time orders and one-time income are kept apart, so a key used by two of them never hides the other */
 const xb=e.xb||{},paid=D.sum(Object.values(ob)),got=D.sum(Object.values(ib));
 const max=Math.max(.001,...Object.values(e.rb),...Object.values(xb),...Object.values(ob),...Object.values(ib));
 const lines=(obj,col)=>Object.entries(obj).filter(([k,v])=>v>.0000005||(k==="Market tax adjustment"&&v<0)).sort((a,b)=>b[1]-a[1]).map(([k,v])=>
 `<div class="bookLine">${row(E(name(k)),v<0?sign(v):money(v),v<0?tone(v):"")}<i style="width:${Math.min(100,Math.abs(v)/max*100)}%;background:var(--${v<0?"bad":col})"></i></div>`).join('');
 const limited=e.ban>s.S.day||e.debt>2.1*e.gdp;
 const run=rw.ok?'Monthly income covers regular spending.':(rw.mo<1?'Under one month':rw.mo>120?'Over ten years':rw.mo.toFixed(1)+' months')+' until the treasury reaches its cash floor.';
 const funding=limited?'Lending is suspended. Automatic shortfalls are covered by printing money.':!rw.ok?'Automatic borrowing then covers the gap. Estimated debt in a year is '+Math.round(rw.yr*100)+'% of GDP.':'';
 const last=e.lastCash,actual=e.rev-e.exp-paid+got;
 return `<div class="card bookBlock budgetHero">
 <div class="accountPair">${stat('Treasury',money(e.tre))}${stat('Monthly trend',sign(net),tone(net))}</div>
 <p>${run} ${funding}</p>
 ${row('Automatic funding floor',money(D.cashFloor(e)))}
 ${e.bor?row(e.bor>0?'Last automatic loan':'Money printed last month',money(Math.abs(e.bor)),'bad'):''}
 <small>Trend includes the finance minister’s effect, interest, expected dividends and average recruiting and construction. Stock trades and bond principal are separate.</small></div>
 <button class="card marketTease" data-a="openIndex:${n.i}"><span><small>Stock markets</small><b>${E(n.name)} · ${x.price.toFixed(1)}</b></span>${chart(x.h.slice(-13),true)}<b class="${tone(x.move)}">${pc(x.move)}</b></button>
 ${Object.values(orders).some(v=>v>0)?`<div class="card bookBlock"><b>Paid since last close</b>${Object.entries(orders).filter(([,v])=>v>0).map(([k,v])=>row(E(name(k)),money(v))).join('')}</div>`:''}
 ${Object.values(income).some(v=>v>0)?`<div class="card bookBlock"><b>Received since last close</b>${Object.entries(income).filter(([,v])=>v>0).map(([k,v])=>row(E(name(k)),money(v),'ok')).join('')}</div>`:''}
 ${ledger('Cash change this month',s.cashLedger(n))}${ledger('Last month',last)}
 ${bondPanel(s,n)}
 <h3>${last?'Last monthly budget':s.S.day>=30?'Latest budget':'Opening budget'} · ${E(n.cur)}</h3>
 <div class="card bookBlock">${row('Taxes and fees',money(e.rev),'ok')+row('Running costs',money(e.exp))+row('One-time spending',money(paid))+(got>.0000005?row('One-time income',money(got),'ok'):'')+row('Budget balance',sign(actual),tone(actual))}
 <small>Excludes the finance minister, stock trades, automatic loans and debt principal. Those are in the cash change above.</small></div>
 ${h&&h.top.length&&net<0?`<div class="card bookBlock"><b>What widened the gap</b><small>Change over ${h.mo} months, adjusted for GDP growth</small>${h.top.map(([k,v,r])=>row(E(k)+(r>0?' up':' down'),money(v),'bad')).join('')}</div>`:''}
 <h3>Taxes and fees · ${money(e.rev)}</h3><div class="card">${lines(e.rb,'ok')}</div>
 ${got>.0000005?`<h3>One-time income · ${money(got)}</h3><div class="card">${lines(ib,'ok')}</div>`:''}
 <h3>Running costs · ${money(e.exp)}</h3><div class="card">${lines(xb,'war')}</div>
 ${paid>.0000005?`<h3>One-time spending · ${money(paid)}</h3><div class="card">${lines(ob,'gold')}</div>`:''}
 ${U.mine()?'<div class="paths">'+button('tab:gov:laws','Tax and spending laws')+button('tab:mil:force','Military budget')+'</div>':''}`;
}
function chart(history,mini=false){
 const w=mini?88:300,h=mini?34:96,a=history.length>1?history:[history[0],history[0]];
 const low=Math.min(...a),high=Math.max(...a),ink=a.at(-1)>=a[0]?'#79e7c6':'#ff9987';
 const y=v=>low===high?h/2:6+(high-v)/(high-low)*(h-12);
 const points=a.map((v,i)=>(3+(w-6)*i/(a.length-1)).toFixed(2)+','+y(v).toFixed(2)).join(' ');
 return `<svg class="prices" viewBox="0 0 ${w} ${h}" role="img" aria-label="${history.length-1} months, ${a[0].toFixed(1)} to ${a.at(-1).toFixed(1)}">
 ${mini?'':[.2,.5,.8].map(f=>`<path stroke="#aac9e127" stroke-dasharray="3 4" d="M0 ${h*f}h${w}"/>`).join('')}
 <polygon fill="${ink}" opacity=".10" points="3,${h} ${points} ${w-3},${h}"/>
 <polyline fill="none" stroke="${ink}" stroke-width="${mini?1.7:2.4}" stroke-linejoin="round" points="${points}"/>
 <circle cx="${w-3}" cy="${y(a.at(-1))}" r="3" fill="${ink}"/></svg>`;
}
/* Companies on the selected exchange: its own, then allies' that share its currency. */
function companies(s,n,b){
 const {home,cross}=s.exchangeListings(b),board=s.S.board||{};
 const coin=s.coinName(b);
 if(!home.length&&!cross.length)return `<h3>Listed companies</h3><div class="card bookBlock"><small>No large companies list here yet. Each $160B of GDP supports one more. A data center adds an AI company.</small></div>`;
 const line=(k,cross)=>{
  const x=board[k],c=x.change||0,qty=n.hz?.holdings[k]||0,v=qty*x.price,issuer=s.n(x.issuer),buy=s.listingLock(n,k,true);
  const where=cross?'Cross-listed from '+E(issuer.name)+' · shared '+E(coin):s.venues(k).length>1?'Also trades in '+s.venues(k).filter(i=>i!==b.i).map(i=>E(s.n(i).name)).join(', '):'Home listing';
  return `<div class="listing"><div class="accountRow"><span><b>${E(x.name)}</b>${x.ai?' <em class="aiTag">AI</em>':''}<br><small>${where}</small></span><b>${x.price.toFixed(2)}</b></div>
  ${row('1 mo',pc(c),tone(c))}${v?row('Treasury holds',money(v)):''}
  ${s.authorizeTreasury(n)?`<div class="tradeKeys">${button('listBuy:'+k,'Buy<span>$100M</span>',!!buy)}${qty?button('listSell:'+k,'Sell all<span>'+money(v)+'</span>'):''}</div>${buy&&buy!=='Needs $100M'?`<small>${buy}</small>`:''}`:''}</div>`;
 };
 return `<h3>Listed companies · ${home.length+cross.length}</h3><div class="card bookBlock">
 ${home.map(k=>line(k,false)).join('')}${cross.map(k=>line(k,true)).join('')}
 <small>Big companies list on their home market. Allies that share the ${E(coin)} list each other's companies too. Their moves feed the index.</small></div>`;
}
A.listBuy=k=>{const s=U.sim,x=s.S.board?.[k];if(x&&s.tradeListing(current(),k,true))finish('Bought $100M of '+x.name)};
A.listSell=k=>{const s=U.sim,x=s.S.board?.[k];if(x&&s.tradeListing(current(),k,false))finish('Sold '+x.name)};
function stocks(s,n){
 const p=s.portfolio(n),e=n.ec,b=s.n(selected)?.alive?s.n(selected):n,x=s.exchangeIndex(b),h=x.h.slice(-period-1);
 const position=p.positions.find(q=>q.b===b),gain=position?position.v-position.basis:0;
 const candidates=s.live().map(z=>[z,s.exchangeIndex(z)]).sort((a,b)=>b[1].move-a[1].move);
 const order=pct=>{
  const q=s.shareQuote(n,b,pct);
  return button('shareReview:'+b.i+':'+pct,`${Math.abs(pct)}%<span>${money(q.v)}</span>`,!!q.reason);
 };
 const locked=s.shareQuote(n,b,25).reason,nav=p.value-p.cost,range=h.at(-1)/h[0]-1;
 const selector=z=>`<button class="quoteRow" data-a="openIndex:${z.i}" aria-pressed="${z===b}">${U.fl(z)}<span>${E(z.name)}${z===n?' · Home':''}</span>`;
 return `<div class="card bookBlock marketHero">
 <div class="row">${U.fl(b)}<b class="headline">${E(b.name)} index</b></div>
 <div class="ticker"><strong>${x.price.toFixed(2)}</strong><span class="${tone(x.move)}">${pc(x.move)} · 1 mo</span></div>
 ${chart(h)}
 ${row('Next monthly tax adjustment · '+E(b.name),sign(D.marketRevenue(b)),tone(D.marketRevenue(b)))}
 <small>Market swings affect local tax receipts. Investors also earn dividends and realize gains or losses when they sell.</small>
 <div class="accountRow"><small>${h.length>1?h.length-1+' mo · '+pc(range):'Opening price · First close next month'}</small><small>Yield ${(100*x.yield).toFixed(1)}% / yr</small></div>
 <div class="seg">${[6,12,24].map(m=>`<button data-a="indexPeriod:${m}" aria-pressed="${period===m}">${m===6?'6 mo':m/12+' yr'}</button>`).join('')}</div>
 ${x.why.length?`<div><small>Largest moves this month</small>${x.why.map(([k,v])=>row(k,pc(v),tone(v))).join('')}</div>`:'<p>Growth, confidence, rates and wars move this market. Crashes and defaults can cause heavy losses.</p>'}
 </div>
 <div class="card bookBlock">
 <div class="accountPair">${stat('Cash',money(e.tre))}${stat('Held here',money(position?.v||0))}</div>
 ${position?row('Open gain / loss',sign(gain),tone(gain)):''}
 ${s.authorizeTreasury(n)?`<b>Buy · % of cash above the floor</b>${locked?`<small>${locked}</small>`:`<div class="tradeKeys">${[5,10,25].map(order).join('')}</div>`}
 ${position?`<b>Sell · % of this holding</b><div class="tradeKeys sell">${[-25,-50,-100].map(order).join('')}</div>`:''}`:'<small>Only the head of government can trade.</small>'}
 <small>Prices settle monthly. Dividends start after a full month of ownership. Shares lose all value if the nation falls.</small>
 </div>
 ${companies(s,n,b)}
 <h3>Treasury portfolio</h3><div class="card bookBlock">
 ${row('Market value',money(p.value))}${row('Cost of open positions',money(p.cost))}
 ${row('Unrealized gain / loss',sign(nav),tone(nav))}${row('Realized gain / loss',sign(p.realized),tone(p.realized))}
 ${row('Dividends received',money(p.paid),'ok')}${row('Next payout estimate',money(p.dividend))}
 ${p.positions.map(({b:z,v,basis})=>selector(z)+`<b>${money(v)}</b><b class="${tone(v-basis)}">${pc(v/basis-1)}</b></button>`).join('')}
 </div>
 <h3>World exchanges · ${candidates.length}</h3>
 <div class="card bookBlock"><small>Select an index · Price and monthly change</small>
 ${candidates.map(([z,q])=>selector(z)+`<b>${q.price.toFixed(1)}</b><b class="${tone(q.move)}">${pc(q.move)}</b></button>`).join('')}</div>`;
}
A.shareReview=([id,v])=>{
 const s=U.sim,n=current(),b=s.n(+id),q=s.shareQuote(n,b,+v);
 if(!s.authorizeTreasury(n)||!q||q.reason)return;
 const buy=+v>0,p=s.portfolio(n),delta=buy?q.v:-q.v;
 confirmOrder((buy?'Buy ':'Sell ')+b.name+' shares?', 'TREASURY ORDER',
 row('Index price',q.price.toFixed(2))+row(buy?'Purchase':'Proceeds',money(q.v))+row('Cash after trade',money(n.ec.tre-delta))+
 row('Portfolio after trade',money(Math.max(0,p.value+delta)))+
 (buy?'<p>Prices can fall. Your cash floor is protected.</p>':row('Realized gain / loss',sign(q.v-n.equities.lots[b.i].basis*Math.abs(+v)/100))),
 'sharePlace:'+id+':'+v,buy?'Buy shares':'Sell shares');
};
A.sharePlace=([id,v])=>{
 const s=U.sim;if(s.tradeShares(current(),s.n(+id),+v))finish(+v>0?'Shares purchased':'Sale credited to treasury');
};
U.PN.econ_budget=()=>{
 const s=U.sim,n=current();reset(n);
 return `<section class="ops accounts"><div class="seg">
 <button data-a="booksPage:budget" aria-pressed="${view==='budget'}">Budget</button>
 <button data-a="booksPage:stocks" aria-pressed="${view==='stocks'}">Stock markets</button></div>
 ${view==='stocks'?button('tab:econ:assets','Companies, commodities & crypto','', 'pri')+stocks(s,n):budget(s,n)}</section>`;
};
})(globalThis.D);
