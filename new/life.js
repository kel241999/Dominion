/* ==== life.js ==== Ages, the cabinet and the line of succession.
   People are drawn from their own seeds, so looking at them never moves the campaign's dice. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,YEAR=360;
const women='Mira Ilse Selene Anika Yara Lena Nadia Vesna Imara Maren Odette Talia Zora Freya Petra Amara Dalia Ines Noor Sabine Tamsin Wren Xenia Adela Elara Hana'.split(' ');
/* 'f', 'm', or '' for a name the game did not make up */
D.sexOf=nm=>{const f=String(nm||'').split(' ')[0];return women.includes(f)?'f':D.FIRST.includes(f)?'m':''};
D.they=p=>p.sex==='f'?{he:'she',his:'her',him:'her'}:{he:'he',his:'his',him:'him'};
/* portraits read this: who is a man or a woman, and when they were born */
D.who=new Map();D.today=0;
const meet=p=>{if(p&&p.nm)D.who.set(p.nm,p);return p};

/* ---- ages ---- */
const span={pres:[44,71],parl:[40,66],mon:[40,66],one:[54,75],junta:[48,68]};
M.age=function(p){return p.born==null?p.age||50:Math.floor((this.S.day-p.born)/YEAR)};
/* the person at the head of a party */
M.bio=function(n,p){
  if(p.bn!==p.ld){
    const r=new D.Rng(this.S.seed+'/life/'+p.ld),vet=n.veterans?.find(v=>v.id===p.veteran&&v.nm===p.ld);
    const years=vet?vet.age:r.i(...span[n.gov]);
    p.bn=p.ld;p.sex=D.sexOf(p.ld)||(r.chance(.5)?'f':'m');
    p.born=this.S.day-years*YEAR-r.i(0,YEAR-1);
  }
  return meet({nm:p.ld,sex:p.sex,born:p.born});
};
/* the head of government, who can outlast a change of party leader */
M.vital=function(n){
  const l=n.leader;
  if(l.born==null){
    const p=n.parties[l.p]||n.parties[n.pm];
    if(p.ld===l.nm){const b=this.bio(n,p);l.born=b.born;l.sex=b.sex}
    else{const r=new D.Rng(this.S.seed+'/life/'+l.nm);l.sex=D.sexOf(l.nm)||(r.chance(.5)?'f':'m');l.born=this.S.day-r.i(...span[n.gov])*YEAR}
  }
  meet(l);return l;
};
/* the same person keeps the same character, age and start date from one term to the next */
const fresh=M.newLeader;
M.newLeader=function(n,quiet){
  const was=n.leader;fresh.call(this,n,quiet);
  if(was&&was.nm===n.leader.nm)for(const k of ['k','t','d','born','sex','ill'])if(was[k]!==undefined)n.leader[k]=was[k];
  if(this.S.day||n.line)this.vital(n);
};

