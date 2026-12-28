/* ==== ground.js ==== Battlegrounds. Every fight gets its own ground: a layout picked from the terrain and the
   battle's seed, places worth holding, and two side orders. Rules only, no drawing, so headless runs agree. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,G=20,GX=W/G,GY=H/G,hyp=Math.hypot,M=D.Battle.prototype,TAU=Math.PI*2;
/* ---------- helpers ---------- */
const near=(pts,x,y)=>{let m=1e9;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],t=C(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1),d=(x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2;if(d<m)m=d}return Math.sqrt(m)};
const oval=(q,x,y)=>{const c=Math.cos(q.a||0),s=Math.sin(q.a||0),dx=x-q.x,dy=y-q.y,u=(dx*c+dy*s)/q.rx,v=(-dx*s+dy*c)/q.ry;return Math.sqrt(u*u+v*v)};
D.groundNear=near;D.groundOval=oval;
/* ---------- the painter's box each layout works with ---------- */
class Box{
  constructor(b,r){this.b=b;this.r=r;this.flip=r.chance(.5);const c=b.c;this.city=b.ty==='city';this.fort=b.ty==='fort';this.def=this.city||this.fort;this.end=this.city?[260,762]:this.fort?[260,600]:null;this.tr=c.terr||'plains';
    this.L=b.terra={hills:[],water:[],rock:[],roads:[],pads:[],fields:[],props:[],blocks:[],hedges:[],woods:[],sand:[],entries:null,sea:null};b.lanes=[];b.houses=[];this.sites=[]}
  X(x){return this.flip?W-x:x}
  A(a){return this.flip?Math.PI-a:a}
  J(v,d){return v+this.r.r(-d,d)}
  P(pts,d=0){return pts.map(([x,y])=>[this.X(this.J(x,d)),this.J(y,d*.6)])}
  hill(x,y,rx,ry,h=11,a=0){this.L.hills.push({x:this.X(x),y,rx,ry,h,a:this.flip?-a:a})}
  mesa(x,y,rx,ry,h=30,a=0){this.L.rock.push({x:this.X(x),y,rx,ry,h,a:this.flip?-a:a})}
  lake(x,y,rx,ry,a=0){this.L.water.push({x:this.X(x),y,rx,ry,a:this.flip?-a:a})}
  stream(pts,w){this.L.water.push({pts:this.P(pts),w})}
  road(pts,w=20,k='road'){const s=D.spline(pts);this.L.roads.push({pts:s.pts,w,k});return s}
  /* a lane is a road the enemy (or the convoy) follows */
  lane(pts,w=20,k='road',raw){const P=raw?pts:this.P(pts);if(this.end)P.push(this.end.slice());const s=D.spline(P);this.b.lanes.push(s);if(k)this.L.roads.push({pts:s.pts,w,k});return s}
  pad(x,y,w,h,a=0,k='concrete'){this.L.pads.push({x:this.X(x),y,w,h,a:this.flip?-a:a,k})}
  field(x,y,w,h,a,k){this.L.fields.push({x:this.X(x),y,w,h,a:this.flip?-a:a,k:k??this.r.i(0,4)})}
  wood(x,y,rx,ry,d=.8,a=0){this.L.woods.push({x:this.X(x),y,rx,ry,d,a:this.flip?-a:a})}
  hedge(x0,y0,x1,y1){this.L.hedges.push([this.X(x0),y0,this.X(x1),y1])}
  prop(k,x,y,a=0,s=1){this.L.props.push([k,this.X(x),y,this.flip?Math.PI-a:a,s])}
  /* solid things nobody walks or shoots through */
  block(k,x,y,w,h,a=0,o={}){this.L.blocks.push({k,x:this.X(x),y,w,h,a:this.flip?-a:a,...o})}
  /* buildings: cover for infantry, and they can be brought down */
  house(x,y,w,h,a=0,st='home',o={}){x=o.raw?x:this.X(x);if(x<16||x>W-16||y<16||y>H-12||this.b.houses.length>=88)return null;if(this.b.houses.some(q=>hyp(q[0]-x,q[1]-y)<(o.gap||25)))return null;if(this.wet(x,y)>-6||this.L.roads.some(q=>q.k!=='trail'&&near(q.pts,x,y)<q.w/2+7)||this.L.rock.some(q=>oval(q,x,y)<1.15))return null;if(this.end&&hyp(x-this.end[0],y-this.end[1])<(this.fort?106:60))return null;const scale=this.b.c.drill?1:D.fieldScale;
    const q=[x,y,w*scale,h*scale,o.k??this.r.i(0,3),this.flip&&!o.raw?-a:a];q.st=st;q.tall=o.tall||0;this.b.houses.push(q);return q}
  /* how far inside water a point is: above zero is wet. j bends the shore of ponds and lakes, for the eye only */
  wet(x,y,j=0){let m=-1e9;const s=this.L.sea;if(s)m=(s.side==='n'?s.at(x)-y:s.side==='w'?s.at(y)-x:x-(W-s.at(y)));for(const q of this.L.water)m=Math.max(m,q.pts?q.w-near(q.pts,x,y):(1-oval(q,x,y))*Math.min(q.rx,q.ry)+j);return m}
  /* houses in a row along a road */
  row(pts,off,step,st,p=.8,o={}){if(!this.b.c.drill)step*=.85;const S=pts.L?pts:{...D.spline(pts)};for(let s=o.from??20;s<S.L-(o.to??20);s+=step+this.r.r(-3,5)){const[x,y,a]=D.along(S,s);for(const k of o.side?[o.side]:[-1,1])if(this.r.chance(p)&&y>14&&y<H-10){const f=off+this.r.r(-2,3);this.house(x+Math.cos(a+1.571*k)*f,y+Math.sin(a+1.571*k)*f,this.r.i(15,20),this.r.i(13,17),a+(this.r.chance(.5)?1.571:0),st,{raw:1,...o})}}}
  scatter(n,f){for(let i=0;i<n;i++)f(this.r.r(24,W-24),this.r.r(30,H-30),i)}
}
/* ---------- the layouts ---------- */
const cold=t=>t==='tundra'||t==='mount',dry=t=>t==='desert';
const homes=t=>dry(t)?'adobe':cold(t)?'cabin':'home';
function wild(o,q=1){/* loose woods, knolls and stones that suit the terrain */
  const t=o.tr,r=o.r,n={forest:9,hills:4,plains:4,farm:3,marsh:5,mount:4,tundra:3,desert:2}[t]*q;
  for(let i=0;i<n;i++)o.wood(r.r(20,500),r.r(60,790),r.r(26,58),r.r(20,44),dry(t)?.3:.72,r.r(0,3));
  const h={hills:6,mount:5,desert:4,plains:2,farm:1,forest:2,tundra:3,marsh:0}[t];for(let i=0;i<h;i++)o.hill(r.r(30,490),r.r(110,700),r.r(38,78),r.r(30,52),r.r(8,15),r.r(0,3));
  o.L.stones=(o.L.stones||0)+{mount:26,hills:16,desert:15,tundra:11,forest:7,plains:6,farm:3,marsh:2}[t]}
