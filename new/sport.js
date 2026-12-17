/* ==== sport.js ==== Football in the States, soccer in the Republics and everywhere else.
   High school feeds college, college feeds the pros. Seasons run on the calendar and draw on their own dice. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.SPORT={
  fb:{n:'Football',field:'field',goal:'points',cup:'Gridiron Classic',i:'ball'},
  sc:{n:'Soccer',field:'pitch',goal:'goals',cup:'Meridian Cup',i:'soccer'}
};
D.LV={
  hs:{n:'High school',crowd:'bleachers',title:'high school championship',who:'teenagers and their parents'},
  col:{n:'College',crowd:'student section',title:'college championship',who:'students'},
  pro:{n:'Pro',crowd:'stadium',title:'pro championship',who:'the whole country'}
};
const LV=D.LVS=Object.keys(D.LV);
/* months of league play, then the month of the final. January is zero */
const CAL={fb:{hs:[[7,8,9],10],col:[[8,9,10],0],pro:[[8,9,10,11],1]},sc:{hs:[[7,8,9],10],col:[[10,11,0],1],pro:[[0,1,2,3],4]}};
const mascots='Ironwolves Stags Herons Comets Mustangs Badgers Lancers Copperheads Bison Foxes Miners Voyagers Thunder Rangers Otters Cyclones'.split(' ');
const paint=[['#c8463c','#f4efe2'],['#2f62b8','#f2c14e'],['#2b8a5a','#f4efe2'],['#e08a2e','#1b2433'],['#7a3fa8','#f2c14e'],['#12828f','#f4efe2'],['#20242c','#e0b23c'],['#8f2b3a','#c9d2d8'],['#4aa3df','#10243a'],['#f0c63c','#20406e']];
const month=s=>Math.floor(s.S.day/30);
const gdpMonth=n=>n.ec.gdp/12;

M.sports=function(n){
  let q=n.sport;
  if(!q){
    const r=new D.Rng(this.S.seed+'/sport/'+n.i),b=C(38+5*(n.edu||2)+r.r(-6,8),28,66);
    q=n.sport={k:n.gov==='pres'?'fb':'sc',q:{hs:+b.toFixed(1),col:+(b-r.r(0,4)).toFixed(1),pro:+(b-r.r(-2,5)).toFixed(1)},f:{hs:1,col:1,pro:1},buzz:0,won:[]};
  }
  return q;
};
/* ---- money: basic support is nearly free, an elite program is not ---- */
const STEP=[0,.5,1.4,3],COST={hs:.0005,col:.0007,pro:.0009};
D.FUND=['Cut','Basic','Strong','Elite'];
M.sportCost=function(n,lv){
  const q=n.sport;if(!q)return 0;
  return D.sum((lv?[lv]:LV).map(k=>gdpMonth(n)*COST[k]*STEP[q.f[k]]));
};
const books=M.books;
M.books=function(n,L){const o=books.call(this,n,L),c=this.sportCost(n);if(c)o.xb.sport=c;return o};
M.fundSport=function(n,lv,v){
  if(!this.isMe(n.i)||this.S.me.office!=='head'||!D.LV[lv]||!(v>=0&&v<=3))return false;
  this.sports(n).f[lv]=v;return true;
};
/* ---- what it does: good teams and full stands lift the young first ---- */
M.sportMood=function(n){const q=this.sports(n);return C((.45*q.q.hs+.3*q.q.col+.25*q.q.pro-46)/38+(q.buzz||0),-.9,1.1)};
const conds=M.conds;
M.conds=function(n){const c=conds.call(this,n);c.sport=this.sportMood(n);return c};
M.teamRating=function(n){const q=this.sports(n).q;return .5*q.pro+.3*q.col+.2*q.hs};

