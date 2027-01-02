/* ==== maps2030.js ==== Six new battlegrounds (2030): a high-rise district, a neon strip, a container port, a power station,
   a walled compound and a stronghold in the rock. Rules only, built with the same box of parts as ground.js.
   What they look like is in mapview2030.js. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,hyp=Math.hypot,LAY=D.GROUND;if(!LAY)return;
const clear=(o,x,y,R)=>{const E=o.end;return !E||hyp(o.X(x)-E[0],y-E[1])>R+(o.fort?84:44)};
/* block: only where the landmark leaves room */
const solid=(o,k,x,y,w,h,a=0,q={})=>{if(clear(o,x,y,Math.max(w,h)*.6))o.block(k,x,y,w,h,a,q)};
const last=o=>o.end?o.end[1]-(o.fort?118:70):H+30;
/* roads that end at the landmark when there is one */
const down=(o,x,y)=>o.end?[[D.lerp(x,o.end[0],.5),D.lerp(y,o.end[1],.6)]]:[[x,660],[x,H+30]];
Object.assign(LAY,{
 /* towers, a plaza, and one avenue that cuts across the grid */
 skyline:{n:['Meridian Heights','Sapphire Row','Crown Plaza','Vantage District','Silverline'],s:'High-rises around a plaza. Streets like canyons',city:1,still:1,build(o){const r=o.r,E=o.end,ty=o.b.ty,ax=[88,262,436],cy=[172,o.fort?330:402,o.def?(o.fort?452:560):640];
   if(ty==='conv')o.lane([[262,-30],[262,172],[262,330],[262,500],[262,660],[262,H+30]],30);
   else{o.lane([[262,-30],[262,172],[262,330],...(E?[[262,E[1]-190],[260,E[1]-94]]:[[262,500],[262,660],[262,H+30]])],30);o.lane([[88,-30],[88,172],[88,330],...down(o,88,470)],20);o.lane([[436,-30],[436,172],[436,330],...down(o,436,470)],20)}
   for(const y of cy)if(!E||y<E[1]-100)o.road([[-30,y],[130,y],[390,y],[W+30,y]],20);
   /* the avenue that does not care about the grid */if(ty!=='conv'&&!o.fort)o.road(o.P([[-30,70],[88,172],[200,300],[262,402]]),16);if(!o.def)o.road(o.P([[262,402],[330,500],[436,640],[550,740]]),16);
   o.pad(260,410,W+80,H+80,0,'paving');const py=cy[1];o.pad(262,py,132,112,0,'plaza');o.prop('statue',262,py);
   for(const[x,y]of[[203,py-44],[321,py-44],[203,py+44],[321,py+44]]){o.prop('planter',x,y,r.r(0,3))}
   /* towers stand where they always stood */const T=[[176,py-98,0],[348,py-96,1],[178,py+96,2],[346,py+98,0]];T.forEach(([x,y,v],i)=>solid(o,'spire'+v,x,y,42,42,0,{v:i}));
   const X=[38,134,176,218,306,348,390,484],Y=[52,92,130,214,254,292,334,452,492,530,600,686,728,768];
   for(const x of X)for(const y of Y){if(E&&!clear(o,x,y,o.fort?66:58)||T.some(q=>hyp(q[0]-x,q[1]-y)<42)||Math.abs(x-262)<70&&Math.abs(y-py)<60)continue;const k=r.f();if(k<.17){if(k<.06)o.prop('car',x+r.r(-8,8),y,r.pick([0,1.571]));continue}o.house(x+r.r(-2,2),y+r.r(-2,2),r.i(25,30),r.i(24,28),0,'block',{gap:30,tall:r.weighted([1,2,3,4],v=>[0,2,4,4,2.4][v])})}
   for(let i=0;i<22;i++)o.prop('car',r.pick(ax)+r.pick([-8,8]),r.r(30,last(o)-20),1.571);o.scatter(7,(x,y)=>o.prop('barrier',x,y,r.r(0,3)))}},
 /* one street that never goes dark */
 strip:{n:['Neon Mile','Mirage Row','The Lucky Strip','Electric Avenue'],s:'A wide boulevard between hotels and neon signs',city:1,still:1,build(o){const r=o.r,E=o.end,ty=o.b.ty,mid=[[262,-30],[258,150],[266,320]];
   o.lane(E?[...mid,[262,E[1]-170],[260,E[1]-92]]:[...mid,[256,500],[264,660],[260,H+30]],40);
   if(ty!=='conv'){o.lane([[66,-30],[70,200],[74,380],...down(o,72,520)],17);o.lane([[456,-30],[452,200],[448,380],...down(o,450,520)],17)}
   const cs=[118,o.fort?300:330,o.def?(o.fort?430:520):556];for(const y of cs)if(!E||y<E[1]-96)o.road([[-30,y],[130,y],[390,y],[W+30,y]],17);
   o.pad(260,410,W+80,H+80,0,'paving');
   /* landmarks first: a wheel, a pyramid, a hotel like a sail */const y0=o.fort?206:224;solid(o,'wheel',166,y0+4,58,14);solid(o,'pyramid',360,y0-2,58,54);solid(o,'hotel',360,o.def?y0+214:y0+222,62,34);if(!o.def)solid(o,'hotel',164,656,62,34);
   o.lake(164,y0+62,26,13);o.lake(364,y0+62,24,13);if(!E)o.lake(360,706,26,14);
   const X=[24,120,162,204,320,362,404,500],Y=[40,80,160,262,296,372,412,452,492,600,640,690,732,772];
   for(const x of X)for(const y of Y){if(E&&!clear(o,x,y,o.fort?66:58)||r.chance(.3)||o.L.blocks.some(q=>Math.abs(q.x-o.X(x))<q.w/2+17&&Math.abs(q.y-y)<q.h/2+17))continue;const edge=x===204||x===320;o.house(x+r.r(-2,2),y+r.r(-2,2),r.i(25,30),r.i(23,27),0,'block',{gap:30,tall:edge?r.pick([2,2,3,3,4]):r.pick([1,1,2])})}
   for(let y=46;y<last(o)-10;y+=33)for(const s of[-1,1])if(!cs.some(c=>Math.abs(c-y)<16))o.prop('palm',262+s*25.5,y+r.r(-3,3),0,r.r(.72,.92));
   for(const y of[96,352,498,704])if(y<last(o)-20)for(const s of[-1,1])if(r.chance(.8))o.prop('bill',262+s*33,y,s>0?Math.PI:0);
   for(let i=0;i<30;i++)o.prop('car',262+r.pick([-14,-5,5,14]),r.r(20,last(o)-16),1.571);for(let i=0;i<8;i++)o.prop('car',r.pick([66,456])+r.pick([-6,6]),r.r(30,last(o)),1.571)}},
 /* ships, cranes, and streets made of containers */
 port:{n:['Harbor 9','Graypoint Terminal','Kestrel Docks','Pier Forty'],s:'Cranes, warehouses and streets of containers',still:1,sea:1,build(o){const r=o.r,E=o.end,ty=o.b.ty,Q=70;
   o.L.sea={side:o.flip?'e':'w',at:()=>Q,edge:Q,quay:1};
   const xs=ty==='conv'?[300]:o.def?[150,420]:[146,300,452];xs.forEach((x,i)=>o.lane([[x,-30],[x,190],[x,390],...down(o,x,540)],i===1||xs.length<2?22:20));
   for(const y of o.def?[150,o.fort?400:470]:[150,410,668])if(!E||y<E[1]-100)o.road(o.P([[Q+14,y],[200,y],[380,y],[W+30,y]]),18);
   o.L.roads.push({pts:D.spline(o.P([[226,-30],[226,300],[226,Math.min(last(o),620)],[226,last(o)]])).pts,w:9,k:'rail'});
   o.pad(260,410,W+80,H+80,0,'concrete');for(const y of[92,300,o.def?520:556,730])solid(o,'crane',Q+26,y,36,28);
   /* stacks in rows, with lanes wide enough for a truck between them */
   const rows=[[186,1],[262,1],[346,0],[392,1]];for(const[x,dbl]of rows)for(let y=44;y<last(o)-30;y+=27){if(r.chance(.34)||!clear(o,x,y,60)||[150,410,668].some(c=>Math.abs(c-y)<20))continue;if(r.chance(.16)){solid(o,'cont',x,y,38,17,0,{v:r.i(0,3)});y+=6;continue}for(const d of dbl?[-11,11]:[0])o.house(x+d,y,20,13,0,'box',{gap:20,tall:r.weighted([0,1,2],v=>[2,3,2][v])})}
   for(const[x,y]of[[498,82],[498,250],[496,o.def?404:520],[498,742]])solid(o,'ware',x,y,44,62);
   for(let y=80;y<last(o)-30;y+=118)for(const x of[118,324])o.prop('flood',x,y,0);
   for(let i=0;i<5;i++)o.prop('stacker',r.pick([128,324,420]),r.r(60,last(o)-40),r.pick([0,1.571,3.14]));o.scatter(18,(x,y)=>o.prop(r.pick(['crate','pallet','drums','barrier']),x,y,r.r(0,3)))}},
 /* steam, chimneys, pylons */
 plant:{n:['Northgate Power','Calder Station','Ember Ridge Works','Unit Four'],s:'Cooling towers, turbine halls and pipes',still:1,build(o){const r=o.r,E=o.end,ty=o.b.ty,y0=o.fort?0:20;
   const xs=ty==='conv'?[256]:o.def?[256,452]:[40,256,452];xs.forEach((x,i)=>o.lane([[x,-30],[x,170],[x,360],...down(o,x,520)],x===256?22:17,x===256?'road':'dirt'));
   for(const y of o.def?[o.fort?330:440]:[190,440,650])if(!E||y<E[1]-100)o.road([[-30,y],[130,y],[390,y],[W+30,y]],17);
   o.pad(260,410,W+80,H+80,0,'grit');o.pad(146,y0+290,188,210,0,'concrete');o.pad(356,y0+300,150,210,0,'concrete');
   solid(o,'cooling',112,y0+248,76,76);solid(o,'cooling',146,y0+346,76,76);solid(o,'turbine',356,y0+274,62,112);solid(o,'stack',302,y0+238,15,15);solid(o,'stack',302,y0+274,15,15);if(!o.def){solid(o,'turbine',150,566,112,54);solid(o,'stack',218,540,15,15)}
   for(const[x,y]of[[404,y0+214],[404,y0+246],[404,y0+340],[380,540],[404,566]])o.house(x,y,20,20,0,'fuel',{gap:24});
   for(const[x,y,w,a]of[[306,y0+332,52,1.571],[210,y0+208,58,0],[352,y0+366,66,0],[330,512,62,0]])solid(o,'pipes',x,y,w,9,a);
   for(let i=0;i<3;i++)for(let j=0;j<2;j++)o.prop('trafo',392+i*26,(o.def?y0+390:482)+j*24,0);for(const[x,y]of[[432,y0+86],[438,y0+186],[432,o.def?y0+300:590],[438,706]])if(y<last(o))o.prop('pylon',x,y,0);
   for(const[x,y]of[[84,104],[160,110],[196,130],[340,110],[380,90],[90,700],[150,720],[330,700],[390,730]])if(clear(o,x,y,40))o.house(x+r.r(-8,8),y+r.r(-8,8),r.i(22,27),r.i(21,25),0,'block',{gap:30,tall:r.pick([1,1,2])});
   for(let y=90;y<last(o)-20;y+=150)for(const x of[78,300])o.prop('flood',x,y,0);o.hill(470,o.def?250:330,40,52,9);o.scatter(16,(x,y)=>o.prop(r.pick(['drums','crate','barrier','pallet']),x,y,r.r(0,3)))}},
 /* four walls, and everything outside them wants in */
 compound:{n:['Camp Ironwood','Fort Mercer','Saltlake Compound','Outpost Juniper'],s:'A walled base with gates and guard towers',still:1,build(o){const r=o.r,E=o.end,ty=o.b.ty,dry=o.tr==='desert';
   const R=o.city?{x0:96,x1:424,y0:560,y1:H+40}:o.fort?{x0:-20,x1:W+20,y0:424,y1:425}:{x0:112,x1:408,y0:306,y1:540},gx=o.city?[170,350]:o.fort?[96,260,424]:[260],xs=ty==='conv'?[260]:o.def?(o.city?[170,350]:[96,424]):[62,260,458];o.L.yardR=R;
   xs.forEach(x=>o.lane([[x,-30],[x+r.r(-16,16),170],[x,E?R.y0-70:300],...(E?[[x,R.y0+20],[D.lerp(x,E[0],.5),D.lerp(R.y0+20,E[1],.55)]]:[[x,430],[x,560],[x+r.r(-14,14),690],[x,H+30]])],x===260?20:16,x===260?'road':'dirt'));
   if(!E)o.road([[-30,424],[112,424],[260,424],[408,424],[W+30,424]],16,'dirt');
   /* wall, left open at every gate */const side=(x0,y0,x1,y1,gates)=>{const L=hyp(x1-x0,y1-y0),n=Math.round(L/38),a=Math.atan2(y1-y0,x1-x0);for(let i=0;i<n;i++){const f=(i+.5)/n,x=D.lerp(x0,x1,f),y=D.lerp(y0,y1,f);if(x<6||x>W-6||y>H+6||gates.some(g=>hyp(g[0]-x,g[1]-y)<32))continue;o.L.blocks.push({k:'wall',x,y,w:L/n+1,h:10,a})}};
   const north=gx.map(x=>[x,R.y0]);side(R.x0,R.y0,R.x1,R.y0,north);if(!o.fort){side(R.x0,R.y0,R.x0,R.y1,[[R.x0,424]]);side(R.x1,R.y0,R.x1,R.y1,[[R.x1,424]])}if(!E)side(R.x0,R.y1,R.x1,R.y1,[[260,R.y1]]);
   const post=(x,y)=>{if(x>4&&x<W-4&&y<H-10)o.L.blocks.push({k:'watch',x,y,w:17,h:17,a:0})};if(!o.fort){post(R.x0+9,R.y0+16);post(R.x1-9,R.y0+16);if(!E){post(R.x0+9,R.y1-16);post(R.x1-9,R.y1-16)}}for(const x of gx){post(x-40,R.y0+15);if(gx.length<3)post(x+40,R.y0+15)}
   o.pad((R.x0+R.x1)/2,o.fort?520:(R.y0+Math.min(R.y1,H))/2,o.fort?460:R.x1-R.x0-10,o.fort?180:Math.min(R.y1,H)-R.y0-10,0,'concrete');
   if(!E){o.prop('pad',340,372,0);for(const[x,y]of[[146,344],[146,380],[146,478],[146,512],[374,478],[374,512],[222,512]])o.house(x,y,26,22,0,'block',{gap:30,tall:x===222?2:1});for(let i=0;i<4;i++)o.prop('car',190+i*13,350,1.571);o.prop('flood',232,372,0);o.prop('flood',300,486,0)}
   else if(o.city){for(const[x,y]of[[126,610],[126,650],[126,700],[394,610],[394,650],[394,700]])o.house(x,y,26,22,0,'block',{gap:30,tall:1});o.prop('pad',260,646,0);o.prop('flood',210,612,0);o.prop('flood',310,612,0)}
   for(let i=0;i<5;i++)o.hill(r.chance(.5)?r.r(20,90):r.r(430,500),r.r(110,720),r.r(34,56),r.r(26,40),r.r(8,14));for(const[x,y]of[[70,190],[440,210],[190,160],[330,140]])if(r.chance(.8))o.house(x+r.r(-20,20),y+r.r(-20,20),19,16,r.r(-.2,.2),dry?'adobe':'home');if(!o.def)for(const[x,y]of[[150,650],[380,670],[330,730]])o.house(x+r.r(-16,16),y+r.r(-16,16),19,16,r.r(-.2,.2),dry?'adobe':'home');
   o.L.stones=dry?12:5;for(let i=0;i<(dry?4:8);i++)o.wood(r.chance(.5)?r.r(20,80):r.r(440,500),r.r(80,760),r.r(24,40),r.r(20,34),dry?.3:.7);for(let i=0;i<10;i++)o.prop(r.pick(['wire','hog']),r.r(90,430),R.y0-r.r(34,64),r.r(-.3,.3))}},
 /* the mountain is the fortress */
 caves:{n:['The Hollow','Serpent Gate','Karak Stronghold','Blackrock Warren'],s:'Cave mouths in the rock, and guns in front of them',still:1,build(o){const r=o.r,E=o.end,cy=o.fort?300:400,l=o.b.ty==='conv'?[182]:[182,344];
   /* the wall of rock, broken where the roads go through */o.mesa(40,92,96,66,44,.05);o.mesa(262,70,46,58,46,0);o.mesa(486,92,98,68,46,-.06);if(o.b.ty==='field'){o.L.rock.splice(-2,1)}
   o.mesa(60,cy-96,70,52,34,.3);o.mesa(470,cy-90,72,50,36,-.25);o.mesa(262,cy-30,34,48,34,r.r(-.3,.3));o.mesa(36,cy+96,52,46,26);o.mesa(490,cy+90,50,48,28);if(!o.def){o.mesa(170,cy+218,40,28,22);o.mesa(372,cy+236,42,28,22)}
   l.forEach(x=>o.lane([[x+(x-260)*.2,-30],[x,90],[x+(x-260)*.16,cy-170],[x,cy-60],[x+(x-260)*.1,cy+70],...(E?[[D.lerp(x,260,.6),D.lerp(cy+70,E[1],.55)]]:[[x,cy+230],[x+(x-260)*.3,H+30]])],18,'dirt'));
   /* mouths: props against the foot of the rock */for(const[x,y,a]of[[112,150,.45],[410,152,-.45],[262,134,0]]){if(x===262&&o.b.ty==='field')continue;o.prop('cave',x,y,a)}
   for(const[x,y]of[[140,cy-150],[384,cy-148],[262,cy-110]])o.house(x,y,19,16,0,'bunker');
   o.L.trenches=[[o.X(108),232,o.X(178),238],[o.X(350),236,o.X(420),230]];for(let i=0;i<7;i++)o.house(r.r(120,400),cy+r.r(118,190),r.i(15,20),r.i(14,18),r.r(-.1,.1),'adobe');for(let i=0;i<3;i++)o.house(r.r(90,430),r.r(190,240),r.i(14,18),r.i(13,17),r.r(-.2,.2),'ruin');
   for(let i=0;i<5;i++)o.hill(r.r(60,460),r.r(200,700),r.r(44,80),r.r(22,34),r.r(7,12),r.r(-.4,.4));for(let i=0;i<14;i++)o.prop('crater',r.r(60,460),r.r(180,620),0,r.r(.6,1.3));o.prop('drums',150,178);o.prop('crate',372,180);o.prop('crate',386,188);o.L.stones=18;for(let i=0;i<6;i++)o.wood(r.r(30,490),r.r(300,780),r.r(26,46),r.r(20,34),o.tr==='desert'?.3:.6)}}
});
D.NEW2030=['skyline','strip','port','plant','compound','caves'];
/* how much a battleground helps (+) or hurts (-) your side, measured over some hundred battles each, so the odds on the card stay true */
D.lieOf=(k,o)=>{const i=Object.keys(LAY).indexOf(k);if(D.LIE)for(const ty in o)D.LIE[ty][i]=o[ty]};
for(const[k,o]of Object.entries({skyline:{city:-.83,fort:-1.06,conq:.03,field:-.08,skir:.54,conv:-1.47},strip:{city:-.79,fort:-1.46,conq:-.09,field:.03,skir:.37,conv:-1.46},port:{city:-.67,fort:-1.05,conq:-.25,field:.25,skir:.44,conv:-1.54},plant:{city:-.49,fort:-.5,conq:.28,field:.18,skir:.08,conv:-1.11},compound:{city:-.5,fort:-.87,conq:-.35,field:-.11,skir:-.02,conv:-1.45},caves:{city:.29,fort:.32,conq:.22,field:-.2,skir:.37,conv:-.8}}))D.lieOf(k,o);
/* ---------- where the campaign uses them ---------- */
const NEWFIT={plains:{plant:.9,compound:.9},farm:{plant:.8,compound:.6},forest:{compound:.7},hills:{compound:.9,caves:.7},mount:{caves:2,compound:.5},desert:{caves:1.6,compound:1.5},tundra:{compound:1,plant:.6},marsh:{}};
const ground=D.groundFor;D.groundFor=function(c,ty){const k=ground(c,ty);if(c.drill||c.ground&&LAY[c.ground]||c.old2030)return k;
  const t=c.terr||'plains',w={...(NEWFIT[t]||{}),old:c.city?2.6:6};if(c.city||ty==='city'&&k==='downtown'){w.skyline=2.4;w.strip=t==='desert'||t==='plains'?1.5:.7}if(c.coast&&t!=='mount')w.port=c.city?2.6:1.8;
  /* water on the map means water on the field */if(c.river===true)return k;const r=new D.Rng('ground2030:'+c.seed+ty),q=r.weighted(Object.keys(w),z=>w[z]);return q==='old'?k:q};
})(globalThis.D=globalThis.D||{});