const LAY={
 /* the old winding roads, kept for variety and for the drill */
 country:{n:['Long Meadow','Harrow Road','Three Lanes','Willow Reach'],s:'Open country and winding roads',build(o){const r=o.r,n=o.b.ty==='conv'?1:o.b.c.lanes||(o.def?r.i(2,3):3);
   for(let k=0;k<n;k++){const x0=n===1?260+r.r(-60,60):60+(400/(n-1))*k+r.r(-26,26),P=[[x0,-30]];for(let j=1;j<7;j++){const t=j/7,y=-30+t*((o.end?o.end[1]:H+30)+30);let x=x0+Math.sin(t*5+k*2.1+r.f()*.8)*44+r.r(-20,20);if(o.end)x=D.lerp(x,o.end[0],C((t-.55)/.45,0,1)*.9);P.push([C(x,36,W-36),y])}if(!o.end)P.push([C(x0+r.r(-50,50),50,W-50),H+30]);o.lane(P,20,'road',1)}
   wild(o,1.3);for(let i=0;i<4;i++)o.field(r.r(50,470),r.r(90,740),r.r(56,92),r.r(40,64),r.r(-.4,.4));const x=r.r(110,410),y=r.r(330,500);for(let i=0;i<7;i++)o.house(x+r.r(-62,62),y+r.r(-46,46),r.i(15,20),r.i(13,17),r.r(-.3,.3),homes(o.tr))}},
 crossroads:{n:['Halden Crossing','Market Cross','Linden Junction','Corvin Corners','Old Post Road'],s:'A market town around one crossroads',build(o){const r=o.r,cy=o.fort?330:o.city?420:410,cx=o.J(260,20),E=o.end;
   if(o.b.ty==='conv')o.lane([[cx+20,-30],[cx+40,170],[cx,cy-70],[cx,cy],[cx-10,cy+90],[cx-50,680],[cx-20,H+30]],22);
   else if(o.def){o.lane([[cx+30,-30],[cx+46,130],[cx,cy-90],[cx,cy+20],[E[0],(cy+E[1])/2+20]],22);o.lane([[-30,cy-190],[74,cy-150],[118,cy-10],[150,cy+100]],18);o.lane([[550,cy-150],[440,cy-120],[402,cy+16],[372,cy+110]],18)}
   else{o.lane([[cx-30,-30],[cx+30,170],[cx,cy-70],[cx,cy+70],[cx-30,650],[cx+26,H+30]],22);o.lane([[60,-30],[88,200],[70,cy],[96,640],[60,H+30]],16,'dirt');o.lane([[470,-30],[430,210],[452,cy],[420,620],[466,H+30]],16,'dirt')}
   const E1=o.road(o.P([[-30,cy+14],[120,cy-6],[cx,cy],[400,cy+10],[550,cy-12]]),20);o.pad(cx,cy,74,74,0,'plaza');o.prop('statue',cx,cy);
   o.row(o.b.lanes[0],25,30,homes(o.tr),.86,{from:170,to:o.def?170:150,tall:1});o.row(E1,25,30,homes(o.tr),.8,{from:70,to:70,tall:1});
   if(!dry(o.tr)&&!cold(o.tr))for(const[x,y]of[[90,cy-90],[430,cy+90],[100,cy+110],[410,cy-100]])o.field(o.J(x,12),o.J(y,12),r.r(66,96),r.r(46,66),r.r(-.2,.2));wild(o,.7)}},
 river:{n:['Tallow Bridge','Marrow Fords','Pell River','Greywater Crossing','Sable Bend'],s:'A wide river, few bridges',river:1,build(o){const r=o.r,y0=o.fort?330:o.city?400:410,t=r.r(-46,46);o.stream([[-30,y0+t],[90,y0-26],[190,y0+34],[300,y0-20],[410,y0+30],[550,y0-t]],25);
   const cr=o.b.ty==='conv'?[r.r(180,340)]:o.def?(r.chance(.5)?[120,400]:[90,260,430]):[92,260,428];cr.forEach((x,i)=>{x=o.J(x,16);const a=o.J(x,50),p=[[C(a,40,480),-30],[C(o.J(x,30),40,480),y0-170],[x,y0-62],[x,y0+6],[x,y0+62]];if(!o.end)p.push([C(o.J(x,40),40,480),y0+200],[C(o.J(a,40),40,480),H+30]);else p.push([D.lerp(x,o.end[0],.45),D.lerp(y0+62,o.end[1],.55)]);o.lane(p,i===1||cr.length<3?21:17,i===1||cr.length<3?'road':'dirt')});
   for(const s of[-1,1])for(let i=0;i<5;i++)o.wood(o.J(60+i*100,30),y0+s*r.r(58,82),r.r(18,34),r.r(12,20),.8);const hx=r.r(130,390);for(let i=0;i<6;i++)o.house(hx+r.r(-64,64),y0+r.r(78,130),r.i(15,20),r.i(13,17),r.r(-.2,.2),homes(o.tr));wild(o,.7);o.hill(r.r(60,460),y0-150,r.r(54,84),36,13);o.hill(r.r(60,460),y0+170,r.r(54,84),36,13)}},
 coast:{n:['Gull Point','Saltmarsh Beach','Cape Orrin','Breaker Sands','Longshore'],s:'Landing beaches under the dunes',coast:1,build(o){const r=o.r,N=D.noise('sea'+o.b.c.seed),north=o.def&&r.chance(.72);
   if(north){o.L.sea={side:'n',at:x=>112+N.fbm(x*.008,3,2)*52,edge:112};const xs=r.chance(.5)?[86,260,434]:[140,380];xs.forEach((x,i)=>{x=o.J(x,18);const y=o.L.sea.at(o.X(x))-4;o.lane([[x,y],[x+r.r(-16,16),y+70],[D.lerp(x,260,.2),y+190],[D.lerp(x,260,.45),D.lerp(y+190,o.end[1],.5)]],16,'dirt');o.prop('lander',x,y-14,-1.571);if(r.chance(.6))o.prop('lander',C(x+r.r(38,60),30,490),y-20,-1.571)});
     o.scatter(16,(x,i)=>o.prop('hog',x,o.L.sea.at(o.X(x))+r.r(12,46),r.r(0,3)));for(let i=0;i<5;i++)o.hill(o.J(50+i*105,20),o.J(218,16),r.r(38,56),r.r(16,24),r.r(9,14));o.L.sand.push({x:260,y:150,rx:420,ry:104});for(const x of[r.r(60,200),r.r(320,460)])o.house(x,o.J(262,8),18,16,0,'bunker')}
   else{const s=o.flip?'e':'w';o.L.sea={side:s,at:y=>84+N.fbm(y*.007,9,2)*56,edge:84};const n=o.b.ty==='conv'?[240]:o.def?[210,410]:[176,310,440];n.forEach((x,i)=>{const p=[[o.J(x+20,20),-30],[o.J(x,20),170],[o.J(x-6,18),390]];if(!o.end)p.push([o.J(x+10,18),600],[o.J(x,20),H+30]);else p.push([D.lerp(x,260,.5),D.lerp(390,o.end[1],.6)]);o.lane(p,i===0?20:16,i===0?'road':'dirt')});
     o.L.sand.push({x:s==='w'?92:W-92,y:410,rx:74,ry:560});for(let i=0;i<6;i++)o.hill(o.J(150,12),o.J(80+i*130,20),r.r(16,24),r.r(34,52),r.r(7,12));for(const y of[r.r(200,320),r.r(480,620)]){o.prop('pier',86,y,0);for(let i=0;i<5;i++)o.house(r.r(150,232),y+r.r(-50,50),r.i(15,19),r.i(13,16),r.r(-.2,.2),dry(o.tr)?'adobe':'cabin')}}
   wild(o,.55)}},
 pass:{n:['Ironback Pass','The Needle','Raven Gap','Stonegate','Widow’s Notch'],s:'Cliffs squeeze the fight into two gaps',build(o){const r=o.r,cy=o.fort?300:o.city?380:410,k=r.r(-20,20);
   o.mesa(6,cy-30+k,108,112,48,.1);o.mesa(0,cy+92+k,78,66,34);o.mesa(516,cy+16-k,110,118,52,-.1);o.mesa(520,cy-108-k,84,60,38);o.mesa(262,cy+r.r(-14,14),33,52,30,r.r(-.3,.3));o.mesa(o.J(60,20),70,60,34,26);o.mesa(o.J(460,20),64,58,32,26);if(!o.def)o.mesa(o.J(260,30),cy-250,40,26,22);
   const a=[[o.J(150,30),-30],[165,cy-170],[176,cy-60],[178,cy+40],[190,cy+150]],b=[[o.J(380,30),-30],[362,cy-170],[346,cy-60],[344,cy+40],[334,cy+150]];if(!o.end){a.push([170,650],[150,H+30]);b.push([350,650],[380,H+30])}if(o.b.ty==='conv')o.lane(r.chance(.5)?a:b,20,'dirt');else{o.lane(a,18,'dirt');o.lane(b,18,'dirt')}
   for(let i=0;i<6;i++)o.hill(r.chance(.5)?r.r(30,150):r.r(370,490),r.r(120,700),r.r(34,60),r.r(26,44),r.r(10,18));o.house(o.J(110,20),cy+190,18,16,.1,'cabin');o.house(o.J(410,20),cy-180,18,16,-.1,'cabin');o.house(o.J(130,14),cy-150,17,15,0,'bunker');wild(o,.8)}},
 airfield:{n:['Kestrel Airfield','Station Nine','Dunmore Strip','Field Ops Echo'],s:'Runway, hangars and very little cover',build(o){const r=o.r,x0=r.r(150,190),x1=r.r(210,250),E=o.end,run=[[x0,-30],[(x0+x1)/2,o.def?300:400]];if(!E)run.push([x1,H+30]);else run.push([x1,E[1]-130]);
   o.lane(run,48,'runway');if(o.b.ty!=='conv'){const t=[[430,-30],[424,190],[404,360]],u=[[52,-30],[60,220],[76,420]];if(!E){t.push([420,600],[440,H+30]);u.push([64,620],[60,H+30])}else{t.push([370,E[1]-150]);u.push([130,E[1]-130])}o.lane(t,18,'taxi');o.lane(u,15,'dirt')}
   const sp=o.b.lanes[0],at=f=>D.along(sp,sp.L*f),put=(f,d,q)=>{const[x,y,a]=at(f);return[x+Math.cos(a-1.571)*d,y+Math.sin(a-1.571)*d,a]};
   for(const f of[.2,.36,.52]){const[x,y,a]=put(f,(o.flip?-1:1)*r.r(98,112));o.L.blocks.push({k:'hangar',x,y,w:46,h:36,a:a+(o.flip?1.571:-1.571)});o.L.pads.push({x:x-(o.flip?-34:34),y,w:46,h:50,a:0,k:'concrete'})}
   for(let i=0;i<5;i++){const[x,y,a]=put(r.r(.1,.72),(o.flip?-1:1)*(r.chance(.6)?r.r(48,58):-r.r(48,60)));o.house(x,y,22,20,a+r.r(-.5,.5),'plane',{raw:1,gap:32})}
   const[tx,ty]=put(.64,(o.flip?-1:1)*88);o.house(tx,ty,15,15,0,'tower',{raw:1,tall:3});for(let i=0;i<4;i++){const[x,y]=put(.74,(o.flip?-1:1)*(84+i*24));o.house(x,y+(i%2)*22,17,17,0,'fuel',{raw:1,gap:22})}
   o.scatter(10,(x,y)=>o.prop(r.pick(['crate','barrier','drums']),x,y,r.r(0,3)));wild(o,.35)}},
 yard:{n:['Foundry Yards','Castor Freight','Block Nine Depot','Redfern Refinery'],s:'Freight trains, containers and fuel tanks',build(o){const r=o.r,E=o.end,oil=dry(o.tr)||r.chance(.3);
   const m=o.b.ty==='conv'?[250]:o.def?[110,390]:[84,268,446];m.forEach((x,i)=>{const p=[[o.J(x,14),-30],[o.J(x,10),180],[x,390]];if(!E)p.push([o.J(x,10),600],[o.J(x,14),H+30]);else p.push([D.lerp(x,260,.35),D.lerp(390,E[1],.55)]);o.lane(p,20)});
   const rx=[176,352].map(x=>o.J(x,8));for(const x of rx){if(o.b.ty==='conv'&&Math.abs(x-250)<40)continue;const x2=x+r.r(-14,14),yb=E?E[1]-(o.fort?120:90):H+30;o.L.roads.push({pts:D.spline(o.P([[x,-30],[x+(x2-x)*.4,yb*.4],[x2,yb]])).pts,w:9,k:'rail'});for(let y=o.J(120,20);y<yb-60;y+=r.pick([41,41,41,86]))o.block(oil&&r.chance(.5)?'tanker':'wagon',x+(x2-x)*(y/yb),y,38,14,1.571+(x2-x)/yb*-1,{v:r.i(0,3)})}
   for(const[x,y]of[[36,250],[36,470],[306,210],[306,520],[486,330],[226,640]]){if(E&&hyp(o.X(x)-E[0],y-E[1])<(o.fort?130:100))continue;const k=r.i(0,2);if(k===0)o.block('ware',o.J(x,6),o.J(y,20),44,62,0);else if(k===1)for(let i=0;i<6;i++)o.house(x+(i%2)*25-12,y+Math.floor(i/2)*26-26,20,14,0,'box',{gap:20,tall:r.i(0,2)});else for(let i=0;i<4;i++)o.house(x+(i%2)*28-14,y+Math.floor(i/2)*30-14,20,20,0,'fuel',{gap:24})}
   o.pad(260,410,W+80,H+80,0,oil?'grit':'grit');o.scatter(20,(x,y)=>o.prop(r.pick(['crate','drums','barrier','pallet']),x,y,r.r(0,3)));wild(o,.25)}},
 downtown:{n:['Harbor District','Ninth Avenue','Kingsway','Glass Quarter','Tower Row'],s:'City blocks. Every street is a firing lane',build(o){const r=o.r,E=o.end,ax=[96,260,424].map(x=>o.J(x,6)),cy=[150,318,o.def?470:486,652];
   if(o.b.ty==='conv')o.lane([[ax[1],-30],[ax[1],150],[ax[1],cy[1]],[ax[1],cy[2]],[ax[1],660],[ax[1],H+30]],28);
   else ax.forEach((x,i)=>{const p=[[x,-30],[x,cy[0]],[x,cy[1]]];if(!E)p.push([x,cy[2]],[x,cy[3]],[x,H+30]);else p.push([x,E[1]-190],[D.lerp(x,260,.62),E[1]-92]);o.lane(p,i===1?28:22)});
   for(const y of cy)if(!E||y<E[1]-110)o.road([[-30,y],[130,y],[390,y],[W+30,y]],20);o.pad(260,410,W+80,H+80,0,'paving');
   const X=[40,178,342,482],Y=[66,234,o.def?394:402,o.def?560:570,738];for(const x of X)for(const y of Y){if(E&&hyp(x-E[0],y-E[1])<(o.fort?150:120))continue;const k=r.f(),w=x===40||x===482?1:2,h=y===66||y===738?2:3;if(k<.13){o.pad(x,y,w*42,h*40,0,'lawn');o.wood(x,y,w*24,h*20,.75);continue}if(k<.22){o.pad(x,y,w*42,h*40,0,'concrete');for(let i=0;i<5;i++)o.prop('car',x+r.r(-22,22)*w*.7,y+r.r(-34,34),r.pick([0,1.571]));continue}
     for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(r.chance(.88))o.house(x+(i-(w-1)/2)*41+r.r(-2,2),y+(j-(h-1)/2)*40+r.r(-2,2),r.i(24,30),r.i(23,28),0,'block',{gap:30,tall:r.weighted([1,2,3,4],v=>[0,4,4,3,1.2][v])})}
   for(let i=0;i<16;i++)o.prop('car',r.pick(ax)+r.pick([-9,9]),r.r(40,H-120),1.571);o.scatter(8,(x,y)=>o.prop('barrier',x,y,r.r(0,3)))}},
 bocage:{n:['Hedgerow Country','Orrin Farm','Barley Hill','The Enclosures','Ashby Fields'],s:'Small fields behind thick hedges',build(o){const r=o.r,E=o.end,xs=[o.J(118,14),o.J(262,18),o.J(402,14)],yb=E?E[1]-(o.fort?110:80):H,ys=[];for(let y=o.J(96,20);y<yb-40;y+=r.r(104,138))ys.push(y);
   const l=o.b.ty==='conv'?[190]:o.def?[60,330]:[62,330,468];l.forEach((x,i)=>{const p=[[o.J(x,16),-30],[o.J(x,12),180],[o.J(x,12),380]];if(!E)p.push([o.J(x,14),600],[o.J(x,16),H+30]);else p.push([D.lerp(x,260,.4),D.lerp(380,E[1],.55)]);o.lane(p,16,'dirt')});
   for(let i=0;i<=ys.length;i++){const y0=i?ys[i-1]:-10,y1=ys[i]??yb;[0,...xs].forEach((x,j)=>{const x1=xs[j]??W;o.field((x+x1)/2,(y0+y1)/2,x1-x-22,y1-y0-22,r.r(-.03,.03))})}
   for(const y of ys)for(const[a,b]of[[0,xs[0]-20],[xs[0]+16,xs[1]-18],[xs[1]+18,xs[2]-16],[xs[2]+18,W]])if(r.chance(.76)){const g=r.r(.25,.75),m=D.lerp(a,b,g);o.hedge(a,y,m-15,y);o.hedge(m+15,y,b,y)}
   for(const x of xs)for(let i=0;i<=ys.length;i++){const a=(i?ys[i-1]:0)+16,b=(ys[i]??yb)-16;if(b-a>40&&r.chance(.72)){const m=D.lerp(a,b,r.r(.3,.7));o.hedge(x,a,x,m-15);o.hedge(x,m+15,x,b)}}
   for(let q=0;q<3;q++){const x=r.r(60,460),y=r.r(170,yb-90);o.house(x,y,20,16,0,'barn');o.house(x+31,y+5,17,15,0,'home');o.house(x+6,y+29,13,13,0,'silo',{gap:20});o.prop('hay',x-20,y+22);o.prop('hay',x-26,y+10)}
   o.scatter(12,(x,y)=>o.prop('hay',x,y,r.r(0,3)));wild(o,.3)}},
 delta:{n:['Heron Flats','The Causeways','Blackreed Delta','Mirefield'],s:'Causeways between open water',river:1,build(o){const r=o.r,E=o.end;
   const l=o.b.ty==='conv'?[o.J(260,50)]:o.def?[92,262,430]:[84,262,440];const cy=o.fort?300:400;
   for(const[x,y,a,b]of[[178,cy-150,50,62],[346,cy-140,52,66],[26,cy-60,40,66],[178,cy+26,48,60],[350,cy+20,50,64],[500,cy-40,40,74],[176,cy+176,46,46],[356,cy+180,48,48],[262,90,44,34]]){if(E&&hyp(o.X(x)-E[0],y-E[1])<(o.fort?170:140))continue;o.lake(o.J(x,8),o.J(y,14),a+r.r(-6,6),b+r.r(-8,8),r.r(-.3,.3))}
   l.forEach(x=>{const p=[[o.J(x,16),-30],[x,cy-190],[o.J(x,10),cy-60],[x,cy+80]];if(!E)p.push([o.J(x,12),cy+230],[o.J(x,16),H+30]);else p.push([D.lerp(x,260,.55),D.lerp(cy+80,E[1],.55)]);o.lane(p,18,'dirt')});o.road(o.P([[-20,cy-46],[92,cy-52],[262,cy-56],[430,cy-50],[540,cy-44]]),14,'dirt');o.road(o.P([[-20,cy+104],[92,cy+100],[262,cy+102],[430,cy+104],[540,cy+100]]),14,'dirt');
   for(let i=0;i<6;i++)o.house(r.r(60,460),r.pick([cy-50,cy+104,cy-200])+r.r(-26,26),r.i(14,18),r.i(13,16),r.r(-.2,.2),'stilt');o.L.reeds=1;wild(o,.8)}},
 canyon:{n:['Red Mesa','Sunken Wells','Vulture Rocks','The Kiln'],s:'Mesas break the desert into canyons',build(o){const r=o.r,E=o.end,cy=o.fort?300:400;
   o.mesa(o.J(92,12),cy-160,62,50,34,.3);o.mesa(o.J(414,12),cy-150,70,46,38,-.2);o.mesa(o.J(258,14),cy-20,42,62,42,r.r(-.4,.4));o.mesa(o.J(70,10),cy+74,52,44,28);o.mesa(o.J(452,10),cy+60,56,48,32);if(!o.def){o.mesa(o.J(200,14),cy+222,40,30,24);o.mesa(o.J(330,14),cy-262,40,28,24)}
   const l=o.b.ty==='conv'?[178]:[176,346];l.forEach(x=>{const p=[[o.J(x+(x-260)*.5,14),-30],[o.J(x,10),cy-210],[x,cy-90],[x,cy+40],[o.J(x,10),cy+160]];if(!E)p.push([o.J(x+(x-260)*.3,14),cy+290],[o.J(x,20),H+30]);else p.push([D.lerp(x,260,.6),D.lerp(cy+160,E[1],.5)]);o.lane(p,18,'dirt')});
   if(!E||o.city){const ox=r.chance(.5)?120:400,oy=cy+(o.city?210:-290);o.lake(ox,oy,30,20);for(let i=0;i<9;i++)o.prop('palm',ox+r.r(-52,52),oy+r.r(-36,36),0,r.r(.8,1.2))}
   const hx=r.r(130,390);for(let i=0;i<8;i++)o.house(hx+r.r(-70,70),cy+r.r(110,170),r.i(15,20),r.i(14,18),r.r(-.1,.1),'adobe');for(let i=0;i<4;i++)o.house(r.r(60,460),r.r(110,240),r.i(14,18),r.i(13,17),r.r(-.2,.2),'ruin');for(let i=0;i<5;i++)o.hill(r.r(40,480),r.r(120,700),r.r(50,90),r.r(22,36),r.r(7,12),r.r(-.4,.4));wild(o,.6)}},
 timber:{n:['Blackwood','Logger’s Cut','Fallow Pines','Hollow Creek'],s:'Deep woods with a few clearings',build(o){const r=o.r,E=o.end,cy=o.fort?300:400;
   for(let i=0;i<26;i++)o.wood(20+(i%5)*120+r.r(-34,34),60+Math.floor(i/5)*140+r.r(-40,40),r.r(48,72),r.r(40,60),.86,r.r(0,3));
   const l=o.b.ty==='conv'?[230]:o.def?[130,390]:[100,270,430];l.forEach((x,i)=>{const p=[[o.J(x,20),-30],[o.J(x+40,20),150],[o.J(x-34,16),cy-60],[o.J(x+22,16),cy+90]];if(!E)p.push([o.J(x-20,16),cy+240],[o.J(x,20),H+30]);else p.push([D.lerp(x,260,.5),D.lerp(cy+90,E[1],.55)]);o.lane(p,16,'dirt')});
   o.L.clear=[[o.X(r.r(120,220)),cy-150,58],[o.X(r.r(300,400)),cy+10,64],[o.X(r.r(110,230)),cy+150,56]];if(!E)o.L.clear.push([o.X(r.r(270,400)),cy+280,54]);
   for(const[x,y]of o.L.clear){const X=o.flip?W-x:x;o.house(X+r.r(-20,20),y-18,18,15,r.r(-.2,.2),'cabin');for(let i=0;i<3;i++)o.prop('logs',X+r.r(-38,38),y+r.r(-8,34),r.r(0,3));for(let i=0;i<7;i++)o.prop('stump',X+r.r(-54,54),y+r.r(-50,50))}
   o.stream([[-20,cy-70],[100,cy-100],[220,cy-60],[330,cy-92],[430,cy-50],[540,cy-80]],9);o.hill(r.r(80,440),cy-230,70,44,14);o.hill(r.r(80,440),cy+80,70,40,12);o.L.stones=8}},
 ridge:{n:['Hill 214','The Sawtooth','Barrow Ridge','Old Front Line'],s:'Old trenches along the high ground',build(o){const r=o.r,E=o.end,cy=o.fort?310:400,k=r.r(-24,24);
   for(let i=0;i<7;i++)o.hill(20+i*80,cy+k*Math.sin(i*1.3)+r.r(-10,10),62,r.r(38,50),r.r(14,20),r.r(-.2,.2));o.hill(r.r(80,440),cy-220,80,38,12);o.hill(r.r(80,440),cy+210,80,38,12);
   const l=o.b.ty==='conv'?[250]:o.def?[120,280,430]:[90,270,440];l.forEach(x=>{const p=[[o.J(x,24),-30],[o.J(x,20),cy-180],[o.J(x,12),cy],[o.J(x,20),cy+150]];if(!E)p.push([o.J(x,20),cy+280],[o.J(x,24),H+30]);else p.push([D.lerp(x,260,.6),D.lerp(cy+150,E[1],.5)]);o.lane(p,15,'dirt')});
   o.L.trenches=[];for(let i=0;i<4;i++){const x=70+i*122+r.r(-14,14),y=cy+k*Math.sin(i*2)*.6+r.r(-24,24);o.L.trenches.push([o.X(x-38),y+r.r(-8,8),o.X(x+38),y+r.r(-8,8)])}
   for(const[x,y]of[[r.r(60,180),cy-34],[r.r(330,460),cy+30]])o.house(x,y,19,16,0,'bunker');for(let i=0;i<26;i++)o.prop('crater',r.r(30,490),cy+r.r(-170,170),0,r.r(.7,1.5));for(let i=0;i<20;i++)o.prop('snag',r.r(30,490),cy+r.r(-160,160),0,r.r(.8,1.2));for(let i=0;i<8;i++)o.prop('wire',r.r(60,460),cy+r.pick([-66,66])+r.r(-14,14),r.r(-.2,.2));wild(o,.45)}}
};
D.GROUND=LAY;
/* ---------- the region shows on the field ----------
   Mountains crowd in from the sides of a mountain region, hill country rolls, and water lies in the low ground almost
   everywhere. It fills what the layout left open, with dice of its own: roads, houses and strongpoints stay where they were. */