/* ================= leagues ================= */
const snap=[0,3,6,7,10,13,14,16,17,20,21,23,24,26,27,28,30,31,34,35,37,38,41,42,45,48,49,52,55];
const near=v=>snap.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
const pois=(r,l)=>{let k=0,p=Math.exp(-l),s=p,u=r.f();while(u>s&&k<9){k++;p*=l/k;s+=p}return k};
/* one game. ko means somebody has to win */
D.playGame=(k,r,a,b,ko)=>{
  if(k==='fb'){
    const m=r.gauss((a-b)*.5+2,10.5),t=C(r.gauss(44,11),17,84);
    let x=near(C((t+m)/2,0,55)),y=near(C((t-m)/2,0,55));
    if(x===y)m>=0?x+=3:y+=3;
    return [x,y,''];
  }
  const x=pois(r,1.4*Math.exp(C((a-b)*.022+.1,-1.2,1.2))),y=pois(r,1.4*Math.exp(C((b-a)*.022-.05,-1.2,1.2)));
  if(x!==y||!ko)return [x,y,''];
  return [x,y,r.chance(.5+(a-b)*.004)?'a':'b'];
};
const won=g=>g[0]>g[1]||g[2]==='a';
D.scoreText=g=>g[0]+'–'+g[1]+(g[2]?' on penalties':'');
const pairs=[...Array(7)].map((_,d)=>{const L=[0,...[...Array(7)].map((_,i)=>1+(i+d)%7)];return [0,1,2,3].map(i=>d%2?[L[7-i],L[i]]:[L[i],L[7-i]])});
D.placing=(k,t)=>t.map((x,i)=>i).sort((a,b)=>{const p=x=>k==='fb'?x.w:3*x.w+x.d;return p(t[b])-p(t[a])||(t[b].f-t[b].a)-(t[a].f-t[a].a)||t[b].f-t[a].f});
M.newSeason=function(n,lv,key){
  const q=this.sports(n),R=this.S.R.filter(x=>x.owner===n.i).sort((a,b)=>(b.id===n.cap)-(a.id===n.cap)||b.pop-a.pop),r=new D.Rng([this.S.seed,'league',n.i,lv].join('/')),y=new D.Rng([this.S.seed,'season',n.i,lv,key].join('/'));
  const mas=r.shuffle(mascots),col=r.shuffle(paint),used={};
  const t=[...Array(8)].map((_,i)=>{
    const x=R[i%R.length],k=used[x.id]=(used[x.id]||0)+1,c=x.nm;
    const nm=lv==='hs'?c+(k===1?' High':[' Central',' North',' South',' East'][(k-2)%4]):
      lv==='col'?(k===1?(x.id%2?c+' State':c+' University'):c+[' Tech',' College',' Institute'][(k-2)%3]):
      q.k==='fb'?c+(k===1?'':[' Metro',' Coast',' Union'][(k-2)%3]):k===1?c+[' FC',' United',' Athletic',' City'][x.id%4]:[c+' Rovers',c+' Wanderers','Sporting '+c][(k-2)%3];
    const m=lv==='pro'&&q.k==='sc'?'':mas[i];
    return {nm,m,r:x.id,c:col[i],s:+C(q.q[lv]+y.gauss(0,9)+(i===0?2:0),12,99).toFixed(1),w:0,l:0,d:0,f:0,a:0};
  });
  return {key,t,rd:0,last:[],semi:null,fin:null,ch:-1};
};
D.teamName=t=>t.nm+(t.m?' '+t.m:'');
/* which season a league is in: counted by the month of its final */
M.leagueKey=function(n,lv){const k=this.sports(n).k,f=CAL[k][lv][1],mo=month(this),start=CAL[k][lv][0][0];let key=mo+((f-mo%12)+12)%12;
  /* a finished table stays up until the next season kicks off */
  const len=((f-start)+12)%12;return key-mo>len?key-12:key};
