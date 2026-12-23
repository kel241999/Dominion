/* ==== folk.js ==== Men and women, what moves them, and how they vote.
   Seven kinds of people in every nation: three lean left, three lean right, one decides elections. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.FOLK={
  reform:{n:'Reformers',w:-1,s:'Fair chances, schools and change',p:{econ:-.5,auth:-.35,hawk:-.25,green:.25},c:{health:1,edu:.9,welf:.6,free:.6,house:.6,jobs:.5,war:.4},ask:'services'},
  union:{n:'Organizers',w:-1,s:'Good wages, unions and a safety net',p:{econ:-.7,auth:.02,hawk:-.1,green:-.02},c:{jobs:1.3,wage:.8,prices:.9,health:.6,income:.8,welf:.5,food:.9},ask:'jobs'},
  free:{n:'Free spirits',w:-1,s:'Personal freedom, art and clean air',p:{econ:-.2,auth:-.75,hawk:-.45,green:.6},c:{free:1.2,env:.9,war:.9,draft:.9,house:.5,edu:.5},ask:'freedom'},
  prag:{n:'Pragmatists',w:0,s:'Whatever works. They swing elections',p:{econ:.04,auth:0,hawk:0,green:.03},c:{jobs:.9,prices:1,income:1,safe:.5,health:.5,food:1,power:.8},ask:'prices'},
  self:{n:'Self-starters',w:1,s:'Small business, low taxes and hard work',p:{econ:.75,auth:-.1,hawk:.05,green:-.25},c:{tax:1.3,corp:.6,income:1.2,prices:.9,trade:.4,power:.8},ask:'prices'},
  trad:{n:'Traditionalists',w:1,s:'Faith, family and steady values',p:{econ:.25,auth:.65,hawk:.15,green:-.05},c:{safe:.9,pride:.6,prices:.9,health:.4,tax:.5,food:.8},ask:'pride'},
  guard:{n:'Protectors',w:1,s:'Safe streets, secure borders, a strong army',p:{econ:.2,auth:.45,hawk:.65,green:-.2},c:{army:1.1,safe:1.1,pride:.9,prices:.6,jobs:.5},ask:'security'}
};
const KIND=D.FOLKS=Object.keys(D.FOLK),SHARE=.45;
/* how far a platform sits to the left (below zero) or the right */
D.wing=p=>p.id==='dem'?-.5:p.id==='rep'?.5:C(.5*p.p.econ+.3*p.p.auth+.25*p.p.hawk-.3*p.p.green,-1,1);
/* Same baseline for both major parties. Smaller parties face a single-winner penalty. */
D.EVEN=p=>p.minor?2.9:0;
D.wingName=w=>w<-.12?'Left wing':w>.12?'Right wing':'Center';
D.short=p=>({'Democratic Party':'Democrats','Republican Party':'Republicans'})[p.nm]||p.nm;

/* ================= two parties for the States ================= */
/* A union of states votes like the United States: Democrats, Republicans, and a few who try anyway */
M.twoParty=function(n){
  const label=()=>{for(const p of n.parties)p.minor=n.gov!=='pres'||['dem','rep'].includes(p.id)?0:1};
  if(n.gov!=='pres'||n.parties.some(p=>p.id==='dem')&&n.parties.some(p=>p.id==='rep')){label();return}
  const mine=this.isMe(n.i)?this.S.me.party:-1,have=id=>n.parties.some(p=>p.id===id);
  const turn=(p,id)=>{
    const I=D.IDEO[id],named=D.IDEO[p.id]?.names.includes(p.nm);
    for(const a of D.AX)p.p[a]=C(p.p[a]*.35+I.p[a]*.65,-1,1);
    p.id=id;p.c=I.c;p.minor=0;
    /* a party you named yourself keeps its name */
    if(p.i!==mine||named){p.nm=I.names[0];p.sh=id==='dem'?'DEM':'REP'}
  };
  const pick=side=>n.parties.filter(p=>!['dem','rep'].includes(p.id)&&D.wing(p)*side>-.05).sort((a,b)=>(b.i===mine)-(a.i===mine)||b.sup+b.seats/200-a.sup-a.seats/200)[0];
  for(const [id,side] of [['dem',-1],['rep',1]]){
    if(have(id))continue;
    const p=pick(side);
    if(p){turn(p,id);continue}
    const r=new D.Rng(this.S.seed+'/twoparty/'+n.i+id),q=this.mkParty(n,id,n.parties.length,r,()=>r.pick(D.FIRST)+' '+r.pick(D.LAST));
    q.sh=id==='dem'?'DEM':'REP';n.parties.push(q);
    /* the newcomer takes its share from everybody else */
    const join=v=>{const t=D.sum(v)+.2;return [...v,.2].map(x=>x/t)};
    for(const k in n.blocs)n.blocs[k].v=join(n.blocs[k].v);
    if(n.folk)for(const k of KIND)n.folk.v[k]=join(n.folk.v[k]);
  }
  label();
};

