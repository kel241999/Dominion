/* ==== congress.js ==== Conferences and international transport */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const unique=ids=>[...new Set(ids)];
M.treatyFriends=function(i){
 return unique([...this.allies(i),...this.partners(i)]).filter(j=>!this.war(i,j));
};
// Each delegation has one annual invitation. Meet direct partners first,
// then include the remaining members of the connected treaty network.
M.blocsForTalks=function(){
 const left=new Set(this.live().map(n=>n.i)),groups=[];
 for(const i of left){
  const ids=[i];left.delete(i);
  for(const j of ids)for(const k of this.treatyFriends(j))if(left.delete(k))ids.push(k);
  if(ids.length>1)groups.push(ids);
 }
 return groups;
};
D.conferenceNames={allies:'Alliance conference',joint:'Joint alliance conference',world:'G20 world conference'};
D.conferenceVotes={
 trade:['Attend · Open markets','Increase trade for one year and improve relations.'],
 peace:['Attend · Peace talks','Lower tension and build pressure for peace.'],
 arms:['Boycott · Arms race','Demand weapons limits. Gain pride but strain relations.'],
 sanctions:['Boycott · Sanctions','Protest trade restrictions and lose goodwill.'],
 war:['Boycott · War','Protest armed conflict and raise pressure for peace.']
};
M.conferenceDay=function(){
 const S=this.S,year=Math.floor(S.day/360),month=S.day%360;
 if(S.lastConference===S.day)return;
 if(month===180){
  S.lastConference=S.day;
  for(const group of this.blocsForTalks())this.inviteConference('allies',group);
 }else if(month===90&&year%2===1){
  S.lastConference=S.day;
  const groups=this.blocsForTalks(),k=(year-1)/2;
  if(groups.length>1){
   const a=k%groups.length,b=(a+1+Math.floor(k/groups.length)%(groups.length-1))%groups.length;
   this.inviteConference('joint',[...groups[a],...groups[b]],groups[a].length);
  }
 }else if(month===270&&year%4===0){
  S.lastConference=S.day;this.inviteConference('world',this.live().map(n=>n.i));
 }
};
M.inviteConference=function(kind,ids,split){
 if(ids.length<2)return;
 const S=this.S,host=ids[Math.floor(S.day/360/(kind==='world'?4:1))%ids.length];
 const c={id:S.uid++,d:S.day,kind,ids,host,split,names:ids.map(i=>this.n(i).name)};
 if(S.me&&ids.includes(S.me.n)&&S.me.office==='head'){
  S.dec.push({k:'conference',c,a:host});this.emit('decision');
 }else this.concludeConference(c,ids.some(i=>this.atWar(i))?'peace':'trade');
};
M.concludeConference=function(c,choice){
 const S=this.S,log=S.conferences??=[];
 if(!Object.hasOwn(D.conferenceVotes,choice)||log.some(z=>z.id===c.id))return false;
 const boycott=!['trade','peace'].includes(choice),present=c.ids.filter(i=>this.n(i)?.alive&&(!boycott||!this.isMe(i)));
 const agenda=boycott?(choice==='war'?'peace':'trade'):choice;
 const wars=S.wars.filter(w=>!w.civil&&w.A.some(i=>c.ids.includes(i))&&w.B.some(i=>c.ids.includes(i)));
 if(boycott){
  this.me.pride=C(this.me.pride+4,-80,80);
  for(const i of present){
   this.op(i,this.me.i,-4);
   this.mem(i,this.me.i,'deal',-4,D.conferenceVotes[choice][0],12);
   if(choice==='arms')this.P(i,this.me.i).t=C(this.P(i,this.me.i).t+4,0,100);
   if(choice==='sanctions'&&this.P(i,this.me.i).sa)this.op(i,this.me.i,-5);
  }
 }
 for(const a of present)for(const b of present)if(a<b){
  const p=this.P(a,b),gain=agenda==='trade'?4:2;
  this.op(a,b,gain);this.op(b,a,gain);
  if(agenda==='trade')p.conferenceTrade=S.day+360;
  else if(!this.war(a,b))p.t=Math.max(0,p.t-10);
 }
 if(agenda==='peace')for(const w of wars)w.press=(w.press||0)+.18;
 const decision=D.conferenceVotes[choice][0];
 const result=(boycott?this.me.name+' stayed away. Pride +4, goodwill −4. ':'')+
   (agenda==='trade'?'Delegates agreed to a year of easier trade.':'Tensions eased. '+wars.length+' conflicts face new peace pressure.');
 log.unshift({...c,choice,result,present});log.length=Math.min(log.length,24);
 this.news('treaty',c.ids,D.conferenceNames[c.kind]+' · '+(boycott?this.me.name+' · '+decision:decision),
  [result,'At the table · '+D.list(present.map(i=>this.n(i).name))],{i:c.kind==='world'?2:1});
 return true;
};
D.DEC.conference={
 t:(s,n,d)=>D.conferenceNames[d.c.kind]+' · '+s.year(),
 x:(s,n,{c})=>'Host city · '+s.S.R[s.n(c.host).cap].nm+'. '+(c.split?'Delegations · '+c.names.slice(0,c.split).join(', ')+' and '+c.names.slice(c.split).join(', '):'Invited · '+c.names.join(', '))+'. A boycott earns 4 pride and costs 4 goodwill with each attendee.',
 o:Object.entries(D.conferenceVotes).map(([key,[title,desc]])=>[title,desc,(s,n,d)=>s.concludeConference(d.c,key)])
};