/* ---- the cabinet, in order of succession ---- */
D.POSTS=['deputy','speaker','foreign','finance','defense','justice','school'];
const titles={
  pres:['Vice President','Speaker of the House','Secretary of State','Secretary of the Treasury','Secretary of Defense','Attorney General','Secretary of Education'],
  parl:['Deputy Prime Minister','Speaker of Parliament','Foreign Minister','Finance Minister','Defense Minister','Justice Minister','Education Minister'],
  mon:['Deputy Prime Minister','Speaker of Parliament','Foreign Secretary','Chancellor of the Treasury','Defense Secretary','Justice Secretary','Education Secretary'],
  one:['Deputy General Secretary','Chair of the Assembly','Foreign Minister','Finance Minister','Defense Minister','Interior Minister','Education Minister'],
  junta:['Deputy Marshal','Council Secretary','Foreign Minister','Finance Minister','Chief of Staff','Interior Minister','Education Minister']
};
D.postName=(n,k)=>titles[n.gov][D.POSTS.indexOf(k)];
/* three is an average minister. Better ones help every month, worse ones cost you */
D.postEffect=(n,k,sk)=>{
  const d=sk-3,s=d>0?'+':d<0?'−':'',a=Math.abs(d);
  if(!d)return 'Does the job';
  return {
    deputy:`Stability ${s}${(a*.8).toFixed(1)}`,
    speaker:`Coalition loyalty ${s}${a*3}`,
    foreign:`Opinion abroad ${s}${(a*.06).toFixed(2)} a month`,
    finance:`Treasury ${s}${D.money(n.ec.gdp*.00015*a)} a month`,
    defense:`Weapons ${s}${(a*.12).toFixed(1)} a month`,
    justice:`Corruption ${d>0?'−':'+'}${(a*3.5).toFixed(0)} points over time`,
    school:`Schools and youth sports ${s}${a*4}`
  }[k];
};
M.recruitFor=function(n,post,salt,used){
  const r=new D.Rng([this.S.seed,'cabinet',n.i,post,salt].join('/'));
  let nm;do nm=r.pick(D.FIRST)+' '+r.pick(D.LAST);while(used.has(nm));
  used.add(nm);
  return {nm,sex:D.sexOf(nm),born:this.S.day-r.i(36,66)*YEAR-r.i(0,YEAR-1),k:r.pick(Object.keys(D.TRAIT)),sk:r.weighted([1,2,3,4,5],x=>[0,1,3,4,3,1][x])};
};
const taken=n=>new Set([n.leader?.nm,...n.parties.map(p=>p.ld),...Object.values(n.line?.posts||{}).map(p=>p.nm),n.executive?.main?.nm,n.executive?.next?.nm]);
M.line=function(n){
  const l=n.line;
  if(l&&l.pm===n.pm&&l.gov===n.gov)return l;
  /* a new party in power brings its own people */
  const turn=(l?.turn||0)+1;n.line={pm:n.pm,gov:n.gov,turn,posts:{}};
  const used=taken(n);
  for(const k of D.POSTS)if(!(k==='deputy'&&n.gov==='pres'))n.line.posts[k]=this.recruitFor(n,k,turn,used);
  return n.line;
};
/* who sits where. A president's deputy is the vice president, and a general can run the defense department */
M.holder=function(n,k){
  const l=this.line(n);
  if(k==='deputy'&&n.gov==='pres'){
    const v=this.executive(n).main;
    v.sk??=1+D.hash(v.nm+this.S.seed)%5;v.sex??=D.sexOf(v.nm);v.born??=this.S.day-v.age*YEAR;
    return meet(v);
  }
  if(k==='defense'&&n.defenseMinister){
    const g=n.veterans?.find(v=>v.id===n.defenseMinister);
    if(g)return meet({nm:g.nm,sex:D.sexOf(g.nm),born:this.S.day-g.age*YEAR,k:'guardian',sk:C(3+D.grade(g),3,5),vet:g});
  }
  return meet(l.posts[k]);
};
M.succession=function(n){return D.POSTS.map(k=>({k,title:D.postName(n,k),p:this.holder(n,k)}))};
M.refill=function(n,k){
  if(k==='deputy'&&n.gov==='pres'){delete n.executive;return}
  if(k==='defense'&&n.defenseMinister){const g=n.veterans?.find(v=>v.id===n.defenseMinister);if(g)g.role='former';delete n.defenseMinister;return}
  const l=this.line(n);l.seat=(l.seat||0)+1;
  l.posts[k]=this.recruitFor(n,k,l.turn+'-'+l.seat,taken(n));
};
/* three names for one chair */
M.shortlist=function(n,k){
  const used=taken(n),l=this.line(n);
  return [0,1,2].map(i=>this.recruitFor(n,k,'pick'+i+'-'+(l.picks?.[k]||0)+'-'+l.turn,used));
};
D.APPOINT=8;
M.canAppoint=function(n,k){
  const m=this.S.me;
  if(!this.isMe(n.i)||m.office!=='head')return 'Only the head of government appoints';
  if((this.line(n).wait?.[k]||0)>this.S.day)return 'Appointed this year';
  return m.pc<D.APPOINT?'Need '+D.APPOINT+' influence':'';
};
M.appoint=function(n,k,i){
  const p=this.shortlist(n,k)[i];
  if(!p||this.canAppoint(n,k))return false;
  const l=this.line(n),was=this.holder(n,k);
  this.S.me.pc-=D.APPOINT;
  (l.wait??={})[k]=this.S.day+YEAR;(l.picks??={})[k]=(l.picks[k]||0)+1;
  if(k==='deputy'&&n.gov==='pres'){const e=this.executive(n);e.changed=true;e.main={...p,title:'Vice President',age:this.age(p)}}
  else{
    if(k==='defense'&&n.defenseMinister){const g=n.veterans?.find(v=>v.id===n.defenseMinister);if(g)delete g.role;delete n.defenseMinister}
    l.posts[k]=p;
  }
  this.news('lead',n.i,p.nm+' named '+D.postName(n,k).toLowerCase(),[was.nm+' leaves the cabinet after a short handshake.',p.nm.split(' ')[0]+', '+this.age(p)+', is known in the capital as '+D.TRAIT[p.k].n.replace('The ','the ').toLowerCase()+'.'],{r:n.cap});
  return p;
};
M.cabinetMonth=function(n){
  const S=this.S,sk=k=>this.holder(n,k).sk-3-(k!=="deputy"?(n.hz?.dirty||0)/75:0);
  n.stab=C(n.stab+.07*sk('deputy'),0,100);
  if(n.co.length||!n.maj)n.coh=C(n.coh+.15*sk('speaker'),0,100);
  const f=.06*sk('foreign');if(f)for(const b of this.live())if(b!==n&&!this.war(b.i,n.i))this.op(b.i,n.i,f);
  n.ec.cabinetCash=n.ec.gdp*.00015*sk('finance');
  n.ec.tre+=n.ec.cabinetCash;
  n.mil.arms=Math.max(0,n.mil.arms+.12*sk('defense'));
  n.corr=C(n.corr-.0008*sk('justice'),.02,.95);
  n.edu=C(n.edu+.0018*sk('school'),0,4.5);
  /* ministers grow old too */
  for(const k of D.POSTS){
    const p=this.holder(n,k),age=this.age(p);
    if(age<70||p.vet||!this.r.chance(.004+.0012*(age-70)))continue;
    if(this.isMe(n.i))this.news('lead',n.i,p.nm+' retires at '+age,[D.postName(n,k)+' '+p.nm+' leaves public life. A successor was sworn in this afternoon.'],{r:n.cap,i:2});
    this.refill(n,k);
  }
};

