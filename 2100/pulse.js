// Civic network. All accounts and posts stay in this campaign.
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,E=U.esc,A=U.ACT;
D.synthetic=name=>/^AI · [A-Z]+-\d+$/.test(name||'');
const names=['IRIS','KESTREL','HALO','OPAL','CIRRUS','LYNX','VESTA','JUNO','ARGON','MICA'];
function nominate(s,n,p){
 const serial=n.i+1+100*(n.aiCycle||0);n.aiCycle=(n.aiCycle||0)+1;
 p.ld='AI · '+names[(D.hash(s.S.seed)+serial)%names.length]+'-'+serial;
 p.bn=p.ld;p.born=s.S.day;p.sex='x';delete p.fromFloor;delete p.veteran
}
const vote=M.voteFactor;
M.voteFactor=function(n,p){
 const v=vote.call(this,n,p);
 if(!D.synthetic(p.ld))return v;
 return v*(n.nationalAI?1.035:.78)
};
const leader=M.newLeader;
M.newLeader=function(n,quiet){
 leader.call(this,n,quiet);
 const l=n.leader;
 if(!D.synthetic(l.nm))return;
 l.robot=true;l.k=['planner','guardian','idealist'][D.hash(l.nm)%3];
 l.t={...D.TRAIT[l.k]};l.t.agg=D.clamp(l.t.agg*this.S.set.aggr,0,1)
};
const health=M.health;
M.health=function(p){return D.synthetic(p.nm)?'Systems operational':health.call(this,p)};
const they=D.they;
D.they=p=>D.synthetic(p.nm)?{he:'it',his:'its',him:'it'}:they(p);
const face=D.face;
D.face=function(name,col){
 if(!D.synthetic(name))return face.apply(this,arguments);
 const light=['#66ffde','#ffa774','#89ceff'][D.hash(name)%3];
 return '<svg viewBox="0 0 100 100" role="img" aria-label="AI robot"><rect width="100" height="100" fill="#071832"/><circle cx="50" cy="48" r="40" fill="none" stroke="'+light+'" stroke-dasharray="1 4" stroke-width="4"/><path fill="#7895ac" d="M6 100V91L40 74V58H60V74L94 91V100Z"/><path fill="#cfedff" d="M18 30L31 14H69L82 30V59L63 78H37L18 59Z"/><path fill="#4e6b88" d="M50 14H69L82 30V59L63 78H50Z"/><path fill="#0b233d" d="M22 32H78V52L61 61H39L22 52Z"/><path stroke="'+light+'" stroke-width="5" d="M29 42L45 46M55 46L71 42M45 68H55"/><path fill="#1b385b" d="M15 100L21 86L50 96L79 86L85 100Z"/></svg>'
};
function channel(s){return s.S.pulse??={posts:[],id:0,follow:[],ballots:[]}}
function post(s,n,author,text,kind,extra={}){
 const ch=channel(s),id=++ch.id;
 const likes=kind==='mine'?0:D.hash(s.S.seed+'/pulse/'+id)%1750+23;
 const row={id,n:n.i,d:s.S.day,author,text,kind,likes,replies:[],...extra};
 ch.posts.unshift(row);ch.posts.length=Math.min(ch.posts.length,80);return row
}
const elections=U.PN.gov_elect;
U.PN.gov_elect=()=>{
 const n=U.sim.n(U.vn),party=n.parties.find(p=>D.synthetic(p.ld));
 return (party?'<div class="card"><div class="row"><div class="face">'+D.face(party.ld)+'</div><div><b>'+E(party.ld)+'</b><p>Robot nominee · '+E(party.nm)+'</p></div></div></div>':'')+elections()
};
const election=M.election;
M.election=function(n,why){
 const bots=n.parties.filter(p=>D.synthetic(p.ld));
 const result=election.call(this,n,why);
 if(!result||!bots.length)return result;
 for(const p of bots){
  const won=n.leader.nm===p.ld,share=(result.v[p.i]*100).toFixed(1);
  const record={n:n.i,d:this.S.day,name:p.ld,share,party:p.nm,won,seats:result.seats[p.i]};
  const ch=channel(this);ch.ballots.unshift(record);ch.ballots.length=Math.min(ch.ballots.length,40);
  post(this,n,'Election desk',p.ld+(won?' elected to lead ':' lost the election in ')+n.name+'. '+p.nm+' received '+share+'% of votes and '+record.seats+' seats.','ballot');
  if(won)this.news('elect',n.i,n.name+' elects a robot leader',[p.ld+' takes office after a competitive vote. '+p.nm+' received '+share+'% of the vote.'],{i:2,r:n.cap})
 }
 return result
};
function launch(s,opening){
 const ch=channel(s);if(ch.started)return;ch.started=true;
 const democracies=new D.Rng(s.S.seed+'/civic').shuffle(s.live().filter(n=>D.GOV[n.gov].demo&&!s.isMe(n.i)&&n.parties.length>=2));
 const max=Math.min(4,Math.ceil(democracies.length*.36));
 for(const n of democracies.slice(0,max)){
  const p=n.parties.filter(p=>!p.veteran&&!p.fromFloor&&!p.minor&&(opening||p.i!==n.pm)).sort((a,b)=>b.sup-a.sup)[0];
  if(!p)continue;
  nominate(s,n,p);
  if(opening)s.election(n,'Opening election');
  else post(s,n,'Election desk',p.ld+' will stand for '+p.nm+' in '+n.name+'.','ballot')
 }
 if(opening&&s.me&&D.GOV[s.me.gov].demo){
  const alt=s.me.parties.filter(p=>p.i!==s.me.pm&&p.i!==s.S.me.party&&!p.veteran&&!p.fromFloor).sort((a,b)=>b.sup-a.sup)[0];
  if(alt){nominate(s,s.me,alt);post(s,s.me,'Election desk',alt.ld+' joins the ballot for '+alt.nm+'.','ballot')}
 }
 if(s.me)post(s,s.me,'Meridian dispatch','Live from '+s.S.R[s.me.cap].nm+'. Follow a nation to pin its voices to your network.','desk')
}
const create=D.newGame;
D.newGame=function(cfg){
 const s=create.apply(this,arguments);
 if(s.S.orbit2100){launch(s,true);s.save()}
 return s
};
const revive=D.revive;
D.revive=function(t){const s=revive.call(this,t);launch(s,false);return s};
const day=M.dayParts;
M.dayParts=function*(){
 const d=this.S.day;yield* day.call(this);
 const S=this.S;if(d===S.day||!S.orbit2100)return;
 const ch=channel(this);
 for(const p of ch.posts)if(p.kind==='mine'&&p.d===d){
  p.likes+=D.hash(p.text+S.seed)%750+5;
  p.replies.push((this.n(p.n)?.appr>=50?'@marketwalk  We’re listening. What happens next?':'@civicwatch  I want to see the numbers behind this.'))
 }
 if(S.day%7)return;
 const r=new D.Rng(S.seed+'/pulse/'+S.day);
 const event=S.news.find(e=>e.d>S.day-7&&e.n?.length&&this.n(e.n[0])?.alive&&['elect','lead','war','peace','econ','tech','sport','treaty','nature'].includes(e.t));
 if(event)post(this,this.n(event.n[0]),'Wire relay',event.h,'news');
 for(const n of new Set([this.me,r.pick(this.live())])){
  if(!n?.alive)continue;
  const city=S.R[n.cap].nm,voices=[
   'Approval at '+Math.round(n.appr)+'% in '+n.name+'. '+(n.appr>=55?'A strong week for the government.':'The opposition sees an opening.'),
   this.atWar(n.i)?'Families in '+city+' are waiting for news from the front.':'Night shift in '+city+'. The flight lanes are glowing again.',
   n.nationalAI?'The national AI is online. Who gets to audit its decisions?':'Our AI services are still down. Any word on restoration?',
   n.leader.robot?n.leader.nm+' won a mandate. I want public logs of every policy change.':'What should '+n.leader.nm+' prioritize this month?'
  ];
  post(this,n,'@'+r.pick(['civic','north','metro','harbor','skyline'])+'_'+(n.i+1),r.pick(voices),'citizen')
 }
};
M.pulseWrite=function(text,parent=0){
 if(!this.me)return false;
 const msg=String(text||'').trim().slice(0,200);if(!msg)return false;
 if(parent){
  const item=channel(this).posts.find(p=>p.id===parent);
  if(!item||item.replies.length>=9)return false;
  item.replies.push(this.me.name+'  '+msg)
 }else post(this,this.me,this.me.name,msg,'mine');
 return true
};
function redraw(){
 const drafts=Array.from(document.querySelectorAll?.('.pulseInput input')||[],el=>[el.id,el.value,el.closest('details')?.open]);
 U.panel();
 for(const [id,value,open] of drafts){
  const input=document.getElementById(id);if(!input)continue;
  input.value=value;if(open)input.closest('details').open=true
 }
 U.autosave(1)
}
A.pulseSend=id=>{
 const field=document.querySelector('#pulseText'+id);
 if(!U.sim.pulseWrite(field?.value,+id))return U.toast('Enter a message or choose another thread');
 field.value='';redraw()
};
A.pulseHeart=id=>{
 const row=channel(U.sim).posts.find(p=>p.id===+id);if(!row)return;
 row.liked=!row.liked;redraw()
};
A.pulseFollow=id=>{
 const ch=channel(U.sim);ch.follow=ch.follow.includes(+id)?ch.follow.filter(i=>i!==+id):ch.follow.concat(+id);redraw()
};
A.pulseFeed=k=>{channel(U.sim).filter=k;redraw()};
const compose=(id,label)=>'<div class="pulseInput"><input id="pulseText'+id+'" aria-label="'+label+'" maxlength="200" placeholder="'+label+'"><button data-a="pulseSend:'+id+'">Send</button></div>';
U.PN.news_pulse=()=>{
 const s=U.sim,ch=channel(s),f=ch.filter||'all';
 return '<div class="pNet"><small>MERIDIAN　/　PUBLIC NETWORK</small><h2>Pulse</h2><p>Simulated accounts · Only in this campaign</p>'+
 (s.me?compose(0,'Post as '+E(s.me.name)):'')+
 '<div class="pFilter">'+[['all','Global'],['follow','Following'],['mine','My posts']].map(([k,l])=>'<button class="'+(k===f?'lit':'')+'" data-a="pulseFeed:'+k+'">'+l+'</button>').join('')+'</div>'+
 (ch.posts.filter(p=>f==='all'||(f==='follow'?ch.follow.includes(p.n):p.kind==='mine')).slice(0,35).map(p=>{
 const n=s.n(p.n);
 return '<article><header><b>'+E(p.author)+'</b><button data-a="pulseFollow:'+p.n+'">'+(ch.follow.includes(p.n)?'Following':'+ Follow')+'</button></header><small>'+E(n?.name||'Archive')+' · '+s.date(p.d)+'</small><p>'+E(p.text)+'</p><button data-a="pulseHeart:'+p.id+'" class="'+(p.liked?'lit':'')+'">♡ '+(p.likes+Number(!!p.liked))+'</button><details><summary>Replies · '+p.replies.length+'</summary>'+p.replies.map(x=>'<p>'+E(x)+'</p>').join('')+(s.me&&p.replies.length<9?compose(p.id,'Write a reply'):'')+'</details></article>'
 }).join('')||'<p>No posts yet. Follow a nation or join the conversation.</p>')+'</div>'
};
U.PN.news_councilAI=()=>{
 const s=U.sim;
 return '<div class="pNet"><small>PUBLIC RECORD　/　ELECTIONS</small><h2>Robot mandates</h2><p>AI nominees run on party tickets. Network outages reduce their support. Normal election and coalition rules apply.</p>'+
 s.live().flatMap(n=>n.parties.filter(p=>D.synthetic(p.ld)).map(p=>'<article><div class="row"><div class="face">'+D.face(p.ld)+'</div><div><b>'+E(p.ld)+'</b><p>'+E(n.name)+' · '+(p.ld===n.leader.nm?E(D.GOV[n.gov].head):'Candidate')+'</p></div></div><button data-a="nation:'+n.i+'">'+E(p.nm)+' ↗</button></article>')).join('')+
 '<h3>Election archive</h3>'+(channel(s).ballots.map(r=>'<p>'+s.date(r.d)+' · '+E(r.name)+' · '+(r.won?'Elected':'Defeated')+'<br>'+E(s.n(r.n)?.name)+' · '+r.share+'% party vote · '+r.seats+' seats</p>').join('')||'Awaiting the next election.')+'</div>'
};
})(globalThis.D);