const WET={plains:[.45,1.4],farm:[.45,1.6],forest:[.45,1.6],hills:[.45,1.3],mount:[.42,1],tundra:[.28,1.6],marsh:[0,2.4],desert:[0,.5]};/* chance of a brook, how many ponds */
const BROOK={country:1,crossroads:1,ridge:1,pass:.8,bocage:.7};
function relief(o){
  const b=o.b,L=o.L,t=o.tr,c=b.c,ty=b.ty;L.fords=[];if(c.drill||c.relief===false)return;
  const r=new D.Rng('relief:'+c.seed),K=[],keep=(x,y,R)=>K.push([x,y,R]),[pb,pn]=WET[t]||[0,0];
  if(o.end)keep(o.end[0],o.end[1],o.fort?118:68);if(ty==='field'){keep(260,782,76);keep(260,38,76)}
  if(ty==='skir')for(const x of[112,260,408])keep(x,410,66);
  if(ty==='conq')for(const[y,w]of[[572,70],[345,90],[118,1]])for(const x of[260-w,260,260+w])keep(x,y,64);
  for(const[x,y]of SPOT[ty]||[]){keep(x,y,58);keep(W-x,y,58)}
  /* the free space around a point */
  const line=q=>[[q[0],q[1]],[q[2],q[3]]],gap=(x,y,rocks=1)=>{let m=-o.wet(x,y)-10;for(const q of K)m=Math.min(m,hyp(x-q[0],y-q[1])-q[2]);for(const q of L.roads)m=Math.min(m,near(q.pts,x,y)-q.w/2-7);for(const q of L.blocks)m=Math.min(m,hyp(x-q.x,y-q.y)-Math.max(q.w,q.h)*.6-5);for(const h of b.houses)m=Math.min(m,hyp(x-h[0],y-h[1])-20);for(const q of L.hedges)m=Math.min(m,near(line(q),x,y)-9);for(const q of L.trenches||[])m=Math.min(m,near(line(q),x,y)-24);if(rocks)for(const q of L.rock)m=Math.min(m,(oval(q,x,y)-1.1)*Math.min(q.rx,q.ry));return m};
  const best=(n,f,rocks,ok)=>{let m=0,B=null;for(let i=0;i<n;i++){const[x,y]=f(),g=gap(x,y,rocks);if(g>m&&(!ok||ok(x,y))){m=g;B=[x,y]}}return B&&[...B,m]};
  /* a brook people can wade, with a bridge on every road and two shallow fords for wheels and tracks */
  let st=L.water.find(q=>q.pts&&q.w<14);
  if(!L.sea&&!L.water.some(q=>q.pts)&&r.chance(c.river===true?1:c.river===false?pb*.4:pb)&&r.chance(BROOK[L.k]||0)){
    const three=ty==='skir'&&b.lanes.length>2,y0=three?r.r(388,424):ty==='conq'?458:ty==='fort'?r.r(268,300):ty==='city'?r.r(296,336):r.pick([336,484])+r.r(-10,10),p=r.r(0,6),A=r.r(7,14),P=[];for(let x=-34;x<=560;x+=54)P.push([x,y0+Math.sin(x*.012+p)*A+r.r(-5,5)]);
    st={pts:P,w:r.r(8,10.5)};L.water.push(st);L.brook=1;b.houses=b.houses.filter(h=>near(P,h[0],h[1])>st.w+17)}
  if(st){const S=D.spline(st.pts);for(let i=0;i<2;i++){let m=22,F=null;for(let q=0;q<18;q++){const p=D.along(S,S.L*r.r(.1,.9));let g=Math.min(p[0]-30,W-30-p[0]);for(const z of L.roads)g=Math.min(g,near(z.pts,p[0],p[1])-z.w/2);for(const f of L.fords)g=Math.min(g,hyp(f.x-p[0],f.y-p[1])*.5);for(const z of L.rock)g=Math.min(g,(oval(z,p[0],p[1])-1.2)*Math.min(z.rx,z.ry));if(g>m){m=g;F=p}}if(F)L.fords.push({x:F[0],y:F[1],r:25,a:F[2]})}}
  if(t==='mount'){L.snow=36;/* every cliff becomes a crag */for(const q of L.rock){q.p=1;q.h*=1.3}
    const n=L.rock.length>4?1:ty==='conv'?2:3,far=(x,y)=>!L.rock.some(q=>hyp(q.x-x,q.y-y)<Math.max(q.rx,q.ry)*.9);
    for(const s of[0,1])for(let i=0;i<n;i++){const B=best(36,()=>{const x=r.r(-34,62);return[s?W-x:x,r.r(10,800)]},0,far);if(B&&B[2]>28){const R=Math.min(B[2],100)*.94;L.rock.push({x:B[0],y:B[1],rx:R,ry:R*r.r(1.02,1.2),h:R*r.r(.82,1)+(B[1]<430?10:0),a:r.r(-.4,.4),p:1})}}
    for(let i=0;i<2;i++){const B=best(24,()=>[r.r(110,410),i?r.r(450,690):r.r(90,330)],1);if(B&&B[2]>20){const R=Math.min(B[2],42)*.9;L.rock.push({x:B[0],y:B[1],rx:R,ry:R*r.r(.9,1.1),h:R*r.r(.72,.9),a:r.r(-.6,.6),p:1})}}}
  if(t==='hills'||t==='mount')for(let i=0;i<(t==='hills'?6:2);i++)L.hills.push({x:r.r(30,490),y:r.r(110,710),rx:r.r(66,112),ry:r.r(46,76),h:r.r(12,17),a:r.r(-.7,.7)});
  if(L.k==='downtown'){for(const p of L.pads)if(p.k==='lawn'&&r.chance(.75))L.water.push({x:p.x,y:p.y,rx:Math.min(26,p.w*.3),ry:Math.min(26,p.h*.27),a:0,pond:1});return}
  /* one lake where the map shows one, and ponds */
  const lake=c.lake??r.chance({desert:0,marsh:.1}[t]??.25),pool=(R0,R1)=>{const B=best(R1>50?60:22,()=>[r.r(4,516),r.r(70,700)],1);if(!B||B[2]<R0)return 0;const R=Math.min(B[2],R1);L.water.push({x:B[0],y:B[1],rx:R*r.r(1,1.22),ry:R*r.r(.84,1),a:r.r(-.5,.5),pond:1});return R};
  if(lake&&!L.sea)L.lake=pool(26,84)>40;for(let i=0,n=Math.floor(pn)+(r.chance(pn%1)?1:0);i<n;i++)pool(15,r.r(22,38))}
