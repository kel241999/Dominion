/* ==== econ.js ==== */
/* econ: production, world market, budgets, jobs, prices, people, weather, research */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype,CK=['f','n','m','g'],VAL={f:2.5,n:3,m:3.4,g:6};
D.VAL=VAL;
M.weather=function(){const S=this.S;for(const r of S.R){r.wx+=(1-r.wx)*.16;if(r.wx>.985)r.wx=1;r.dev=Math.max(0,r.dev-.011-(r.inf>5?.003:0)-(this.atWar(r.owner)?-.005:.003))}
  let p=0;for(const n of S.N)p+=n.pol*n.ec.gdp;p/=D.sum(S.N.map(n=>n.ec.gdp))||1;S.clim.heat=C(S.clim.heat+(p-1.75)*.0016+(S.clim.mood||0)*.004,-.6,1.6)};
M.q=function(n,r){return(r.fallout>this.S.day?.55:1)*(1-.75*r.dev)*(.74+.05*r.inf)*(1-.4*r.unr)*(1+.035*n.tech.ind)*(r.ctrl===r.owner?1:.4)};
/* ---- the world market: who makes what, who sells to whom ---- */
M.access=function(a,b){const p=this.P(a,b);if(this.war(a,b)||p.sa)return 0;let v=.34+(p.tr?.5:0)+(p.al?.12:0)+C(this.O(a,b)*.0025,-.2,.15);const n=this.n(a);return C(v*(1-D.lvl(D.LAWS.trade.rate,this.L(n,'trade'))*1.1),0,1)};
M.market=function(dry){
  const S=this.S,k=S.k,N=S.N;
  for(const n of N){n.ec.prod={f:0,n:0,m:0,g:0};n.ec.need={f:0,n:0,m:0,g:0};n._f=0;n._p=0}
  for(const r of S.R){const n=N[r.ctrl],q=this.q(n,r),p=n.ec.prod;p.f+=r.farm*q*r.wx*k.f;p.n+=r.nrg*q*k.n;p.m+=r.mine*q*k.m;p.g+=r.fac*q*(.35+.4*n.ec.sat.n+.25*n.ec.sat.m)*k.g;n._f+=r.fac*(1-r.dev);n._p+=r.pop}
  for(const n of N){const e=n.ec,w=e.gdp?C(e.gdp/Math.max(1,n._p)/21,.3,3):n.rich,g=this.L(n,'green');
    if(n.reactor)e.prod.n+=1.25*k.n;
    e.need.f=n._p*(.9+.1*w);e.need.n=n._p*.45*Math.sqrt(w)+n._f*1.1*(1-.045*(g-2));e.need.m=n._f*.75+n.mil.plants*.8+n.queue.length*.35;e.need.g=n._p*.5*Math.pow(w,.92)*C(e.D,.7,1.15)}
  if(dry)return;
  const F=N.map(()=>N.map(()=>0));
  for(const c of CK){
    const sur=N.map(n=>Math.max(0,n.ec.prod[c]-n.ec.need[c])),def=N.map(n=>Math.max(0,n.ec.need[c]-n.ec.prod[c])),s0=sur.slice(),got=N.map(()=>0),sold=N.map(()=>0),used=N.map(()=>N.map(()=>0));
    for(let it=0;it<3;it++){const claim=N.map(()=>N.map(()=>0)),tot=N.map(()=>0);
      for(let i=0;i<S.N.length;i++){if(def[i]<1e-6)continue;let w=0;const av=N.map((_,j)=>{if(i===j||sur[j]<=0)return 0;const a=this.access(i,j);const v=Math.max(0,Math.min(sur[j],s0[j]*a-used[i][j]));w+=v;return v});if(w<=0)continue;for(let j=0;j<S.N.length;j++){const v=Math.min(av[j],def[i]*av[j]/w);claim[i][j]=v;tot[j]+=v}}
      for(let i=0;i<S.N.length;i++)for(let j=0;j<S.N.length;j++){let v=claim[i][j];if(!v)continue;if(tot[j]>sur[j])v*=sur[j]/tot[j];got[i]+=v;def[i]-=v;used[i][j]+=v;sold[j]+=v;F[i][j]+=v*VAL[c]*S.px[c]}
      for(let j=0;j<S.N.length;j++)sur[j]=s0[j]-sold[j]}
    let P=0,Q=0;
    N.forEach((n,i)=>{const e=n.ec;e.imp[c]=got[i];e.exv[c]=sold[i];P+=e.prod[c];Q+=e.need[c];let have=e.prod[c]-sold[i]+got[i],need=e.need[c];
      if(e.st[c]!==undefined){const mon=need/12||1e-6;if(have<need){const t=Math.min(e.st[c]*mon,(need-have)/12);e.st[c]-=t/mon;have+=t*12}else e.st[c]=Math.min(c==='f'?5:3,e.st[c]+(have-need)/12/mon*.5)}
      const t=C(have/Math.max(1e-6,need),0,1);e.sat[c]+=(t-e.sat[c])*.5});
    S.px[c]+=(C(Math.pow(Q/Math.max(1e-6,P),2.1),.6,2.7)-S.px[c])*.18;
  }
  /* everyday two-way trade between open economies */
  for(let i=0;i<S.N.length;i++)for(let j=i+1;j<S.N.length;j++){if(!N[i].alive||!N[j].alive)continue;const a=Math.min(this.access(i,j),this.access(j,i)),v=.034*Math.sqrt(Math.max(0,N[i].ec.gdp)*Math.max(0,N[j].ec.gdp))*a*a;F[i][j]+=v;F[j][i]+=v}
  S.flow=F;
};
/* ---- the state's books for one month. L gives a law's level, so the same sums price a law before it passes ---- */
M.books=function(n,L){const S=this.S,e=n.ec,i=n.i,G=e.gdp/12,tr=D.lvl(D.LAWS.tax.rate,L('tax')),cr=D.lvl(D.LAWS.corp.rate,L('corp')),tf=D.lvl(D.LAWS.trade.rate,L('trade'));
  const rb={'Income tax':tr*.4*G*(1-n.corr*.18)*(1-.9*Math.max(0,tr-.28)),'Corporate tax':cr*.26*G*C(.6+e.conf*.8,.5,1.2)*(1-1.2*Math.max(0,cr-.25)),'Sales and fees':.052*G,'Tariffs':tf*(e.I||0)/12};
  const xb={};for(const k of['health','edu','housing','welfare','surv','green'])xb[k]=D.lvl(D.LAWS[k].cost,L(k))/100*G;
  xb.welfare+=e.un*(.02+.035*L('welfare'))/100*G;xb.admin=(3.2+.34*(L('health')+L('edu')+L('housing')+L('welfare'))+D.lvl(D.LAWS.immig.cost,L('immig'))*.8+D.lvl(D.LAWS.fdi.cost,L('fdi'))+D.lvl(D.LAWS.emerg.cost,L('emerg')))/100*G;xb.roads=1.2/100*G;xb.mil=n.mil.bud/100*G;
  /* conscription was priced on the law screen but never charged */
  xb.draft=D.lvl(D.LAWS.draft.cost,L('draft'))/100*G;
  xb.debt=D.bondInterest(e);
  if(n.nationalAI)xb.aiOps=D.aiUpkeep(n);
  if(n.equities)rb['Stock dividends']=this.portfolio(n).dividend;
  xb.lab=n.tech.lab*.12/100*G;
  const occ=D.sum(S.R.filter(r=>r.ctrl===i&&r.owner!==i).map(r=>r.pop));if(occ)xb.occup=occ*.05;
  return{rb,xb}};
