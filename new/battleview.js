/* ==== battleview.js ==== */
/* battleview: paints a Battle and turns touches into orders */
(function(D){'use strict';
const SV=D.squadView,C=D.clamp,TAU=Math.PI*2,W=520,H=820,hyp=Math.hypot,T=D.BU;
const TH={plains:['#97a161','#838f52','#aab373'],farm:['#a3a15c','#8b8c4c','#bdb770'],forest:['#6f8a52','#5a7544','#83a062'],hills:['#998f60','#80784d','#b2a774'],mount:['#8c8474','#736c5e','#a69d8a'],desert:['#d3b277','#bd9a5d','#e6c98f'],tundra:['#bfcac6','#a5b3af','#dbe4e0'],marsh:['#6d8b70','#58755d','#86a487']};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clampCamera=v=>C(v*.08,-12,12);
class BattleView{
  constructor(host,b,o){const root=this.root=document.createElement('div');root.className='bv';host.textContent='';host.append(root);this.b=b;this.o=o;this.fx=[];this.sp=1;this.pause=false;this.acc=0;this.t=0;this.arm=null;this.abil=null;this.drag=null;this.sel=null;this.shk=0;this.watch=!!o.watch;this.zoom=1;this.ruins=new Set();this.flatten=1;
    const s=b.c.sides;this.col=[[s[0].col,s[0].col2],[s[1].col,s[1].col2]];
    root.innerHTML=`<canvas class="bc"></canvas><div class="bh"><div class="bh1"><button class="rb" data-b="menu" aria-label="Pause">${D.ic('pause')}</button><div class="bo"><b></b><span></span></div><button class="rb sp" data-b="speed" aria-label="Speed">1x</button></div><div class="bbars"></div></div><div class="bmsg" aria-live="polite"></div><div class="bhint"></div><div class="squad-status" role="status"></div><div class="bf"><div class="bsel" hidden></div><div class="brow"><div class="bcmd"></div><div class="bab"></div></div><div class="btray"></div></div><div class="bpause" hidden></div><div class="ghost" hidden></div>`;
    this.cv=root.querySelector('.bc');this.g=this.cv.getContext('2d');this.E=k=>root.querySelector(k);
    this.E('.bo b').textContent=b.c.endless?'Last stand':D.BT[b.ty].n;this.E('.bo span').textContent=b.c.endless?(o.best?`Your best is wave ${o.best}`:'How long can the city hold?'):b.ty==='conq'?'Take the sectors in order':D.BT[b.ty].o;
    this.paint();this.hud(true);this.input();root.classList.toggle('watch',this.watch);if(this.watch)b.start();
    this.still=D.display.reduced;if(b.c.drill)this.hint('Keep the medic near the left trench and infantry near the right.',true);if(b.sky!=='clear'&&!this.watch)this.nx=`${D.SKY[b.sky].n}. ${D.SKY[b.sky].s}`;if(this.watch)this.say(`${s[0].name} against ${s[1].name}`);else if(b.c.endless)this.hint('Every third wave you hold, you choose a gift');else if(!b.c.drill)this.hint(`${D.BT[b.ty].n}: ${(b.ty==='conq'?'take the sectors in order':D.BT[b.ty].o.charAt(0).toLowerCase()+D.BT[b.ty].o.slice(1))}`);
  }
  layout(){
    const d=D.res.q,w=this.cv.clientWidth,h=this.cv.clientHeight;
    if(!w||!h)return false;
    if(w!==this.w||h!==this.h||d!==this.d||this.solid!==D.display.combat3d){
      this.solid=D.display.combat3d;this.w=w;this.h=h;this.d=d;
      this.cv.width=w*d;this.cv.height=h*d;this.land=w>h*1.05;
      const r=this.root.getBoundingClientRect(),t=this.E('.bh').getBoundingClientRect(),f=this.E('.bf').getBoundingClientRect();
      let y0=t.bottom-r.top,x1=w,y1=f.top-r.top;
      if(this.watch)y1=h;
      else if(this.land&&f.height>h*.6){x1=f.left-r.left;y1=h}
      const ah=y1-y0,fw=this.land?H:W,fh=this.land?W:H;
      // Use more of a tall phone's available field while keeping the
      // projection of the ground, models and touch targets in agreement.
      this.tilt=this.solid?(ah*fw>=.89*x1*fh?27:36):0;
      this.flatten=Math.cos(this.tilt*Math.PI/180);
      this.s=Math.min(x1/fw,ah/(fh*this.flatten));
      this.ox0=this.ox=(x1-fw*this.s)/2;this.oy0=y0+(ah-fh*this.flatten*this.s)/2;
      this.sft=0;
    }
    /* slide the field up when the upgrade panel would hide the chosen unit */
    const S=this.sel;let w0=0;if(S&&!this.land&&this.bft)w0=Math.max(0,Math.min(150,this.oy0+(S.y+S.r+20)*this.s*this.flatten-this.bft));this.sft+=(w0-this.sft)*.2;if(Math.abs(w0-this.sft)<.5)this.sft=w0;this.oy=this.oy0-this.sft;return true}
  /* field to screen and back */
  P(x,y){return this.land?[this.ox+(H-y)*this.s,this.oy+x*this.s*this.flatten]:[this.ox+x*this.s,this.oy+y*this.s*this.flatten]}
  Q(X,Y){const a=(X-this.ox)/this.s,b=(Y-this.oy)/(this.s*this.flatten);return this.land?[b,H-a]:[a,b]}
  /* ---- the ground, painted once and scarred by the fight ---- */
  paint(){const b=this.b,q=D.display.quality==="Low"?1:2,c=this.gr=document.createElement('canvas');c.width=W*q;c.height=H*q;const g=c.getContext('2d');g.scale(q,q);const r=new D.Rng('gr'+b.c.seed),th=TH[b.c.terr]||TH.plains;/* the scout's picture of this battleground, when the page has one, is the ground itself */const photo=b.terra&&D.recon&&D.L3?D.recon(b,1,1):null;g.fillStyle=th[0];g.fillRect(0,0,W,H);if(photo){g.imageSmoothingQuality='high';g.drawImage(photo,0,0,W,H);const p=D.L3.paint(b,q).pc;g.drawImage(p,D.L3.X0,D.L3.Z0,p.width/q,p.height/q)}else{
    for(let i=0;i<150;i++){const x=r.r(0,W),y=r.r(0,H),R=r.r(22,86),k=g.createRadialGradient(x,y,0,x,y,R);k.addColorStop(0,D.rgba(r.chance(.5)?th[1]:th[2],.34));k.addColorStop(1,D.rgba(th[0],0));g.fillStyle=k;g.fillRect(x-R,y-R,R*2,R*2)}
    for(let i=0;i<620;i++){g.fillStyle=r.chance(.5)?'rgba(0,0,0,.07)':'rgba(255,255,255,.09)';g.fillRect(r.r(0,W),r.r(0,H),r.r(1,3),r.r(1,2))}
    const GX=26,G=20;for(let i=0;i<b.g.length;i++){const v=b.g[i],x=(i%GX)*G+10,y=Math.floor(i/GX)*G+10;if(v===2){const X=x+r.r(-8,8),Y=y+r.r(-8,8),R=r.r(26,38),k=g.createRadialGradient(X-R*.3,Y-R*.35,2,X,Y,R);k.addColorStop(0,'rgba(255,246,208,.19)');k.addColorStop(.6,'rgba(170,144,90,.06)');k.addColorStop(.86,'rgba(64,46,20,.075)');k.addColorStop(1,'rgba(64,46,20,0)');g.fillStyle=k;g.fillRect(X-R,Y-R,R*2,R*2)}else if(v===1){g.fillStyle='rgba(24,46,24,.2)';g.beginPath();g.arc(x,y,15,0,TAU);g.fill()}else if(v===6){g.fillStyle='rgba(44,92,92,.42)';g.beginPath();g.ellipse(x,y,13,8,r.r(0,3),0,TAU);g.fill();g.fillStyle='rgba(190,230,222,.22)';g.beginPath();g.ellipse(x-2,y-2,6,2.500,0,0,TAU);g.fill()}else if(v===4){g.fillStyle='rgba(226,214,186,.3)';g.fillRect(x-12,y-12,24,24)}}
    if(b.c.terr==='farm'||b.c.terr==='plains')for(let i=0;i<5;i++){const x=r.r(40,W-40),y=r.r(60,H-60);if(b.cell(x,y)!==0)continue;g.save();g.translate(x,y);g.rotate(r.r(-.4,.4));const w=r.r(50,84),h=r.r(36,58);g.fillStyle=r.pick(['rgba(206,178,86,.55)','rgba(120,150,66,.5)','rgba(158,118,68,.5)']);g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='rgba(60,50,16,.25)';g.lineWidth=1.600;g.beginPath();for(let k=-w/2+4;k<w/2;k+=6){g.moveTo(k,-h/2+2);g.lineTo(k,h/2-2)}g.stroke();g.restore()}
    const ln=(P,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()};
    // Bake bank shadows and broken highlights into the terrain once.
    const light=g.createLinearGradient(0,0,W,H);
    light.addColorStop(0,'rgba(255,223,159,.09)');light.addColorStop(1,'rgba(19,39,51,.12)');
    g.fillStyle=light;g.fillRect(0,0,W,H);
    if(b.river){
      const R=b.river,water=new D.Rng('current'+b.c.seed);
      ln(R,57,'#28392766');ln(R,51,'#948969');ln(R,46,'#b4ab86');
      ln(R,43,'#628e80');ln(R,36,'#397679');ln(R,24,'#265e69');
      ln(R.map(([x,y])=>[x,y-19]),3,'#173c41aa');
      for(let j=1;j<R.length;j++){
        const [x,y]=R[j-1],dy=R[j][1]-y;
        for(let k=0;k<8;k++){
          const t=water.f(),a=x+20*t,h=y+dy*t+water.r(-17,17),d=water.r(2,9);
          ln([[a,h],[a+d,h+dy*d/20]],water.r(.5,1.4),k%3?'#cdf5e645':'#112f3c45');
        }
      }
    }
    for(const L of b.lanes){
      ln(L.pts,26,'#363d3dbd');ln(L.pts,22,'#b3bfba');ln(L.pts,19,'#535e64');
      g.setLineDash([7,9]);ln(L.pts,1.3,'#ffdd8c');g.setLineDash([]);
    }
    if(b.river)for(const[x,y,L,a]of b.bridges){const h=L+10;g.save();g.translate(x,y-8+h/2);g.rotate(-a);g.translate(0,-h/2);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-13,3,34,h);g.fillStyle='#8c6b42';g.fillRect(-16,0,32,h);g.fillStyle='#b18a57';for(let k=0;k*5.6<h-4;k++)g.fillRect(-14,2+k*5.6,28,4);g.fillStyle='#6b5030';g.fillRect(-17,0,3,h);g.fillRect(14,0,3,h);g.restore()}}
    const cn=this.col[0];if(photo)for(const e of b.terra.blocks){g.save();g.translate(e.x,e.y);g.rotate(e.a);g.fillStyle='rgba(8,14,18,.4)';g.fillRect(-e.w/2+4,-e.h/2+5,e.w,e.h);g.fillStyle={hangar:'#8a9286',ware:'#9a958a',wagon:'#94553f',tanker:'#c9c9c4'}[e.k]||'#8c8880';g.fillRect(-e.w/2,-e.h/2,e.w,e.h);g.restore()}
    if(b.core&&b.core.fort){const x=b.core.x,y=b.core.y;g.save();g.translate(x,y);const st=(R,c,k=.72)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<12;i++){const a=i/12*TAU-Math.PI/2,z=i%2?R*k:R;g.lineTo(Math.cos(a)*z,Math.sin(a)*z)}g.closePath();g.fill()};g.translate(4,6);st(88,'rgba(0,0,0,.3)');g.translate(-4,-6);st(88,'#6f6552');st(82,'#a89a7c');st(70,'#85795f');st(66,'#c3b593');g.fillStyle='rgba(90,78,54,.35)';for(let i=-3;i<4;i++)g.fillRect(-44,i*13,88,1.500);g.restore()}
    for(const[x,y,w,h,k,a]of b.houses){g.save();g.translate(x,y);g.rotate(a);g.fillStyle='rgba(0,0,0,.32)';g.fillRect(-w/2+3,-h/2+4,w,h);const c=['#738793','#99a09e','#5e7481','#9d8067'][k];g.fillStyle=D.mix(c,'#000000',.2);g.fillRect(-w/2,-h/2,w,h);g.fillStyle=c;g.fillRect(-w/2,-h/2,w,h/2);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(-w/2,-h/2,w,2);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-w/2,-.700,w,1.400);g.fillStyle='#4b443a';g.fillRect(w*.18,-h*.36,3.500,3.500);g.restore()}
    if(b.core&&!b.core.fort){const x=b.core.x,y=b.core.y;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(x+3,y+5,42,0,TAU);g.fill();g.fillStyle='#8d8168';g.beginPath();g.arc(x,y,42,0,TAU);g.fill();g.fillStyle='#e6dcc2';g.beginPath();g.arc(x,y,38,0,TAU);g.fill();g.strokeStyle='rgba(120,104,70,.5)';g.lineWidth=1.500;for(const R of[30,22]){g.beginPath();g.arc(x,y,R,0,TAU);g.stroke()}g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-14,y-9,32,24);g.fillStyle='#b9ae97';g.fillRect(x-17,y-13,34,25);g.fillStyle='#f6f1e4';g.fillRect(x-17,y-13,34,13);g.fillStyle=cn[0];g.beginPath();g.arc(x,y-.500,8.500,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.arc(x-2.500,y-3,3.500,0,TAU);g.fill()}
    if(b.hq)b.hq.forEach((h,s)=>{
      g.save();g.translate(h.x,h.y);g.fillStyle='#344653';g.fillRect(-42,-21,84,42);
      g.fillStyle='#73868c';g.fillRect(-40,-19,80,38);
      for(const i of [-1,1]){
        g.fillStyle='#243544';g.fillRect(23*i-10,-10,24,25);
        g.fillStyle=this.col[s][0];g.fillRect(23*i-12,-13,24,25);
        for(let j=0;j<4;j++){g.fillStyle='#e1edf5a0';g.fillRect(23*i-9,-10+j*6,18,1)}
      }
      g.restore()
    });
    for(const[k,x,y,s,v]of b.deco){if(k==='r'){if(photo&&b.terra.rock.some(q=>D.groundOval(q,x,y)<1.25))continue;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x+3,y+4,s*1.100,s*.8,0,0,TAU);g.fill();g.fillStyle='#7d776b';g.beginPath();g.moveTo(x-s,y+s*.5);g.lineTo(x-s*.6,y-s*.7);g.lineTo(x+s*.3,y-s);g.lineTo(x+s,y-s*.1);g.lineTo(x+s*.7,y+s*.7);g.fill();g.fillStyle='#a8a193';g.beginPath();g.moveTo(x-s*.6,y-s*.7);g.lineTo(x+s*.3,y-s);g.lineTo(x+s*.1,y-s*.1);g.lineTo(x-s*.5,y);g.fill()}
      else if(k==='t'){const cold=b.c.terr==='tundra'||b.c.terr==='mount',de=b.c.terr==='desert';g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(x+4,y+5,s,s*.8,0,0,TAU);g.fill();const c=cold?['#3d6350','#4c7560','#33574a'][v]:de?['#8a8a44','#979650','#7a7c3c'][v]:['#4d7a42','#5d8a4b','#41703d'][v];if(cold){for(let i=0;i<3;i++){g.fillStyle=D.mix(c,i%2?'#ffffff':'#000000',i*.09);g.beginPath();for(let j=0;j<14;j++){const a=j/14*TAU,R=(s-i*2.800)*(j%2?.66:1);g.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}g.fill()}if(b.c.terr==='tundra'){g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(x-s*.25,y-s*.3,s*.36,0,TAU);g.fill()}}else{g.fillStyle=D.mix(c,'#000000',.25);g.beginPath();g.arc(x,y,s,0,TAU);g.fill();g.fillStyle=c;for(const[a,d]of[[-.5,-.4],[.35,-.2],[-.1,.35]]){g.beginPath();g.arc(x+a*s*.7,y+d*s*.7,s*.62,0,TAU);g.fill()}g.fillStyle='rgba(255,255,210,.22)';g.beginPath();g.arc(x-s*.35,y-s*.4,s*.38,0,TAU);g.fill()}}
      else if(k==='m'){g.strokeStyle='rgba(44,66,40,.6)';g.lineWidth=1.400;g.beginPath();for(const a of[-4,-1,3]){g.moveTo(x+a,y+4);g.lineTo(x+a*1.500,y-5)}g.stroke()}else{g.fillStyle='rgba(50,70,34,.45)';g.beginPath();g.arc(x,y,s*.8,0,TAU);g.fill();g.fillStyle='rgba(220,232,160,.2)';g.beginPath();g.arc(x-1,y-1,s*.4,0,TAU);g.fill()}}
    if(D.display.quality!=='Low'){
      g.globalCompositeOperation='soft-light';g.globalAlpha=.34;
      g.fillStyle=g.createPattern(D.relief(),'repeat');g.fillRect(0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    }
    this.gg=g}
  scar(x,y,r,a=.4){const g=this.gg,k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,`rgba(30,22,14,${a})`);k.addColorStop(.6,`rgba(40,30,18,${a*.55})`);k.addColorStop(1,'rgba(40,30,18,0)');g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2)}
  say(t){const m=this.E('.bmsg');m.textContent=t;m.classList.remove('on');void m.offsetWidth;m.classList.add('on')}
  hint(t,q){this.ht=t;this.hu=this.t+(q?4.500:3);this.hn=0}
  /* ---- events from the engine become light and noise ---- */
  events(){const A=D.audio;for(const e of this.b.drain()){const F=(k,T,o)=>this.fx.push(Object.assign({},e,o,{k,t:0,T}));
    switch(e.k){
      case'launch':F('ring',.55,{c:D.ARSENAL[e.weapon].color});A.play('jet');break;
      case'pulse':F('ring',.72,{c:D.ARSENAL.pulse.color});F('txt',1.2,{x2:'EMP × '+e.count,c:'#bbfaff'});A.play('up');break;
      case'screen':F('screen',.32);A.play('up');break;case'shot':F('tr',.09);F('fl',.07);A.play('shot');break;case'cannon':F('fl',.12,{big:1});A.play('heavy');break;case'boomout':F('fl',.16,{big:1});F('puff',.8,{x:e.x+Math.cos(e.a)*26,y:e.y+Math.sin(e.a)*26});A.play('arty');break;
      case'boom':
        F('boom',e.big?.75:.45);this.scar(e.x,e.y,e.r*(e.big?.8:.9),e.big?.5:.28);if(e.big&&D.display.cinema&&!this.still)this.shk=Math.min(7,this.shk+3);A.play(e.big?'big':'boom');break;
      case'die':if(e.t==='inf'||e.t==='marine'||e.t==='rifle'||e.t==='rpg'||D.special.includes(e.t)||D.agents?.includes(e.t)||e.t==='med')F('puff',.6);else{F('boom',e.blast>=40?1:.65,{r:e.blast||e.r*1.5,big:1});F('wreck',7);this.scar(e.x,e.y,e.r*1.300,.45);A.play('boom')}if(e.pay)F('txt',.9,{x2:'+'+e.pay,c:'#ffe3a0'});A.play('down');break;
      case'collapse':{this.ruins.add(e.x+'/'+e.y);const g=this.gg;g.save();g.translate(e.x,e.y);g.rotate(e.a||0);g.fillStyle='#1d2227c0';g.fillRect(-e.w/2-2,-e.h/2-2,e.w+4,e.h+4);g.fillStyle='#4a423a';for(let i=0;i<7;i++)g.fillRect(-e.w/2+((i*7)%e.w),-e.h/2+((i*11)%e.h),4,3);g.restore();this.scar(e.x,e.y,22,.5);F('boom',.8,{r:24,big:1});F('wreck',4,{r:10,a:e.a||0});if(D.display.cinema&&!this.still)this.shk=Math.min(8,this.shk+3);A.play('big');break}
      case'rpg':F('fl',.12,{big:1});F('puff',.5,{x:e.x-Math.cos(e.a)*16,y:e.y-Math.sin(e.a)*16});A.play('heavy');break;
      case'downed':F('downed',2.4);F('txt',1.6,{x2:e.heavy?'Bomber shot down':(e.n>1?e.n+' jets shot down':'Jet shot down'),c:'#ffd08a'});A.play('big');if(e.by===0&&!this.watch)this.say(e.heavy?'The bomber is down':'Rocket team hit the jet');break;
      case'dismount':F('ring',.5,{r:22,c:'#d8f0ff'});if(e.s===0&&!this.watch)F('txt',1,{x2:'Dismount',c:'#ffffff'});A.play('drop');break;
      case'drop':F('ring',.4,{r:26,c:'#ffffff'});A.play('drop');break;case'up':F('ring',.6,{r:40,c:'#ffe3a0'});A.play('up');break;case'heal':F('plus',.8);break;case'say':F('txt',1.200,{c:'#ffffff'});break;
      case'sky':this.say(e.t);if(D.SKY[e.n].s)this.hint(`${D.SKY[e.n].n}. ${D.SKY[e.n].s}`,1);break;case'gift':this.gifts();A.play('goal');break;case'got':this.say(e.n);A.play('up');break;case'wave':{const w=`Wave ${e.n}${this.b.c.endless?'':' of '+e.of}`;this.say(e.big?`${w}: something big is coming`:w)}A.play('horn');break;case'breach':F('ring',.6,{r:60,c:'#ff6a4a'});if(!this.still&&D.display.cinema)this.shk=9;A.play('breach');this.E('.bbars').classList.add('hit');setTimeout(()=>this.E('.bbars')?.classList.remove('hit'),260);break;
      case'flag':F('ring',.9,{r:70,c:this.col[e.s][0]});this.say(e.s===0?(this.watch?`${this.b.c.sides[0].name} takes a post`:'Post captured'):(this.watch?`${this.b.c.sides[1].name} takes a post`:'They took a post'));A.play(e.s===0?'goal':'fail');break;case'sector':this.say(`Sector ${e.n} secured. Keep moving`);A.play('goal');break;case'safe':F('txt',1.100,{x2:'Through',c:'#b6f5d0',y:40});A.play('coin');break;
      case'wing':F('wing',1.35);A.play('jet');break;case'jet':F('jet',.9);A.play('jet');break;case'smoke':A.play('down');break;case'rally':F('rally',.9,{s:e.s});A.play('rally');break;case'oops':this.say(e.t);F('ring',.7,{r:46,c:'#ff8a62'});A.play('boom');this.hn=0;break;case'reserve':this.say(e.left?`Enemy reserves coming up · ${e.left} left`:'Their last reserves are coming up');A.play('horn');this.hn=0;break;case'relief':this.say(e.s===0?`The ${e.nm} has arrived: ${e.n} more units`:'Enemy reinforcements are coming in');A.play(e.s===0?'goal':'horn');this.hn=0;break;case'start':if(!this.watch)this.say('Here they come');A.play('drum');break;case'end':setTimeout(()=>this.finish(),1300);A.play(e.w===0||(this.b.c.endless&&this.b.wi>(this.o.best||0))?'win':'lose');this.say(this.b.c.endless?`The city held for ${D.num(Math.max(0,this.b.wi))} wave${this.b.wi===1?'':'s'}`:this.watch?`${this.b.c.sides[e.w].name} wins`:e.w===0?'Victory':'Defeat');break}}}
  finish(){if(this.done)return;this.done=1;this.o.end(this.b.out)}
  frame(dt){if(!this.layout())return;const b=this.b;dt=Math.min(dt,.1);this.t+=dt;
    if(!this.pause&&b.phase==='fight'){this.acc+=dt*this.sp*D.combatPlayback;let n=0;while(this.acc>1/30&&n++<9){b.step(1/30);this.acc-=1/30}if(n>=9)this.acc=0}
    if(this.nx&&this.t>=this.hu){this.hint(this.nx,1);this.nx=''}this.events();const fd=this.pause?0:dt*Math.min(this.sp,2);const fx=this.fx,cap=D.display.quality==='Low'?70:180;
    let keep=0;
    for(let i=0;i<fx.length;i++){
      const f=fx[i];f.t+=fd;
      if(f.t<f.T&&(!this.still||f.k!=='puff'&&f.k!=='fl'&&f.k!=='wreck'))fx[keep++]=f;
    }
    if(keep>cap)fx.copyWithin(0,keep-cap,keep);
    fx.length=Math.min(keep,cap);this.shk=Math.max(0,this.shk-dt*26);
    this.draw();this.drawRoute();this.hn=(this.hn||0)-dt;if(this.hn<=0){this.hn=.14;this.hud()}}
  draw(){const g=this.g,b=this.b,d=this.d,s=this.s,t=this.t;g.setTransform(d,0,0,d,0,0);g.fillStyle='#0b2023';g.fillRect(0,0,this.w,this.h);
    if(this.watch&&D.display.cinema&&!this.still){
      const target=b.units.find(u=>u.hp>0&&u.tg);
      const x=target?clampCamera(260-target.x):0,y=target?clampCamera(410-target.y):0;
      this.camX=(this.camX||0)*.94+x*.06;this.camY=(this.camY||0)*.94+y*.06;
      this.ox=this.ox0+this.camX;this.oy+=this.camY;
    }
    const sx=this.shk?(Math.random()-.5)*this.shk:0,sy=this.shk?(Math.random()-.5)*this.shk:0,k=d*s;if(this.land)g.setTransform(0,k*this.flatten,-k,0,d*(this.ox+sx)+H*k,d*(this.oy+sy));else g.setTransform(k,0,0,k*this.flatten,d*(this.ox+sx),d*(this.oy+sy));
    g.save();g.beginPath();g.rect(0,0,W,H);g.clip();g.drawImage(this.gr,0,0,W,H);if(this.solid)D.combatFX.buildings(this);SV.ground(this);g.lineJoin=g.lineCap='round';
    /* where units may go */
    const pl=this.arm||(this.drag&&this.drag.t);if((b.phase==='deploy'||pl)&&!this.watch){g.fillStyle='rgba(6,22,25,.42)';g.beginPath();g.rect(0,0,W,H);const z={city:250,conv:70,skir:540,conq:660,field:520}[b.ty];if(b.ty==='fort'){g.arc(260,600,255,0,TAU,true)}else{g.moveTo(0,z);g.lineTo(0,H);g.lineTo(W,H);g.lineTo(W,z);g.closePath()}g.fill('evenodd');g.setLineDash([9,8]);g.lineDashOffset=-t*14;g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=2;g.beginPath();if(b.ty==='fort')g.arc(260,600,255,0,TAU);else{g.moveTo(0,z);g.lineTo(W,z)}g.stroke();g.setLineDash([])}
    if(b.posts)b.posts.forEach((p,i)=>{const c=p.o<0?'#f4efe2':this.col[p.o][0],act=b.ty!=='conq'||i===b.sec;g.globalAlpha=act?1:.45;g.fillStyle=D.rgba(c,.2);g.beginPath();g.arc(p.x,p.y,60,0,TAU);g.fill();g.setLineDash([10,7]);g.lineDashOffset=-t*9;g.strokeStyle=D.rgba(c,.9);g.lineWidth=2.500;g.beginPath();g.arc(p.x,p.y,60,0,TAU);g.stroke();g.setLineDash([]);if(Math.abs(p.v)<1||p.o<0){const pc=(p.v+1)/2;g.lineWidth=5;g.strokeStyle=this.col[0][0];g.beginPath();g.arc(p.x,p.y,66,-Math.PI/2,-Math.PI/2+TAU*pc);g.stroke();g.strokeStyle=this.col[1][0];g.beginPath();g.arc(p.x,p.y,66,-Math.PI/2+TAU*pc,Math.PI*1.500);g.stroke()}this.flag(p.x,p.y,c);g.globalAlpha=1});
    if(b.core)D.damage(g,b.core.x,b.core.y,t,30,b.core.hp/b.core.mx);
    if(b.core)this.flag(b.core.x+(b.core.fort?0:0),b.core.y-(b.core.fort?4:10),this.col[0][0]);if(b.hq)b.hq.forEach((h,i)=>this.flag(h.x+2,h.y-8,this.col[i][0]));
    for(const f of b.fires){for(let i=0;i<7;i++){const a=i*2.400+f.x,R=f.r*.6*Math.sqrt((i+1)/7),q=(t*2+i*.3)%1;g.fillStyle=`rgba(255,${150-q*90|0},40,${.7*(1-q)})`;g.beginPath();g.arc(f.x+Math.cos(a)*R,f.y+Math.sin(a)*R-q*12,(1-q)*8+2,0,TAU);g.fill()}}
    for(const f of this.fx)if(f.k==='wreck'){g.globalAlpha=C((f.T-f.t)/2,0,.8);g.fillStyle='#2a2521';g.save();g.translate(f.x,f.y);g.rotate(f.a);D.rr(g,-f.r*.8,-f.r*.5,f.r*1.600,f.r,3);g.fill();g.fillStyle='#4a4038';D.rr(g,-f.r*.5,-f.r*.3,f.r,f.r*.5,2);g.fill();g.restore();g.globalAlpha=1;const q=(t*.8+f.x)%1;g.fillStyle=`rgba(40,36,34,${.4*(1-q)})`;g.beginPath();g.arc(f.x+q*8,f.y-q*24,4+q*9,0,TAU);g.fill()}
    const S=this.sel&&this.sel.hp>0?this.sel:null;if(S)this.circles(S);
    D.combatFX.structures(this,S);
    if(this.drag&&this.drag.u&&this.drag.on){const u=this.drag.u;g.setLineDash([7,6]);g.strokeStyle='#fff';g.lineWidth=2.500;g.beginPath();g.moveTo(u.x,u.y);g.lineTo(this.drag.x,this.drag.y);g.stroke();g.setLineDash([]);g.beginPath();g.arc(this.drag.x,this.drag.y,u.r+4,0,TAU);g.stroke()}
    SV.path(this);
    let ordered=b.units;
    if(this.solid){
      if(this.depthTick!==b.tk||this.depthLand!==this.land||this.depth?.length!==b.units.length){
        this.depthTick=b.tk;this.depthLand=this.land;
        this.depth=b.units.slice().sort((a,b)=>this.land?a.x-b.x:a.y-b.y);
      }
      ordered=this.depth;
    }
    for(const u of ordered)if(u.hp>0&&u.k!=='air')this.unit(u);
    SV.aid(this);
    for(const p of b.proj){const q=1-p.t/p.T,x=D.lerp(p.x,p.tx,q),y=D.lerp(p.y,p.ty,q);if(this.solid&&(p.arc||p.bomb||p.weapon||p.lob||p.rk)){D.combatFX.projectile(this,p,q);continue}D.trail(g,p,x,y);if(p.lob){const z=Math.sin(Math.PI*q);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x,y,2.5,1.8,0,0,TAU);g.fill();g.fillStyle='#2f3a2a';g.beginPath();g.arc(x,y-z*14,2.6,0,TAU);g.fill();g.fillStyle='#9fb07a';g.beginPath();g.arc(x-.6,y-z*14-.6,1,0,TAU);g.fill()}else if(p.rk){const a=Math.atan2(p.ty-p.y,p.tx-p.x);g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='rgba(235,232,222,.55)';g.lineWidth=2.4;g.beginPath();g.moveTo(-22,0);g.lineTo(-6,0);g.stroke();g.fillStyle='#3c4a3c';g.fillRect(-6,-1.6,9,3.2);g.fillStyle='#d9c27a';g.beginPath();g.moveTo(3,-2.4);g.lineTo(8,0);g.lineTo(3,2.4);g.fill();g.fillStyle='#ffb45e';g.beginPath();g.arc(-7,0,2.2,0,TAU);g.fill();g.restore()}else if(p.weapon){
      g.save();g.translate(x,y);g.rotate(Math.atan2(p.ty-p.y,p.tx-p.x));
      g.fillStyle=D.ARSENAL[p.weapon].color;g.beginPath();g.moveTo(10,0);g.lineTo(-8,4);g.lineTo(-5,0);g.lineTo(-8,-4);g.closePath();g.fill();
      g.fillStyle='#fff';g.fillRect(-6,-1,9,2);g.restore();
    }else if(p.arc||p.bomb){const z=Math.sin(Math.PI*q)*(p.bomb?0:1);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x+z*16,y+z*20,4,3,0,0,TAU);g.fill();g.fillStyle='#2b2622';g.beginPath();g.arc(x,y,3.500+z*3.500,0,TAU);g.fill();g.fillStyle='#ffb45e';g.beginPath();g.arc(x,y,1.500+z*1.500,0,TAU);g.fill()}else{const a=Math.atan2(p.ty-p.y,p.tx-p.x);g.strokeStyle='#ffe6b0';g.lineWidth=3;g.beginPath();g.moveTo(x-Math.cos(a)*13,y-Math.sin(a)*13);g.lineTo(x,y);g.stroke()}}
    this.fxDraw(g);
    for(const u of ordered)if(u.hp>0&&u.k==='air')this.unit(u);
    for(const z of b.zones){for(let i=0;i<16;i++){const a=i*2.399,R=z.r*Math.sqrt((i+.5)/16),q=Math.sin(t*.8+i)*5;g.fillStyle=`rgba(226,230,228,${.3*Math.min(1,z.t/2)})`;g.beginPath();g.arc(z.x+Math.cos(a)*R+q,z.y+Math.sin(a)*R,24,0,TAU);g.fill()}}
    for(const w of b.warn){const q=w.t/w.T;g.strokeStyle='#ff5a3c';g.lineWidth=3;g.beginPath();g.arc(w.x,w.y,50+q*26,0,TAU);g.stroke();g.fillStyle='rgba(255,90,60,.18)';g.beginPath();g.arc(w.x,w.y,50,0,TAU);g.fill();g.beginPath();g.moveTo(w.x-60,w.y);g.lineTo(w.x-36,w.y);g.moveTo(w.x+36,w.y);g.lineTo(w.x+60,w.y);g.moveTo(w.x,w.y-60);g.lineTo(w.x,w.y-36);g.moveTo(w.x,w.y+36);g.lineTo(w.x,w.y+60);g.stroke()}
    if(this.arm&&this.hov){const[x,y]=this.hov,e=b.canPlace(this.arm,x,y);g.globalAlpha=.85;const preview={...T[this.arm],mx:T[this.arm].hp,t:this.arm,x,y,s:0};D.equip(b,preview);this.circles(preview,e?'#ff6a4a':'#ffffff');this.ghostU(this.arm,x,y);g.globalAlpha=1}
    if(this.abil&&this.abil!=='rally'&&this.hov){
      const [x,y]=this.hov,a=D.ABIL[this.abil],targets=b.targets(this.abil,x,y);
      const tint=a.miss&&!targets.length?'#ff8170':a.color||'#ffe3a0';
      g.save();g.strokeStyle=tint;g.fillStyle=D.rgba(tint,.13);g.lineWidth=3;
      g.beginPath();g.arc(x,y,a.r,0,TAU);g.fill();g.stroke();
      g.beginPath();g.moveTo(x-10,y);g.lineTo(x+10,y);g.moveTo(x,y-10);g.lineTo(x,y+10);g.stroke();
      for(const u of targets){g.beginPath();g.arc(u.x,u.y,u.r+7,0,TAU);g.stroke()}
      g.restore();
    }
    this.weather(g);g.restore();
    /* bars and words stay upright */
    g.setTransform(d,0,0,d,0,0);for(const u of b.units){if(u.hp<=0||u.ls<0)continue;const[X,Y]=this.P(u.x,u.y),w=u.r*1.700*s,y=Y-(u.r+(this.solid?(u.k==='air'?21:12):9))*s;if(u.hp<u.mx-.500||u.t==='jug'){const q=C(u.hp/u.mx,0,1);g.fillStyle='rgba(6,20,23,.75)';g.fillRect(X-w/2-1,y-1,w+2,5);g.fillStyle=u.s===0?(q<.35?'#ffc36b':'#8ff0b5'):'#ff7a5a';g.fillRect(X-w/2,y,w*q,3)}
      const n=u.up?u.up[0]+u.up[1]:0;if(u.s===0&&u.t!=='trk'&&(u.rk||n)){g.strokeStyle='#ffe3a0';g.lineWidth=1.600;for(let i=0;i<Math.min(4,u.rk);i++){const yy=Y+(u.r+4)*s+i*3.200;g.beginPath();g.moveTo(X-3.500,yy);g.lineTo(X,yy+2.600);g.lineTo(X+3.500,yy);g.stroke()}g.fillStyle='#ffffff';for(let i=0;i<n;i++){g.beginPath();g.arc(X+(u.r*s)+2,Y-(u.r*s)+i*5+3,1.900,0,TAU);g.fill()}}}
    g.textAlign='center';g.textBaseline='middle';for(const f of this.fx)if(f.k==='txt'){const[X,Y]=this.P(f.x,f.y),q=f.t/f.T;g.globalAlpha=1-q*q;g.font='700 14px "Barlow Condensed","Arial Narrow",sans-serif';g.lineWidth=3;g.strokeStyle='rgba(6,20,23,.8)';g.strokeText(f.x2,X,Y-18-q*20);g.fillStyle=f.c;g.fillText(f.x2,X,Y-18-q*20);g.globalAlpha=1}}
  /* ---- rain, snow, fog, dust and the dark. Always falls down the screen, whichever way the field lies ---- */
  weather(g){const K=this.b.sky;if(!K||K==='clear')return;const t=this.still?0:this.t,dn=this.land?[1,0]:[0,1],rt=this.land?[0,-1]:[1,0],A=this.land?H:W,Bh=this.land?W:H,at=(a,b)=>this.land?[b,H-a]:[a,b];
    if(K==='night'){const q=2,c=this.nc||(this.nc=Object.assign(document.createElement('canvas'),{width:W/q,height:H/q})),n=c.getContext('2d');if(!this.lt){const l=this.lt=document.createElement('canvas');l.width=l.height=64;const z=l.getContext('2d'),r=z.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.45,'rgba(0,0,0,.62)');r.addColorStop(1,'rgba(0,0,0,0)');z.fillStyle=r;z.fillRect(0,0,64,64)}
      n.globalCompositeOperation='source-over';n.globalAlpha=1;n.clearRect(0,0,W/q,H/q);n.fillStyle='rgba(6,14,40,.62)';n.fillRect(0,0,W/q,H/q);n.globalCompositeOperation='destination-out';const lamp=(x,y,R,a)=>{n.globalAlpha=C(a,0,1);n.drawImage(this.lt,(x-R)/q,(y-R)/q,R*2/q,R*2/q)},b=this.b;
      if(b.core)lamp(b.core.x,b.core.y,150,.85);if(b.hq)for(const h of b.hq)lamp(h.x,h.y,92,.7);if(b.posts)for(const p of b.posts)lamp(p.x,p.y,88,.5);for(const h of b.houses)if(h[6]>0&&h[4]<2)lamp(h[0],h[1],30,.42);for(const u of b.units)if(u.hp>0)lamp(u.x,u.y,u.s===0?u.r+44:u.r+24,u.s===0?.7:.5);for(const f of b.fires)lamp(f.x,f.y,f.r*2.2,.8);for(const p of b.proj){const v=1-p.t/p.T;lamp(D.lerp(p.x,p.tx,v),D.lerp(p.y,p.ty,v),24,.7)}for(const f of this.fx){const v=1-f.t/f.T;if(f.k==='boom')lamp(f.x,f.y,f.r*3.2,v);else if(f.k==='fl')lamp(f.x,f.y,f.big?84:46,v*.8)}
      n.globalAlpha=1;g.drawImage(c,0,0,W,H);return}
    if(K==='fog'){g.fillStyle='rgba(206,216,220,.17)';g.fillRect(0,0,W,H);if(!this.fg){const c=this.fg=document.createElement('canvas');c.width=c.height=200;const z=c.getContext('2d'),r=z.createRadialGradient(100,100,10,100,100,100);r.addColorStop(0,'rgba(228,234,236,.4)');r.addColorStop(1,'rgba(228,234,236,0)');z.fillStyle=r;z.fillRect(0,0,200,200)}for(let i=0;i<11;i++){const R=170+i%4*46,[x,y]=at(((i*137+t*(7+i%3*4))%(A+420))-210,(i*211)%Bh+Math.sin(t*.2+i)*18);g.drawImage(this.fg,x-R,y-R*.75,R*2,R*1.5)}return}
    g.fillStyle={rain:'rgba(16,36,58,.2)',snow:'rgba(232,240,248,.13)',dust:'rgba(206,150,78,.24)'}[K];g.fillRect(0,0,W,H);
    if(K==='snow'){g.fillStyle='rgba(255,255,255,.86)';g.beginPath();for(let i=0;i<110;i++){const [x,y]=at((i*97.3+Math.sin(t*.7+i)*16+t*9)%A,(i*61.7+t*(34+i%5*9))%Bh),R=1.1+i%4*.55;g.moveTo(x+R,y);g.arc(x,y,R,0,TAU)}g.fill();return}
    const N=K==='rain'?95:60,L=K==='rain'?[2.5,17]:[34,3],V=K==='rain'?[70,560]:[330,16];g.strokeStyle=K==='rain'?'rgba(206,226,246,.42)':'rgba(250,222,170,.34)';g.lineWidth=K==='rain'?1.5:2;g.beginPath();for(let i=0;i<N;i++){const k=.8+i%5*.1,[x,y]=at((i*113.7+t*V[0]*k)%(A+60)-30,(i*71.3+t*V[1]*k)%(Bh+40)-20);g.moveTo(x,y);g.lineTo(x-rt[0]*L[0]-dn[0]*L[1],y-rt[1]*L[0]-dn[1]*L[1])}g.stroke()}
  circles(u,c='#ffffff'){const g=this.g;g.fillStyle=D.rgba(c,.1);g.strokeStyle=D.rgba(c,.75);g.lineWidth=2;if(u.rg){g.beginPath();g.arc(u.x,u.y,u.rg,0,TAU);g.fill();g.stroke()}if(u.mn){g.strokeStyle='rgba(255,106,74,.6)';g.beginPath();g.arc(u.x,u.y,u.mn,0,TAU);g.stroke()}const a=u.heal||u.feed||u.ward||u.spot;if(a){g.setLineDash([4,6]);g.strokeStyle=u.heal?'#8ff0b5':'#ffe3a0';g.beginPath();g.arc(u.x,u.y,a,0,TAU);g.stroke();g.setLineDash([])}}
  flag(x,y,c){const g=this.g,w=Math.sin(this.t*3+x)*2;/* stand upright when the field lies sideways */g.save();g.translate(x,y);if(this.land)g.rotate(-Math.PI/2);x=0;y=0;g.strokeStyle='#2b2622';g.lineWidth=3;g.beginPath();g.moveTo(x,y+4);g.lineTo(x,y-26);g.stroke();g.fillStyle=c;g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.beginPath();g.moveTo(x,y-26);g.quadraticCurveTo(x+9,y-30+w,x+20,y-25-w);g.lineTo(x+20,y-13-w);g.quadraticCurveTo(x+9,y-18+w,x,y-13);g.closePath();g.fill();g.stroke();g.restore()}
  ghostU(t,x,y){if(this.solid)return D.forces.preview(this,t,x,y);const g=this.g,c=this.col[0],s=D.sprite(t,c[0],c[1]),z=s.z;g.save();g.translate(x,y);g.rotate(-Math.PI/2);g.drawImage(s,-z/2,-z/2,z,z);if(D.hasTurret(t))g.drawImage(D.sprite(t,c[0],c[1],'2'),-z/2,-z/2,z,z);g.restore()}
  unit(u){const g=this.g,c=this.col[u.s],t=this.t,k=u.f<1?.86:1,mv=this.b.t-(u.mv||-9)<.12,fr=(u.t==='walker'||u.t==='inf'||u.t==='marine'||u.t==='rifle'||u.t==='rpg'||D.special.includes(u.t)||D.agents?.includes(u.t))&&mv?1+Math.floor(u.wk/5)%4:0,air=u.k==='air',fl=this.b.t-u.fl;
    g.fillStyle=air?'rgba(0,0,0,.22)':'rgba(0,0,0,.28)';g.beginPath();g.ellipse(u.x+(air?16:2.500),u.y+(air?24:4),u.r*1.050*k,u.r*.8*k,0,0,TAU);g.fill();
    if(u===this.sel){g.strokeStyle='#fff';g.lineWidth=2.500;g.beginPath();g.arc(u.x,u.y,u.r+6+Math.sin(t*5),0,TAU);g.stroke()}
    if(u.mode==='hold'&&u.hold>4&&u.s===0&&u.ar===0&&u.up[1]>1){g.strokeStyle='#c3aa7a';g.lineWidth=5;g.beginPath();g.arc(u.x,u.y,u.r+5,-2.800,-.300);g.stroke()}
    if(this.solid&&SV.carrying(u))return;
    if(this.solid||u.flight)D.forces.unit(this,u,mv);
    else{const s=D.sprite(u.t,c[0],c[1],'',fr),z=s.z*k,foot=u.t==='inf'||u.t==='marine'||u.t==='rifle'||u.t==='rpg'||D.special.includes(u.t)||D.agents?.includes(u.t);g.save();g.translate(u.x,u.y);g.save();g.rotate(foot&&u.tg?u.ta:u.a);if(!D.hasTurret(u.t)&&fl<.08)g.translate(-1.500,0);g.drawImage(s,-z/2,-z/2,z,z);g.restore();
    if(D.hasTurret(u.t)){g.rotate(u.ta);if(fl<.14)g.translate(-(u.t==='art'?6:3.500)*(1-fl/.14),0);g.drawImage(D.sprite(u.t,c[0],c[1],'2'),-z/2,-z/2,z,z)}
    if(u.t==='air'&&!u.modules.includes("veil")){g.rotate(this.still?0:t*26);const r=D.sprite('rotor','#000000','#000000');g.drawImage(r,-z/2,-z/2,z,z)}g.restore()}
    D.motion(this,u,mv);
    if(u.offline>this.b.t||D.jammedDrone(this.b,u)){
      g.save();g.translate(u.x,u.y);g.strokeStyle='#78eaff';g.lineWidth=3;
      g.beginPath();g.arc(0,0,u.r+5,-Math.PI/2,(u.offline-this.b.t)/6*TAU-Math.PI/2);g.stroke();
      g.restore();
    }
    if(!this.still&&this.b.t-u.hit<.07){g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.arc(u.x,u.y,u.r*.8,0,TAU);g.fill()}}
  fxDraw(g){for(const f of this.fx){const q=f.t/f.T;
    if(f.k==='wreck'&&!this.still&&q<.82){
      const r=(f.blast||18)*(.26+.05*Math.sin(f.t*21))*(1-q);
      g.save();g.globalAlpha=.86;
      for(let i=-1;i<=1;i++){
        const x=f.x+i*r*.68,y=f.y-r*(1+.28*Math.sin(f.t*16+i));
        const glow=g.createRadialGradient(x,y,0,x,y,r*1.5);
        glow.addColorStop(0,'#fff6ae');glow.addColorStop(.42,'#ff9a19');glow.addColorStop(1,'#e9370000');
        g.fillStyle=glow;g.fillRect(x-2*r,y-2*r,4*r,4*r);
      }
      g.restore();continue;
    }
    if(this.solid){
      if(f.k==='boom'){D.combatFX.explosion(this,f,q);continue}
      if(f.k==='jet'||f.k==='wing'){D.combatFX.flight(this,f,q);continue}
    }
    switch(f.k){
    case'tr':{const a=Math.atan2(f.ty-f.y,f.tx-f.x),x=f.x+Math.cos(a)*f.r,y=f.y+Math.sin(a)*f.r;g.strokeStyle=f.s===0?`rgba(255,240,190,${1-q})`:`rgba(255,190,150,${1-q})`;g.lineWidth=1.800;g.beginPath();g.moveTo(D.lerp(x,f.tx,q*.7),D.lerp(y,f.ty,q*.7));g.lineTo(D.lerp(x,f.tx,Math.min(1,q*.7+.4)),D.lerp(y,f.ty,Math.min(1,q*.7+.4)));g.stroke();break}
    case'fl':{const R=f.r*(f.big?1.500:1.050),x=f.x+Math.cos(f.a)*R,y=f.y+Math.sin(f.a)*R,z=(f.big?11:5.500)*(1-q);g.fillStyle='#fff2c4';g.beginPath();g.arc(x,y,z,0,TAU);g.fill();g.fillStyle='rgba(255,170,70,.7)';g.beginPath();g.arc(x+Math.cos(f.a)*z,y+Math.sin(f.a)*z,z*.8,0,TAU);g.fill();break}
    case'screen':D.burst(g,f,q);break;
    case'boom':{if(!this.still)D.burst(g,f,q);const R=f.r*(.5+q*.7);g.fillStyle=`rgba(60,50,44,${.5*(1-q)})`;for(let i=0;i<6;i++){const a=i*1.050+f.x;g.beginPath();g.arc(f.x+Math.cos(a)*R*.7,f.y+Math.sin(a)*R*.7-q*10,R*.42,0,TAU);g.fill()}if(q<.6){g.fillStyle=`rgba(255,${200-q*180|0},90,${1-q*1.500})`;g.beginPath();g.arc(f.x,f.y,R*.75,0,TAU);g.fill();g.fillStyle=`rgba(255,248,214,${1-q*1.700})`;g.beginPath();g.arc(f.x,f.y,R*.42,0,TAU);g.fill()}g.strokeStyle=`rgba(255,240,210,${.6*(1-q)})`;g.lineWidth=2.500;g.beginPath();g.arc(f.x,f.y,R*1.150,0,TAU);g.stroke();break}
    case'puff':g.fillStyle=`rgba(214,206,188,${.6*(1-q)})`;for(let i=0;i<4;i++){const a=i*1.700+f.y;g.beginPath();g.arc(f.x+Math.cos(a)*(5+q*14),f.y+Math.sin(a)*(5+q*12)-q*7,4+q*8,0,TAU);g.fill()}break;
    case'ring':g.strokeStyle=D.rgba(f.c,1-q);g.lineWidth=4*(1-q)+1;g.beginPath();g.arc(f.x,f.y,f.r*(.3+q),0,TAU);g.stroke();break;
    case'plus':g.fillStyle=`rgba(143,240,181,${1-q})`;g.fillRect(f.x+10-4,f.y-14-q*12-1.300,8,2.600);g.fillRect(f.x+10-1.300,f.y-14-q*12-4,2.600,8);break;
    case'wing':{
      g.save();g.translate(f.x-410+q*820,f.y-190+q*360);g.rotate(.41);
      g.fillStyle='#132332';g.strokeStyle='#9fbdd1';g.lineWidth=1.8;g.beginPath();
      for(const [x,y] of [[37,0],[-24,-65],[-11,-20],[-22,-11],[-14,0],[-22,11],[-11,20],[-24,65]])g.lineTo(x,y);
      g.closePath();g.fill();g.stroke();g.fillStyle='#a8e8ff';g.fillRect(12,-3,8,6);g.restore();break}
    case'downed':{const x=f.x-120+q*150,y=f.y-180+q*q*190;g.save();g.translate(x,y);g.rotate(.87+q*2.6);g.fillStyle=D.mix(this.col[f.s][1],'#20282b',.4);jet(g);g.restore();for(let i=0;i<6;i++){const k=q-i*.05;if(k<0)continue;const sx=f.x-120+k*150,sy=f.y-180+k*k*190;g.fillStyle=`rgba(${i<2?'255,150,60':'60,56,52'},${(1-q)*.5})`;g.beginPath();g.arc(sx,sy,4+i*2.2,0,TAU);g.fill()}if(q>.9){g.fillStyle=`rgba(255,180,90,${(1-q)*8})`;g.beginPath();g.arc(f.x+30,f.y+10,26,0,TAU);g.fill()}break}
    case'jet':{for(const o of[0,-34]){const x=f.x-300+q*760+o,y=f.y-560+q*900+o*.5;g.save();g.translate(x,y);g.rotate(.87);g.fillStyle='rgba(0,0,0,.2)';g.save();g.translate(26,10);jet(g);g.restore();g.fillStyle=D.mix(this.col[f.s][1],'#20282b',.4);jet(g);g.restore()}break}
    case'rally':for(const u of this.b.units)if(u.s===f.s&&u.hp>0){g.strokeStyle=`rgba(255,227,160,${1-q})`;g.lineWidth=3;g.beginPath();g.arc(u.x,u.y,u.r+q*18,0,TAU);g.stroke()}break}}}
  /* ---- the dashboard around the field ---- */
  hud(full){const b=this.b,E=this.E,f=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');const bar=(l,v,c,r)=>`<div class="bb"><span>${l}</span><i><em style="width:${C(v,0,100).toFixed(0)}%;background:${c}"></em></i><b>${r}</b></div>`,me=this.col[0][0],th=this.col[1][0];let h='';
    if(b.ty==='city')h=bar('City',b.core.hp,me,Math.ceil(b.core.hp))+`<div class="bw">${D.ic('war')}${b.c.endless?`Wave ${Math.max(1,b.wi+1)}`:`${Math.max(0,b.wi+1)} / ${b.wv.length}`}</div>`;else if(b.ty==='fort')h=bar('Fort',b.core.hp,me,Math.ceil(b.core.hp))+`<div class="bw">${D.ic('clock')}${f(Math.max(0,b.left))}</div>`;else if(b.ty==='conv')h=`<div class="bw wide">${[...Array(b.trucks)].map((_,i)=>`<u class="${i<b.arr?'y':i>=b.trucks-b.lostT?'n':''}"></u>`).join('')}<span>${b.arr} through, need ${b.need}</span></div>`;else if(b.ty==='skir')h=bar(this.watch?b.c.sides[0].name:'You',b.tix[0],me,Math.ceil(b.tix[0]))+bar(this.watch?b.c.sides[1].name:'Them',b.tix[1],th,Math.ceil(b.tix[1]));else if(b.ty==='conq')h=`<div class="bw wide">${b.posts.map((p,i)=>`<u class="${p.o===0?'y':i===b.sec?'a':''}"></u>`).join('')}<span>Sector ${Math.min(3,b.sec+1)} of 3</span></div><div class="bw">${D.ic('clock')}${f(Math.max(0,b.left))}</div>`;else h=bar(this.watch?b.c.sides[0].name:'Your morale',b.mor[0],me,Math.ceil(b.mor[0]))+bar(this.watch?b.c.sides[1].name:'Their morale',b.mor[1],th,Math.ceil(b.mor[1]));
    /* how many of them are left, so a fight never feels endless */
    if(b.phase!=='deploy'&&!b.c.endless&&!b.c.drill&&!this.watch){const n=b.foes(),q=n===1?'1 enemy squad left':n+' enemy squads left';h+=`<div class="bw foe" aria-hidden="true">${D.ic('people')}${n}</div>`;if(q!==this.hf){this.hf=q;E('.bo span').textContent=q}}
    if(h!==this.h1){this.h1=h;E('.bbars').innerHTML=h}
    SV.status(this);if(this.watch)return;
    {const n=b.phase==='deploy'?b.units.filter(u=>u.s===0&&u.t!=='trk').length:-1,q=this.digging&&this.t>=this.hu&&b.phase==='deploy'?'Tap or drag to build · Done returns to units':this.ht&&this.t<this.hu?this.ht:n===0?'Tap a card below, then tap the field. Or drag the card there.':n>0&&n<3?'Drag a unit to move it. Keep some supply for later.':n>0?(b.ty==='conq'?'Ready? Attack when you like.':'Ready? Start when you like.'):'';if(q!==this.hq){this.hq=q;const e=E('.bhint');e.textContent=q;e.classList.toggle('on',!!q)}}
    const sup=Math.floor(b.supply[0]),ro=b.roster(0),L=[...(D.agents||[]),...D.formations].filter(k=>ro[k]||(D.reserveUnit(k)&&b.resv[0]>0));
    /* The tray is put together when the list of units changes. After that only what changed is touched: the portraits are big, and building
       the whole tray again every time the supply ticked cost more than the fight itself */
    const kit=L.join()+'|'+!!this.solid;
    if(kit!==this.h2&&!(this.drag&&this.drag.t)){const o=E('.bcards'),sl=o?o.scrollLeft:0,st=o?o.scrollTop:0,[c0,c1]=this.col[0];this.h2=kit;
      E('.btray').innerHTML=`<div class="bsup">${D.ic('m')}<b></b></div><div class="bcards">${L.map(k=>`<button class="uc" data-u="${k}" aria-label="${D.UNIT[k].n}"><img src="${D.unitURI(k,c0,c1)}" alt="" draggable="false"><b></b><span>${D.UNIT[k].n}</span><em></em></button>`).join('')}</div>`;
      const z=E('.bcards');z.scrollLeft=sl;z.scrollTop=st;this.tray={sup:E('.bsup b'),L:L.map((k,i)=>{const[img,cost,,left]=z.children[i].children;if(this.solid)D.portrait?.(img,k,this.col[0]);return{k,e:z.children[i],cost,left}})}}
    if(this.tray){const T=this.tray;if(T.n!==sup)T.sup.textContent=T.n=sup;
      for(const q of T.L){const n=ro[q.k]?ro[q.k].n:0,c=b.cost(q.k),cl='uc'+(this.arm===q.k?' on':'')+(sup<c||!c?' off':'')+(n?'':' res'),x=String(c||'0'),y=String(n||(c&&b.resv[0]?'R'+b.resv[0]:0));
        if(q.cl!==cl)q.e.className=q.cl=cl;if(q.x!==x)q.cost.textContent=q.x=x;if(q.y!==y)q.left.textContent=q.y=y}}
    const c=b.phase==='deploy'||this.digging&&b.phase==='fight'?SV.controls(this):`<div class="seg3 four">${[['adv','Advance'],['def','Hold'],['ret','Fall back']].map(([k,n])=>`<button data-o="${k}" class="${b.stance[0]===k?'on':''}">${D.ic(k)}${n}</button>`).join('')}${b.phase==='fight'&&!b.c.drill?`<button data-b="dig">${D.ic('build')}Build</button>`:''}</div>`;if(c!==this.h3){this.h3=c;E('.bcmd').innerHTML=c}
    const a=b.phase==='fight'?['strike','smoke','rally'].map(k=>{
      const arsenal=k==='strike',armed=arsenal?D.ARSENAL[this.abil]:this.abil===k;
      const q=b.cd[k],label=arsenal?'Arsenal':D.ABIL[k].n,icon=armed?.icon||k;
      const timer=arsenal?b.strikeTimer||8:D.ABIL[k].cd;
      return `<button class="ab${armed?' on':''}${q>0?' cd':''}" data-p="${k}" aria-label="${armed?'Cancel '+(armed.n||label):label}" style="--p:${(q/timer*100).toFixed(0)}%">${q>0?`<b>${Math.ceil(q)}s</b>`:D.ic(icon)}<span>${armed?'Cancel':label}</span></button>`;
    }).join(''):'';
    if(a!==this.h4){this.h4=a;E('.bab').innerHTML=a}
    const S=this.sel,bs=E('.bsel');if(S&&S.hp>0&&S.s===0&&S.t!=='trk'){const o=b.upg(S),m=`<div class="bs1"><img src="${D.unitURI(S.t,this.col[0][0],this.col[0][1])}" alt=""><div><b>${D.UNIT[S.t].n} ${S.markLevel?D.marks[S.markLevel]:''}</b><span>${D.RANK[S.rk]}. ${S.kl||0} down${SV.info(b,S)}</span></div><i><em style="width:${(S.hp/S.mx*100).toFixed(0)}%${S.hp<S.mx*.3?';background:#ff6a4a':S.hp<S.mx*.6?';background:#ffb45c':''}"></em></i><button class="rb" data-b="desel" aria-label="Close">${D.ic('x')}</button></div><div class="fieldstats">${S.crew?S.crew+" crew · ":S.survivors?"Dismounted crew · ":""}HP ${Math.ceil(S.hp)} · DMG ${S.dm.toFixed(1)} · RNG ${Math.round(S.rg)} · ${S.rt.toFixed(2)}/s${S.nv!==undefined&&S.ar===0&&!b.c.endless?' · NERVE '+Math.round(S.nv/10)*10:''}${S.spl?' · BLAST '+Math.round(S.spl):''}${D.jammedDrone(b,S)?' · JAMMED':''}</div>${!this.plot&&b.phase==='fight'&&b.houses.length&&(D.urban.heavy(S)||D.urban.shelter(S))&&b.houses.some(h=>h[6]>0&&Math.hypot(h[0]-S.x,h[1]-S.y)<190)?'<div class="coverhint">'+(D.urban.heavy(S)?'Tap a gold building to demolish · drag to move':'Tap a mint building to take cover')+'</div>':''}${this.routeControls(S)}<div class="bs2">${o.map((x,i)=>x?`<button class="ug${sup<x.c||x.lock?' off':''}" data-g="${x.i}"><b>${[0,"I","II","III"][x.tier]} · ${esc(x.n)}</b><span>${x.lock?'Other path chosen':esc(x.s)}</span><em>${x.lock?'':x.c}</em></button>`:`<div class="ug done"><b>${D.UPG[S.t][i][2][0]}</b><span>Tier III in service</span></div>`).join('')}</div>`;if(m!==this.h5){this.h5=m;bs.innerHTML=m}if(bs.hidden)bs.hidden=false;this.bft=E('.bf').getBoundingClientRect().top-this.root.getBoundingClientRect().top}else if(!bs.hidden){bs.hidden=true;this.h5='';this.sel=null}
  }
  routeControls(u){
    if(this.b.phase!=='fight'||this.watch)return '';
    const editing=this.plot?.unit===u;
    const button=(key,label,on=false)=>'<button data-b="nav-'+key+'" class="'+(on?'chosen':'')+'">'+label+'</button>';
    return '<div class="routepad">'+(editing?
      '<div>'+['←','↑','↓','→'].map((a,i)=>button(i,a)).join('')+'</div><div>'+button('undo','Undo')+button('cancel','Cancel')+button('go','Go · '+this.plot.points.length,true)+'</div>':
      '<div>'+button('auto','Auto',!u.rout&&!u.routeStops&&u.mode!=='move'&&!u.manualHold)+button('plan','Route ↗',u.mode==='move'&&!u.rout)+button('hold','Hold',u.manualHold&&!u.rout)+(u.k==='air'?'':button('back','Pull back',!!u.rout?.ord))+'</div>')+'</div>';
  }
  waypoint(x,y){
    const p=this.plot,u=p.unit;
    if(p.points.length>=12)return this.say('12 points · Go or Undo');
    if(!Number.isFinite(x+y)||x<0||x>W||y<0||y>H)return this.say('Choose a point on the map');
    x=C(x,14,W-14);y=C(y,14,H-14);
    if(u.k!=='air'&&!this.b.ok(x,y,u.k))return this.say('Blocked terrain');
    p.points.push([x,y]);this.hn=0;D.audio.play('tap');
  }
  navigate(key){
    const u=this.sel,b=this.b;
    if(!u||u.hp<=0||u.s||b.phase!=='fight'||this.watch)return;
    this.hn=0;
    if(key==='plan'){
      this.plot={unit:u,points:[]};this.arm=this.abil=null;
      this.hint('Tap map points or arrows, then Go');return;
    }
    if(key==='auto'||key==='hold'){b.direct(u,key);this.plot=null;return}
    if(key==='back'){const e=b.withdraw(u);this.plot=null;this.say(e||'Pulling back');D.audio.play(e?'no':'horn');return}
    if(this.plot?.unit!==u)return;
    const p=this.plot.points;
    if(key==='undo'){p.pop();return}
    if(key==='cancel'){this.plot=null;return}
    if(key==='go'){
      if(!p.length)return this.say('Add a waypoint first');
      b.direct(u,'route',p);this.plot=null;this.say('Following route');return;
    }
    const [x,y]=p.at(-1)||[u.x,u.y],[X,Y]=this.P(x,y);
    const [dx,dy]=[[-1,0],[0,-1],[0,1],[1,0]][+key];
    const [a,c]=this.Q(X+dx*12,Y+dy*12),scale=60/Math.max(.01,hyp(a-x,c-y));
    this.waypoint(x+(a-x)*scale,y+(c-y)*scale);
  }
  drawRoute(){
    if(this.b.airDrops?.length){
      const g=this.g;g.save();g.setTransform(this.d,0,0,this.d,0,0);
      for(const p of this.b.airDrops){
        const [x,y]=this.P(p.x,p.y),lift=Math.max(0,p.due-this.b.t)*16;
        g.save();g.translate(x,y-lift);g.strokeStyle='#183c43';g.fillStyle=p.s?'#ff9878':'#8de2bf';
        g.beginPath();g.arc(0,-8,10,Math.PI,2*Math.PI);g.closePath();g.fill();g.stroke();
        g.beginPath();g.moveTo(-9,-8);g.lineTo(0,3);g.lineTo(9,-8);g.stroke();
        if(p.t==='walker')g.fillRect(-4,2,8,7);else{g.beginPath();g.arc(0,5,3,0,2*Math.PI);g.fill()}g.restore();
      }g.restore();
    }
    if(this.abil&&this.hov&&D.ARSENAL[this.abil]){
      const g=this.g,[x,y]=this.P(...this.hov),weapon=D.ARSENAL[this.abil];
      g.save();g.setTransform(this.d,0,0,this.d,0,0);g.translate(x,y);
      g.lineWidth=2;g.strokeStyle=weapon.color||'#ffd986';
      for(let i=0;i<4;i++){g.beginPath();g.moveTo(7,-12);g.lineTo(12,-12);g.lineTo(12,-7);g.stroke();g.rotate(Math.PI/2)}
      g.fillStyle='#14242bef';g.font='bold 12px system-ui';g.textAlign='center';
      const w=g.measureText(weapon.n).width+14;g.fillRect(-w/2,16,w,19);
      g.fillStyle='#fff';g.fillText(weapon.n,0,30);g.restore();
    }
    if(this.digging==='trench'){
      const g=this.g;
      g.save();g.setTransform(this.d,0,0,this.d,0,0);
      for(const t of this.b.trenches)if(t.hp>0)for(const point of [t.a,t.z]){
        const [x,y]=this.P(point.x,point.y);
        g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fillStyle='#20322f';g.fill();
        g.strokeStyle='#ffd67f';g.lineWidth=2;g.stroke();
      }
      g.restore();
    }
    const u=this.sel;
    if(this.plot&&(!u||this.plot.unit!==u||u.hp<=0||this.abil||this.arm))this.plot=null;
    if(!u||u.hp<=0||this.watch)return;
    const pts=this.plot?.points||(u.mode==='move'&&u.routeStops);
    if(!pts?.length)return;
    const g=this.g,color=this.plot?'#ffd477':'#76f1d2';
    g.save();g.setTransform(this.d,0,0,this.d,0,0);g.lineWidth=2.5;g.strokeStyle=color;
    g.textAlign='center';g.textBaseline='middle';g.font='bold 11px sans-serif';
    let [x,y]=this.P(u.x,u.y);
    pts.forEach(([a,c],i)=>{
      const [X,Y]=this.P(a,c),angle=Math.atan2(Y-y,X-x);
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
      g.save();g.translate((x+X)/2,(y+Y)/2);g.rotate(angle);g.beginPath();g.moveTo(-5,-5);g.lineTo(1,0);g.lineTo(-5,5);g.stroke();g.restore();
      g.fillStyle='#102533';g.beginPath();g.arc(X,Y,9,0,Math.PI*2);g.fill();g.stroke();
      g.fillStyle=color;g.fillText(i+1,X,Y);x=X;y=Y;
    });g.restore();
  }
  /* how far a finger on the field is from a unit */
  off(u,x,y){return hyp(u.x-x,u.y-y)}
  input(){const b=this.b,r=this.root,cv=this.cv,pt=e=>{const z=cv.getBoundingClientRect();return[e.clientX-z.left,e.clientY-z.top]},gh=this.E('.ghost');
    const own=(x,y)=>{let m=null,d=30;for(const u of b.units)if(u.s===0&&u.hp>0&&u.t!=='trk'){const q=this.off(u,x,y)-u.r*.5;if(q<d){d=q;m=u}}return m};
    const tryPlace=(t,x,y)=>{const e=b.deploy(t,x,y);if(typeof e==='string'){this.say(e);D.audio.play('no');return false}this.hn=0;return true};
    r.addEventListener('pointerdown',e=>{D.audio.init();if(SV.handle(this,'down',e,pt))return;const c=e.target.closest('.uc');if(c&&!this.watch){if(this.digging)SV.toggle(this,false);this.drag={t:c.dataset.u,x0:e.clientX,y0:e.clientY,id:e.pointerId,on:false,el:c};return}
      if(e.target===cv&&!this.watch){const[X,Y]=pt(e),[x,y]=this.Q(X,Y);try{cv.setPointerCapture(e.pointerId)}catch(z){}
        if(this.abil){this.aim=e.pointerId;this.hov=[x,y];return}
        if(this.arm){this.hov=[x,y];this.plc=1;return}
        const u=own(x,y);this.drag={u,x,y,X,Y,on:false,id:e.pointerId}}});
    r.addEventListener('pointermove',e=>{if(SV.handle(this,'move',e,pt))return;if(this.aim===e.pointerId){this.hov=this.Q(...pt(e));return}const d=this.drag;if(this.plc&&this.arm){const[x,y]=this.Q(...pt(e));this.hov=[x,y];return}if(!d||d.id!==e.pointerId)return;
      if(d.t){const dy=e.clientY-d.y0,dx=e.clientX-d.x0;if(!d.on&&(this.land?dx<-14&&Math.abs(dx)>Math.abs(dy):dy<-14&&Math.abs(dy)>Math.abs(dx)*.8)){d.on=true;try{d.el.setPointerCapture(e.pointerId)}catch(z){}this.arm=d.t}if(d.on){const[X,Y]=pt(e);this.hov=this.Q(X,Y-34)}}
      else if(d.u){const[X,Y]=pt(e);if(!d.on&&hyp(X-d.X,Y-d.Y)>12)d.on=true;[d.x,d.y]=this.Q(X,Y)}});
    const up=e=>{
      if(SV.handle(this,'up',e,pt))return;
      if(this.aim===e.pointerId){
        const k=this.abil,[x,y]=this.Q(...pt(e));this.aim=this.hov=null;
        if(k&&e.type==='pointerup'&&!this.pause&&b.phase==='fight'){
          if(b.ability(k,x,y)){this.abil=null;this.ht='';this.hn=0}
          else{this.hint(x<0||x>W||y<0||y>H?'Aim inside the field':D.ABIL[k].miss||'Still recharging');D.audio.play('no')}
        }
        return;
      }
      const d=this.drag;this.drag=null;if(this.plc){this.plc=0;if(this.arm&&this.hov&&e.type==='pointerup'){const k=this.arm;if(tryPlace(k,...this.hov)&&(b.supply[0]<b.cost(k)||!b.cost(k))){this.arm=null}}this.hov=null;return}
      if(!d||d.id!==e.pointerId)return;
      if(this.plot&&this.plot.unit===this.sel&&!d.t){
        if(e.type==='pointerup'&&!d.pan)this.waypoint(...this.Q(...pt(e)));
        return;
      }
      if(d.t){if(d.on){const k=d.t,h=this.hov;this.arm=null;this.hov=null;if(e.type==='pointerup'&&h&&h[1]>-20&&h[1]<H+20)tryPlace(k,h[0],h[1])}else if(e.type==='pointerup'){if(!b.cost(d.t)){this.say('None left');D.audio.play('no')}else{this.arm=this.arm===d.t?null:d.t;this.sel=null;this.abil=null;D.audio.play('tap');if(this.arm)this.hint(`${D.UNIT[d.t].n}: ${D.UNIT[d.t].s.charAt(0).toLowerCase()+D.UNIT[d.t].s.slice(1)}`)}this.hn=0}return}
      if(d.u&&d.on){if(b.phase==='deploy'){const z=b.canPlace(d.u.t,d.x,d.y);const same=z==='Too close to another unit'&&b.units.filter(o=>o!==d.u&&o.hp>0&&hyp(o.x-d.x,o.y-d.y)<(d.u.r+o.r)*.82).length===0;if(z&&!same)this.say(z);else{d.u.x=d.u.px=d.x;d.u.y=d.u.py=d.y;D.audio.play('drop')}}else{b.move(d.u,d.x,d.y);D.audio.play('tap');this.fx.push({k:'ring',t:0,T:.4,x:d.x,y:d.y,r:24,c:'#ffffff'})}}
      else if(e.type==='pointerup'){
        const sel=this.sel;
        /* a tap on an enemy marks it: everyone in reach shoots at it first. Tap it again to let go */
        if(b.phase==='fight'&&!this.pause&&b.focusOn){let v=null,m=d.u?Math.min(26,this.off(d.u,d.x,d.y)-d.u.r*.6):26;/* whoever is closer to the finger */for(const u of b.units)if(u.s===1&&u.hp>0&&!u.down&&u.y>0&&!(u.ls<0)){const q=this.off(u,d.x,d.y)-u.r*.6;if(q<m){m=q;v=u}}
          if(v){const on=b.focusOn(v);this.say(on?'Focus fire: '+(D.UNIT[v.t]?.n||'target').toLowerCase():'Fire at will');D.audio.play(on?'horn':'tap');this.fx.push({k:'ring',t:0,T:.5,x:v.x,y:v.y,r:34,c:'#ff5a3c'});this.hn=0;return}}
        if(sel&&sel.hp>0&&b.phase==='fight'&&!this.pause&&(D.urban.heavy(sel)||D.urban.shelter(sel))){
          const i=D.urban.nearestHouse(b,d.x,d.y),h=b.houses[i];
          if(h&&(!d.u||hyp(d.u.x-d.x,d.u.y-d.y)>hyp(h[0]-d.x,h[1]-d.y))){
            this.say(D.urban.orderHouse(b,sel,i));this.hn=0;return
          }
        }
        const n=d.u&&this.sel!==d.u?d.u:null;this.sel=n;if(n)D.audio.play('open');this.hn=0}};
    r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);
    r.addEventListener('click',e=>{const k=e.target.closest('[data-b],[data-o],[data-p],[data-g]');if(!k)return;const q=k.dataset;D.audio.init();
      if(q.b?.startsWith('nav-'))return this.navigate(q.b.slice(4));
      if(q.b==='work'){this.lastWork=q.k;if(this.digging!==q.k)SV.toggle(this,true,q.k);D.audio.play('tap')}
      else if(q.b==='dig'&&(b.phase==='deploy'||b.phase==='fight')){SV.toggle(this,!this.digging);D.audio.play('tap')}
      else if(q.b==='undo'){const t=SV.undo(this);if(t){D.audio.play('tap');this.hint(t);this.hn=0}}
      else if(q.b==='start'){if(this.digging)SV.toggle(this,false);if(!b.units.some(u=>u.s===0&&u.t!=='trk')){this.say('Place at least one unit first');D.audio.play('no');return}b.start();this.arm=null;this.hn=0}
      else if(q.b==='combat3d'){
        D.display.combat3d=!D.display.combat3d;D.applyDisplay();this.menu();
      }
      else if(q.b==='speed'){this.sp={1:.5,.5:2,2:3,3:1}[this.sp];k.textContent=(this.sp===.5?'½':this.sp)+'x';D.audio.play('tap')}
      else if(q.b==='gift'){this.E('.bpause').hidden=true;b.take(q.k);this.hn=0}else if(q.b==='menu'){if(this.digging)SV.toggle(this,false);this.menu()}else if(q.b==='resume'){this.pause=false;this.E('.bpause').hidden=true}else if(q.b==='quit'){this.E('.bpause').hidden=true;if(this.done)return;this.done=1;this.o.quit()}
      else if(q.b==='skip'){this.E('.bpause').hidden=true;this.pause=true;if(b.phase==='deploy')b.start();b.c.auto0=1;let n=0;while(b.phase==='fight'&&n++<30*600)b.step(1/30);b.drain();if(b.phase!=='end')b.finish(0,'The fighting died down');this.finish()}
      else if(q.b==='desel'){this.sel=null;this.hn=0}
      else if(q.o){b.order(0,q.o);D.audio.play('horn');this.say({adv:'Advance',def:'Hold your ground',ret:'Fall back'}[q.o]);this.hn=0}
      else if(q.b==='weapon'){
        if(!D.ARSENAL[q.k]||b.cd.strike>0||b.phase!=='fight')return;
        this.abil=q.k;this.pause=false;this.E('.bpause').hidden=true;this.hn=0;
        this.hint(D.ABIL[q.k].n+' · Tap or drag to aim',1);D.audio.play('tap');
      }
      else if(q.p){
        const a=q.p;
        if(a==='strike'){
          if(D.ARSENAL[this.abil]){this.abil=this.hov=null;this.ht='';this.hn=0}
          else this.arsenal();
          return;
        }
        if(b.cd[a]>0){D.audio.play('no');return}
        if(a==='rally'){b.ability('rally',0,0);this.hn=0}
        else{this.abil=this.abil===a?null:a;this.arm=this.sel=this.hov=null;this.hn=0;
          this.hint(this.abil?D.ABIL[a].s:'');D.audio.play('tap')}
      }
      else if(q.g&&this.sel){if(!b.buyUp(this.sel,+q.g)){D.audio.play('no')}this.hn=0}})}
  arsenal(){
    const b=this.b;if(this.watch||b.phase!=='fight')return;
    this.pause=true;this.arm=this.abil=this.sel=this.hov=this.drag=null;
    const p=this.E('.bpause'),wait=Math.ceil(b.cd.strike);
    p.innerHTML=`<section class="bp arsenal" role="dialog" aria-label="Battle arsenal">
      <header><h3>Arsenal</h3><span>${wait?'Ready in '+wait+'s':'Ready'}</span><button class="rb" data-b="resume" aria-label="Close arsenal">${D.ic('x')}</button></header>
      <p>Battle paused. ${wait?'Resume to recharge.':'Choose a weapon, then tap the field.'} All weapons share one cooldown.</p>
      <details class="field-notes"><summary>Field notes · cover and squad drills</summary><p>“it uses terrain or obstacles to shield a unit from direct enemy fire and observation while still allowing that unit to engage the enemy effectively” Stationary tanks on ridge tiles gain Hull-down. Infantry gain Crest cover on ridges or Tight cover in buildings and rubble. Firing briefly reveals troops on a crest.</p><p>“Keep a buddy close.” Infantry patch up wounded teammates between engagements and attempt rescues before the casualty timer expires. Open Build and join trench endpoints to design a connected line.</p></details>
      ${Object.entries(D.ARSENAL).sort(([a],[b])=>Number(/[J]et$|jammer/.test(b))-Number(/[J]et$|jammer/.test(a))).filter(([id])=>id!=="bomber"||b.c.sides[0].bomber).map(([id,a])=>`<button class="weapon" style="--tint:${a.color}" data-b="weapon" data-k="${id}" ${wait?'disabled':''}>
        ${D.ic(a.icon)}<span><b>${a.n}</b>${a.s}<small style="display:block;color:var(--soft);margin-top:4px">Field radius ${a.r} · Recharge ${a.cd}s</small></span><strong style="color:${a.color}">◎</strong></button>`).join('')}
      <button class="btn" data-b="resume">Resume battle</button></section>`;
    p.hidden=false;D.audio.play('open');
  }
  gifts(){const b=this.b,p=this.E('.bpause');this.arm=null;this.abil=null;this.drag=null;p.hidden=false;p.innerHTML=`<div class="bp gf"><h3>Wave ${b.wi+1} is beaten</h3><p>Choose one gift before the next one comes.</p>${b.offer.map(k=>{const g=D.GIFT[k];return`<button class="gft" data-b="gift" data-k="${k}">${D.ic(g[2])}<span><b>${g[0]}</b>${g[1]}</span></button>`}).join('')}</div>`}
  menu(){if(this.b.phase==='pick')return;this.pause=true;const p=this.E('.bpause');p.hidden=false;p.innerHTML=`<div class="bp"><h3>Paused</h3><label>Effects volume <input type="range" data-i="volume" value="${D.display.volume}" min="0" max="100"></label><button class="btn pri" data-b="resume">Back to the battle</button><button class="btn" data-b="combat3d">3D battles · ${D.display.combat3d?'On':'Off'}</button>${this.o.quit&&!this.b.c.endless?`<button class="btn" data-b="skip">${this.watch?'Skip to the result':'Let the generals finish it'}</button>`:''}${this.o.leave?`<button class="btn" data-b="quit">${this.o.leave}</button>`:''}<details><summary>How battles work</summary><p>${this.watch?'You are watching. Nothing here needs your orders.':'Tap a card, then the field. Drag units to move, tap to upgrade. Tap an enemy and everyone in reach shoots at it first. Hills give reach and harder hits, deep water slows and exposes troops. Vehicles cross at bridges and fords. Build puts up trenches, wire, tank traps, mines, gun nests, an aid tent and a forward base, before the fight and during it. Build in depth: wire and traps in front, a trench, the gun behind it, tent and base at the back. Troops who lose their nerve run and rally, and surrender when they are cut off. Pull back takes a squad out behind smoke. The mint mark means cover. Medics carry wounded squads and nearby troops can pull them back. New orders interrupt rescues.'}</p></details></div>`}
}
const jet=g=>{g.beginPath();g.moveTo(30,0);g.lineTo(6,-5);g.lineTo(-8,-24);g.lineTo(-15,-24);g.lineTo(-9,-5);g.lineTo(-22,-4);g.lineTo(-29,-12);g.lineTo(-32,-12);g.lineTo(-28,0);g.lineTo(-32,12);g.lineTo(-29,12);g.lineTo(-22,4);g.lineTo(-9,5);g.lineTo(-15,24);g.lineTo(-8,24);g.lineTo(6,5);g.closePath();g.fill()};
D.BattleView=BattleView;
})(globalThis.D=globalThis.D||{});
