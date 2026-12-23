/* ==== groundview.js ==== A look at the battleground before you commit: a picture from above, its name, what is worth
   holding there and the two side orders. Used on the campaign's battle card and in Quick battle. */
(function(D){'use strict';
const L3=D.L3,C=D.clamp,W=520,H=820,TAU=Math.PI*2,U=D.ui,esc=U.esc||(s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
const KIND={country:'Open country',crossroads:'Market town',river:'River line',coast:'Beach',pass:'Mountain pass',airfield:'Airfield',yard:'Rail yard',downtown:'Downtown',bocage:'Hedgerows',delta:'Swamp',canyon:'Canyon',timber:'Deep woods',ridge:'Old trenches'};
D.groundKinds=KIND;
/* seen from a scout plane, north side up, your side at the bottom */
D.recon=function(b,k=.44,bare){
  const S=L3.shape(b),L=b.terra,E=L3.EARTH[L.tr]||L3.EARTH.plains,q=c=>c.map(v=>Math.pow(v*1.7,1/2.2)*255),[g0,g1,so,ro,sa]=E.map(q),snow=L.tr==='tundra'||b.sky==='snow',N=D.noise('rec'+b.c.seed),w=Math.round(W*k),h=Math.round(H*k),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),{ST,X0,Z0,NX}=L3,sea=L.sea?[58,104,122]:L.tr==='marsh'?[62,78,60]:[64,100,104];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=(x+.5)/k,Z=(y+.5)/k,o=(y*w+x)*4,u=(X-X0)/ST,v0=(Z-Z0)/ST,i0=u|0,j0=v0|0,fu=u-i0,fv=v0-j0,m=(j0*NX+i0)*4,mk=q=>((S.mk[m+q]*(1-fu)+S.mk[m+4+q]*fu)*(1-fv)+(S.mk[m+NX*4+q]*(1-fu)+S.mk[m+NX*4+4+q]*fu)*fv)/255,ht=S.at(X,Z);let col;if(ht<-2.2){const f=C((-2.2-ht)/7,0,1);col=sea.map(v=>v*(1.12-.42*f))}
    else{const n=C(N.fbm(X*.012,Z*.012,3)+.5,0,1),r=mk(0),s=mk(2),a=mk(3);col=[0,1,2].map(i=>{let v=g0[i]+(g1[i]-g0[i])*n;if(L.tr==='desert')v=v*.3+sa[i]*.7;if(snow)v=v*.16+[214,221,230][i]*.84;v+=(sa[i]-v)*s;v+=((snow?[150,156,166]:ro)[i]-v)*r;if(L.snow&&!snow)v+=([226,232,240][i]-v)*C((ht-L.snow+6)/12,0,1);return v*(1-a*.36)});const l=C((S.at(X-5,Z-4)-S.at(X+5,Z+4))*D.lerp(.055,.020,mk(0)),-.42,.34);col=col.map(v=>v*(1+l))}
    im.data[o]=col[0];im.data[o+1]=col[1];im.data[o+2]=col[2];im.data[o+3]=255}
  g.putImageData(im,0,0);const p=L3.paint(b,k).pc;g.drawImage(p,X0*k,Z0*k);g.setTransform(k,0,0,k,0,0);
  for(const s of L.bridges||[]){g.save();g.translate(s.x,s.y);g.rotate(s.a);g.fillStyle='#a09a8c';g.fillRect(-s.l/2,-11,s.l,22);g.restore()}
  if(bare)return c;const cold=snow,dot=(x,y,r,s)=>{g.fillStyle=s;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};for(const d of b.deco)if(d[0]==='t'){dot(d[1]+4,d[2]+5,d[3]*.8,'rgba(10,18,14,.35)');dot(d[1],d[2],d[3]*.78,cold?'#5d7468':L.tr==='desert'?'#7c7a3c':d[4]?'#3f5f2c':'#4c6e33')}
  for(const e of b.houses){g.save();g.translate(e[0],e[1]);g.rotate(e[5]||0);g.fillStyle='rgba(8,14,18,.4)';g.fillRect(-e[2]/2+3,-e[3]/2+4,e[2]+2,e[3]+2);g.fillStyle={block:'#8d8880',box:'#8f5a44',fuel:'#d2cec0',plane:'#8d969a',adobe:'#d0a878',barn:'#87402f'}[e.st]||['#a5503a','#8a4534','#5c6470','#6a5e54'][e[4]%4];g.fillRect(-e[2]/2-1,-e[3]/2-1,e[2]+2,e[3]+2);g.restore()}
  for(const e of L.blocks){g.save();g.translate(e.x,e.y);g.rotate(e.a);g.fillStyle='rgba(8,14,18,.4)';g.fillRect(-e.w/2+4,-e.h/2+5,e.w,e.h);g.fillStyle={hangar:'#8a9286',ware:'#9a958a',wagon:'#94553f',tanker:'#c9c9c4'}[e.k]||'#8c8880';g.fillRect(-e.w/2,-e.h/2,e.w,e.h);g.restore()}
  const me=b.c.sides[0].col,th=b.c.sides[1].col,mark=(x,y,s,r=15)=>{dot(x,y,r+4,'rgba(6,18,26,.75)');dot(x,y,r,s)};
  if(b.core)mark(b.core.x,b.core.y,me,19);if(b.hq){mark(b.hq[0].x,b.hq[0].y-8,me,19);mark(b.hq[1].x,b.hq[1].y+8,th,19)}for(const s of b.posts||[])mark(s.x,s.y,b.ty==='conq'?th:'#f1ecdc',14);for(const s of b.sites||[])if(s.post===undefined){g.save();g.translate(s.x,s.y);g.rotate(Math.PI/4);g.fillStyle='rgba(6,18,26,.8)';g.fillRect(-18,-18,36,36);g.fillStyle=b.ty==='conq'?th:'#ffd98c';g.fillRect(-13,-13,26,26);g.restore()}
  const v=g.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.72);v.addColorStop(0,'rgba(4,14,20,0)');v.addColorStop(1,'rgba(4,14,20,.5)');g.fillStyle=v;g.fillRect(0,0,W,H);return c};
