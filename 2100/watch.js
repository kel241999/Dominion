/* Sea Guard. Licenses belong to a nation, reactor conversions to individual hulls. */
(function(D){
'use strict';
const U=D.ui,M=D.Sim.prototype,B=D.Battle.prototype,E=U.esc;
const machines={
 manta:{name:'Manta heavy drone',cost:24,chips:3,arms:5,desc:'Swept wings and twin plasma rails. Hunts armor and aircraft.',cd:64,r:33,color:'#6bf6ff'},
 eclipse:{name:'Eclipse drone carrier',cost:56,chips:6,arms:6,desc:'A flying fortress with two escort swarms. Repairs nearby drones.',cd:105,r:80,color:'#d1a1ff'},
 warden:{name:'Breakwater giant',cost:72,chips:6,arms:5,desc:'A coastal sentinel. Adds five ships of patrol strength and can walk into battle on the shore it guards.',cd:116,r:45,color:'#ffce75'}
};
U.bookNames.seaGuard='Sea Guard';
M.guardCoasts=function(n){
 return this.seas().filter(z=>z.cells.length&&this.onShore(n.i,z))
};
M.guardStation=function(n){
 const w=n.guard;
 if(!w?.warden)return null;
 const z=this.seaNamed(w.sea);
 return z&&this.onShore(n.i,z)?z:null
};
M.guardLock=function(n,k){
 const a=machines[k];
 if(!a||!this.authorizeTreasury(n))return 'Head of government required';
 if(n.guard?.[k])return 'Commissioned';
 if(k==='warden'&&!this.guardCoasts(n).length)return 'Requires a coast';
 if(k==='eclipse'&&!n.guard?.manta)return 'Commission Manta first';
 if(n.tech.mil<a.arms)return 'Requires Arms '+a.arms;
 if(!n.nationalAI)return 'National AI required';
 if(n.hz.stock.chips<a.chips)return 'Need '+a.chips+' chips';
 return n.ec.tre<a.cost?'Insufficient reserves':''
};
M.buyGuard=function(k){
 const n=this.me;if(!Object.hasOwn(machines,k)||this.guardLock(n,k))return false;
 const a=machines[k],w=n.guard??={};
 D.payOnce(n,'seaGuard',a.cost);n.hz.stock.chips-=a.chips;w[k]=true;
 if(k==='warden')w.sea=this.guardCoasts(n)[0].nm;
 return true
};
M.guardMove=function(i){
 const n=this.me,z=this.seas()[i];
 if(!this.authorizeTreasury(n)||!n.guard?.warden||!z||!this.onShore(n.i,z)||n.guard.sea===z.nm||n.guard.move>this.S.day)return false;
 n.guard.sea=z.nm;n.guard.move=this.S.day+30;return true
};
const force=M.zoneForce;
M.zoneForce=function(n,z){
 const normal=force.call(this,n,z);
 return normal&&n.nationalAI&&this.guardStation(n)===z?normal+5*D.seaBonus(n)*(1+.05*n.tech.mil):normal
};
// A loaded core runs for five campaign years. Conventional operation resumes on expiry.
M.coreLock=function(n,c){
 if(!this.authorizeTreasury(n)||!c)return 'Head of government required';
 if(c.core>this.S.day)return 'On station';
 if(!this.cvUp(n,c)||this.cvPassengers(n,c).length||this.cvPost(n,c)!=null)return 'Return to the yard first';
 if(n.tech.mil<5)return 'Requires Arms 5';
 if(n.hz.stock.metal<4)return 'Need 4 metal';
 return n.ec.tre<(c.core?8:48)?'Insufficient reserves':''
};
M.loadCore=function(id){
 const n=this.me,c=n&&this.carriers(n).find(v=>v.id===id);
 if(!c||this.coreLock(n,c))return false;
 D.payOnce(n,'seaGuard',c.core?8:48);n.hz.stock.metal-=4;
 c.core=this.S.day+1800;return true
};
M.coreReady=function(n){
 return this.cvReady(n)&&this.carriers(n).some(c=>c.core>this.S.day&&this.cvUp(n,c))
};
const power=M.fleetPower,group=M.fleetGroup,navy=M.navyMonth;
M.fleetPower=function(n,vs){
 const base=power.call(this,n,vs);
 return base+(n&&this.coreReady(n)?4*D.seaBonus(n):0)
};
M.fleetGroup=function(n){
 const g=group.call(this,n);
 g.cores=g.ids.map(id=>n.cv.some(c=>c.id===id&&c.core>this.S.day));
 if(g.cores.some(Boolean)){g.wings=Math.min(3,g.wings+1);g.power*=1.15}
 return g
};
M.navyMonth=function(){
 navy.call(this);
 for(const n of this.live())for(const c of n.cv||[])if(c.core>this.S.day&&this.cvUp(n,c)){
  c.air=Math.min(1,c.air+.18);c.hp=Math.min(1,c.hp+.05)
 }
};
M.guardLoadout=function(n,r){
 const station=this.guardStation(n),online=n.nationalAI;
 return {manta:!!(online&&n.guard?.manta),eclipse:!!(online&&n.guard?.eclipse),
  warden:!!(online&&station?.shore.includes(r)),deck:!!(n.cv?.length&&this.G.land[r]?.coast&&this.coreReady(n))}
};
const build=D.battleFrom;
D.battleFrom=function(s,f,side){
 const b=build.apply(this,arguments);
 b.guard=(side==='A'?[f.an,f.bn]:[f.bn,f.an]).map(i=>s.guardLoadout(s.n(i),f.r));
 return b
};
const sidePower=M.sidePow;
M.sidePow=function(f,side){
 const base=sidePower.call(this,f,side),n=this.n(side==='A'?f.an:f.bn);
 if(!n||(!n.guard&&!n.cv?.length))return base;
 const a=this.guardLoadout(n,f.r);
 return base*(1+.035*a.manta+.05*a.eclipse+.1*a.warden+.07*a.deck)
};
for(const [k,v] of Object.entries(machines))D.ARSENAL[k]=D.ABIL[k]={n:v.name,s:v.desc,icon:k==='warden'?'bolt':'jet',cd:v.cd,r:v.r,color:v.color};
B.guardAvailable=function(k,s=0){
 return !Object.hasOwn(machines,k)||!this.guard||this.guard[s][k]
};
const ability=B.ability;
B.ability=function(k,x,y,s=0){
 if(!this.guardAvailable(k,s))return false;
 if(k==='warden'&&(!this.ok(x,y,'trk')||this.units.some(u=>u.hp>0&&Math.hypot(u.x-x,u.y-y)<u.r+19)))return false;
 const ok=ability.call(this,k,x,y,s);
 if(ok&&s===0&&this.guard?.[s].deck&&D.ARSENAL[k]){
  this.cd.strike*=.75;this.strikeTimer=this.cd.strike
 }
 return ok
};
const launch=D.launchSupport;
D.launchSupport=function(b,k,x,y,s){
 if(!Object.hasOwn(machines,k))return launch.apply(this,arguments);
 if(!b.guardAvailable(k,s))return false;
 const giant=k==='warden',heavy=k==='eclipse';
 const u=b.mk(giant?'walker':'swarm',s,x,y,{i:-1,x:12,h:1});
 Object.assign(u,{frame:k,mode:'adv',sp:giant?24:heavy?44:83,rg:giant?170:heavy?185:159,
  vs:giant?[1,1.3,1.3,.5]:[.95,1,1.25,1],r:giant?19:heavy?22:17,spl:giant?20:heavy?34:15});
 u.hp=u.mx*=giant?2.6:heavy?2.3:1.55;u.dm*=giant?1.85:heavy?1.55:1.38;
 if(heavy){
  u.titan=true;
  for(const i of [-1,1])b.mk('swarm',s,D.clamp(x+i*36,15,505),y,{i:-1,x:0,h:1}).mode='adv'
 }
 b.emit('launch',{x,y,s,weapon:k,r:machines[k].r});b.emit('say',{x,y,s,x2:machines[k].name});
 return true
};
const action=(a,text,lock='')=>`<button class="btn" data-a="${a}" ${lock?'disabled':''}>${E(lock||text)}</button>`;
function refresh(ok){
 if(!ok)return U.toast('Order unavailable');
 U.map.dirty=true;U.hud();U.panel();U.autosave(1)
}
U.ACT.buyGuard=k=>refresh(U.sim.buyGuard(k));
U.ACT.moveGuard=i=>refresh(U.sim.guardMove(+i));
U.ACT.loadCore=i=>refresh(U.sim.loadCore(+i));
U.ACT.findGuard=()=>{
 const s=U.sim,z=s.guardStation(s.me);if(!z)return;
 const p=D.watchPoint(s,z,s.me);
 U.go('world');U.map.go(p.x,p.y,Math.max(1.6,U.map.zf*3))
};
const forcePanel=U.PN.mil_force;
U.PN.mil_force=()=>'<button class="btn watchLink" data-a="sub:watch">Sea Guard · Giants, drones & nuclear carriers</button>'+forcePanel();
U.PN.mil_watch=()=>{
 const s=U.sim,n=s.n(U.vn),w=n.guard||{},z=s.guardStation(n);
 if(!s.isMe(n.i))return '<p>Choose a nation to manage its fleet.</p>';
 const craft=Object.entries(machines).map(([k,a])=>{
  const pic=D.shot2100?.(k,[n.col,n.col2]);
  return `<section class="watchCard">${pic?`<img src="${pic}" alt="">`:''}<small>ARMS ${a.arms}　/　$${a.cost}B　/　${a.chips} CHIPS</small>
   <b>${a.name}</b><span>${a.desc}</span>${w[k]?`<strong>${n.nationalAI?'Commissioned':'Standby · AI offline'}</strong>`:action('buyGuard:'+k,'Commission',s.guardLock(n,k))}</section>`
 }).join('');
 const stations=!w.warden?'':`<section class="watchCard"><small>BREAKWATER　/　COASTAL WATCH</small><b>${z?E(z.nm):'Choose a new coast'}</b>
 <span>${!n.nationalAI?'Restore national AI to resume watch.':z&&s.patrolAt(n,z)?'Patrol reinforced.':'Send a ship on patrol here to activate the sea bonus.'} Redeploy once every 30 days.</span>
 ${z?action('findGuard','Find on map'):''}${action('seaList','Sea patrols')}
 ${s.guardCoasts(n).filter(o=>o!==z).map(o=>action('moveGuard:'+o.i,'Move to '+o.nm,w.move>s.S.day?o.nm+' · '+(w.move-s.S.day)+'d':'')).join('')}</section>`;
 const fleet=s.carriers(n).map(c=>`<div class="watchCard"><b>${E(c.nm)}</b>
 ${c.core>s.S.day?`<strong>Reactor · ${c.core-s.S.day} days left</strong><span>${s.cvUp(n,c)?s.cvReady(n)?'Flight deck operational':'Needs an escort':'In port or under repair'}</span>`:action('loadCore:'+c.id,c.core?'Reload · $8B + 4 metal':'Convert · $48B + 4 metal',s.coreLock(n,c))}</div>`).join('');
 return `<section class="watchPanel"><small>SEA GUARD　/　ARMS ${n.tech.mil}　/　${n.hz.stock.chips} CHIPS</small><h2>Ocean command</h2>
 <p>Commission once. With national AI online, call machines from the Arsenal during commanded battles. Try all three in Quick Battle.</p>
 ${stations}${craft}
 <h3>Horizon nuclear carriers</h3><p>Retrofit an existing carrier at Arms 5. One core lasts 1,800 days. Get a stronger hull, an extra air wing (up to three), faster repairs and 25% shorter coastal support cooldowns. Maintain an escort. Reload for $8B and 4 metal.</p>
 ${fleet||'<p>Build a carrier in Navy first. The first yard requires $1T GDP.</p>'}${action('sub:navy','Open Navy')}</section>`
};
})(globalThis.D);
