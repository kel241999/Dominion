/* ==== more.js ==== */
/* more: remembered borders, a nation of your own, a life's work, new choices, new powers, fallen nations that rise. No DOM */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype,pct=(n,x)=>n.ec.gdp*x/100,bl=(n,k,v)=>{n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
/* ---- every change of border is written down, so the years can be played back ---- */
M.mark=function(){const S=this.S,o=S.R.map(r=>r.owner.toString(36)).join(''),B=S.bk||(S.bk=[]),L=B[B.length-1];if(!L||L[1]!==o)B.push([S.day,o]);if(B.length>500)B.splice(1,1)};
D.timeline=function(sim){const S=sim.S;if(!S.bk||!S.bk.length)sim.mark();const F=S.bk.map(b=>({d:b[0],o:b[1].split('').map(x=>parseInt(x,36))}));
  if(F[0].d<=30){/* the wars before your time, read back from the chronicle */const o=F[0].o.slice(),pre=S.hist.filter(h=>h.t==='terr'&&h.d<0&&h.r>=0&&h.n.length===2&&/ takes /.test(h.h)&&o[h.r]===h.n[0]).sort((a,b)=>b.d-a.d);for(const h of pre){F.unshift({d:h.d,o:o.slice()});o[h.r]=h.n[1]}if(pre.length)F.unshift({d:F[0].d-900,o:o.slice()})}
  return F};
/* ---- a nation that carries your name ---- */
D.adjOf=s=>{s=String(s||'').trim();if(!s)return'';const l=s.toLowerCase();if(/a$/.test(l))return s+'n';if(/land$/.test(l))return s+'er';if(/[iu]$/.test(l))return s+'an';if(/[eo]$/.test(l))return s.slice(0,-1)+(/o$/.test(l)?'an':'ian');if(/y$/.test(l))return s.slice(0,-1)+'ian';return s+'ian'};
D.clean=(s,n)=>String(s??'').replace(/<[^>]*>/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N} '’.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,n);
M.christen=function(i,c){const S=this.S,n=S.N[i],P=n.parties[S.me&&S.me.n===i?S.me.party:n.pm],map={},cp=S.R[n.cap];
  const put=(a,b)=>{if(a&&b&&a!==b&&!map[a])map[a]=b};put(n.name,c.nation);put(n.adj,c.adj);put(cp.nm,c.city);if(c.party)put(P.nm,c.party);if(c.leader)put(P.ld,c.leader);
  const K=Object.keys(map).sort((a,b)=>b.length-a.length);if(K.length){const re=new RegExp('(^|[^\\p{L}])('+K.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}])','gu'),R=s=>typeof s==='string'?s.replace(re,(m,p,q)=>p+map[q]):s,A=(o,k)=>{if(o&&o[k]!==undefined)o[k]=Array.isArray(o[k])?o[k].map(R):R(o[k])};
    for(const h of S.hist){A(h,'h');A(h,'s')}for(const h of S.news){A(h,'h');A(h,'b')}for(const z of S.N){A(z,'past');for(const m of z.mem)A(m,'x');for(const p of z.parties)for(const x of p.pen)A(x,'x')}for(const a of S.armies)A(a,'nm');for(const l of S.council.log)A(l,'h');for(const w of S.wars){A(w,'nm');A(w,'why')}for(const d of S.dec){A(d,'tt');A(d,'tx')}if(S.me)for(const g of S.me.goals)A(g,'x')}
  if(c.nation){n.name=c.nation;n.long=D.GOV[n.gov].f.replace('%',n.name)}if(c.adj)n.adj=c.adj;if(c.city)cp.nm=c.city;if(c.party){P.nm=c.party;P.sh=c.party.split(' ').filter(w=>!/^(and|of|the)$/i.test(w)).map(w=>w[0]).join('').toUpperCase().slice(0,3)}
  if(c.leader){P.ld=c.leader;if(n.leader.p===P.i)n.leader.nm=c.leader}if(c.flag)n.flag=c.flag;if(c.col){n.col=c.col[0];n.col2=c.col[1]}if(c.face&&S.me)S.me.fc=c.face};
