/* ==== gameday.js ==== Two games you can play yourself, at three levels.
   Football: one last drive, and only a touchdown wins it. Soccer: a penalty shootout. */
(function(D){
'use strict';
const U=D.ui,E=U.esc,C=D.clamp,TAU=Math.PI*2,$=s=>document.querySelector(s),R=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot;
/* how hard each level is: time in the pocket, how fast defenders react and run, how well keepers read you */
const HARD={hs:{pocket:4.1,lag:.39,sp:.945,pass:.05,slip:.5,brk:.28,blk:1.7,read:.34,wob:.8,tell:.85,clock:100,from:42},col:{pocket:3.5,lag:.34,sp:.96,pass:.01,slip:.46,brk:.27,blk:1.75,read:.39,wob:.95,tell:.74,clock:110,from:35},pro:{pocket:3.2,lag:.33,sp:.975,pass:-.015,slip:.42,brk:.22,blk:1.6,read:.43,wob:1.1,tell:.66,clock:120,from:30}};
/* the shootout. dive: chance the keeper goes the right way on purpose, rx/ry: his reach, run: length of their run-up, show: when the lean starts, fake: chance they switch if you dive before the lean, miss: their shots off target */
const PEN={hs:{dive:.1,rx:.24,ry:.38,run:2.1,show:.4,fake:0,miss:.13},col:{dive:.17,rx:.26,ry:.42,run:1.95,show:.45,fake:.25,miss:.1},pro:{dive:.24,rx:.28,ry:.44,run:1.8,show:.5,fake:.45,miss:.08}};
let G=null;

/* ---- the frame around both games ---- */
U.gameDay=function(o){
  const root=document.createElement('section');root.id='gd';root.className=o.k+' '+o.lv;
  root.innerHTML=`<header><button class="rb" data-a="gdquit" aria-label="Leave the game">${D.ic('x')}</button><div class="gdt"></div><div class="gdc"></div></header><canvas></canvas><footer></footer>`;
  document.body.append(root);
  const cv=root.querySelector('canvas'),g=cv.getContext('2d');
  G={o,root,cv,g,h:HARD[o.lv],t:0,over:0,msg:null,fx:[],us:o.us,them:o.them,edge:C((o.us.s-o.them.s)/60,-.35,.35)};
  U.gd={frame,see:()=>G&&{...G.game.see(),w:G.w,h:G.hh,over:G.over,result:G.result}};cv.style.touchAction='none';
  const at=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  for(const k of ['down','move','up','cancel'])cv.addEventListener('pointer'+k,e=>{e.preventDefault();if(k==='down')try{cv.setPointerCapture(e.pointerId)}catch{}if(G&&!G.over&&G.game[k==='cancel'?'up':k])G.game[k==='cancel'?'up':k](...at(e),k==='cancel')});
  G.game=o.k==='fb'?football():soccer();G.game.start();D.audio.play('open');
};
const leave=()=>{if(!G)return;const r=G.root;G=null;U.gd=null;r.remove()};
U.ACT.gdquit=()=>{if(!G)return;const o=G.o;leave();if(o.quit)o.quit()};
U.ACT.gdend=()=>{if(!G)return;const {o,result}=G;leave();o.done(result)};
U.ACT.gdplay=i=>G&&G.game.call&&G.game.call(+i);
const size=()=>{const d=Math.min(2,D.res.q),w=G.cv.clientWidth,h=G.cv.clientHeight;if(G.cv.width!==Math.round(w*d)||G.cv.height!==Math.round(h*d)){G.cv.width=Math.round(w*d);G.cv.height=Math.round(h*d)}G.w=w;G.hh=h;G.g.setTransform(d,0,0,d,0,0)};
function frame(dt){
  if(!G)return;dt=Math.min(.05,dt);size();if(!G.w)return;G.t+=dt;
  for(const f of G.fx)f.t+=dt;G.fx=G.fx.filter(f=>f.t<f.T);
  G.game.tick(dt);if(!G)return;G.game.draw(G.g,G.w,G.hh);
  const g=G.g;
  for(const f of G.fx)if(f.k==='conf'){g.save();g.globalAlpha=1-f.t/f.T;g.fillStyle=f.c;g.translate(f.x+f.vx*f.t,f.y+f.vy*f.t+160*f.t*f.t);g.rotate(f.t*f.s);g.fillRect(-4,-2.5,8,5);g.restore()}
  if(G.msg){const a=C(Math.min(G.msg.t*6,(G.msg.T-G.msg.t)*4),0,1);G.msg.t+=dt;g.save();g.globalAlpha=a;g.font='800 '+Math.min(46,G.w*.115)+'px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='rgba(4,14,22,.82)';g.strokeText(G.msg.x,G.w/2,G.hh*.36);g.fillStyle=G.msg.c||'#fff';g.fillText(G.msg.x,G.w/2,G.hh*.36);if(G.msg.s){g.font='600 18px Barlow,sans-serif';g.lineWidth=5;g.strokeText(G.msg.s,G.w/2,G.hh*.36+36);g.fillStyle='#fff';g.fillText(G.msg.s,G.w/2,G.hh*.36+36)}g.restore();if(G.msg.t>=G.msg.T)G.msg=null}
}
const say=(x,s,c,T=1.5)=>{G.msg={x,s,c,t:0,T}};
const party=()=>{if(D.display.reduced)return;for(let i=0;i<70;i++)G.fx.push({k:'conf',x:R(0,G.w),y:R(-40,G.hh*.4),vx:R(-40,40),vy:R(-60,60),s:R(-9,9),c:[G.us.c[0],G.us.c[1],'#ffe08a','#fff'][i%4],t:0,T:R(1.4,2.6)})};
const finish=(win,a,b,tail)=>{G.over=1;G.result={win,s:[a,b,tail||'']};if(win)party();D.audio.play(win?'win':'lose');
  G.root.querySelector('footer').innerHTML=`<div class="gdr"><b>${win?'You won it':'So close'}</b><span>${E(G.us.nm)} ${a}, ${E(G.them.nm)} ${b}${tail?' on penalties':''}</span></div><button class="btn pri" data-a="gdend">${G.o.after||'Continue'}</button>`};
const head=(t,c)=>{G.root.querySelector('.gdt').innerHTML=t;G.root.querySelector('.gdc').innerHTML=c};

/* ================= crowd and lights ================= */
const seats=new Map();
const stands=(g,x,y,w,h,full,c)=>{const key=[x|0,y|0,w|0,h|0,full,c[0]].join();let p=seats.get(key);if(!p){p=document.createElement('canvas');p.width=Math.max(1,w);p.height=Math.max(1,h);const q=p.getContext('2d'),r=new D.Rng('crowd'+full);q.fillStyle='#16202b';q.fillRect(0,0,w,h);for(let j=4;j<h;j+=7){q.fillStyle='rgba(255,255,255,.05)';q.fillRect(0,j+3,w,1);for(let i=3;i<w;i+=6)if(r.f()<full){q.fillStyle=r.pick([c[0],c[0],c[1],'#d8c1a4','#8d6a4d','#e9edf1','#3b4a5c']);q.beginPath();q.arc(i+r.r(-1,1),j+r.r(-1,1),2.1,0,TAU);q.fill()}}if(seats.size>24)seats.clear();seats.set(key,p)}g.drawImage(p,x,y)};

/* ================= football ================= */
/* yards up the field are positive y. Each route is a list of points from the line of scrimmage */
const ROUTES={go:[[0,9],[0,40]],slant:[[0,3],[-11,11],[-16,15]],out:[[0,9],[6,10],[8,10]],curl:[[0,10],[-1,7.5],[-1,7.5]],post:[[0,11],[-9,28],[-12,36]],corner:[[0,11],[7,25],[9,32]],cross:[[0,3],[-13,7],[-24,9]],seam:[[0,14],[-1,34]],flat:[[4,1],[11,3],[14,4]],dig:[[0,13],[-11,13.5],[-20,13.5]],swing:[[7,-2],[13,2],[14,9]]};
const BOOK=[{n:'Slants',r:['slant','slant','flat','swing']},{n:'Deep shot',r:['go','post','dig','swing']},{n:'Curls',r:['curl','curl','seam','flat']},{n:'Smash',r:['out','corner','cross','swing']},{n:'Crossers',r:['post','dig','cross','flat']},{n:'Flood',r:['go','out','flat','swing']},{n:'Run left',run:-1},{n:'Run right',run:1},{n:'Draw',run:0}];
const START=[[4,-.6],[36,-.6],[29,-.6],[16.5,-5]];
const dia=p=>{
  const x=v=>C(v/40*112+4,5,115).toFixed(1),y=v=>C(58-v*2.5,6,74).toFixed(1),dot=(a,b,c='')=>`<circle cx="${x(a)}" cy="${y(b)}" r="3.600" class="${c}"/>`,tip=(a,b,d)=>{const t=Math.atan2(d[1]-b[1],d[0]-b[0]);return `<path class="${a}" d="M${d[0]} ${d[1]}l${(-8*Math.cos(t-.5)).toFixed(1)} ${(-8*Math.sin(t-.5)).toFixed(1)}M${d[0]} ${d[1]}l${(-8*Math.cos(t+.5)).toFixed(1)} ${(-8*Math.sin(t+.5)).toFixed(1)}"/>`},line='<path class="l" d="M2 58H118"/>'+[16,18.6,21.4,24].map(v=>dot(v,-.8,'o')).join('');
  if(p.run!==undefined){const P=[[20-p.run*1.5,-6],[20+p.run*4,-1],[20+p.run*8,8],[20+p.run*8,18]].map(([a,b])=>[+x(a),+y(b)]);return `<svg viewBox="0 0 120 80" aria-hidden="true">${line}<path class="r" d="M${P.map(q=>q.join(' ')).join('L')}"/>${tip('r',P[2],P[3])}${dot(20-p.run*1.5,-6)}</svg>`}
  return `<svg viewBox="0 0 120 80" aria-hidden="true">${line}${p.r.map((k,i)=>{const [a,b]=START[i],m=a<20?-1:1,P=[[a,b],...ROUTES[k].map(([u,v])=>[a+u*m,b+Math.min(v,20)])].map(([u,v])=>[+x(u),+y(v)]).filter((q,j,L)=>!j||Math.hypot(q[0]-L[j-1][0],q[1]-L[j-1][1])>1);return `<path d="M${P.map(q=>q.join(' ')).join('L')}"/>${tip('',P[P.length-2],P[P.length-1])}${dot(a,b)}`}).join('')}</svg>`;
};
function football(){
  const W=40,h=G.h,SPD=7.4;let st='pick',look=h.from,los=h.from,down=1,togo=10,clock=h.clock,T=0,play=null,cards=[],cam=los,ball=null,off=[],def=[],car=null,steer=null,qb=null,dead=0,hist=[];
  /* the whole width of the field fits, with room to see downfield, on a phone held either way or on a desk */
  const view=()=>{const k=Math.min(G.w/W,G.hh/31);return{k,ox:(G.w-W*k)/2}};
  const gap=[3,4,6][Math.floor(Math.random()*3)],them=[20,21,24,27,28][Math.floor(Math.random()*5)],us=them-gap;
  const bar=()=>head(`<b style="color:${D.mix(G.us.c[0],'#ffffff',.35)}"><em class="you">YOU</em>${E(G.us.nm)} ${us}</b><b style="color:${D.mix(G.them.c[0],'#ffffff',.35)}">${E(G.them.nm)} ${them}</b>`,`<b>${Math.floor(Math.max(0,clock)/60)}:${String(Math.floor(Math.max(0,clock)%60)).padStart(2,'0')}</b><span>${st==='end'?'':`${D.ord(down)} and ${los+togo>=100?'goal':Math.max(1,Math.round(togo))}`}</span>`);
  const spot=y=>y>50?`their ${Math.round(100-y)}`:`your ${Math.round(y)}`;
  /* both teams lined up, waiting for the call */
  const lineup=()=>{off=[{x:20,y:los-5},{x:16.5,y:los-5},...[16,18.6,21.4,24].map(x=>({x,y:los-.8})),...[4,29,36].map(x=>({x,y:los-.6}))];def=[...[15.5,18.4,21.8,24.8].map(x=>({x,y:los+1})),...[[12,5],[28,5],[5,7],[35,7],[20,Math.min(109-los,15)]].map(([x,y])=>({x,y:los+y}))];ball=car=null};
  const menu=()=>{st='pick';look=los;lineup();const runs=BOOK.filter(p=>p.run!==undefined),pass=BOOK.filter(p=>!('run' in p)).sort(()=>Math.random()-.5);cards=[pass[0],pass[1],runs[Math.floor(Math.random()*runs.length)]];
    G.root.querySelector('footer').innerHTML=`<p>Ball on ${spot(los)}. Only a touchdown wins. Pick a play.</p><div class="plays">${cards.map((p,i)=>`<button data-a="gdplay:${i}">${dia(p)}<b>${p.n}</b></button>`).join('')}</div>`;bar()};
  const along=(p,t)=>{/* where a receiver is t seconds after the snap */let d=Math.max(0,t)*p.v,[x,y]=p.s;for(const [a,b] of p.r){const X=p.s[0]+a*p.m,Y=p.s[1]+b,L=hyp(X-x,Y-y);if(d<=L&&L>0)return[C(x+(X-x)*d/L,1,W-1),y+(Y-y)*d/L];d-=L;x=X;y=Y}const n=p.r.length,[a,b]=p.r[n-1],[q,z]=n>1?p.r[n-2]:[0,0],L=hyp(a-q,b-z);if(L<1.5||p.hold)return[C(x,1,W-1),y];return[C(x+(a-q)*p.m/L*d,1,W-1),y+(b-z)/L*d]};
  const set=()=>{
    const L=play.r;off=[];def=[];T=0;ball=null;car=null;steer=null;
    qb={x:20,y:los-5,q:1};off.push(qb);for(const x of [16,18.6,21.4,24])off.push({x,y:los-.8,b:1});
    if(L)for(let i=0;i<4;i++)off.push({rec:i+1,s:[START[i][0],los+START[i][1]],r:ROUTES[L[i]],m:START[i][0]<20?-1:1,v:SPD*(i===3?.82:1)*R(.97,1.03),x:START[i][0],y:los+START[i][1],hold:L[i]==='curl'});
    else{const s=play.run;car={x:20+(s?-s*1.5:0),y:los-6,c:1};off.push(car);for(const x of [4,36])off.push({x,y:los-.6,w:1});off.push({x:20+s*2,y:los-3.4,w:1,fb:1},{x:20+(s||1)*6.8,y:los-.8,w:1});steer=20+s*7}
    for(const x of [15.5,18.4,21.8,24.8])def.push({x,y:los+1,rush:1,hold:R(1.1,2.1)*(play.run!==undefined?1:1.7)});
    const R4=off.filter(p=>p.rec);R4.forEach((p,i)=>def.push({x:p.s[0]+(p.s[0]<20?.8:-.8),y:los+(i===3?5:R(4.5,7)),man:p}));
    if(play.run!==undefined)for(const [x,y] of [[12,5],[20,5.5],[28,5],[4.5,8],[35.5,8]])def.push({x:x+R(-1,1),y:los+y,fill:R(.65,1.25)});
    def.push({x:20,y:Math.min(109,los+16),deep:1});st=play.run===undefined?'live':'run';cam=look=los;G.root.querySelector('footer').innerHTML=`<p>${play.run===undefined?'Tap a receiver to throw. Look for green.':'Drag left and right to find a hole.'}</p>`;D.audio.play('drum')};
  const over=(y,txt,o={})=>{
    if(st==='dead'||st==='end')return;st='dead';dead=1.35;const gain=Math.round(y-los);hist.push({n:play.n,run:play.run!==undefined,gain:o.inc||o.int?0:gain,how:y>=100?'td':o.int?'int':txt});
    if(y>=100){G.over=0;st='end';look=93;say('Touchdown!','',G.us.c[1]);finish(true,us+7,them);bar();return}
    look=y;if(o.int){say('Intercepted','That is the game','#ff9d8a',2.4);st='end';finish(false,us,them);bar();return}
    say(txt,o.inc?'':gain>0?`${gain} yard${gain===1?'':'s'}`:gain<0?`${-gain} yards back`:'No gain',gain>=togo?'#9df5c8':'#fff',dead);
    if(!o.inc){clock-=o.oob?2:7;los=C(y,1,99)}else clock-=1;
    togo-=o.inc?0:gain;if(togo<=0){down=1;togo=Math.min(10,100-los);if(gain>=0)D.audio.play('aye')}else down++;
    if(down>4){G.after=()=>{say('Turnover on downs','','#ff9d8a',2);st='end';finish(false,us,them);bar()}}else if(clock<=0)G.after=()=>{say('Time runs out','','#ff9d8a',2);st='end';finish(false,us,them);bar()};else G.after=menu;bar()};
  const toward=(p,x,y,v,dt)=>{const d=hyp(x-p.x,y-p.y);if(d<.05)return;const k=Math.min(1,v*dt/d);p.a=Math.atan2(y-p.y,x-p.x);p.x+=(x-p.x)*k;p.y+=(y-p.y)*k};
  const near=(x,y)=>Math.min(...def.map(d=>hyp(d.x-x,d.y-y)));
  const throwTo=p=>{const t0=T,d0=hyp(p.x-qb.x,p.y-qb.y),tf=.32+d0/24,[x,y]=along(p,t0+tf),press=C((T-h.pocket*.65)/h.pocket,0,1),err=(.22+d0*.022+Math.pow(d0/26,3)*.9+press*1.1)*(1-G.edge*.5);ball={x0:qb.x,y0:qb.y,x:x+R(-err,err),y:y+R(-err,err),t:0,T:tf,p};st='air';D.audio.play('jet')};
  return {
    start:menu,see:()=>({st,T,off,def,los,togo,down,clock,qb,car,ball,cards,cam,hist}),
    call(i){if(st!=='pick'||!cards[i])return;play=cards[i];set();D.audio.play('tap')},
    down(x,y){const {k,ox}=view(),fx=(x-ox)/k,fy=cam+(G.hh*.72-y)/k;if(st==='live'){const L=off.filter(p=>p.rec).map(p=>[hyp(p.x-fx,p.y-fy),p]).sort((a,b)=>a[0]-b[0]);if(L[0]&&L[0][0]<6)throwTo(L[0][1])}else if(st==='run')steer=fx},
    move(x){if(st==='run'&&steer!==null){const {k,ox}=view();steer=C((x-ox)/k,0,W)}},up(){},
    tick(dt){
      if(st==='dead'){dead-=dt;if(dead<=0&&G.after){const f=G.after;G.after=null;f()}return}
      if(st==='pick'||st==='end'){cam+=(look-cam)*Math.min(1,dt*5);return}
      T+=dt;if(st==='live'||st==='run'||st==='air')clock-=dt;
      const spd=SPD*h.sp*(1-G.edge*.12);
      if(st==='live'||st==='air'){
        for(const p of off)if(p.rec){const [x,y]=along(p,T);p.a=Math.atan2(y-p.y,x-p.x);p.x=x;p.y=y}
        if(T<.9)qb.y-=2.6*dt;
        for(const d of def){
          if(d.rush){if(T>d.hold){const k=C((T-d.hold)/(h.pocket-d.hold),0,1);toward(d,qb.x+(d.x<20?-.6:.6),qb.y+1.2-(k>.97?1.2:0),1.6+k*3.2,dt)}else{d.y-=.35*dt;d.x+=Math.sin(T*7+d.hold*9)*.5*dt}}
          else if(d.man){const [x,y]=along(d.man,T-h.lag),br=ball&&ball.t>.2&&hyp(d.x-ball.x,d.y-ball.y)<9;if(br)toward(d,ball.x,ball.y,spd*1.02,dt);else toward(d,x+(d.man.s[0]<20?.9:-.9),y+1.3,T<.35?2:spd*1.03,dt)}
          else if(d.deep){if(ball&&ball.t>.22)toward(d,ball.x,ball.y,spd,dt);else{const far=off.filter(p=>p.rec).sort((a,b)=>b.y-a.y)[0];toward(d,20+(far.x-20)*.45,Math.max(far.y+5,los+14),spd*.94,dt)}}}
        if(st==='live'&&T>h.pocket*(1+G.edge*.3)){over(qb.y+1,'Sacked');return}
      }
      if(st==='air'){ball.t+=dt;if(ball.t>=ball.T){const s=near(ball.x,ball.y),miss=hyp(ball.p.x-ball.x,ball.p.y-ball.y),c=(s>2.5?.98:s>1.6?.87:s>1?.68:.42)+h.pass+G.edge*.2-Math.max(0,miss-1.4)*.22;
          if(ball.x<.6||ball.x>W-.6||Math.random()>c){if(s<1&&Math.random()<.13){over(los,'',{int:1});return}D.audio.play('no');over(los,ball.x<.6||ball.x>W-.6?'Out of bounds':s<1.5?'Broken up':'Incomplete',{inc:1});return}
          car=ball.p;car.x=ball.x;car.y=ball.y;car.c=1;car.rec=0;steer=car.x;st='run';for(const d of def)if(hyp(d.x-car.x,d.y-car.y)<3.2&&Math.random()<h.slip+G.edge*.3)d.stun=T+R(.35,.85);D.audio.play('goal');ball=null;T=Math.max(T,2);if(car.y>=100){over(101,'');return}G.root.querySelector('footer').innerHTML='<p>Caught! Drag to steer around them.</p>'}}
      if(st==='run'){
        const v=SPD*(1+G.edge*.06),dx=C((steer-car.x)*2.4,-v*.72,v*.72),vy=Math.sqrt(Math.max(4,v*v-dx*dx));car.x+=dx*dt;car.y+=vy*dt;car.a=Math.atan2(vy,dx);
        for(const p of off){if(p===car||p===qb)continue;const d=def.filter(d=>d.y>car.y-2&&!(d.blk>T&&d.by!==p)).map(d=>[hyp(d.x-p.x,d.y-p.y)+(p.fb?hyp(d.x-car.x,d.y-car.y)*.8:0)+(p.b&&!d.rush?1.5:0),d]).sort((a,b)=>a[0]-b[0])[0];if(d&&hyp(d[1].x-p.x,d[1].y-p.y)<1.8){d[1].eng??=T;d[1].blk=T+.08;d[1].by=p}if(d&&(p.rec||p.w))toward(p,d[1].x,d[1].y-.5,SPD*(p.fb?1:.85),dt);else if(d&&p.b)toward(p,d[1].x,d[1].y-.6,4.6,dt)}
        for(const d of def){if((d.stun||0)>T||(d.hold||0)>T&&d.rush)continue;if(d.fill&&T<d.fill)continue;const ld=C(hyp(d.x-car.x,d.y-car.y)/v*.55,0,1.1),held=(d.blk||0)>T&&T-d.eng<h.blk;toward(d,car.x+dx*ld,car.y+vy*ld*(d.y>car.y?.6:1),spd*(held?.3:d.rush?.74:d.deep?.93:.87),dt);if(held&&hyp(d.x-car.x,d.y-car.y)>.8)continue;
          if(hyp(d.x-car.x,d.y-car.y)<1.05){if(!d.tried&&Math.random()<h.brk+G.edge*.2){d.tried=1;d.stun=T+1;say('Breaks a tackle','','#9df5c8',.6);continue}over(car.y,'Tackled');D.audio.play('down');return}}
        if(car.x<.5||car.x>W-.5){over(car.y,'Out of bounds',{oob:1});return}if(car.y>=100){over(101,'');return}
        cam+=(Math.max(los,car.y-4)-cam)*Math.min(1,dt*4);
      }
      if(clock<=0&&st==='live'){/* the play in progress always finishes */}
      bar();
    },
    draw(g,w,H){
      const {k,ox}=view(),fw=W*k,X=x=>ox+x*k,Y=y=>H*.72-(y-cam)*k,lv=G.o.lv,big=C(k/9.75,.82,1.7);
      g.fillStyle='#16202b';g.fillRect(0,0,w,H);g.fillStyle='#1d5a34';g.fillRect(ox,0,fw,H);
      for(let y=Math.floor((cam-20)/5)*5;y<cam+62;y+=5){if(y<0||y>=100)continue;g.fillStyle=(y/5)%2?'#236a3d':'#1f6138';g.fillRect(ox,Y(y+5),fw,5*k+1)}
      for(const [y0,t,c] of [[100,G.us.nm,G.us.c],[-10,G.them.nm,G.them.c]]){const a=Y(y0+10);if(a>H||a+10*k<0)continue;g.fillStyle=D.mix(c[0],'#10331f',.25);g.fillRect(ox,a,fw,10*k);g.save();g.fillStyle=D.rgba(c[1],.9);g.font='800 '+Math.min(64,8*k,fw/(t.length*.52+2))+'px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t.toUpperCase(),w/2,a+5*k);g.restore()}
      g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.4;g.beginPath();for(let y=0;y<=100;y+=5){const q=Y(y);if(q<-5||q>H+5)continue;g.moveTo(ox,q);g.lineTo(ox+fw,q)}g.stroke();
      g.beginPath();for(let y=1;y<100;y++){const q=Y(y);if(q<-5||q>H+5||y%5===0)continue;for(const x of [13.5,26.5]){g.moveTo(X(x)-.4*k,q);g.lineTo(X(x)+.4*k,q)}}g.stroke();
      g.fillStyle='rgba(255,255,255,.62)';g.font='700 '+(2.2*k+2).toFixed(0)+'px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';for(let y=10;y<100;y+=10){const q=Y(y);if(q<-20||q>H+20)continue;g.fillText(y>50?100-y:y,X(5.5),q);g.fillText(y>50?100-y:y,X(W-5.5),q)}
      const full={hs:.3,col:.72,pro:.94}[lv],sw=Math.max(8,ox+.6*k);stands(g,0,0,sw,H,full,G.us.c);if(lv!=='hs')stands(g,w-sw,0,sw,H,full,G.them.c);else if(ox>4){g.fillStyle='#27472f';g.fillRect(w-ox,0,ox,H)}
      g.lineWidth=3;g.strokeStyle='#5cc0ff';g.beginPath();g.moveTo(ox,Y(los));g.lineTo(ox+fw,Y(los));g.stroke();if(los+togo<100){g.strokeStyle='#ffd94f';g.beginPath();g.moveTo(ox,Y(los+togo));g.lineTo(ox+fw,Y(los+togo));g.stroke()}
      if(st==='live')for(const p of off)if(p.rec){g.setLineDash([5,6]);g.strokeStyle='rgba(255,255,255,.34)';g.lineWidth=2;g.beginPath();for(let t=T;t<T+1.4;t+=.1){const [x,y]=along(p,t);t===T?g.moveTo(X(x),Y(y)):g.lineTo(X(x),Y(y))}g.stroke();g.setLineDash([])}
      const man=(p,c,r=1.32*big)=>{const x=X(p.x),y=Y(p.y),a=-(p.a??(c===G.us.c?Math.PI/2:-Math.PI/2)),b=Math.sin(G.t*13+p.x*3)*(st==='pick'?0:1.4);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x+2,y+4,9*r,6*r,0,0,TAU);g.fill();g.save();g.translate(x,y);g.rotate(a);g.fillStyle=D.mix(c[0],'#000000',.28);g.fillRect(-4*big,(-6.5+b)*big,6.5*big,5*big);g.fillRect(-4*big,(1.5-b)*big,6.5*big,5*big);g.fillStyle=c[0];g.beginPath();g.ellipse(0,0,5.4*r,9.4*r,0,0,TAU);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.stroke();g.fillStyle=c[1];g.beginPath();g.arc(1,0,4.8*r,0,TAU);g.fill();g.fillStyle=D.mix(c[0],'#000000',.2);g.fillRect(-4.6*big,-1.3*big,12*big,2.6*big);g.restore();if(p.c&&st!=='air'){g.fillStyle='#8a4a24';g.beginPath();g.ellipse(x+8*big,y-4*big,6*big,3.6*big,-.6,0,TAU);g.fill()}};
      for(const d of def)man(d,G.them.c);for(const p of off){g.strokeStyle='#ffe08a';g.lineWidth=2.5;g.beginPath();g.arc(X(p.x),Y(p.y),15*big,0,TAU);g.stroke();man(p,G.us.c)}
      if(st==='live'){
        for(const p of off)if(p.rec){const s=near(p.x,p.y),c=lv==='pro'?'#ffffff':s>2.7?'#5dffb0':s>1.6?'#ffe066':'#ff8a75';g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.arc(X(p.x),Y(p.y),19*big,0,TAU);g.stroke()}
        const q=C(T/(h.pocket*(1+G.edge*.3)),0,1);g.strokeStyle=q>.7?'#ff7a5a':'#ffffff';g.lineWidth=4;g.beginPath();g.arc(X(qb.x),Y(qb.y),20*big,-Math.PI/2,-Math.PI/2+TAU*(1-q));g.stroke();g.fillStyle='#8a4a24';g.beginPath();g.ellipse(X(qb.x)+7,Y(qb.y)-5,5,3,-.6,0,TAU);g.fill()}
      if(ball){const q=ball.t/ball.T,x=D.lerp(ball.x0,ball.x,q),y=D.lerp(ball.y0,ball.y,q),z=Math.sin(Math.PI*q)*(8+26*ball.T);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2;g.beginPath();g.arc(X(ball.x),Y(ball.y),9+3*Math.sin(G.t*9),0,TAU);g.stroke();g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(X(x),Y(y),5,3,0,0,TAU);g.fill();g.save();g.translate(X(x),Y(y)-z);g.rotate(-Math.atan2(ball.y-ball.y0,ball.x-ball.x0));g.fillStyle='#9a5429';g.beginPath();g.ellipse(0,0,8+z*.05,4.6+z*.03,0,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=1.4;g.beginPath();g.moveTo(-3,0);g.lineTo(3,0);g.stroke();g.restore()}
      const v=g.createRadialGradient(w/2,H*.5,H*.25,w/2,H*.5,H*.8);v.addColorStop(0,'rgba(0,8,20,0)');v.addColorStop(1,'rgba(0,8,20,.55)');g.fillStyle=v;g.fillRect(0,0,w,H);
    }};
}

/* ================= soccer ================= */
function soccer(){
  const h=G.h,P=PEN[G.o.lv],us=[],them=[];let st='aim',T=0,aim=[0,.45],hold=0,ball=null,keep={x:0,y:0,t:0},who=0,kick=null,dive=null,wait=0;
  const goals=a=>a.filter(Boolean).length,dots=a=>[...Array(Math.max(5,us.length,them.length))].map((_,i)=>`<i class="${a[i]===undefined?'':a[i]?'on':'no'}"></i>`).join('');
  const bar=()=>head(`<b style="color:${D.mix(G.us.c[0],'#ffffff',.35)}"><em class="you">YOU</em>${E(G.us.nm)} <span class="dots">${dots(us)}</span></b><b style="color:${D.mix(G.them.c[0],'#ffffff',.35)}">${E(G.them.nm)} <span class="dots">${dots(them)}</span></b>`,`<b>${goals(us)}–${goals(them)}</b><span>${us.length<5||them.length<5?'Best of five':'Sudden death'}</span>`);
  const foot=t=>{G.root.querySelector('footer').innerHTML=`<p>${t}</p>`};
  const box=()=>{const w=Math.min(G.w*.9,G.hh*.86,560),H=w/2.6,y=G.hh*.47;return{x:G.w/2,y,w,h:H}};/* y is the goal line */
  const pt=([a,b])=>{const q=box();return[q.x+a*q.w/2,q.y-b*q.h]},inv=(x,y)=>{const q=box();return[C((x-q.x)/(q.w/2),-1.25,1.25),C((q.y-y)/q.h,0,1.3)]};
  const decided=()=>{const a=goals(us),b=goals(them),n=us.length,m=them.length;if(n<=5&&m<=5)return a>b+(5-m)||b>a+(5-n)||(n===5&&m===5&&a!==b);return n===m&&a!==b};
  const next=()=>{bar();if(decided()){const a=goals(us),b=goals(them);st='end';say(a>b?'You win the shootout':'They win the shootout','',a>b?'#9df5c8':'#ff9d8a',2.4);finish(a>b,a,b,a>b?'a':'b');return}who=us.length>them.length?1:0;T=0;ball=null;keep={x:0,y:0,t:0};dive=null;hold=0;
    if(who){st='save';kick={x:R(.35,.94)*(Math.random()<.5?-1:1),y:R(.1,.85),s:P.run,show:P.show};if(Math.random()<.14)kick.x=R(-.2,.2);kick.lean=Math.random()<h.tell?Math.sign(kick.x):-Math.sign(kick.x);kick.off=Math.random()<P.miss;foot('Their kick. Wait for the kicker to lean, then tap that side of the goal to dive.'+(P.fake?' Dive too early and they may switch.':''))}
    else{st='aim';aim=[0,.45];foot('Your kick. Press and drag to aim, let go to shoot. Do not wait too long.')}};
  const wob=()=>{const a=(.05+Math.min(.2,hold*.075))*h.wob*(1-G.edge*.5);return[Math.sin(G.t*3.1)*a+Math.sin(G.t*5.7)*a*.45,Math.cos(G.t*2.6)*a*1.15]};
  const shoot=()=>{const [a,b]=wob(),x=aim[0]+a,y=aim[1]+b;ball={x,y,t:0,T:.52,us:1};st='fly';
    const read=Math.random()<P.dive-G.edge*.2;keep.tx=read?C(x+R(-.16,.16),-.82,.82):[-.72,0,.72][Math.floor(Math.random()*3)];keep.ty=read?C(y+R(-.2,.2),.05,.9):R(.1,.7);D.audio.play('cannon');foot('')};
  return {
    see:()=>({st,T,kick,keep,us,them,hold,ball,box:box()}),
    start(){bar();next()},
    down(x,y){if(st==='aim'){hold=.001;aim=inv(x,y-34)}else if(st==='save'&&!dive&&T>.3){dive=inv(x,y);dive.t=T;if(T<.35+P.show*(kick.s-.35)&&Math.random()<P.fake){kick.x=-kick.x;kick.lean=-kick.lean}D.audio.play('tap')}
      else if(st==='fly'&&!ball.us&&!dive&&ball.t<.14){dive=inv(x,y);keep.tx=C(dive[0],-.85,.85);keep.ty=C(dive[1],.05,.95);D.audio.play('tap')}/* a hair late still counts */},
    move(x,y){if(st==='aim'&&hold)aim=inv(x,y-34)},
    up(x,y,bad){if(st==='aim'&&hold){if(bad){hold=0;return}shoot()}},
    tick(dt){
      T+=dt;if(st==='end')return;
      if(st==='aim'){if(hold)hold+=dt;if(T>9&&!hold){hold=2;shoot()}}
      if(st==='save'&&T>=kick.s){ball={x:kick.off?1.2*Math.sign(kick.x||1):kick.x,y:kick.off?kick.y:kick.y,t:0,T:.46};st='fly';D.audio.play('cannon');if(dive){keep.tx=C(dive[0],-.85,.85);keep.ty=C(dive[1],.05,.95)}else{keep.tx=0;keep.ty=.3}}
      if(st==='fly'){
        ball.t+=dt;const q=C(ball.t/ball.T,0,1);keep.t=q;
        if(ball.us||dive){keep.x=(keep.tx||0)*Math.min(1,q*1.15);keep.y=(keep.ty||0)*Math.min(1,q*1.15)}
        else if(T<kick.s+.2&&0){}
        if(q>=1&&!ball.done){ball.done=1;const on=Math.abs(ball.x)<.985&&ball.y<.985&&ball.y>=0,dx=(ball.x-keep.x)/(ball.us?P.rx:.38+G.edge*.12),dy=(ball.y-keep.y)/(ball.us?P.ry:.58),held=on&&dx*dx+dy*dy<1,goal=on&&!held;
          (ball.us?us:them).push(goal?1:0);say(goal?'Goal!':held?(ball.us?'Saved':'What a save!'):ball.us?'Off target':'They missed',null,goal===!!ball.us?'#9df5c8':'#ff9d8a',1.3);D.audio.play(goal===!!ball.us?'goal':'no');ball.goal=goal;ball.held=held;st='after';wait=1.35;bar()}}
      if(st==='after'){wait-=dt;if(wait<=0)next()}
    },
    draw(g,w,H){
      const q=box(),lv=G.o.lv,sky=g.createLinearGradient(0,0,0,q.y);sky.addColorStop(0,lv==='hs'?'#27466b':'#081627');sky.addColorStop(1,lv==='hs'?'#c98a5c':'#1c3b5a');g.fillStyle=sky;g.fillRect(0,0,w,H);
      const full={hs:.25,col:.7,pro:.95}[lv],sh={hs:.12,col:.24,pro:.36}[lv]*H,base=q.y-q.h*.1;
      if(lv==='hs'){g.fillStyle='#1f3b2a';for(let i=0;i<14;i++){const x=i*w/13;g.beginPath();g.arc(x,base-12,26+(i*37%17),0,TAU);g.fill()}stands(g,w*.08,base-sh*.55,w*.3,sh*.55,full,G.us.c)}
      else{stands(g,0,base-sh,w,sh,full,G.us.c);for(const x of [.08,.5,.92]){const L=g.createRadialGradient(w*x,base-sh-18,2,w*x,base-sh-18,90);L.addColorStop(0,'rgba(255,255,230,.95)');L.addColorStop(.12,'rgba(255,255,230,.5)');L.addColorStop(1,'rgba(255,255,230,0)');g.fillStyle=L;g.fillRect(w*x-90,base-sh-108,180,180)}}
      {const v=g.createLinearGradient(0,base-sh,0,base);v.addColorStop(0,'rgba(5,16,28,.25)');v.addColorStop(1,'rgba(5,16,28,.78)');g.fillStyle=v;g.fillRect(0,base-sh,w,sh+1);
        const bh=Math.max(14,q.h*.16);for(let i=0,n=Math.ceil(w/96);i<n;i++){g.fillStyle=[G.us.c[0],'#12283d',G.them.c[0],'#12283d'][i%4];g.fillRect(i*96,base-bh,96,bh);g.fillStyle='rgba(255,255,255,.8)';g.font='700 '+(bh*.62).toFixed(0)+'px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(['DOMINION','FAIR PLAY'][i%2],i*96+48,base-bh/2+1)}}
      g.fillStyle='#22663c';g.fillRect(0,base,w,H-base);for(let i=0;i<9;i++){g.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.06)';const a=base+(H-base)*Math.pow(i/9,1.5),b=base+(H-base)*Math.pow((i+1)/9,1.5);g.fillRect(0,a,w,b-a)}
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2.5;g.beginPath();g.moveTo(0,q.y);g.lineTo(w,q.y);const six=q.y+(H-q.y)*.2,far=H*.965;g.moveTo(q.x-q.w*.6,q.y);g.lineTo(q.x-q.w*.68,six);g.lineTo(q.x+q.w*.68,six);g.lineTo(q.x+q.w*.6,q.y);g.moveTo(-w*.12,far);g.lineTo(w*1.12,far);g.stroke();
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(w/2,H*.825+13,9,3.2,0,0,TAU);g.fill();
      const L=q.x-q.w/2,Rr=q.x+q.w/2,top=q.y-q.h;g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;g.beginPath();for(let i=0;i<=22;i++){const x=L+q.w*i/22;g.moveTo(x,top);g.lineTo(D.lerp(x,q.x,.1),q.y-6)}for(let i=0;i<=8;i++){const y=top+q.h*i/8;g.moveTo(L,y);g.lineTo(Rr,y)}g.stroke();g.strokeStyle='#fff';g.lineWidth=6;g.lineJoin='round';g.beginPath();g.moveTo(L,q.y);g.lineTo(L,top);g.lineTo(Rr,top);g.lineTo(Rr,q.y);g.stroke();
      const spot=[w/2,H*.825],mine=st==='save'||(ball&&!ball.us);
      const body=(x,y,s,c,rot,arm)=>{g.save();g.translate(x,y);g.rotate(rot||0);g.scale(s,s);g.lineCap='round';g.strokeStyle='#e8c9a6';g.lineWidth=7;g.beginPath();g.moveTo(-9,-42);g.lineTo(-18-arm*10,-42-arm*26);g.moveTo(9,-42);g.lineTo(18+arm*10,-42-arm*26);g.stroke();g.strokeStyle='#1d2733';g.lineWidth=9;g.beginPath();g.moveTo(-5,-18);g.lineTo(-7,2);g.moveTo(5,-18);g.lineTo(7,2);g.stroke();g.fillStyle=c[0];g.beginPath();g.roundRect?g.roundRect(-13,-50,26,34,7):g.rect(-13,-50,26,34);g.fill();g.fillStyle=c[1];g.fillRect(-2.5,-50,5,33);g.fillStyle='#d9ae86';g.beginPath();g.arc(0,-60,8.5,0,TAU);g.fill();g.fillStyle='#2b2019';g.beginPath();g.arc(0,-63,8.6,Math.PI,TAU);g.fill();g.restore()};
      const kp=pt([keep.x,0]),lift=keep.y*q.h*.62,sc=q.h/78;body(kp[0],q.y-lift,sc,mine?[D.mix(G.us.c[1],'#ffd34d',.5),G.us.c[0]]:[D.mix(G.them.c[1],'#ffd34d',.5),G.them.c[0]],keep.x*1.15,.35+Math.min(1,Math.abs(keep.x)+keep.y)*.9);
      if(st==='aim'){const [a,b]=hold?wob():[0,0],[x,y]=pt([aim[0]+a,aim[1]+b]);g.strokeStyle=hold?'#ffe066':'rgba(255,255,255,.55)';g.lineWidth=3;g.beginPath();g.arc(x,y,17,0,TAU);g.moveTo(x-25,y);g.lineTo(x-9,y);g.moveTo(x+9,y);g.lineTo(x+25,y);g.moveTo(x,y-25);g.lineTo(x,y-9);g.moveTo(x,y+9);g.lineTo(x,y+25);g.stroke()}
      if(st==='save'&&dive){const [x,y]=pt([C(dive[0],-.9,.9),C(dive[1],.05,.95)]);g.strokeStyle='#9df5c8';g.lineWidth=3;g.beginPath();g.arc(x,y,20,0,TAU);g.stroke()}
      const kc=mine?G.them.c:G.us.c,run=st==='save'?C((T-.35)/(kick.s-.35),0,1):ball?1:0,kx=spot[0]-(1-run)*w*.15-30,ky=spot[1]+(1-run)*30+16;body(kx,ky,1.72,kc,st==='save'&&run>P.show?kick.lean*(.06+.2*(run-P.show)/(1-P.show)):0,.1+Math.abs(Math.sin(T*9))*(run<1&&st==='save'?.25:0));
      let bx=spot[0],by=spot[1],bs=15;if(ball){const u=C(ball.t/ball.T,0,1),[X,Y]=pt([ball.x,ball.y]),e=1-Math.pow(1-u,1.6);bx=D.lerp(spot[0],X,e);by=D.lerp(spot[1],Y,e)-Math.sin(Math.PI*u)*16;bs=D.lerp(15,7.4,e);if(ball.done&&ball.held){bx=kp[0]+keep.x*8;by=q.y-lift-q.h*.45}}
      g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(bx,Math.max(by+bs,ball?q.y:by+bs),bs,bs*.35,0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(bx,by,bs,0,TAU);g.fill();g.fillStyle='#1b2733';for(let i=0;i<5;i++){const a=i*TAU/5+(ball?ball.t*14:0);g.beginPath();g.arc(bx+Math.cos(a)*bs*.62,by+Math.sin(a)*bs*.62,bs*.22,0,TAU);g.fill()}g.beginPath();g.arc(bx,by,bs*.26,0,TAU);g.fill();
    }};
}

/* ================= an exhibition from the title screen ================= */
let pickK='fb';
U.ACT.gameday=()=>{U.open(()=>({t:'Game day',s:'No campaign needed',b:`<div class="seg">${['fb','sc'].map(k=>`<button data-a="gdk:${k}" class="${k===pickK?'on':''}">${D.SPORT[k].n}</button>`).join('')}</div><p class="say" style="margin:12px 0">${pickK==='fb'?'One last drive. You are behind, the clock is running, and only a touchdown wins it.':'A shootout. Five kicks each. Aim, then guess which way they go.'}</p><div style="display:grid;gap:8px">${D.LVS.map((k,i)=>`<button class="btn ${i?'':'pri'}" data-a="gdgo:${k}">${D.LV[k].n} <small style="opacity:.75">${['Easier','Harder','Hardest'][i]}</small></button>`).join('')}</div>`}))};
U.ACT.gdk=k=>{pickK=k;D.audio.play('tap');U.reSheet()};
U.ACT.gdgo=lv=>{U.shut(true);const r=new D.Rng('gd'+Date.now()),c=r.shuffle([['#c8463c','#f4efe2'],['#2f62b8','#f2c14e'],['#2b8a5a','#f4efe2'],['#e08a2e','#1b2433'],['#7a3fa8','#f2c14e']]),n=r.shuffle(['Home','Harbor','Summit','River','Union','Valley','Coast']);U.gameDay({k:pickK,lv,us:{nm:n[0],c:c[0],s:50},them:{nm:n[1],c:c[1],s:50},after:'Back',done(){U.ACT.gameday()},quit(){U.ACT.gameday()}})};
})(globalThis.D);