/* what one law change does to the monthly books once it has fully landed. Positive is better for the treasury */
M.lawBooks=function(n,k,t){const now=x=>n.laws[x].e,then=x=>x===k?t:n.laws[x].e,a=this.books(n,now),b=this.books(n,then),sum=o=>D.sum(Object.values(o));return(sum(b.rb)-sum(a.rb))-(sum(b.xb)-sum(a.xb))};
/* money flowing out each month, everything counted: running costs, recruits and building sites */
M.flow=function(n){const e=n.ec;const interestChange=D.bondInterest(e)-(e.xb?.debt??D.bondInterest(e));
  const aiChange=(n.nationalAI?D.aiUpkeep(n):0)-(e.xb?.aiOps||0);
  const divChange=(n.equities?this.portfolio(n).dividend:0)-(e.rb?.['Stock dividends']||0);
  return e.rev-e.exp-(e.oa||0)+(e.cabinetCash||0)-interestChange-aiChange+divChange};
/* how long the cash lasts, and where borrowing takes the debt */
M.runway=function(n){const e=n.ec,G=e.gdp/12,net=this.flow(n),floor=D.cashFloor(e);if(net>=0)return{ok:1,net};const d=-net,cash=Math.max(0,e.tre-floor),mo=cash/d,yr=(e.debt+Math.max(0,12-mo)*d)/Math.max(1,e.gdp);const t75=e.debt/e.gdp<.75?Math.max(0,(e.gdp*.75-e.debt)/d+mo):0;return{ok:0,net,mo,yr,t75}};
M.econ=function(n,init){
  const S=this.S,e=n.ec,L=k=>n.laws[k].e,i=n.i,pop=this.pop(i),K=this.cap_(i),w=C(e.gdp/pop/21,.3,3),war=this.atWar(i);
  const tr=D.lvl(D.LAWS.tax.rate,L('tax')),cr=D.lvl(D.LAWS.corp.rate,L('corp')),tf=D.lvl(D.LAWS.trade.rate,L('trade'));
  for(const k of D.LAWK){const l=n.laws[k];if(l.e!==l.l)l.e=Math.abs(l.l-l.e)<.02?l.l:l.e+C(l.l-l.e,-1/D.LAWS[k].delay,1/D.LAWS[k].delay)}
  let X=0,I=0;for(let j=0;j<S.N.length;j++){I+=S.flow[i]?S.flow[i][j]:0;X+=S.flow[j]?S.flow[j][i]:0}
  e.X=X;e.I=I;e.bal=X-I;
  const troops=D.sum(S.armies.filter(a=>a.n===i).flatMap(a=>a.u.map(u=>D.UNIT[u.t].man)))/1000;
  const lab=Math.max(.1,pop*.5*(1-.007*L('draft'))-troops*3);
  e.sf=C(1-.36*(1-e.sat.n)-.2*(1-e.sat.m)-.24*(1-e.sat.f),.35,1);
  const pot=e.tfp*Math.pow(K,.35)*Math.pow(lab,.65)*(.88+.24*n.stab/100);
  const pot0=pot/(.88+.24*.62);
  const def=e.gdp?(e.exp-e.rev)*12/e.gdp:0,rr=D.loanRate(e)-e.inf;
  const cf=C(.52+(5.6-e.un)*.028+C(e.grow,-8,6)*.02-Math.max(0,Math.abs(e.inf-2.2)-1.2)*.022-(war?.07:0)-n.wear*.0012+(n.stab-58)*.004+this.mget(n,'conf'),.06,.95);
  e.conf+=(cf-e.conf)*.18;
  e.shock*=.925;e.bub=Math.max(0,(e.bub||0)*.975+Math.max(0,e.D-1.018)*(1.1+.12*Math.max(0,L('fdi')-2)));
  const Dt=C(1+.17*(e.conf-.52)+.75*C(def-.015,-.08,.1)-1*(rr-1.4)/100+C(.3*(X-I)/Math.max(1,e.gdp),-.03,.03)+C(.12*Math.min(X,I)/Math.max(1,e.gdp),0,.015)-e.shock+.007*(L('wage')-2)+.09*(.26-tr)+(war&&L('emerg')>1?.015:0)+this.mget(n,'dem'),.72,1.12);
  e.D+=(Dt-e.D)*.16;
  const g1=pot*e.sf*(.42+.58*Math.min(e.D,1.07));
  e.gdp=init&&!e.h0?pot0*(.42+.58):e.gdp+(g1-e.gdp)*.35;if(init)e.h0=1;
  const h=n.h.gdp;e.grow=h.length>=12?(e.gdp/h[h.length-12]-1)*100:h.length>3?(Math.pow(e.gdp/h[0],12/h.length)-1)*100:1.8;
  /* income per person. The head count moves at the pace output does, so new land does not read as a pay rise or a pay cut */
  e.pl=e.pl?e.pl+(pop-e.pl)*(init?1:.35):pop;{const hp=n.h.pc;e.pcg=hp&&hp.length>=12?(e.gdp/e.pl/hp[hp.length-12]-1)*100:e.grow-.6}
  /* jobs */
  const us=5.1+Math.max(0,L('wage')-1.7-.35*(w-1)-.08*n.tech.ind)*.7+L('welfare')*.2-(n.edu-2)*.35+Math.max(0,L('immig')-2)*.4-L('draft')*.35+Math.max(0,L('green')-2)*.35-(L('fdi')-2)*.22+Math.max(0,cr-.25)*5;
  const ut=C(us+58*(1-e.D)+19*(1-e.sf)+this.mget(n,'un'),1.3,42);
  e.un+=(ut-e.un)*.11;
  /* prices */
  const wl=(L('wage')-(e.wl??L('wage')));e.wl=(e.wl??L('wage'))+wl*.1;
  const it=C(2.9+52*Math.max(0,e.D-1)-11*Math.max(0,1-e.D)+6*(S.px.f-1)*(1+(1-e.sat.f)*4)+7*(S.px.n-1)+1.6*(S.px.m-1)+9*(1-e.sat.f)+7*(1-e.sat.n)+Math.max(0,us-1.4-e.un)*.7+wl*1.6+tf*6+e.print*1+this.mget(n,'inf'),-1.5,60);
  e.inf+=(it-e.inf)*.13;
  const dr=e.debt/Math.max(1,e.gdp);e.risk=Math.max(0,dr-.75)*3.6+Math.max(0,50-n.stab)*.04+(e.ban>S.day?6:0);
  if(!this.isMe(i)||this.S.me.office!=='head'){delete e.policy;delete e.reserve}
  e.rate+=(D.policyRate(e)+e.risk-e.rate)*.18;
  /* capital grows where it is welcome */
  const stab=(n.stab-55)/50;
  const gi=.0017+.0042*(e.conf-.5)*2+.0014*(L('fdi')-2)*C(1.35-.35*w,.5,1.3)-.02*(cr-.22)*C(1.25-.25*w,.6,1.2)-.0005*Math.max(0,rr-2)+.0011*stab-.00035*Math.max(0,L('green')-2)-.011*(1-e.sat.n)-.005*(1-e.sat.m)+.0004*(2-L('trade'))*(X+I>0?C((X+I)/e.gdp*4,0,1):0)+.0028*C(S.px.g-1,-.4,.8)+.00045*(L('trade')-2)*C((pop-45)/22,-1,1);/* big home markets can live behind walls, small ones cannot */
  for(const r of S.R)if(r.ctrl===i){const f=(1-r.dev)*(1-r.unr);r.fac=Math.max(.02,r.fac*(1+gi*f+(gi>0?.0011*(r.inf-5)/4:0)));const gap=.5+.3*L('fdi');/* open markets fill shortages faster */r.farm*=1.0002+.0042*(S.px.f-1)+.005*(1-e.sat.f)*gap;r.mine*=1-.0001+.0042*(S.px.m-1)+.012*(1-e.sat.m)*gap;r.nrg*=1+.0005+(.003*(S.px.n-1)+.010*(1-e.sat.n)*gap)*(L('green')>2.5?.7:1);r.inf=C(r.inf-.0016+(e.gdp/pop>26?.0009:0),1,10)}
  e.tfp*=1+.00042+(.00008+.0001*w)*(n.edu-2)-.0026*(tr-.26)*(1.25-.25*w)-.00012*(L('corp')-2)+.00009*n.tech.ind+.00012*(2-L('trade'))-.00045*(n.corr-.3)+.0005*C(1.15-w,-.4,.8)+(L('lib')-2)*.00005;
  e.inv=gi;
  /* stocks that move slowly */
  const eduTarget=L('edu')+this.mget(n,'edu');
  n.edu+=((n.nationalAI?Math.min(4.5,eduTarget+1.35):eduTarget)-n.edu)*.022;n.hea+=(L('health')-n.hea)*.05;n.hou+=(C(.9+.62*L('housing')+(e.conf-.5)*.8-(L('housing')>1.5&&L('housing')<2.5?.12:0)-Math.max(0,L('immig')-2.4)*.35+this.mget(n,'hou'),0,4.4)-n.hou)*.035;
  const fp=D.sum(S.R.filter(r=>r.ctrl===i).map(r=>r.fac))/pop;
  n.pol+=(C((.55+1.9*fp)*(1.36-.2*L('green'))+this.mget(n,'pol'),.1,4)-n.pol)*.03;
  const ua=D.sum(S.R.filter(r=>r.ctrl===i).map(r=>r.unr*r.pop))/pop;
  n.unr=ua;n.safe+=(C(62-1.1*(e.un-5)+4*(L('surv')-2)+2.5*(n.hou-2)-30*ua+(n.stab-58)*.2-(war&&S.R.some(r=>r.owner===i&&r.ctrl!==i)?18:0)-12*(n.corr-.3),5,96)-n.safe)*.1;
  n.corr=C(n.corr+((.34-.075*(L('lib')-2)+(D.GOV[n.gov].demo?0:.16)+(L('emerg')>2?.06:0)+this.mget(n,'corr'))-n.corr)*.022,.02,.95);
  /* the books */
  const G=e.gdp/12,bk=this.books(n,L);const rb=bk.rb,xb=bk.xb;
  e.rb=rb;e.xb=xb;e.rev=D.sum(Object.values(rb));e.exp=D.sum(Object.values(xb));
  if(!init){
    if(n.equities)n.equities.paid+=rb['Stock dividends'];
    e.tre+=e.rev-e.exp;e.print=(e.print||0)*.85;
    /* money paid straight from the treasury this month: recruits and building sites */
    e.ob=e.oq||{};e.oq={};const orders=D.sum(Object.values(e.ob));
    // Only regular recruitment and construction belong in the spending trend.
    const regular=(e.ob.rec||0)+(e.ob.bld||0);
    e.oa=(e.oa??0)*.6+regular*.4;e.bor=0;e.autoPaid=0;
    const min=D.cashFloor(e);
    if(e.tre<min){const b=min-e.tre+G*.04;if(e.ban>S.day||dr>2.1){e.print=Math.min(14,(e.print||0)+b/G*9);e.tre+=b;e.bor=-b}else{e.debt+=b;e.tre+=b;e.bor=b}}
    /* a year of the books, kept small, to say what moved */
    (e.bh=e.bh||[]).push({g:+G.toFixed(3),r:+e.rev.toFixed(3),x:Object.fromEntries(Object.entries(xb).map(([k,v])=>[k,+v.toFixed(3)])),t:Object.fromEntries(Object.entries(rb).map(([k,v])=>[k,+v.toFixed(3)])),o:+orders.toFixed(3)});if(e.bh.length>13)e.bh.shift();
    /* computer nations pay debt down whenever the treasury runs deep */
    if(e.tre>G*.9&&e.debt>0&&!this.isMe(i)){const p=Math.min(e.debt,(e.tre-G*.75)*.35);e.tre-=p;e.debt-=p;e.autoPaid=p}
    e.lastCash=this.cashLedger(n,true);e.cabinetCash=0;e.openCash=e.tre;e.trades=0;e.bonds=0;
    if(dr>1.45&&e.risk>3.4&&this.r.chance(.03+(dr-1.45)*.06)&&!(e.ban>S.day))this.defaults(n);
    if(e.bub>.55&&this.r.chance(.05))this.crash(n)}
  else {e.print=0;e.openCash=e.tre}
};
M.defaults=function(n){const e=n.ec;e.defaultSlide=true;e.debt*=.6;e.ban=this.S.day+720;e.shock+=.11;n.stab-=12;n.pride-=25;this.mod(n,'conf',-.12,18,'debt default');
  for(const b of this.live())if(b!==n){this.op(b.i,n.i,-8);if(this.P(b.i,n.i).tr)b.ec.shock+=.015}
  this.news('econ',n.i,this.r.pick([`${n.name} Defaults on Its Debt`,`${n.adj} Bonds Collapse as Payments Stop`]),[`The ${n.long} has told creditors it cannot pay. Debt had reached ${Math.round(e.debt/.6/e.gdp*100)}% of the economy and interest was eating the budget.`,`Lenders will stay away for about two years. Until then the treasury must print money to cover shortfalls, which feeds inflation. Trade partners are bracing for losses.`],{i:3,r:n.cap})};