const shots=new Map();
U.groundCard=function(b,key){D.G3?.warm?.();let s=shots.get(key);if(!s){try{s=D.recon(b).toDataURL('image/jpeg',.86)}catch(e){console.warn(e);return''}if(shots.size>14)shots.delete(shots.keys().next().value);shots.set(key,s)}const L=b.terra,sites=[...new Set((b.sites||[]).map(z=>z.k))];
  return`<div class="recon"><img src="${s}" alt="The battleground from above"><div><b>${esc(L.n)}</b><p>${esc(L.s)}</p>${sites.map(k=>`<span>${D.ic(D.SITE[k].icon)}<i><b>${D.SITE[k].n}</b>${D.SITE[k].s}</i></span>`).join('')}${(b.orders||[]).length?`<small>Side orders</small>${b.orders.map(o=>`<em>${esc(o.n)}</em>`).join('')}`:''}</div></div>`};
/* the campaign asks for the same battle it will build when you take command */
U.fightGround=(f,s)=>{try{const b=D.battleFrom(U.sim,f,s);return U.groundCard(b,U.sim.S.seed+'/'+f.id+s+U.sim.S.day%360)}catch(e){console.warn(e);return''}};
const old=U.debrief;U.debrief=o=>(o?.orders?.length?`<div class="ordres">${o.orders.map(q=>`<div class="${q.ok?'y':'n'}">${D.ic(q.ok?'star':'x')}<span>${esc(q.n)}</span><b>${q.ok?'Done':'Missed'}</b></div>`).join('')}${o.orders.some(q=>q.ok)?'<small>Every finished order gives your surviving formations extra experience and strength.</small>':''}</div>`:'')+old(o);
})(globalThis.D=globalThis.D||{});