/* ================= the people ================= */
M.folk=function(n){
  const P=n.parties.length;let f=n.folk;
  if(!f){
    const r=new D.Rng(this.S.seed+'/folk/'+n.i),base={reform:.15,union:.15,free:.125,prag:.18,self:.13,trad:.135,guard:.13},mix={f:{},m:{}};
    /* men and women rarely split the same way. In the States women lean left and men lean right, as in recent U.S. elections.
       Elsewhere it can go either way */
    const gap=n.gov==='pres'?r.r(.07,.15):r.r(-.1,.14);
    for(const k of KIND){
      const b=base[k]*r.r(.78,1.26),w=D.FOLK[k].w,j=r.r(-.05,.05);
      mix.f[k]=b*(1-w*gap+j);mix.m[k]=b*(1+w*gap-j);
    }
    f=n.folk={w:+r.r(.501,.515).toFixed(4),mix,v:{},tilt:{f:[],m:[]},fire:{}};
    for(const k of KIND)f.v[k]=n.parties.map(p=>p.sup||1/P);
  }
  for(const s of ['f','m']){const t=D.sum(KIND.map(k=>f.mix[s][k]));for(const k of KIND)f.mix[s][k]/=t}
  for(const k of KIND)while(f.v[k].length<P)f.v[k].push(.05);
  for(const s of ['f','m'])while(f.tilt[s].length<P)f.tilt[s].push(0);
  return f;
};
/* share of the whole country that is, say, a woman and a Traditionalist */
const slice=(f,s,k)=>(s==='f'?f.w:1-f.w)*f.mix[s][k];
const turnout=(n,f,k,s)=>C(.5+Math.abs((f.mood?.[k]??50)-50)/140+(D.FOLK[k].w?.05:-.02)+(f.fire[k]||0)+(f.fire[s]||0),.25,.95);
/* men, women and each personality: who they back right now, and how many will show up */
M.bySex=function(n,s){
  const f=this.folk(n),v=n.parties.map(()=>0);let t=0,all=0;
  for(const k of KIND){
    const w=slice(f,s,k),c=turnout(n,f,k,s);all+=w;t+=w*c;
    f.v[k].forEach((x,i)=>{v[i]+=w*c*x*Math.max(.1,1+(f.tilt[s][i]||0))});
  }
  const T=D.sum(v)||1;
  return {v:v.map(x=>x/T),turn:t/all,share:all,left:D.sum(KIND.filter(k=>D.FOLK[k].w<0).map(k=>f.mix[s][k])),right:D.sum(KIND.filter(k=>D.FOLK[k].w>0).map(k=>f.mix[s][k]))};
};
/* left minus right across everybody, in points */
M.leaning=function(n){const f=this.folk(n);return 100*D.sum(['f','m'].flatMap(s=>KIND.map(k=>slice(f,s,k)*D.FOLK[k].w)))};

