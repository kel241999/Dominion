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
// Borders, waterways and city footprints share zero elevation. Raised ridgelines
// between them use the actual biome, elevation, and seeded relief of the cell.
function terrain(c,noise){
  const m=new Mesh(c),mt=c.terr==='mount',hill=c.terr==='hills',rough=mt||hill;
  const high=mt?25+9*c.el:hill?8+6*c.el:1.7+2*c.el;
  const peaks=c.dec.slice(0,mt?3:2);
  const at=(p,f)=>{
    const x=D.lerp(c.x,p[0],f),y=D.lerp(c.y,p[1],f);
    if(f>=1||f<.36)return [x,y,0];
    const n=noise.n2(x*.052,y*.052),ridge=1-Math.abs(noise.n2(x*.034+3,y*.034));
    let rise=0;
    for(const a of peaks)rise=Math.max(rise,1-Math.hypot(a.x-x,a.y-y)/21);
    const rim=C((Math.hypot(x-c.x,y-c.y)-13)*.15,0,1);
    const shape=rough?.025+ridge*.14+n*.15+rise*.99:.13+ridge*.4+n*.21+rise*.3;
    const h=high*Math.sin((f-.34)*4.76)*rim*C(shape,0,1.13);
    return [x,y,Math.max(0,h)];
  };
  const fs=rough?[.34,.47,.61,.75,.88,1]:[.34,.68,1];
  const cols=c.poly.map(p=>fs.map(f=>at(p,f))),center=[c.x,c.y,0];
  const ground=(p,q,s)=>{
    const h=(p[2]+q[2]+s[2])/3;
    const ice=mt?C((h-17-6*c.temp)*.25,0,1):0;
    const rock=mt?C((h-3)*.07,0,.81):0;
    const base=mix(0xffffff,0x979399,rock);
    m.face(p,q,s,mix(base,0xf2faff,ice),1-Math.max(rock,ice),.924);
  };
  for(let i=0;i<cols.length;i++){
    const a=cols[i],b=cols[(i+1)%cols.length];
    ground(center,a[0],b[0]);
    for(let j=1;j<fs.length;j++){
      ground(a[j-1],a[j],b[j]);ground(a[j-1],b[j],b[j-1]);
    }
  }

  if (mt) {
    // Anchor the snow cap at the highest actual terrain vertex.
    let top = center;
    for (const col of cols) for (const p of col) if (p[2]>top[2]) top=p;
    if (top[2]>12) D.fieldMesh(m,'peak',0,0,...top,5,5,6);
  }
  return m.finish();
}
function trees(c,rng){
  const m=new Mesh(c),forest=c.terr==='forest';
  if(forest||['marsh','plains','farm','tundra','hills'].includes(c.terr)){
    for(const p of c.dec){
      const n=forest?6:c.terr==='tundra'?1:2;
      for(let i=0;i<n;i++){
        const x=p.x+rng.r(-6,6),y=p.y+rng.r(-6,6);
        if(Math.hypot(x-c.x,y-c.y)<16||!D.inPoly(c.poly,x,y))continue;
        const h=rng.r(5,10)*p.s,w=h*.27;
        const color=rng.pick([0x165943,0x296950,0x387b48,0x568b52,0x245948]);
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
function city(c,x,capital,rng){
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
  sites.forEach((s,i)=>monument(m,c.x+(sites.length===2?(i?6.4:-6.4):0),c.y,s));
  return m.finish();
}
class Landscape{
  constructor(G){
    this.G=G;this.noise=D.noise('relief/'+G.seed);this.cells=[];
  }
  region(c,x,capital){
    let tile=this.cells[c.r];
    const rng=s=>new D.Rng('atlas/'+this.G.seed+'/'+c.id+'/'+s);
    if(!tile)this.cells[c.r]=tile={land:terrain(c,this.noise),trees:trees(c,rng('trees'))};
    const sig=[Math.ceil(x.pop*1.8),Math.floor(x.inf*.7),x.fac>=1,x.fort>=1,Math.floor(x.dev*10),capital,
      x.seat?.style,x.seat?.level,x.temple?.style,x.temple?.level].join('/');
    if(sig!==tile.sig){tile.city=city(c,x,capital,rng('city'));tile.sig=sig}
    return tile;
  }
}
D.Mesh=Mesh;D.Landscape=Landscape;
})(globalThis.D);
