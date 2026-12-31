/* ==== storm.js ==== What a battle looks and sounds like in 2100: bolts and rails instead of powder, blasts with a shock front,
   armor that answers a hit with light. It only draws and plays; the battle underneath is untouched. */
(function(D){'use strict';
const Fx=D.Fx3?.prototype,Sc=D.Scene3?.prototype,K=D.K3,G3=D.G3;if(!Fx||!Sc)return;
const C=D.clamp,TAU=Math.PI*2,R=Math.random,hyp=Math.hypot,rr=(a,b)=>a+(b-a)*R(),storm=D.storm={};
const ICE=[190,236,255],hue=(s,t)=>{const c=s.tint(t);return c.map(v=>Math.round(C(v*.72+.28,0,1)*255))},dark=c=>c.map(v=>v*.55|0);
/* a line of light between two points, there and gone. w is half its width */
Fx.beam=function(x,y,z,X,Y,Z,w,T,c,a=1,wait=0){const d=hyp(X-x,Y-y,Z-z)||1;this.put((x+X)/2,(y+Y)/2,(z+Z)/2,(X-x)/d,(Y-y)/d,(Z-z)/d,w,w*.35,T,[...c,a],[...c,0],15,1,{len:d*.54,wait})};
/* a crooked spark that jumps */
Fx.arc=function(x,y,z,X,Y,Z,c=[150,225,255],w=.34,T=.14,wait=0){const d=hyp(X-x,Y-y,Z-z),n=Math.max(3,Math.min(9,Math.round(d/6)));let a=x,b=y,e=z;for(let i=1;i<=n;i++){const q=i/n,j=i<n?d*.09:0,p=x+(X-x)*q+rr(-j,j),v=y+(Y-y)*q+rr(-j,j),k=z+(Z-z)*q+rr(-j,j);this.beam(a,b,e,p,v,k,w,T*rr(.7,1.3),c,1,wait);a=p;b=v;e=k}};
/* shock fronts run along the ground as rings */
Fx.ring=function(x,z,r0,r1,T,c,a=1,wait=0){(this.rings??=[]).push({x,z,r0,r1,T,c,a,t:-wait})};
const tick=Fx.tick;Fx.tick=function(dt){tick.call(this,dt);const L=this.rings;if(!L)return;let k=0;for(const p of L){p.t+=dt;if(p.t>=p.T)continue;if(p.t>=0){const q=p.t/p.T,e=1-(1-q)**3,r=p.r0+(p.r1-p.r0)*e,f=(1-q)**1.6*p.a;this.discs.put(p.x,p.z,r,3,p.c[0],p.c[1],p.c[2],f);if(r>14)this.discs.put(p.x,p.z,r*.90,3,p.c[0]*.6,p.c[1]*.6,p.c[2]*.6,f*.5)}L[k++]=p}L.length=k};
/* ---------- a blast: white, then blue at the edge, then fire, then black smoke with embers in it ---------- */
Fx.boom=function(x,z,r,kind='shell',up){const s=this.s,wt=up===undefined&&s.b.terra.wet(x,z)>-1,y=up??Math.max(s.at(x,z),wt?-2.4:-9),low=s.low?.5:1,d=this.soil(),big=C(r/40,.35,2),gr=kind==='grenade',bomb=kind==='bomb',air=kind==='air';
 const now=s.time,hot=this.hot=Math.max(0,(this.hot||0)-(now-(this.hotT||0))*4.5);this.hotT=now;const dim=(s.v.still?.45:1)/(1+hot*1.15)*C(30/r,.42,1)*(s.mood?.night?.55:1);this.hot=Math.min(5,hot+big);
 this.light(x,z,r*4.2,[.62,.82,1],(gr?1.2:2.6)*dim,.16);this.light(x,z,r*3.6,[1,.56,.24],(gr?.9:2.1)*dim,.62,.06);
 this.put(x,y+r*.3,z,0,0,0,r*.95,r*.35,.07,[236,248,255,dim],[150,210,255,0],12,1);this.put(x,y+r*.25,z,0,0,0,r*1.5,r*2.0,.16,[120,196,255,.50*dim],[60,120,255,0],8,1);this.put(x,y+r*.25,z,0,0,0,r*.95,r*1.3,.26,[255,176,92,.55*dim],[255,96,36,0],8,1,{wait:.05});
 if(!s.v.still){this.ring(x,z,r*.25,r*(bomb?2.7:gr?1.7:2.3),bomb?.62:.42,[1.0,1.55,2.1],.85*dim);if(bomb)this.ring(x,z,r*.2,r*1.7,.8,[2.2,1.2,.5],.7*dim,.08)}
 if(wt){for(let i=0;i<20*low;i++){const a=R()*TAU,v=rr(4,22)*Math.sqrt(big);this.put(x+Math.cos(a)*r*.2,y,z+Math.sin(a)*r*.2,Math.cos(a)*v,rr(50,110)*Math.sqrt(big),Math.sin(a)*v,2,r*rr(.2,.42),rr(.8,1.4),[226,238,244,.88],[214,226,232,0],13,.05,{g:90,len:r*.6,lit:1})}for(let i=0;i<12;i++){const a=i/12*TAU;this.put(x,y+1,z,Math.cos(a)*r*1.2,4,Math.sin(a)*r*1.2,r*.3,r*.9,1.5,[222,234,240,.5],[220,232,236,0],10,0,{drag:1.6})}return}
 const nf=Math.round((gr?6:bomb?19:13)*low);for(let i=0;i<nf;i++){const a=R()*TAU,v=r*rr(.3,1.7);this.put(x+Math.cos(a)*r*.14,y+r*rr(.1,.32),z+Math.sin(a)*r*.14,Math.cos(a)*v,r*rr(.4,2.1),Math.sin(a)*v,r*.24,r*rr(.44,.80),rr(.30,.74),[255,196,112,.92],[206,58,18,0],4+(i&3),.62,{drag:2.6,vr:rr(-2,2)})}
 const ns=Math.round((gr?4:bomb?15:10)*low);for(let i=0;i<ns;i++){const a=R()*TAU,v=r*rr(.1,.65),g=rr(36,78)|0;this.put(x+Math.cos(a)*r*.2,y+r*.2,z+Math.sin(a)*r*.2,Math.cos(a)*v,r*rr(.4,1.15),Math.sin(a)*v,r*.3,r*rr(.85,1.5),rr(1.7,3.9),[g,g,g+3,.80],[g+44,g+45,g+48,0],i&3,0,{drag:1.0,wait:rr(.04,.20),vr:rr(-.6,.6),soft:r*.25,in:.12})}
 if(!air){for(let i=0;i<(gr?6:17)*low;i++){const a=R()*TAU,v=rr(3,28)*Math.sqrt(big);this.put(x+Math.cos(a)*r*.15,y,z+Math.sin(a)*r*.15,Math.cos(a)*v,rr(38,118)*Math.sqrt(big),Math.sin(a)*v,r*.07,r*rr(.14,.32),rr(.6,1.25),[d[0]*.55,d[1]*.55,d[2]*.55,1],[d[0]*.8,d[1]*.8,d[2]*.8,0],13,0,{g:120,len:r*.46})}
  for(let i=0;i<(gr?6:14)*low;i++){const a=i/14*TAU+R();this.put(x+Math.cos(a)*r*.4,y+1.5,z+Math.sin(a)*r*.4,Math.cos(a)*r*2.6,rr(1,5),Math.sin(a)*r*2.6,r*.20,r*rr(.55,.95),rr(.9,1.9),[...d,.55],[d[0]+14,d[1]+14,d[2]+14,0],10,0,{drag:2.7,soft:r*.12})}
  this.mark(r>15?0:1,x,z,r*(bomb?1.15:1.05),R()*6,C(.55+r/90,.5,1));this.chunk(x,y,z,gr?2:9,56*Math.sqrt(big),0,C(r/30,.5,1.6))}
 for(let i=0;i<(gr?8:22)*low;i++){const a=R()*TAU,v=r*rr(1.6,5.2),b=i%4===0;this.put(x,y+r*.15,z,Math.cos(a)*v,r*rr(1,4),Math.sin(a)*v,.6,.2,rr(.3,.95),b?[176,228,255,1]:[255,220,140,1],b?[70,130,255,0]:[255,96,34,0],15,1,{g:110,len:rr(3,7),drag:.8})}
 /* embers that hang in the smoke */for(let i=0;i<(gr?0:9)*low;i++)this.put(x+rr(-.5,.5)*r,y+r*rr(.3,.9),z+rr(-.5,.5)*r,rr(-7,7),rr(6,20),rr(-7,7),.42,.15,rr(1,2.4),[255,168,72,1],[255,70,20,0],8,1,{drag:.6,wait:rr(.1,.4)});
 if(!gr&&!this.s.low)for(let i=0;i<(bomb?6:3);i++){const a=R()*TAU,q=r*rr(.5,1.1);this.arc(x,y+r*.35,z,x+Math.cos(a)*q,y+rr(0,r*.7),z+Math.sin(a)*q,ICE,.30,.12,rr(0,.10))}
 s.shake(x,z,gr?1.2:big*(bomb?6.5:3.7))};
/* ---------- weapons going off ---------- */
Fx.flash=function(x,y,z,a,k,c=ICE){const p=Math.cos(a),q=Math.sin(a),low=this.s.low;if(k===0){this.put(x+p*1.2,y,z+q*1.2,p,0,q,1.0,.5,.06,[226,246,255,1],[...c,0],15,1,{len:rr(2.2,3.6)});this.put(x+p*.5,y,z+q*.5,0,0,0,rr(1.7,2.5),.8,.055,[...c,.9],[...dark(c),0],12,1);if(R()<.45)this.light(x+p*3,z+q*3,32,c.map(v=>v/255),.6,.06);return}
 const s=k===2?1.55:1;/* a rail lets go: a white lance, a collar of torn air, a wake pressed into the dust */
 this.put(x+p*7*s,y,z+q*7*s,p,0,q,2.5*s,.7,.13,[244,250,255,1],[90,170,255,0],15,1,{len:15*s});this.put(x+p*2*s,y,z+q*2*s,0,0,0,7.4*s,3.4*s,.10,[210,238,255,1],[90,150,255,0],12,1);this.put(x+p*3*s,y,z+q*3*s,0,0,0,8*s,11*s,.20,[90,166,255,.42],[50,90,255,0],8,1);
 for(let j=0;j<2;j++)for(let i=0;i<(low?8:15);i++){const t=i/15*TAU,u=Math.cos(t),v=Math.sin(t),e=16*s*(1-j*.35);this.put(x+p*(3+j*8)*s,y,z+q*(3+j*8)*s,p*14*s-q*u*e,v*e,q*14*s+p*u*e,1.0*s,2.6*s,rr(.28,.5),[176,214,238,.42],[180,210,230,0],8,.35,{drag:3.4})}
 this.light(x+p*8,z+q*8,110*s,[.60,.82,1],2.4,.15);this.s.shake(x,z,.5*s);for(let i=0;i<(low?2:5)*s;i++)this.put(x+p*rr(1,8),y,z+q*rr(1,8),p*rr(8,40)*s,rr(2,10),q*rr(8,40)*s,1.6*s,rr(5,9)*s,rr(.6,1.3),[196,206,214,.40],[180,190,198,0],i&3,0,{drag:2.4,vr:rr(-1,1)});
 for(let i=0;i<(low?2:4);i++)this.arc(x+rr(-3,3),y+rr(-1,1),z+rr(-3,3),x+p*rr(4,16)*s+rr(-4,4),y+rr(-4,5),z+q*rr(4,16)*s+rr(-4,4),[170,210,255],.24,.10,rr(0,.09));
 const d=this.soil(),gy=this.s.at(x,z);if(y-gy<22){if(!this.s.v.still)this.ring(x+p*4,z+q*4,4,22*s,.34,[.55,.85,1.2],.42);for(let i=0;i<(low?5:13);i++){const b=a+rr(-2.4,2.4);this.put(x+Math.cos(b)*4,gy+1,z+Math.sin(b)*4,Math.cos(b)*rr(18,44)*s,rr(1,5),Math.sin(b)*rr(18,44)*s,2,rr(6,12),rr(.7,1.5),[...d,.38],[...d,0],10,0,{drag:2.4})}}};
/* a bolt: its color is its side's. Armor takes it as a flare across the plate, earth as a glassy puff */
Fx.tracer=function(x,y,z,X,Y,Z,side,hit,soft,w=.34,sp=640){const s=this.s,c=hue(s,side),d=Math.max(4,hyp(X-x,Y-y,Z-z)),v=sp*1.25,t=d/v,ux=(X-x)/d,uy=(Y-y)/d,uz=(Z-z)/d,L=Math.min(d*.36,w>.4?14:10);
 this.put(x+ux*4,y+uy*4,z+uz*4,ux*v,uy*v,uz*v,w*2.5,w*2,t,[...c,.75],[...c,.5],15,.8,{len:L});this.put(x+ux*5,y+uy*5,z+uz*5,ux*v,uy*v,uz*v,w*.9,w*.8,t,[255,255,255,1],[...c,1],15,1,{len:L*.7});
 if(soft===2){this.put(X,Y,Z,0,0,0,w>.4?5:3.2,w>.4?7.5:5,.16,[...c,.85],[...dark(c),0],8,1,{wait:t});this.put(X,Y,Z,0,0,0,1.7,.6,.07,[255,255,255,1],[...c,0],12,1,{wait:t});for(let i=0;i<(s.low?2:4);i++)this.put(X,Y,Z,rr(-34,34)-ux*22,rr(8,46),rr(-34,34)-uz*22,.34,.1,rr(.14,.36),i&1?[...c,1]:[255,226,170,1],[...dark(c),0],15,1,{len:2.6,g:90,wait:t})}
 else if(soft!==3){const q=this.soil();this.put(X,Y-2,Z,0,0,0,2.1,1,.10,[...c,.8],[...dark(c),0],8,1,{wait:t});this.put(X,Y-2.5,Z,rr(-3,3),rr(10,22),rr(-3,3),.7,rr(2,3.4),rr(.3,.6),[q[0],q[1],q[2],.62],[q[0],q[1],q[2],0],10,0,{wait:t,drag:1.5,g:18});if(R()<.3)this.put(X,Y-1,Z,rr(-14,14),rr(16,34),rr(-14,14),.28,.1,.3,[255,190,110,1],[255,80,30,0],15,1,{len:1.8,g:90,wait:t})}};
/* a slug at eight times the speed of sound leaves the air lit behind it */
storm.slug=(S,p,x,y,z,a,dt)=>{const fx=S.fx,vio=p.u?.t==='jug',c=vio?[190,164,255]:[128,206,255];if(p.sx===undefined||!dt){p.sx=x;p.sy=y;p.sz=z}const d=hyp(x-p.sx,z-p.sz);if(d>1){fx.beam(p.sx,p.sy,p.sz,x,y,z,vio?1.25:.85,.42,c,.9);fx.beam(p.sx,p.sy,p.sz,x,y,z,vio?.5:.34,.16,[255,255,255],1);if(!S.low)for(let i=0;i<2;i++){const q=R();fx.put(p.sx+(x-p.sx)*q,p.sy+(y-p.sy)*q,p.sz+(z-p.sz)*q,rr(-5,5),rr(-2,6),rr(-5,5),.8,rr(2,3.4),rr(.4,.8),[186,210,232,.30],[180,200,220,0],R()*4|0,0,{drag:1.4})}p.sx=x;p.sy=y;p.sz=z}
 fx.put(x,y,z,Math.cos(a),0,Math.sin(a),1.1,.7,.05,[255,255,255,1],[...c,.5],15,1,{len:12});fx.put(x,y,z,0,0,0,3.4,3,.04,[...c,.7],[...c,0],8,1);if(R()<.6)fx.light(x,z,42,[.5,.8,1],.7,.06)};
/* ---------- the rest of what happens ---------- */
function hardpoint(r,frame,scale){
 const giant=frame==='warden',a=(giant?r.Q:r.H)??r.A;
 const x=(giant?16:10)*scale,z=(R()<.5?-12:12)*scale;
 return {x:r.X+Math.cos(a)*x-Math.sin(a)*z,y:r.Y+(giant?22:1.4)*scale,z:r.Z+Math.sin(a)*x+Math.cos(a)*z}
}
const ev=Sc.events;Sc.events=function(L){const fx=this.fx,rest=[];for(const e of L){const g=e.x!==undefined?this.at(C(e.x,-190,700),C(e.y,-290,890)):0;switch(e.k){
 case'shot':{/* aircraft and air defense use light itself: it is there the instant it is fired */const frame=this.units.get(e.i)?.u?.frame;if(!frame&&(!['def','air','jet','swarm','walker'].includes(e.t)||R()<.45)){rest.push(e);break}const r=e.i!==undefined?this.units.get(e.i):null,p=frame?hardpoint(r,frame,this.big||1):r?this.muzzle(r,(R()<.5?-1:1)*(e.t==='def'?2.1:0)):{x:e.x,y:g+12,z:e.y},q=e.g!==undefined?this.spot(e.g):null,miss=e.hit===false,X=miss||!q?e.tx:q.x,Z=miss||!q?e.ty:q.z,Y=miss||!q?this.at(e.tx,e.ty)+1:q.y+1,c=frame==='warden'?[255,174,68]:frame==='eclipse'?[200,123,255]:frame?[70,248,255]:hue(this,e.s);if(r)r.rec=Math.max(r.rec,.25);fx.beam(p.x,p.y,p.z,X,Y,Z,.85,.13,c,.85);fx.beam(p.x,p.y,p.z,X,Y,Z,.28,.10,[255,255,255]);fx.put(p.x,p.y,p.z,0,0,0,2.8,1,.09,[255,255,255,.9],[...c,0],12,1);fx.put(X,Y,Z,0,0,0,3,5.6,.17,[...c,.9],[...dark(c),0],8,1);for(let i=0;i<4;i++)fx.put(X,Y,Z,rr(-26,26),rr(8,44),rr(-26,26),.32,.1,rr(.15,.4),[255,210,150,1],[255,80,30,0],15,1,{len:2.4,g:90});fx.light(X,Z,44,c.map(v=>v/255),.8,.10);if(D.din&&this.v.still!==undefined)this.hear(e,D.din);break}
 case'screen':{const c=[150,240,255];for(let i=0;i<3;i++){fx.beam(e.x+rr(-3,3),g+9,e.y+rr(-3,3),D.lerp(e.x,e.tx,.72),g+72+rr(-3,3),D.lerp(e.y,e.ty,.72),.9,.24,c,.9,i*.07);fx.beam(e.x,g+9,e.y,D.lerp(e.x,e.tx,.72),g+72,D.lerp(e.y,e.ty,.72),.3,.18,[255,255,255],1,i*.07)}fx.boom(D.lerp(e.x,e.tx,.72),D.lerp(e.y,e.ty,.72),15,'air',g+72);fx.light(e.x,e.y,90,[.5,.9,1],1.8,.3);break}
 case'pulse':{rest.push(e);const n=this.low?7:16;if(!this.v.still){fx.ring(e.x,e.y,8,e.r*1.12,.7,[.7,1.7,2.4],1);fx.ring(e.x,e.y,4,e.r*.8,.9,[.5,1.1,2.2],.7,.12)}for(let i=0;i<n;i++){const a=i/n*TAU+R()*.4,d=e.r*rr(.45,1),X=e.x+Math.cos(a)*d,Z=e.y+Math.sin(a)*d;fx.arc(e.x,g+22,e.y,X,this.at(X,Z)+1,Z,[150,226,255],.44,.18,rr(0,.32))}break}
 case'drop':{rest.push(e);for(let i=0;i<4;i++)fx.beam(e.x+rr(-5,5),g,e.y+rr(-5,5),e.x+rr(-2,2),g+70,e.y+rr(-2,2),.9,.5,[120,210,255],.5,i*.05);fx.ring(e.x,e.y,3,26,.5,[.6,1.3,1.9],.6);break}
 case'flag':case'site':{rest.push(e);const c=this.tint(e.s);fx.ring(e.x,e.y,6,70,.9,c.map(v=>.5+v*1.5),.9);fx.beam(e.x,g,e.y,e.x,g+90,e.y,2.4,.9,hue(this,e.s),.6);break}
 case'boom':{rest.push(e);break}
 default:rest.push(e)}}ev.call(this,rest)};
/* a machine dies twice: the hit, and then its cells */
const die=Sc.perish;Sc.perish=function(e){die.call(this,e);const V=K.V[e.t];if(!V||e.t==='def')return;const fx=this.fx,g=this.at(e.x,e.y),y=g+(V.rotor||['air','helo','scout'].includes(e.t)?26:8);if(e.t==='scout'){return}for(let i=0;i<(this.low?4:9);i++){const a=R()*TAU,d=rr(8,24);fx.arc(e.x,y,e.y,e.x+Math.cos(a)*d,g+rr(0,18),e.y+Math.sin(a)*d,[160,222,255],.36,.16,rr(.05,.55))}fx.put(e.x,y,e.y,0,0,0,e.r*.9,e.r*2.2,.34,[130,210,255,.55],[60,110,255,0],8,1,{wait:.16})};
/* buildings lose their power as they go */
const fall=Sc.collapse;Sc.collapse=function(i){const e=this.st.houses[i];if(e&&!e.gone){const fx=this.fx;for(let j=0;j<(this.low?5:12);j++){const a=R()*TAU,h=rr(.2,1)*e.tall;fx.arc(e.x+Math.cos(a)*e.R*.7,e.y+h,e.z+Math.sin(a)*e.R*.7,e.x+Math.cos(a+rr(-.7,.7))*e.R*1.2,e.y+h*rr(.1,.8),e.z+Math.sin(a+.4)*e.R*1.2,[170,226,255],.34,.16,rr(0,.8))}for(let j=0;j<(this.low?8:22);j++)fx.put(e.x+rr(-.7,.7)*e.R,e.y+rr(.2,1)*e.tall,e.z+rr(-.7,.7)*e.R,rr(-26,26),rr(4,34),rr(-26,26),.6,.3,rr(.7,1.5),j&1?[206,232,246,1]:[255,196,120,1],[150,190,220,0],15,j&1?.3:1,{g:90,len:rr(1.4,3.4)});fx.light(e.x,e.z,120,[.55,.8,1],1.6,.3)}fall.call(this,i)};
/* ---------- traffic over a city at war: evacuation craft on the far lanes ---------- */
const scen=Sc.scenery;Sc.scenery=function(dt){scen.call(this,dt);const L=this.b.terra.L||this.b.terra.lay,city=(this.b.houses||[]).some(h=>h.st==='block'),S=this;
 if(city&&!this.low){const m=G3.mesh('Pcar',K.P.car),c=this.lane||(this.lane=['#d8e2e8','#7ec8ff','#ffb46a','#9aa8ff'].map(G3.rgb));for(let i=0;i<14;i++){const lane=i%3,z=-150-lane*62,x=((this.time*(26+lane*9)*(lane&1?-1:1)+i*131.7)%980+980)%980-230,y=46+lane*24+Math.sin(this.time*.7+i)*1.4;this.dyn.add(m,x,this.at(260,-150)+y,z,lane&1?Math.PI:0,0,0,1.15,c[i&3],0,0,i/14,0)}}};
/* ---------- sound: charge, snap and thunder ---------- */
const N=D.din,Q=N?.RECIPE;if(Q){const E=(t,k)=>t<0?0:Math.exp(-t*k),sat=Math.tanh;
 const bolt=(H,o)=>{const a=H.hp(),b=H.lp();return t=>{if(t<0)return 0;const n=H.rnd(),f=o.f||900;return Math.sin(TAU*(f*.22*t+f*(1-E(t,o.s||34))/(o.s||34)))*E(t,o.d||20)*.85+a(n,2200)*E(t,150)*.9+b(n,900)*E(t,o.n||34)*1.2+Math.sin(TAU*(o.l||88)*t)*E(t,26)*.7}};
 Q.rifle0=[.34,H=>bolt(H,{})];Q.rifle1=[.34,H=>bolt(H,{f:760,l:80})];Q.rifle2=[.32,H=>bolt(H,{f:1080,s:44,l:104})];
 Q.burst=[.56,H=>{const L=[0,1,2,3].map(i=>bolt(H,{f:820+i*30,d:30}));return t=>L.reduce((s,f,i)=>s+f(t-i*.072),0)}];Q.auto=[.74,H=>{const L=[0,1,2].map(i=>bolt(H,{f:520-i*18,s:24,d:18,l:64,n:22}));return t=>L.reduce((s,f,i)=>s+f(t-i*.118),0)}];
 const old=Q.cannon[1],how=Q.howitzer[1],rail=(H,o)=>{const a=H.hp(),b=H.lp(),c=H.hp();return t=>{const n=H.rnd();return a(n,2600)*E(t,60)*1.5+Math.sin(TAU*(o.f*t+o.f*7*(1-E(t,19))/19))*E(t,7)*.75+b(n,1500*E(t,5)+90)*E(t,4)*1.5+c(H.rnd(),1200)*E(t,3)*.16*(1+Math.sin(TAU*57*t))}};
 Q.cannon=[1.6,H=>{const a=rail(H,{f:120}),b=old(H);return t=>sat(a(t)*.9+b(t)*.62)}];Q.howitzer=[2.0,H=>{const a=rail(H,{f:78}),b=how(H);return t=>sat(a(t)*.8+b(t)*.8)}];
 Q.engine=[1.0,H=>{const a=H.lp(),b=H.lp();return t=>Math.sin(TAU*62*t)*.6+Math.sin(TAU*124*t+Math.sin(TAU*5*t)*.6)*.4+Math.sin(TAU*310*t+Math.sin(TAU*3*t)*1.4)*.16+a(b(H.rnd(),700),900)*.9}];Q.rotor=[1.0,H=>{const a=H.lp(),b=H.hp();return t=>b(a(H.rnd(),1500),180)*(.9+.1*Math.sin(TAU*9*t))+Math.sin(TAU*210*t+Math.sin(TAU*6*t))*.22+Math.sin(TAU*420*t)*.08}]}
})(globalThis.D);
/* ---------- who is who ---------- Two countries can own nearly the same color. On the field the other side then wears one you cannot confuse. */
(function(D){'use strict';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),lab=h=>{const[r,g,b]=rgb(h).map(v=>v>.04045?((v+.055)/1.055)**2.4:v/12.92),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=f((.4124*r+.3576*g+.1805*b)/.9505),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.089);return[116*y-16,500*(x-y),200*(y-z)]};
/* how far apart two colors look. Hue counts for more than light, because dust and night eat the light */
D.apart=(a,b)=>{const p=lab(a),q=lab(b);return Math.hypot((p[0]-q[0])*.6,(p[1]-q[1]),(p[2]-q[2]))};
const STAND=[['#ff5a36','#7a1c0c'],['#38b2ff','#0f4a80'],['#ffcb3a','#7d5a08'],['#c65cff','#5a1f86'],['#4fe08a','#14613a']];
D.contrast2100=L=>{const[a,b]=L;if(!a?.col||!b?.col||D.apart(a.col,b.col)>=52)return L;const c=STAND.slice().sort((x,y)=>D.apart(a.col,y[0])-D.apart(a.col,x[0]))[0];b.home=b.col;b.col=c[0];b.col2=c[1];return L};
const B=D.Battle;if(!B)return;
D.Battle=class Battle extends B{constructor(c){if(c?.sides?.length===2)c.sides=D.contrast2100(c.sides.map(s=>({...s})));super(c)}};
})(globalThis.D=globalThis.D||{});