/* ---- handing over ---- */
/* the next person in line takes the office. Nobody is ever left without a leader */
M.handOver=function(n,k='deputy'){
  const p=this.holder(n,k),party=n.parties[n.pm];
  party.ld=p.nm;party.bn=p.nm;party.sex=p.sex;party.born=p.born;
  if(p.vet){party.veteran=p.vet.id;p.vet.party=party.i}else delete party.veteran;
  fresh.call(this,n);
  const {agg,cau,hon,opn,amb}=D.TRAIT[p.k];
  Object.assign(n.leader,{k:p.k,t:{agg:C(agg*this.S.set.aggr,0,1),cau,hon,opn,amb},born:p.born,sex:p.sex});
  this.refill(n,k);meet(n.leader);
  return p;
};
M.succeed=function(n){return this.handOver(n,'deputy')};
const END={
  age:['Dies in Office at ','The flags came down to half-mast before the morning news.'],
  ill:['Dies After Illness at ','The doctors had said months. The country had hoped for years.'],
  plot:['Assassinated at ','Shots were fired as the motorcade left the square. The whole country stopped.'],
  front:['Killed at the Front at ','Soldiers carried the body back through their own lines.'],
  captured:['Captured at ','The occupying army detained the head of government.'],
  capital:['Killed Defending the Capital at ','The last message from the building was an order to keep fighting.'],
  quit:['Hands Over Power at ','A handshake on the steps, one speech, and a car waiting.']
};
D.ENDING={captured:'Taken prisoner',age:'Died in office',ill:'Died after an illness',plot:'Assassinated',front:'Killed at the front',capital:'Killed defending the capital',quit:'Stepped down',vote:'Voted out',out:'Left office'};
M.remember=function(n,how){
  const l=this.vital(n),m=this.isMe(n.i)&&this.S.me.office==='head'?this.S.me:null;
  (n.roll??=[]).push({nm:l.nm,sex:l.sex,age:this.age(l),a:l.d,b:this.S.day,how,c:n.parties[n.leader.p]?.c,...(m?.fc?{fc:m.fc}:{}),...(m?{me:1}:{})});
  if(n.roll.length>20)n.roll.shift();
};
/* how = one of the keys above. The player goes on as whoever is next in line */
M.leaderGone=function(n,how,x){
  if(n.hz?.ballot){delete n.hz.ballot;delete n.nomination}
  const S=this.S,l=this.vital(n),age=this.age(l),mine=this.isMe(n.i)&&S.me.office==='head';
  const gone={nm:l.nm,sex:l.sex,age,how,title:D.GOV[n.gov].head,from:l.d,to:S.day,place:x?.nm||null};
  if(mine&&S.me.fc)gone.fc=S.me.fc;
  this.remember(n,how);
  const order=this.succession(n).map(z=>({t:z.title,nm:z.p.nm,age:this.age(z.p)})),first=this.succession(n)[0];
  this.handOver(n,first.k);
  const P=n.parties[n.pm];
  if(how==='quit'){n.stab=C(n.stab+2,0,100)}
  else if(how!=='capital'&&how!=='captured'){
    n.stab=C(n.stab-(how==='plot'?8:3),0,100);n.pride=C(n.pride+(how==='plot'?10:4),-80,80);
    P.pen.push({w:.16,d:S.day,h:8,x:'the loss of '+l.nm});
  }
  if(how==='capital'||how==='captured')this.pickGoal(n);
  this.news('lead',n.i,l.nm+' '+END[how][0]+age,[END[how][1],`${first.title} ${first.p.nm}, ${this.age(n.leader)}, took the oath as ${gone.title.toLowerCase()} of ${n.name} within the hour.`],{i:how==='quit'&&!mine?2:3,r:x?x.id:n.cap,hist:true});
  if(mine){
    const m=S.me;
    delete m.fc;m.gen=(m.gen||1)+1;m.pc=Math.round(m.pc*(how==='quit'?.85:.6));
    if(how==='quit')m.leg+=6;
    m.pass={...gone,heir:{nm:n.leader.nm,title:first.title,age:this.age(n.leader),sex:n.leader.sex,k:n.leader.k,c:P.c},order};
    this.emit('pass');
  }
  return gone;
};
/* you lead a party even when somebody else leads the country */
M.partyFate=function(){
  const S=this.S,m=S.me,n=this.me,p=n.parties[m.party],b=this.bio(n,p),age=this.age(b);
  if(m.office==='head'||!this.r.chance(hazard(age)))return;
  const used=taken(n),q=this.recruitFor(n,'party',m.gen||1,used);
  m.pass={nm:p.ld,sex:p.sex,age,how:'age',title:'Leader of '+p.nm,from:m.st?m.st.d:0,to:S.day,place:null,...(m.fc?{fc:m.fc}:{}),
    heir:{nm:q.nm,title:'Deputy leader',age:this.age(q),sex:q.sex,k:q.k,c:p.c},order:[{t:'Deputy leader',nm:q.nm,age:this.age(q)}]};
  p.ld=p.bn=q.nm;p.sex=q.sex;p.born=q.born;delete p.veteran;delete m.fc;m.gen=(m.gen||1)+1;
  this.news('lead',n.i,m.pass.nm+' Dies at '+age,[p.nm+' has lost the face on its posters.',q.nm+' takes over the party.'],{i:2,r:n.cap,hist:true});
  this.emit('pass');
};
M.canStepDown=function(){
  const m=this.S.me,n=this.me;
  if(m.office!=='head')return 'You are not in office';
  return this.S.day-n.leader.d<180?'Give it at least six months':'';
};