/* which layouts suit which terrain */
const FITS={plains:{crossroads:3,airfield:2,yard:2,river:2,ridge:2,bocage:1,country:1},farm:{bocage:4,crossroads:3,river:2,ridge:1,country:1,airfield:.7},forest:{timber:5,river:2,ridge:1.5,crossroads:1,pass:.8},hills:{ridge:4,pass:2,river:2,crossroads:1.4,timber:1,yard:1},mount:{pass:5,ridge:2,river:1.4,airfield:.6,crossroads:.7},desert:{canyon:4.5,airfield:2,yard:2.4,crossroads:1.6,ridge:1.2},tundra:{airfield:2,pass:2,ridge:2,yard:2,timber:2,river:1.6,crossroads:1},marsh:{delta:5,river:2,timber:1.2,coast:1}};
D.groundFor=function(c,ty){if(c.drill)return'country';if(c.ground&&LAY[c.ground])return c.ground;const r=new D.Rng('ground:'+c.seed+ty),t=c.terr||'plains',w={...(FITS[t]||FITS.plains)};
  if(c.coast)w.coast=(w.coast||0)+3;else if(ty&&c.coast===undefined&&t!=='mount'&&t!=='tundra')w.coast=(w.coast||0)+.9;if(c.city)w.downtown=(w.downtown||0)+(ty==='city'||ty==='conq'?5:3);else if(ty==='city')w.downtown=1.2;
  if(c.river===true)for(const k in w)w[k]*=LAY[k].river?9:.35;if(c.river===true&&!w.river)w.river=6;if(c.river===false)for(const k in w)if(LAY[k].river)w[k]=0;
  return r.weighted(Object.keys(w),k=>w[k])};