M.crash=function(n){const e=n.ec;e.crashSlide=true;e.shock+=.09+.022*this.L(n,'fdi');e.bub=0;this.mod(n,'conf',-.1,10,'market crash');
  const hit=[];for(const b of this.live())if(b!==n){const ex=(this.S.flow[b.i][n.i]+this.S.flow[n.i][b.i])/Math.max(1,b.ec.gdp);if(ex>.02){b.ec.shock+=C(ex*.9,0,.07);hit.push(b.name)}}
  this.news('econ',n.i,this.r.pick([`${n.adj} Markets Crash After Long Boom`,`Bubble Bursts in ${n.name}`]),[`Years of cheap money and easy confidence ended in a single week of selling in ${this.S.R[n.cap].nm}. Firms are freezing hiring.`,hit.length?`The shock is spreading to its main trading partners: ${D.list(hit)}.`:`Weak trade ties mean the damage has mostly stayed at home.`],{i:3,r:n.cap})};
/* ---- building ---- */
M.bcost=function(n,k){if(k==="reactor"||k==="compute")return D.BUILD[k].c;return D.BUILD[k].c*2.7*Math.pow(Math.max(40,n.ec.gdp)/400,.6)};
M.reactorState=function(n){return n.reactor?'Reactor online':n.queue.some(q=>q.k==='reactor')?'Under construction':''};
M.startBuild=function(n,k,r){const c=this.bcost(n,k);if(k==='reactor'&&(this.reactorState(n)||n.ec.tre<c))return false;
  if(k==='compute'&&(this.computeState(n)||n.ec.tre<c||!n.alive||this.isMe(n.i)&&this.S.me.office!=='head'))return false;
  D.payOnce(n,k==='compute'?'aiSite':'bld',c);n.queue.push({k,r:r??-1,left:D.BUILD[k].m,tot:D.BUILD[k].m,c});return c};
