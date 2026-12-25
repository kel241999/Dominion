/* ==== art.js ==== */
/* art: flags, icons and every unit sprite, all drawn in code */
(function(D){'use strict';
/* ---------- flags ---------- */
D.flagSVG=function(f,w=60,h=40){const{a,b,c}=f,R=(x,y,W,H,k)=>`<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${k}"/>`;let s=R(0,0,60,40,a);
  switch(f.t){case'h3':s+=R(0,13.3,60,13.4,b)+(f.f?R(0,26.6,60,13.4,c):'');break;case'v3':s+=R(20,0,20,40,b)+(f.f?R(40,0,20,40,c):'');break;case'h2':s+=R(0,20,60,20,b);break;case'cross':s+=R(17,0,9,40,b)+R(0,15.5,60,9,b)+R(19.5,0,4,40,c)+R(0,18,60,4,c);break;case'salt':s+=`<path d="M0 0L60 40M60 0L0 40" stroke="${b}" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" stroke="${c}" stroke-width="3"/>`;break;case'chev':s+=R(0,20,60,20,b)+`<path d="M0 0L27 20L0 40Z" fill="${c}"/>`;break;case'cant':s+=[1,3].map(i=>R(0,i*8,60,8,b)).join('')+R(0,0,26,24,c);break;case'disc':s+=`<circle cx="${f.f?24:30}" cy="20" r="11" fill="${b}"/>`;break;case'bend':s+=`<path d="M-4 40L44 -4H60L12 44Z" fill="${b}"/><path d="M2 42L52 -4H57L7 46Z" fill="${c}"/>`;break;case'quart':s+=R(30,0,30,20,b)+R(0,20,30,20,b);break;case'bars':s+=[0,1,2,3].map(i=>R(i*15+7.5,0,7.5,40,b)).join('');break;case'edge':s+=R(0,0,17,40,b)+R(17,0,3,40,c)}
  const cx=f.t==='cant'?13:f.t==='chev'?9.5:f.t==='edge'?8.5:f.t==='disc'&&f.f?24:f.t==='cross'?42:30,cy=f.t==='cant'?12:20,z=['cant','chev','edge'].includes(f.t)?.62:f.t==='cross'?.6:1,on=f.t==='disc'?a:f.t==='h3'||f.t==='v3'?c===b?a:c:['cant','chev'].includes(f.t)?b:f.t==='edge'?a:f.t==='h2'||f.t==='quart'?c:b;
  const E={star:`<path d="M0-9L2.4-2.9 8.6-2.8 3.8 1.2 5.4 7.3 0 3.8-5.4 7.3-3.8 1.2-8.6-2.8-2.4-2.9Z"/>`,sun:`<circle r="4.6"/>`+[...Array(8)].map((_,i)=>`<path d="M-1.5-6L0-9.5 1.5-6Z" transform="rotate(${i*45})"/>`).join(''),ring:`<path d="M0-8a8 8 0 1 0 .01 0ZM0-4.6a4.6 4.6 0 1 1-.01 0Z" fill-rule="evenodd"/>`,tower:`<path d="M-6-8h3v2h1.7v-2h2.6v2H3v-2h3v6l-1.6 1.5V8h-8.8V-.5L-6-2Z"/>`,leaf:`<path d="M0-9C6-4 6 3 0 9-6 3-6-4 0-9Z"/>`,wave:`<path d="M-11-3.500q2.750-4.500 5.500 0t5.500 0 5.500 0 5.500 0M-11 4q2.750-4.500 5.500 0t5.500 0 5.500 0 5.500 0" fill="none" stroke="${on}" stroke-width="2.800"/>`,gear:`<path d="M-2-9h4l.6 2.6 2.4 1L7.2-7 9-4 7-2.2v3L9 4 7.2 7 5 5.6l-2.4 1L2 9h-4l-.6-2.4-2.4-1L-7.2 7-9 4l2-2.2v-3L-9-4l1.8-3L-5-5.4l2.4-1ZM0-3a3 3 0 1 0 .01 0Z" fill-rule="evenodd"/>`,dia:`<path d="M0-9.5L7 0 0 9.5-7 0Z"/>`,three:`<circle cx="-7" r="2.7"/><circle r="2.7"/><circle cx="7" r="2.7"/>`,none:''};
  return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" width="${w}" height="${h}">${s}<g transform="translate(${cx} ${cy}) scale(${z})" fill="${on}">${f.t==='salt'?'':E[f.e]}</g></svg>`};
const fc=new Map();
D.flagURI=f=>{const k=JSON.stringify(f);if(!fc.has(k))fc.set(k,'data:image/svg+xml,'+encodeURIComponent(D.flagSVG(f,120,80)));return fc.get(k)};
const im=new Map();
D.flagImg=f=>{const k=D.flagURI(f);if(!im.has(k)){const i=new Image();i.src=k;im.set(k,i)}return im.get(k)};
/* ---------- icons: 24 grid, one stroke weight ---------- */
const I={world:'M12 3a9 9 0 1 0 .01 0ZM3 12h18M12 3c3 2.6 4 5.6 4 9s-1 6.400-4 9c-3-2.600-4-5.600-4-9s1-6.400 4-9Z',gov:'M3 9.500 12 4l9 5.500ZM5 10v8M9.700 10v8M14.300 10v8M19 10v8M3 20h18',econ:'M4 20V12M9.300 20V8M14.700 20v-6M20 20V4M3 20h18',mil:'M12 3l7.500 2.600v5.600c0 4.700-3 7.900-7.500 9.800-4.500-1.900-7.500-5.100-7.500-9.800V5.600ZM8.500 13l3.500-3 3.500 3',news:'M4 5h13v14H6a2 2 0 0 1-2-2ZM17 9h3v8a2 2 0 0 1-2 2M7 8.500h7M7 12h7M7 15.500h4',
 pause:'M8 5v14M16 5v14',play:'M8 5l11 7-11 7Z',ff:'M4 6l8 6-8 6ZM12 6l8 6-8 6Z',menu:'M4 7h16M4 12h16M4 17h16',x:'M6 6l12 12M18 6L6 18',back:'M14.500 5l-7 7 7 7',next:'M9.500 5l7 7-7 7',lens:'M12 4l9 4.700-9 4.700-9-4.700ZM3.500 13l8.500 4.500 8.500-4.500',council:'M12 3a3 3 0 1 0 .01 0ZM5 8.500a2.500 2.500 0 1 0 .01 0ZM19 8.500a2.500 2.500 0 1 0 .01 0ZM4 20c0-3.300 3.400-5.500 8-5.500s8 2.200 8 5.500Z',home:'M12 5v3M12 16v3M5 12h3M16 12h3M12 9a3 3 0 1 0 .01 0Z',
 war:'M5 4l10.500 10.500M19 4L8.500 14.500M4 16l4 4M6 18l-2.500 2.500M20 16l-4 4M18 18l2.500 2.500',peace:'M5 20C6 12 11 6 20 4c-1 7-5 12-12 12.500M5 20l7-8',trade:'M4 8.500h14M14.500 5L18 8.500 14.500 12M20 15.500H6M9.500 12L6 15.500 9.500 19',ally:'M9 7.500a4.500 4.500 0 1 0 .01 0ZM15 7.500a4.500 4.500 0 1 0 .01 0Z',ban:'M12 4a8 8 0 1 0 .01 0ZM6.500 6.500l11 11',eye:'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9.200a2.800 2.800 0 1 0 .01 0Z',gift:'M4 10h16v10H4ZM3 7h18v3H3ZM12 7v13M12 7C9 7 7.500 5.800 7.500 4.600S10 3 12 7c2-4 4.500-3.600 4.500-2.400S15 7 12 7',mail:'M3.500 6h17v12h-17ZM4 6.500l8 6.500 8-6.500',lock:'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3',hammer:'M13 5l6 6-2.500 2.500-6-6ZM11.500 9.500L4 17l3 3 7.500-7.500M13 5l-3-1.500L7.500 6',vote:'M4 13h16v7H4ZM8 13l1-9h6l1 9M10.500 8.500l1.200 1.200 2-2.200',gavel:'M8 8l5-5 5 5-5 5ZM10.500 10.500L4 17l2.500 2.500 6.500-6.500M13 20h8',sound:'M4 9.500h3.500L12 5.500v13L7.500 14.500H4ZM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',mute:'M4 9.500h3.500L12 5.500v13L7.500 14.500H4ZM16 9.500l5 5M21 9.500l-5 5',trash:'M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13M10.500 10.500v6M13.500 10.500v6',down:'M12 4v11M7.500 11L12 15.500 16.500 11M5 19.500h14',up:'M12 16V5M7.500 9L12 4.500 16.500 9M5 19.500h14',dice:'M5 5h14v14H5ZM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01',plus:'M12 5v14M5 12h14',minus:'M5 12h14',check:'M5 12.500l4.500 4.500L19 7.500',search:'M10.500 4a6.500 6.500 0 1 0 .01 0ZM15.500 15.500L20.500 20.500',pin:'M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11ZM12 7.500a2.500 2.500 0 1 0 .01 0Z',star:'M12 4l2.400 5.200 5.600.6-4.200 3.800 1.200 5.600-5-2.900-5 2.900 1.200-5.600L4 9.800l5.600-.6Z',flag:'M6 21V4M6 5c4-2.500 7 2.500 12 0v9c-5 2.500-8-2.500-12 0',
 f:'M12 21V8M12 8c0-2.500 1.200-4 3-5 .6 2.500-.3 4.200-3 5ZM12 8c0-2.500-1.200-4-3-5-.6 2.500.3 4.200 3 5ZM12 13c3 0 4.500-1.200 5-3.500-2.800-.3-4.500.8-5 3.500ZM12 13c-3 0-4.500-1.200-5-3.500 2.800-.3 4.500.8 5 3.500ZM12 18c3 0 4.500-1.200 5-3.500-2.800-.3-4.500.8-5 3.500ZM12 18c-3 0-4.500-1.200-5-3.500 2.800-.3 4.500.8 5 3.500Z',n:'M13 3L5.500 13.500H11L10 21l8-11h-5.500Z',m:'M12 3.500l8 4.300v8.400l-8 4.300-8-4.300V7.800ZM4 7.800l8 4.300 8-4.300M12 12.100v8.400',g:'M4 9h16v11H4ZM8 9V6.500A2.500 2.500 0 0 1 10.500 4h3A2.500 2.500 0 0 1 16 6.500V9M4 14h16',people:'M9 5a3.200 3.200 0 1 0 .01 0ZM3 19.500c0-3.600 2.600-5.700 6-5.700s6 2.100 6 5.700M16 6a2.700 2.700 0 1 1 1 5.200M17.500 14c2.300.5 3.700 2.300 3.700 5',smile:'M12 4a8 8 0 1 0 .01 0ZM8.500 13.500c1 1.700 2.100 2.500 3.500 2.500s2.500-.8 3.500-2.500M9.200 9.800h.01M14.800 9.800h.01',scale:'M12 4v16M7 20h10M5 7h14M5 7l-2.500 6h5ZM19 7l-2.500 6h5Z',coin:'M12 4a8 8 0 1 0 .01 0ZM14.500 9.500c-.5-1-1.400-1.500-2.500-1.500-1.500 0-2.500.8-2.500 2s1 1.700 2.500 2 2.500.8 2.500 2-1 2-2.500 2c-1.200 0-2.100-.5-2.600-1.500M12 6.500v11',influence:'M4 12l3-1 2-5 3 12 3-9 2 4 3-1',clock:'M12 4a8 8 0 1 0 .01 0ZM12 8v4.500l3 2',
 tax:'M6 3.500h12v17l-3-2-3 2-3-2-3 2ZM9 8h6M9 11.500h6M9 15h3',corp:'M4 8.500h16v11H4ZM9 8.500V5.500h6v3M4 13h16M11 13v2h2v-2',wage:'M3.500 7h17v10h-17ZM12 9.500a2.500 2.500 0 1 0 .01 0ZM6 9.500v.01M18 14.500v.01',health:'M12 20S4 15 4 9.300C4 6.600 6 5 8 5c1.700 0 3 .9 4 2.500C13 5.900 14.300 5 16 5c2 0 4 1.600 4 4.300C20 15 12 20 12 20ZM8 11.500h2l1.200-2 1.800 4 1-2h2',edu:'M12 5l10 5-10 5-10-5ZM6 12.300V17c3.500 2.700 8.500 2.700 12 0v-4.700M22 10v5',housing:'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20',welfare:'M12 4v1M3.500 13a8.500 8.500 0 0 1 17 0ZM12 13v5.500a2 2 0 0 1-4 0',fdi:'M4 19l5.500-6 3.500 3L20 8M15 8h5v5',immig:'M6 3.500h12v17H6ZM12 7.500a3 3 0 1 0 .01 0ZM9 16.500h6',green:'M5 19C5 10 10 5 20 5c0 9-5 14-13 13M5 20c2-5 5-8 9-9.500',lib:'M20 4C11 4 6 9 5 19M20 4c0 7-3 11-11 11.500M5 19l-1 2M9.500 11h5',surv:'M4 8h11v8H4ZM15 10.500l5-2.500v8l-5-2.500M7.500 12h.01',draft:'M4.500 14a7.500 7.500 0 0 1 15 0v2.500h-15ZM4.500 14h15M8 16.500V19M16 16.500V19',emerg:'M7 19v-6a5 5 0 0 1 10 0v6ZM5 19h14M12 4V3M5.500 6.500l-1-1M18.500 6.500l1-1',
 inf:'M12 4a3 3 0 1 0 .01 0ZM6.500 20v-4.500a5.500 5.500 0 0 1 11 0V20M15 12l5-6',bolt:'M13 3L5.500 13.500H11L10 21l8-11h-5.500Z',swap:'M7 4v13M3.500 13.500L7 17l3.500-3.500M17 20V7M13.500 10.500L17 7l3.500 3.500',gear:'M12 8.500a3.500 3.500 0 1 0 .01 0ZM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100',salvo:'M3 20L12 11M4 12L13 3M12 19L21 10M8 3h5v5M16 10h5v5M7 11h5v5',
 fpv:'M12 9.500v5M9.500 12h5M9.800 9.800 7 7M14.200 9.800 17 7M9.800 14.200 7 17M14.200 14.200 17 17M5.500 3a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M18.500 3a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M5.500 16a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M18.500 16a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',cruise:'M4 12h12l4-1.500M4 12v2h12l4-1.500v-2M9 12 7 6h2.500l4 6M9 14l-2 5h2.500l4-5M4 12 2.500 9.500M4 14l-1.500 2.500',
 lance:'M3 21l6-6m-3-3L15 3l6-1-1 6-9 9-5-5Zm4-4L5 9l-3 3h4m9 1-1 6-3 3v-5',
 sky:'M3 14a9 9 0 1 1 18 0M6 14a6 6 0 1 1 12 0M4 21l8-9 8 9-8-3-8 3Z',
 strike:'M3 14l18-9-6 15-3.500-6ZM11.500 14L21 5',smoke:'M7 17a4 4 0 1 1 .6-7.900A5 5 0 0 1 17 8.500a4.300 4.300 0 1 1 .5 8.500Z',rally:'M5 21V4M5 5h13l-3 4 3 4H5',adv:'M6 14l6-6 6 6M6 20l6-6 6 6',def:'M12 4l7 2.500v5c0 4.200-2.700 7-7 8.500-4.300-1.500-7-4.300-7-8.500v-5Z',ret:'M6 4l6 6 6-6M6 10l6 6 6-6M5 20h14',spark:'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',skull:'M12 4a7 7 0 0 0-4 12.700V20h8v-3.300A7 7 0 0 0 12 4ZM9.500 11.500h.01M14.500 11.500h.01M11 20v-2M13 20v-2'};
D.ic=(k,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]||I.star}"/></svg>`;
D.ICONS=I;
/* ---------- colour helpers ---------- */
const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
D.mix=(a,b,t)=>{const A=hx(a),B=hx(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
D.rgba=(c,a)=>{const v=hx(c);return`rgba(${v[0]},${v[1]},${v[2]},${a})`};
/* ---------- unit sprites: seen from above, facing right, light from the top left ---------- */
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};D.rr=rr;
const box=(g,x,y,w,h,r,c)=>{g.fillStyle=D.mix(c,'#000000',.45);rr(g,x-1,y-1,w+2,h+2,r+1);g.fill();g.fillStyle=c;rr(g,x,y,w,h,r);g.fill();g.fillStyle='rgba(255,255,255,.2)';rr(g,x+1,y+1,w-2,h*.32,r*.7);g.fill()};
const tracks=(g,x,w,y,h)=>{for(const s of[-1,1]){g.fillStyle='#22262a';rr(g,x,s*y-h/2,w,h,2.5);g.fill();g.fillStyle='#4a5157';for(let i=x+2;i<x+w-2;i+=4)g.fillRect(i,s*y-h/2+1,1.600,h-2)}};
const wheel=(g,x,y)=>{g.fillStyle='#1d2124';rr(g,x-4.500,y-2.500,9,5,1.500);g.fill()};
const man=(g,x,y,c,d,gun=1)=>{if(gun){g.strokeStyle='#1c2022';g.lineWidth=1.900;g.lineCap='round';g.beginPath();g.moveTo(x+1,y+2.600);g.lineTo(x+10,y+1.600);g.stroke()}g.fillStyle=D.mix(d,'#000000',.2);g.beginPath();g.ellipse(x,y,3.500,5.200,0,0,7);g.fill();g.fillStyle=d;g.beginPath();g.ellipse(x-.4,y-.5,2.700,4.300,0,0,7);g.fill();g.fillStyle=D.mix(c,'#000000',.25);g.beginPath();g.arc(x+.5,y,3.300,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x+.1,y-.4,2.700,0,7);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(x-.6,y-1.300,1.100,0,7);g.fill()};
function squad(g,c,d,f,sea){
 const glow=sea?'#5af4ff':'#ffbd5c';
 const points=sea?[[7,0],[-2,-8],[-6,6]]:[[6,-6],[6,6],[-6,-6],[-6,6]];
 for(const [i,[x,y]] of points.entries()){
   const dx=x+Math.sin(f*1.57+i*2);
   man(g,dx,y,D.mix(c,'#091622',.45),d);
   g.fillStyle=glow;g.fillRect(dx+1,y-2,1.6,4);
 }
 g.strokeStyle=glow;g.lineWidth=1.7;g.beginPath();g.moveTo(-9,-4);g.lineTo(-13,0);g.lineTo(-9,4);g.stroke();
}
function quad(g,x,y,z,c,d){
 g.save();g.translate(x,y);g.scale(z,z);
 for(const i of [-1,1])for(const j of [-1,1]){
   g.strokeStyle='#162332';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(i*8,j*8);g.stroke();
   g.fillStyle='#0b213ba0';g.strokeStyle='#bbefff';g.lineWidth=1;
   g.beginPath();g.arc(i*8,j*8,5,0,7);g.fill();g.stroke()
 }
 box(g,-6,-4,13,8,3,c);box(g,4,-2,5,4,2,'#93ffff');g.restore();
}
const DR={
 walker(g,c,d,f){
  const step=Math.sin(f*Math.PI/2)*3;
  for(const i of [-1,1])for(const j of [-1,1]){
   const x=i*9+i*j*step;
   g.strokeStyle='#132532';g.lineWidth=6;g.beginPath();g.moveTo(i*4,j*4);g.lineTo(x,j*14);g.stroke();
   box(g,x-5,j*14-3,10,6,2,d);box(g,x-2,j*12-2,5,4,1,'#97bbc9');
  }
  box(g,-10,-9,21,18,5,c);box(g,-7,-6,14,12,3,'#162f41');
  for(const j of [-1,1])box(g,3,j*7-2,16,4,1,'#92aab4');
  box(g,3,-4,4,8,1,'#63ffff');g.fillStyle='#bafffc';g.fillRect(4,-3,2,6);
  for(let i=0;i<3;i++)g.fillRect(-5,-4+i*3,4,1);
 },
 /* armored carrier: eight wheels, a sloped hull, a rear ramp and a small autocannon turret */
 ifv(g,c,d){for(const x of[-12,-4,4,12])for(const y of[-9.5,9.5])wheel(g,x,y);box(g,-18,-9,35,18,4,d);g.fillStyle=D.mix(c,d,.2);rr(g,-15,-7,24,14,3);g.fill();g.fillStyle='rgba(0,0,0,.28)';g.fillRect(-18,-5,3,10);g.fillStyle='#20363c';rr(g,11,-5,4,10,1.5);g.fill()},
 ifv2(g,c,d){g.strokeStyle='#23282c';g.lineWidth=2.6;g.beginPath();g.moveTo(3,0);g.lineTo(20,0);g.stroke();g.fillStyle='#23282c';g.fillRect(18,-1.8,3,3.6);box(g,-6,-5.5,11,11,3,c);g.fillStyle=D.mix(c,'#000000',.35);g.fillRect(-3,-2,4,4)},
 /* rocket team: three soldiers, two with launch tubes on the shoulder */
 rpg(g,c,d,f){for(const [i,[x,y,tube]] of [[6,0,1],[-3,-8,1],[-4,8,0]].entries()){const b=Math.sin(f*1.57+i*2)*1.2;man(g,x+b,y,c,d,!tube);if(tube){g.strokeStyle='#3c4a3c';g.lineWidth=3.2;g.lineCap='butt';g.beginPath();g.moveTo(x+b-6,y-1.5);g.lineTo(x+b+10,y-1.5);g.stroke();g.fillStyle='#8c9a6a';g.beginPath();g.moveTo(x+b+10,y-4);g.lineTo(x+b+15,y-1.5);g.lineTo(x+b+10,y+1);g.fill()}}},
 mortar(g,c,d){squad(g,c,d,0,false);box(g,-5,-5,10,10,4,d);box(g,0,-3,17,6,2,'#a6bbba')},
 battery(g,c,d){tracks(g,-18,34,10,6);box(g,-16,-10,30,20,3,d);for(const y of [-7,0,7]){box(g,-12,y-3,30,6,2,c);box(g,14,y-2,6,4,1,'#ffe39b')}},
 patrol(g,c,d){box(g,-17,-9,34,18,8,'#e8eceb');box(g,-9,-7,13,14,3,c);box(g,5,-8,4,16,1,'#ee6137');box(g,10,-3,10,6,2,d)},
 marine(g,c,d,f){squad(g,c,d,f,false);box(g,10,-6,4,12,1,'#bae6db')},
 ranger(g,c,d,f){squad(g,c,d,f,false);box(g,-7,-2,5,4,1,'#fdb862')},
 pathfinder(g,c,d,f){squad(g,c,d,f,true);box(g,-7,-2,5,4,1,'#71ede0')},
 seal(g,c,d,f){squad(g,c,d,f,true)},
 delta(g,c,d,f){squad(g,c,d,f,false)},
 fbi(g,c,d,f){squad(g,c,d,f,false);g.fillStyle='#f2c86b';for(const [x,y] of [[6,-6],[6,6],[-6,-6],[-6,6]])g.fillRect(x-2.6,y-1,5.2,2)},
 cia(g,c,d,f){squad(g,D.mix(c,'#1a222b',.55),d,f,true)},
 scout(g,c,d){quad(g,0,0,1.15,c,d)},
 swarm(g,c,d){for(const [x,y] of [[9,0],[-7,10],[-7,-10]])quad(g,x,y,.59,c,d)},
 inf(g,c,d,f){const o=[[6,0],[-2,-8],[-3,8],[-10,0]];o.forEach(([x,y],i)=>{const b=Math.sin(f*1.570+i*2)*1.200;man(g,x+b,y,c,d)})},
 med(g,c,d){wheel(g,-9,-9);wheel(g,9,-9);wheel(g,-9,9);wheel(g,9,9);box(g,-16,-8.500,31,17,4,'#ece9df');g.fillStyle='#27424a';rr(g,8,-6.500,4.500,13,1.500);g.fill();g.fillStyle='#2f9d63';g.fillRect(-9,-1.900,12,3.800);g.fillRect(-4.900,-6,3.800,12);g.fillStyle=c;g.fillRect(-16,-8.500,2.500,17)},
 arm(g,c,d){tracks(g,-19,38,11,7.500);box(g,-17,-9,33,18,3,d);g.fillStyle=D.mix(c,d,.25);rr(g,-12,-7,20,14,2);g.fill();g.fillStyle='rgba(0,0,0,.25)';for(const y of[-5,-1,3])g.fillRect(-15,y,5,2)},
 arm2(g,c,d){g.strokeStyle='#23282c';g.lineWidth=4.600;g.lineCap='butt';g.beginPath();g.moveTo(6,0);g.lineTo(27,0);g.stroke();g.strokeStyle='#596167';g.lineWidth=2;g.beginPath();g.moveTo(6,-.8);g.lineTo(27,-.8);g.stroke();g.fillStyle='#23282c';g.fillRect(24,-3,4.500,6);box(g,-9,-7.500,17,15,6,c);g.fillStyle=D.mix(c,'#000000',.35);g.beginPath();g.arc(-2,-2.500,2.700,0,7);g.fill()},
 def(g,c,d){for(let i=0;i<9;i++){const a=-1.900+i*.475;g.save();g.rotate(a);g.fillStyle='#7d6a48';rr(g,11.500,-4.400,7,8.800,3);g.fill();g.fillStyle='#c3aa7a';rr(g,11.500,-4.400,6,7.600,3);g.fill();g.restore()}man(g,-9,-6,c,d,0);man(g,-9,7,c,d,0)},
 def2(g,c,d){g.strokeStyle='#22272a';g.lineWidth=2.600;for(const y of[-3,3]){g.beginPath();g.moveTo(2,y);g.lineTo(20,y);g.stroke()}box(g,-6,-7,12,14,3,c);g.fillStyle='#2b3135';g.fillRect(-2,-4,7,8)},
 rec(g,c,d){wheel(g,-9,-8.500);wheel(g,9,-8.500);wheel(g,-9,8.500);wheel(g,9,8.500);box(g,-14,-6.500,28,13,4.500,c);g.fillStyle='#20363c';rr(g,1,-5,6,10,2);g.fill();g.strokeStyle='#e8e4d8';g.lineWidth=1;g.beginPath();g.moveTo(-10,-4);g.lineTo(-17,-9);g.stroke();g.fillStyle='#2b3135';g.fillRect(-6,-2,11,3)},
 sup(g,c,d){for(const x of[-12,-2,11])for(const y of[-9.500,9.500])wheel(g,x,y);box(g,-18,-9,23,18,2,'#7c7a52');box(g,7,-8,11,16,3,c);g.fillStyle='#20363c';rr(g,12,-6,4,12,1.500);g.fill();g.fillStyle='#a89a63';g.fillRect(-15,-6,7,6);g.fillRect(-6,-1,7,6);g.fillStyle='#8d8050';g.fillRect(-14,2,6,5);g.strokeStyle='#f4efe2';g.lineWidth=1.800;g.beginPath();g.moveTo(-4,-6);g.lineTo(-1,-3);g.lineTo(2,-6);g.stroke()},
 art(g,c,d){tracks(g,-18,31,10,6.500);box(g,-17,-8,29,16,2.500,d);g.fillStyle=D.mix(c,d,.3);g.fillRect(-14,-6,9,12)},
 art2(g,c,d){g.strokeStyle='#23282c';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(34,0);g.stroke();g.strokeStyle='#5d666c';g.lineWidth=2;g.beginPath();g.moveTo(0,-1);g.lineTo(34,-1);g.stroke();g.fillStyle='#23282c';g.fillRect(31,-3.500,5,7);box(g,-10,-8,15,16,3,c)},
 air(g,c,d){g.fillStyle='#262c30';g.fillRect(-6,-13,8,26);box(g,-27,-2,20,4,1.500,d);g.fillStyle=c;g.fillRect(-29,-6,4,12);g.fillStyle=D.mix(c,'#000000',.4);g.beginPath();g.ellipse(0,0,16,8,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(0,-.5,15,7,0,0,7);g.fill();g.fillStyle='#1b3a42';g.beginPath();g.ellipse(8.500,0,5.500,4.800,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(8,-2,3,1.500,0,0,7);g.fill();g.fillStyle='#3b4348';g.fillRect(-3,-15,9,3);g.fillRect(-3,12,9,3)},
 rotor(g){g.fillStyle='rgba(20,28,30,.16)';g.beginPath();g.arc(0,0,23,0,7);g.fill();g.strokeStyle='rgba(225,232,230,.75)';g.lineWidth=2.200;for(let i=0;i<2;i++){g.beginPath();g.moveTo(-23,0);g.lineTo(23,0);g.stroke();g.rotate(Math.PI/2)}g.fillStyle='#22282b';g.beginPath();g.arc(0,0,3,0,7);g.fill()},
 trk(g,c,d){for(const x of[-12,-2,11])for(const y of[-9.500,9.500])wheel(g,x,y);box(g,-19,-9.500,25,19,4,'#cdbf98');g.strokeStyle='rgba(80,66,36,.4)';g.lineWidth=1.200;for(const x of[-13,-7,-1]){g.beginPath();g.moveTo(x,-9);g.lineTo(x,9);g.stroke()}box(g,8,-8,10,16,3,c);g.fillStyle='#20363c';rr(g,12.500,-6,3.500,12,1.500);g.fill()},
 jug(g,c,d){tracks(g,-38,76,21,14);box(g,-35,-19,68,38,6,d);g.fillStyle=D.mix(c,d,.35);rr(g,-28,-15,44,30,4);g.fill();g.fillStyle='rgba(0,0,0,.28)';for(const y of[-12,-4,4])g.fillRect(-33,y,8,5);g.fillStyle='#e9c46a';for(let i=0;i<5;i++){g.save();g.translate(27,-14+i*7);g.rotate(.6);g.fillRect(-1.500,-3,3,6);g.restore()}},
 jug2(g,c,d){g.strokeStyle='#23282c';g.lineWidth=6.500;for(const y of[-6,6]){g.beginPath();g.moveTo(8,y);g.lineTo(46,y);g.stroke()}g.fillStyle='#23282c';g.fillRect(42,-10,6,8);g.fillRect(42,2,6,8);box(g,-16,-15,31,30,10,c);g.fillStyle=D.mix(c,'#000000',.35);g.beginPath();g.arc(-4,-5,5,0,7);g.fill()}
};
const sc=new Map();
/* cached sprite; part '' hull, '2' turret */
DR.rifle=DR.inf;DR.helo=DR.air;
D.sprite=function(t,c,d,part='',fr=0){const k=t+part+c+fr;let s=sc.get(k);if(s)return s;const z=t==='jug'?110:76,q=3;s=document.createElement('canvas');s.width=s.height=z*q;s.z=z;const g=s.getContext('2d');g.scale(q,q);g.translate(z/2,z/2);DR[t+part]&&DR[t+part](g,c,d,fr);sc.set(k,s);return s};
D.hasTurret=t=>!!DR[t+'2'];
const ui=new Map();
D.unitURI=function(t,c='#5f86d8',d='#2b4587'){const k=t+c;if(ui.has(k))return ui.get(k);const s=document.createElement('canvas');s.width=s.height=132;const g=s.getContext('2d');g.translate(66,66);const z=t==='jug'?1.300:t==='inf'?3.100:t==='art'?2:2.350;g.scale(z,z);g.rotate(-.5);if(t==='art')g.translate(-5,0);if(t==='air')g.translate(5,0);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(2,3,17,11,0,0,7);g.fill();DR[t](g,c,d,0);if(DR[t+'2'])DR[t+'2'](g,c,d);if(t==='air'){g.rotate(.7);DR.rotor(g)}const u=s.toDataURL();ui.set(k,u);return u};
})(globalThis.D=globalThis.D||{});