/* ---- fate: the odds of dying rise about nine percent with every year of age ---- */
const hazard=age=>.0003*Math.exp(.09*(age-20))/12;
D.hazard=age=>Math.min(.95,hazard(age)*12);
M.health=function(p){
  if(p.ill)return 'Gravely ill';
  const a=this.age(p);return a>=82?'Frail':a>=72?'Slowing down':a>=60?'Fair':'Good';
};
M.danger=function(n){return .0006*(n.stab<40?2.5:1)*(this.atWar(n.i)?1.5:1)*(n.fbi?.5:1)*(n.safe<45?1.3:1)};
M.fateMonth=function(n){
  const S=this.S,l=this.vital(n),r=this.r;
  if(l.ill){if(S.day>=l.ill)this.leaderGone(n,'ill');return}
  if(r.chance(hazard(this.age(l))*(this.atWar(n.i)?1.15:1))){
    if(this.age(l)<58||r.chance(.35)){this.leaderGone(n,'age');return}
    l.ill=S.day+r.i(3,10)*30;
    this.news('lead',n.i,l.nm+' Is Gravely Ill',[`${D.GOV[n.gov].head} ${l.nm}, ${this.age(l)}, was taken to a hospital overnight. Aides say ${D.they(l).he} is working from bed. Doctors are less cheerful.`,`${this.succession(n)[0].p.nm} is first in line.`],{i:this.isMe(n.i)?3:2,r:n.cap});
    return;
  }
  if(S.day<360||!r.chance(this.danger(n)))return;
  if(r.chance(.4)){this.leaderGone(n,'plot');return}
  n.pride=C(n.pride+8,-80,80);n.parties[n.pm].mom+=.14;n.safe=C(n.safe-3,0,100);
  this.news('lead',n.i,l.nm+' Survives an Attempt on '+D.cap(D.they(l).his)+' Life',['One bodyguard was hurt. By evening '+D.they(l).he+' was on television, sleeves rolled up, asking people to go to work tomorrow.'],{i:this.isMe(n.i)?3:2,r:n.cap,hist:true});
};