M.build=function(n){
  for(const p of n.queue){const r=p.r>=0?this.S.R[p.r]:null;if(r&&r.ctrl!==n.i){p.dead=1;continue}if(r&&r.dev>.5)continue;p.left-=(n.ec.sat.m<.8&&p.k!=='school'?.6:1);
    if(p.left<=0){p.dead=1;const G=this.L(n,'green');
      if(p.k==='compute')n.compute=true;else if(p.k==='reactor')n.reactor=true;else if(p.k==='inf')r.inf=C(r.inf+1.1,1,10);else if(p.k==='fac')r.fac+=.55+r.fac*.1;else if(p.k==='farm')r.farm=r.farm*1.16+.12;else if(p.k==='nrg'){r.nrg+=.62;if(G<2.6)this.mod(n,'pol',.12,120,'power plant')}
      else if(p.k==='mine')r.mine+=.45;else if(p.k==='fort'){r.fort=C(r.fort+1,0,4);for(const e of this.G.adj[r.id]){const o=this.S.R[e.r].owner;if(o!==n.i){this.P(n.i,o).t=C(this.P(n.i,o).t+3,0,100)}}}
      else if(p.k==='school'){n.edu=Math.min(4.5,n.edu+.16);this.mod(n,'edu',.35,96,'new universities')}else if(p.k==='homes'){n.hou=Math.min(4.4,n.hou+.3);this.mod(n,'hou',.3,72,'housing blocks')}
      else if(p.k==='lab')n.tech.lab++;else if(p.k==='arms')n.mil.plants++;else if(p.k==='clean'){n.pol=Math.max(.1,n.pol-.3);this.mod(n,'pol',-.22,72,'cleanup program')}
      n.completed=(n.completed||0)+1;
      if(this.isMe(n.i))this.emit('built',{k:p.k,r:p.r})}}
  n.queue=n.queue.filter(p=>!p.dead);
};
/* ---- people ---- */
M.people=function(n,init){
  const S=this.S,e=n.ec;if(init)return;
  const w=C(e.gdp/this.pop(n.i)/21,.3,3),g=(.0078-.0031*Math.sqrt(w)+.0009*(n.hea-2)+(L=>L)(.0006*(n.hou-2))-.05*Math.max(0,.9-e.sat.f))/12;
  for(const r of S.R){if(r.ctrl!==n.i)continue;r.pop=Math.max(.05,r.pop*(1+g-r.dev*.0012));
    const for_=r.core!==n.i,occ=r.owner!==n.i;if(r.ig===undefined&&r.yr)r.ig=Math.min(1,r.yr/120);const ig=for_&&!occ?(r.ig||0):0;const t=C((47-n.hap)/55+(for_?.16*(1-.6*ig):0)+(occ?.38:0)+r.dev*.3-(this.L(n,'surv')-2)*.04-(this.L(n,'emerg')>2?.08:0)+(1-e.sat.f)*1.5,0,1);r.unr+=(t-r.unr)*.09;
    /* settling in: people under a new flag calm down over about six years of peace, faster with good roads. The old owner's claim fades far more slowly */
    if(for_&&!occ){r.yr=(r.yr||0)+1;if(r.unr<.45)r.ig=Math.min(1,(r.ig||0)+(this.atWar(n.i)?.4:1)*C(1+(r.inf-4)*.08,.8,1.45)/72)}if(for_&&!occ&&r.yr>200&&r.unr<.2&&this.r.chance(.015)){r.core=n.i;r.yr=0;r.ig=0}
    if(r.unr>.68&&this.r.chance(.05)&&!occ)this.uprising(n,r);else if(r.unr>.42&&!occ&&this.riot&&this.r.chance(.03+(r.unr-.42)*.15))this.riot(n,r)}
};
M.uprising=function(n,r){const S=this.S;r.unr*=.55;r.dev=C(r.dev+.18,0,1);n.stab-=5;const o=r.core;
  if(o!==n.i&&this.n(o).alive&&this.r.chance(.3)&&!this.S.armies.some(a=>a.r===r.id)&&this.G.adj[r.id].some(x=>S.R[x.r].owner===o)&&r.id!==n.cap){
    r.owner=r.ctrl=o;this.placeSites(n);r.yr=0;r.ig=0;const p=this.P(n.i,o);p.t=C(p.t+25,0,100);this.mem(n.i,o,'loss',-30,`${r.nm} broke away to ${this.n(o).name}`,200);n.pride-=18;this.n(o).pride+=15;
    this.news('terr',[n.i,o],`${r.nm} Breaks Away to Join ${this.n(o).name}`,[`After months of unrest, crowds in ${r.nm} took over the council hall and raised the ${this.n(o).adj} flag. ${n.adj} police withdrew without a fight.`,`${n.name} calls it theft. The region was ${this.n(o).adj} before ${n.name} held it, and nobody there had forgotten.`],{i:3,r:r.id})}
  else this.news('unrest',n.i,this.r.pick([`Riots Sweep ${r.nm}`,`Barricades Go Up in ${r.nm}`,`Government Faces Growing Public Protests in ${r.nm}`]),[`Anger over ${this.gripe(n)} spilled into the streets of ${r.nm}. Shops and rail yards were damaged.`,`If conditions do not improve, the unrest could spread and pull down national stability.`],{i:2,r:r.id})};