const ROUNDS=(k,lv)=>{const n=CAL[k][lv][0].length;return n===3?[3,2,2]:[2,2,2,1]};
M.playRound=function(n,lv,g){
  const k=n.sport.k,r=new D.Rng([this.S.seed,'round',n.i,lv,g.key,g.rd].join('/'));
  g.last=pairs[g.rd].map(([a,b])=>{
    const A=g.t[a],B=g.t[b],s=D.playGame(k,r,A.s,B.s);
    A.f+=s[0];A.a+=s[1];B.f+=s[1];B.a+=s[0];
    if(s[0]===s[1]){A.d++;B.d++}else if(s[0]>s[1]){A.w++;B.l++}else{B.w++;A.l++}
    return [a,b,s[0],s[1]];
  });
  g.rd++;
};
M.playSemis=function(n,lv,g){
  const o=D.placing(n.sport.k,g.t),r=new D.Rng([this.S.seed,'semi',n.i,lv,g.key].join('/'));
  g.semi=[[o[0],o[3]],[o[1],o[2]]].map(([a,b])=>{const s=D.playGame(n.sport.k,r,g.t[a].s,g.t[b].s,1);return {a,b,s,w:won(s)?a:b}});
  g.fin={a:g.semi[0].w,b:g.semi[1].w,s:null};
};
/* bring a league up to the present. Nobody has to have watched it */
M.league=function(n,lv){
  const q=this.sports(n),k=q.k,key=this.leagueKey(n,lv),L=q.lg??={};let g=L[lv];
  if(!g||g.key!==key)g=L[lv]=this.newSeason(n,lv,key);
  const mo=month(this),[R,f]=CAL[k][lv],first=key-((f-R[0])+12)%12,plan=ROUNDS(k,lv);
  for(let i=0;i<R.length;i++)if(mo>=first+i){const upto=D.sum(plan.slice(0,i+1));while(g.rd<upto)this.playRound(n,lv,g)}
  if(mo>=key&&!g.fin)this.playSemis(n,lv,g);
  if(g.fin&&!g.fin.s&&(mo>key||!this.isMe(n.i)))this.settleFinal(n,lv);
  return g;
};
M.seasonStage=function(n,lv){
  const g=this.league(n,lv),q=n.sport,mo=month(this),[R]=CAL[q.k][lv];
  if(g.ch>=0)return {k:'over',t:D.teamName(g.t[g.ch])+' are champions. Next season starts in '+D.MONTH[R[0]]+'.'};
  if(g.fin)return {k:'final',t:'The final is this month.'};
  if(!g.rd)return {k:'wait',t:'The season starts in '+D.MONTH[R[0]]+'.'};
  const left=g.key-mo;return {k:'on',t:`Week ${g.rd} of 7. The final is in ${left<=1?'a month':left+' months'}.`};
};
/* the last game of the year. You can play it yourself, watch it, or read about it */
M.settleFinal=function(n,lv,mine){
  const q=n.sport,g=q.lg[lv],f=g.fin;if(!f||f.s)return null;
  const r=new D.Rng([this.S.seed,'final',n.i,lv,g.key].join('/'));
  f.s=mine||D.playGame(q.k,r,g.t[f.a].s,g.t[f.b].s,1);
  g.ch=won(f.s)?f.a:f.b;
  const W=g.t[g.ch],Z=g.t[g.ch===f.a?f.b:f.a],sc=[Math.max(f.s[0],f.s[1]),Math.min(f.s[0],f.s[1]),f.s[2]],x=this.S.R[W.r];
  x.unr=Math.max(0,x.unr-.03);q.buzz=C((q.buzz||0)+{hs:.05,col:.07,pro:.1}[lv],0,.6);
  (q.won??=[]).unshift({y:this.year(),lv,nm:D.teamName(W),r:W.r,s:D.scoreText(sc)});if(q.won.length>15)q.won.pop();
  if(this.isMe(n.i)||lv==='pro'&&this.r0===undefined&&this.S.me===null)
    if(month(this)<=g.key+1)this.news('sport',n.i,`${D.teamName(W)} Win the ${D.title(D.LV[lv].title)}`,[`They beat ${D.teamName(Z)} ${D.scoreText(sc)}.`,{hs:`School is out tomorrow in ${x.nm}. Nobody would have shown up anyway.`,col:`Students carried the ${q.k==='fb'?'goalposts':'captain'} through the streets of ${x.nm}.`,pro:`Half of ${x.nm} was still singing at sunrise.`}[lv]],{i:lv==='hs'?1:2,r:W.r,hist:lv==='pro'});
  return g;
};