/* ---- the months ---- */
const staff=M.staffMonth;
M.staffMonth=function(n){
  staff.call(this,n);
  this.cabinetMonth(n);
  if(n.alive)this.fateMonth(n);
  if(this.isMe(n.i)&&!S_pass(this))this.partyFate();
};
const S_pass=s=>!!s.S.me.pass;
/* a government that loses power goes on the wall with the others */
const gov=M.formGov;
M.formGov=function(n,quiet){
  const was=n.leader&&!quiet&&this.S.day?{pm:n.pm,l:n.leader}:null;
  const g=gov.call(this,n,quiet);
  if(was&&n.leader.nm!==was.l.nm&&!n.roll?.some(x=>x.b===this.S.day)){
    const now=n.leader,pm=n.pm;n.leader=was.l;this.remember(n,'vote');n.leader=now;n.pm=pm;
  }
  return g;
};

/* ---- a name of your own can come with an age ---- */
const christen=M.christen;
M.christen=function(i,c){
  const n=this.S.N[i],p=n.parties[this.S.me&&this.S.me.n===i?this.S.me.party:n.pm],b=this.bio(n,p),head=n.leader.p===p.i&&n.leader.nm===p.ld;
  if(head)this.vital(n);
  christen.call(this,i,c);
  p.bn=p.ld;p.sex=c.sex||b.sex;p.born=c.age?this.S.day-c.age*YEAR-(D.hash(p.ld)%YEAR):b.born;
  if(head){n.leader.born=p.born;n.leader.sex=p.sex;meet(n.leader)}
  this.bio(n,p);
};