/* ---------- follow the fight ---------- The camera goes where the fire is and stays while it lasts. Touch the field and it is yours again for a while. */
(function(D){'use strict';
const Sc=D.Scene3?.prototype,hyp=Math.hypot;if(!Sc)return;
const on=()=>!!D.display.chase2100;
const cam=Sc.camera;Sc.camera=function(dt){const c=this.cam,b=this.b,v=this.v;
 if(c.quick)this.handT=this.time+7;
 if(on()&&b.phase==='fight'&&!v.follow&&!(c.in>0)&&this.time>(this.handT||0)&&!b.done){
  this.lookT=(this.lookT||0)-dt;
  if(this.lookT<=0){this.lookT=.7;this.holdT=(this.holdT||0)-.7;const L=b.units.filter(u=>u.hp>0&&u.k!=='air'),hot=u=>b.t-(u.hit??-9)<2||b.t-(u.ls2??-9)<2?2:u.tg?1:0,near=(x,y)=>{let w=0;for(const u of L){const d=hyp(u.x-x,u.y-y);if(d<120)w+=hot(u)*(1-d/165)}return w};let best=null,m=.6;for(const u of L){const w=near(u.x,u.y);if(w>m){m=w;best=u}}
   const was=this.fightAt&&this.holdT>0?near(this.fightAt[0],this.fightAt[1]):0;if(best&&(was<1||m>was*1.7)){let X=0,Y=0,W=0;for(const u of L){if(hyp(u.x-best.x,u.y-best.y)<110){const w=.4+hot(u);X+=u.x*w;Y+=u.y*w;W+=w}}this.fightAt=[X/W,Y/W+8,2.15];this.holdT=5}}
  if(this.fightAt){const k=1-Math.exp(-dt*.95);c.tx+=(this.fightAt[0]-c.tx)*k;c.ty+=(this.fightAt[1]-c.ty)*k;c.tz+=(this.fightAt[2]-c.tz)*k}}
 return cam.call(this,dt)};
/* the button, above the magnifier */
D.eye2100=view=>{const e=document.createElement('button');e.className='eyeb zoomb rb'+(on()?' on':'');e.setAttribute('aria-label','Follow the fight');e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/></svg>';
 e.addEventListener('click',x=>{x.stopPropagation();D.display.chase2100=!on();e.classList.toggle('on',on());const s=view.scene;if(s){s.handT=0;s.lookT=0;if(!on()){s.fightAt=null;s.cam.tz=1}}try{localStorage.setItem('dominion2100.display',JSON.stringify(D.display))}catch(q){}view.hint?.(on()?'The camera follows the fight':'The camera is yours')});
 view.root.insertBefore(e,view.E('.bpause'))};
})(globalThis.D=globalThis.D||{});