const polls=M.polls;
M.polls=function(n,inst){
  polls.call(this,n,inst);
  const f=this.folk(n),demo=D.GOV[n.gov].demo,c=this.conds(n),w=n.iss,lp=this.lawPos(n);
  const tire=C((this.S.day-(n.ten??n.since??0))/360*.022,0,.18);
  f.mood??={};
  for(const k of KIND){
    const F=D.FOLK[k];
    let m=n.hap;for(const a of D.AX)m+=9*F.p[a]*lp[a];for(const q in F.c)m+=3*F.c[q]*c[q];
    m=C(m,3,97);f.mood[k]=inst||f.mood[k]===undefined?m:f.mood[k]+(m-f.mood[k])*.12;
    const mood=f.mood[k];
    const u=n.parties.map(p=>{
      const g=this.inGov(n,p.i);
      let v=(this.borderParty(n,p)&&F.w>0?(n.hz?.pressure||0)*.009:0)-2.7*D.pdist(F.p,p.p)+p.mom+p.cha*.25-(p.i===n.pm&&demo?tire:0)-(n.gov==='pres'?D.EVEN(p):0);
      for(const q in w)v+=w[q]*(D.RIDE[q][p.id]||0)*(q===F.ask?1.9:1.1);
      v+=g?(mood-50)/50*(p.i===n.pm?1.6:.9):(50-mood)/50*.5;
      for(const x of p.pen)v+=x.w*Math.pow(.5,(this.S.day-x.d)/30/x.h);
      /* two big parties: no group votes as one, so nobody is ever written off */
      return Math.exp(v*(n.gov==='pres'?.9:1.55));
    }),t=D.sum(u);
    f.v[k]=u.map((x,i)=>+(inst?x/t:(f.v[k][i]??0)+(x/t-(f.v[k][i]??0))*.16).toFixed(4));
  }
  const A=this.bySex(n,'f'),B=this.bySex(n,'m'),a=A.share*A.turn,b=B.share*B.turn;
  n.parties.forEach((p,i)=>{p.sup=(1-SHARE)*p.sup+SHARE*(A.v[i]*a+B.v[i]*b)/(a+b)});
  // Carry part of the last mandate into the polls, with a limited approval effect.
  if(demo&&!inst){
    const P=n.parties,prior=n.elog?.length&&P.every(p=>Number.isFinite(p.last));
    const weight=P.map(p=>((prior?.82:1)*p.sup+(prior?.18*p.last:0))*
      (p.i===n.pm?1+C((n.appr-45)*.006,-.14,.15):1));
    const total=D.sum(weight);
    if(total>0)P.forEach((p,i)=>p.sup=weight[i]/total);
  }
  n.turn=(1-SHARE)*n.turn+SHARE*(a+b);
};
/* lives change people, slowly: long wars make Protectors, good schools make Free spirits, hard times make Organizers */
M.folkMonth=function(n){
  const f=this.folk(n),w=n.iss||{},L=k=>n.laws[k].e;
  const pull={reform:1+.3*(w.services||0),union:1+.35*(w.jobs||0),free:1+.12*(L('lib')-2)+.08*(n.edu-2),prag:1,self:1+C(n.ec.grow,-4,6)*.03,trad:1-.05*(n.edu-2),guard:1+.4*(w.security||0)};
  for(const s of ['f','m'])for(const k of KIND)f.mix[s][k]*=1+(pull[k]-1)*.004;
  for(const s of ['f','m']){const t=D.sum(KIND.map(k=>f.mix[s][k]));for(const k of KIND)f.mix[s][k]=+(f.mix[s][k]/t).toFixed(5)}
  for(const s of ['f','m'])f.tilt[s]=f.tilt[s].map(x=>+(x*.95).toFixed(4));
  for(const k in f.fire){f.fire[k]*=.93;if(f.fire[k]<.004)delete f.fire[k]}
};

