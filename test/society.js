/* leaders and succession, voters and electoral votes, sports, currencies and civil wars. usage: node test/society.js [worlds] */
const D=require('./eng')('new'),N=+process.argv[2]||10;
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1}else console.log('ok  ',m)};
const run=(s,d)=>{for(let i=0;i<d;i++){s.step();s.drain();const m=s.S.me;if(m){if(m.side)s.pickSide(false);if(m.pass)delete m.pass;while(s.S.dec.length)s.decide(0)}}};
const world=(sd,gov,o={})=>{for(let k=0;k<40;k++){const p=D.newGame({seed:sd+k,me:-1,shape:6}),n=p.S.N.find(n=>n.gov===gov&&p.own(n.i).length>6);if(n)return D.newGame({seed:sd+k,me:n.i,shape:6,...o})}};

/* ---- the map ---- */
{const s=D.newGame({seed:'map',me:-1,shape:6});ok(s.live().length===20&&s.G.oceans.length===6,`${s.live().length} nations and ${s.G.oceans.length} oceans in a new campaign`)}

/* ---- leaders ---- */
{const s=world('line','pres'),n=s.me,a=s.age(n.leader),line=s.succession(n),old=n.leader.nm;
 ok(line.length===7&&line[0].title==='Vice President'&&new Set(line.map(x=>x.p.nm)).size===7,`seven people in line, ${line[0].title} first`);
 s.leaderGone(n,'age');const p=s.S.me.pass;
 ok(n.leader.nm===line[0].p.nm&&p.nm===old&&p.heir.nm===n.leader.nm&&s.S.me.n===n.i,'when the leader dies the next in line takes over and the player carries on');
 ok(s.succession(n)[0].p.nm!==n.leader.nm,'and somebody new is appointed to the empty seat');
 delete s.S.me.pass;const b=s.age(n.leader);run(s,720);ok(s.age(s.me.leader)>=18&&(s.me.leader.nm!==line[0].p.nm||s.age(s.me.leader)===b+2),`leaders grow old (${b}, then ${s.age(s.me.leader)})`);
 s.S.me.pc=100;s.S.me.office==='head'&&(()=>{const c=s.shortlist(s.me,'deputy')[1].nm;ok(s.appoint(s.me,'deputy',1)&&s.succession(s.me)[0].p.nm===c,'a new vice president moves to the front of the line')})()}
{let old=0,all=0,ages=[];for(let w=0;w<N;w++){const s=D.newGame({seed:'age'+w,me:-1,shape:6}),g=s.leaderGone.bind(s);s.leaderGone=(n,how,x)=>{all++;if(how==='age'||how==='ill'){old++;ages.push(s.age(n.leader))}return g(n,how,x)};run(s,360*12)}
 ages.sort((a,b)=>a-b);ok(old>0&&ages[old>>1]>60&&ages[old-1]<105,`${old} of ${all} leaders who left without an election died naturally, half of them after ${ages[old>>1]}`)}

/* ---- voters ---- */
{let f=0,m=0,k=0;for(let w=0;w<N;w++){const s=D.newGame({seed:'v'+w,me:-1,shape:6});for(const n of s.live()){const T=D.sum(['f','m'].map(x=>D.sum(D.FOLKS.map(q=>n.folk.mix[x][q]))));if(Math.abs(T-2)>1e-6)k++;if(n.gov!=='pres')continue;const d=n.parties.findIndex(p=>p.id==='dem'),r=n.parties.findIndex(p=>p.id==='rep');if(d<0||r<0)k++;f+=s.bySex(n,'f').v[d]-s.bySex(n,'f').v[r];m+=s.bySex(n,'m').v[d]-s.bySex(n,'m').v[r]}}
 ok(k===0,'every union of states has Democrats and Republicans, and every person is counted once');ok(f>m,'women there lean further left than men')}
{let bad=0,el=0,flip=0,decided=0;for(let w=0;w<N;w++){const s=world('us'+w+'-','pres'),n=s.me,t=s.tally(n),c=t.states;if(D.sum(c.map(x=>x.ev))!==n.chamber+2*c.length||t.need!==Math.floor(t.total/2)+1||D.sum(t.ev)!==t.total)bad++;
  for(let i=0;i<n.parties.length;i++){el++;const a=s.tally(n,{ballot:{p:i}});if(a.ev[i]<t.ev[i]||a.pop[i]<=t.pop[i])bad++;if(a.states.some((x,j)=>x.win!==c.find(z=>z.r===x.r).win))flip++;if(a.win!==t.win)decided++}}
 ok(bad===0,`electoral votes add up, and your ballot always helps the party you pick (${flip} of ${el} ballots flipped a state, ${decided} decided the election)`)}
{const s=world('bal','pres'),n=s.me;let d=0;while(!s.S.dec.some(x=>x.k==='ballot')&&d++<2000){s.step();s.drain();if(s.S.me.pass)delete s.S.me.pass;if(s.S.me.side)s.pickSide(false);while(s.S.dec.length&&s.S.dec[0].k!=='ballot')s.decide(0)}
 const el=n.nextEl;s.decide(0);ok(n.nextEl>el&&s.drain().some(e=>e.t==='election'),'on Election Day you are asked for your vote, and the count follows')}
{const g={dem:0,rep:0,o:0};for(let w=0;w<N;w++){const s=D.newGame({seed:'cal'+w,me:-1,shape:6});for(let d=0;d<360*12;d++){s.step();for(const e of s.drain())if(e.t==='election'&&e.x.us){const id=s.n(e.x.n).parties[e.x.pm].id;g[g[id]===undefined?'o':id]++}}}
 const t=g.dem+g.rep+g.o;ok(Math.abs(g.dem-g.rep)<t*.22&&g.o<t*.05,`neither party is favored: ${g.dem} Democratic wins, ${g.rep} Republican, ${g.o} other`)}

