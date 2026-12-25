/* ==== ui4.js ==== */
/* ui4: straits, covert ops, mistakes under fire */
(function(D){'use strict';
const U=D.ui,ACT=U.ACT,ic=D.ic,A=D.audio,esc=U.esc,fl=U.fl,$=s=>document.querySelector(s);
const C=D.clamp,S=()=>U.sim.S,me=()=>S().me,my=()=>S().N[me().n],pc=v=>Math.round(v)+'%';
const aft=()=>{U.events(U.sim.drain());U.hud();if(U.panel)U.panel();if(U.sheet)U.reSheet();U.map.dirty=true};
Object.assign(D.DK,{riotpol:['rally','#7a3426'],antiwar:['people','#4a4372'],volunteers:['flag','#2c6150'],friendly:['war','#7a3426']});
/* ---- a strait ---- */
const card=(k,l,t,s,c,off)=>`<button data-a="${k}:${l}" class="${off?'off':''}"><b>${t}</b><span>${esc(s)}</span><em>${c||''}</em></button>`;
U.strait=function(l){const s=U.sim;A.play('open');U.map.sel=-1;U.open(()=>{const q=s.stOf(l);if(!q)return null;const z=s.closed(l),m=me(),R=S().R,N=S().N,sh=s.shores(q),by=z&&N[z.by],n=m&&N[m.n],ships=n?s.navy(n)+(n.escorts||0):0,est=by?Math.max(0,Math.round(s.est(m?m.n:z.by,z.by,s.navy(by)+(by.escorts||0),'navy').mid)):0,cost=n?n.ec.gdp*.003:0;let acts='';
  if(m){const war=by&&s.war(m.n,z.by),cd=(m.dc||{})['st'+l]>S().day,why=by&&!war?s.may('war',z.by):'';
    if(!z&&sh.includes(m.n))acts+=card('stclose',l,'Close the strait','Turn back every ship that is not allied. '+(s.cvFree?.(n)?`The ${s.cvFree(n).nm} will hold the channel. `:'')+'Rivals will be furious','15 influence',m.pc<15);
    if(z&&z.by===m.n&&s.cvFree?.(n)&&!s.cvAt(l))acts+=card('stcarrier',l,`Send the ${esc(s.cvFree(n).nm)}`,'Puts a carrier across the channel. Turns back more trade','',0);
    if(z&&z.by===m.n)acts+=card('stopen',l,'Reopen the strait','Calms neighbors and markets','',0);
    if(z&&z.by!==m.n&&!s.pal(m.n,z.by)){acts+=card('stdemand',l,'Demand they reopen it',cd?'You asked recently':'They may bend if you look stronger','10 influence',cd||m.pc<10);acts+=card('stbreak',l,'Break the blockade',ships<1?'You have no warships':war?`Your ${ships} ships against about ${est}`:why||`An act of war against ${by.name}. Your ${ships} ships against about ${est}`,war?'':'25 influence',ships<1||(!war&&(m.pc<25||!!why)))}
    acts+=card('stships',l,'Commission 2 warships','Ready in three months',D.money(cost),n.ec.tre<cost)}
  return{t:esc(q.nm),s:z?`Closed by ${esc(by.name)} since ${s.date(z.d)}`:'Open to all shipping',b:`<p style="color:var(--soft);font-size:15px;margin-bottom:10px">${z?'Ships of every flag are being turned back. Fuel and goods cost more everywhere, and only friends of '+esc(by.name)+' can move armies across here.'+(s.cvAt?.(l)?` The carrier ${esc(s.cvAt(l).nm)} lies across the channel.`:''):'A narrow channel between two coasts. Whoever holds a shore can try to close it.'}</p><div class="card">${[q.a,q.b].map(k=>{const x=R[k],o=N[x.ctrl];return`<button class="li" data-a="where:${k}">${fl(o)}<div class="g"><b>${esc(x.nm)}</b><span>${esc(o.name)} shore</span></div>${ic('next')}</button>`}).join('')}</div>${m?`<div class="kp" style="margin-top:10px"><div><span>Your warships</span><b>${ships}</b><small>${n.nq&&n.nq.length?D.sum(n.nq.map(o=>o.k))+' being built':'&nbsp;'}</small></div>${by&&z.by!==m.n?`<div><span>${esc(by.name)} warships</span><b>${est}</b><small>best estimate</small></div>`:''}</div>`:''}${acts?`<h3>What you can do</h3><div class="bc2">${acts}</div>`:''}`}})};
Object.assign(ACT,{
 strait(l){U.strait(+l)},
 stclose(l){const m=me();if(m.pc<15){A.play('no');return}m.pc-=15;U.sim.closeStrait(m.n,+l,`${my().leader.nm} says the ${U.sim.stOf(+l).nm} is closed until further notice.`);A.play('alarm');aft()},
 stcarrier(l){const c=U.sim.postCarrier(+l);if(!c)return A.play('no');A.play('alarm');U.toast(`The ${c.nm} takes up her station`);aft()},
 stopen(l){U.sim.openStrait(+l);A.play('pass');aft()},
 stdemand(l){const s=U.sim,m=me(),z=s.closed(+l);if(!z)return aft();if((m.dc||{})['st'+l]>S().day||m.pc<10){A.play('no');U.toast(m.pc<10?'Not enough influence':'You asked recently');return}m.pc-=10;(m.dc=m.dc||{})['st'+l]=S().day+120;const b=S().N[z.by],p=C(.15+(s.pow(m.n)/Math.max(1,s.pow(z.by))-1)*.25+b.leader.t.cau*.2-b.leader.t.agg*.2+S().O[z.by][m.n]/250,.05,.7);
  if(s.r.chance(p)){s.openStrait(+l,`${b.name} agreed to reopen the ${s.stOf(+l).nm} after pressure from ${my().name}.`);U.toast(`${b.name} backed down`);A.play('pass')}else{const P=s.P(m.n,z.by);P.t=C(P.t+10,0,100);s.op(z.by,m.n,-6);U.toast(`${b.name} refused`);A.play('no')}aft()},
 stbreak(l){const s=U.sim,m=me(),z=s.closed(+l),q=s.stOf(+l);if(!z||!q||s.pal(m.n,z.by))return aft();if(!s.fleetGroup(my()).ships){A.play('no');U.toast('No warships ready to sail');return}if(!s.war(m.n,z.by)){const why=s.may('war',z.by);if(m.pc<25||why){A.play('no');U.toast(why||'Not enough influence');return}m.pc-=25;const sh=[q.a,q.b].map(k=>S().R[k]).find(x=>x.ctrl===z.by);s.declare(m.n,z.by,[`the closing of the ${q.nm}`],sh?sh.id:undefined)}
  if(!s.hostile(my(),s.n(z.by))||!s.fleetGroup(my()).ships)return U.toast('Fleet unavailable or ceasefire in effect');
  U.shut(true);U.forceStrait(z.by,q)},
 stships(l){const n=my(),c=n.ec.gdp*.003;if(n.ec.tre<c){A.play('no');U.toast('Not enough money yet');return}D.payOnce(n,'shipyard',c);(n.nq=n.nq||[]).push({d:S().day+90,k:2});A.play('build');U.toast('Two warships ordered');aft()},
/* ---- covert ops in one region ---- */
 cov(id){id=+id;const s=U.sim;A.play('open');U.open(()=>{const x=S().R[id],m=me(),n=my(),b=S().N[x.owner];if(x.owner===m.n)return null;const L=s.covOps(m.n,id),cd=(n.cov||{})[id]>S().day;
  return{pre:fl(b),t:`Covert ops in ${esc(x.nm)}`,s:`${Math.round(m.pc)} influence. Chance of getting caught: about ${pc(s.covRisk(m.n,x.owner)*100)}`,b:`${cd?'<p class="gold" style="margin-bottom:10px">Your people there are lying low. Try again in a couple of months.</p>':''}<div style="display:flex;align-items:center;gap:10px;font-size:14px;margin-bottom:12px"><span style="width:62px;color:var(--dim)">Unrest</span>${U.bar(x.unr*100,x.unr>.4?'var(--war)':'','flex:1')}</div><div class="bc2">${L.map(o=>`<button data-a="covgo:${o.k}:${id}" class="${cd||m.pc<o.pc||n.ec.tre<o.m?'off':''}"><b>${esc(o.n)}</b><span>${esc(o.s)}</span><em>${o.pc} influence${o.m?', '+D.money(o.m):''}</em></button>`).join('')}</div><p style="margin-top:12px;font-size:14px;color:var(--dim)">If your agents are caught, ${esc(b.name)} will know, and so will everyone who reads the papers. No war needed.</p>`}})},
 covgo([k,id]){const s=U.sim,r=s.covert(me().n,+id,k);if(!r.ok){A.play('no');U.toast(r.msg);return}A.play(r.caught?'alarm':'goal');U.toast(r.msg);U.shut(true);aft()}
});

/* ---- mistakes under fire, in battles you command ---- */
const B=D.Battle.prototype;
B.oops=function(){const r=this.r;for(let s=0;s<2;s++){if(!r.chance(.03))continue;const L=this.units.filter(u=>u.s===s&&u.hp>0&&!u.dead),gnd=L.filter(u=>u.k!=='air');if(!gnd.length)continue;const k=L.some(u=>u.t==='art'||u.t==='air')&&r.chance(.6)?'ff':'panic';
  if(k==='ff'){const v=r.pick(gnd);for(const u of gnd)if(Math.hypot(u.x-v.x,u.y-v.y)<40)this.hurt(u,u.mx*.22,1-s,null);this.emit('oops',{s,x:v.x,y:v.y,t:s===0?'Friendly fire! Our own shells hit the line':'Their guns are shelling their own men'})}
  else{const P=gnd.filter(u=>u.ar===0&&u.mode!=='ret');if(!P.length)continue;const v=r.pick(P);v.mode='ret';v.brk=1;this.emit('oops',{s,x:v.x,y:v.y,t:s===0?'Orders got mixed up: one of our units is falling back':'An enemy unit panics and runs'})}}};
})(globalThis.D=globalThis.D||{});