M.gripe=function(n){const e=n.ec,a=[[e.un-6,'unemployment at '+e.un.toFixed(0)+'%'],[(e.inf-4)*1.1,'prices rising '+e.inf.toFixed(0)+'% a year'],[(1-e.sat.f)*40,'empty food shelves'],[(1-e.sat.n)*30,'blackouts'],[n.wear/10,'a war with no end in sight'],[(1.5-this.L(n,'lib'))*3,'shrinking freedoms'],[(1.6-n.hou)*4,'the cost of housing']];a.sort((x,y)=>y[0]-x[0]);return a[0][0]>.5?a[0][1]:'rule from the capital'};
M.migrate=function(){const S=this.S,L=this.live(),at=L.map(n=>C(n.ec.gdp/this.pop(n.i)/21,.2,3)*.6+n.hap/62+C((6-n.ec.un)*.03,-.3,.1)+n.safe/120-(this.atWar(n.i)?.35:0)-(1-n.ec.sat.f)*2);
  const av=D.sum(at)/at.length;let out=0;const push=L.map((n,i)=>{const p=at[i]<av?(av-at[i])*.00055*this.pop(n.i):0;return p});
  for(const r of S.R)if(r.dev>.3||(r.unr>.6&&r.ctrl!==r.owner)){const m=r.pop*.012*(r.dev+.2);r.pop-=m;out+=m;this.n(r.owner).ref=(this.n(r.owner).ref||0)+m}
  L.forEach((n,i)=>{if(push[i]){const P=this.pop(n.i);for(const r of S.R)if(r.ctrl===n.i)r.pop*=1-push[i]/P;out+=push[i]}});
  if(out<=0)return;const w=L.map((n,i)=>Math.max(0,at[i]-av*.8)*(.15+this.L(n,'immig')*.3)),T=D.sum(w);
  if(T<=0){for(const n of L)for(const r of S.R)if(r.ctrl===n.i)r.pop*=1+out/L.length/this.pop(n.i);return}
  L.forEach((n,i)=>{const g=out*w[i]/T;n.mig=(n.mig||0)*.9+g;if(!g)return;const R=S.R.filter(r=>r.ctrl===n.i&&r.dev<.3),P=D.sum(R.map(r=>r.pop))||1;for(const r of R)r.pop+=g*r.pop/P;const b=n.blocs.new;if(b)b.w=C(b.w+g/this.pop(n.i)*.7-.00002,.01,.2)})};