/* ================= states and electoral votes ================= */
const votes=x=>x.pop*1e6*.7;
M.states=function(n){
  const R=this.S.R.filter(x=>x.owner===n.i),G=this.G.land;if(!R.length)return[];
  const avg=f=>D.sum(R.map(x=>f(x)*x.pop))/D.sum(R.map(x=>x.pop)),big=D.sum(R.map(x=>Math.pow(x.pop,.85))),city=x=>x.fac/Math.max(.1,x.pop)+.06*x.inf+(x.id===n.cap?.25:0),land=x=>x.farm/Math.max(.1,x.pop);
  const cm=avg(city),lm=avg(land);
  /* cities and ports lean left, farm country and border towns lean right, and every state has its own history */
  const raw=R.map(x=>-.9*Math.tanh((city(x)-cm)*2)+.6*Math.tanh((land(x)-lm)*.9)-(G[x.id].coast?.14:0)+(x.fort>1.5?.14:0)+new D.Rng(this.S.seed+'/state/'+x.id).gauss(0,.42));
  const mid=D.sum(R.map((x,i)=>raw[i]*x.pop))/D.sum(R.map(x=>x.pop));
  const L=R.map((x,i)=>({r:x.id,nm:x.nm,pop:x.pop,lean:C(raw[i]-mid,-1.5,1.5),shut:x.ctrl!==n.i,q:n.chamber*Math.pow(x.pop,.85)/big}));
  /* house seats follow people, a little gently so one giant city cannot decide everything, and every state gets two more for its senators */
  for(const s of L)s.h=Math.max(1,Math.floor(s.q));
  let left=n.chamber-D.sum(L.map(s=>s.h));const ord=L.slice().sort((a,b)=>(b.q-b.h)-(a.q-a.h));
  for(let i=0;left>0&&i<999;i++,left--)ord[i%ord.length].h++;
  for(let i=0;left<0&&i<999;i++){const s=ord[ord.length-1-i%ord.length];if(s.h>1){s.h--;left++}}
  for(const s of L)s.ev=s.h+2;
  return L.sort((a,b)=>b.ev-a.ev);
};
M.homeState=function(n){return n.cap};
/* count the votes, state by state. Noise comes from the election's own seed, so a count can be run twice to ask "what if" */
M.tally=function(n,o={}){
  const r=new D.Rng([this.S.seed,'ballots',n.i,n.nextEl,n.tid].join('/')),P=n.parties,W=P.map(D.wing),still=o.still;
  const nat=P.map(p=>{const g=C(r.gauss(0,.01),-.02,.02);return Math.max(.0005,p.sup*this.voteFactor(n,p)*(still?1:1+g))});
  const ev=P.map(()=>0),seats=P.map(()=>0),pop=P.map(()=>0),won=P.map(()=>0);
  const L=this.states(n).map(s=>{
    const shock=P.map(()=>C(r.gauss(0,.016),-.035,.035)),cast=r.r(.98,1.02);
    let v=P.map((p,i)=>nat[i]*Math.exp(W[i]*s.lean*.62+(still?0:shock[i])));
    let t=D.sum(v);v=v.map(x=>x/t);
    if(o.ballot&&!s.shut){
      /* a leader's own vote is front-page news, most of all at home */
      const k=o.ballot.p,g=(s.r===this.homeState(n)?.025:.005)*(o.ballot.m||1),q=Math.max(.001,v[k]+g),z=(1-q)/Math.max(.001,1-v[k]);
      v=v.map((x,i)=>i===k?q:x*z);
    }
    const n0=s.shut?0:Math.round(votes(s)*C(n.turn*1.05+.08,.4,.9)*cast),c=v.map(x=>Math.round(x*n0));
    const rank=v.map((x,i)=>i).sort((a,b)=>v[b]-v[a]);
    c.forEach((x,i)=>pop[i]+=x);
    if(!s.shut){
      ev[rank[0]]+=s.ev;won[rank[0]]++;
      /* single-member districts reward the winner */
      const u=v.map(x=>Math.pow(x,1.7)*(x>.1?1:0)),T=D.sum(u)||1,a=u.map(x=>x/T*s.h),k=a.map(Math.floor);let rest=s.h-D.sum(k);
      for(const i of a.map((x,i)=>i).sort((x,y)=>(a[y]-k[y])-(a[x]-k[x])))if(rest-->0)k[i]++;
      k.forEach((x,i)=>seats[i]+=x);
    }
    return {...s,v,c,win:s.shut?-1:rank[0],gap:v[rank[0]]-v[rank[1]??0],by:c[rank[0]]-c[rank[1]??0]};
  });
  const total=D.sum(L.filter(s=>!s.shut).map(s=>s.ev)),need=Math.floor(total/2)+1,T=D.sum(pop)||1;
  const top=ev.map((x,i)=>i).sort((a,b)=>ev[b]-ev[a]||pop[b]-pop[a]);
  let win=top[0],house=false;
  /* nobody reached a majority: the House picks between the top two, one vote per state */
  if(ev[win]<need&&top.length>1){house=true;win=won[top[0]]!==won[top[1]]?(won[top[0]]>won[top[1]]?top[0]:top[1]):seats[top[0]]>=seats[top[1]]?top[0]:top[1]}
  const lost=n.chamber-D.sum(seats);if(lost>0)seats[win]+=lost;
  return {states:L,ev,need,total,pop:pop.map(x=>x/T),votes:pop,seats,win,house,split:pop.indexOf(Math.max(...pop))!==win};
};
/* in the States the president is elected separately, so a president can face a hostile Congress for a whole term */
M.formPres=function(n,win,quiet){
  const P=n.parties,maj=Math.floor(n.chamber/2)+1;
  n.pm=win;n.co=[];
  let s=P[win].seats;
  for(const p of P.filter(p=>p.minor&&p.seats&&D.pdist(p.p,P[win].p)<.62).sort((a,b)=>b.seats-a.seats))if(s<maj){n.co.push(p.i);s+=p.seats}
  if(s<maj)n.co=[];
  n.maj=s>=maj;n.coh=72-n.co.length*5+(n.maj?0:-6);n.since=this.S.day;n.tid++;n.cd.law=this.S.day+60;
  if(!quiet){this.newLeader(n);n.nextEl=this.S.day+n.term}
  return {f:P[win],ok:n.maj};
};