/* Silk Roads follow the map graph. A shared transit state must be allied
   with both endpoints. An occupation or closed sea lane can force a detour. */
const edge=(a,b)=>a<b?a+'-'+b:b+'-'+a;
M.silkRoads=function(){
 const S=this.S,live=this.live(),links=live.map(n=>[n.i,n.cap,...this.treatyFriends(n.i).filter(j=>!this.P(n.i,j).sa)]);
 const key=JSON.stringify([links,S.R.map(x=>x.ctrl===x.owner?x.ctrl:-1),S.st]);
 if(this.cache.silk?.key===key)return this.cache.silk;
 const roads=[],edges={},pairs=new Set(),blocked=[];
 const friends=new Map(links.map(([i,cap,...js])=>[i,new Set([i,...js])]));
 for(const [a,start,...js] of links)for(const b of js)if(a<b){
  const dest=this.n(b).cap;
  const safe=r=>{const x=S.R[r];return x.owner===x.ctrl&&friends.get(a).has(x.ctrl)&&friends.get(b).has(x.ctrl)};
  const path=safe(start)&&safe(dest)&&D.route(this.G,start,dest,(u,v,e)=>
   !safe(v)||e.sea&&this.closed(e.lane)?Infinity:this.baseTravel(u,e));
  if(!path){blocked.push({a,b});continue}
  const stops=[start,...path],ids=unique(stops.map(r=>S.R[r].ctrl));
  let days=0,fast=0;
  for(const [j,v] of path.entries()){
   const u=stops[j],e=this.G.adj[u].find(q=>q.r===v),t=this.baseTravel(u,e);
   days+=t;fast+=Math.max(1,Math.round(t*.6));
   for(const i of ids)(edges[i]??=new Set()).add(edge(u,v));
  }
  roads.push({a,b,ids,stops,days,fast});pairs.add(edge(a,b));
 }
 return this.cache.silk={key,roads,edges,pairs,blocked};
};
M.silkPass=function(i,from,to){
 return (this.routingSilk||this.silkRoads()).edges[i]?.has(edge(from,to))||false;
};
M.stepDays=function(a,from,e){
 const days=this.baseTravel(from,e);
 return this.silkPass(a.n,from,e.r)?Math.max(1,Math.round(days*.6)):days;
};
const path=M.path;
M.path=function(a,to){
 if(this.routingSilk)return path.call(this,a,to);
 this.routingSilk=this.silkRoads();
 try{return path.call(this,a,to)}finally{delete this.routingSilk}
};
// A general's planning moves no borders and signs no treaties, so one road map serves all of its searches.
const generals=M.generals;
M.generals=function(n){
 if(this.routingSilk)return generals.call(this,n);
 this.routingSilk=this.silkRoads();
 try{return generals.call(this,n)}finally{delete this.routingSilk}
};
const market=M.market,access=M.access;
M.market=function(){
 this.cache.silk=null;this.tradingRoads=this.silkRoads().pairs;
 try{return market.apply(this,arguments)}finally{delete this.tradingRoads}
};
M.access=function(a,b){
 const v=access.call(this,a,b);
 if(!v)return v;
 const road=(this.tradingRoads||this.silkRoads().pairs).has(edge(a,b));
 return Math.min(1,v+(road?.1:0)+(this.P(a,b).conferenceTrade>this.S.day?.08:0));
};
})(globalThis.D);
