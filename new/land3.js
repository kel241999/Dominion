/* ==== land3.js ==== Turns a battleground's plan (ground.js) into a place: hills, cliffs, water, painted roads and
   fields, woods, streets and props. Looks only. Nothing here changes a rule or draws a number from the battle. */
(function(D){'use strict';
const G3=D.G3,K=D.K3,C=D.clamp,W=520,H=820,TAU=Math.PI*2,hyp=Math.hypot,L3=D.L3={};
const ST=6,X0=-204,Z0=-300,NX=156,NZ=202,sm=(a,b,x)=>{const t=C((x-a)/(b-a),0,1);return t*t*(3-2*t)},mix=D.lerp;
Object.assign(L3,{ST,X0,Z0,NX,NZ,sm});
/* earth colors in light, not paint: grass, dry grass, soil, rock, sand */
const EARTH={
 plains:[[.088,.122,.036],[.155,.165,.060],[.150,.108,.066],[.200,.190,.170],[.340,.285,.190]],
 farm:[[.100,.128,.036],[.185,.172,.062],[.165,.112,.064],[.200,.185,.160],[.340,.285,.190]],
 forest:[[.052,.082,.026],[.098,.112,.040],[.098,.070,.043],[.165,.165,.150],[.280,.240,.165]],
 hills:[[.106,.120,.042],[.178,.166,.070],[.165,.120,.075],[.215,.190,.155],[.330,.275,.185]],
 mount:[[.110,.118,.062],[.185,.175,.120],[.165,.135,.100],[.205,.200,.195],[.300,.275,.230]],
 desert:[[.300,.225,.120],[.410,.300,.170],[.300,.200,.110],[.340,.190,.110],[.470,.345,.200]],
 tundra:[[.130,.135,.090],[.205,.195,.140],[.150,.125,.100],[.200,.205,.215],[.330,.320,.300]],
 marsh:[[.062,.086,.032],[.110,.118,.048],[.080,.060,.038],[.160,.160,.145],[.200,.175,.115]]};
/* the light of the hour. sun: where it stands, sc its color, sky and gnd what the shade gets */
const MOOD={
 morning:{sun:[-.70,.50,-.42],sc:[2.75,2.18,1.52],sky:[.40,.52,.76],gnd:[.20,.17,.12],fog:[.60,.64,.68],den:.00026,hz:[.86,.78,.66],hg:.10,cl:.75,ex:1.02,gr:[1.12,.24,.34,.16],lift:[.006,.008,.016],gain:[1.02,1,.97]},
 noon:{sun:[-.52,.76,-.34],sc:[2.85,2.62,2.28],sky:[.44,.56,.80],gnd:[.22,.19,.14],fog:[.60,.68,.78],den:.00022,hz:[.72,.80,.90],hg:.05,cl:.80,ex:.92,gr:[1.10,.24,.30,.12],lift:[.004,.007,.014],gain:[1.01,1,.98]},
 golden:{sun:[-.80,.38,-.36],sc:[3.15,2.10,1.18],sky:[.38,.46,.68],gnd:[.21,.17,.11],fog:[.70,.60,.48],den:.00034,hz:[1.0,.76,.52],hg:.14,cl:.62,ex:1.08,gr:[1.12,.25,.34,.20],lift:[.008,.007,.018],gain:[1.03,1,.95]},
 overcast:{sun:[-.45,.80,-.40],sc:[1.22,1.22,1.24],sky:[.72,.78,.88],gnd:[.30,.28,.25],fog:[.62,.66,.70],den:.00034,hz:[.74,.78,.82],hg:.02,cl:.35,ex:.98,gr:[1.04,.26,.36,.10],lift:[.006,.010,.014],gain:[.99,1,1.02]},
 rain:{sun:[-.45,.80,-.40],sc:[.68,.74,.84],sky:[.50,.58,.70],gnd:[.22,.22,.22],fog:[.36,.41,.47],den:.00070,hz:[.42,.48,.55],hg:0,cl:.35,ex:1.18,gr:[.98,.32,.44,.16],lift:[.004,.010,.018],gain:[.95,1,1.04]},
 snow:{sun:[-.60,.58,-.42],sc:[1.16,1.10,1.04],sky:[.46,.55,.74],gnd:[.34,.37,.43],fog:[.70,.75,.82],den:.00062,hz:[.78,.82,.88],hg:.03,cl:.45,ex:.78,gr:[1.02,.30,.32,.10],lift:[.004,.008,.018],gain:[.97,1,1.04]},
 fog:{sun:[-.60,.62,-.42],sc:[1.02,.98,.90],sky:[.66,.70,.74],gnd:[.34,.33,.31],fog:[.66,.68,.69],den:.00092,hz:[.74,.75,.74],hg:.10,cl:.2,ex:.92,gr:[.94,.20,.32,.12],lift:[.010,.012,.016],gain:[1,1,1]},
 dust:{sun:[-.66,.52,-.42],sc:[2.20,1.42,.80],sky:[.54,.44,.34],gnd:[.30,.22,.14],fog:[.62,.44,.27],den:.00100,hz:[.78,.56,.34],hg:.10,cl:.3,ex:1.0,gr:[1.04,.24,.42,.14],lift:[.012,.008,.004],gain:[1.05,.99,.90]},
 night:{sun:[-.56,.64,-.52],sc:[.19,.26,.40],sky:[.055,.080,.138],gnd:[.018,.020,.028],fog:[.020,.030,.055],den:.00060,hz:[.03,.045,.08],hg:.02,cl:.6,ex:2.05,gr:[.96,.22,.55,.42],lift:[.002,.006,.018],gain:[.94,.99,1.08],night:1}};
L3.mood=function(b){const k=b.sky,r=new D.Rng('hour:'+b.c.seed);if(k&&k!=='clear')return{k,...MOOD[k]};const q=b.c.drill?'morning':r.weighted(['morning','noon','golden','overcast'],z=>({morning:3,noon:2.4,golden:3,overcast:1.1}[z]));return{k:q,...MOOD[q]}};
L3.MOOD=MOOD;
/* ---------- the shape of the land ---------- */
L3.shape=function(b){
  const L=b.terra,t=L.tr,N=D.noise('rise'+b.c.seed),NB=D.noise('bm'+b.c.seed),n=NX*NZ,h=new Float32Array(n),mk=new Uint8Array(n*4),wet=new Float32Array(n);
  const flat={downtown:.12,yard:.15,airfield:.14,crossroads:.5}[L.k]??1,am=({plains:4.5,farm:3.4,forest:5,hills:7,mount:7,desert:6,tundra:5,marsh:1.6}[t]||4)*flat,far=({plains:16,farm:13,forest:26,hills:46,mount:120,desert:42,tundra:44,marsh:7}[t]||16)*(L.k==='downtown'||L.k==='yard'?.25:L.k==='pass'?1.5:L.k==='canyon'?1.7:1);
  /* hill country stands taller than the rest */const lift={hills:2.3,mount:1.7,desert:1.35,forest:1.4,plains:1.35,farm:1.3,tundra:1.35}[t]||1,fords=L.fords||[];
  const keep=[];if(b.core)keep.push([b.core.x,b.core.y,b.core.fort?70:58]);for(const q of b.hq||[])keep.push([q.x,q.y,56]);for(const q of b.sites||[])keep.push([q.x,q.y,34]);for(const q of b.posts||[])keep.push([q.x,q.y,36]);
  const shore={marsh:.3,forest:.45,farm:.45,plains:.5,hills:.55,mount:.6}[t]??.72,calm=(x,z)=>{let k=1;for(const q of keep){const d=hyp(x-q[0],z-q[1]);if(d<q[2]*1.7)k=Math.min(k,sm(q[2]*.75,q[2]*1.7,d))}return k};
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*ST,z=Z0+j*ST,o=j*NX+i,k=calm(x,z);let y=(N.fbm(x*.0062,z*.0062,3)*1.5+N.fbm(x*.021+9,z*.021,2)*.45)*am*(.35+.65*k);
    let hh=0;for(const q of L.hills){if(Math.abs(x-q.x)>q.rx*1.5+q.ry||Math.abs(z-q.y)>q.rx*1.5+q.ry)continue;const e=D.groundOval(q,x,z);if(e<1.35)hh=Math.max(hh,q.h*lift*(1-sm(.10,1.35,e)))}y+=hh*k;
    /* the country around the field rises toward the horizon */
    const dx=Math.max(-x,x-W,0),dn=Math.max(-z,0),ds=Math.max(z-H,0),d=hyp(dx,dn);if(d>0&&!L.sea)y+=sm(10,250,d)*(.30+.9*Math.abs(N.fbm(x*.008+20,z*.008,3)*1.8))*far*(1-sm(560,860,z)*.75);if(ds>0)y*=1-sm(0,60,ds)*.7;
    let ro=0;for(const q of L.rock){const R=Math.max(q.rx,q.ry)*1.5;if(Math.abs(x-q.x)>R||Math.abs(z-q.y)>R)continue;const e=D.groundOval(q,x,z)/(1+NB.n2(x*.03,z*.03)*.2);
      if(q.p){/* a mountain: ridges that meet in a summit, gullies between them */if(e<1.1){const u=1-e/1.1,rg=1-Math.abs(N.fbm(x*.017+q.x,z*.017+q.y,3))*2.3,cr=1-Math.abs(N.n2(x*.052+7,z*.052+q.x))*1.5;y=Math.max(y,y*(1-u)+q.h*Math.pow(u,.86)*(.66+.40*rg+.13*cr));ro=Math.max(ro,1-sm(.86,1.06,e))}continue}
      const w=1-sm(.80,1.07,e+N.n2(x*.07,z*.07)*.09);if(w>0){y=Math.max(y,y*(1-w)+w*(q.h*1.12+N.fbm(x*.03+5,z*.03,3)*q.h*.32));ro=Math.max(ro,w)}}
    const wt=wet[o]=L.wet(x,z,N.fbm(x*.024+3,z*.024,2)*13);if(wt>-60){y=mix(y,-.1+Math.max(0,y)*.18,sm(-52,-12,wt)*(ro?.5:1));y=mix(y,-9.4,sm(-13,9,wt));for(const f of fords){const d=hyp(x-f.x,z-f.y);if(d<f.r+12)y=mix(Math.max(y,-3.5),y,sm(f.r*.7,f.r+12,d))}}if(wt<-12)y=Math.max(y,-.9);
    h[o]=y;mk[o*4]=C(ro*1.25,0,1)*255;mk[o*4+1]=C((1-k)*.55+N.n2(x*.018+40,z*.018)*.28,0,1)*255;mk[o*4+2]=C(sm(L.sea?-19:-14,L.sea?-6:-4,wt)*(L.sea?1:shore),0,1)*255}
  for(const f of fords)for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const d=hyp(X0+i*ST-f.x,Z0+j*ST-f.y);if(d<f.r+16&&wet[j*NX+i]>-20)mk[(j*NX+i)*4+2]=Math.max(mk[(j*NX+i)*4+2],255*(1-sm(f.r*.6,f.r+16,d)))}
  /* beaches */for(const q of L.sand)for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const o=(j*NX+i)*4,x=X0+i*ST,z=Z0+j*ST;mk[o+2]=Math.max(mk[o+2],255*(1-sm(.62,1.05,hyp((x-q.x)/q.rx,(z-q.y)/q.ry)+N.n2(x*.03,z*.03)*.16)))}
  /* roads: cut and filled to a smooth grade. Over lakes they stand on a bank, over rivers on a bridge */
  const at=(x,z)=>{const u=C((x-X0)/ST,0,NX-1.001),v=C((z-Z0)/ST,0,NZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,o=j*NX+i;return (h[o]*(1-f)+h[o+1]*f)*(1-g)+(h[o+NX]*(1-f)+h[o+NX+1]*f)*g};
  const spans=(L.bridges||[]).map(q=>({...q,c:Math.cos(q.a),s:Math.sin(q.a)})),onSpan=(x,z)=>spans.some(q=>{const dx=x-q.x,dz=z-q.y;return Math.abs(dx*q.c+dz*q.s)<q.l/2+3&&Math.abs(-dx*q.s+dz*q.c)<17});
  L3.long(b);const roads=L.roads.map(q=>{const P=q.long,Y=P.map(p=>Math.max(-.2,at(p[0],p[1])));for(let r=0;r<7;r++)for(let i=1;i<Y.length-1;i++)Y[i]=(Y[i-1]+Y[i]*2+Y[i+1])/4;return{q,P,Y}});
  const rd=new Float32Array(n).fill(99),ry=new Float32Array(n);for(const{q,P,Y}of roads){const R=q.w/2+17;for(let s=1;s<P.length;s++){const a=P[s-1],c=P[s],dx=c[0]-a[0],dz=c[1]-a[1],l2=dx*dx+dz*dz||1,i0=Math.max(0,Math.floor((Math.min(a[0],c[0])-R-X0)/ST)),i1=Math.min(NX-1,Math.ceil((Math.max(a[0],c[0])+R-X0)/ST)),j0=Math.max(0,Math.floor((Math.min(a[1],c[1])-R-Z0)/ST)),j1=Math.min(NZ-1,Math.ceil((Math.max(a[1],c[1])+R-Z0)/ST));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*ST,z=Z0+j*ST,u=C(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1),d=hyp(x-a[0]-dx*u,z-a[1]-dz*u)-q.w/2,o=j*NX+i;if(d<rd[o]){rd[o]=d;ry[o]=mix(Y[s-1],Y[s],u)}}}}
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const o=j*NX+i;if(rd[o]>17)continue;const x=X0+i*ST,z=Z0+j*ST;if(onSpan(x,z))continue;const w=wet[o]>-8,k=1-sm(1.5,w?11:16,rd[o]),y=w?Math.max(ry[o],.6):ry[o];h[o]=mix(h[o],y,k);mk[o*4]*=1-k;mk[o*4+1]=Math.max(mk[o*4+1],k*110);if(w)mk[o*4+2]*=1-k*.6}
  /* level ground under big buildings */
  for(const q of L.blocks){const R=Math.max(q.w,q.h)*.62,y=at(q.x,q.y);for(let j=0;j<NZ;j++){const z=Z0+j*ST;if(Math.abs(z-q.y)>R+16)continue;for(let i=0;i<NX;i++){const x=X0+i*ST,d=hyp(x-q.x,z-q.y);if(d<R+16)h[j*NX+i]=mix(y,h[j*NX+i],sm(R,R+16,d))}}}
  /* a star of earth around a fort */
  if(b.core?.fort){const{x:cx,y:cy}=b.core,y0=at(cx,cy);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*ST-cx,z=Z0+j*ST-cy,d=hyp(x,z);if(d>120)continue;const a=Math.atan2(z,x)+Math.PI/2,u=Math.abs(((a/(TAU/6))%1+1)%1-.5)*2,R=mix(64,88,u*u*.55+u*.45),q=d-R;h[j*NX+i]=mix(h[j*NX+i],y0+(q<7?6.5*(1-sm(2,9,Math.abs(q+1))):0),1-sm(8,30,q));if(q>-22&&q<14)mk[(j*NX+i)*4+1]=Math.max(mk[(j*NX+i)*4+1],150)}}
  /* shade under the trees and at the foot of cliffs */
  for(let j=0;j<41;j++)for(let i=0;i<26;i++)if(b.g[j*26+i]===1&&!L.hedges.length){const cx=i*20+10,cz=j*20+10;for(let v=Math.floor((cz-18-Z0)/ST);v<=(cz+18-Z0)/ST;v++)for(let u=Math.floor((cx-18-X0)/ST);u<=(cx+18-X0)/ST;u++){const o=(v*NX+u)*4,d=hyp(X0+u*ST-cx,Z0+v*ST-cz);mk[o+3]=Math.max(mk[o+3],255*(1-sm(8,19,d))*.85)}}
  for(let j=2;j<NZ-2;j++)for(let i=2;i<NX-2;i++){const o=j*NX+i,m=Math.max(h[o-2],h[o+2],h[o-2*NX],h[o+2*NX])-h[o];if(m>7)mk[o*4+3]=Math.max(mk[o*4+3],C((m-7)/22,0,.75)*255)}
  /* hollows lie in shade, so the ground reads from above */
  for(let j=6;j<NZ-6;j++)for(let i=6;i<NX-6;i++){const o=j*NX+i;if(wet[o]>-8)continue;const c=(h[o-6]+h[o+6]+h[o-6*NX]+h[o+6*NX]+h[o-4-4*NX]+h[o+4-4*NX]+h[o-4+4*NX]+h[o+4+4*NX])/8-h[o];if(c>.7)mk[o*4+3]=Math.max(mk[o*4+3],C((c-.7)*.085,0,.42)*255)}
  b.at3=at;return{h,mk,wet,at,spans,road:rd}};