/* ---- the state of things on the day you took over, for the last page of the story ---- */
M.firstDay=function(){const n=this.me,R=this.S.R.filter(r=>r.owner===n.i).length;this.S.me.st={d:this.S.day,gdp:+n.ec.gdp.toFixed(1),reg:R,hap:+n.hap.toFixed(1),rank:this.rank().findIndex(q=>q[0]===n.i)+1,debt:+(n.ec.debt/n.ec.gdp).toFixed(3)}};
/* ================= your life's work: one long goal, chosen by you ================= */
const rk=(s,n,f)=>s.live().slice().sort((a,b)=>f(b)-f(a)).indexOf(n)+1,top=(s,n,f)=>Math.max(.01,...s.live().filter(b=>b!==n).map(f)),sci=n=>n.tech.ind+n.tech.soc+n.tech.mil+n.tech.sig;
D.AMB={
 rich:{i:'coin',n:'The richest nation on the map',s:'Overtake every other economy and stay ahead for two years',w:(s,n)=>rk(s,n,b=>b.ec.gdp)>1?1:0,set:(s,n)=>({b:n.ec.gdp/top(s,n,b=>b.ec.gdp),t:24}),ok:(s,n)=>n.ec.gdp>=top(s,n,b=>b.ec.gdp),p:(s,n,a)=>.75*C((n.ec.gdp/top(s,n,b=>b.ec.gdp)-a.b)/(1-a.b||1),0,1)+.25*C(a.c/a.t,0,1)},
 land:{i:'flag',n:'Borders your grandparents would not believe',s:(s,n,a)=>`Rule ${a.t} regions, by treaty, uprising or force`,w:()=>.8,set:(s,n)=>{const b=s.own(n.i).length;return{b,t:Math.min(s.S.R.length-6,b+Math.max(5,Math.round(b*.45)))}},p:(s,n,a)=>C((s.own(n.i).length-a.b)/(a.t-a.b),0,1)},
 joy:{i:'smile',n:'The happiest people in the world',s:'Lift happiness above every rival and past 60, for two years',w:()=>1,set:(s,n)=>({b:n.hap,t:24}),ok:(s,n)=>n.hap>=60&&n.hap>=top(s,n,b=>b.hap),p:(s,n,a)=>.7*C((n.hap-a.b)/Math.max(4,Math.max(60,top(s,n,b=>b.hap))-a.b),0,1)+.3*C(a.c/a.t,0,1)},
 calm:{i:'peace',n:'Ten years without a war anywhere',s:'Keep the whole map at peace. Broker deals, cool tempers, use the Council',w:s=>s.S.wars.length?.5:1,set:()=>({t:120}),ok:s=>!s.S.wars.length,p:(s,n,a)=>C(a.c/a.t,0,1)},
 mind:{i:'spark',n:'A nation of inventors',s:(s,n,a)=>`Reach ${a.t} breakthroughs before anyone remembers how you started`,w:()=>.9,set:(s,n)=>({b:sci(n),t:sci(n)+10}),p:(s,n,a)=>C((sci(n)-a.b)/(a.t-a.b),0,1)},
 home:{i:'home',n:'Bring every lost region home',s:(s,n)=>`${D.list(s.S.R.filter(r=>r.core===n.i&&r.owner!==n.i).map(r=>r.nm))||'Every one'} back under your flag`,w:(s,n)=>s.S.R.some(r=>r.core===n.i&&r.owner!==n.i)?1.5:0,set:(s,n)=>({L:s.S.R.filter(r=>r.core===n.i&&r.owner!==n.i).map(r=>r.id)}),p:(s,n,a)=>a.L.filter(i=>s.S.R[i].owner===n.i).length/a.L.length},
 vote:{i:'vote',n:'Win four elections in a row',s:'The voters have to want you, again and again',w:(s,n)=>D.GOV[n.gov].demo?1:0,set:()=>({t:4}),p:(s,n,a)=>C(a.c/a.t,0,1)},
 free:{i:'lib',n:'Give the country its first free vote',s:'Open up, hold an election, and win it fairly',w:(s,n)=>D.GOV[n.gov].demo?0:1.6,set:()=>({t:1}),p:(s,n,a)=>a.c?1:D.GOV[n.gov].demo?.7:C((n.ref_||0)/23,0,1)*.6},
 debt:{i:'scale',n:'Leave the country owing nothing',s:'Pay back every last loan',w:(s,n)=>n.ec.debt>n.ec.gdp*.35?1:0,set:(s,n)=>({b:n.ec.debt/n.ec.gdp}),p:(s,n,a)=>C(1-(n.ec.debt/n.ec.gdp-.005)/a.b,0,1)},
 pact:{i:'ally',n:'The center of a great alliance',s:'Stand allied with three nations at the same time',w:(s,n)=>s.live().length>4?.8:0,set:()=>({t:3}),p:(s,n,a)=>C(s.allies(n.i).length/a.t,0,1)}
};
M.ambList=function(){const n=this.me,done=(this.S.me.amd||[]).map(x=>x.k);return Object.keys(D.AMB).filter(k=>!done.includes(k)&&D.AMB[k].w(this,n)>0)};
M.ambNew=function(k){return Object.assign({k,d:this.S.day,c:0},D.AMB[k].set(this,this.me))};
M.ambText=function(a){const A=D.AMB[a.k];return typeof A.s==='function'?A.s(this,this.me,a):A.s};
M.ambP=function(a){return a?C(D.AMB[a.k].p(this,this.me,a),0,1):0};
M.ambMonth=function(){const me=this.S.me,a=me.amb,n=this.me;if(!a||!n.alive)return;const A=D.AMB[a.k];if(A.ok)a.c=A.ok(this,n)?a.c+1:a.k==='calm'?0:Math.max(0,a.c-2);
  if(this.ambP(a)>=.999){me.amb=null;(me.amd=me.amd||[]).push({k:a.k,d:this.S.day});me.leg+=45;me.pc=C(me.pc+40,0,150);n.stab=C(n.stab+6,0,100);n.pride=C(n.pride+14,-80,80);n.parties[me.party].mom+=.3;this.news('me',n.i,`${n.leader.nm}'s Great Promise Is Kept`,[`It took ${D.mos(Math.max(1,Math.round((this.S.day-a.d)/30)))}, and most people had stopped counting. Today the goal was reached: ${A.n.charAt(0).toLowerCase()+A.n.slice(1)}.`,`Schools in ${this.S.R[n.cap].nm} let the children out early.`],{i:3,r:n.cap,hh:`Life's work completed: ${A.n}`});this.emit('amb',a)}};
