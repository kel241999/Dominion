/* ==== mapview.js ==== */
/* mapview: the living atlas. A still layer that redraws on change, and a moving layer on top */
(function(D){'use strict';
const C=D.clamp,TAU=Math.PI*2;
const pal={sea0:'#194761',sea1:'#0b293e',sea2:'#051222',line:'#8fd0c4',ink:'#f4efe2'};
/* sharpness steps down only if the device cannot keep up. A 30fps cap (low power mode) is not "slow" */
const RS=D.res={q:Math.min(globalThis.devicePixelRatio||1,2.5),e:1/60,n:0,row:0};
D.pace=dt=>{if(D.display.quality!=="Auto")return;/* one long frame is a hiccup, a row of them is a slow phone */if(dt>.2){if(++RS.row<4)return}else RS.row=0;RS.e+=(dt-RS.e)*.06;if(++RS.n>80&&RS.e>1/25&&RS.q>1.25){RS.q=Math.max(1.25,RS.q-.5);RS.n=0;RS.e=1/60}};
class MapView extends D.WorldCamera{
  constructor(base,fx){super();this.b=base;this.f=fx;this.bg=base.getContext('2d');this.g=fx.getContext('2d');this.lens='pol';this.sel=-1;this.arm=0;this.t=0;this.dirty=true;this.routes=[];this.on={};this.ic={};this.input()}
  set(sim){this.frontKey=null;this.scene=null;this.fl=[];this.engagement=null;this.tok=[];this.pins=[];this.straitHits=[];this.continent=null;this.sim=sim;this.S=sim.S;this.G=sim.G;const G=this.G;this.p2=G.land.map(c=>poly(c.poly));this.cols={};this.sel=-1;this.arm=0;
    let a=1e9,b=1e9,x=-1e9,y=-1e9;for(const c of G.land){a=Math.min(a,c.x);b=Math.min(b,c.y);x=Math.max(x,c.x);y=Math.max(y,c.y)}this.bb=[a-58,b-62,x+58,y+66];
    this.ed=G.edges.filter(e=>e.b>=0).map(e=>({a:G.cells[e.a].r,b:G.cells[e.b].r,p:line(e.pts),pts:e.pts})).filter(e=>e.a>=0||e.b>=0);this.coast=new Path2D();for(const e of this.ed)if(e.a<0||e.b<0)appendEdge(this.coast,e);
    this.riv=G.rivers.map(v=>({p:line(v.pts),n:v.n}));const q=new D.Rng('cl'+G.seed);this.cl=[...Array(7)].map(()=>({x:q.r(0,G.W),y:q.r(0,G.H),s:q.r(.7,1.5),v:q.r(3,7),k:q.i(0,2)}));this.wv=[...Array(46)].map(()=>{let x,y,k=0;do{x=q.r(0,G.W);y=q.r(0,G.H);k++}while(k<20&&G.land.some(c=>D.dist(c.x,c.y,x,y)<62));return{x,y,o:q.r(0,6)}});
    this.route_();this.fit(true);this.dirty=true}
  size(){const d=RS.q,w=this.f.clientWidth,h=this.f.clientHeight;if(!w||!h)return;if(this.w!==w||this.h!==h||this.d!==d){const was=this.w;this.w=w;this.h=h;this.d=d;for(const c of[this.b,this.f]){c.width=Math.round(w*d);c.height=Math.round(h*d)}this.dirty=true;if(this.bb){const z=this.c.z;this.zf=this.fitZ();if(!was)this.fit(true);else this.c.z=this.limit(z)}}}
  hit(x,y,only){
    /* strait tags are drawn over the armies, so they are tapped first, except while an army is being given a place to go */
    if(!this.arm)for(const p of this.straitHits||[])if(Math.abs(p.x-x)<p.d&&Math.abs(p.y-y)<p.h)return ['strait',p.id];
    for(const a of this.tok||[])if(Math.hypot(a.x-x,a.y-y)<(a.radius||18))return ['army',a.id];
    for(const f of this.S.fights){
      const c=this.G.land[f.r],[X,Y]=this.screen(c.x,c.y);
      if(Math.hypot(X-x,Y-y)<22)return ['fight',f.id];
    }
    for(const p of this.pins||[])if(Math.hypot(p.x-x,p.y-y)<15)return ['pin',p.id];
    if(!this.arm)for(const p of this.straitHits||[])if(Math.abs(p.x-x)<p.w&&Math.abs(p.y-y)<18)return ['strait',p.id];
    if(only)return null;
    if(D.display.terrain){
      const i=D.atlasPick(this,x,y);
      if(i>=0)return ['region',i];
    }
    const [wx,wy]=this.ground(x,y);
    for(const c of this.G.land)if(Math.abs(c.x-wx)<110&&Math.abs(c.y-wy)<110&&D.inPoly(c.poly,wx,wy))return ['region',c.r];
    return ['sea',0];
  }
  tap(x,y){const h=this.hit(x,y);if(h&&this.on.tap)this.on.tap(h[0],h[1],x,y)}
  /* ---- trade roads, recomputed when the world shifts ---- */
  route_(){const S=this.S,G=this.G,L=[];if(!S.flow.length){this.routes=[];return}for(let i=0;i<S.N.length;i++)for(let j=i+1;j<S.N.length;j++){if(!S.N[i].alive||!S.N[j].alive)continue;const v=(S.flow[i][j]||0)+(S.flow[j][i]||0);if(v>4)L.push([v,i,j])}L.sort((a,b)=>b[0]-a[0]);
    this.routes=L.slice(0,9).map(([v,i,j])=>{const p=D.route(G,S.N[i].cap,S.N[j].cap,(u,w,e)=>D.laneShut?.(this.sim,i,j,e)?Infinity:e.sea?.6:1);if(!p)return null;let u=S.N[i].cap;const pts=[[G.land[u].x,G.land[u].y,0]];for(const w of p){const a=G.land[u],b=G.land[w],e=G.adj[u].find(z=>z.r===w);if(e&&e.sea){const l=G.lanes[e.lane];for(let k=1;k<=8;k++){const t=k/8,m=1-t;pts.push([m*m*a.x+2*m*t*l.cx+t*t*b.x,m*m*a.y+2*m*t*l.cy+t*t*b.y,1])}}else pts.push([b.x,b.y,0]);u=w}let s=0;const len=[0];for(let k=1;k<pts.length;k++){s+=D.dist(pts[k][0],pts[k][1],pts[k-1][0],pts[k-1][1]);len.push(s)}return{v,pts,len,L:s,a:i,b:j}}).filter(Boolean)}
  tint(r){const S=this.S,x=S.R[r],n=S.N[x.owner],me=S.me?S.me.n:-1,sim=this.sim,div=v=>v<0?D.mix('#b9b19c','#e2543f',Math.min(1,-v)):D.mix('#b9b19c','#3fa77e',Math.min(1,v));
    switch(this.lens){case'pop':return D.mix('#142440','#ff9c65',C(x.pop/8,0,1));case'infra':return D.mix('#19293d','#3bddd4',C(x.inf/8,0,1));case'rel':return me<0?n.col:x.owner===me?'#f4efe2':div(S.O[x.owner][me]/70);case'eco':return D.mix('#3a3f52','#f2c25b',C((n.ec.gdp/sim.pop(n.i)-8)/45*(.7+.06*x.inf),0,1));case'joy':return div((n.hap-50)/22-x.unr*1.6);case'res':return D.mix('#4a5d58','#7d8f86',C(x.fac/4,0,1));case'mil':return D.mix('#44504f','#c9563f',C(sim.est(me<0?x.owner:me,x.owner,sim.pow(x.owner),'pow').mid/70,0,1))}return n.col}
  /* ================= still layer ================= */
  drawBase(){if(D.display.terrain){D.atlas(this);return}const g=this.bg,S=this.S,G=this.G,z=this.c.z,d=this.d,w=this.w,h=this.h,k=C(z/.4,.5,6);
    g.setTransform(d,0,0,d,0,0);const gr=g.createRadialGradient(w*.5,h*.42,20,w*.5,h*.5,Math.max(w,h)*.8);gr.addColorStop(0,pal.sea0);gr.addColorStop(.55,pal.sea1);gr.addColorStop(1,pal.sea2);g.fillStyle=gr;g.fillRect(0,0,w,h);
    const ox=this.cx()-this.c.x*z,oy=this.cy()-this.c.y*z;g.setTransform(d*z,0,0,d*z,d*ox,d*oy);g.lineJoin=g.lineCap='round';
    g.strokeStyle='rgba(143,208,196,.07)';g.lineWidth=1/z;g.beginPath();for(let i=-400;i<=G.W+400;i+=100){g.moveTo(i,-500);g.lineTo(i,G.H+500)}for(let i=-500;i<=G.H+500;i+=100){g.moveTo(-400,i);g.lineTo(G.W+400,i)}g.stroke();
    for(const[W,a]of[[58,.05],[38,.07],[21,.1],[8,.16]]){g.strokeStyle=D.rgba(pal.line,a);g.lineWidth=W;g.stroke(this.coast)}
    g.strokeStyle='rgba(3,16,19,.5)';g.lineWidth=9;g.save();g.translate(3,6);g.stroke(this.coast);g.restore();
    const R=S.R,TT={desert:['#e9cf95',.2],tundra:['#f2f5f2',.26],mount:['#5f544c',.2],forest:['#2f5a3a',.16],marsh:['#3f7a72',.16],hills:['#8a6f48',.1],farm:['#ecd98e',.1],plains:['#d9d39a',.04]};
    const fill=R.map((x,i)=>{const c=G.land[i],t=TT[c.terr];return D.mix(D.mix(this.tint(i),t[0],this.lens==='pol'?t[1]:.06),c.el>.9?'#ffffff':'#000000',.03+(c.id%5)*.012)}),cold=this.lens==='pol'?.5+.5*Math.cos((S.day%360)/360*TAU):0,snow=G.land.map(c=>C((.1+cold*.44-c.temp+(c.el>.9?.08:0))*2.3,0,.45));if(this.lens==='pol')snow.forEach((s,i)=>{if(s>.01)fill[i]=D.mix(fill[i],'#eef4f5',s)});
    R.forEach((x,i)=>{g.fillStyle=fill[i];g.fill(this.p2[i]);g.strokeStyle=fill[i];g.lineWidth=.8;g.stroke(this.p2[i])});
    D.orbit(this,g,k);
    /* occupied ground wears the occupier's stripes */
    for(const x of R)if(x.ctrl!==x.owner){g.save();g.clip(this.p2[x.id]);g.strokeStyle=S.N[x.ctrl].col;g.lineWidth=7;const c=G.land[x.id];g.beginPath();for(let q=-140;q<140;q+=17){g.moveTo(c.x+q-80,c.y+80);g.lineTo(c.x+q+80,c.y-80)}g.stroke();g.restore()}
    for(const x of R)if(x.fallout>this.S.day){g.fillStyle='rgba(229,124,31,.48)';g.fill(this.p2[x.id])}
    for(const x of R)if(x.dev>.12){g.fillStyle=`rgba(26,18,14,${C(x.dev*.5,0,.4)})`;g.fill(this.p2[x.id])}
    /* scenery */
    for(const v of this.riv){g.strokeStyle='#0e3539';g.lineWidth=5.4;g.stroke(v.p);g.strokeStyle='#4ba3a6';g.lineWidth=3.2;g.stroke(v.p)}D.paintLakes?.(g,G);
    /* borders: each nation glows inward */
    const by={},reg=new Path2D();for(const e of this.ed){if(e.a<0||e.b<0)continue;const a=R[e.a].owner,b=R[e.b].owner;if(a===b)appendEdge(reg,e);else{appendEdge(by[a]=by[a]||new Path2D(),e);appendEdge(by[b]=by[b]||new Path2D(),e)}}
    g.strokeStyle='rgba(8,24,26,.2)';g.lineWidth=1.3/Math.sqrt(k)/Math.max(.7,z);g.stroke(reg);
    for(const n of S.N){if(!by[n.i]||!n.alive)continue;g.save();const cp=new Path2D();for(const x of R)if(x.owner===n.i)cp.addPath(this.p2[x.id]);g.clip(cp);g.strokeStyle=D.rgba(n.col2,.42);g.lineWidth=17;g.stroke(by[n.i]);g.strokeStyle=D.rgba(n.col2,.75);g.lineWidth=7;g.stroke(by[n.i]);g.restore();g.strokeStyle='rgba(244,239,226,.85)';g.lineWidth=1.5/Math.max(.55,z);g.stroke(by[n.i])}
    g.strokeStyle='rgba(6,22,25,.75)';g.lineWidth=3.2/Math.max(.6,z);g.stroke(this.coast);g.strokeStyle='rgba(244,239,226,.55)';g.lineWidth=1.1/Math.max(.6,z);g.stroke(this.coast);
    g.setLineDash([5,7]);g.strokeStyle='rgba(244,239,226,.28)';g.lineWidth=1.6;for(const l of G.lanes){const a=G.land[l.a],b=G.land[l.b];g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(l.cx,l.cy,b.x,b.y);g.stroke()}g.setLineDash([]);
    if(G.oceans.length){
      g.save();g.textAlign='center';g.textBaseline='middle';g.fillStyle='#adddf3c4';g.shadowColor='#031427';g.shadowBlur=6;
      for(const o of G.oceans){
        const [a,b]=o.nm.split(' '),px=o.w===1?C(13/z,32,56):C(10.5/z,25,44);
        g.font='italic 600 '+px+'px Georgia,serif';
        if('letterSpacing'in g)g.letterSpacing=(o.w===1?7:4)+'px';
        if(o.w===1)g.fillText(o.nm,o.x,o.y);else{g.fillText(a,o.x,o.y-px*.6);g.fillText(b,o.x,o.y+px*.6)}
      }
      if('letterSpacing'in g)g.letterSpacing='0px';g.restore();
    }
    if(G.shape===5){
      g.save();g.font='italic 600 29px Georgia,serif';g.textAlign='center';g.fillStyle='#adddf3cd';
      g.shadowColor='#031427';g.shadowBlur=6;const waterLabels=D.straitsOf(G,S);
      const y=[705,648,757].sort((a,b)=>{
        const gap=y=>Math.min(90,...waterLabels.filter(q=>Math.abs(q.x-500)<360).map(q=>Math.abs(q.y-y)));
        return gap(b)-gap(a)
      })[0];
      g.fillText('M E R I D I A N   O C E A N',500,y);g.restore()
    }
    /* towns and names in screen space so they stay legible */
    g.setTransform(d,0,0,d,0,0);const cs=C(.62*Math.pow(k,.62),.55,1.7);
    const ord=R.slice().sort((a,b)=>G.land[a.id].y-G.land[b.id].y);for(const x of ord){const c=G.land[x.id],[X,Y]=this.screen(c.x,c.y);if(X<-40||Y<-40||X>w+40||Y>h+40)continue;const n=S.N[x.owner],cap=n.cap===x.id;D.metro(g,X,Y,x,c,k,cap,n.col2,this.lens);
      if(x.res&&(this.lens==='res'||k>1.9))this.chip(g,X+17*cs,Y-9*cs,{oil:'n',gas:'n',uran:'n',ore:'m',rare:'m',grain:'f',port:'trade'}[x.res],this.lens==='res'?'#f4efe2':'rgba(12,32,36,.85)',this.lens==='res'?'#12292d':'#f4efe2',this.lens==='res'?10:7.5)}
    for(const l of S.foundry?.lands||[]){const c=G.land[l.r],[X,Y]=this.screen(c.x,c.y);if(X>-20&&Y>-20&&X<w+20&&Y<h+20)this.chip(g,X-16*cs,Y-11*cs,'chip','#0b3b40','#7df3e6',9.5*Math.min(1.15,cs))}
    const font=(s,b=600)=>`${b} ${s}px "Barlow Condensed","Arial Narrow",sans-serif`;g.textAlign='center';g.textBaseline='middle';
    if(k>1.55)for(const x of R){const c=G.land[x.id],[X,Y0]=this.screen(c.x,c.y),Y=Y0+13*cs+5;if(X<-50||Y<-20||X>w+50||Y>h+20)continue;const cap=S.N[x.owner].cap===x.id;if(!cap&&k<2.1&&x.pop<4)continue;g.font=font(cap?14:12.5,cap?700:500);g.lineWidth=3;g.strokeStyle='rgba(8,26,29,.72)';g.strokeText(x.nm,X,Y);g.fillStyle=pal.ink;g.fillText(x.nm,X,Y)}
    if(k<2.25){const a=C((2.25-k)/.35,0,1),bx=S.armies.filter(t=>t.u.length&&!t.mv&&!this.quiet(t,k)).map(t=>{
      const c=G.land[t.r];const [x,y]=this.screen(c.x,c.y);return [x-15,y,13,23]
    });for(const n of S.N){if(!n.alive)continue;const L=this.lab(n.i);if(!L)continue;const s=C(L.w*z*.15,11,26)*(k>1.6?.9:1);g.font=font(s,700);if('letterSpacing'in g)g.letterSpacing=(s*.09).toFixed(1)+'px';const [X,y]=this.screen(L.x,L.y),W2=g.measureText(n.name).width/2+3;let Y=y-(k<1.5?9:0);for(const o of[0,-18,18,-34,34]){if(!bx.some(b=>Math.abs(b[0]-X)<b[2]+W2&&Math.abs(b[1]-(Y+o))<(b[3]+s)*.55)){Y+=o;break}}bx.push([X,Y,W2,s]);g.lineWidth=s*.2;g.strokeStyle=`rgba(8,26,29,${.55*a})`;g.strokeText(n.name,X,Y);g.fillStyle=D.rgba('#ffffff',.95*a);g.fillText(n.name,X,Y);if('letterSpacing'in g)g.letterSpacing='0px'}
      if(D.ui.live)D.continentNames?.(this,g,bx.map(([x,y,r,size])=>({x,y,r,size})))}
    const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(6,20,23,.72)');v.addColorStop(.14,'rgba(6,20,23,0)');v.addColorStop(.86,'rgba(6,20,23,0)');v.addColorStop(1,'rgba(6,20,23,.7)');g.fillStyle=v;g.fillRect(0,0,w,h)}
  lab(i){const R=this.S.R.filter(r=>r.owner===i);if(!R.length)return null;/* biggest connected block */const seen=new Set();let best=[];for(const r of R){if(seen.has(r.id))continue;const q=[r.id],b=[];seen.add(r.id);while(q.length){const u=q.pop();b.push(u);for(const e of this.G.adj[u])if(!e.sea&&!seen.has(e.r)&&this.S.R[e.r].owner===i){seen.add(e.r);q.push(e.r)}}if(b.length>best.length)best=b}let X=0,Y=0,a=1e9,z=-1e9;for(const u of best){const c=this.G.land[u];X+=c.x;Y+=c.y;a=Math.min(a,c.x);z=Math.max(z,c.x)}return{x:X/best.length,y:Y/best.length,w:Math.max(110,z-a+70)}}
  chip(g,x,y,ic,bg,fg,r){const p=this.ic[ic]||(this.ic[ic]=new Path2D(D.ICONS[ic]));g.fillStyle=bg;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.save();g.translate(x-r*.62,y-r*.62);g.scale(r*1.24/24,r*1.24/24);g.strokeStyle=fg;g.lineWidth=2.3;g.lineCap=g.lineJoin='round';g.stroke(p);g.restore()}
  /* ================= moving layer ================= */
  frame(dt,fr){if(!this.S)return;this.size();if(!this.w)return;this.t+=dt;
    if(this.an){const a=this.an;a.t=Math.min(1,a.t+dt*2.6);const e=1-Math.pow(1-a.t,3);this.c={x:D.lerp(a.x0,a.x,e),y:D.lerp(a.y0,a.y,e),z:Math.exp(D.lerp(Math.log(a.z0),Math.log(a.z),e))};this.dirty=true;if(a.t>=1)this.an=null}
    if(this.vel){this.pan(this.vel[0]*dt*1000,this.vel[1]*dt*1000);this.vel[0]*=Math.pow(.02,dt);this.vel[1]*=Math.pow(.02,dt);this.clampc();this.dirty=true;if(Math.hypot(...this.vel)<.02)this.vel=null}
    if(this.news){const big=this.news>1;this.news=0;if(!this.dirty&&(!D.display.terrain||D.atlasNews(this,big)))this.dirty=true}
    if(D.display.terrain)D.atlasWork(this);
    if(this.dirty){
      this.dirty=false;
      try{this.drawBase()}catch(err){
        if(!D.display.terrain)throw err;
        console.warn('Map switched to classic view',err);
        D.display.terrain=false;this.angles(0,0);this.zf=this.fitZ();this.drawBase();
        if(D.ui.live){D.ui.toast('3D unavailable. Using the classic map.');D.ui.hud()}
      }
      this.syncCompass?.();
    }
    const g=this.g,S=this.S,G=this.G,z=this.c.z,d=this.d,w=this.w,h=this.h,t=D.display.reduced?0:this.t,k=C(z/.4,.5,6),me=S.me?S.me.n:-1;
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);if(D.display.terrain&&!D.ui.live)return;
    D.twilight(this,g);this.plane(g,D.display.terrain?-8:0);g.lineCap=g.lineJoin='round';
    g.strokeStyle='rgba(190,232,222,.28)';g.lineWidth=1.5;if(!D.display.reduced)for(const v of this.wv){const a=Math.sin(t*.9+v.o);if(a<0)continue;g.globalAlpha=a;const x=v.x+Math.sin(t*.3+v.o)*5;g.beginPath();g.moveTo(x-9,v.y);g.quadraticCurveTo(x-4,v.y-4,x,v.y);g.quadraticCurveTo(x+4,v.y-4,x+9,v.y);g.stroke()}g.globalAlpha=1;
    this.plane(g);
    /* front lines */
    if(S.wars.length){
      // Recheck borders only when combatants or territorial control change.
      const key=S.wars.map(w=>w.A.join(',')+'/'+w.B.join(',')).join(';')+'|'+S.R.map(r=>r.ctrl).join(',');
      if(key!==this.frontKey){
        this.frontEdges=this.ed.filter(e=>{
          if(e.a<0||e.b<0)return false;
          const a=S.R[e.a].ctrl,b=S.R[e.b].ctrl;
          return a!==b&&this.sim.war(a,b);
        });
        this.frontKey=key;
      }
      for(const e of this.frontEdges){
        g.strokeStyle='rgba(255,110,74,.42)';g.lineWidth=11;g.stroke(e.p);
        g.strokeStyle='#ffd9c4';g.lineWidth=2.4;g.stroke(e.p);
      }
    }
    /* Silk Roads use the same projected ground as army routes. */
    g.save();
    /* roads change with treaties and borders, so once a game day is enough */
    if(this.silkDay!==S.day||this.silkSim!==this.sim){this.silkDay=S.day;this.silkSim=this.sim;this.silk=this.sim.silkRoads().roads}
    for(const road of this.silk){
      if(me>=0&&!road.ids.includes(me)&&this.lens!=='res')continue;
      g.beginPath();
      road.stops.forEach((r,j)=>{
        const p=G.land[r];
        if(!j){g.moveTo(p.x,p.y);return}
        const e=G.adj[road.stops[j-1]].find(q=>q.r===r);
        if(e.sea){const l=G.lanes[e.lane];g.quadraticCurveTo(l.cx,l.cy,p.x,p.y)}
        else g.lineTo(p.x,p.y);
      });
      g.setLineDash([]);g.lineWidth=5;g.strokeStyle='rgba(51,32,8,.6)';g.stroke();
      g.lineWidth=2.7;g.strokeStyle='#ffcf71';g.setLineDash([9,5]);
      g.lineDashOffset=D.display.reduced?0:-t*8;g.stroke();
    }
    g.restore();
    /* goods on the move */
    for(const r of this.routes){const on=me<0||r.a===me||r.b===me;g.setLineDash([2,6]);g.strokeStyle=on?'rgba(244,239,226,.3)':'rgba(244,239,226,.12)';g.lineWidth=1.5;g.beginPath();r.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.setLineDash([]);const n=C(Math.round(r.v/18),1,4);for(let i=0;i<n;i++){const bk=i%2,s=((t*17+i*r.L/n)%r.L+r.L)%r.L,q=bk?r.L-s:s;let j=1;while(j<r.len.length-1&&r.len[j]<q)j++;const a=r.pts[j-1],b=r.pts[j],u=(q-r.len[j-1])/Math.max(.1,r.len[j]-r.len[j-1]),x=D.lerp(a[0],b[0],u),y=D.lerp(a[1],b[1],u),an=Math.atan2(b[1]-a[1],b[0]-a[0])+(bk?Math.PI:0);if(b[2]&&D.display.terrain&&z>.56){
      const [X,Y]=this.screen(x,y,-8);
      g.save();g.setTransform(d,0,0,d,0,0);
      D.forces.boat(this,g,X,Y,an+this.yaw*Math.PI/180,t,S.N[bk?r.b:r.a],C(z*.38,.38,1.05));
      g.restore();continue;
    }
    g.save();g.translate(x,y);g.rotate(an);g.globalAlpha=on?1:.6;if(b[2]){g.fillStyle='#f4efe2';g.beginPath();g.moveTo(8,0);g.quadraticCurveTo(3,-4,-6,-3.4);g.lineTo(-6,3.4);g.quadraticCurveTo(3,4,8,0);g.fill();g.fillStyle='#e2654a';g.fillRect(-4,-1.8,5,3.6)}else{g.fillStyle='#0c2226';g.fillRect(-4.4,-2.8,9,5.6);g.fillStyle='#f4efe2';g.fillRect(-3.4,-2,4.6,4);g.fillStyle='#f2c25b';g.fillRect(1.8,-2,2,4)}g.restore()}}
    if(this.sel>=0&&this.sel<this.p2.length){const p=.5+.5*Math.sin(t*3.4);g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=(9+p*4)/Math.max(.6,z);g.stroke(this.p2[this.sel]);g.strokeStyle='#fff';g.lineWidth=2.6/Math.max(.5,z);g.stroke(this.p2[this.sel])}
    if(this.reach)for(const r of this.reach){g.fillStyle=`rgba(255,255,255,${.1+.06*Math.sin(t*3)})`;g.fill(this.p2[r])}
    g.setTransform(d,0,0,d,0,0);const cs=C(.8*Math.pow(k,.42),.75,1.35);
    /* sieges and battles */
    for(const x of S.R)if(x.sg){const c=G.land[x.id],[X,Y]=this.screen(c.x,c.y);g.strokeStyle=S.N[x.sg.n].col;g.lineWidth=3;g.beginPath();g.arc(X,Y,17*cs,-Math.PI/2,-Math.PI/2+TAU*C(1-x.sg.d/24,.06,1));g.stroke();g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1;g.beginPath();g.arc(X,Y,19.5*cs,0,TAU);g.stroke()}
    if(D.display.terrain)D.forces.fleets(this,g,t);
    D.drawCarriers(this,g,t);
    this.armies(g,fr,cs);
    for(const f of S.fights){const c=G.land[f.r],[X,Y]=this.screen(c.x,c.y);for(let i=0;i<5;i++){const q=(t*1.3+i*.37+f.id*.1)%1,a=i*2.4+f.id,R=15*cs;g.fillStyle=`rgba(255,${200-q*120|0},${120-q*90|0},${.9*(1-q)})`;g.beginPath();g.arc(X+Math.cos(a+Math.floor(t*1.3+i*.37)*1.7)*R,Y+Math.sin(a*1.7)*R*.7,(2+q*7)*cs,0,TAU);g.fill()}const p=1+.1*Math.sin(t*6);this.chip(g,X,Y,'war','#e2543f','#fff',12.5*cs*p);g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.arc(X,Y,12.5*cs*p,0,TAU);g.stroke()}
    /* headlines pinned to the place they happened */
    this.straitHits=[];if(D.straitsOf){const SQ=D.straitsOf(G,S);for(const q of SQ){const l=G.lanes[q.l],a=G.land[l.a],b=G.land[l.b],z0=S.st&&S.st[q.l],cl=z0&&S.N[z0.by].alive;let[X,Y]=this.screen(q.x,q.y);if(X<-120||Y<-60||X>this.w+120||Y>this.h+60)continue;if(cl&&D.passage){/* clear of the ships that hold it: past the end of their line */const w=D.passage(G,q),e=Math.min(this.screen(...w.p(w.u0),-8)[1],this.screen(...w.p(w.u1),-8)[1]);Y=Math.max(Math.min(Y,Math.max(74,Y>74?0:Y)),Math.min(Y-18,e-16))}
      g.save();g.lineCap='round';g.beginPath();g.moveTo(...this.screen(a.x,a.y));g.quadraticCurveTo(...this.screen(l.cx,l.cy),...this.screen(b.x,b.y));if(cl){g.strokeStyle='rgba(255,122,90,.5)';g.lineWidth=2.2*cs;g.setLineDash([2*cs,6*cs]);g.lineDashOffset=-t*6}else{g.strokeStyle='rgba(121,217,214,.6)';g.lineWidth=2.4*cs;g.setLineDash([8*cs,6*cs]);g.lineDashOffset=-t*10}g.stroke();g.setLineDash([]);
      g.restore();
      /* the tag is also the button, so every strait keeps one. Zoomed out it is smaller, and it folds to a ship when another tag is in the way */
      const wide=!(this.far(k)||D.display.terrain&&k<1.55),f=Math.max(10.5,(wide?12:11)*cs),lab=(cl?'Closed: ':'')+q.nm,i=f*1.25,H=f*1.7;
      g.save();g.font=`700 ${Math.round(f)}px "Barlow Condensed","Arial Narrow",sans-serif`;
      const full=(g.measureText(lab).width+i+f*1.3)/2;/* a whole name at the edge of the screen */if(X>0&&X<this.w)X=C(X,full+6,this.w-full-6);const hit=w=>this.straitHits.some(o=>Math.abs(o.x-X)<o.d+w+3&&Math.abs(o.y-Y)<H+3),fold=!cl&&hit(full),W=fold?H/2:full;
      this.straitHits.push({x:X,y:Y,w:Math.max(W,22),d:W,h:H/2,id:q.l});
      g.fillStyle=cl?'rgba(140,38,22,.92)':'rgba(8,34,38,.9)';D.rr(g,X-W,Y-H/2,W*2,H,fold?H/2:6*cs);g.fill();g.strokeStyle=cl?'#ff8a62':'rgba(121,217,214,.8)';g.lineWidth=1.2;g.stroke();
      this.chip(g,fold?X:X-W+f*.4+i/2,Y,'ship','rgba(0,0,0,0)',cl?'#ffd9c4':'#79d9d6',i/1.24);
      if(!fold){g.fillStyle='#f4efe2';g.textAlign='left';g.textBaseline='middle';g.fillText(lab,X-W+f*.7+i,Y+.5)}
      g.restore()}}
    this.pins=[];const used={};for(const n of S.news){if(S.day-n.d>50)break;if(n.r<0||n.i<2||!PIN[n.t]||used[n.r]||S.fights.some(f=>f.r===n.r))continue;used[n.r]=1;const c=G.land[n.r],a=C((50-(S.day-n.d))/12,0,1),[u,v]=this.screen(c.x,c.y),X=u+13*cs,Y=v-17*cs-3*Math.sin(t*2+n.id);g.globalAlpha=a;g.fillStyle='rgba(8,26,29,.4)';g.beginPath();g.moveTo(X-4,Y+6);g.lineTo(X+4,Y+6);g.lineTo(X,Y+15);g.fill();this.chip(g,X,Y,PIN[n.t],n.i>2?'#f4efe2':'#17393d',n.i>2?'#12292d':'#f4efe2',10);g.globalAlpha=1;this.pins.push({x:X,y:Y,id:n.id})}
    this.sky(g,dt,cs);
    /* clouds */
    if(D.display.terrain&&k>2.4)return;
    if(!this.puff)this.puff=[0,1,2].map(cloud);g.globalAlpha=C(.62-(k-1)*.2,.1,.5);for(const c of this.cl){if(!D.display.reduced)c.x+=c.v*dt;if(c.x>G.W+250)c.x=-250;const s=this.puff[c.k],W=230*c.s*z,[X,Y]=this.screen(c.x,c.y);if(X<-W||X>w+W)continue;g.drawImage(s,X-W/2,Y-W*.3,W,W*.6)}g.globalAlpha=1;
  }
  /* ---- a short show on the map when nature, luck or a god strikes ---- */
  show(k,r){const c=this.G&&this.G.land[r];if(!c)return;(this.fl=this.fl||[]).push({k,x:c.x,y:c.y,t:0,T:{star:2.6,rain:2.6,quake:1.5,wind:2.4,sun:2.4,sick:2.6,gold:2.2,spark:1.6}[k]||1.7,s:r*7.3});if(this.fl.length>9)this.fl.shift();if((k==='quake'||k==='star')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const m=this.f.parentNode;setTimeout(()=>{m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake')},k==='star'?620:0)}}
  sky(g,dt,cs){if(!this.fl||!this.fl.length)return;const z=C(this.c.z/.4,.7,2.4)*1.15;for(const f of this.fl){f.t+=dt;const q=C(f.t/f.T,0,1),[X,Y]=this.screen(f.x,f.y),fade=q<.12?q/.12:q>.7?(1-q)/.3:1,ring=(R,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(X,Y,R*z,0,TAU);g.stroke()};g.save();g.lineCap='round';switch(f.k){
    case'star':if(f.t<.65){const u=f.t/.65,x=X+(1-u)*230,y=Y-(1-u)*420,h=g.createLinearGradient(x,y,x+110,y-200);h.addColorStop(0,'rgba(255,246,214,1)');h.addColorStop(.3,'rgba(255,170,70,.8)');h.addColorStop(1,'rgba(255,120,40,0)');g.strokeStyle=h;g.lineWidth=12;g.beginPath();g.moveTo(x,y);g.lineTo(x+110,y-200);g.stroke();g.fillStyle='#fffbe8';g.beginPath();g.arc(x,y,9,0,TAU);g.fill()}else{const u=(f.t-.65)/(f.T-.65);if(u<.16){g.fillStyle=`rgba(255,250,232,${.85*(1-u/.16)})`;g.fillRect(0,0,this.w,this.h)}const h=g.createRadialGradient(X,Y,0,X,Y,86*z*(.35+u*.7));h.addColorStop(0,`rgba(255,240,190,${.95*(1-u)})`);h.addColorStop(.4,`rgba(255,140,50,${.75*(1-u)})`);h.addColorStop(1,'rgba(120,40,20,0)');g.fillStyle=h;g.beginPath();g.arc(X,Y,86*z*(.35+u*.7),0,TAU);g.fill();ring(20+u*110,7*(1-u)+1,`rgba(255,228,180,${1-u})`);for(let i=0;i<16;i++){const a=i*.393+f.s,R=(16+u*(62+i%5*13))*z;g.fillStyle=`rgba(255,${170+i*4},90,${1-u})`;g.beginPath();g.arc(X+Math.cos(a)*R,Y+Math.sin(a)*R*.8-Math.sin(u*Math.PI)*22,(3.6-u*2.6)*z*.8,0,TAU);g.fill()}}break;
    case'rain':{g.fillStyle=`rgba(40,84,96,${.3*fade})`;g.beginPath();g.ellipse(X,Y,62*z,48*z,0,0,TAU);g.fill();g.strokeStyle=`rgba(190,232,255,${.85*fade})`;g.lineWidth=1.8;g.beginPath();for(let i=0;i<34;i++){const a=i*2.4,R=58*z*Math.sqrt((i+.5)/34),u=(f.t*1.9+i*.19)%1,x=X+Math.cos(a)*R+8-u*16,y=Y+Math.sin(a)*R*.75-34+u*52;g.moveTo(x,y);g.lineTo(x-4,y+13)}g.stroke();break}
    case'wind':{g.lineWidth=3;for(let i=0;i<5;i++){const R=(14+i*11)*z,a=f.t*(6-i*.6)+i*1.3;g.strokeStyle=`rgba(232,244,246,${(.85-i*.12)*fade})`;g.beginPath();g.ellipse(X,Y,R,R*.62,0,a,a+3.6);g.stroke()}break}
    case'quake':{for(let j=0;j<3;j++){const u=C(q*1.35-j*.18,0,1);if(u<=0||u>=1)continue;g.strokeStyle=`rgba(255,214,160,${1-u})`;g.lineWidth=3.2;g.beginPath();for(let i=0;i<=26;i++){const a=i/26*TAU,R=(12+u*74)*z*(1+(i%2?.11:-.05));i?g.lineTo(X+Math.cos(a)*R,Y+Math.sin(a)*R*.8):g.moveTo(X+Math.cos(a)*R,Y+Math.sin(a)*R*.8)}g.stroke()}break}
    case'sun':{const h=g.createRadialGradient(X,Y,4,X,Y,74*z);h.addColorStop(0,`rgba(255,206,110,${.75*fade})`);h.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=h;g.beginPath();g.arc(X,Y,74*z,0,TAU);g.fill();g.strokeStyle=`rgba(255,232,170,${.9*fade})`;g.lineWidth=2.6;g.beginPath();for(let i=0;i<12;i++){const a=i/12*TAU+f.t*.5;g.moveTo(X+Math.cos(a)*24*z,Y+Math.sin(a)*24*z);g.lineTo(X+Math.cos(a)*(34+i%2*8)*z,Y+Math.sin(a)*(34+i%2*8)*z)}g.stroke();break}
    case'sick':for(let i=0;i<22;i++){const a=i*2.4+f.s,u=(f.t*.5+i*.13)%1,R=(10+u*62)*z;g.fillStyle=`rgba(${150+i*3},226,120,${.75*fade*(1-u)})`;g.beginPath();g.arc(X+Math.cos(a+u)*R,Y+Math.sin(a+u)*R*.75,(5-u*3)*z*.8,0,TAU);g.fill()}break;
    case'gold':for(let i=0;i<20;i++){const a=i*2.4+f.s,u=(q*1.3+i*.05)%1,R=(12+i%6*9)*z,x=X+Math.cos(a)*R,y=Y+Math.sin(a)*R*.6-u*46*z,w=(1-u)*5.5;g.strokeStyle=`rgba(255,226,140,${fade*(1-u)})`;g.lineWidth=2;g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.moveTo(x,y-w);g.lineTo(x,y+w);g.stroke()}ring(16+q*50,3,`rgba(255,226,140,${.7*(1-q)})`);break;
    case'spark':g.strokeStyle=`rgba(255,250,222,${1-q})`;g.lineWidth=3;g.beginPath();for(let i=0;i<14;i++){const a=i/14*TAU+f.s,R=(8+q*46+(i%2)*14)*z;g.moveTo(X+Math.cos(a)*R*.55,Y+Math.sin(a)*R*.55);g.lineTo(X+Math.cos(a)*R,Y+Math.sin(a)*R)}g.stroke();break;
    default:{const c={calm:'190,246,226',rage:'255,96,70',flag:'255,240,214'}[f.k]||'255,255,255';for(let j=0;j<3;j++){const u=C(q*1.5-j*.22,0,1);if(u>0&&u<1)ring(8+u*70,5*(1-u)+1,`rgba(${c},${1-u})`)}}}g.restore()}
    this.fl=this.fl.filter(f=>f.t<f.T)}
  /* a foreign army at rest is left off the widest view of the largest map */
  far(k){return this.G.shape>=6&&k<.8}
  quiet(a,k){return !this.sim.spotsArmy(a)|| this.far(k)&&!(S_me(this)===a.n)&&!a.f&&!a.mv&&!this.sim.atWar(a.n)&&a.id!==this.arm}
  apos(a,fr){const G=this.G,c=G.land[a.r];if(a.mv&&a.mv.p.length&&!a.f){const b=G.land[a.mv.p[0]],t=C(1-(a.mv.left-(fr||0))/Math.max(1,a.mv.tot),0,1),e=G.adj[a.r].find(q=>q.r===a.mv.p[0]);if(e&&e.sea){const l=G.lanes[e.lane],m=1-t;return[m*m*c.x+2*m*t*l.cx+t*t*b.x,m*m*c.y+2*m*t*l.cy+t*t*b.y,b.x-c.x,1]}return[D.lerp(c.x,b.x,t),D.lerp(c.y,b.y,t),b.x-c.x,0]}return[c.x,c.y,0,0]}
  armies(g,fr,cs){const S=this.S,at={},t=this.t,me=S.me?S.me.n:-1;this.tok=[];
    const zk=C(this.c.z/.4,.5,6);if(this.far(zk))cs*=.84;
    const fights=new Map(S.fights.map(f=>[f.id,f]));
    const L=S.armies.filter(a=>a.u.length&&!this.quiet(a,zk)).sort((a,b)=>(a.n===me?1:0)-(b.n===me?1:0));
    for(const a of L){const p=this.apos(a,fr),mv=!!(a.mv&&!a.f),key=mv?'m'+a.id:a.r,i=at[key]=(at[key]||0)+1;let [X,Y]=this.screen(p[0],p[1]);if(!mv){X-=(D.display.terrain?Math.max(19*cs,17*this.c.z):18*cs)+(i-1)*(D.display.terrain?27:19)*cs;Y-=2*cs}
      const fight=a.f&&fights.get(a.f);
      if(fight){
        const c=this.G.land[fight.r],[u,v]=this.screen(c.x,c.y);
        X=u+(fight.A.includes(a.id)?-1:1)*(21+i*4)*cs;
        Y=v+6*cs;
      }
      if(X<-30||Y<-30||X>this.w+30||Y>this.h+30)continue;
      const n=S.N[a.n],own=a.n===me;if(a.id===this.arm||(own&&mv)){const pts=[[X,Y]];if(a.mv)for(const r of a.mv.p){const c=this.G.land[r];pts.push(this.screen(c.x,c.y))}g.setLineDash([6,6]);g.lineDashOffset=-t*18;g.strokeStyle=a.id===this.arm?'#fff':'rgba(255,255,255,.5)';g.lineWidth=2;g.beginPath();pts.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();g.setLineDash([]);if(pts.length>1){const q=pts[pts.length-1];g.beginPath();g.arc(q[0],q[1],6,0,TAU);g.stroke()}}
      const R=12.5*cs;g.fillStyle='rgba(4,16,18,.45)';g.beginPath();g.ellipse(X+1.5,Y+R*.75,R*1.05,R*.5,0,0,TAU);g.fill();g.fillStyle=D.mix(n.col2,'#000000',.2);g.beginPath();g.arc(X,Y,R,0,TAU);g.fill();g.strokeStyle=own?'#fff':n.col;g.lineWidth=own?2.2:1.8;g.stroke();
      if(D.display.terrain)D.forces.mapUnit(this,g,n,a,p,X,Y,cs,mv);
      else{const ty=a.u.some(u=>u.t==='arm')?'arm':a.u.some(u=>u.t==='art')?'art':'inf',s=D.sprite(ty,n.col,n.col2),W=s.z*.5*cs*(ty==='inf'?1.35:1);g.save();g.translate(X,Y+(mv?Math.sin(t*9+a.id)*.7:0));if(p[2]<0)g.scale(-1,1);g.drawImage(s,-W/2,-W/2,W,W);if(D.hasTurret(ty))g.drawImage(D.sprite(ty,n.col,n.col2,'2'),-W/2,-W/2,W,W);g.restore()}
      if(a.u.some(u=>u.t==='ifv')){
        g.save();g.translate(X,Y-R);g.fillStyle='#102637';g.fillRect(-11,-7,22,12);
        g.fillStyle='#8cf3ff';g.textAlign='center';g.font='bold 10px sans-serif';g.fillText('IFV',0,3);g.restore();
      }
      const q=D.sum(a.u.map(u=>u.h))/12,bw=R*1.7;g.fillStyle='rgba(6,20,23,.8)';D.rr(g,X-bw/2-1,Y+R-1,bw+2,5,2.5);g.fill();g.fillStyle=a.mor<.5?'#ff8a62':'#f4efe2';D.rr(g,X-bw/2,Y+R,Math.max(3,bw*C(q,0,1)),3,1.5);g.fill();
      if(a.id===this.arm){g.strokeStyle=`rgba(255,255,255,${.5+.4*Math.sin(t*5)})`;g.lineWidth=2;g.beginPath();g.arc(X,Y,R+5,0,TAU);g.stroke()}
      this.tok.push({x:X,y:Y,id:a.id,radius:D.display.terrain?Math.max(13,14.5*cs):20})}
    this.tok.reverse()}
}
const PIN={nature:'smoke',unrest:'rally',terr:'flag',econ:'econ',coup:'mil',war:'war',peace:'peace',crisis:'clock',inc:'bolt',scandal:'news',treaty:'ally',betray:'ban',sanc:'ban',elect:'vote',battle:'war',lead:'star',sport:'ball'};D.PIN=PIN;
function appendEdge(path,e){e.pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))}
const S_me=v=>v.S.me?v.S.me.n:-1;
const poly=P=>{const p=new Path2D();P.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));p.closePath();return p},line=P=>{const p=new Path2D();P.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));return p};
function cloud(i){const c=document.createElement('canvas');c.width=230;c.height=138;const g=c.getContext('2d'),r=new D.Rng('cloud'+i);for(let k=0;k<26;k++){const x=115+r.gauss(0,38),y=69+r.gauss(0,15),R=r.r(16,38),q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,'rgba(255,255,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,230,138)}return c}
function glyph(g,t,o,k){const s=o.s,x=o.x,y=o.y;
  if(t==='mount'){const h=19*s,w=12*s;g.fillStyle='rgba(35,28,26,.62)';g.beginPath();g.moveTo(x-w,y+5);g.lineTo(x-1,y+5-h);g.lineTo(x+w,y+5);g.fill();g.fillStyle='rgba(246,241,230,.5)';g.beginPath();g.moveTo(x-w,y+5);g.lineTo(x-1,y+5-h);g.lineTo(x-2.5*s,y+5);g.fill();g.fillStyle='#fbf8f0';g.beginPath();g.moveTo(x-1,y+5-h);g.lineTo(x-4.4*s,y+5-h*.66);g.lineTo(x-1.6*s,y+5-h*.72);g.lineTo(x+.8*s,y+5-h*.6);g.lineTo(x+3.4*s,y+5-h*.7);g.fill()}
  else if(t==='hills'){g.fillStyle='rgba(40,30,18,.3)';g.beginPath();g.ellipse(x,y+3,11*s,8*s,0,Math.PI,0);g.fill();g.fillStyle='rgba(255,248,225,.3)';g.beginPath();g.ellipse(x-2*s,y+3,7.5*s,6*s,0,Math.PI,0);g.fill()}
  else if(t==='forest'){g.fillStyle='rgba(14,38,28,.55)';g.beginPath();g.ellipse(x+1,y+3,5*s,2.4*s,0,0,TAU);g.fill();g.fillStyle=o.v?'#2d5f41':'#3b7350';g.beginPath();g.moveTo(x,y-9*s);g.lineTo(x+5*s,y+3);g.lineTo(x-5*s,y+3);g.fill();g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.moveTo(x,y-9*s);g.lineTo(x-.5,y+3);g.lineTo(x-5*s,y+3);g.fill()}
  else if(t==='desert'){g.strokeStyle='rgba(110,74,30,.5)';g.lineWidth=1.7;g.beginPath();g.moveTo(x-10*s,y+2);g.quadraticCurveTo(x-3*s,y-6*s,x+3*s,y);g.quadraticCurveTo(x+6*s,y+2,x+10*s,y+1);g.stroke()}
  else if(t==='marsh'){g.strokeStyle='rgba(16,52,52,.65)';g.lineWidth=1.6;g.beginPath();for(const a of[-4,0,4]){g.moveTo(x+a*s,y+3);g.lineTo(x+a*1.5*s,y-6*s)}g.stroke();g.strokeStyle='rgba(150,220,215,.55)';g.beginPath();g.moveTo(x-8*s,y+5);g.lineTo(x+8*s,y+5);g.stroke()}
  else if(t==='tundra'){g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(x,y,9*s,3.4*s,0,0,TAU);g.fill();g.fillStyle='rgba(60,90,96,.4)';g.beginPath();g.moveTo(x+6,y-7*s);g.lineTo(x+9,y+1);g.lineTo(x+3,y+1);g.fill()}
  else if(t==='farm'){g.save();g.translate(x,y);g.rotate(-.3+o.v*.25);g.fillStyle='rgba(255,235,150,.36)';g.fillRect(-9*s,-6*s,18*s,12*s);g.strokeStyle='rgba(110,84,20,.4)';g.lineWidth=1.2;g.beginPath();for(let i=-6;i<=6;i+=3){g.moveTo(i*s,-6*s);g.lineTo(i*s,6*s)}g.stroke();g.restore()}
  else{g.strokeStyle='rgba(40,50,18,.35)';g.lineWidth=1.5;g.beginPath();for(const a of[-3,0,3]){g.moveTo(x+a,y+2);g.lineTo(x+a*1.7,y-4*s)}g.stroke()}}
function town(g,x,y,n,s,cap,c2,id,dev){const L=[[0,0,11],[-7,1.500,7],[7,1,8],[-3,4,6],[4,5,6],[-11,4,5],[11,4.500,5]].slice(0,n+(cap?2:0)).sort((a,b)=>a[1]-b[1]);g.fillStyle='rgba(6,22,25,.42)';g.beginPath();g.ellipse(x+1,y+4*s,(7+n*2.2)*s,(3.600+n*.6)*s,0,0,TAU);g.fill();
  for(const[a,b,h0]of L){const h=h0*(.75+((id*7+a*3)%5+5)%5*.1)*(dev>.4?.6:1)*s,w=5.400*s,X=x+a*s-w/2,Y=y+b*s;g.fillStyle=dev>.4?'#8d8272':'#f6f1e4';g.fillRect(X,Y-h,w*.6,h);g.fillStyle=dev>.4?'#5f574b':'#b9ae97';g.fillRect(X+w*.6,Y-h,w*.4,h);g.fillStyle=cap&&a===0?'#f2c25b':c2;g.beginPath();g.moveTo(X-.4,Y-h);g.lineTo(X+w*.5,Y-h-2.600*s);g.lineTo(X+w+.4,Y-h);g.fill()}
  if(cap){g.strokeStyle='#f4efe2';g.lineWidth=1.200*s;g.beginPath();g.moveTo(x,y-13*s);g.lineTo(x,y-20*s);g.stroke();g.fillStyle='#f2c25b';g.beginPath();g.moveTo(x,y-20*s);g.lineTo(x+7*s,y-17.600*s);g.lineTo(x,y-15.200*s);g.fill()}}
function fort(g,x,y,s){g.fillStyle='#d8cdb3';g.strokeStyle='rgba(8,26,29,.8)';g.lineWidth=1.200;g.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=(i%2?3.600:7)*s;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill();g.stroke()}
D.MapView=MapView;
})(globalThis.D=globalThis.D||{});
