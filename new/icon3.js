/* ==== icon3.js ==== Portraits of the real 3D models for the unit cards. Taken once per type and color, then kept. */
(function(D){'use strict';
const G3=D.G3,K=D.K3,C=D.clamp,TAU=Math.PI*2,seen=new Map(),old=D.forces.icon;let F=null,broken=0;
const FOOT={inf:'rifle',rifle:'rifle',marine:'rifle',med:'medic',rpg:'rocket',seal:'special',delta:'special',ranger:'special',pathfinder:'sniper',patrol:'special',fbi:'fbi',cia:'cia'};
const AIM=[.32,-.24,-.26,-.16,-.12,0,.02],KNEEL=[1.42,-1.52,-.06,-1.5,-.14,0,.02],lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255));
/* how much of the world fits in the frame: half width, middle height */
const FIT={arm:[24,9],jug:[42,16],art:[25,11],battery:[21,11],ifv:[20,8.5],rec:[17,7],trk:[20,8.5],sup:[20,10],walker:[17,11],mortar:[12,5],def:[17,5.5],air:[23,8],helo:[23,9],scout:[10,1.5],swarm:[17,3]};
D.icon3=function(t,col){const key=t+col[0];if(seen.has(key))return seen.get(key);if(!G3.ok()||broken||!G3.hdr)return null;let url=null;
  try{const W=156,H=140,q=2,w=W*q,h=H*q,dy=new G3.Crowd(0),me=new G3.Crowd(0),c=G3.rgb(col[0]),kind=FOOT[t],[R,my]=kind?[8.2,4.6]:FIT[t]||[20,9];
    if(kind){const put=(x,z,a,p,s=4.7)=>me.man(G3.mesh('M'+kind+'1',K.man(kind,false)),x,p===KNEEL?-.43*s:0,z,a,p,s,c);put(2.6,2.4,.25,KNEEL);put(-2.4,-1.4,.1,AIM);put(-4.6,4.6,.35,AIM)}
    else if(t==='scout'||t==='swarm'){const V=K.V.scout,one=(x,y,z,s)=>{dy.add(G3.mesh('Vscout',V.b),x,y,z,.2,0,0,s,c,0,1,.3,.1);for(let i=0;i<4;i++){const a=.2+.785+i*1.571;dy.add(G3.mesh('Rscout',V.rotor),x+Math.cos(a)*6*s,y+V.qy*s,z+Math.sin(a)*6*s,i*.7,0,0,s,c)}};if(t==='scout')one(0,0,0,1);else{one(5,-1,4,.8);one(-6,3,-5,.8);one(-3,-2,11,.7)}}
    else{const V=K.V[t];if(!V)return null;dy.add(G3.mesh('V'+t,V.b),0,0,0,0,0,0,1,c,0,.2,.4,.35);if(V.h)dy.add(G3.mesh('H'+t,V.h),V.hx||0,V.hy||0,0,t==='def'?.5:.28,0,0,1,c,0,0,.4,.2);if(V.rotor)dy.add(G3.mesh('R'+t,V.rotor),V.rx,V.ry,0,.5,0,0,1,c);if(V.leg)for(let i=0;i<4;i++)dy.add(G3.mesh('Lwalker'+(i%2),m=>i%2?V.leg(m):m.at(0,0,0,V.leg,{mz:1})),i<2?6:-6.4,10.4,i%2?4.6:-4.6,0,0,0,1,c,0,0,.4,.2);if(t==='mortar'||t==='def')for(const s of[-1,1])me.man(G3.mesh('Mcrew1',K.man('crew',false)),-4.4,-.4*4.7,s*5.4,0,[1.2,-1.4,.6,-1.5,-.35,0,-.25],4.7,c)}
    const f=G3.norm([-.66,-.46,-.74]),r=G3.norm(G3.cross(f,[0,1,0])),u=G3.cross(r,f),d=R*6.2,e=[-f[0]*d,my-f[1]*d,-f[2]*d],k=R/d*12,P=G3.frustum(-k,k,-k*H/W,k*H/W,12,d*3);
    const tm=lin(col[0]).map(v=>v*v),tone=q=>q.map((v,i)=>v*.66+tm[i]*.42);F=F||{};Object.assign(F,{vp:G3.mul(P,G3.view(r,u,f,e)),s0:new Float32Array(16),s1:new Float32Array(16),cam:[...e,0],sun:[...G3.norm([.30,.80,.62]),0],sunC:[2.9,2.7,2.4,0],sky:[.60,.70,.90,0],gnd:[.24,.24,.24,0],fog:[0,0,0,0],hz:[.6,.7,.8,0],pr:[0,0,1,1],gr:[0,0,0,0],hr:[0,0,1,1],wind:[1,0,0,0],x0:[1,1e9,0,0],x1:[.2,.15,.1,1],t0:[...lin(col[0]),1],t1:[...lin(col[0]),1],ca:[...tone([.115,.127,.066]),0],cb:[...tone([.060,.072,.040]),0],cc:[...tone([.135,.106,.066]),0]});
    G3.begin(F);const A=G3.shotF(w,h,use=>{use(G3.P.rigid);dy.draw();use(G3.P.man);me.draw()});dy.free();me.free();if(!A){broken=1;return null}
    const big=document.createElement('canvas');big.width=w;big.height=h;const g=big.getContext('2d'),im=g.createImageData(w,h),o=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((h-1-y)*w+x)*4,j=(y*w+x)*4;if(A[i+3]<.5)continue;for(let k2=0;k2<3;k2++){let v=A[i+k2]*.50;v=(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);o[j+k2]=C(Math.pow(C(v,0,1),1/2.2)*255,0,255)}o[j+3]=255}g.putImageData(im,0,0);
    const s=document.createElement('canvas');s.width=W;s.height=H;const z=s.getContext('2d');z.imageSmoothingQuality='high';z.shadowColor='rgba(0,8,14,.6)';z.shadowBlur=5;z.shadowOffsetY=3;z.drawImage(big,0,0,W,H);url=s.toDataURL('image/png')}catch(e){console.warn('portraits off',e);broken=1;return null}
  seen.set(key,url);return url};
D.forces.icon=(t,c)=>(D.display.combat3d&&D.icon3(t,c))||old(t,c);
/* A new battle needs a dozen portraits at once and each takes a moment. The cards open with the drawn icons, and the portraits follow one by one. */
const wait=[];let timer=0;
const next=()=>{timer=0;let w;while(w=wait.shift())if(w[0].isConnected){const u=D.display.combat3d&&D.icon3(w[1],w[2]);if(u)w[0].src=u;break}if(wait.length)timer=setTimeout(next,40)};
D.portrait=(img,t,col)=>{const u=seen.get(t+col[0]);if(u){img.src=u;return}wait.push([img,t,col]);if(!timer)timer=setTimeout(next,240)};
})(globalThis.D=globalThis.D||{});