/* a campaign from an earlier version gets everything that has been added since */
M.modernize=function(){
  this.initializeHorizons();
  this.divideServices(this.S.armies);
  this.attachTeams();
  const S=this.S,m=S.me;
  if(S.wars.length)this.oldFriends();
  for(const n of this.live()){
    if(n.gov==='pres'&&/^Federation of /.test(n.long))n.long=D.GOV.pres.f.replace('%',n.name);
    n.ec.openCash??=n.ec.tre;this.exchangeIndex(n);
    this.twoParty(n);this.folk(n);this.sports(n);this.line(n);this.vital(n);for(const p of n.parties)this.bio(n,p);
  }
  if(!S.fx&&this.firstZones){this.firstZones();for(const n of this.live()){const f=this.coin(n);f.own=f.own||+this.coinFair(n).toFixed(4)}}
  /* an older save could end with your death. Now somebody is always next in line */
  if(m?.killed){
    const n=this.me,k=m.killed,l=this.vital(n);delete m.killed;m.gen=(m.gen||1)+1;
    m.pass={nm:k.name,sex:D.sexOf(k.name)||'m',age:null,how:'capital',title:D.GOV[n.gov].head,from:0,to:S.day,place:k.city,...(m.fc?{fc:m.fc}:{}),heir:{nm:l.nm,title:'Next in line',age:this.age(l),sex:l.sex,k:l.k,c:n.parties[n.pm].c},order:[{t:'Next in line',nm:l.nm,age:this.age(l)}]};
    delete m.fc;
  }
};

/* speeches: the top diplomat can take the floor as well */
const delegates=M.delegates;
M.delegates=function(n){
  const L=delegates.call(this,n),p=this.holder(n,'foreign');
  L.splice(Math.min(2,L.length),0,{id:'foreign',nm:D.postName(n,'foreign')+' '+p.nm,grade:0,k:p.k});
  return L;
};
})(globalThis.D);