/* start a campaign at the head of either big party. Seeded, so the preview and the real thing agree */
M.takeLead=function(n,id){
  const p=n.parties.find(p=>p.id===id);if(!p||n.gov!=='pres'||this.S.day||p.i===n.pm)return false;
  const r=new D.Rng([this.S.seed,'lead',n.i,id].join('/')),k=r.pick(id==='dem'?['reformer','idealist','planner','guardian']:['merchant','guardian','hawk','planner']),{agg,cau,hon,opn,amb}=D.TRAIT[k];
  const old=n.parties[n.pm],s=old.seats;old.seats=p.seats;p.seats=s;[old.sup,p.sup]=[p.sup,old.sup];
  n.pm=p.i;n.co=[];n.leader={nm:p.ld,k,t:{agg,cau,hon,opn,amb},d:0,p:p.i};delete n.line;delete n.executive;this.vital(n);
  for(const b of Object.values(n.blocs))[b.v[old.i],b.v[p.i]]=[b.v[p.i],b.v[old.i]];
  for(const q of D.FOLKS){const v=this.folk(n).v[q];/* the country stays itself, the winner changes */v[p.i]=+(v[p.i]*1.12).toFixed(4)}
  return true;
};
/* how each group voted, scaled to the real result */
M.exitPoll=function(n,v){
  const f=this.folk(n),P=n.parties,k=P.map((p,i)=>v[i]/Math.max(.001,p.sup)),fix=a=>{const b=a.map((x,i)=>x*k[i]),t=D.sum(b)||1;return b.map(x=>+(x/t).toFixed(4))};
  const A=this.bySex(n,'f'),B=this.bySex(n,'m');
  return {f:fix(A.v),m:fix(B.v),tf:A.turn,tm:B.turn,by:Object.fromEntries(KIND.map(q=>[q,fix(f.v[q])]))};
};

