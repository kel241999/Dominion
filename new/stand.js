/* ==== stand.js ==== */
/* stand: the last stand. A city defense where the tide never stops, and every third wave you choose a gift */
(function(D){'use strict';
const B=D.Battle.prototype,C=D.clamp;
D.GIFT={
 supply:['Full depots','Supply now, and more the later it is','m',b=>{b.supply[0]+=130+b.wi*12}],
 income:['Second rail line','Supply arrives a third faster from now on','trade',b=>{b.inc[0]+=1.7}],
 res:['Volunteers','Four more reserve units of any kind','people',b=>{b.resv[0]+=4}],
 wall:['Stonemasons','The city recovers 35','home',b=>{b.core.hp=Math.min(b.core.mx,b.core.hp+35)}],
 steel:['Better shells','Everything you own hits 15% harder','arm_',b=>{b.gift.dm*=1.15;for(const u of b.units)if(u.s===0)u.dm*=1.15}],
 plate:['Thicker armor','Everything you own gets 18% more health','def',b=>{b.gift.hp*=1.18;for(const u of b.units)if(u.s===0){u.mx*=1.18;u.hp*=1.18}}],
 eyes:['Long eyes','Everyone sees and shoots 10% farther','eye',b=>{b.gift.rg*=1.1;for(const u of b.units)if(u.s===0)u.rg*=1.1}],
 bomb:['Heavier bombs','Airstrikes hit twice as hard','strike',b=>{b.gift.bomb*=2}],
 clock:['Quick hands','Airstrike, smoke and rally return 30% sooner','clock',b=>{b.gift.cd*=.7}],
 pay:['Scrap dealers','Wrecks pay 40% more supply','coin',b=>{b.gift.pay*=1.4}],
 heal:['Field hospital','Every unit on the field is fully repaired','health',b=>{for(const u of b.units)if(u.s===0&&u.hp>0)u.hp=u.mx}],
 vets:['The old guard','Units you place from now on arrive as veterans','star',b=>{b.gift.vx=Math.max(b.gift.vx,70);for(const u of b.ros[0])if(!u.s)u.x=Math.max(u.x,70)}]
};
const ONCE=['vets'];
B.init_last=function(){this.gift={dm:1,hp:1,rg:1,bomb:1,cd:1,pay:1,vx:0,got:[]};this.wv=[this.grow(0),this.grow(1)];this.wi=-1;this.gapW=11;this.next=2.5;this.q=[];this.qt=0;this.tmax=1e9};
/* what comes next: more of them, better trained, and heavier company as the evening goes on */
B.grow=function(i){const r=this.r,q=[],n=Math.round(6+i*1.9+Math.max(0,i-9)*1.3),W={inf:5,rec:i>0?1.5:.4,def:i>2?.8:0,arm:i>2?.7+i*.12:0,sup:i>3?.35:0,med:i>3?.4:0,art:i>5?.4+i*.02:0,air:i>6?.5+i*.04:0},F={inf:.3,rec:.36,def:.46,arm:.48,sup:.6,med:.6,art:.7,air:.5};
  for(let k=0;k<n;k++){const t=r.weighted(D.UK,k=>W[k]||0);q.push([{i:-1,t,x:Math.min(120,i*5),h:1},F[t]])}if(i%5===4)q.splice(q.length>>1,0,[{i:-1,t:'jug',x:0,h:1},.4+i*.03]);return q};
const sw0=B.spawnWave;B.spawnWave=function(){if(!this.c.endless)return sw0.call(this);
  if(this.wi>=0&&(this.wi+1)%3===0&&this.gw!==this.wi){this.gw=this.wi;const L=Object.keys(D.GIFT).filter(k=>!(ONCE.includes(k)&&this.gift.got.includes(k))&&!(k==='wall'&&this.core.hp>88)&&!(k==='heal'&&this.units.filter(u=>u.s===0&&u.hp>0).length<3));this.offer=this.r.shuffle(L).slice(0,3);if(this.c.auto0||this.c.me!==0)this.take(this.r.pick(this.offer));else{this.phase='pick';this.emit('gift',{});return}}
  this.wv.push(this.grow(this.wi+3));sw0.call(this);if(this.wi>0)this.resv[0]++;
  if(this.wi>0&&this.wi%4===0){const k=this.wi%8===0&&this.sky!=='night'?'night':D.skyFor(this.c.terr,this.r);if(k!==this.sky){this.sky=k;this.emit('sky',{n:k,t:{clear:'The sky clears',rain:'It starts to rain',snow:'Snow begins to fall',fog:'Fog rolls in',night:'Night falls',dust:'A dust storm rises'}[k]})}}};
B.take=function(k){if(!D.GIFT[k])return;D.GIFT[k][3](this);this.gift.got.push(k);this.offer=null;if(this.phase==='pick'){this.phase='fight';this.next=.5}this.emit('got',{n:D.GIFT[k][0]})};
const mk0=B.mk;B.mk=function(t,s,x,y,u,f){const e=mk0.call(this,t,s,x,y,u,f),g=this.gift;if(g&&s===0){e.dm*=g.dm;e.mx*=g.hp;e.hp*=g.hp;e.rg*=g.rg}return e};
const fin0=B.finish;B.finish=function(w,why){fin0.call(this,w,this.c.endless?'The city fell at last':why);if(this.c.endless&&this.out)this.out.wave=Math.max(0,this.wi)};
/* the same thirteen formations for everyone, so records can be compared */
D.standArmy=()=>['inf','inf','inf','inf','arm','arm','def','def','rec','art','sup','air','med'].map((t,i)=>({i:'q'+i,t,x:12,h:1}));
D.standBattle=(seed,terr,a,b,A,Bn,o)=>new D.Battle(Object.assign({seed,type:'city',endless:1,terr,me:0,hard:1,big:0,sides:[{name:A,col:a[0],col2:a[1],tech:1,ready:1,mor:1,units:D.standArmy(),res:4},{name:Bn,col:b[0],col2:b[1],tech:1,ready:1,mor:1,units:[],res:0}]},o));
})(globalThis.D=globalThis.D||{});