/* Floor leaders represent blocs inside the existing seat count. */
(function(D){
const M=D.Sim.prototype,C=D.clamp;
D.priorities={
 hawk:['draft',1],guardian:['surv',1],idealist:['lib',1],merchant:['corp',-1],
 planner:['edu',1],reformer:['health',1],firebrand:['immig',-1],gambler:['trade',-1]
};
M.floor=function(n){
 if(!D.GOV[n.gov].demo)return [];
 const parties=n.parties.filter(p=>p.seats).sort((a,b)=>b.seats-a.seats);
 if(!parties.length)return [];
 const tag=n.gov+'/'+n.tid;
 if(n.floorTag!==tag){
  const used=new Set([n.leader.nm,...n.parties.map(p=>p.ld),...Object.values(n.line?.posts||{}).map(p=>p.nm)]);
  n.floorTag=tag;n.benchmates=[];
  const pool=parties.slice(0,4),counts=pool.map(()=>0);
  for(let i=0;i<8;i++){
   const j=pool.map((p,k)=>k).sort((a,b)=>pool[b].seats/(1+counts[b])-pool[a].seats/(1+counts[a]))[0];
   const x=this.recruitFor(n,'floor'+i,tag,used);
   counts[j]++;x.party=pool[j].i;x.weight=4+x.sk*2;x.id=i;
   n.benchmates.push(x);
  }
 }
 return n.benchmates.filter(x=>n.parties[x.party]?.seats);
};
M.floorShift=function(x,b){
 const [key,d]=D.priorities[x.k],match=b.k===key?1:D.LAWS[key].g===D.LAWS[b.k].g?.32:0;
 return x.weight*.028*(match*d*Math.sign(b.t-b.f)+(x.back>this.S.day&&b.by===x.sponsor?1:0));
};
M.floorAction=function(i,job){
 const n=this.me,m=this.S.me,x=n&&this.floor(n).find(x=>x.id===i);
 if(!x)return false;
 const p=n.parties[x.party];
 if(job==='back'){
  if(x.back>this.S.day||m.pc<6)return false;
  x.back=this.S.day+180;x.sponsor=m.party;m.pc-=6;
 }else if(job==='run'){
  if(m.party!==x.party||n.nomination===n.tid||m.pc<12)return false;
  this.floorCandidate(n,x);m.pc-=12;n.nomination=n.tid;
  this.news('elect',n.i,x.nm+' wins the nomination',p.nm+' chose a lawmaker to run for '+D.GOV[n.gov].head+'.',{r:n.cap});
 }else return false;
 return true;
};
M.floorCandidate=function(n,x){
 const p=n.parties[x.party];
 const vet=n.veterans?.find(g=>g.id===p.veteran);if(vet)vet.role='former';
 delete p.veteran;p.ld=p.bn=x.nm;p.sex=x.sex;p.born=x.born;p.fromFloor={nm:x.nm,k:x.k};
};
const election=M.election;
M.election=function(n,why){
 const list=this.floor(n);
 for(const p of n.parties){
  if(p.i===n.pm||p.veteran||this.isMe(n.i)&&p.i===this.S.me.party)continue;
  const x=list.filter(x=>x.party===p.i).sort((a,b)=>b.weight-a.weight)[0];
  if(x&&D.hash(x.nm+n.tid)%100<55)this.floorCandidate(n,x);
 }
 return election.call(this,n,why);
};
const lean=M.lean;
M.lean=function(n,b,p){
 let z=lean.call(this,n,b,p);
 if(p.seats)for(const x of this.floor(n))if(x.party===p.i)z+=this.floorShift(x,b);
  if(b.k==='immig'&&this.borderParty(n,p))z=b.t>b.f?Math.min(z,-.82):Math.max(z,.62);
  return z;
};

/* Personal diplomacy, separate from treaty negotiations. */
D.calls={
 phone:['Private call',5,'Ease tensions. A wary leader may hang up.'],
 visit:['State visit',10,'Build trust and national pride in peacetime.'],
 warn:['Public rebuke',4,'Rally supporters at home at the cost of relations.'],
 summit:['Crisis hotline',8,'Ask both sides to reduce tensions, even during war.']
};
M.contact=function(i,key,post){
 const n=this.me,b=this.n(i),m=this.S.me,call=D.calls[key];
 if(!n||!b?.alive||b===n||m.office!=='head'||!call||m.pc<call[1]||!D.POSTS.includes(post))return false;
 const p=this.P(n.i,i);
 if((p.contactUntil||0)>this.S.day||key==='visit'&&this.war(n.i,i))return false;
 const z=this.holder(n,post),t=b.leader.t;
 const fit={phone:'foreign',visit:'deputy',warn:'defense',summit:'justice'}[key]===post;
 const odds=C(.34+t.opn*.36-t.agg*.17+this.S.O[i][n.i]/230+z.sk*.055+(fit?.12:0)-(key==='visit'?.13:0),.12,.96);
 const ok=key==='warn'||this.r.chance(odds);
 const [op,dt,pr,msg]=!ok?[-3,3,0,'We have nothing to discuss today.']:{
  phone:[6,-7,0,'Let’s keep this line open.'],visit:[12,-6,4,'I will welcome you in our capital.'],
  warn:[-14,12,6,'We will remember what you said.'],summit:[3,-16,0,'Our offices will stay in touch through the crisis.']
 }[key];
 m.pc-=call[1];p.contactUntil=this.S.day+90;
 this.op(i,n.i,op);p.t=C(p.t+dt,0,100);n.pride=C(n.pride+pr,-80,80);
 this.mem(i,n.i,'talk',op/2,call[0]+' with '+n.leader.nm,24);
 p.exchange={day:this.S.day,text:b.leader.nm+' · “'+msg+'”',via:z.nm};
 this.news('inc',[n.i,i],call[0]+' · '+n.name+' and '+b.name,[p.exchange.text,'Coordinated by '+z.nm+'.'],{r:b.cap});
 return true;
};
})(globalThis.D);
