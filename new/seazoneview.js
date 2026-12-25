/* ==== seazoneview.js ==== Sea zones on the map, a card for each one, and the Sea control map view. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,PN=U.PN,V=D.MapView.prototype,S=()=>U.sim.S;
const btn=(act,label,lock=false,style='')=>`<button class="btn ${style}" data-a="${act}" ${lock?'disabled':''}>${label}</button>`;
Object.assign(U.bookNames,{patrols:'Sea patrols'});
const many=(k,a)=>k+' '+a+(k===1?'':'s'),head=()=>U.mine()&&U.sim.authorizeTreasury(U.sim.me);
/* ---------------- the map ---------------- */
const tint=V.tint;
V.tint=function(r){return this.lens==='sea'?D.mix(this.S.N[this.S.R[r].owner].col,'#73828c',.55):tint.call(this,r)};
const TAU=Math.PI*2;
D.drawZones=function(m,g,t){
 if(!m.sim?.zones||!m.S.N.length)return;
 const s=m.sim,L=s.seas(),lens=m.lens==='sea',z=m.c.z;
 if(!lens&&!m.S.seaZ)return;
 g.save();g.lineJoin='round';
 if(lens){
  /* the ground is flat, so one set of shapes in world space fits every camera */
  const Z=shapes(m.G);g.save();m.plane(g);
  for(const q of L){const h=s.zoneHeld(q);g.fillStyle=h?D.rgba(m.S.N[h.by].col,.5):'rgba(200,230,248,.1)';g.fill(Z.fill[q.i])}
  g.strokeStyle='rgba(240,250,255,.65)';g.lineWidth=1.4/z;g.setLineDash([6/z,5/z]);g.stroke(Z.rim);
  g.restore();
 }
 /* who holds each sea, under its name */
 const f=D.clamp(z*20,11,14);
 g.font=`700 ${f}px "Barlow Condensed","Arial Narrow",sans-serif`;g.textBaseline='middle';
 for(const q of L){
  const h=s.zoneHeld(q);if(!h&&!lens)continue;
  let [x,y]=m.screen(q.x,q.y,-8);if(x<-90||y<-30||x>m.w+90||y>m.h+30)continue;
  if(!q.named){g.save();const px=Math.round(D.clamp(z*24,13,22));g.font=`italic 600 ${px}px "Source Serif 4",Georgia,serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#071e30d9';g.strokeText(q.nm,x,y);g.fillStyle='#addded';g.fillText(q.nm,x,y);g.restore()}
  /* the flat map writes the name on two lines */
  y+=q.named&&!D.display.terrain?D.clamp(10.5/z,25,44)*z*1.15+f*.95:D.clamp(z*24,13,22)*.5+f*.95;
  const n=h&&m.S.N[h.by],text=!h?'Unclaimed':(h.blk?'Blockade: ':h.con!=null?'Contested: ':'')+n.name,w=g.measureText(text).width+(n?f*2.1:f*1.2),H=f*1.55;
  g.fillStyle=h?.blk?'rgba(140,38,22,.9)':'rgba(8,28,44,.85)';D.rr(g,x-w/2,y-H/2,w,H,H/2);g.fill();g.strokeStyle=n?(h.con!=null?'#ffc65c':n.col):'rgba(190,225,245,.4)';g.lineWidth=1.4;g.stroke();
  if(n){g.fillStyle=n.col;g.beginPath();g.arc(x-w/2+f*.85,y,f*.38,0,TAU);g.fill();g.strokeStyle='#f4efe2';g.lineWidth=1;g.stroke()}
  g.fillStyle=n?'#f4efe2':'#b9d3e0';g.textAlign='left';g.fillText(text,x-w/2+(n?f*1.5:f*.6),y+.5);
  /* the patrol itself, once you are close enough to see ships */
  if(n&&z>=.6&&D.display.terrain&&D.forces?.boat){
   const a=D.display.reduced?0:t*.12+q.i,R=46,[bx,by]=m.screen(q.x+Math.cos(a)*R,q.y+Math.sin(a)*R*.7-52,-8);
   D.forces.boat(m,g,bx,by,a+Math.PI/2+m.yaw*Math.PI/180,t,n,D.clamp(z*.5,.5,1.05),true);
  }
 }
 g.restore();
};
/* the water of each zone, and the lines where two of them meet. Worked out once for each world */
function shapes(G){
 const Z=D.seaZones(G);if(Z.fill)return Z;
 const seen=new Map(),key=p=>Math.round(p[0]*2)+','+Math.round(p[1]*2);
 Z.fill=Z.list.map(()=>new Path2D());Z.rim=new Path2D();
 for(const c of G.cells){
  const a=Z.of[c.id],P=c.poly;if(c.land||a<0||!P?.length)continue;
  P.forEach((p,i)=>i?Z.fill[a].lineTo(p[0],p[1]):Z.fill[a].moveTo(p[0],p[1]));Z.fill[a].closePath();
  P.forEach((p,i)=>{const q=P[(i+1)%P.length],A=key(p),B=key(q);if(A===B)return;const k=A<B?A+'|'+B:B+'|'+A,b=seen.get(k);
   if(b===undefined)seen.set(k,a);else if(b!==a){Z.rim.moveTo(p[0],p[1]);Z.rim.lineTo(q[0],q[1])}});
 }
 return Z;
}
const carriers=D.drawCarriers;
D.drawCarriers=function(m,g,t){D.drawZones(m,g,t);return carriers.call(this,m,g,t)};
/* ---------------- a card for each sea ---------------- */
U.seaZone=function(nm){
 D.audio.play('tap');U.map.sel=-1;
 U.open(()=>{
  const s=U.sim,z=s.seaNamed(nm);if(!z)return null;
  const h=s.zoneHeld(z),by=h&&s.n(h.by),me=s.S.me?s.me:null,own=head(),mine=me&&by===me,P=s.zonePower(z),k=me?s.patrolAt(me,z):0,free=me?s.patrolFree(me):0,reach=me&&s.seaReach(me,z);
  const sub=!h?(P.length?'Contested. No patrol is strong enough to hold it':'Unclaimed'):`Held by ${by.name} since ${s.date(h.d)}${h.con!=null?`. Challenged by ${s.n(h.con).name}`:''}`;
  let b=`<div class="kp"><div><span>Trade sailing through</span><b>${D.money(s.zoneTrade(z))}</b><small>a month</small></div><div><span>${mine?'You earn':h||!me?'The holder earns':'You would earn'}</span><b>${D.money(s.zoneIncome(z,h?.by??me?.i))}</b><small>a month${h?.con!=null?', half while challenged':''}</small></div></div>`;
  if(h?.blk){const L=s.zoneFoes(z,h.by);if(L.length)b+=`<p class="${me&&L.includes(me)?'bad':'say'}" style="margin-top:10px">Under blockade. Ships bound for ${E(D.list(L.map(q=>q.name)))} are being turned back.</p>`}
  const orders=[];if(own){
   b+=`<h3>Your patrol</h3><div class="card command"><div class="row" style="justify-content:space-between;align-items:center"><button class="btn" style="width:56px" data-a="seaPat:-1" aria-label="Call a warship home" ${k?'':'disabled'}>−</button><div style="text-align:center"><b style="font-size:22px">${many(k,'warship')}</b><div class="say">${free} free of ${s.navy(me)}</div></div><button class="btn" style="width:56px" data-a="seaPat:1" aria-label="Send a warship" ${reach&&free?'':'disabled'}>+</button></div>
   <p class="say">${!reach?'Out of reach. You need a coast on this sea, or a sea next to it.':!free&&!k?'No warships are free. Bring some home from another sea or order more in the Navy.':`${D.money(D.SEA.run)} a month for each ship. Orders take effect at the start of the month. Ships on patrol still sail with the fleet in battle.`}</p></div>`;
   if(mine){const can=s.canBlockade(me,z),L=s.zoneFoes(z,me.i);
    orders.push(btn('seaBlk',h.blk?'Lift the blockade':can?`Blockade ${E(D.list(L.map(q=>q.name)))}`:'Blockade · needs a war enemy with a coast here',!h.blk&&!can,can&&!h.blk?'pri':''))}
   for(const q of P)if(q.n!==me.i&&s.war(me.i,q.n)){const lk=s.zoneFightLock(me,z,q.n);orders.push(btn('seaZoneFight:'+q.n,lk?E(lk):`Fight ${E(s.n(q.n).name)} for this sea · ${Math.round(s.seaOdds(me.i,q.n)*100)}%`,!!lk,'pri'))}
   if(orders.length)b+=`<div style="display:grid;gap:10px;margin-top:12px">${orders.join('')}</div>`;
  }
  b+=`<h3>Patrols here</h3><div class="card">${P.length?P.map(q=>{const n=s.n(q.n),mineQ=me&&q.n===me.i,e=mineQ||!me?null:s.est(me.i,q.n,q.k,'pat'+z.i),v=!e||e.ok?q.k:Math.max(1,Math.round(e.mid));return `<button class="li" data-a="nation:${q.n}">${U.fl(n)}<div class="g"><b>${E(n.name)}</b><span>${e&&!e.ok?'About ':''}${many(v,'warship')}${s.onShore(q.n,z)?', close to home':''}</span></div>${h?.by===q.n?'<b class="ok">Holds it</b>':''}</button>`}).join(''):'<p class="say">No one patrols this sea.</p>'}</div>
  <p class="say" style="margin-top:12px">The strongest patrol holds the sea. To take it from someone you need a quarter more strength than they have there. Allies do not count against each other.</p>
  <div class="paths" style="margin-top:12px">${btn('seaList','All seas')}${btn('lense:sea','Show on the map')}</div>`;
  U.zoneAt=nm;
  return {t:E(z.nm),s:E(sub),b};
 });
};
A.seaZone=i=>{const z=U.sim.seas()[+i];if(z)U.seaZone(z.nm)};
A.seaList=()=>{
 D.audio.play('tap');
 U.open(()=>{const s=U.sim,me=s.S.me?s.me:null,L=s.seas(),mine=me?L.filter(z=>s.zoneHeld(z)?.by===me.i):[];
  const net=me?D.sum(mine.map(z=>s.zoneIncome(z)))-s.patrolled(me)*D.SEA.run:0;
  return {t:'Sea zones',s:`${L.length} on this world`,b:`${me?`<p style="margin-bottom:12px">You hold ${mine.length||'none'}. ${many(s.patrolled(me),'warship')} on patrol, ${s.patrolFree(me)} free. ${s.patrolled(me)?`After costs, that is ${net<0?'−':''}${D.money(Math.abs(net))} a month.`:'Pick a sea and send some.'}</p>`:''}
  <div class="card">${L.slice().sort((a,b)=>me?(s.patrolAt(me,b)>0)-(s.patrolAt(me,a)>0)||s.onShore(me.i,b)-s.onShore(me.i,a)||s.zoneTrade(b)-s.zoneTrade(a):s.zoneTrade(b)-s.zoneTrade(a)).map(z=>{const h=s.zoneHeld(z),k=me?s.patrolAt(me,z):0;
   return `<button class="li" data-a="seaZone:${z.i}">${h?U.fl(s.n(h.by)):D.ic('ship')}<div class="g"><b>${E(z.nm)}</b><span>${h?(h.blk?'Blockade by ':'Held by ')+E(s.n(h.by).name):'Unclaimed'}${k?`. ${k} of your ships`:me&&!s.seaReach(me,z)?'. Out of reach':''}</span></div><span>${D.money(s.zoneIncome(z,me?.i))}</span></button>`}).join('')}</div>
  <button class="btn" style="margin-top:12px" data-a="lense:sea">Show on the map</button>`}});
};
const saved=msg=>{U.map.dirty=true;U.events(U.sim.drain());U.hud();if(U.tab!=='world')U.panel();if(U.sheet)U.reSheet();U.autosave(1);if(msg)U.toast(msg)};
A.seaPat=d=>{const s=U.sim,z=s.seaNamed(U.zoneAt);if(!z||!head())return;const ok=s.setPatrol(s.me,z,s.patrolAt(s.me,z)+(+d));D.audio.play(ok?'tap':'no');saved(ok?'':'No warship is free')};
A.seaBlk=()=>{const s=U.sim,z=s.seaNamed(U.zoneAt),h=z&&s.zoneHeld(z);if(!h||!head())return;const on=!h.blk;if(s.blockade(s.me,z,on)){D.audio.play(on?'alarm':'pass');saved(on?'The blockade begins':'The blockade is lifted')}};
A.seaZoneFight=j=>{const s=U.sim,z=s.seaNamed(U.zoneAt),n=s.me;j=+j;if(!z||!head()||s.zoneFightLock(n,z,j))return;
 s.zoneGoal={a:n.i,b:j,nm:z.nm,d:S().day};U.shut(true);U.mSea({seek:true,a:n.i,b:j,r:s.zoneSpot(z,n.i,j)})};
/* open water is a place now: tap it */
const tap=U.tap;
U.tap=function(k,id,x,y){
 if(k==='sea'&&U.live&&U.tab==='world'&&!U.sheet&&!U.gp&&!U.map.arm&&U.sim.seas){const z=D.zoneAt(U.sim.G,...U.map.ground(x,y));if(z){U.settle?.();U.seaZone(z.nm);return}}
 return tap.apply(this,arguments);
};
/* the Navy screen lists them */
const navy=PN.mil_navy;
PN.mil_navy=function(){
 const html=navy.apply(this,arguments),s=U.sim,n=s.n(U.vn);if(!s.coastal(n.i))return html;
 const L=s.seas().filter(z=>s.zoneHeld(z)?.by===n.i),inc=D.sum(L.map(z=>s.zoneIncome(z)));
 const box=`<h3>Sea zones</h3><div class="console"><b>${L.length?E(D.list(L.map(z=>z.nm))):'No sea held'}</b><p>${many(s.patrolled(n),'warship')} on patrol. ${L.length?`Trade there brings in ${D.money(inc)} a month.`:'Send warships to patrol a sea and earn from the trade that sails through it.'}</p>${btn('seaList','Open sea zones')}</div>`;
 const at=html.indexOf('<h3>Aircraft carriers</h3>');return at<0?html:html.slice(0,at)+box+html.slice(at);
};
})(globalThis.D);
