/* Pulse for Modern. Ported from engine snapshot 97ad3b9. */
(function(D){'use strict';
const M=D.Sim.prototype,U=D.ui,E=U.esc,A=U.ACT,C=D.clamp;if(!M||!U)return;
function net(s){
 if(!s.S.pulse){
  s.S.pulse={posts:[],id:0,follow:[]};
  const welcome=new D.Rng(s.S.seed+'/local-feed');
  for(const n of new Set([s.me,...s.live().slice(0,3)])){
   if(!n?.alive)continue;
   const v=D.voice2030(s,n,welcome);
   post(s,n,v.who,v.text,'citizen')
  }
 }
 return s.S.pulse
}
const H=(s,k)=>D.hash(s.S.seed+'/'+k),pick=(L,h)=>L[Math.abs(h)%L.length];
D.ICONS&&(D.ICONS.news='M4 4h16v12h-8l-5 4v-4H4ZM7 10.500h2l1.500-3 2.500 5.500 1.500-2.500H17');
const count=v=>v>=1e9?(v/1e9).toFixed(1)+'B':v>=1e6?(v/1e6).toFixed(v>=1e7?0:1)+'M':v>=1e4?Math.round(v/1e3)+'K':v>=1e3?(v/1e3).toFixed(1)+'K':String(Math.round(v));
const tidy=t=>t.replace(/[^A-Za-z0-9 ]/g,'').split(' ').filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(''),low=t=>tidy(t).toLowerCase();
const ago=(s,d)=>{const n=s.S.day-d;return n<=0?'now':n<30?n+'d':n<360?Math.floor(n/30)+'mo':Math.floor(n/360)+'y'};
/* ---------- who posts what. k: person, org or bot ---------- */
const GROUP={war:'war',battle:'war',terr:'war',crisis:'war',inc:'war',peace:'dip',treaty:'dip',betray:'dip',sanc:'dip',aid:'dip',council:'dip',dip:'dip',elect:'pol',law:'pol',lead:'pol',scandal:'pol',coup:'pol',unrest:'pol',pol:'pol',me:'pol',econ:'econ',year:'econ',tech:'econ',sport:'sport',nature:'nat'};
const CAST={
 war:[n=>['field medic, '+n.adj+' line','medic_',0],n=>[n.name+' Defense','defense_',1],n=>['Open Skies Watch','openskies',2],n=>['night shift, '+n.adj+' border','border_',0]],
 dip:[n=>[n.leader.nm,'',3],n=>[n.name+' Foreign Office','foreign_',1]],
 elect:[n=>[n.name+' Votes','vote_',1],n=>['count room volunteer','ballots_',0]],
 law:[n=>[n.leader.nm,'',3],n=>['bill reader bot','billbot',2]],
 lead:[n=>[n.leader.nm,'',3],n=>[n.name+' Government','gov_',1]],
 scandal:[n=>['a cleaner who can read','unlocked_',0],n=>['Open Ledger','openledger',2]],
 coup:[n=>['window above the square','thirdfloor_',0]],unrest:[n=>['someone in the crowd','thesquare_',0],n=>['tram driver, off duty','tram_',0]],
 econ:[n=>['Marketwalk','marketwalk',2],n=>[n.name+' Treasury','treasury_',1],n=>['corner shop, est. 1998','corner_',0]],
 tech:[n=>['lab bench 4','bench4_',0],n=>[n.name+' Science','science_',1]],
 sport:[n=>['upper deck, row 9','row9_',0],n=>['Replay Bot','replaybot',2]],
 nature:[n=>['Weather Mesh','weathermesh',2],n=>['roof camera, '+n.adj+' coast','roofcam_',0]],
 year:[n=>['Marketwalk','marketwalk',2]]};
CAST.battle=CAST.terr=CAST.crisis=CAST.inc=CAST.war;for(const k of['peace','treaty','betray','sanc','aid','council'])CAST[k]=CAST.dip;CAST.me=CAST.lead;CAST.pol=CAST.law;
const OPEN={war:['It has started.','I am not ready to type this.','This is real. Check on your people.'],battle:['Fresh from the front.','Filmed an hour ago.','They told us not to post. Posting.'],terr:['Flags are changing.','The map moved today.'],crisis:['Eyes open, everyone.','This could go either way.'],inc:['Did anyone else see that?','Clip is spreading fast.'],peace:['We did it.','It is over. Go hug someone.','The guns are quiet.'],treaty:['Signed.','Good day for both of us.'],betray:['Read this twice.','So much for that promise.'],sanc:['Enough.','This will hurt. That is the point.'],aid:['Help is on the way.'],council:['The vote is in.'],elect:['Counted and checked.','That is your result.'],law:['It passed.','New rules, plain words:'],lead:['Changes at the top.','New chapter.'],scandal:['Screenshots below. Save them.','They will delete this. Repost it.'],coup:['Tanks in the square. Not a drill.','Something is very wrong in the capital.'],unrest:['We are not going home.','Loudest I have ever heard this street.'],econ:['Check your balance.','Markets just blinked.','Prices, people. Prices.'],tech:['It works. It actually works.','Two years of my life in one post.'],sport:['MY VOICE IS GONE.','Tell your grandchildren.'],nature:['Stay inside if you can.','Sensors are red here.'],year:['The year in one post.']};
const SAY={war:['My brother is out there. Please be careful with the videos.','Who gains from this? Honest question.','Shelter level 3 has room and tea.','Stop sharing coordinates!!','The drones have not stopped all night.'],dip:['Trust, but keep the receipts.','My cousins live there. This is good for us.','Let us see how long it lasts.','Trade was already up at the port.','Read the small print, friends.'],pol:['I read all of it so you do not have to. It is fine.','Voted. Tired. Hopeful.','They always say that.','Can someone explain what changes for renters?','The AI wrote a better version of this.'],econ:['My landlord is laughing.','Bought the dip. There was another dip.','Bread is up again in my block.','Paychecks first, charts later.','Hiring at the shipyard, by the way.'],sport:['Robbed. ROBBED.','I was there!!','Our whole tower is screaming.','That was offside in any century.'],nat:['Neighbors, knock on doors on your floor.','The sea wall held. Thank you, engineers.','Lost power, found candles.','Sending the kids inland.']};
const first=t=>{const p=String(t||'').match(/^.{30,}?[.!?](?=\s|$)/);return p?p[0]:String(t||'')};
/* one event, seen as a post. Nothing is stored: the same event always makes the same post */
function asPost(s,e){const n=s.n(e.n[0])||s.live()[0],h=H(s,'post/'+e.id),c=pick(CAST[e.t]||CAST.war,h>>>3)(n),kind=c[2],g=GROUP[e.t]||'pol',age=Math.max(0,s.S.day-e.d),grow=1-Math.exp(-(age+.35)/2.2),size=[0,3e4,9e5,2.6e7,8e7][C(e.i||1,1,4)]*(.5+(h>>>9)%100/80);
 return{id:'s'+e.id,e,n:n.i,d:e.d,g,author:c[0],kind,handle:kind===3?low(n.leader.nm):kind===2?c[1]:c[1]+low(n.name),lead:pick(OPEN[e.t]||OPEN.inc,h>>>5),text:e.h,more:first(e.b[0]),tag:tagOf(s,e),views:size*grow,likes:size*grow*(.03+(h>>>4)%50/1000),re:size*grow*(.006+(h>>>6)%40/4000),talk:size*grow*(.003+(h>>>7)%30/9000)}}
function tagOf(s,e){const a=s.n(e.n[0]),b=s.n(e.n[1]);switch(GROUP[e.t]){case'war':return '#'+(a&&b?tidy(a.name)+'Vs'+tidy(b.name):a?tidy(a.name)+'Front':'TheFront');case'dip':return '#'+(a&&b?tidy(a.name)+tidy(b.name)+(e.t==='peace'?'Peace':e.t==='sanc'||e.t==='betray'?'Split':'Deal'):'Accords');case'econ':return e.t==='tech'?'#Breakthrough':'#'+(a?tidy(a.adj):'World')+'Markets';case'sport':return '#MatchDay';case'nat':return e.r>=0?'#StaySafe'+tidy(s.S.R[e.r].nm):'#StaySafe';default:return '#'+(a?tidy(a.name):'')+({elect:'Votes',scandal:'Leaks',coup:'Now',unrest:'Streets'}[e.t]||'Politics')}}
/* what is loud right now */
D.trends2030=s=>{const T=new Map();for(const e of s.S.news){const age=s.S.day-e.d;if(age>60)break;const t=tagOf(s,e),q=T.get(t)||{tag:t,v:0,new:0,e};q.v+=[0,4e4,1.1e6,3e7,8e7][C(e.i||1,1,4)]*Math.exp(-age/16);if(age<5)q.new=1;T.set(t,q)}const r=net(s).rumor;if(r)T.set('#'+r.tag,{tag:'#'+r.tag,v:4.4e7,new:1,hot:1});for(const q of T.values())q.v*=.55+(Math.abs(H(s,q.tag))%90)/100;return[...T.values()].sort((a,b)=>b.v-a.v).slice(0,10)};
D.feed2030=(s,f='all',tag)=>{const ch=net(s),L=[];if(f!=='mine')for(const e of s.S.news){if(L.length>=70)break;if(!e.n?.length||!s.n(e.n[0]))continue;if((e.i||1)<2&&s.me?.i!==e.n[0]&&f==='all'&&!tag)continue;L.push(asPost(s,e))}for(const p of ch.posts)if(p.kind!=='news')L.push({...p,row:p});
 return L.filter(p=>tag?p.tag===tag||(p.text||'').includes(tag):f==='all'||(f==='follow'?(ch.follow.includes(p.n)||ch.founders?.includes(p.founder)):f==='mine'?p.row?.kind==='mine':p.g===f)).sort((a,b)=>b.d-a.d||(b.views||0)-(a.views||0)).slice(0,24)};
/* ---------- faces and pictures ---------- */
const orb=(ic2,col)=>'<span class="pAv org" style="--c:'+col+'">'+D.ic(ic2)+'</span>';
const avatar=(s,p)=>{const n=s.n(p.n),col=n?.col||'#7fd7ff';try{if(p.row){const k=p.row.kind;if(k==='mine')return '<span class="pAv me">'+D.face(p.author,col)+'</span>';if(k==='ballot')return orb('vote',col);if(k==='desk')return orb('star','#7ff0dd');return '<span class="pAv">'+D.face(handleName(p.author),col)+'</span>'}if(p.kind===3)return '<span class="pAv">'+D.face(n.leader.nm,col)+'</span>';if(p.kind===1)return '<span class="pAv flag">'+U.fl(n)+'</span>';if(p.kind===2)return orb({econ:'econ',sport:'ball',nat:'smoke',war:'target'}[p.g]||'spark','#7ff0dd');return '<span class="pAv">'+D.face(handleName(p.handle),col)+'</span>'}catch(e){return orb('star',col)}};
const handleName=h=>{const F=D.FIRST||['Mira'],L=D.LAST||['Vale'],k=D.hash(h);return pick(F,k)+' '+pick(L,k>>>7)};
/* a snapshot: the city of 2030 under the light of what happened */
const SKY={war:['#1a0d1c','#b2402c','#ffb35c'],dip:['#0c2f4c','#4f9fc4','#ffe6b0'],pol:['#101f3f','#4b62b4','#9fd8ff'],econ:['#06252f','#1c8a86','#a8ffe0'],sport:['#0c1c40','#2f6fd8','#ffffff'],nat:['#101c28','#4c6a80','#cfe6f2']};
function snap(s,p){const n=s.n(p.n),h=H(s,'snap/'+p.id),[a,b,c]=SKY[p.g]||SKY.pol,r=i=>(Math.imul(h^i*2654435761,1597334677)>>>0)/4294967296;let x=-6,t='';for(let i=0;x<330;i++){const w=10+r(i)*20,H2=22+r(i+40)*70*(1-Math.abs(x-160)/330);t+='<rect x="'+x.toFixed(0)+'" y="'+(142-H2).toFixed(0)+'" width="'+w.toFixed(0)+'" height="'+H2.toFixed(0)+'" fill="'+(i%3?'#081522':'#0c1e2f')+'"/>';for(let k=0;k<4;k++)if(r(i*9+k)>.45)t+='<rect x="'+(x+2+r(i*7+k)*(w-6)).toFixed(0)+'" y="'+(146-H2+k*9).toFixed(0)+'" width="3" height="2" fill="'+c+'" opacity=".8"/>';x+=w+1}
 let over='';if(p.g==='war'){for(let i=0;i<5;i++)over+='<path d="M'+(r(i+90)*320).toFixed(0)+' 140L'+(r(i+95)*320).toFixed(0)+' '+(8+r(i+99)*40).toFixed(0)+'" stroke="'+(i&1?'#ffcf8a':'#8fe6ff')+'" stroke-width="1.6" opacity=".85"/>';over+='<ellipse cx="'+(60+r(3)*200).toFixed(0)+'" cy="118" rx="46" ry="26" fill="#ff9a4a" opacity=".45"/>'}else if(p.g==='econ'){let q='',y=100;for(let i=0;i<17;i++){y=C(y-(r(i+60)-.45)*24,26,130);q+=(i?'L':'M')+i*20+' '+y.toFixed(0)}over='<path d="'+q+'" fill="none" stroke="'+c+'" stroke-width="3"/>'}else if(p.g==='sport')over='<path d="M40 150L90 10L120 150M280 150L230 10L200 150" fill="#fff" opacity=".22"/>';else if(p.g==='nat')for(let i=0;i<34;i++)over+='<path d="M'+(r(i+200)*330).toFixed(0)+' '+(r(i+240)*140).toFixed(0)+'l-7 17" stroke="#d6f0ff" opacity=".5"/>';else over='<circle cx="'+(70+r(5)*190).toFixed(0)+'" cy="46" r="17" fill="'+c+'" opacity=".9"/>';
 let hero='';if(p.g==='war'&&n&&D.unitURI)try{const u=D.unitURI(pick(['arm','inf','art'],h>>>8),n.col,n.col2);if(u)hero='<img src="'+u+'" alt="">'}catch(e){}
 return '<div class="pPic"><svg viewBox="0 0 320 142" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Photo"><defs><linearGradient id="k'+p.id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect width="320" height="142" fill="url(#k'+p.id+')"/>'+(p.g==='war'?t+over:over+t)+'</svg>'+hero+'</div>'}
/* ---------- the card ---------- */
const tick='<i class="pOk" aria-label="Verified">✓</i>',num=(ic2,v,l)=>'<span aria-label="'+l+'">'+ic2+' '+count(v)+'</span>';
function card(s,p,open=false){
 const ch=net(s),r=p.row,n=s.n(p.n),mine=r?.kind==='mine',liked=r?r.liked:ch.hearts?.includes(p.id);
 const who=r?E(n?.name||'Archive'):'@'+E(p.handle);
 const check=r?(mine||r.kind!=='citizen'?tick:''):p.kind===2?'<i class="pBot">AI</i>':p.kind===1||p.kind===3?tick:'';
 const name=mine?'You':E(p.author);
 const body=r?'<p>'+E(r.text)+'</p>'+(r.out?'<p class="pOut '+(r.win?'up':'dn')+'">'+E(r.out)+'</p>':''):
  '<button class="pBody" data-a="pulseThread:'+p.e.id+'"><p>'+E(p.text)+'</p>'+
  (open?snap(s,p):p.more&&p.more!==p.text?'<p class="pSub">'+E(p.more)+'</p>':'')+'</button>';
 const love='<button aria-pressed="'+!!liked+'" data-a="'+(r?'pulseHeart:':'pulseLove:')+p.id+'" class="'+(liked?'lit':'')+'">♥ '+count((r?.views?r.views*.05:p.likes)+Number(!!liked))+'</button>';
 const replies=r?'<details data-persist="reply'+r.id+'"><summary>Replies · '+r.replies.length+'</summary>'+
  r.replies.map(x=>'<p>'+E(x)+'</p>').join('')+(s.me&&r.replies.length<9?compose(r.id,'Write a reply'):'')+'</details>':'';
 const read=r||open?'':'<button data-a="pulseThread:'+p.e.id+'">Read story →</button>';
 const follow=r?.founder?ch.founders?.includes(r.founder):ch.follow.includes(p.n);
 const more=mine?'':'<details class="pExtra" data-persist="more'+p.id+'"><summary>More</summary><div>'+
  '<button data-a="'+(r?.founder?'followFounder:'+r.founder:'pulseFollow:'+p.n)+'">'+(follow?'Unfollow':'Follow')+' '+E(r?.founder?p.author:n?.name||'nation')+'</button>'+
  toolsFor(s,p)+(p.views?num('Views',p.views,'Views'):'')+'</div></details>';
 return '<article class="pPost'+(mine?' own':'')+'">'+avatar(s,p)+'<div><header><button class="pName" data-a="pulseBio:'+p.id+'">'+name+check+'</button><small>'+who+' · '+ago(s,p.d)+'</small></header>'+
  body+'<footer>'+love+read+more+'</footer>'+replies+'</div></article>'
}
const compose=(id,label)=>'<div class="pulseInput"><input id="pulseText'+id+'" aria-label="'+label+'" maxlength="200" placeholder="'+label+'"><button data-a="pulseSend:'+id+'">Send</button></div>';
/* ---------- everybody else ---------- */
const TALK=[
 (s,n,c)=>'Approval at '+Math.round(n.appr)+'% and my neighbor still argues with the group chat about it.',
 (s,n,c)=>s.atWar(n.i)?'Families in '+c+' are watching the casualty feed refresh. Please be kind today.':'Night shift in '+c+'. Last bus is running late again.',
 (s,n)=>n.nationalAI?'The national AI answered my tax question in four seconds. It took me four days to understand it.':'AI services are still down. We are doing math on paper like our ancestors.',
 (s,n)=>n.ec.inf>5?'Bread costs what a scooter used to. Prices up '+n.ec.inf.toFixed(1)+'% and rising.':'Groceries under budget for once. Screenshotting this.',
 (s,n)=>n.ec.un>8?'Unemployment is at '+n.ec.un.toFixed(1)+'%. My whole floor is job hunting. Share leads, not opinions.':'Hiring! Three docks, two kitchens and a shipyard in my block alone.',
 (s,n,c)=>'Rode the train across '+c+' with my grandmother. She remembers when the ocean was over there.',
 (s,n)=>n.leader.robot?n.leader.nm+' has not slept since the election. Technically never. Still impressed.':'Say what you want about '+n.leader.nm+', the speech was shorter this time.',
 (s,n)=>n.corr>.35?'Paid a "processing fee" to pay a fee. '+n.name+', we need to talk.':'Got a permit in one visit. Is this what trust feels like?',
 (s,n,c)=>'The cyclists in '+c+' started leaving flowers on benches. Nobody programmed that. Nobody is stopping it.',
 (s,n)=>n.hap>58?'Small thing, big day: my kid got into the science academy.':'Three jobs, one apartment, zero chairs. How is everyone else doing?',
 (s,n)=>'Who else in '+n.name+' woke up at 3 to watch the launch? You could feel it in the windows.',
 (s,n,c)=>'Lost: one delivery drone, answers to Biscuit. Last seen over '+c+'.',
 (s,n)=>n.safe<45?'Walked home with my keys in my hand again. '+n.name+' should be better than this.':'Left my bag on the tram. It was on my door in an hour with a note.',
 (s,n)=>'Hot take: '+n.name+' has the best rooftop tomatoes on the planet. I will not be answering questions.',
 (s,n,c)=>s.atWar(n.i)?'Third blackout this week in '+c+'. We cooked everything in the freezer and fed the building.':'The whole tower in '+c+' is singing for somebody. No idea who. Happy birthday.',
 (s,n)=>'My representative replied to my post. With an emoji. This is democracy now.'];
const NICK=['nightbus','saltwater','tower9','rooftop','lowtide','oldport','paperkite','lamplight','tramline','sundial','fern','cobalt','hopscotch','marrow','juniper','staticky'];
D.voice2030=(s,n,r)=>{const ch=net(s),used=ch.said??=[];let i=r.i(0,TALK.length-1),k=0;while(used.includes(i)&&k++<TALK.length)i=(i+5)%TALK.length;used.unshift(i);used.length=Math.min(used.length,11);return{who:'@'+r.pick(NICK)+'_'+r.i(2,99),text:TALK[i](s,n,s.S.R[n.cap].nm)}};
/* ---------- your account ---------- */
const bl=(n,k,v)=>{if(n.blocs?.[k])n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
M.followers=function(){const n=this.me;return n?Math.max(1e3,this.pop(n.i)*1e6*(.06+n.appr/170)*(1+(net(this).fame||0)/100)):0};
const myName=s=>s.S.me?.office==='head'?s.me.leader.nm:s.me?.parties[s.S.me.party]?.ld||s.me?.leader.nm||'';
const foe=s=>{const L=s.live().filter(b=>b.i!==s.me.i);return L.find(b=>s.war(s.me.i,b.i))||L.filter(b=>!s.P(s.me.i,b.i)?.al).sort((a,b)=>s.O(a.i,s.me.i)-s.O(b.i,s.me.i))[0]||L[0]},pal=s=>s.live().filter(b=>b.i!==s.me.i&&!s.war(s.me.i,b.i)).sort((a,b)=>s.O(b.i,s.me.i)-s.O(a.i,s.me.i))[0];
const MOVES={
 rally:{n:'Go live',c:4,s:'Talk straight to your followers. Students and workers warm to you.',odds:.42,t:s=>'Live from '+s.S.R[s.me.cap].nm+'. No script, no filter. Ask me anything.',win:(s,n)=>{bl(n,'youth',6);bl(n,'work',4);bl(n,'mid',2)},lose:(s,n)=>{bl(n,'youth',-3)}},
 plain:{n:'Explain it',c:3,s:'A calm thread with the numbers. Small and safe.',odds:.8,t:s=>'Thread. What we spent, what it bought, and what comes next. Numbers attached, judge for yourselves.',win:(s,n)=>{bl(n,'mid',3);bl(n,'retire',2)},lose:(s,n)=>{bl(n,'mid',1)}},
 reach:{n:'Reach out',c:3,to:pal,s:'Greet a friendly nation in public. Relations improve.',odds:.75,t:(s,b)=>'To our friends in '+b.name+': the door is open and the kettle is on.',win:(s,n,b)=>{s.op(b.i,n.i,7);s.op(n.i,b.i,4)},lose:(s,n,b)=>{s.op(b.i,n.i,2)}},
 call:{n:'Call them out',c:3,to:foe,s:'Name a rival. Service families cheer, relations suffer.',odds:.55,t:(s,b)=>'The whole world can see what '+b.name+' is doing. So can we.',win:(s,n,b)=>{bl(n,'vet',6);bl(n,'rural',4);n.pride=C(n.pride+2,-80,80);s.op(b.i,n.i,-9)},lose:(s,n,b)=>{bl(n,'youth',-4);s.op(b.i,n.i,-9)}},
 meme:{n:'Post a joke',c:1,s:'It either flies or it follows you for years.',odds:.38,t:s=>pick(['My security detail is a toaster with ambition.','Asked the national AI for a day off. It scheduled a meeting about it.','Cabinet ran long. The coffee has filed for asylum.','I have been told to stop posting. Anyway.'],H(s,'meme/'+s.S.day)),win:(s,n)=>{bl(n,'youth',9);bl(n,'mid',2);net(s).fame=C((net(s).fame||0)+6,0,60)},lose:(s,n)=>{bl(n,'youth',-3);bl(n,'retire',-4);bl(n,'mid',-2)}}};
M.pulseOdds=function(k){const n=this.me,ch=net(this);return C(MOVES[k].odds+(n.appr-50)/160+(ch.fame||0)/400,.08,.95)};
M.pulseWait=function(){return Math.max(0,(net(this).next||0)-this.S.day)};
M.pulsePost=function(k){const n=this.me,m=this.S.me,v=MOVES[k],ch=net(this);if(!n||!v||this.pulseWait()||m.pc<v.c)return null;const b=v.to?.(this);if(v.to&&!b)return null;const r=new D.Rng(this.S.seed+'/reach/'+ch.id+'/'+this.S.day),win=r.chance(this.pulseOdds(k)),reach=this.followers()*(win?r.r(1.6,6):r.r(.25,.9));m.pc-=v.c;ch.next=this.S.day+6;v[win?'win':'lose'](this,n,b);
 const row={id:++ch.id,n:n.i,d:this.S.day,author:myName(this),text:v.t(this,b),kind:'mine',likes:0,views:Math.round(reach),win,out:win?(reach>this.followers()*3?'Viral. ':'Landed well. ')+outcome(k,b,1):'Fell flat. '+outcome(k,b,0),replies:[pick(win?['Finally a leader who talks like a person.','Reposting this to everyone I know.','Ok that was good.']:['Who approved this?','Delete it, delete it now.','My toaster has better posts.'],H(this,'r'+ch.id))]};ch.posts.unshift(row);ch.posts.length=Math.min(ch.posts.length,80);ch.fame=C((ch.fame||0)+(win?2:-1),0,60);return row};
const outcome=(k,b,w)=>({rally:w?'Students and workers are warmer to you.':'Students rolled their eyes.',plain:'The middle class read it.',reach:w?b?.name+' answered with a heart.':'Polite silence from '+b?.name+'.',call:w?'Service families cheer. '+b?.name+' does not.':'It looked petty, and '+b?.name+' noticed.',meme:w?'The whole youth vote is quoting you.':'It will follow you for years.'})[k];
/* ---------- somebody made something up ---------- */
const LIES=[['TapeGate','A clip of you laughing at a bread line is everywhere. You were never there.'],['GhostVilla','They say you own a beachfront villa. The picture is of a hotel.'],['TwoFaces','Millions think you have been replaced by a body double. The proof is a bad camera angle.'],['CutTheWater','A forged order says you will shut off water to three districts.'],['SoldOut','A fake contract says you sold the port for a private jet.'],['EmptyTanks','A doctored report says the army has nine days of power left.']];
M.answerRumor=function(k){const ch=net(this),r=ch.rumor,n=this.me,m=this.S.me;if(!r||!n)return null;const cost=this.traceCost();if(k==='proof'){if(m.pc<6)return null;m.pc-=6;bl(n,'mid',3);bl(n,'retire',1)}else if(k==='trace'){if(!n.nationalAI||n.ec.tre<cost)return null;D.payOnce(n,'intelOps',cost);bl(n,'youth',3);if(r.by>=0&&this.n(r.by)?.alive){this.op(n.i,r.by,-10);this.op(r.by,n.i,-4);this.news('scandal',[n.i,r.by],this.n(r.by).name+' caught running fake accounts',['The national AI of '+n.name+' followed the clip back through nine networks to a server farm in '+this.S.R[this.n(r.by).cap].nm+'.'],{i:2})}else this.news('scandal',n.i,'Viral clip traced to a teenager in '+this.S.R[n.cap].nm,['The account had forty followers last week. It has eleven million now, and a very worried mother.'],{i:1})}else return null;const out={k,by:r.by};ch.rumor=null;ch.lie=this.S.day+50+H(this,'gap/'+this.S.day)%60;return out};
M.traceCost=function(){return+Math.max(.2,this.me.ec.gdp*.0008).toFixed(2)};
const day=M.dayParts;M.dayParts=function*(){const d=this.S.day;yield*day.call(this);const S=this.S;if(d===S.day)return;
 const ch=net(this),n=this.me;
 this.crewDay();
 for(const row of ch.posts)if(row.kind==='mine'&&row.d===d&&row.replies.length<9){
  row.likes+=D.hash(row.text+S.seed)%750+5;
  row.replies.push(this.n(row.n)?.appr>=50?'@marketwalk  We’re listening. What happens next?':'@civicwatch  Can we see the numbers?')
 }
 if(S.day%7===0){
  const rng=new D.Rng(S.seed+'/pulse/'+S.day);
  for(const country of new Set([n,rng.pick(this.live())])){
   if(!country?.alive)continue;
   const v=D.voice2030(this,country,rng);post(this,country,v.who,v.text,'citizen')
  }
 }
 if(!n?.alive)return;
 for(const p of ch.posts)if(p.views&&S.day-p.d<9)p.views=Math.round(p.views*(p.win?1.16:1.03));
 if(ch.rumor){if(S.day>=ch.rumor.end){const bad=new D.Rng(S.seed+'/lie/'+S.day).chance(.6);if(bad){bl(n,'mid',-4);bl(n,'retire',-4);bl(n,'youth',-3);this.emit('toast','#'+ch.rumor.tag+' stuck. People believe it')}else this.emit('toast','#'+ch.rumor.tag+' burned out on its own');ch.rumor=null;ch.lie=S.day+50+H(this,'gap/'+S.day)%60}}
 else{ch.lie??=S.day+35+H(this,'lie0')%40;if(S.day>=ch.lie){const h=H(this,'lie/'+S.day),L=LIES[h%LIES.length],b=foe(this);ch.rumor={tag:L[0],x:L[1],d:S.day,end:S.day+14,by:b&&this.O(b.i,n.i)<-15&&(h>>>5)%3?b.i:-1};this.emit('toast','#'+L[0]+' is trending, and it is about you')}}};
const channel=net;
function post(s,n,author,text,kind,extra={}){
 const ch=channel(s),id=++ch.id;
 const likes=kind==='mine'?0:D.hash(s.S.seed+'/pulse/'+id)%1750+23;
 const row={id,n:n.i,d:s.S.day,author,text,kind,likes,replies:[],...extra};
 ch.posts.unshift(row);ch.posts.length=Math.min(ch.posts.length,80);return row
}
M.pulseWrite=function(text,parent=0){
 if(!this.me)return false;
 const msg=String(text||'').trim().slice(0,200);if(!msg)return false;
 if(parent){
  const item=channel(this).posts.find(p=>p.id===parent);
  if(!item||item.replies.length>=9)return false;
  item.replies.push(this.me.name+'  '+msg)
 }else post(this,this.me,myName(this),msg,'mine');
 return true
};
function redraw(){U.panel();U.autosave(1)}
A.pulseSend=id=>{
 const field=document.querySelector('#pulseText'+id);
 if(!U.sim.pulseWrite(field?.value,+id))return U.toast('Enter a message or choose another thread');
 field.value='';if(!+id){net(U.sim).filter='mine';U.tagOn=null}redraw()
};
A.pulseHeart=id=>{
 const row=channel(U.sim).posts.find(p=>p.id===+id);if(!row)return;
 row.liked=!row.liked;redraw()
};
A.pulseFollow=id=>{
 const ch=channel(U.sim);ch.follow=ch.follow.includes(+id)?ch.follow.filter(i=>i!==+id):ch.follow.concat(+id);redraw()
};
/* ---------- the screens ---------- */
const FILT=[['all','Feed'],['follow','Following'],['mine','My posts']];
const TOPICS=[['war','War'],['pol','Politics'],['econ','Money'],['dip','World'],['sport','Sport']];
// The simulation replaces panel markup while the clock runs. Preserve drafts,
// selection and disclosure state within this feed, including the empty composer.
const panel=U.panel;
U.panel=function(top){
 if(top||U.tab!=='news'||U.sub.news!=='pulse')return panel.apply(this,arguments);
 const all=q=>Array.from(document.querySelectorAll?.('.pNet '+q)||[]);
 const opened=new Set(all('details[data-persist][open]').map(el=>el.dataset.persist));
 const drafts=all('.pulseInput input').map(el=>[el.id,el.value,el===document.activeElement,el.selectionStart,el.selectionEnd]);
 const result=panel.apply(this,arguments);
 for(const el of all('details[data-persist]'))if(opened.has(el.dataset.persist))el.open=true;
 for(const [id,value,focus,a,b] of drafts){
  const el=document.getElementById(id);if(!el)continue;
  el.value=value;
  if(focus){el.focus({preventScroll:true});el.setSelectionRange(a,b)}
 }
 return result
};
const redo=redraw;
A.pulseFeed=k=>{const ch=net(U.sim);ch.filter=k;U.tagOn=null;redo()};A.pulseTag=t=>{net(U.sim).filter='all';U.tagOn=U.tagOn===t?null:t;U.go('news','pulse')};
A.pulseLove=id=>{const ch=net(U.sim),L=ch.hearts??=[];const i=L.indexOf(id);i<0?L.unshift(id):L.splice(i,1);L.length=Math.min(L.length,60);redo()};
A.pulseMove=k=>{const s=U.sim,r=s.pulsePost(k);if(!r)return U.toast(MOVES[k]?.to&&!MOVES[k].to(s)?'No eligible nation right now':s.pulseWait()?'Your followers need a rest. Post again in '+s.pulseWait()+' days':'You need '+MOVES[k].c+' influence');D.audio?.play?.(r.win?'goal':'fail');net(s).filter='mine';U.tagOn=null;U.toast(r.out);U.hud();redo()};
A.pulseRumor=k=>{const s=U.sim,r=s.answerRumor(k);if(!r)return U.toast(k==='proof'?'You need 6 influence':'Needs your national AI and $'+D.money(s.traceCost()));U.toast(k==='proof'?'You posted the originals. It is over':r.by>=0?'Traced to '+s.n(r.by).name:'It was a teenager. The internet has moved on');U.hud();redo()};
const leaders=s=>{const me=s.me?.i,ch=net(s);return s.live().map(n=>({n,w:(n.i===me?1e3:0)+(me!==undefined&&s.war(me,n.i)?400:0)+(ch.follow.includes(n.i)?200:0)+(s.atWar(n.i)?60:0)+Math.min(50,s.pow(n.i)/8)})).sort((a,b)=>b.w-a.w).slice(0,12).map(({n})=>'<button data-a="pulseFollow:'+n.i+'" aria-pressed="'+ch.follow.includes(n.i)+'" class="'+(s.atWar(n.i)?'hot':'')+'"><span class="pAv">'+D.face(n.leader.nm,n.col)+'</span><small>'+E((ch.follow.includes(n.i)?'✓ ':'+ ')+n.name)+'</small></button>').join('')};
function statements(s,wait){
 const me=s.S.me;
 const rows=Object.entries(MOVES).map(([k,v])=>{
  const b=v.to?.(s),off=wait||me.pc<v.c||v.to&&!b;
  return '<button data-a="pulseMove:'+k+'" '+(off?'disabled':'')+'><b>'+v.n+(b?' · '+E(b.name):'')+'</b><span>'+v.s+'</span><i>'+v.c+' influence · '+(v.to&&!b?'No target':Math.round(s.pulseOdds(k)*100)+'% chance of success')+'</i></button>'
 }).join('');
 return '<details data-persist="statements"><summary>Make a statement · costs influence</summary><p class="pSub">'+Math.floor(me.pc)+' influence available. '+(wait?'Try again in '+wait+' days.':'Statements can change public opinion or foreign relations.')+'</p><div class="pMoves">'+rows+'</div></details>'
}
U.PN.news_pulse=()=>{
 const s=U.sim,ch=net(s),f=ch.filter||'all',tag=U.tagOn,r=s.me&&ch.rumor;
 const topic=TOPICS.find(([k])=>f===k),active=tag||topic?.[1];
 const nav=FILT.filter(([k])=>k!=='mine'||s.me).map(([k,l])=>'<button aria-pressed="'+(k===f&&!tag)+'" class="'+(k===f&&!tag?'lit':'')+'" data-a="pulseFeed:'+k+'">'+l+'</button>').join('');
 const posts=D.feed2030(s,f,tag).map(p=>card(s,p)).join('');
 const empty=f==='follow'?'Follow a country below to see its posts here.':f==='mine'?'Write your first post above.':'No posts yet. Advance the game clock to see updates.';
 return '<div class="pNet simpleFeed"><div class="pTop"><span>'+(s.me?'<b>'+count(s.followers())+'</b> followers':'World feed')+'</span><button data-a="pulseInbox">Activity'+(ch.unread?' · '+ch.unread:'')+'</button></div>'+
  (r?'<section class="pLie"><small>RUMOR · '+Math.max(0,r.end-s.S.day)+' DAYS LEFT</small><p>'+E(r.x)+'</p><button data-a="pulseRumor:proof" '+(s.S.me.pc<6?'disabled':'')+'><b>Disprove it · 6 influence</b></button><button data-a="pulseRumor:trace" '+(!s.me.nationalAI||s.me.ec.tre<s.traceCost()?'disabled':'')+'><b>Trace with national AI · $'+D.money(s.traceCost())+'</b></button><p class="pSub">Ignoring it could cost you support.</p></section>':'')+
  (s.me?'<section class="pSay">'+compose(0,'Write a free post')+statements(s,s.pulseWait())+'</section>':'')+
  '<div class="pFilter">'+nav+'</div>'+
  (active?'<button class="pClear" data-a="pulseFeed:all">'+E(active)+'　× Clear filter</button>':'')+
  (f==='follow'?'<details data-persist="people" '+(!posts?'open':'')+'><summary>Find countries to follow</summary><div class="pBar">'+leaders(s)+'</div></details>':'')+
  (f!=='mine'&&f!=='follow'?bulletin(s):'')+
  (posts||'<p class="pSub">'+empty+'</p>')+'</div>'
};

U.PN.news_trends=()=>{const s=U.sim,T=D.trends2030(s);return '<div class="pNet"><small>PULSE　/　RIGHT NOW</small><h2>Trending</h2>'+T.map((t,i)=>'<button class="pTrend'+(t.hot?' hot':'')+'" data-a="pulseTag:'+E(t.tag)+'"><i>'+(i+1)+'</i><div><b>'+E(t.tag)+'</b><small>'+count(t.v)+' posts'+(t.new?' · rising':'')+'</small></div><svg viewBox="0 0 60 20" aria-hidden="true"><path d="'+[...Array(9)].map((_,k)=>(k?'L':'M')+k*7.5+' '+(17-(H(s,t.tag+k)%9)-(t.new?k*.9:(8-k)*.6)).toFixed(1)).join('')+'"/></svg></button>').join('')+(T.length?'':'<p class="pSub">Quiet out there. Press play.</p>')+'</div>'};
/* an event opened from the ticker, the map or the feed is a thread */
A.pulseThread=id=>{const s=U.sim,e=s.S.news.find(e=>e.id===+id);if(!e)return;if(U.hot&&U.hot.id===e.id)U.hot=e;const p=asPost(s,e),L=SAY[p.g]||SAY.pol,h=H(s,'say/'+e.id),K=[...new Set([0,1,2,3].map(i=>pick(L,(h>>>i*3)+i)))];
 U.open(()=>({t:'Pulse',s:'@'+p.handle+' · '+s.date(e.d),b:'<div class="pNet thread">'+card(s,p,1)+e.b.map(t=>'<p class="pLong">'+E(t)+'</p>').join('')+'<div class="chips">'+e.n.map(i=>s.n(i)).filter(Boolean).map(n=>'<button class="chip" data-a="nation:'+n.i+'">'+U.fl(n)+E(n.name)+'</button>').join('')+'<button class="chip" data-a="pulseTag:'+E(p.tag)+'">'+E(p.tag)+'</button></div><h3>'+count(p.talk)+' replies</h3>'+K.map((t,i)=>{const nm=handleName('c'+e.id+i),q=p.likes*(.02+(h>>>i)%9/200);return '<div class="pRe"><span class="pAv">'+D.face(nm,s.n(p.n).col2||'#456')+'</span><div><b>'+E(nm)+'</b><p>'+E(t)+'</p><small>♥ '+count(q)+'</small></div></div>'}).join('')+'</div>',f:e.r>=0?'<button class="btn pri" data-a="where:'+e.r+'">'+D.ic('pin')+'Show '+E(s.S.R[e.r].nm)+' on the map</button>':''}))};

// Pulse • dispatches, public profiles and activity
const desks=[
 ['The Ledger','Business','What will this cost local employers?'],
 ['Common Ground','Labor','Who picks up the tab on payday?'],
 ['The Sentinel','Security','What changes at the border tonight?']
];
function notice(s,msg){
 const ch=net(s),box=ch.alerts??=[];
 box.unshift({d:s.S.day,msg});box.length=Math.min(box.length,30);
 ch.unread=Math.min(box.length,(ch.unread||0)+1)
}
function owner(s){
 const list=s.street().rich;
 return list.find(z=>z.id===net(s).publisher)||list[0]
}
function priority(s){
 const z=owner(s);
 return z?['econ','pol','war'][H(s,'media'+z.id)%3]:''
}
const dispatchDay=M.dayParts;
M.dayParts=function*(){
 const before=this.S.day;
 yield*dispatchDay.call(this);
 const s=this,S=s.S,d=S.day,n=s.me;
 if(d===before||!n?.alive)return;
 const ch=net(s);
 for(const r of ch.posts){
  if(r.kind!=='mine'||r.d!==before)continue;
  if(!r.out&&!r.shared&&d>=(ch.nextOrganic||0)){
   ch.nextOrganic=d+5;
   const h=H(s,r.text+d),ok=h%100<C(n.appr+10,15,90),viral=h%7===0;
   r.win=ok;r.views=Math.round(s.followers()*(viral?3.2:.15+(h%50)/100));
   r.out=(viral?'Viral · ':'')+(ok?'New followers after your post':'Boycott calls spread · followers lost');
   ch.fame=C((ch.fame||0)+(ok?1:-1)*(viral?3:1),-40,80);
   if(!ok&&viral)bl(n,'youth',-2);
   if(r.replies.length<9)r.replies.push(ok?'@frontrow  Sharing this with my whole group.':'@walkout  Unfollowed. #Boycott')
  }
  notice(s,(r.out||'New reactions')+' · '+r.text.slice(0,80))
 }
 if(d<(ch.nextDesk||0))return;
 const e=S.news.find(x=>x.n?.includes(n.i)&&d-x.d<=5&&!(ch.covered||[]).includes(x.id)&&
  (x.i>=2||['elect','scandal','unrest','battle','law','econ'].includes(x.t)));
 if(!e)return;
 ch.nextDesk=d+3;
 (ch.covered??=[]).unshift(e.id);ch.covered.length=Math.min(8,ch.covered.length);
 const h=H(s,'desk'+e.id),g=GROUP[e.t]||'pol',tag=tagOf(s,e),desk=desks[h%3];
 const leak=e.t==='scandal'||(e.t==='inc'&&/sp(y|ies)|intel|agent/i.test(e.h));
 const send=(who,role,line,country=n,kind='desk')=>post(s,country,who,line+' '+tag,kind,
 {role,g,tag,story:e.id,views:12000+h%760000,replies:[]});
 send(desk[0],desk[1]+' desk',(leak?'Leaked briefing · ':'')+e.h+' — '+desk[2]);
 const abroad=s.live().find(b=>b!==n&&e.n.includes(b.i))||pick(s.live().filter(b=>b!==n),h);
 const a=g==='war'&&S.armies.find(a=>a.n===n.i&&a.officer&&a.u.length);
 if(a)send(a.officer.nm,D.grades[D.grade(a.officer)],'Our families heard the news too. Give them a call when you can.');
 else if(abroad&&h%2)send(abroad.leader.nm,'Head of state','We’re following developments in '+n.name+'. '+(s.O(abroad.i,n.i)<0?'Our patience has limits.':'We stand ready to talk.'),abroad);
 else send('Nova Vale','Recording artist',pick(['Paused rehearsal to watch this. Is everyone back home okay?','The crowd started chanting this between songs last night.','I asked for a night off politics. My group chat had other plans.'],h));
 if(abroad&&h%2===0)send('@MetroWindow','Citizen','Watching from '+abroad.name+'. This just took over our entire feed.',abroad,'citizen');
 if(e.i>=3||leak||e.t==='elect'){
  ch.stream={id:e.id,d,tag,title:e.h,desk:desk[0]};
  notice(s,'Live · '+e.h);
  if(leak&&e.n[0]===n.i){bl(n,'mid',-1);ch.fame=C((ch.fame||0)-2,-40,80);notice(s,'Leak backlash · middle class support and followers fell')}
 }
 if(g==='war'||n.appr<45||leak)send('@BudgetGoblin','Satire',pick(['My tax money is having a more exciting year than I am 😭','The spokesperson just opened a second bottle of water. We’re cooked.','Breaking: the emergency meeting has scheduled another meeting.'],h),n,'citizen')
};
const originalFeed=D.feed2030;
D.feed2030=(s,f='all',tag)=>{
 const rows=originalFeed(s,f,tag),ch=net(s);
 if(f!=='all'||tag||ch.latest!==false)return rows;
 const topic=priority(s);
 const score=p=>p.d+(p.g===topic?3:0)+(p.founder&&p.founder===owner(s)?.id?4:0);
 return rows.sort((a,b)=>score(b)-score(a))
};
function lookup(s,key){
 if(key.startsWith('s')){
  const e=s.S.news.find(x=>'s'+x.id===key);
  return e&&asPost(s,e)
 }
 const row=net(s).posts.find(r=>r.id===+key);
 return row&&{...row,row}
}
function toolsFor(s,p){
 const shared=net(s).posts.some(r=>r.shared===String(p.id));
 return (s.me&&p.kind!=='mine'?'<button data-a="pulseShare:'+p.id+'" '+(shared?'disabled':'')+'>'+(shared?'Reposted':'Repost')+'</button>':'')
}
A.pulseShare=id=>{
 const s=U.sim,p=lookup(s,id),ch=net(s);
 if(!p||!s.me||p.kind==='mine'||ch.posts.some(r=>r.shared===String(id)))return;
 post(s,s.me,myName(s),'↻ '+p.author+' · '+p.text,'mine',{shared:String(id),g:p.g,tag:p.tag});
 ch.filter='mine';U.tagOn=null;redraw();U.toast('Reposted to your profile')
};
A.pulseBio=id=>{
 const s=U.sim,p=lookup(s,id);if(!p)return;
 const list=[...net(s).posts,...s.S.news.filter(x=>x.n?.length&&s.n(x.n[0])).slice(0,70).map(e=>asPost(s,e))]
 .filter(x=>x.author===p.author&&x.n===p.n).sort((a,b)=>b.d-a.d);
 U.open(()=>({t:E(p.author),s:E(s.n(p.n)?.name||'Archive'),b:'<div class="pNet"><h3>'+E(p.role||({'mine':'Your account',official:'Public figure',3:'Head of state',1:'Organization',2:'Automated account'}[p.kind]|| (p.founder?'Founder':'Citizen')))+'</h3><small>'+count(list.reduce((v,x)=>v+(x.views||0),0))+' recent views · '+list.length+' posts</small>'+list.slice(0,10).map(x=>'<article class="console"><small>'+ago(s,x.d)+'</small><p>'+E(x.text)+'</p></article>').join('')+'</div>'}))
};
A.pulseInbox=()=>{
 const s=U.sim,ch=net(s);ch.unread=0;redraw();
 U.open(()=>({t:'Activity',s:'Pulse',b:(ch.alerts||[]).map(x=>'<div class="console"><small>'+ago(s,x.d)+'</small><p>'+E(x.msg)+'</p></div>').join('')||'Replies and major broadcasts will appear here.'}))
};
A.pulseOrder=()=>{const ch=net(U.sim);ch.latest=ch.latest===false;ch.filter='all';U.tagOn=null;redraw()};
A.pulseTrends=()=>U.go('news','trends');
function bulletin(s){
 const ch=net(s),z=owner(s),v=ch.stream,age=v?s.S.day-v.d:99;
 if(z)ch.publisher=z.id;
 const latest=ch.latest!==false;
 let html='<details data-persist="topics" class="pTopics"><summary>Topics & sorting · '+(latest?'Newest first':'Recommended')+'</summary><div>'+
  TOPICS.map(([k,l])=>'<button data-a="pulseFeed:'+k+'">'+l+'</button>').join('')+
  '<button data-a="pulseOrder">'+(latest?'Show recommended':'Newest first')+'</button></div>'+
  (z?'<small>Owned by '+E(z.nm)+' · Favors '+({econ:'business',pol:'politics',war:'defense'}[priority(s)])+'</small>':'')+'</details>';
 if(age<4&&age>=0){
 const updates=s.S.news.filter(x=>x.d>=v.d&&x.n?.includes(s.me?.i)&&x.id!==v.id).slice(0,3);
 html+='<section class="pSay" style="border-left:3px solid #fa6578"><small style="color:#fa8090">● LIVE · '+E(v.desk)+' · '+count((H(s,v.title)%900000+50000)*(1+age*.24))+' watching</small><h3>'+E(v.title)+'</h3>'+updates.map(x=>'<p>'+ago(s,x.d)+' · '+E(x.h)+'</p>').join('')+'<button data-a="pulseTag:'+E(v.tag)+'">Join '+E(v.tag)+'</button></section>'
 }
 return html
}

// Civilian spaceflight runs beside the military and cargo launch schedules.
const missions={
 orbit:{name:'Orbital research',days:7,crew:3,cost:1,oil:1,metal:1,water:1,reward:'chips'},
 moon:{name:'Lunar flyby',days:14,crew:4,cost:3,oil:3,metal:2,water:2,reward:'silicon'}
};
function lock(s,m){
 const n=s.me;
 if(!n?.alive||s.may('budget'))return 'Budget authority required';
 if(!n.operations?.rocket)return 'Establish the rocket program below';
 if(n.ec.tre<m.cost)return 'Insufficient treasury';
 return ['oil','metal','water'].filter(k=>!(n.hz.stock[k]>=m[k])).map(k=>'Need '+m[k]+' '+k).join(' · ')
}
M.flyCrew=function(k){
 if(!Object.hasOwn(missions,k))return false;
 const m=missions[k],n=this.me;
 if(lock(this,m))return false;
 D.payOnce(n,'operations',m.cost);
 for(const key of ['oil','metal','water'])n.hz.stock[key]-=m[key];
 const a=n.operations.agency??={serial:0,done:0,active:[]};
 const id=++a.serial;
 a.active.push({id,k,due:this.S.day+m.days});
 post(this,n,n.name+' Space Agency',m.name+' #'+id+' is airborne with '+m.crew+' astronauts. Splashdown expected '+this.date(this.S.day+m.days)+'.','space',{views:450000});
 return true
};
const brand=z=>z.nm.split(' ').pop()+' '+['Orbital','Aerospace','Starflight','Spaceways'][z.id%4];
const fans=(s,z)=>5000000+Math.abs(H(s,'founder/'+z.id))%72000000+(z.carrier?.trips||0)*350000;
const owners=s=>s.street().rich.filter(z=>z.don!=null||z.carrier);
M.crewDay=function(){
 const day=this.S.day;
 for(const n of this.S.N){
  const a=n.operations?.agency;
  if(!a?.active.length)continue;
  a.active=a.active.filter(f=>{
   if(f.due>day)return true;
   const m=missions[f.k];a.done++;
   if(n.alive){
    n.hz.stock[m.reward]+=2;
    this.news('tech',n.i,m.name+' #'+f.id+' returned safely',[m.crew+' astronauts recovered. Research delivered 2 '+m.reward+'.'],{i:2})
   }
   return false
  })
 }
 if(!this.S.street&&day%7)return;
 for(const z of owners(this)){
  const n=this.n(z.home);if(!n?.alive)continue;
  if(!z.carrier){
   if(z.cash<1||z.don==null)continue;
   z.cash-=.5;z.carrier={trips:0,next:day+2+z.id*3}
  }
  const c=z.carrier;
  if(c.due!=null){
   if(c.due>day)continue;
   delete c.due;c.trips++;z.cash+=.15;c.next=day+52+z.id*5;
   post(this,n,z.nm,brand(z)+' flight '+c.trips+' is home. All six passengers are back on Earth.','space',{founder:z.id,views:Math.round(fans(this,z)*.18)})
  }else if(day>=c.next&&z.cash>=.1){
   z.cash-=.1;c.due=day+3;
   post(this,n,z.nm,brand(z)+' just launched six paying passengers for three days in orbit. Watch from the ground tonight!','space',{founder:z.id,views:Math.round(fans(this,z)*.32)})
  }
 }
};
A.flyCrew=k=>{
 const s=U.sim;
 if(!U.mine()||!s.flyCrew(k))return U.toast('Check launch requirements');
 U.hud();U.panel();U.autosave(1);U.toast('Crew launched')
};
A.followFounder=id=>{
 const ch=net(U.sim),ids=ch.founders??=[];
 if(ids.includes(+id))ids.splice(ids.indexOf(+id),1);else ids.push(+id);
 U.panel();U.autosave(1)
};
U.crewSchedule=s=>{
 const rows=(s.me?.operations?.agency?.active||[]).map(f=>[missions[f.k].name+' #'+f.id,f.due]);
 for(const z of s.S.street?.rich||[])if(z.carrier?.due)rows.push([brand(z),z.carrier.due]);
 return rows.length?'<h3>Crew returns</h3>'+rows.map(([name,d])=>'<div class="trackRow">'+E(name)+'<b>'+s.date(d)+'</b></div>').join(''):''
};
const force=U.PN.mil_space;
U.PN.mil_space=()=>{
 const base=force(),s=U.sim,n=s.me;
 if(!n||!U.mine())return base;
 const a=n.operations?.agency,stock=n.hz.stock;
 const buttons=Object.entries(missions).map(([k,m])=>{
  const why=lock(s,m);
  return '<div class="console"><b>'+m.name+' · '+m.crew+' astronauts</b><small>'+m.days+' days · +2 '+m.reward+' on return</small><p>'+m.oil+' oil · '+m.metal+' metal · '+m.water+' water</p><button class="btn pri" data-a="flyCrew:'+k+'" '+(why?'disabled':'')+'>Launch · $'+m.cost+'B</button><small>'+why+'</small></div>'
 }).join('');
 const flights=(a?.active||[]).map(f=>'<p>'+missions[f.k].name+' #'+f.id+' · Returns '+s.date(f.due)+'</p>').join('');
 const companies=owners(s).map(z=>{
  const c=z.carrier;
  return '<div class="console"><b>'+E(brand(z))+'</b><small>'+E(z.nm)+' · '+count(fans(s,z))+' followers</small><p>'+E(s.n(z.home).name)+' · '+(c?c.trips+' trips · '+(c.due?'Landing '+s.date(c.due):z.cash<.1?'Awaiting funding':'Launch '+s.date(c.next)):'Seeking capital')+'</p><button class="btn" data-a="followFounder:'+z.id+'">'+(net(s).founders?.includes(z.id)?'Following':'Follow on Pulse')+'</button></div>'
 }).join('');
 return base+'<section class="ops"><div class="signal">NASA · CIVIL SPACE</div><h3>'+E(n.name)+' Space Agency</h3><p>'+stock.oil+' oil · '+stock.metal+' metal · '+stock.water+' water</p>'+buttons+'<h3>Mission control · '+(a?.done||0)+' returned</h3>'+flights+'<details><summary>Private spaceflight · '+owners(s).length+' founders</summary><p>Founders pay for their own flights and earn ticket revenue.</p>'+companies+'</details></section>'
};
})(globalThis.D);