D.groundName=function(c,ty){const k=D.groundFor(c,ty),r=new D.Rng('name:'+c.seed);return{k,n:r.pick(LAY[k].n),s:LAY[k].s}};
/* ---------- from shapes to the grid the engine walks on ---------- */
M.map=function(){
  const c=this.c,r=this.r,k=this.ground=D.groundFor(c,this.ty),o=new Box(this,r),g=this.g=new Uint8Array(GX*GY),L=this.terra,tr=o.tr,N=D.noise('bm'+c.seed);
  L.k=k;L.n=new D.Rng('name:'+c.seed).pick(LAY[k].n);L.where=c.place||'';L.s=LAY[k].s;L.tr=tr;L.flip=o.flip;this.town=()=>{};
  LAY[k].build(o);relief(o);const at=(x,y)=>{const a=Math.floor(x/G),b=Math.floor(y/G);return a<0||b<0||a>=GX||b>=GY?-1:b*GX+a};
  for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){const X=x*G+10,Y=y*G+10,i=y*GX+x;let v=0;
    if(L.hills.some(q=>oval(q,X,Y)<.74))v=2;
    if(L.woods.some(q=>oval(q,X,Y)<1&&N.n2(X*.055+3,Y*.055)*.5+.5<q.d)&&!(L.clear||[]).some(q=>hyp(q[0]-X,q[1]-Y)<q[2]))v=1;
    if(tr==='marsh'&&!v&&N.n2(x*.22+70,y*.22)>.05)v=6;
    if(L.rock.some(q=>oval(q,X,Y)<1+N.n2(X*.03,Y*.03)*.2))v=7;
    const w=o.wet(X,Y);if(w>-3)v=L.fords.some(f=>hyp(f.x-X,f.y-Y)<f.r)?6:3;else if(w>-14&&v===7&&!L.rock.length)v=0;g[i]=v}
  for(let i=0;i<(L.stones||0);i++){const j=at(r.r(20,W-20),r.r(40,H-40));if(j>=0&&g[j]===0)g[j]=7}
  for(const q of L.hedges){const n=Math.ceil(hyp(q[2]-q[0],q[3]-q[1])/8);for(let i=0;i<=n;i++){const j=at(D.lerp(q[0],q[2],i/n),D.lerp(q[1],q[3],i/n));if(j>=0&&g[j]!==3)g[j]=1}}
  /* roads run over everything. Where a proper road meets water there is a bridge */
  this.river=null;this.bridges=[];const rv=L.water.find(q=>q.pts);if(rv){const R=[];const S=D.spline(rv.pts);for(let s=0;s<=S.L;s+=20){const p=D.along(S,s);R.push([p[0],p[1]])}this.river=R;L.river={pts:S.pts,w:rv.w};rv.pts=S.pts}
  for(const q of L.roads){if(q.k==='rail')continue;let on=null;q.pts.forEach(([x,y],i)=>{const e=Math.max(6,q.w/2-3);for(const d of e>14?[0,-9,9,-e,e]:[0,-e,e]){const a=q.pts[Math.max(0,i-1)],b=q.pts[Math.min(q.pts.length-1,i+1)],h=Math.atan2(b[1]-a[1],b[0]-a[0])+1.571,j=at(x+Math.cos(h)*d,y+Math.sin(h)*d);if(j>=0)g[j]=5}
      if(rv&&y>0&&y<H){const wet=rv.w-near(rv.pts,x,y)>-2;if(wet){on=on||[[x,y],[x,y]];on[1]=[x,y]}else if(on){this.span(on);on=null}}});if(on)this.span(on)}
  this.bridges=this.bridges.filter((p,i,a)=>!a.some((q,j)=>j<i&&hyp(p[0]-q[0],p[1]-q[1])<20));
  for(const q of L.blocks){const c=Math.cos(q.a),s=Math.sin(q.a);for(let a=-q.w/2+3;a<=q.w/2-3;a+=6)for(let b=-q.h/2+3;b<=q.h/2-3;b+=6){const j=at(q.x+a*c-b*s,q.y+a*s+b*c);if(j>=0&&g[j]!==5&&g[j]!==3)g[j]=7}}
  this.houses=this.houses.filter(h=>{const j=at(h[0],h[1]);if(j<0||g[j]===3||g[j]===5||g[j]===7)return false;g[j]=4;return true});
  L.wet=(x,y,j)=>o.wet(x,y,j);this.pathways=o;
};
M.span=function([a,b]){const dx=b[0]-a[0],dy=b[1]-a[1],len=C(hyp(dx,dy)+16,40,110);this.bridges.push([(a[0]+b[0])/2,(a[1]+b[1])/2-len/2+8,len,Math.atan2(dx,Math.max(8,Math.abs(dy)))*(dy<0?-1:1)]);(this.terra.bridges=this.terra.bridges||[]).push({x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,l:hyp(dx,dy)+20,a:Math.atan2(dy,dx)})};
/* ---------- nobody may be walled in ---------- */
function open(b,pts){
  const g=b.g,seen=new Uint8Array(g.length),q=[],id=(x,y)=>C(Math.floor(y/G),0,GY-1)*GX+C(Math.floor(x/G),0,GX-1),pass=i=>g[i]!==3&&g[i]!==7;
  const flood=i=>{if(seen[i])return;seen[i]=1;q.push(i);while(q.length){const j=q.pop(),x=j%GX,y=(j-x)/GX;for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=y+c;if(u<0||v<0||u>=GX||v>=GY)continue;const k=v*GX+u;if(!seen[k]&&pass(k)){seen[k]=1;q.push(k)}}}};
  const[sx,sy]=pts[0];flood(id(sx,sy));
  for(const[x,y]of pts.slice(1)){if(seen[id(x,y)])continue;/* clear a track straight to the nearest reachable cell */let m=1e9,t=-1;for(let i=0;i<g.length;i++)if(seen[i]){const d=hyp((i%GX)*G+10-x,Math.floor(i/GX)*G+10-y);if(d<m){m=d;t=i}}
    const X=(t%GX)*G+10,Y=Math.floor(t/GX)*G+10,n=Math.ceil(m/7);for(let i=0;i<=n;i++){const j=id(D.lerp(x,X,i/n),D.lerp(y,Y,i/n));if(g[j]===3)g[j]=5;else if(g[j]===7)g[j]=0}b.terra.blocks=b.terra.blocks.filter(q=>g[id(q.x,q.y)]===7);flood(id(x,y))}
}
/* ---------- places worth holding ---------- */
D.SITE={
 depot:{n:'Supply depot',s:'Supply arrives faster',icon:'m',c:'#ffd27a'},
 radio:{n:'Radio mast',s:'Strikes and orders recharge a third faster',icon:'news',c:'#8fd8ff'},
 aid:{n:'Field hospital',s:'Heals your infantry nearby',icon:'health',c:'#8ff0b5'},
 guns:{n:'Gun battery',s:'Shells the enemy every few seconds',icon:'strike',c:'#ffa27a'}
};
const SPOT={city:[[112,440],[410,400]],fort:[[124,400],[398,380]],field:[[104,410],[416,410]],conq:[[118,452],[402,236]],conv:[[128,300],[392,540]]};
function placeSites(b){
  b.sites=[];const L=SPOT[b.ty];if(b.c.drill||b.c.sites===false||!b.pathways)return;const r=new D.Rng('site:'+b.c.seed),kinds=r.shuffle(Object.keys(D.SITE));
  if(b.ty==='skir'){b.posts.forEach((p,i)=>{p.site=kinds[i];b.sites.push({k:kinds[i],x:p.x,y:p.y,r:60,o:-1,v:0,post:i})});return}
  if(!L)return;const flip=r.chance(.5),bad=(x,y)=>{let n=0;for(let a=-40;a<=40;a+=20)for(let c=-40;c<=40;c+=20){const v=b.cell(x+a,y+c);n+=v===3?3:v===7?2:v===4?1.2:v===1?.4:0}return n+(b.lanes.some(l=>near(l.pts,x,y)<26)?3:0)};
  L.forEach(([x,y],i)=>{x=flip?W-x:x;let best=[x,y],m=1e9;for(let q=0;q<46;q++){const X=C(x+r.r(-1,1)*(q?86:0),52,W-52),Y=y+(b.ty==='field'?0:r.r(-1,1)*(q?64:0)),s=bad(X,Y)+hyp(X-x,Y-y)*.03+(b.posts&&b.ty==='conq'&&b.posts.some(p=>hyp(p.x-X,p.y-Y)<112)?6:0)+(b.sites.some(z=>hyp(z.x-X,z.y-Y)<130)?9:0);if(s<m){m=s;best=[X,Y]}}
    const own=b.ty==='conq'?1:-1;b.sites.push({k:kinds[i],x:Math.round(best[0]),y:Math.round(best[1]),r:46,o:own,v:own===1?-1:0,cd:4})});
  for(const s of b.sites)clearing(b,s.x,s.y,38)}