/* ================= your own ballot ================= */
/* kept on the player: {el: election day, p: party or -1 for staying home} */
M.myBallot=function(){const m=this.S.me,n=this.me;return m&&m.vote&&m.vote.el===n.nextEl?m.vote:null};
M.castBallot=function(p){
  const m=this.S.me,n=this.me;
  if(!m||!D.GOV[n.gov].demo||this.myBallot())return false;
  m.vote={el:n.nextEl,p,d:this.S.day};
  const own=n.parties[m.party],f=this.folk(n);
  if(p<0){for(const k of KIND)if(Math.sign(D.FOLK[k].w)===Math.sign(Math.round(D.wing(own)*4)))f.fire[k]=(f.fire[k]||0)-.02;return true}
  if(p!==m.party){
    /* crossing the aisle costs you at home and wins you the middle */
    f.v.prag=f.v.prag.map((x,i)=>i===m.party?x+.08*(1-x):x*.92);
    m.pc=C(m.pc+10,0,150);own.pen.push({w:-.05,d:this.S.day,h:10,x:'a leader who voted for the other side'});
  }
  return true;
};
/* what the count would have been without you */
M.ballotStory=function(n,us,ballot){
  if(!ballot)return null;
  const P=n.parties,t=us||null;
  if(t){
    const no=this.tally(n),flips=t.states.filter((s,i)=>{const o=no.states.find(z=>z.r===s.r);return o&&o.win!==s.win});
    const home=t.states.find(s=>s.r===this.homeState(n));
    return {p:ballot.p,home:home?{nm:home.nm,win:home.win,by:home.by}:null,flips:flips.map(s=>({nm:s.nm,ev:s.ev})),decided:no.win!==t.win};
  }
  return {p:ballot.p};
};
D.DEC.ballot={
  t:(s,n)=>'Election Day in '+n.name,
  x:(s,n)=>{const P=n.parties.slice().sort((a,b)=>b.sup-a.sup);return `The polls are open and the cameras are waiting outside yours. ${P[0].nm} stands at ${Math.round(P[0].sup*100)}% and ${P[1].nm} at ${Math.round(P[1].sup*100)}%. Who gets your vote?`},
  o:[0,1,2,3,4,5].map(i=>['Vote','',(s,n)=>{const P=s.onBallot(n);s.castBallot(P[i]?P[i].i:-1);s.election(n)},(s,n)=>i<=s.onBallot(n).length])
};
M.onBallot=function(n){return n.parties.slice().sort((a,b)=>(a.minor||0)-(b.minor||0)||b.sup-a.sup)};

/* ================= getting to know them ================= */
M.meetVoters=function(s,k){
  const m=this.S.me,n=this.me,f=this.folk(n),p=m.party,fit=1-D.pdist(D.FOLK[k].p,n.parties[p].p);
  if(m.pc<8)return '';
  m.pc-=8;(m.cdn??={}).meet=this.S.day+30;
  const g=.05+.06*C(fit,0,1);
  f.v[k]=f.v[k].map((x,i)=>i===p?x+g*(1-x):x*(1-g));
  f.tilt[s][p]=C((f.tilt[s][p]||0)+.06,-.4,.4);f.fire[k]=Math.min(.12,(f.fire[k]||0)+.05);
  const who=`${s==='f'?'Women':'Men'} who call themselves ${D.FOLK[k].n.toLowerCase()}`;
  return fit>.6?who+' left nodding.':fit>.4?who+' listened politely. Some stayed to talk.':who+' argued with you for an hour. They respected that you came.';
};
/* ---- each month ---- */
const month=M.politics;
M.politics=function(n){
  month.call(this,n);
  if(n.alive)this.folkMonth(n);
};
})(globalThis.D);
