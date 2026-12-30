/* Solid terrain and settlement meshes. Independent of the engine random stream.
   Each vertex stores world x,y,height, lit RGB, and a ground texture weight. */
(function(D){
'use strict';
const tau=Math.PI*2,C=D.clamp,WHITE=0xfff7de,TEAL=0x369eaa,GOLD=0xffbe45;
const mix=(a,b,k)=>{
  const w=(n)=>Math.round(D.lerp(a>>n&255,b>>n&255,k));
  return (w(16)<<16)+(w(8)<<8)+w(0);
};
class Mesh{
  constructor(c){this.c=c;this.data=[];this.shadows=[]}
  face(a,b,c,color,texture=0,light=1){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],
          vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    const mag=Math.sqrt(x*x+y*y+z*z);
    if(mag<1e-7)return;
    if(z<0){x=-x;y=-y;z=-z}
    // A warm key from the north-west and a cool skylight on the far face.
    const dot=(-.59*x-.39*y+.71*z)/mag;
    const s=(.64+.53*dot+.08*z/mag)*light,blue=(1-C(s,0,1))*.13;
    const r=(color>>16)*s/255,g=((color>>8)&255)*(s+blue*.55)/255,bv=(color&255)*(s+blue)/255;
    for(const p of [a,b,c])this.data.push(p[0],p[1],p[2],r,g,bv,texture);
  }
  band(lo,hi,color){
    for(let i=0;i<lo.length;i++){
      const j=(i+1)%lo.length;
      this.face(lo[i],lo[j],hi[j],color);this.face(lo[i],hi[j],hi[i],color);
    }
  }
  roof(p,color){for(let i=2;i<p.length;i++)this.face(p[0],p[i-1],p[i],color)}
  box(x,y,z,w,d,h,col,top=WHITE,taper=1){
    const ring=(z,k)=>[[x-w*k,y-d*k,z],[x+w*k,y-d*k,z],[x+w*k,y+d*k,z],[x-w*k,y+d*k,z]];
    const lo=ring(z,1),hi=ring(z+h,taper);
    this.band(lo,hi,col);this.roof(hi,top);
  }
  round(x,y,z,profile,col,n=10){
    const ring=(r,h)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*tau/n),y+r*Math.sin(i*tau/n),z+h]);
    let prev=ring(...profile[0]);
    for(let i=1;i<profile.length;i++){
      const next=ring(...profile[i]);this.band(prev,next,col);prev=next;
    }
    this.roof(prev,col);
  }
  shadow(x,y,w,d,h){this.shadows.push([x,y,w,d,h])}
  finish(){this.data=new Float32Array(this.data);return this}
}
// Borders, waterways and city footprints share zero elevation. Between them the ground rises by the biome, elevation
// and seeded relief of the cell. Mountains and hills are shaded per corner from their own height function, so a range
// reads as one body of rock and snow, not as facets.
const SUN=[-.59,-.39,.71];
function terrain(c,noise,lake){
  const m=new Mesh(c),mt=c.terr==='mount',hill=c.terr==='hills',rough=mt||hill;
  const r=new D.Rng('range'+c.id),tops=[];
  if(rough){
    // Summits stand in a ring around the town, spread out so that each one has its own flanks.
    const n=mt?6:7,a0=r.r(0,tau);
    for(let i=0;i<n;i++){
      let best=null,m2=-1;
      for(let k=0;k<7;k++){
        const a=a0+(i+r.r(-.32,.32))*tau/n,d=r.r(mt?20:19,mt?33:36),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;
        if(!D.inPoly(c.poly,x,y))continue;
        let g=1e9;for(const p of c.poly)g=Math.min(g,Math.hypot(p[0]-x,p[1]-y));
        if(g>m2){m2=g;best=[x,y]}
      }
      if(best)tops.push({x:best[0],y:best[1],R:C(m2*(mt?1.5:1.7),mt?11:12,mt?24:25),h:r.r(.74,1.06)});
    }
  }
  const high=mt?25+7*c.el:hill?8.5+4*c.el:1.7+2*c.el,snow=mt?high*C(.50+(c.temp-.35)*.42,.30,.80):1e9;
  const edge=(x,y)=>{// how far inside the cell, 0 at the border. The border's points lie close enough together to stand for its lines
    let g=1e9;for(const p of c.poly){const dx=p[0]-x,dy=p[1]-y,d=dx*dx+dy*dy;if(d<g)g=d}
    return Math.sqrt(g);
  };
  const wet=(x,y)=>lake?C((Math.hypot((x-lake.x)/lake.rx,(y-lake.y)/lake.ry)-1.15)*2.2,0,1):1;
  const height=(x,y,rim)=>{
    if(!rough){
      const n=noise.n2(x*.052,y*.052),ridge=1-Math.abs(noise.n2(x*.034+3,y*.034));
      return high*C(.13+ridge*.4+n*.21,0,1.13)*rim*wet(x,y);
    }
    let v=0,w=0;
    for(const p of tops){
      const d=Math.hypot(p.x-x,p.y-y)/p.R;if(d>=1)continue;
      const k=mt?Math.pow(1-d,1.12):(1-d*d)**2;v=Math.max(v,k*p.h);w+=k*k;
    }
    if(mt){// gullies cut the flanks and leave ridges standing
      const g=Math.abs(noise.n2(x*.115+9,y*.115)),g2=Math.abs(noise.n2(x*.25,y*.25+4));
      v=Math.min(1.1,v+w*.10)*(1.10-.36*g-.17*g2)+.05*(1-g);
    }else v=v*(.92+.16*noise.n2(x*.07,y*.07));
    return Math.max(0,high*v*rim*wet(x,y));
  };
  m.height=(x,y)=>rough?0:height(x,y,C((Math.hypot(x-c.x,y-c.y)-13)*.15,0,1));
  const rimAt=(x,y,e)=>C((Math.hypot(x-c.x,y-c.y)-12.5)/(rough?6:7),0,1)*C(e/(rough?7:9),0,1);
  if(!rough){
    const fs=[.34,.68,1],cols=c.poly.map(p=>fs.map(f=>{
      const x=D.lerp(c.x,p[0],f),y=D.lerp(c.y,p[1],f);
      return [x,y,f===1||f<.36?0:height(x,y,C((Math.hypot(x-c.x,y-c.y)-13)*.15,0,1))];
    })),center=[c.x,c.y,0];
    for(let i=0;i<cols.length;i++){
      const a=cols[i],b=cols[(i+1)%cols.length];m.face(center,a[0],b[0],0xffffff,1,.924);
      for(let k=1;k<fs.length;k++){m.face(a[k-1],a[k],b[k],0xffffff,1,.924);m.face(a[k-1],b[k],b[k-1],0xffffff,1,.924)}
    }
    return m.finish();
  }
  // Even spokes inside, the true border outside. The last strip joins the two.
  const P=c.poly,N=P.length,S=mt?52:38,K=mt?12:9,rays=[],ang=P.map(p=>Math.atan2(p[1]-c.y,p[0]-c.x));
  const reach=a=>{// distance to the border along a direction
    const dx=Math.cos(a),dy=Math.sin(a);let t=1e9;
    for(let i=0,j=N-1;i<N;j=i++){
      const ax=P[j][0]-c.x,ay=P[j][1]-c.y,ex=P[i][0]-P[j][0],ey=P[i][1]-P[j][1],q=dx*ey-dy*ex;if(Math.abs(q)<1e-9)continue;
      const u=(ax*ey-ay*ex)/q,v=(ax*dy-ay*dx)/q;if(u>0&&v>=0&&v<=1)t=Math.min(t,u);
    }return t>1e8?30:t;
  };
  const vert=(x,y,z,E=edge(x,y))=>{// light and color of one corner
    const e=.9,q=(u,v)=>height(u,v,rimAt(u,v,E));
    let nx=q(x-e,y)-q(x+e,y),ny=q(x,y-e)-q(x,y+e),nz=2*e;const mag=Math.hypot(nx,ny,nz);nx/=mag;ny/=mag;nz/=mag;
    const dot=SUN[0]*nx+SUN[1]*ny+SUN[2]*nz,s=.60+.62*dot+.06*nz,blue=(1-C(s,0,1))*.15,n=noise.n2(x*.19+5,y*.19);
    let R=1,G=1,B=1,tex=1;
    if(mt){
      const rock=C((z-2.2)*.2,0,.93)*C(1.25-nz*.42,0,1),n2=noise.n2(x*.55,y*.55+8),strata=.95+.09*Math.sin(z*.9+n*3)+.09*n2,ice=C((z-snow+n*5+n2*2.2)*.42,0,1)*C((nz-.10)*3.2,.30,1);
      const f=[.70*strata+n*.03,.66*strata+n*.025,.615*strata];
      R=D.lerp(1,f[0],rock);G=D.lerp(1,f[1],rock);B=D.lerp(1,f[2],rock);tex=1-rock;
      R=D.lerp(R,.97,ice);G=D.lerp(G,1,ice);B=D.lerp(B,1.05,ice);tex*=1-ice;
    }else{// grass that dries out toward the top
      const t=C(z/high,0,1);R=1+.16*t;G=1+.09*t;B=1-.13*t;tex=1-.12*t;
    }
    return [x,y,z,R*s,G*(s+blue*.5),B*(s+blue),tex];
  };
  const add=(a,b,d)=>m.data.push(...a,...b,...d);
  for(let i=0;i<S;i++){
    const a=-Math.PI+(i+.5)*tau/S,L=reach(a),ray=[];
    for(let k=0;k<K;k++){
      const f=D.lerp(11/L,.965,Math.pow(k/(K-1),.92)),x=c.x+Math.cos(a)*L*f,y=c.y+Math.sin(a)*L*f;
      const E=edge(x,y);ray.push(vert(x,y,k?height(x,y,rimAt(x,y,E)):0,E));
    }
    rays.push({a,ray});
  }
  const hub=vert(c.x,c.y,0);
  for(let i=0;i<S;i++){
    const A=rays[i].ray,B=rays[(i+1)%S].ray;add(hub,A[0],B[0]);
    for(let k=1;k<K;k++){add(A[k-1],A[k],B[k]);add(A[k-1],B[k],B[k-1])}
  }
  // Walk the border and the outer ring together, always taking the shorter step.
  const rim=P.map(p=>vert(p[0],p[1],0,0)),order=[...ang.keys()].sort((x,y)=>ang[x]-ang[y]),outer=rays.map(q=>q.ray[K-1]);
  let u=0,v=0;const turn=(k,L,n)=>L(k%n)+Math.floor(k/n)*tau,ao=k=>turn(k,i=>rays[i].a,S),ap=k=>turn(k,i=>ang[order[i]],N);
  while(u<S||v<N){
    if(v>=N||u<S&&ao(u+1)<ap(v+1)){add(outer[u%S],outer[(u+1)%S],rim[order[v%N]]);u++}
    else{add(rim[order[v%N]],rim[order[(v+1)%N]],outer[u%S]);v++}
  }
  // Long soft shadows on the plate, away from the light.
  m.tops=tops.map(p=>({...p,h:p.h*high}));
  return m.finish();
}
function trees(c,rng,lake){
  const m=new Mesh(c),forest=c.terr==='forest';
  if(forest||['marsh','plains','farm','tundra','hills'].includes(c.terr)){
    for(const p of c.dec){
      const n=forest?6:c.terr==='tundra'?1:2;
      for(let i=0;i<n;i++){
        const x=p.x+rng.r(-6,6),y=p.y+rng.r(-6,6);
        if(Math.hypot(x-c.x,y-c.y)<16||!D.inPoly(c.poly,x,y)||lake&&Math.hypot((x-lake.x)/lake.rx,(y-lake.y)/lake.ry)<1.3)continue;
        const h=rng.r(5,10)*p.s,w=h*.27;
        const color=rng.pick([0x274a33,0x35593a,0x466a3f,0x5c7a48,0x2f5040]);
        m.round(x,y,0,[[w,.1],[w*.86,h*.45],[0,h]],color,5);
        m.shadow(x,y,w,w*.75,h*.62);
      }
    }
  }
  return m.finish();
}
// Civic buildings follow the same style numbers as landmarkview.js. Preserve
// their location through annexation. A funded rebuild changes when it reopens.
function monument(m,x,y,b){
  const faith=b.kind==='temple',s=b.style,roof=faith?0x5ce0d3:GOLD;
  const stone=b.level?0xb19983:WHITE,wall=b.level?0x725049:faith?0x307e8e:0x355777;
  const box=(a,v,z,w,d,h,col=stone,top=roof,k)=>m.box(x+a,y+v,z,w,d,h,col,top,k);
  const tower=(a,v,h,w=1.45)=>{box(a,v,1,w,w,h,wall);box(a,v,1+h,w+.24,w+.24,.8,roof);box(a,v,1.8+h,w,w,3,roof,WHITE,.08)};
  const dome=(z,r)=>m.round(x,y,z,[[r,0],[r,.8],[r*.9,r*.6],[r*.55,r],[0,r*1.24]],roof,12);
  m.shadow(x,y,6,4,b.level===2?3:12);
  box(0,0,0,6.5,4.8,.85,0x738189,stone);
  if(b.level===2){
    for(let i=0;i<9;i++)box((i%3-1)*3,Math.floor(i/3)*2-2,.85,1.3,1,1+(i*7%4),0x644942,0x9d7560,.5);
    return;
  }
  if(b.level===1){
    box(-2,0,1,3.7,3.4,6,wall,0x9c6541);tower(-4,0,8);
    for(let i=0;i<4;i++)box(i+1,0,.8,.5,2,5-i,0x845342,0xe29047);
    return;
  }
  box(0,0,.85,5.9,4,.65,stone,stone);
  if(faith){
    if(s===0){for(let k=0;k<3;k++){box(0,0,1.5+k*4,4-k,3-k*.6,3);box(0,0,4.5+k*4,6-k,4-k*.75,2.2,roof,roof,.48)}}
    if(s===1){box(0,0,1.5,4,3,6);tower(-4,2,10);tower(4,2,10);box(0,0,7.5,3,3,6,roof,roof,.1)}
    if(s===2){for(const a of [-4,4])box(a,0,1.5,1,1,9,wall);box(0,0,8,6,2,1,stone);box(0,0,11,7,3,1.8,roof,roof,.72)}
    if(s===3){box(0,0,1.5,4,3,5);dome(6.5,4);tower(4,2,7,.9);tower(-4,2,7,.9)}
  }else switch(s){
    case 1:case 15:
      for(const a of [-3.7,3.7])box(a,0,1.5,2,3,s===1?15+a*.35:15,wall,roof,s===1?.73:1);
      for(const z of s===1?[6,11]:[8])box(0,0,z,3,1.4,1.3);break;
    case 3:case 8:case 17:
      for(const a of [-4,4])tower(a,0,s===17?11:6);
      box(0,0,1.5,2.7,2.7,s===3?20:14,roof,WHITE,s===8?.6:.04);break;
    case 4:case 11:
      box(0,0,1.5,4,3,6);for(const a of [-4,4])for(const v of [-2,2])tower(a,v,s===4?10:7,1.6);
      box(0,0,7,3,2,4,s===4?roof:wall,roof,s===4?.15:1);break;
    case 6:case 9:
      for(const a of [-4,4])box(a,0,1.5,1.7,2.7,9);
      box(0,0,10,5.7,2.7,2.6);box(0,0,12.6,5.7,2.7,3,roof,WHITE,s===6?.67:.1);
      if(s===9)box(0,0,1.5,1.2,1.2,6,roof,WHITE,.05);break;
    case 7:case 19:case 5:
      for(let i=0;i<3;i++)box(0,0,1.5+i*2.8,6-i*1.45,4-i,2.8,i===1?wall:stone);
      if(s===7)for(const a of [-2,0,2])box(a,0,10,.9,1,3,roof,WHITE,.08);
      if(s===5)dome(10,2);break;
    case 12:case 14:case 16:
      box(0,0,1.5,5,3,5,wall);box(0,0,6.5,6,3.7,1);
      if(s===16)dome(7.5,3.8);
      else{box(0,0,7.5,2.5,2.5,5);box(0,0,12.5,3,3,4,roof,WHITE,s===12?.65:.06)}
      if(s===12)tower(-4,0,9);break;
    default:
      box(0,0,1.5,5,2.85,6,wall);
      for(const a of [-4.8,-2.4,0,2.4,4.8])for(const v of [-3.2,3.2])box(a,v,1.5,.52,.48,6,stone,stone);
      box(0,0,7.5,6.1,4,.9);
      if(s===0||s===18)dome(8.4,s===0?3.6:4.4);
      else box(0,0,8.4,6,4,s===10?6:3.5,roof,WHITE,s===13?.8:.07);
      if(s===18||s===10)box(0,0,12,.38,.38,5,roof);
  }
}
function city(c,x,capital,rng,base,radar){
  const m=new Mesh(c),sites=D.sites(x);
  const count=C(4+Math.ceil(x.pop*1.8)+Math.floor(x.inf*.7)+(capital?5:0),5,24);
  const loc=[];
  // A small rectilinear street grid with a clear central civic square.
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const a=i*4.4,b=j*4.35;
    if(i*i+j*j>11||sites.length&&Math.abs(a)<8&&Math.abs(b)<6||sites.length===2&&Math.abs(b)<6)continue;
    if(!D.inPoly(c.poly,c.x+a,c.y+b))continue;
    loc.push([a,b,i*i+j*j+rng.r(-2,4)]);
  }
  loc.sort((a,b)=>a[2]-b[2]);
  for(const [a,b] of loc.slice(0,count)){
    const X=c.x+a,Y=c.y+b,w=rng.r(1.05,1.75),d=rng.r(1.15,1.8);
    const scale=capital?1.34:1,damage=C(Math.floor(x.dev*10)/10,0,.95);
    let h=(2.3+rng.r(.2,1)*(3+Math.min(7,Math.ceil(x.pop*1.8)/1.8)+Math.floor(x.inf*.7)*.93))*scale;
    if(sites.length&&b>2)h*=.48;
    if(damage>.12)h*=1-damage;
    const glass=h>7,col=damage>.4?0x84675f:glass?rng.pick([0x427599,0x88b8cc,0x5286a2]):rng.pick([0xdcc4a2,0xe4dfce,0x91a6ad,0xc4cacf]);
    m.shadow(X,Y,w,d,h);

    if (capital && a*a+b*b<90 && glass && damage<=.12 && h>9) {
      D.fieldMesh(m,'tower',col,0x254058,X,Y,0,w,d,h);
      continue;
    }
    m.box(X,Y,0,w,d,h,col,glass?0xc3e4ec:rng.pick([0xda744d,0xccc5ad,0xf5edd9]));
    if(glass){
      m.box(X,Y,h,w*.69,d*.64,h*.14,col,WHITE);
      for(let z=3;z<h-1;z+=3)m.box(X,Y,z,w+.04,d+.04,.28,0xd1ecfa,0xd1ecfa);
    }
  }
  if(x.fac>=1){
    m.box(c.x+11,c.y-5,0,3.1,1.8,3.4,0x797577,0xc8d2d2);
    for(const a of [10,12]){m.box(c.x+a,c.y-5,3,.58,.58,4,0x994832);m.box(c.x+a,c.y-5,7,.6,.6,.6,WHITE)}
  }
  if(x.fort>=1){
    m.box(c.x-11,c.y+5,0,3,2,2.2,0x52615c,0x788a82);
    for(const a of [-13,-9])m.box(c.x+a,c.y+5,2,.85,1,1.4,0x536363,0xa8b8a0);
  }
  if(capital||x.inf>=4){
    // Twin glass towers with a raised transit concourse.
    for(const a of [-4,4]){
      const h=a<0?8:12;
      m.box(c.x+a,c.y+9,0,2.8,2.5,h,0x356582,0xa5e2ed);
      for(let z=2;z<h;z+=2)m.box(c.x+a,c.y+9,z,2.9,2.6,.22,0x87cddd,WHITE);
      m.box(c.x+a,c.y+9,h,.32,.32,2,0xbfe9f1,WHITE)
    }
    m.box(c.x,c.y+9,5,6,1.6,1,0x568198,0xe1f9ff);
    m.box(c.x,c.y+5,0,1.6,9,.16,0x384851,0x788787)
  }
  if(base){
    m.box(c.x,c.y-8,0,2,16,.18,0x475466,0x657181);
    m.box(c.x,c.y-12,0,15,6,.4,0x384859,0x505d69);
    for(const a of [-5,-1,3])m.box(c.x+a,c.y-12,.4,3,4,2,0x495c58,0xa0b8aa);
    if(radar){
      m.box(c.x+6,c.y-12,.4,.7,.7,6,0x94adb4);
      m.box(c.x+6,c.y-12,6.4,4,1,2,0x29babc,0xb6ffff)
    }
  }
  sites.forEach((s,i)=>monument(m,c.x+(sites.length===2?(i?6.4:-6.4):0),c.y,s));
  return m.finish();
}
class Landscape{
  constructor(G){
    this.G=G;this.noise=D.noise('relief/'+G.seed);this.cells=[];
  }
  region(c,x,capital,S){
    let tile=this.cells[c.r];
    const rng=s=>new D.Rng('atlas/'+this.G.seed+'/'+c.id+'/'+s);
    if(!tile){const lake=D.lakeOf(this.G,c);this.cells[c.r]=tile={lake,land:terrain(c,this.noise,lake),trees:trees(c,rng('trees'),lake)}}
    const n=S?.N[x.owner],base=x.ctrl===x.owner&&n?.operations?.bases?.[x.id]&&x.owner===S.me?.n,radar=base&&n.commandGrid?.sites[x.id];
    const sig=[base,radar,Math.ceil(x.pop*1.8),Math.floor(x.inf*.7),x.fac>=1,x.fort>=1,Math.floor(x.dev*10),capital,
      x.seat?.style,x.seat?.level,x.temple?.style,x.temple?.level].join('/');
    if(sig!==tile.sig){tile.city=city(c,x,capital,rng('city'),base,radar);tile.sig=sig}
    const has=S?this.has?.[c.r]:null,own=has?has.join()+S.N[x.owner].col:'';
    if(own!==tile.own){tile.own=own;tile.base=has?D.baseMesh(this.G,c,has,tile.land,tile.lake,S.N[x.owner].col):null}
    return tile;
  }
}
D.Mesh=Mesh;D.Landscape=Landscape;
})(globalThis.D);