/* ================= leaders and fans ================= */
const bl=(n,k,v)=>{n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
M.sportWait=function(k){const m=this.S.me;return Math.max(0,((m.cdn||{})[k]||0)-this.S.day)};
/* show up, shake hands, eat the food */
M.attend=function(lv){
  const m=this.S.me,n=this.me,q=this.sports(n);
  if(m.pc<4||this.sportWait('g'+lv))return '';
  m.pc-=4;(m.cdn??={})['g'+lv]=this.S.day+60;
  const y=n.blocs.youth,p=m.party,k={hs:[4,.05],col:[5,.06],pro:[2.5,.03]}[lv];
  const boo=n.appr<34&&this.r.chance(.35);
  if(boo){bl(n,'youth',-1);return `They booed when your face went up on the screen. You stayed for the whole game.`}
  bl(n,'youth',k[0]);y.v=y.v.map((v,i)=>i===p?v+k[1]*(1-v):v*(1-k[1]));y.energy=Math.min(.16,(y.energy||0)+.04);
  if(lv==='pro'){bl(n,'work',1.5);bl(n,'mid',1)}else if(lv==='hs')bl(n,'rural',1.2);
  q.buzz=C((q.buzz||0)+.05,0,.6);
  return {hs:'You ate a terrible hot dog and signed forty casts. They loved it.',col:'The student section made up a song about you. Most of it was kind.',pro:'Sixty thousand people did the wave, and so did you.'}[lv];
};
M.scholarCost=n=>n.ec.gdp*.0009;
M.scholarships=function(){
  const m=this.S.me,n=this.me,c=this.scholarCost(n),q=this.sports(n);
  if(m.office!=='head'||n.ec.tre<c||this.sportWait('schol'))return false;
  n.ec.tre-=c;const oq=n.ec.oq??={};oq.bld=(oq.bld||0)+c;
  (m.cdn??={}).schol=this.S.day+360;q.q.col=C(q.q.col+6,0,99);n.edu=C(n.edu+.05,0,4.5);bl(n,'youth',5);bl(n,'new',3);
  this.news('sport',n.i,'A Thousand Student Athletes Get a Free Ride',[`${n.leader.nm} signed the scholarships on the fifty-yard line of a high school ${D.SPORT[q.k].field}. The only rule is that they have to graduate.`],{r:n.cap});
  return true;
};
/* a result you earned yourself */
M.earned=function(lv,win){
  const m=this.S.me,n=this.me,q=this.sports(n),k={hs:1,col:1.3,pro:1.7}[lv];
  bl(n,'youth',win?4*k:1.5);q.buzz=C((q.buzz||0)+(win?.12*k:.03),0,.6);
  n.pride=C(n.pride+(win?2*k:0),-80,80);m.pc=C(m.pc+(win?4*k:1),0,150);
  if(win)m.trophies=(m.trophies||0)+1;
};
/* ---- games between countries ---- */
M.friendlyOdds=function(a,b){return 1/(1+Math.exp(-(this.teamRating(a)-this.teamRating(b))*.06))};
M.friendly=function(j,score){
  const m=this.S.me,n=this.me,b=this.n(j);
  if(!b?.alive||this.war(n.i,j)||m.pc<6||this.sportWait('f'+j))return null;
  m.pc-=6;(m.cdn??={})['f'+j]=this.S.day+360;
  const k=this.sports(n).k,r=new D.Rng([this.S.seed,'friendly',n.i,j,this.S.day].join('/')),s=score||D.playGame(k,r,this.teamRating(n),this.teamRating(b));
  const p=this.P(n.i,j);p.t=C(p.t-7,0,100);this.op(j,n.i,6);this.op(n.i,j,3);this.mem(j,n.i,'deal',5,`the ${D.SPORT[k].n.toLowerCase()} match in ${this.year()}`,60);
  bl(n,'youth',1.5);n.pride=C(n.pride+(s[0]>s[1]?3:s[0]<s[1]?-2:0),-80,80);
  this.news('sport',[n.i,j],s[0]===s[1]?`${n.name} and ${b.name} Play to a Draw`:`${s[0]>s[1]?n.name:b.name} Wins a Friendly, ${D.scoreText([Math.max(s[0],s[1]),Math.min(s[0],s[1]),''])}`,[`${b.name} sent its national team and half its foreign ministry. The talks happened in the parking lot.`],{i:2,r:n.cap});
  return s;
};
/* every four years: soccer in June, football in July */
M.cupMonth=function(){
  const S=this.S,mo=month(this),y=this.year(),mm=mo%12,k=y%4===2&&mm===5?'sc':y%4===0&&mm===6?'fb':null;
  if(S.cup&&!S.cup.done&&month(this)>S.cup.mo)this.settleCup();
  if(!k)return;
  const L=this.live().filter(n=>this.sports(n).k===k).sort((a,b)=>this.teamRating(b)-this.teamRating(a));if(L.length<2)return;
  const size=L.length>=16?16:L.length>=8?8:L.length>=4?4:2,r=new D.Rng([S.seed,'cup',k,y].join('/'));
  let T=L.slice(0,size).map(n=>n.i);const out={},log=[];
  while(T.length>2){const N=[];for(let i=0;i<T.length/2;i++){const a=T[i],b=T[T.length-1-i],s=D.playGame(k,r,this.teamRating(this.n(a)),this.teamRating(this.n(b)),1),w=won(s)?a:b;out[w===a?b:a]=T.length;log.push({n:T.length,a,b,s});N.push(w)}T=N}
  S.cup={k,y,mo,a:T[0],b:T[1],s:null,log,size,out,mine:S.me?S.me.n:-1};
  if(S.me&&T.includes(S.me.n))this.emit('toast',`You are in the ${D.SPORT[k].cup} final. Open Government, then Sports.`);
  else this.settleCup();
};
M.settleCup=function(score){
  const S=this.S,c=S.cup;if(!c||c.done)return null;
  const r=new D.Rng([S.seed,'cupfinal',c.k,c.y].join('/')),A=this.n(c.a),B=this.n(c.b);
  c.s=score||D.playGame(c.k,r,this.teamRating(A),this.teamRating(B),1);c.done=1;
  const W=won(c.s)?A:B,Z=W===A?B:A;c.w=W.i;
  W.pride=C(W.pride+16,-80,80);this.mod(W,'hap',3,8,'the cup');this.sports(W).buzz=C((W.sport.buzz||0)+.3,0,.6);
  Z.pride=C(Z.pride+5,-80,80);this.op(Z.i,W.i,3);
  for(const n of this.live())if(n!==W&&n!==Z&&this.sports(n).k===c.k)this.op(n.i,W.i,1);
  const me=S.me?S.me.n:-1,sc=[Math.max(c.s[0],c.s[1]),Math.min(c.s[0],c.s[1]),c.s[2]],ex=c.out[me];
  this.news('sport',[W.i,Z.i,...(ex?[me]:[])],`${W.name} Wins the ${D.SPORT[c.k].cup}`,[`${W.name} beat ${Z.name} ${D.scoreText(sc)} in front of the whole world.`,ex?`${this.n(me).name} went out in the ${ex===4?'semifinals':ex===8?'quarterfinals':'first round'}.`:me===W.i?'Schools, banks and most of the government are closed tomorrow.':'Offices emptied, and nobody minded.'],{i:me===W.i||me===Z.i?3:2,r:W.cap,hist:true});
  if(me===W.i&&S.me){S.me.leg+=8;S.me.pc=C(S.me.pc+12,0,150)}
  return W;
};

/* ---- the months ---- */
M.sportMonth=function(n){
  const q=this.sports(n),f=q.f,Q=q.q,sk=n.line?.posts?.school?.sk??3,g=(k,t)=>{Q[k]=+C(Q[k]+(t-Q[k])*.05,5,99).toFixed(2)};
  g('hs',30+15*f.hs+5*((n.edu||2)-2)+4*(sk-3));
  g('col',12+13*f.col+.46*Q.hs);
  g('pro',9+13*f.pro+.5*Q.col);
  q.buzz=+((q.buzz||0)*.86).toFixed(4);
  if(!this.isMe(n.i)&&this.S.mo%12===n.i%12){
    /* other governments fund what they can afford */
    const rich=n.ec.tre>n.ec.gdp*.05,poor=n.ec.debt>n.ec.gdp*.9;for(const k of LV)f[k]=poor?1:rich&&this.r.chance(.5)?2:f[k]>2?2:f[k];
  }
  if(!this.isMe(n.i))return;
  for(const lv of LV){
    const had=q.lg?.[lv]?.fin,g=this.league(n,lv);
    if(g.fin&&!g.fin.s&&(!had||had!==g.fin)&&this.S.mo===g.key)this.emit('toast',`${D.LV[lv].n} final this month: ${g.t[g.fin.a].nm} against ${g.t[g.fin.b].nm}`);
  }
};
const step=M.month;
M.month=function(){
  step.call(this);
  for(const n of this.live())this.sportMonth(n);
  this.cupMonth();
};
})(globalThis.D);