/* roads run on past the edge of the field */
L3.long=b=>{for(const q of b.terra.roads){if(q.long)continue;const P=q.pts.map(p=>[p[0],p[1]]),ext=(a,c)=>{const d=hyp(a[0]-c[0],a[1]-c[1])||1,ux=(a[0]-c[0])/d,uz=(a[1]-c[1])/d,o=[];if(a[0]>8&&a[0]<W-8&&a[1]>8&&a[1]<H-8)return o;for(let s=14;s<420;s+=14)o.push([a[0]+ux*s,a[1]+uz*s]);return o};const n=P.length,A=ext(P[0],P[Math.min(3,n-1)]).reverse(),B=ext(P[n-1],P[Math.max(0,n-4)]);q.long=[...A,...P,...B]}};
/* ---------- the painted sheet ---------- */
L3.paint=function(b,q){
  const L=b.terra,t=L.tr,w=Math.round((NX-1)*ST*q),h=Math.round((NZ-1)*ST*q),mk=(k,op)=>{const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d',op);g.setTransform(q*k,0,0,q*k,-X0*q*k,-Z0*q*k);g.lineJoin=g.lineCap='round';return[c,g]},[pc,g]=mk(1),[kc,z]=mk(.5),r=new D.Rng('brush'+b.c.seed),dry=t==='desert',cold=t==='tundra'||t==='mount';z.globalCompositeOperation='lighter';
  const run=(c,P,wd,s,dash)=>{c.strokeStyle=s;c.lineWidth=wd;c.setLineDash(dash||[]);c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.setLineDash([])},off=(P,d)=>P.map((p,i)=>{const a=P[Math.max(0,i-1)],c=P[Math.min(P.length-1,i+1)],l=hyp(c[0]-a[0],c[1]-a[1])||1;return[p[0]-(c[1]-a[1])/l*d,p[1]+(c[0]-a[0])/l*d]});
  const rect=(q2,f)=>{for(const c of[g,z]){c.save();c.translate(q2.x,q2.y);c.rotate(q2.a||0);f(c,c===z);c.restore()}},smudge=(x,y,R,s,k=1)=>{const e=g.createRadialGradient(x,y,R*.1,x,y,R);e.addColorStop(0,D.rgba(s,k));e.addColorStop(.6,D.rgba(s,k*.55));e.addColorStop(1,D.rgba(s,0));g.fillStyle=e;g.fillRect(x-R,y-R,R*2,R*2)};
  const dirt=dry?'#b08a5c':cold?'#857a6c':t==='forest'||t==='marsh'?'#6c5a42':'#8f7450',PADS={concrete:['#918d84','#ff0000'],paving:['#6e6a63','#0000ff'],plaza:['#8f8679','#0000ff'],lawn:['#5d7038',''],grit:[dry?'#a08562':'#75695a','#00c000']};
  for(const p of L.pads)rect(p,(c,kd)=>{const[s,k]=PADS[p.k]||PADS.concrete;if(kd){if(k){c.fillStyle=k;c.fillRect(-p.w/2,-p.h/2,p.w,p.h)}return}c.fillStyle=s;c.globalAlpha=p.k==='grit'?.72:1;c.fillRect(-p.w/2,-p.h/2,p.w,p.h);c.globalAlpha=1});
  /* fields in rows */
  const CROP=[['#a88a3e','#86692d'],['#5f7336','#465827'],['#73543a','#573d28'],['#988550','#79683c'],['#76803a','#5a652c']];
  for(const f of L.fields){if(f.w<16||f.h<16)continue;rect(f,(c,kd)=>{const a=f.w/2,d=f.h/2;if(kd){c.fillStyle='#006000';c.fillRect(-a,-d,a*2,d*2);return}const[A,B]=dry?['#a98a55','#8a6d40']:CROP[f.k%5];c.fillStyle=A;c.globalAlpha=.86;c.fillRect(-a,-d,a*2,d*2);c.globalAlpha=.75;c.strokeStyle=B;c.lineWidth=2.1;c.beginPath();const across=(f.x*7|0)%2;for(let k=across?-d+2:-a+2;k<(across?d:a);k+=4.6){if(across){c.moveTo(-a+1,k);c.lineTo(a-1,k)}else{c.moveTo(k,-d+1);c.lineTo(k,d-1)}}c.stroke();c.globalAlpha=.35;c.strokeStyle='#4a3a22';c.lineWidth=2.4;const u=across?0:r.r(-a*.5,a*.5);c.beginPath();if(across){c.moveTo(-a,d*.3);c.lineTo(a,d*.3);c.moveTo(-a,d*.3+6);c.lineTo(a,d*.3+6)}else{c.moveTo(u,-d);c.lineTo(u,d);c.moveTo(u+6,-d);c.lineTo(u+6,d)}c.stroke();c.globalAlpha=1})}
  /* trodden ground around houses and strongpoints */
  for(const q2 of b.houses){smudge(q2[0],q2[1],q2[2]*1.35,q2.st==='block'?'#57524a':dirt,q2.st==='block'?.8:.62)}for(const s of b.sites||[])smudge(s.x,s.y,54,dirt,.8);for(const s of b.posts||[])smudge(s.x,s.y,48,dirt,.75);if(b.core)smudge(b.core.x,b.core.y,b.core.fort?112:74,dirt,.8);for(const s of b.hq||[])smudge(s.x,s.y,66,dirt,.85);for(const s of L.clear||[])smudge(s[0],s[1],s[2]*1.1,dirt,.5);
  if(L.wet){/* a worn line along the water */}
  /* rails first, then dirt, then paved roads on top */
  const ord={rail:0,dirt:1,trail:1,taxi:2,road:3,runway:4},R=L.roads.slice().sort((a,c)=>(ord[a.k]||0)-(ord[c.k]||0));
  for(const q2 of R){const P=q2.long,w2=q2.w;
    if(q2.k==='rail'){run(g,P,15,'#6e6558');run(z,P,15,'#00d000');run(g,P,11,'#7c7265');run(g,P,8.6,'#4a3b2c',[1.7,3.1]);for(const s of[-2.2,2.2]){run(g,off(P,s),1.15,'#2c2622');run(g,off(P,s-.2),.6,'#a9a49a')}}
    else if(q2.k==='dirt'||q2.k==='trail'){run(g,P,w2+7,D.rgba(dirt,.30));run(g,P,w2+2,D.rgba(dirt,.62));run(g,P,w2-3,D.mix(dirt,'#ffffff',.07));run(z,P,w2,'#00c000');for(const s of[-w2*.24,w2*.24]){run(g,off(P,s),3,D.rgba(D.mix(dirt,'#000000',.42),.55));run(g,off(P,s+.8),1,D.rgba(D.mix(dirt,'#000000',.6),.35))}run(g,P,2.4,D.rgba(D.mix(dirt,dry?'#cbb07c':'#66723a',.6),.4),[9,13])}
    else if(q2.k==='runway'){run(g,P,w2+5,'#6b6a62');run(g,P,w2,'#54565a');run(z,P,w2+2,'#ff0000');for(const s of[-w2/2+2.4,w2/2-2.4])run(g,off(P,s),1.4,'#d9d7cc');run(g,P,1.9,'#dedccf',[17,15])}
    else if(q2.k==='taxi'){run(g,P,w2+3,'#75736a');run(g,P,w2,'#65655f');run(z,P,w2,'#ff0000');run(g,P,1.2,'#c9a63a')}
    else{const a=dry?'#5b564e':'#494a4c';run(g,P,w2+8,D.rgba(dirt,.42));run(g,P,w2+3,dry?'#8d7a5e':'#6d675b');run(g,P,w2,a);run(z,P,w2+1,'#ff0000');for(const s of[-w2*.25,w2*.25])run(g,off(P,s),w2*.17,'rgba(20,20,22,.22)');if(w2>=18){for(const s of[-w2/2+1.7,w2/2-1.7])run(g,off(P,s),.8,'rgba(214,210,196,.62)');run(g,P,1,'rgba(226,198,112,.85)',[8,9])}}}
  /* runway numbers and stripes */
  for(const q2 of L.roads)if(q2.k==='runway'){const S={pts:q2.pts,L:0};for(const f of[.10,.55,.90]){const i=Math.floor((q2.pts.length-2)*f),a=q2.pts[i],c=q2.pts[i+1];g.save();g.translate(a[0],a[1]);g.rotate(Math.atan2(c[1]-a[1],c[0]-a[0]));g.fillStyle='rgba(226,224,212,.85)';if(f!==.55)for(let k=-4;k<=4;k++)if(k)g.fillRect(0,k*4.4-1.1,19,2.3);else;else for(let k=-3;k<=3;k+=2)g.fillRect(-9,k*4.6-2,13,3.6);g.restore()}}
  /* city lots: yards, courts and darker aprons break up the paving */
  if(L.k==='downtown'){g.globalCompositeOperation='destination-over';g.globalCompositeOperation='source-over'}
  /* crossings in the city */
  if(L.k==='downtown')for(const a of L.roads)for(const c of L.roads){if(a===c||a.w<c.w)continue;const p=a.pts.find(p=>c.pts.some(q2=>hyp(p[0]-q2[0],p[1]-q2[1])<7));if(!p||p[0]<0||p[0]>W)continue;g.fillStyle='rgba(214,210,198,.7)';for(const s of[-1,1])for(let k=-4;k<=4;k++){g.fillRect(p[0]+k*2.9-.9,p[1]+s*(c.w/2+4)-3,1.7,6);g.fillRect(p[0]+s*(a.w/2+4)-3,p[1]+k*2.3-.7,6,1.4)}}
  /* oil, tyre marks and patches */
  for(let i=0;i<46;i++){const q2=r.pick(L.roads);if(!q2||q2.k==='rail')continue;const p=r.pick(q2.pts);smudge(p[0]+r.r(-8,8),p[1]+r.r(-8,8),r.r(4,11),'#26221e',r.r(.12,.34))}
  for(const e of b.terra.trenches||[]){run(g,[[e[0],e[1]],[e[2],e[3]]],24,D.rgba('#6d563a',.65));run(g,[[e[0],e[1]],[e[2],e[3]]],11,'#2e2418')}
  /* bridges stand clear of the paint */
  g.globalCompositeOperation='destination-out';for(const s of L.bridges||[]){if(L.k==='timber'||L.brook)break;g.save();g.translate(s.x,s.y);g.rotate(s.a);g.fillRect(-s.l/2,-20,s.l,40);g.restore()}
  return{pc,kc}};
/* ---------- everything that stands on it ---------- */
const HS=1.28,TINT={plains:[128,138,104],farm:[138,142,100],forest:[104,124,96],hills:[136,134,98],mount:[108,124,104],desert:[150,146,104],tundra:[112,124,112],marsh:[112,130,92]};
L3.stock=function(b,S,at,low){
  const L=b.terra,t=L.tr,r=new D.Rng('stock'+b.c.seed),dry=t==='desert',cold=t==='tundra'||t==='mount',M=(k,f)=>G3.mesh(k,f),solid=new G3.Crowd(1),leaf=new G3.Crowd(1),grass=new G3.Crowd(1),rgb=(a,j=0)=>{const q=a.map(v=>C(v+j,0,255)|0);return(q[0]|q[1]<<8|q[2]<<16|255<<24)>>>0},base=TINT[t]||TINT.plains,out={solid,leaf,grass,trees:[],houses:[],lamps:[],flags:[],fires:[]};
  const slope=(x,z,R)=>Math.min(at(x-R,z),at(x+R,z),at(x,z-R),at(x,z+R),at(x,z)),nearRoad=(x,z,m)=>L.roads.some(q=>D.groundNear(q.long,x,z)<q.w/2+m);
  /* a tree: wood and leaves stand together, so a shell can take both */
  const kinds=dry?{palm:1,cactus:2.4,bush:2}:cold?{fir:5,pine:3,snag:.4}:t==='forest'?{oak:3,elm:2,birch:1.4,pine:2.6,fir:1.4}:t==='marsh'?{birch:2,oak:1,snag:1,bush:2.4}:t==='hills'?{oak:2,pine:2.4,birch:1,bush:1}:t==='farm'?{oak:3,elm:2.4,poplar:1.4,birch:1}:{oak:3,elm:2.4,birch:1.6,bush:.8},names=Object.keys(kinds);
  const plant=(k,x,z,s,j=0)=>{const q=K.T[k];if(!q)return;const y=at(x,z),a=r.r(0,TAU),ms=M('T'+k,q.s),ml=M('L'+k,q.l),c=rgb(base,j),e={x,z,k,s,a,y,ms,ml,i:solid.add(ms,x,y,z,a,r.r(-.04,.04),r.r(-.04,.04),s,c,0,0,r.f())};if(ml.n)e.l=leaf.add(ml,x,y,z,a,0,0,s,c,0,0,r.f());out.trees.push(e);return e};
  const wild=()=>r.weighted(names,k=>kinds[k]);
  const byHedge=(x,z)=>L.hedges.some(q=>D.groundNear([[q[0],q[1]],[q[2],q[3]]],x,z)<17);
  let nt=0;for(const[k,x,y,s,v]of b.deco){if(k==='t'){if(L.hedges.length&&byHedge(x,y)){if(r.chance(.05))plant(r.pick(['oak','elm']),x,y,r.r(.8,1),r.r(-12,12));continue}if(low&&nt++%2)continue;if(nearRoad(x,y,3))continue;plant(L.k==='downtown'?r.pick(['elm','birch']):L.k==='timber'&&!dry?r.weighted(['fir','pine','oak','birch'],k=>({fir:4,pine:4,oak:1,birch:1}[k])):wild(),x,y,s/10.5*r.r(.86,1.16),r.r(-16,16))}
    else if(k==='r'){if(L.rock.some(q=>D.groundOval(q,x,y)<1.25)||L.blocks.some(q=>hyp(q.x-x,q.y-y)<Math.max(q.w,q.h)*.75))continue;const c=(EARTH[t]||EARTH.plains)[3].map(v=>Math.sqrt(v)*255);solid.add(M('rock'+v,K.rock[v]),x,at(x,y)-1,y,r.r(0,TAU),r.r(-.1,.1),r.r(-.1,.1),s/8.6*r.r(.9,1.2),rgb(c),0,0,r.f())}
    else if(k==='m')leaf.add(M('Lreeds',K.T.reeds.l),x,Math.max(at(x,y),-2),y,r.r(0,TAU),0,0,s/8*r.r(.9,1.2),rgb([136,132,92]),0,0,r.f());
    else if(k==='b'&&!dry&&r.chance(.6))plant('bush',x,y,s/7,r.r(-10,10))}
  /* boulders under the cliffs */
  for(const q of L.rock)for(let i=0;i<(low?5:11);i++){const a=r.r(0,TAU),R=1.02+r.r(0,.10),x=q.x+Math.cos(a)*q.rx*R,z=q.y+Math.sin(a)*q.ry*R;if(nearRoad(x,z,5))continue;const c=(EARTH[t]||EARTH.plains)[3].map(v=>Math.sqrt(v)*255);solid.add(M('rock'+(i%3),K.rock[i%3]),x,at(x,z)-1,z,r.r(0,TAU),0,0,r.r(.35,1.05),rgb(c),0,0,r.f())}
  for(const q of L.hedges){const l=hyp(q[2]-q[0],q[3]-q[1]),a=Math.atan2(q[3]-q[1],q[2]-q[0]),n=Math.max(1,Math.round(l/19));for(let i=0;i<n;i++){const f=(i+.5)/n,x=D.lerp(q[0],q[2],f),z=D.lerp(q[1],q[3],f),e=L.wet(x,z)>-9?null:plant('hedge',x,z,1);if(e){/* turned along the line */solid.L.get(e.ms).n--;const lf=leaf.L.get(e.ml);lf.n--;const y=at(x,z),c=rgb(base,r.r(-12,6)),s=[l/n/20,r.r(.9,1.1),1];e.i=solid.add(e.ms,x,y,z,a,0,0,s,c,0,0,r.f());e.l=leaf.add(e.ml,x,y,z,a,0,0,s,c,0,0,r.f())}}}
  if(L.reeds)for(let i=0;i<220;i++){const x=r.r(-20,W+20),z=r.r(-40,H),w=L.wet(x,z);if(w>-11&&w<3&&!nearRoad(x,z,2))leaf.add(M('Lreeds',K.T.reeds.l),x,-2.4,z,r.r(0,TAU),0,0,r.r(.8,1.3),rgb([138,134,90]),0,0,r.f())}
  /* reeds round the ponds, stones in the fords, firs on the lower slopes */
  if(!dry&&t!=='tundra')for(const q of L.water)if(q.pond)for(let i=0;i<(low?7:t==='mount'?8:20);i++){const a=r.r(0,TAU),x=q.x+Math.cos(a)*q.rx*r.r(.9,1.12),z=q.y+Math.sin(a)*q.ry*r.r(.9,1.12),w=L.wet(x,z);if(w>-9&&w<4&&!nearRoad(x,z,2))leaf.add(M('Lreeds',K.T.reeds.l),x,Math.max(at(x,z),-2.4),z,r.r(0,TAU),0,0,r.r(.7,1.2),rgb([138,134,90]),0,0,r.f())}
  for(const f of L.fords||[])for(let i=0;i<(low?5:11);i++){const a=r.r(0,TAU),d=f.r*r.r(.35,1.15),x=f.x+Math.cos(a)*d,z=f.y+Math.sin(a)*d,v=i%3;solid.add(M('rock'+v,K.rock[v]),x,at(x,z)-.6,z,r.r(0,TAU),0,0,r.r(.14,.34),rgb((EARTH[t]||EARTH.plains)[3].map(v2=>Math.sqrt(v2)*255)),0,0,r.f())}
  for(const q of L.rock)if(q.p)for(let i=0;i<(low?8:Math.round(q.rx*.34));i++){const a=r.r(0,TAU),e=r.r(.70,1.02),x=q.x+Math.cos(a)*q.rx*e,z=q.y+Math.sin(a)*q.ry*e;if(x<-60||x>W+60||b.cell(x,z)!==7&&x>4&&x<W-4||nearRoad(x,z,7)||at(x,z)>30)continue;plant(r.chance(.72)?'fir':'pine',x,z,r.r(.55,.95),r.r(-12,12))}
  /* woods and houses beyond the edge */
  const NW=D.noise('edge'+b.c.seed),dens={forest:.62,hills:.3,plains:.2,farm:.17,mount:.36,tundra:.2,marsh:.3,desert:.05}[t]*(L.k==='downtown'||L.k==='yard'?.35:L.k==='timber'?1.4:1);
  for(let i=0;i<(low?240:L.k==='timber'?430:600);i++){const x=r.r(-190,710),z=r.r(-290,860);if(x>-14&&x<W+14&&z>-12&&z<H+30)continue;if(z>H&&x>-40&&x<W+40)continue;if(NW.n2(x*.012,z*.012)*.5+.5>dens+.26||L.wet(x,z)>-14||nearRoad(x,z,9))continue;plant(wild(),x,z,r.r(.8,1.25),r.r(-14,14))}
  if(L.k==='downtown'||L.k==='yard')for(let i=0;i<(low?30:70);i++){const x=X0+20+(i%11)*82+r.r(-4,4),z=-260+Math.floor(i/11)*78;if((x>-24&&x<W+24&&z>-26)||nearRoad(x,z,20))continue;const st=L.k==='downtown'?'block':r.pick(['box','fuel','box']),v=r.i(0,K.H[st].length-1),o=K.H[st][v];solid.add(M(st+v,o.f),x,at(x,z),z,r.pick([0,1.571]),0,0,st==='block'?[1.4,1.4,1.4]:1.2,rgb([200,200,200]),0,0,r.f())}
  else if(!L.sea&&['plains','farm','hills','desert'].includes(t))for(let i=0;i<14;i++){const x=r.chance(.5)?r.r(-150,-30):r.r(W+30,W+150),z=r.r(-220,620);if(nearRoad(x,z,14)||L.wet(x,z)>-20)continue;const st=dry?'adobe':t==='farm'&&r.chance(.4)?'barn':'home',v=r.i(0,K.H[st].length-1);solid.add(M(st+v,K.H[st][v].f),x,at(x,z),z,r.r(0,TAU),0,0,HS,rgb([200,200,200]),0,0,r.f())}
  /* the houses that can be fought over */
  b.houses.forEach((h,i)=>{const st=K.H[h.st]?h.st:dry?'adobe':cold?'cabin':'home',L2=K.H[st];let v=(h[4]+i)%L2.length;if(st==='block'){const f=C(h.tall||1,1,4);v=(f-1)*4+(h[4]%4)}const o=L2[v],big=st==='block',k=big||st==='plane'||st==='tower'||st==='fuel'||st==='box'||st==='bunker'?1:HS,sx=big?h[2]/o.w*1.26:k*(st==='fuel'?.94:C(h[2]/o.w,.86,1.16)),sz=big?h[3]/o.d*1.26:k*(st==='fuel'?.94:C(h[3]/o.d,.86,1.16)),n=st==='box'?1+C(h.tall|0,0,2):1,y=slope(h[0],h[1],7),m=M(st+v,o.f),e={h,x:h[0],z:h[1],y,a:h[5]||0,st,m,s:[sx,big?1.3:k===HS?HS:1,sz],top:(o.top||0)*(big?1.3:k===HS?HS:1),tall:o.h*(big?1.3:k===HS?HS:1)*n,R:Math.max(h[2],h[3])*.62*(big?1:1.15),idx:[],n};
    for(let q=0;q<n;q++)e.idx.push(solid.add(q?M(st+(v+q)%L2.length,L2[(v+q)%L2.length].f):m,h[0]+(q?r.r(-.6,.6):0),y+q*9,h[1],e.a+(q?r.r(-.04,.04):0),0,0,e.s,rgb([200,200,200]),0,0,r.f()));e.ms=[...Array(n)].map((_,q)=>q?M(st+(v+q)%L2.length,L2[(v+q)%L2.length].f):m);if(n>1)e.top=9*n;out.houses.push(e);if(!['plane','box','fuel','silo','ruin'].includes(st))out.lamps.push([h[0],h[1],big?46:32,.5])});
  /* big sheds and trains */
  for(const q of L.blocks){const o=K.B[q.k];if(!o)continue;const c=[[168,92,70],[88,116,132],[120,126,96],[176,150,92]][(q.v??r.i(0,3))%4];solid.add(M('B'+q.k,o.f),q.x,at(q.x,q.y),q.y,q.a,0,0,[q.w/o.w,1,q.h/o.d],rgb(q.k==='wagon'?c:[210,210,206]),0,0,r.f());if(q.k==='wagon'||q.k==='ware'||q.k==='hangar')out.lamps.push([q.x,q.y,40,.35])}
  const CAR=[[190,60,48],[60,92,150],[206,204,196],[52,56,60],[196,160,60],[90,120,90]];
  for(const[k,x,z,a,s]of L.props){const y=at(x,z);if(k==='palm'){plant('palm',x,z,1.1*s);continue}if(k==='crater'){(out.craters=out.craters||[]).push([x,z,15*s]);continue}if(k==='snag'){plant('snag',x,z,s);continue}const nm={drums:'drums',crate:'crate',barrier:'barrier',pallet:'pallet',car:'car',hay:'hay',logs:'logs',stump:'stump',hog:'hog',wire:'wire',lander:'lander',pier:'pier',statue:'statue'}[k];if(!nm)continue;const wt=L.wet(x,z);if(wt>-3&&!['lander','pier','hog'].includes(k))continue;if(['drums','crate','pallet','stump','hay','logs'].includes(k)&&nearRoad(x,z,4))continue;solid.add(M('P'+nm,K.P[nm]),x,k==='lander'||k==='pier'?-2.6:y,z,a,0,0,(k==='hog'?.95:k==='wire'?1:1.05)*s,k==='car'?rgb(r.pick(CAR)):rgb([200,200,200]),0,0,r.f())}
  if(L.k==='bocage'||t==='farm')for(const f of L.fields)if(r.chance(.35))solid.add(M('Phay',K.P.hay),f.x+r.r(-20,20),at(f.x,f.y),f.y+r.r(-16,16),r.r(0,3),0,0,1.1,rgb([200,200,200]));
  /* bridges */
  for(const s of S.spans){const wood=L.k==='timber'||L.k==='delta'||L.brook,m=wood?M('Pplank',K.P.plank):M('Pbridge',K.P.bridge),y=Math.max(at(s.x-s.c*(s.l/2+7),s.y-s.s*(s.l/2+7)),at(s.x+s.c*(s.l/2+7),s.y+s.s*(s.l/2+7)),.2);s.top=y+.6;solid.add(m,s.x,y,s.y,s.a,0,0,[(s.l+12)/100,1,1],rgb([200,200,200]))}
  /* objectives */
  if(b.core){const{x,y:z}=b.core,y=at(x,z);if(b.core.fort){solid.add(M('keep',K.keep),x,y,z,.39,0,0,1,rgb([200,200,200]));for(let i=0;i<6;i++){const a=-Math.PI/2+i/6*TAU+TAU/12,px=x+Math.cos(a)*80,pz=z+Math.sin(a)*80;solid.add(M('bunker0',K.H.bunker[0].f),px,at(px,pz)-1,pz,a,0,0,.86,rgb([200,200,200]))}for(let i=0;i<30;i++){const a=i/30*TAU,u=Math.abs((((a+Math.PI/2)/(TAU/6))%1+1)%1-.5)*2,R=D.lerp(64,88,u*u*.55+u*.45);if(u>.88)continue;const px=x+Math.cos(a)*R,pz=z+Math.sin(a)*R;solid.add(M('Pbags',K.P.bags),px,at(px,pz)-.4,pz,a+1.571,0,0,1.1,rgb([200,200,200]))}out.flags.push({x:x-7,z:z+5,y:y+19,s:0,k:1.1});out.lamps.push([x,z,150,.6])}
    else{solid.add(M('hall',K.hall),x,y,z,Math.PI,0,0,1,rgb([200,200,200]));out.flags.push({x,z:z+1,y:y+38,s:0,k:.95});for(const q of[-1,1]){plant('elm',x+q*34,z-16,.8);plant('elm',x+q*36,z+8,.75)}out.lamps.push([x,z,140,.8])}}
  if(b.hq)b.hq.forEach((h,s)=>{const y=at(h.x,h.y);out.team=out.team||[];out.team.push([M('post',K.post),h.x,y,h.y,s?Math.PI/2+1.571:-Math.PI/2+1.571,s]);out.flags.push({x:h.x,z:h.y,y,s,k:1.25,pole:1});out.lamps.push([h.x,h.y,96,.7])});
  if(b.posts&&b.ty!=='skir'||b.posts)b.posts.forEach((p,i)=>{const y=at(p.x,p.y);solid.add(M('Pnest',K.P.nest),p.x,y,p.y,b.ty==='conq'?Math.PI/2:0,0,0,1.1,rgb([200,200,200]));out.flags.push({x:p.x,z:p.y,y,post:i,k:1.25,pole:1});out.lamps.push([p.x,p.y,80,.45])});
  for(const[i,s]of(b.sites||[]).entries()){const y=at(s.x,s.y),m={depot:'dump',radio:'mast',aid:'tent',guns:'pit'}[s.k],o=s.post===undefined?[0,-3]:[-26,-22];let X=s.x+o[0],Z=s.y+o[1];if(L.wet(X,Z)>-16||nearRoad(X,Z,6)){/* the nearest dry corner */let m=1e9;for(let a=0;a<20;a++)for(const R2 of[24,34,44,56]){const x=s.x+Math.cos(a/20*TAU)*R2,z=s.y+Math.sin(a/20*TAU)*R2,k2=R2*.2+(L.wet(x,z)>-15?60:0)+(nearRoad(x,z,8)?30:0)+([4,7].includes(b.cell(x,z))?24:0)+(x<20||x>W-20?50:0);if(k2<m){m=k2;X=x;Z=z}}}const Y=at(X,Z);if(s.k==='guns'){for(const q of[-1,1]){solid.add(M('Ppit',K.P.pit),X+q*16,at(X+q*16,Z),Z,-Math.PI/2,0,0,1,rgb([200,200,200]));(out.guns=out.guns||[]).push({x:X+q*16,z:Z,site:i})}}else solid.add(M('P'+m,K.P[m]),X,Y,Z,r.r(-.3,.3),0,0,s.k==='radio'?.92:1.05,rgb([200,200,200]));if(s.post===undefined)out.flags.push({x:s.x+(s.k==='guns'?0:24),z:s.y+12,y:at(s.x+(s.k==='guns'?0:24),s.y+12),site:i,k:1.05,pole:1});out.lamps.push([s.x,s.y,70,.55]);if(s.k==='radio')out.mast=[X,Y+58*.92,Z]}
  if(b.ty==='conv'){const p=D.along(b.lanes[0],34);solid.add(M('Pgate',K.P.gate),p[0],at(p[0],p[1]),p[1],p[2],0,0,1.1,rgb([200,200,200]));out.flags.push({x:p[0]-26,z:p[1],y:at(p[0]-26,p[1]),s:0,k:1.1,pole:1})}
  /* tufts, only looked at up close */
  if(!low&&!dry&&t!=='tundra'&&b.sky!=='snow'&&L.k!=='downtown'&&L.k!=='yard'){const mg=M('Lgrass',K.T.grass.l);for(let i=0;i<5200;i++){const x=r.r(-10,W+10),z=r.r(-10,H+10),v=b.cell(x,z);if(v===3||v===7||v===4||v===5||L.wet(x,z)>-9||nearRoad(x,z,2)||L.fields.some(f=>Math.abs(f.x-x)<f.w/2&&Math.abs(f.y-z)<f.h/2))continue;grass.add(mg,x,at(x,z),z,r.r(0,TAU),0,0,r.r(.55,1.15),rgb(base,r.r(-20,18)),0,0,r.f())}}
  return out};
L3.EARTH=EARTH;
})(globalThis.D=globalThis.D||{});