/* ---- sports ---- */
{let bad=0;for(let w=0;w<N;w++){const s=D.newGame({seed:'sp'+w,me:-1,shape:6});for(const n of s.live())if((s.sports(n).k==='fb')!==(n.gov==='pres'))bad++;for(let q=0;q<17;q++){run(s,30);for(const n of s.live())for(const l of D.LVS)s.seasonStage(n,l)}for(const n of s.live())for(const l of D.LVS)if(!s.sports(n).won.some(x=>x.lv===l)&&n.sport.k)bad+=n.rebel||n.lastCiv?0:1}
 ok(bad===0,'football in the States, soccer everywhere else, and a champion at all three levels every year')}
{const s=world('fin','parl'),n=s.me;let d=0;while(!(s.league(n,'hs').fin&&!s.league(n,'hs').fin.s)&&d++<500)run(s,1);const v=n.blocs.youth.v[s.S.me.party],g=s.settleFinal(n,'hs',[3,1,'']);s.earned('hs',true);ok(g.ch===g.fin.a&&n.blocs.youth.s>=0&&n.blocs.youth.v[s.S.me.party]>=v,'a final you win yourself is the score that counts, and the young notice');
 s.S.me.pc=50;const q=n.sport.q.hs;s.fundSport(n,'hs',3);run(s,720);const hi=s.sports(s.me).q.hs;s.fundSport(s.me,'hs',0);run(s,720);ok(hi>q&&s.sports(s.me).q.hs<hi,`money builds a program and cuts sink it (${q.toFixed(0)}, ${hi.toFixed(0)}, ${s.sports(s.me).q.hs.toFixed(0)})`)}

/* ---- currencies ---- */
{let top=0,bad=0;for(let w=0;w<N*2;w++){const s=D.newGame({seed:'fx'+w,me:-1,shape:6}),L=s.live().slice().sort((a,b)=>b.ec.gdp-a.ec.gdp);if(s.coinValue(L[0])>=Math.max(...L.map(n=>s.coinValue(n)))-1e-9)top++;if(s.zones().length!==2)bad++;for(const a of L)for(const b of L)if(a!==b&&!s.war(a.i,b.i)&&!s.P(a.i,b.i).sa&&!(s.access(a.i,b.i)>0))bad++}
 ok(top>=N*1.7,`the biggest economy has the strongest money in ${top} of ${N*2} worlds`);ok(bad===0,'two shared currencies on day one, and everyone can trade unless there is a war or sanctions')}
{const s=world('zone','parl'),n=s.me;if(s.zoneOf(n.i))s.S.me.pc=100,s.quitZone();const z=s.zones()[0];s.S.me.pc=100;const a=s.access(n.i,z.ids[0]),own=s.coinValue(n);s.joinZone(n,z);s.cache.edge=null;run(s,30);
 ok(s.coinName(n)===z.nm&&s.coinValue(n)===z.v&&!s.bankOrder(n,'up'),'joining a union gives you its money and takes away your interest rate');
 s.S.me.pc=100;ok(s.quitZone()&&s.coinName(n)===n.cur&&!s.zoneOf(n.i),'leaving gives both back')}

/* ---- civil war ---- */
{const end={};let bad=0,k=0;for(let w=0;w<N*2;w++){const s=D.newGame({seed:'cw'+w,me:-1,shape:6}),n=s.live().filter(n=>s.own(n.i).length>6)[w%5],pop=s.pop(n.i),R=s.own(n.i).length,d=s.civilWar(n,'a test');if(!d){bad++;continue}k++;
  if(Math.abs(s.pop(n.i)+s.pop(d.i)-pop)>1e-6||s.own(n.i).length+s.own(d.i).length!==R||!s.war(n.i,d.i)||s.S.R[n.cap].owner!==n.i||s.S.R[d.cap].owner!==d.i)bad++;
  const e=s.civilEnd.bind(s);s.civilEnd=(q,how)=>{if(q.civil.n===n.i)end[how]=(end[how]||0)+1;return e(q,how)};run(s,360*6);for(const z of s.live())if(!s.own(z.i).length||s.S.R[z.cap].owner!==z.i)bad++}
 ok(bad===0,`${k} civil wars: land and people split cleanly, and nobody is left without a capital. Endings ${JSON.stringify(end)}`)}
{const s=world('me','pres'),n=s.me,nm=n.leader.nm,d=s.civilWar(n,'a test');ok(s.S.me.side&&s.pickSide(true)&&s.me===d&&d.leader.nm===nm&&s.S.me.office==='head','you can lead the rebels, as yourself')}
{const s=D.newGame({seed:'save',me:2,shape:6});run(s,900);const t=JSON.parse(JSON.stringify(s.save())),b=new D.Sim(t,D.genGeo(t.seed,t.shape,t.extension));run(s,400);run(b,400);const q=z=>JSON.stringify([z.S.day,z.S.N.map(n=>[n.ec.gdp,n.leader.nm,n.fx.v,n.sport.q])]);ok(q(s)===q(b),'a saved game continues exactly as if it had never been closed')}