/* ---- research ---- */
M.techCost=l=>9+l*7;
M.research=function(n){const t=n.tech,v=(.42+.3*t.lab)*(.45+.28*n.edu)*C(Math.pow(n.ec.gdp/600,.16),.6,1.4)*(.9+.05*this.L(n,'lib'));t.p+=v*.55*(n.nationalAI?1.5:1);const k=t.fo;if(t[k]>=8){t.fo=Object.keys(D.TECH).find(x=>t[x]<8)||k;return}
  if(t.p>=this.techCost(t[k])){t.p=0;const nm=D.TECH[k].t[t[k]];t[k]++;if(k==='soc'){n.hea+=.12;this.mod(n,'hou',.1,60,'better services')}
    if(this.isMe(n.i))this.emit('tech',{k,nm});
    this.news('tech',n.i,`${n.name} Masters ${D.title(nm)}`,[`Researchers in ${n.name} have brought ${nm.toLowerCase()} into everyday use, a step in its ${D.TECH[k].n.toLowerCase()} program.`,{ind:'Expect steadier output from its factories and farms.',soc:'Hospitals and schools should feel it first.',mil:'Rival generals are asking for budgets of their own.',sig:'Its analysts will now see further across borders.'}[k]],{i:1,r:n.cap});
    if(!this.isMe(n.i))t.fo=this.r.weighted(Object.keys(D.TECH),x=>t[x]>=8?0:1+(x==='mil'?n.leader.t.agg*2+(this.atWar(n.i)?2:0):x==='sig'?n.leader.t.cau:x==='ind'?1.2:.8))}};