function clearing(b,x,y,R){for(let j=0;j<GY;j++)for(let i=0;i<GX;i++)if(hyp(i*G+10-x,j*G+10-y)<R&&[1,3,4,6,7].includes(b.g[j*GX+i]))b.g[j*GX+i]=0;b.houses=b.houses.filter(h=>hyp(h[0]-x,h[1]-y)>R);b.terra.blocks=b.terra.blocks.filter(h=>hyp(h.x-x,h.y-y)>R+14)}
const scenery=M.scenery;M.scenery=function(){
  if(!this.terra)return scenery.call(this);
  const keep=[];if(this.core)keep.push([this.core.x,this.core.y,this.core.fort?98:54]);if(this.hq)for(const h of this.hq)keep.push([h.x,h.y,50]);if(this.posts)for(const p of this.posts)keep.push([p.x,p.y,p.site?40:36]);
  for(const[x,y,R]of keep){clearing(this,x,y,R)}
  /* the rescue drill has marked places: keep them open */if(this.c.drill){for(let j=0;j<GY;j++)for(let i=0;i<GX;i++)if(j*G>=330&&j*G<=510&&this.g[j*GX+i]!==5)this.g[j*GX+i]=0;this.houses=this.houses.filter(h=>h[1]<320||h[1]>524)}placeSites(this);if(this.posts)for(const p of this.posts){const s=this.sites.find(z=>z.x===p.x&&z.y===p.y);if(s)p.site=s.k}
  const goals=[this.end0(),...this.lanes.map(l=>{const p=l.pts.find(q=>q[1]>12&&q[0]>12&&q[0]<W-12&&q[1]<H-12)||[260,30];return p}),...(this.hq||[]).map(h=>[h.x,h.y]),...(this.posts||[]).map(h=>[h.x,h.y]),...this.sites.map(h=>[h.x,h.y]),[260,30],[260,790]];open(this,goals);
  this.flow={};scenery.call(this);
};
M.end0=function(){return this.core?[this.core.x,this.core.y-(this.core.fort?100:50)]:this.hq?[this.hq[0].x,this.hq[0].y-46]:[260,790]};
/* old trenches belong to nobody: whoever is in them has the cover */
const init=D.squads.init;D.squads.init=b=>{init(b);if(b.terra?.trenches&&!b.c.drill)for(const[x0,y0,x1,y1]of b.terra.trenches){const a={x:x0,y:y0},z={x:x1,y:y1},n=6;let bad=0;for(let i=0;i<=n;i++)if([3,4,7].includes(b.cell(D.lerp(x0,x1,i/n),D.lerp(y0,y1,i/n))))bad++;if(!bad)b.trenches.push({a,z,s:-1,hp:100})}orders(b)};
/* ---------- side orders: two per battle, worth something afterwards ---------- */
D.ORDERS={
 hold:{n:b=>'Hold the '+D.SITE[b.sites[0].k].n.toLowerCase()+' at the end',ok:b=>b.sites.length>0&&b.ty!=='skir',done:b=>b.sites[0].o===0,now:b=>b.sites[0].o===0},
 both:{n:()=>'Capture both strongpoints',ok:b=>b.sites.length>1&&b.ty!=='skir',done:b=>b.capd?.size>=2,now:b=>b.capd?.size>=2},
 fast:{n:b=>'Win inside '+clock(b.par),ok:b=>['field','conq','skir'].includes(b.ty),done:b=>b.t<=b.par,fail:b=>b.t>b.par},
 few:{n:()=>'Lose no more than three squads',ok:()=>true,done:b=>b.lostN[0]<=3,fail:b=>b.lostN[0]>3},
 armor:{n:()=>'Destroy three armored vehicles',ok:b=>b.c.sides[1].units.filter(u=>['arm','ifv','art','battery'].includes(u.t)).length>=2,done:b=>(b.armorK||0)>=3,now:b=>(b.armorK||0)>=3},
 sky:{n:()=>'Shoot down two aircraft',ok:b=>b.c.sides[1].units.filter(u=>['air','helo','scout','swarm'].includes(u.t)).length>=2,done:b=>(b.airK||0)>=2,now:b=>(b.airK||0)>=2},
 wall:{n:b=>'Keep the '+(b.ty==='fort'?'fort':'city')+' above 70',ok:b=>!!b.core&&!b.c.endless,done:b=>b.core.hp>70,fail:b=>b.core.hp<=70},
 trucks:{n:()=>'Bring five trucks through',ok:b=>b.ty==='conv',done:b=>b.arr>=5,now:b=>b.arr>=5,fail:b=>b.lostT>1},
 save:{n:()=>'Rescue two wounded squads',ok:b=>b.ros[0].some(u=>u.t==='med'),done:b=>b.stats[0].rescued>=2,now:b=>b.stats[0].rescued>=2}
};
const clock=t=>Math.floor(t/60)+':'+String(Math.round(t%60)).padStart(2,'0');
function orders(b){b.orders=[];b.par={field:150,conq:170,skir:95}[b.ty]||0;if(b.c.drill||b.c.endless||b.c.me!==0)return;const r=new D.Rng('orders:'+b.c.seed),K=Object.keys(D.ORDERS).filter(k=>D.ORDERS[k].ok(b)),first=r.pick(K.filter(k=>['hold','both','trucks','fast'].includes(k)).concat(K.length?[]:['few']))||'few';b.orders=[first,r.pick(K.filter(k=>k!==first&&!(first==='hold'&&k==='both')&&!(first==='both'&&k==='hold')))].filter(Boolean).map(k=>({k,n:D.ORDERS[k].n(b),st:0}))}
/* st: 0 open, 1 done, -1 missed */
D.orderState=b=>{for(const o of b.orders||[]){const q=D.ORDERS[o.k];o.st=b.phase==='end'?(b.win===0&&q.done(b)?1:-1):q.fail?.(b)?-1:q.now?.(b)?1:0}return b.orders||[]};
const die=M.die;M.die=function(v,s,u){if(s===0&&v.s===1){if(v.ar===2||['ifv','art','battery'].includes(v.t))this.armorK=(this.armorK||0)+1;if(v.k==='air')this.airK=(this.airK||0)+1}return die.call(this,v,s,u)};
/* ---------- holding a place pays ---------- */
function shell(b,z,s){let t=null,m=1e9;for(const u of b.units)if(u.s!==s&&u.hp>0&&u.k!=='air'&&u.y>0&&u.y<H&&u.x>0&&u.x<W&&!(u.ls<0)){const d=hyp(u.x-z.x,u.y-z.y)-(u.ar===2?60:0);if(d<330&&d>40&&d<m){m=d;t=u}}if(!t)return false;const f=.9+m/420;b.proj.push({x:z.x,y:z.y,tx:t.x+b.r.r(-11,11),ty:t.y+b.r.r(-11,11),t:f,T:f,dm:46,spl:30,s,vs:[1,1,.7,0],arc:1,u:null,g:null});b.emit('boomout',{x:z.x,y:z.y,a:Math.atan2(t.y-z.y,t.x-z.x),r:12,site:1});return true}
M.siteTick=function(dt){for(const z of this.sites){
    if(z.post!==undefined){z.o=this.posts[z.post].o;z.v=this.posts[z.post].v}
    else{let a=0,c=0;for(const u of this.units)if(u.hp>0&&u.k!=='air'&&u.t!=='trk'&&!u.down&&(u.x-z.x)**2+(u.y-z.y)**2<z.r*z.r){if(u.s)c+=u.capture||1;else a+=u.capture||1}const n=C(a,0,4)-C(c,0,4);z.busy=a>0&&c>0;
      if(n){z.v=C(z.v+n*dt*.085,-1,1);const o=z.v>=1?0:z.v<=-1?1:z.o;if(o!==z.o){z.o=o;if(o===0)(this.capd=this.capd||new Set()).add(z.k);this.supply[o]+=25;this.emit('site',{x:z.x,y:z.y,s:o,site:z.k})}}}
    if(z.o<0)continue;const s=z.o;
    if(z.k==='depot')this.supply[s]+=1.35*dt;
    else if(z.k==='radio'){if(s===0){for(const k in this.cd)if(this.cd[k]>0)this.cd[k]=Math.max(0,this.cd[k]-dt*.34)}else for(const k in this.cd1)this.cd1[k]-=dt*.34}
    else if(z.k==='aid'){if(this.tk%15===0)for(const u of this.units)if(u.s===s&&u.hp>0&&u.ar===0&&u.hp<u.mx&&hyp(u.x-z.x,u.y-z.y)<100){u.hp=Math.min(u.mx,u.hp+u.mx*.014);if(u.sup)u.sup*=.8;if(this.tk%60===0)this.emit('heal',{x:u.x,y:u.y})}}
    else if(z.k==='guns'){z.cd=(z.cd??3)-dt;if(z.cd<=0)z.cd=shell(this,z,s)?6.4:1}}};
const step=M.step;M.step=function(dt){step.call(this,dt);if(this.phase==='fight'&&this.sites?.length)this.siteTick(dt)};
const report=D.fieldReport;D.fieldReport=b=>{const L=report(b);if(b.terra)L.unshift(b.terra.n+(b.terra.where?', '+b.terra.where:'')+' · '+b.terra.s);if(b.sites?.length)L.push('Strongpoints held at the end '+b.sites.filter(z=>z.o===0).length+' / '+b.sites.filter(z=>z.o===1).length);return L};
/* finished orders make better soldiers: experience, and a little strength back */
const finish=M.finish;M.finish=function(w,why){if(this.phase==='end')return;finish.call(this,w,why);const o=this.out;if(!o||!this.orders?.length)return;const n=D.orderState(this).filter(q=>q.st===1).length;o.orders=this.orders.map(q=>({n:q.n,ok:q.st===1}));if(n)for(const u of this.c.sides[0].units){if(o.xp[u.i]!==undefined)o.xp[u.i]+=n*3;if(o.hp[u.i]>0)o.hp[u.i]=C(o.hp[u.i]+n*.04,0,1)}};
})(globalThis.D=globalThis.D||{});
