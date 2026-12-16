/* checks for the playtest update of 2026-12-16: ceasefires, wars of choice and voters, bills against a party's beliefs, promises, the budget. usage: node test/playtest.js [worlds] */
const D=require('./eng')('new');const N=+process.argv[2]||16;
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1}else console.log('ok  ',m)};
const days=(s,d,f)=>{for(let i=0;i<d;i++){s.step();s.drain();if(f)f();else s.S.dec.length=0}};

/* a ceasefire holds: no battles start and no land changes hands between the two sides while it lasts */
{let cf=0,bad=0;for(let w=0;w<N*2;w++){const s=D.newGame({seed:'cf'+w,me:-1});const hold=(a,b)=>s.S.wars.some(W=>W.cf&&((W.A.includes(a)&&W.B.includes(b))||(W.A.includes(b)&&W.B.includes(a))));
  const cap=s.capture.bind(s),fi=s.fight.bind(s);s.capture=function(x,i){if(hold(i,x.ctrl))bad++;return cap(x,i)};s.fight=function(a,E,x,g,f){if(hold(a.n,E.length?E[0].n:x.ctrl))bad++;return fi(a,E,x,g,f)};
  const seen=new Set();days(s,360*30,()=>{for(const W of s.S.wars)if(W.cf&&!seen.has(W.id)){seen.add(W.id);cf++}})}
 ok(bad===0,`ceasefires hold: ${cf} ceasefires, ${bad} battles or captures during them`)}

/* starting a war does not make your own voters feel under threat; being attacked does */
{let agg=[],def=[];for(let w=0;w<N;w++){const s=D.newGame({seed:'wv'+w,me:-1});days(s,400);const L=s.live().filter(n=>!s.atWar(n.i));const a=L[0],b=L.find(n=>n!==a&&s.neigh(a.i).includes(n.i));if(!b)continue;s.declare(a.i,b.i,['a test'],s.S.R.find(x=>x.owner===b.i).id);agg.push(s.worries(a).security);def.push(s.worries(b).security)}
 const m=x=>x.reduce((p,q)=>p+q,0)/x.length;ok(m(agg)<.6&&m(def)>.85,`security worry: ${m(agg).toFixed(2)} for the side that attacked, ${m(def).toFixed(2)} for the side attacked`)}

/* with a majority, a bill against the ruling party's own beliefs is no longer a formality */
{const G={};for(let w=0;w<N*2;w++){const s=D.newGame({seed:'l'+w,me:w%6});const n=s.me;if(!D.GOV[n.gov].demo||s.S.me.office!=='head')continue;const P=n.parties[n.pm],ch=n.chamber;let left=ch-Math.ceil(ch*.54);P.seats=Math.ceil(ch*.54);const o=n.parties.filter(p=>p!==P);o.forEach((p,i)=>{p.seats=i===o.length-1?left:Math.floor(left/o.length*(1+(i%2?-.2:.2)));left-=p.seats});n.co=[];n.maj=true;
  for(const k of D.LAWK){if(k==='emerg')continue;const l=n.laws[k].l;for(const d of[-1,1]){const t=l+d;if(t<0||t>4)continue;const pr=D.lawPref(P.p,k)+s.circ(n,k)*.55,gain=Math.abs(l-pr)-Math.abs(t-pr),c=gain>.5?'toward':gain<-.5?'away':'neutral';(G[c]=G[c]||[]).push(s.whip(n,s.myBill(k,t)).odds)}}}
 const m=k=>G[k].reduce((p,q)=>p+q,0)/G[k].length;ok(m('away')<.7&&m('toward')>.9,`majority bills: ${(m('toward')*100).toFixed(0)}% odds with the party's beliefs, ${(m('away')*100).toFixed(0)}% against them`)}

/* promises: pacts already held count, conquered land is not growth, and a promise met in a term's last month is kept */
{const s=D.newGame({seed:'pr1',me:1}),n=s.me,me=s.S.me,e=n.ec,have=s.pacts(n);me.goals=[{k:'trade',x:'t',v:have+1,b:have},{k:'gdp',x:'g',v:e.gdp*1.09,b:e.gdp,R:s.S.R.filter(x=>x.ctrl===n.i&&x.owner===n.i).map(x=>x.id)}];me.gd=0;
 ok(Math.abs(s.goalP(me.goals[0])-have/(have+1))<1e-9,`trade promise counts the ${have} pacts already held`);
 const b=s.live().find(x=>x!==n&&s.neigh(n.i).includes(x.i)),R=s.S.R.filter(x=>x.owner===b.i&&x.id!==b.cap&&s.G.adj[x.id].some(q=>s.S.R[q.r].owner===n.i)).slice(0,2);for(const x of R)s.cede(x,n.i,b.i);days(s,180);
 const raw=Math.min(1,(e.gdp-me.goals[1].b)/(me.goals[1].v-me.goals[1].b)),adj=s.goalP(me.goals[1]);ok(adj<raw||raw<=0,`growth promise leaves out ${R.length} annexed regions: ${(adj*100).toFixed(0)}% against ${(raw*100).toFixed(0)}% on raw GDP`)}
{let met=0,lost=0;for(let w=0;w<N;w++){const s=D.newGame({seed:'p'+w,me:w%6});s.S.me.auto=1;const me=s.S.me,el=s.meElection.bind(s);s.meElection=function(r){const d=me.goals.filter(g=>!g.dn&&s.S.day-me.gd>60&&s.goalP(g)>=1).map(g=>g.x);met+=d.length;const out=el(r),k=me.rec[me.rec.length-1].k;lost+=d.filter(x=>!k.includes(x)).length;return out};
  days(s,360*9,()=>{while(s.S.dec.length)s.decide(0)})}
 ok(lost===0,`promises met in a term's last month: ${met}, lost ${lost}`)}

/* recruits and building sites are counted in the money that leaves the treasury */
{const s=D.newGame({seed:'bk1',me:2}),n=s.me,e=n.ec;days(s,40);const c=s.uCost(n,'inf');n.mil.man+=50;n.mil.arms+=50;n.ec.tre+=c;s.recruit(n,'inf');days(s,31);ok(Math.abs((e.ob.rec||0)-c)<1e-9&&s.flow(n)<e.rev-e.exp,`a recruit shows in the books: ${D.money(e.ob.rec||0)} last month, monthly figure ${D.money(s.flow(n))}`)}