/* ---- nature: risks come from real conditions ---- */
M.shocks=function(){const S=this.S,r=this.r,dis=S.set.dis,hot=1+Math.max(0,S.clim.heat)*1.2;if(!dis)return;
  const R=S.R,G=this.G,near=(x,f)=>{f(R[x.id],1);for(const e of G.adj[x.id])if(!e.sea)f(R[e.r],.6)};
  if(r.chance(.075*dis*hot)){const c=r.weighted(R,x=>x.farm*(G.land[x.id].wet<.5?1.6:.6));this.drought(c)}
  if(r.chance(.045*dis*hot)){const c=r.pick(R.filter(x=>G.land[x.id].river)||R);if(c)this.flood(c)}
  if(r.chance(.04*dis*hot)){const c=r.pick(R.filter(x=>G.land[x.id].coast));if(c)this.storm(c)}
  if(r.chance(.02*dis)){const c=r.pick(R.filter(x=>['hills','mount'].includes(G.land[x.id].terr)));if(c)this.quake(c)}
  for(const n of this.live()){if(r.chance(.0022*dis*C(2.6-n.hea,.3,3)*(1+this.L(n,'immig')*.1)))this.plague(n);
    if(r.chance(.0035*(1+n.tech.ind*.1))){const c=r.pick(R.filter(x=>x.owner===n.i&&!x.res));if(c)this.find_(c)}}
};
M.drought=function(c){const n=this.n(c.owner);c.wx=.35;for(const e of this.G.adj[c.id])if(!e.sea)this.S.R[e.r].wx=Math.min(this.S.R[e.r].wx,.55);n.dis=(n.dis||0)+1;this.news('nature',n.i,this.r.pick([`Drought Grips ${c.nm}`,`Harvest Fails Around ${c.nm}`]),[`Rain has not come to ${c.nm} and the fields around it. Grain traders are already raising prices.`,n.ec.st.f<1.5?`${n.name} has thin food reserves, so imports will decide how hard this bites.`:`${n.name} has some food in storage, which buys time.`],{i:2,r:c.id})};
M.flood=function(c){const n=this.n(c.owner),k=C(.26-.04*(this.L(n,'green')-2)-.012*c.inf,.08,.3);c.dev=C(c.dev+k,0,1);c.wx=.6;this.news('nature',n.i,`River Floods ${c.nm}`,[`The river broke its banks overnight and water stands in the streets of ${c.nm}. Roads and farms are out of action.`,`Repairs will take months and pull money from other plans.`],{i:2,r:c.id})};
M.storm=function(c){const n=this.n(c.owner);c.dev=C(c.dev+.2,0,1);c.wx=.75;this.news('nature',n.i,`Coastal Storm Batters ${c.nm}`,[`Winds tore roofs from the harbor at ${c.nm} and cut power to thousands of homes.`,`Warmer seas have made these storms more common.`],{i:1,r:c.id})};
M.quake=function(c){const n=this.n(c.owner);c.dev=C(c.dev+.38,0,1);c.pop*=.992;n.ec.shock+=.012;this.news('nature',n.i,`Earthquake Strikes ${c.nm}`,[`A strong quake shook ${c.nm} before dawn. Rescue crews are working through collapsed buildings.`,`Factories there will be down for a year or more. Foreign aid would be remembered.`],{i:3,r:c.id})};
M.plague=function(n){const k=C(2.8-n.hea,.4,2.6);n.ec.shock+=.035*k;this.mod(n,'conf',-.05*k,8,'epidemic');for(const r of this.S.R)if(r.ctrl===n.i)r.pop*=1-.0018*k;n.epi=this.S.day+240;
  this.news('nature',n.i,`Epidemic Spreads Through ${n.name}`,[`Hospitals in ${this.S.R[n.cap].nm} are full. ${n.hea<1.6?'Years of thin health spending left few beds to spare.':'A solid health system is holding, but only just.'}`,`Workers are staying home and shops are closing early.`],{i:3,r:n.cap});
  for(const b of this.live())if(b!==n&&this.r.chance(.18*C(2.7-b.hea,.2,2)*(this.P(n.i,b.i).tr?1.4:.7))){b.ec.shock+=.02*C(2.8-b.hea,.3,2.4);this.mod(b,'conf',-.04,6,'epidemic')}};
M.find_=function(c){const n=this.n(c.owner),k=this.r.pick(['oil','gas','ore','rare']);c.res=k;if(k==='oil')c.nrg+=1.8;else if(k==='gas')c.nrg+=1.4;else c.mine+=1.5;this.news('econ',n.i,`${D.title(D.RES[k])} Found Near ${c.nm}`,[`Survey teams have confirmed ${k==='rare'?'a rich seam of rare metals':k==='ore'?'a long range of iron ore':'a large '+D.RES[k].toLowerCase()} near ${c.nm}. Work crews are already on site.`,`It will ease ${n.name}'s supply, and it gives its neighbors a new reason to study the map.`],{i:2,r:c.id})};
})(globalThis.D=globalThis.D||{});