/* ---- the last page: what a whole life in office came to ---- */
M.epilogue=function(){const S=this.S,me=S.me,n=this.me,st=me.st||{d:0,gdp:n.h.gdp[0]||n.ec.gdp,reg:(S.bk&&S.bk[0]?S.bk[0][1].split('').filter(x=>parseInt(x,36)===n.i).length:this.own(n.i).length),hap:n.h.hap[0]||n.hap,rank:0,debt:0},mine=S.hist.filter(h=>h.d>=st.d&&h.n.includes(n.i)&&h.k),kept=S.hist.filter(h=>h.t==='me'&&/^Promise kept/.test(h.h)).length,W={terr:5,war:4,peace:4.500,coup:5,me:3,elect:2,lead:1,treaty:2,econ:2,nature:1.500,crisis:2,betray:3};
  const big=mine.map((h,i)=>[h,(W[h.t]||.5)+(/Life's work/.test(h.h)?6:0)+(h.t==='me'&&!/Life/.test(h.h)?-2:0)+i/mine.length*.5]).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]).sort((a,b)=>a.d-b.d);
  return{nm:me.pass?.nm||n.parties[me.party].ld,nation:n.name,flag:n.flag,col:n.col,y0:this.year(st.d),y1:this.year(),yrs:Math.max(1,Math.round((S.day-st.d)/360)),leg:me.leg,ti:D.legacy(me.leg).n,won:me.won,lost:me.lost,bw:me.bt.w,bl:me.bt.l,kept,amd:(me.amd||[]).map(a=>a.k),reg:[st.reg,this.own(n.i).length],gdp:[st.gdp,n.ec.gdp],hap:[st.hap,n.hap],rank:[st.rank,this.rank().findIndex(q=>q[0]===n.i)+1],big,seed:S.seed}};
/* ================= fallen nations can rise ================= */
M.revive=function(d,r,how){const S=this.S,x=S.R[r],from=x.owner,F=this.n(from),R=this.r;if(d.alive||from===d.i||!F.alive)return false;
  const take=[x];for(const e of this.G.adj[r]){const y=S.R[e.r];if(!e.sea&&y.owner===from&&y.core===d.i&&y.id!==F.cap&&take.length<4)take.push(y)}if(this.own(from).length<=take.length+1)return false;
  d.alive=true;for(const y of take){this.cede(y,d.i,from);y.core=d.i;y.unr=.12;y.gd=0;y.dev*=.6}d.cap=r;this.placeSites(d);x.inf=Math.max(x.inf,5);x.fort=Math.max(x.fort,2);
  const e=d.ec,pop=this.pop(d.i),g=pop*21*C(d.rich,.6,1.4)*.8;Object.assign(e,{gdp:g,D:1,conf:.55,shock:0,bub:0,ban:0,print:0,debt:0,tre:g*.03,un:7.500,inf:3.500,grow:0,risk:0});e.sat={f:1,n:1,m:1,g:1};e.st={f:3,n:2};e.tfp=g/(Math.pow(this.cap_(d.i),.35)*Math.pow(pop*.5,.65));
  Object.assign(d,{mods:[],queue:[],tq:[],wear:0,pride:35,stab:60,hap:57,unr:0,neu:0,suns:[],camp:0,ero:0,ref_:0,epi:0,cd:{},cap_:0,_cab:null,rep:60,coh:70,gov:R.pick(['parl','pres']),founded:this.year()});d.long=D.GOV[d.gov].f.replace('%',d.name);d.laws.emerg={l:0,e:0,d:S.day};d.laws.lib.l=Math.max(2,d.laws.lib.l);Object.assign(d.mil,{man:pop*.8,arms:12,plants:1,ready:.95,bud:2.800});
  for(const b of S.N)if(b!==d){const p=this.P(d.i,b.i);Object.assign(p,{t:b===F?58:12,tr:0,al:0,na:0,sa:0,cr:null,tu:b===F?S.day+900:0});S.O[d.i][b.i]=b===F?-40:8;S.O[b.i][d.i]=b===F?-30:10;d.intel[b.i]=30;b.intel[d.i]=Math.max(25,b.intel[d.i]||0)}d.mem=d.mem.filter(m=>m.a===from);
  for(const k in d.blocs)d.blocs[k].v=d.parties.map(()=>1/d.parties.length);for(const p of d.parties){p.pen=[];p.mom=0}for(let k=0;k<3;k++)this.polls(d,true);this.setup(d,R);d.since=S.day;d.ten=S.day;d.nextEl=D.GOV[d.gov].demo?S.day+720:0;this.newLeader(d);this.pickGoal(d);
  const a=this.newArmy(d.i,r,['inf','inf','def','arm','art'].map(t=>this.unit(t,20)));a.au=1;d.past.push(`Rose again in ${this.year()} when ${x.nm} threw off ${F.adj} rule.`);F.pride=C(F.pride-16,-80,80);F.stab-=4;this.mem(from,d.i,'loss',-16,`${d.name} tore ${x.nm} away from us`,160);
  this.news('terr',[d.i,from],`The ${d.adj} Flag Flies Again Over ${x.nm}`,[how||`${d.name} had been a word in old atlases. Last night its people took the radio station, the rail yard and then the palace.`,`${d.leader.nm} speaks for the new government. ${F.name} has agreed to a truce it did not want.`],{i:3,r});this.emit('map');return true};
/* ================= twenty more choices ================= */
const reg=(s,n,f)=>s.S.R.filter(x=>x.owner===n.i&&x.ctrl===n.i&&f(x)),own=(s,n)=>n.parties[s.S.me.party],rival=(s,n)=>s.live().filter(b=>b!==n&&!s.war(n.i,b.i)).sort((a,b)=>s.P(n.i,b.i).t-s.P(n.i,a.i).t)[0],calm=(s,n)=>s.live().filter(b=>b!==n&&!s.war(n.i,b.i));
Object.assign(D.EV,{
 wards:{w:(s,n)=>C((2.1-n.hea)*1.1+(n.epi>s.S.day?.8:0),0,1.6),t:(s,n)=>`Nurses in ${s.S.R[n.cap].nm} say the wards are full`,x:()=>'People are sleeping in corridors and two surgeons resigned this morning. The staff say they can hold out for a month.',o:[
  ['Send emergency money','Beds within weeks, a hole in the budget',(s,n)=>{n.ec.tre-=pct(n,.22);n.hea+=.14;bl(n,'retire',8);bl(n,'work',4)}],
  ['Call up medical students','8 influence, and the young grumble',(s,n)=>{s.S.me.pc-=8;n.hea+=.07;bl(n,'youth',-5);bl(n,'retire',4)},s=>s.S.me.pc>=8],
  ['Ask them to hold on','Free today',(s,n)=>{bl(n,'retire',-9);bl(n,'mid',-5);if(s.r.chance(.35)){n.hea-=.08;s.emit('toast','Three clinics closed before the month was out.')}}]]},
 partner:{w:(s,n)=>n.co.length&&s.S.me.office==='head'?C((62-n.coh)/22,.15,1.6):0,set:(s,n)=>({p:s.r.pick(n.co)}),t:(s,n,d)=>`${n.parties[d.p].nm} wants a bigger say`,x:(s,n,d)=>`Your partners helped you into office and now they want the interior ministry. ${n.parties[d.p].ld} says the members are "restless", which is a polite word for it.`,o:[
  ['Give them the ministry','They relax, your own party does not',(s,n,d)=>{n.coh+=16;n.parties[d.p].rel=C(n.parties[d.p].rel+12,-100,100);own(s,n).mom-=.1}],
  ['Offer money for their districts','Costs a little, smells a little',(s,n)=>{n.ec.tre-=pct(n,.12);n.corr+=.015;n.coh+=8}],
  ['Refuse','They may walk out',(s,n)=>{n.coh-=12;own(s,n).mom+=.05}]]},
 mole:{w:(s,n)=>{const b=rival(s,n);return b?C((s.P(n.i,b.i).t-20)/40,0,1.2):0},set:(s,n)=>({a:rival(s,n).i}),t:(s,n,d)=>`A clerk in your foreign ministry works for ${s.n(d.a).name}`,x:(s,n,d)=>`He has been copying cables for three years. ${s.n(d.a).name} does not know that you know.`,o:[
  ['Feed him false papers','10 influence, sharper eyes abroad. Could backfire',(s,n,d)=>{s.S.me.pc-=10;n.intel[d.a]=C(n.intel[d.a]+24,0,98);if(s.r.chance(.25)){const p=s.P(n.i,d.a);p.t=C(p.t+8,0,100);s.op(d.a,n.i,-6);s.emit('toast','They saw through it, and they are not amused.')}},s=>s.S.me.pc>=10],
  ['Put him on trial','Pride at home, anger abroad',(s,n,d)=>{n.pride=C(n.pride+9,-80,80);bl(n,'vet',5);const p=s.P(n.i,d.a);p.t=C(p.t+10,0,100);s.op(d.a,n.i,-8)}],
  ['Send him home quietly','They will owe you one',(s,n,d)=>{s.op(d.a,n.i,6);s.P(n.i,d.a).t*=.9}]]},
 dig:{w:(s,n)=>n.queue.some(q=>q.r>=0)?.75:0,set:(s,n)=>({r:s.r.pick(n.queue.filter(q=>q.r>=0)).r}),t:(s,n,d)=>`Builders hit an old city under ${s.S.R[d.r].nm}`,x:()=>'There are painted walls four meters down, older than anything in the national museum. The site manager wants to know whether to keep digging.',o:[
  ['Stop and dig it properly','Pride and visitors. The site waits',(s,n,d)=>{n.pride=C(n.pride+8,-80,80);bl(n,'mid',5);s.mod(n,'conf',.015,30,'the old city');for(const q of n.queue)if(q.r===d.r){q.left+=4;q.tot+=4}}],
  ['Save what you can, keep building','On schedule, and historians are furious',(s,n)=>{bl(n,'mid',-4);bl(n,'youth',-3)}],
  ['Sell the best pieces abroad','Quick money, a bad taste',(s,n)=>{n.ec.tre+=pct(n,.12);n.pride=C(n.pride-9,-80,80);n.rep-=2}]]},
 final:{w:(s,n)=>calm(s,n).length?.5:0,set:(s,n)=>({a:s.r.pick(calm(s,n)).i}),t:(s,n,d)=>`The national team meets ${s.n(d.a).name} in the final`,x:()=>'Ninety minutes on Sunday for the Meridian Cup. Offices will be empty whatever you decide.',o:[
  ['Fly out and watch','5 influence. Shared joy, or shared pain',(s,n)=>{s.S.me.pc-=5;if(s.r.chance(.5)){n.pride=C(n.pride+12,-80,80);s.mod(n,'hap',1.5,4,'the Cup');s.emit('toast','You won it in the last minute. Nobody slept.')}else{n.pride=C(n.pride-5,-80,80);s.emit('toast','Lost on penalties. You shook every hand.')}},s=>s.S.me.pc>=5],
  ['Watch it with their leader','5 influence, warms relations',(s,n,d)=>{s.S.me.pc-=5;s.op(d.a,n.i,10);s.op(n.i,d.a,5);s.P(n.i,d.a).t*=.85},s=>s.S.me.pc>=5],
  ['Give everyone Monday off','Happy people, a slow week',(s,n)=>{s.mod(n,'hap',1.8,3,'a day off');n.ec.shock+=.006}]]},
 files:{w:(s,n)=>s.L(n,'surv')>2.2?.7+(s.L(n,'surv')-2.2)*.5:0,t:()=>'Leaked files show police reading private mail',x:()=>'Forty thousand people are on the list, among them two judges and a children\'s author. Crowds are gathering outside the ministry.',o:[
  ['Publish the whole list','Hurts now, heals trust',(s,n)=>{n.corr=C(n.corr-.05,.02,1);own(s,n).mom-=.12;bl(n,'youth',9);bl(n,'new',6)}],
  ['Find whoever leaked it','Order kept, freedoms shrink',(s,n)=>{bl(n,'youth',-10);bl(n,'new',-6);bl(n,'retire',4);n.corr+=.02}],
  ['Say nothing','It may pass',(s,n)=>{own(s,n).mom-=.08;if(s.r.chance(.4)){own(s,n).pen.push({w:-.25,d:s.S.day,h:30,x:'the police files'});s.emit('toast','A second batch came out on Friday.')}}]]},
 tractors:{w:(s,n)=>C((50-n.blocs.rural.s)/22+(1-s.S.px.f)*.8,0,1.4),t:(s,n)=>`Tractors block the roads into ${s.S.R[n.cap].nm}`,x:()=>'Farmers say they sell grain for less than it costs to grow. They brought food for two weeks and a very loud band.',o:[
  ['Put a floor under grain prices','Farms earn more, food costs more',(s,n)=>{s.mod(n,'inf',.4,12,'grain prices');bl(n,'rural',13);bl(n,'work',-3);for(const b of s.best(n,'farm',3))b.r.farm*=1.04}],
  ['Pay a one-time bonus','They go home, the bill stays',(s,n)=>{n.ec.tre-=pct(n,.2);bl(n,'rural',8)}],
  ['Clear the roads','Open by morning, remembered for years',(s,n)=>{bl(n,'rural',-15);n.stab+=1;own(s,n).pen.push({w:-.22,d:s.S.day,h:36,x:'clearing the farmers off the roads'})}]]},
 pipe:{w:(s,n)=>n.ec.prod.n<n.ec.need.n*.97&&calm(s,n).some(b=>b.ec.prod.n>b.ec.need.n*1.05&&s.O(b.i,n.i)>-10)?1:0,set:(s,n)=>({a:calm(s,n).filter(b=>b.ec.prod.n>b.ec.need.n*1.05&&s.O(b.i,n.i)>-10).sort((a,b)=>s.O(b.i,n.i)-s.O(a.i,n.i))[0].i}),t:(s,n,d)=>`${s.n(d.a).name} offers you a pipeline`,x:(s,n,d)=>`Cheap energy from ${s.n(d.a).name} within the year. Your planners love the price. Your generals ask who holds the valve.`,o:[
  ['Sign it','Cheaper energy, tied to them',(s,n,d)=>{n.ec.tre-=pct(n,.12);n.ec.st.n=3;s.mod(n,'inf',-.5,24,'the pipeline');const b=s.best(n,'nrg')[0];if(b)b.r.nrg+=.5;s.op(d.a,n.i,8);s.mem(n.i,d.a,'deal',6,'the pipeline',120);s.P(n.i,d.a).t*=.8}],
  ['Build plants at home instead','Costs more. Nobody else holds the valve',(s,n)=>{n.ec.tre-=pct(n,.32);for(const b of s.best(n,'nrg',2))b.r.nrg+=.45;s.mod(n,'pol',.06,60,'new plants')}],
  ['Turn it down','Nothing changes',()=>{}]]},
 names:{w:(s,n)=>!s.atWar(n.i)&&s.S.hist.slice(-160).some(h=>h.t==='peace'&&h.k&&h.n.includes(n.i)&&h.d>0&&s.S.day-h.d<720)?1.2:0,t:()=>'Families of the fallen ask for a wall of names',x:()=>'They do not want a statue of a general. They want every name, in the order they fell.',o:[
  ['Build the wall','Costs little, heals a lot',(s,n)=>{n.ec.tre-=pct(n,.05);n.wear=Math.max(0,n.wear-10);bl(n,'vet',10);bl(n,'retire',3)}],
  ['Name a warship after them','The army cheers, some parents do not',(s,n)=>{n.pride=C(n.pride+7,-80,80);n.mil.arms+=2;bl(n,'vet',5);bl(n,'youth',-4)}],
  ['Not this year','They will ask again',(s,n)=>{bl(n,'vet',-9)}]]},
 pirates:{w:(s,n)=>reg(s,n,x=>s.G.land[x.id].coast).length?.5:0,set:(s,n)=>({r:s.r.pick(reg(s,n,x=>s.G.land[x.id].coast)).id}),t:(s,n,d)=>`Pirates hold a freighter off ${s.S.R[d.r].nm}`,x:()=>'Nineteen sailors and a cargo of machine parts. The ransom is small. Everyone will hear whether you paid it.',o:[
  ['Send commandos','Uses weapons. It may go wrong',(s,n)=>{n.mil.arms=Math.max(0,n.mil.arms-2);if(s.r.chance(.68)){n.pride=C(n.pride+10,-80,80);bl(n,'vet',6);s.emit('toast','All nineteen are home.')}else{n.pride=C(n.pride-8,-80,80);bl(n,'mid',-5);s.emit('toast','The ship went down with four aboard.')}},(s,n)=>n.mil.arms>=2],
  ['Pay quietly','Cheap, until the next one',(s,n)=>{n.ec.tre-=pct(n,.06);n.corr+=.01;n.rep-=2}],
  ['Ask the Council for patrols','8 influence, safer seas for all',(s,n)=>{s.S.me.pc-=8;n.rep+=4;for(const b of s.live())if(b!==n)s.op(b.i,n.i,3)},s=>s.S.me.pc>=8]]},
 clerks:{w:(s,n)=>.3+n.corr*.9,t:()=>'An engineer offers to automate the tax office',x:()=>'Her program finds hidden accounts in seconds. It would also do the work of eleven thousand clerks, and they have read the same newspaper you have.',o:[
  ['Switch it on','Less corruption, fewer clerks',(s,n)=>{n.corr=C(n.corr-.07,.02,1);s.mod(n,'un',.5,14,'the clerks');bl(n,'mid',-6);bl(n,'work',-3)}],
  ['Try it in one city','Slow and gentle',(s,n)=>{n.corr=C(n.corr-.025,.02,1)}],
  ['Protect the clerks','Safe jobs, old habits',(s,n)=>{bl(n,'mid',5);n.corr+=.01}]]},
 newflag:{w:(s,n)=>(s.S.me.fl||0)>s.S.day?0:.25,t:()=>'A school class has drawn a new flag',x:()=>'The picture went around the country in a day. Now a petition with two million names wants it on every public building.',o:[
  ['Hold a vote on it','The flag may really change',(s,n)=>{s.S.me.fl=s.S.day+7200;if(s.r.chance(.6)){n.flag=D.mkFlag(s.r,[n.col,n.col2]);s.hist('me',n.i,`${n.name} raises a new flag`,{k:1});n.pride=C(n.pride+6,-80,80);bl(n,'youth',7);bl(n,'retire',-5);s.emit('toast','The new flag won. It flies from today.');s.emit('map')}else{bl(n,'youth',-2);bl(n,'retire',4);s.emit('toast','The old flag won by a whisker.')}}],
  ['Hang it in parliament','A kind gesture',(s,n)=>{s.S.me.fl=s.S.day+7200;bl(n,'youth',3)}],
  ['The flag stays','Veterans nod',(s,n)=>{s.S.me.fl=s.S.day+7200;bl(n,'vet',5);bl(n,'youth',-4)}]]},
 asylum:{w:(s,n)=>{const b=rival(s,n);return b&&s.P(n.i,b.i).t>32?.7:0},set:(s,n)=>({a:rival(s,n).i}),t:(s,n,d)=>`A general from ${s.n(d.a).name} asks for asylum`,x:(s,n,d)=>`She crossed the border on foot with one suitcase and a list of fuel depots. ${s.n(d.a).name} wants her back by Friday.`,o:[
  ['Take her in','Sharp intelligence, fury abroad',(s,n,d)=>{n.intel[d.a]=C(n.intel[d.a]+30,0,98);s.op(d.a,n.i,-12);const p=s.P(n.i,d.a);p.t=C(p.t+12,0,100);n.rep+=2}],
  ['Send her back','They are grateful. Others are not',(s,n,d)=>{s.op(d.a,n.i,12);s.P(n.i,d.a).t*=.84;n.rep-=6;bl(n,'new',-5);bl(n,'youth',-4)}],
  ['Find her a third country','6 influence, everyone saves face',(s,n,d)=>{s.S.me.pc-=6;n.intel[d.a]=C(n.intel[d.a]+8,0,98)},s=>s.S.me.pc>=6]]},
 pension:{w:(s,n)=>C((n.blocs.retire.w-.1)*5+(n.ec.debt/n.ec.gdp-.5)*.7,0,1),t:()=>'The pension fund runs dry in nine years',x:()=>'The actuaries have checked twice. Somebody has to pay more, work longer or get less, and each of them votes.',o:[
  ['Raise the retirement age','Sound money, sore backs',(s,n)=>{n.ec.debt*=.96;s.mod(n,'conf',.02,24,'pension reform');bl(n,'retire',-6);bl(n,'work',-9)}],
  ['Raise contributions','Everyone pays a little',(s,n)=>{n.ec.debt*=.975;bl(n,'mid',-6);bl(n,'biz',-4);bl(n,'work',-3)}],
  ['Leave it to the next government','Painless, for now',(s,n)=>{n.ec.debt+=n.ec.gdp*.025;bl(n,'youth',-4)}]]},
 fish:{w:(s,n)=>C((n.pol-1.7)*1.1,0,1.4),set:(s,n)=>({r:reg(s,n,()=>1).sort((a,b)=>b.fac-a.fac)[0]?.id??n.cap}),t:(s,n,d)=>`Dead fish line the water at ${s.S.R[d.r].nm}`,x:()=>'Below the chemical works the river glows faintly at night. The company says it is within the limits. The limits are sixty years old.',o:[
  ['Shut the plant','Clean water, lost jobs',(s,n,d)=>{s.S.R[d.r].fac*=.9;s.mod(n,'pol',-.14,60,'the closed plant');bl(n,'youth',8);bl(n,'work',-8)}],
  ['Fine them heavily','Money for the cleanup',(s,n)=>{n.ec.tre+=pct(n,.06);s.mod(n,'pol',-.05,48,'the fine');bl(n,'biz',-7)}],
  ['Accept their figures','The river stays as it is',(s,n)=>{n.corr+=.03;s.mod(n,'pol',.08,60,'the river');if(s.r.chance(.35)){own(s,n).mom-=.2;s.emit('toast','A lab abroad tested the water. It is bad.')}}]]},
 heir:{w:(s,n)=>n.gov==='mon'?.6:0,t:()=>'The heir to the throne wants to marry a bus driver',x:()=>'They met in a snowstorm, when the royal car broke down. The palace is asking what the government thinks, which has not happened in a century.',o:[
  ['Bless it','The country swoons',(s,n)=>{s.mod(n,'hap',2.2,8,'the royal wedding');bl(n,'youth',5);bl(n,'retire',4);bl(n,'rural',-3)}],
  ['Suggest a long engagement','Nobody is pleased, nobody is angry',(s,n)=>{bl(n,'mid',1)}],
  ['Advise against it','Tradition holds',(s,n)=>{bl(n,'rural',6);bl(n,'youth',-8);n.pride=C(n.pride+2,-80,80)}]]},
 games:{w:(s,n)=>n.ec.tre>pct(n,5)&&reg(s,n,x=>x.id!==n.cap).length?.5:0,set:(s,n)=>({r:reg(s,n,x=>x.id!==n.cap).sort((a,b)=>b.pop-a.pop)[s.r.i(0,1)]?.id??n.cap}),t:(s,n,d)=>`${s.S.R[d.r].nm} could host the Meridian Games`,x:()=>'Three weeks of guests from every nation, and ten years of arguing about the stadium. Bids close on Monday.',o:[
  ['Bid for the Games','Expensive. Roads, pride and visitors',(s,n,d)=>{n.ec.tre-=pct(n,.45);const x=s.S.R[d.r];x.inf=C(x.inf+1.1,1,10);n.pride=C(n.pride+9,-80,80);s.mod(n,'conf',.025,24,'the Games');for(const b of s.live())if(b!==n)s.op(b.i,n.i,3)}],
  ['Share them with a neighbor','Half the cost, half the glory',(s,n)=>{n.ec.tre-=pct(n,.2);n.pride=C(n.pride+4,-80,80);const b=calm(s,n).sort((a,b)=>s.O(b.i,n.i)-s.O(a.i,n.i))[0];if(b){s.op(b.i,n.i,9);s.P(n.i,b.i).t*=.8}}],
  ['Let someone else pay','Sensible and dull',(s,n)=>{bl(n,'mid',2)}]]},
 council_:{w:(s,n)=>reg(s,n,x=>x.core!==n.i&&x.unr>.12).length?1.1:0,set:(s,n)=>({r:s.r.pick(reg(s,n,x=>x.core!==n.i&&x.unr>.12)).id}),t:(s,n,d)=>`${s.S.R[d.r].nm} asks for its own council`,x:()=>'They kept their language, their songs and a flag in every attic. Now they want a say over their schools and taxes.',o:[
  ['Grant it','Calmer streets there, grumbling here',(s,n,d)=>{const x=s.S.R[d.r];x.unr*=.35;x.yr=(x.yr||0)+40;x.ig=Math.min(1,(x.ig||0)+.3);n.pride=C(n.pride-5,-80,80);n.parties.forEach(p=>{if(p.id==='nat')p.mom+=.12})}],
  ['Send money and engineers','Costs money, buys time',(s,n,d)=>{n.ec.tre-=pct(n,.15);const x=s.S.R[d.r];x.inf=C(x.inf+.6,1,10);x.unr*=.7}],
  ['One country, one law','Pride now, trouble later',(s,n,d)=>{n.pride=C(n.pride+4,-80,80);const x=s.S.R[d.r];x.unr=C(x.unr+.18,0,1)}]]},
 list:{w:(s,n)=>n.camp&&s.S.me.office!=='strat'?1.4:0,t:()=>'A consultant offers you a list of undecided voters',x:()=>'Two million names, what they fear and when they are home. He will not say where it came from.',o:[
  ['Buy it','A real edge, if nobody finds out',(s,n)=>{const p=own(s,n);p.mom+=.24;n.corr+=.04;if(s.r.chance(.38)){p.mom-=.55;s.emit('toast','The list leaked, with your name on the receipt.')}}],
  ['Hand him to the police','Clean, and people notice',(s,n)=>{own(s,n).mom+=.06;n.corr=C(n.corr-.03,.02,1);bl(n,'mid',3)}],
  ['Show him the door','Nothing gained, nothing lost',()=>{}]]},
 ruins:{w:(s,n)=>calm(s,n).some(b=>!s.atWar(b.i)&&s.S.R.some(x=>x.owner===b.i&&x.dev>.42))?1.1:0,set:(s,n)=>{const b=s.r.pick(calm(s,n).filter(b=>!s.atWar(b.i)&&s.S.R.some(x=>x.owner===b.i&&x.dev>.42)));return{a:b.i,q:s.S.R.filter(x=>x.owner===b.i).sort((x,y)=>y.dev-x.dev)[0].id}},t:(s,n,d)=>`${s.S.R[d.q].nm} in ${s.n(d.a).name} lies in ruins`,x:()=>'Their hospitals are running on candles. Your rescue teams can be there before the second night.',o:[
  ['Send everyone we have','Costs money. They will not forget it',(s,n,d)=>{n.ec.tre-=pct(n,.12);s.mem(d.a,n.i,'aid',20,`${n.adj} rescue teams in ${s.year()}`,160);s.op(d.a,n.i,10);const x=s.S.R[d.q];x.dev*=.8;n.rep+=4;n.pride=C(n.pride+3,-80,80)}],
  ['Send blankets and a letter','Cheap and polite',(s,n,d)=>{n.ec.tre-=pct(n,.02);s.op(d.a,n.i,3)}],
  ['Look after our own','They will remember that too',(s,n,d)=>{s.op(d.a,n.i,-5);n.rep-=2;bl(n,'rural',2)}]]}
});
/* ================= god mode: more hands on the world ================= */
const G0=D.GODP,god0=M.god;
D.GODP={
 rain:['Good rains','Best harvest in years','f','Nature'],drought:['Drought','Fields crack and prices rise','nature','Nature'],storm:['Great storm','Batters a coast','smoke','Nature'],quake:['Earthquake','Ruins one region','pulse','Nature'],star:['Falling star','Levels a region and shakes its neighbors','strike','Nature'],plague:['Epidemic','Tests every hospital','health','Nature'],
 riches:['Buried riches','A new deposit appears','m','Fortune'],golden:['Golden age','Five years when everything goes right','star','Fortune'],spark:['Genius','A breakthrough arrives','spark','Fortune'],people:['Great migration','Families pour into this region','people','Fortune'],
 calm:['Calm hearts','Tension and unrest fade','peace','Hearts'],rage:['Old grudges','Neighbors remember everything','bolt','Hearts'],drums:['War drums','This nation attacks its worst rival','war','Hearts'],truce:['White flags','Ends every war this nation is in','flag','Hearts'],
 crown:['New leader','Another temper takes charge','vote','Power'],revolt:['Revolution','The government falls tonight','rally','Power'],rise:['Old flag','A fallen nation rises again here','home','Power']
};
/* returns a sentence when nothing can happen, so the player learns why */
M.god=function(k,r){const S=this.S,x=S.R[r],n=this.n(x.owner),R=this.r;
  if(k==='star'){x.dev=1;x.pop*=.6;x.fac*=.55;n.ec.shock+=.05;n.stab=C(n.stab-5,0,100);for(const e of this.G.adj[r])if(!e.sea){const y=S.R[e.r];y.dev=C(y.dev+.34,0,1);y.pop*=.95}for(const a of S.armies)if(a.r===r&&!a.f){a.u.forEach(u=>u.h*=.35);a.mor=.4}this.news('nature',n.i,`A Star Falls on ${x.nm}`,[`It crossed the sky at noon, brighter than the sun. Where the old market stood there is now a lake of glass.`,`Every capital has offered help. Astronomers say it was one in ten million. Nobody in ${n.name} finds that comforting.`],{i:3,r})}
  else if(k==='golden'){this.mod(n,'conf',.14,60,'golden age');this.mod(n,'hap',7,60,'golden age');this.mod(n,'stab',8,60,'golden age');n.ec.shock=0;n.ec.bub=0;n.ec.debt*=.8;n.pride=C(n.pride+20,-80,80);this.news('econ',n.i,`Golden Age Dawns in ${n.name}`,[`Orders are up, queues are down and strangers say good morning. Nobody can explain it, and nobody wants to.`,`Historians warn that such years end. They are not being invited to parties.`],{i:3,r:n.cap})}
  else if(k==='people'){const v=Math.max(1.2,x.pop*.3);x.pop+=v;n.hou=Math.max(0,n.hou-.08);this.news('lead',n.i,`Families Pour Into ${x.nm}`,[`${v.toFixed(1)} million people arrived in a single season, drawn by a rumor of work and good land.`,`Every spare room is taken. So is every open job.`],{i:2,r})}
  else if(k==='drums'){const b=this.live().filter(b=>b!==n&&!this.war(n.i,b.i)&&S.O[n.i][b.i]<30&&this.reach(n.i,b.i)).sort((a,b)=>this.P(n.i,b.i).t-S.O[n.i][b.i]-this.P(n.i,a.i).t+S.O[n.i][a.i])[0];if(!b)return`${n.name} has nobody within reach`;const W=this.casus(n.i,b.i).W.slice(0,2).map(w=>w[2]),g=this.claims(n.i,b.i)[0]||S.R.filter(y=>y.owner===b.i&&this.G.adj[y.id].some(e=>S.R[e.r].owner===n.i))[0]||S.R.find(y=>y.owner===b.i);this.declare(n.i,b.i,W.length?W:['a dream every general had on the same night'],g.id)}
  else if(k==='truce'){const L=this.warsOf(n.i);if(!L.length)return`${n.name} is not at war`;for(const w of L.slice())if(!w.world)this.endWar(w,{});if(L.some(w=>w.world))return 'World wars require a treaty, isolation after a strike or Council peace';for(const b of this.live())if(b!==n)this.P(n.i,b.i).t*=.7}
  else if(k==='crown'){const o=n.leader.nm;n.parties[n.pm].ld=this.person();this.newLeader(n);this.pickGoal(n);this.news('lead',n.i,`${n.leader.nm} Takes Over in ${n.name}`,[`${o} went to bed in charge and woke up retired. ${n.leader.nm}, called ${D.TRAIT[n.leader.k].n.replace('The ','the ')} by friends and enemies alike, has the keys now.`,`The new goal, aides say: ${this.goalText(n).charAt(0).toLowerCase()+this.goalText(n).slice(1)}.`],{i:2,r:n.cap})}
  else if(k==='revolt'){if(D.GOV[n.gov].demo)this.coup(n);else this.revolt(n)}
  else if(k==='rise'){const D_=S.N.filter(z=>!z.alive);if(!D_.length)return'No nation has fallen yet';const d=D_.find(z=>z.i===x.core)||D_[0];if(!this.revive(d,r))return`${n.name} is too small to lose ${x.nm}`}
  else{god0.call(this,k,r);if(k==='rain')this.news('nature',n.i,`Perfect Rains Fall on ${x.nm}`,[`Old farmers cannot remember a spring like it. The grain stands taller than the children.`],{i:2,r});if(k==='calm')this.news('peace',n.i,`A Strange Calm Settles Over ${n.name}`,[`Border guards on both sides have started sharing coffee. The angry posters are peeling, and nobody is replacing them.`],{i:2,r:n.cap});if(k==='rage')this.news('inc',n.i,`Old Wounds Open Around ${n.name}`,[`Nobody is sure who spoke first. By evening every border town had dug up a story about its neighbors.`],{i:2,r:n.cap})}
  this.mark();this.emit('map');return''};
/* exiles wait for a bad year, then go home */
M.exiles=function(){const S=this.S;for(const d of S.N){if(d.alive||S.day-(d.fell||0)<900)continue;const R=S.R.filter(x=>x.core===d.i&&x.owner===x.ctrl&&this.n(x.owner).alive&&x.unr>.2&&x.id!==this.n(x.owner).cap&&!this.atWar(x.owner)&&!(this.isMe(x.owner)&&x.unr<.34)).sort((a,b)=>b.unr-a.unr);if(R.length&&this.r.chance(.012+R[0].unr*.05+Math.max(0,50-this.n(R[0].owner).stab)*.002)&&this.revive(d,R[0].id))return}};
/* ---- small joins into the monthly round ---- */
const mm0=M.meMonth;M.meMonth=function(){mm0.call(this);if(this.S.me&&this.me.alive)this.ambMonth()};
const el0=M.meElection;M.meElection=function(res){el0.call(this,res);const me=this.S.me,a=me.amb;if(!a)return;if(a.k==='vote')a.c=me.office==='head'?a.c+1:0;if(a.k==='free'&&me.office==='head')a.c=1};
const th0=M.think;M.think=function(n){th0.call(this,n);if(this.isMe(n.i)&&this.S.me.office==='head'&&this.S.me.auTre)this.treasury(n,true)};
const up0=M.uprising;M.uprising=function(n,r){const o=this.n(r.core);if(r.core!==n.i&&!o.alive&&r.id!==n.cap&&!this.S.armies.some(a=>a.r===r.id&&a.n===n.i)&&this.r.chance(.45)&&this.revive(o,r.id))return;up0.call(this,n,r)};
})(globalThis.D=globalThis.D||{});
