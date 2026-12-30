/* ==== operations.js ==== Campaign facilities and field reconnaissance */
(function(D){
'use strict';
const M=D.Sim.prototype,B=D.Battle.prototype,U=D.ui;
function ops(n){return n.operations??={tariffs:{},links:{},bases:{},flights:0}}
function owns(s,n,r){const x=s.S.R[r];return x&&x.owner===n.i&&x.ctrl===n.i}
function host(s,r){const x=s.S.R[r],n=x&&s.n(x.owner);return n?.alive&&x.ctrl===n.i&&ops(n).bases[r]?n:null}
function friendly(s,n,r){const h=host(s,r);return !!h&&(h===n||s.P(n.i,h.i).al)}
M.baseOwner=function(r){return host(this,r)?.i};
function yards(s,n){return s.S.R.filter(x=>friendly(s,n,x.id))}
function lead(s,n){return s.live().filter(b=>b.ec.gdp>n.ec.gdp).length<Math.max(1,Math.ceil(s.live().length/4))}
function price(n,k){return ops(n).tariffs[k]||0}
const access=M.access;
M.access=function(i,j){const a=this.n(i),b=this.n(j);return access.call(this,i,j)*(1-price(a,j))*(ops(a).links[j]||ops(b).links[i]?0.8:1)};
const books=M.books;
M.books=function(n,L){const b=books.call(this,n,L);let sum=0;for(const [i,rate] of Object.entries(ops(n).tariffs))sum+=(this.S.flow?.[n.i]?.[i]||0)*rate/12;if(sum)b.rb['Partner tariffs']=sum;return b};
const offer=M.refitOffer;
M.refitOffer=function(n,t){const o=offer.call(this,n,t);if(o&&!yards(this,n).length)o.reason='Build a military base or secure allied base access';return o};
const workshop=M.workshop;
M.workshop=function(n){if(n.refitJob&&!yards(this,n).length)return;return workshop.call(this,n)};
const power=M.sidePow;
M.sidePow=function(f,side){return power.call(this,f,side)*(host(this,f.r)?.i===(side==='A'?f.an:f.bn)?1.15:1)};
const settle=M.settle;
M.settle=function(f,o){for(const i of [f.an,f.bn]){const z=ops(this.n(i));if(z.uav)z.flown=true}return settle.call(this,f,o)};
const month=M.warMonth;
M.warMonth=function(){month.call(this);for(const n of this.live()){
 const z=ops(n),q=this.stores(n);
 if(z.flight&&z.flight.due<=this.S.day){z[z.flight.kind]=true;delete z.flight}
 if(z.vault&&!owns(this,n,z.vault.r))delete z.vault;
 if(z.mine)q.metal=Math.min(48,q.metal+2);
 if(z.data)q.chips=Math.min(48,q.chips+1);
 if(!this.isMe(n.i)&&owns(this,n,n.cap)&&!z.bases[n.cap]&&n.ec.tre>=6){z.bases[n.cap]=true;n.ec.tre-=6}
 if(!this.isMe(n.i)&&!z.vault&&n.ec.tre>15&&(n.nationalAI||n.deterrent)){
 const x=this.S.R.find(x=>owns(this,n,x.id)&&this.G.land[x.id].terr==='mount');
 if(x)this.opsOrder(n,n.nationalAI?'vaultAI':'vaultN',x.id)}
 if(!this.isMe(n.i)&&n.plantOffline&&n.ec.tre>=8)this.opsOrder(n,'repair');
}};
function trooper(u){if(!u.trooper){const r=new D.Rng('field'+u.i+u.t+(u.promotions||0));u.trooper={nm:r.pick(D.FIRST)+' '+r.pick(D.LAST),age:r.i(25,36),medals:0}}return u.trooper}
M.opsOrder=function(n,k,id,val){
 const z=ops(n),day=this.S.day,b=this.n(id),other=b?.alive&&b!==n;
 const pay=c=>{if(n.ec.tre<c)return false;D.payOnce(n,'operations',c);return true};
 if(k==='standoff'&&other&&!this.P(n.i,id).al&&!this.cfire(n.i,id)&&!this.isNeu(n.i)&&!this.isNeu(id)&&this.S.O[n.i][id]<-20){
  const pair=this.P(n.i,id);
  if(pair.exchangeDue>day||!pay(3))return false;
  const intercepted=this.r.chance(.45);
  const stock=intercepted?n:b;
  stock.mil.arms=Math.max(0,stock.mil.arms-2);
  pair.t=Math.min(100,pair.t+8);pair.exchangeDue=day+60;
  this.news('battle',n.i,'Limited air exchange with '+b.name,[intercepted?'Defenders intercepted the raid. Attacker lost two arms stocks.':'The raid hit military stores. Defender lost two arms stocks.','Tension +8. Territory unchanged.'],{i:2,hist:true});
  return true;
 }
 if(k==='tariff'&&other&&[0,.1,.25,.5].includes(val)){z.tariffs[id]=val;return true}
 if(k==='link'&&other&&(z.links[id]||lead(this,n))){z.links[id]=!z.links[id];return true}
 if(k==='base'&&owns(this,n,id)&&!z.bases[id]&&pay(6)){z.bases[id]=true;return true}
 if(k==='uav'&&!z.uav&&pay(2)){z.uav=true;return true}
 if(k==='rocket'&&!z.rocket&&pay(12)){z.rocket=true;return true}
 if(['mine','data'].includes(k)&&z.rocket&&!z.flight&&!z[k]&&pay(k==='mine'?8:10)){z.flight={kind:k,due:day+90};return true}
 if(k==='repair'&&n.plantOffline&&pay(8)){delete n.plantOffline;n.mil.plants=Math.max(1,n.mil.plants);return true}
 if(k.startsWith('vault')&&['vaultAI','vaultN'].includes(k)&&owns(this,n,id)&&this.G.land[id].terr==='mount'&&!z.vault&&(k==='vaultN'?n.deterrent>0:n.hz?.stock?.chips>=3)&&pay(10)){if(k==='vaultN')n.deterrent--;else n.hz.stock.chips-=3;z.vault={r:id,type:k==='vaultAI'?'AI compute reserve':'Nuclear reserve',known:{}};return true}
 if(k==='release'&&z.vault&&owns(this,n,z.vault.r)){if(z.vault.type==='Nuclear reserve')n.deterrent=(n.deterrent||0)+1;else this.stores(n).chips+=3;delete z.vault;return true}
 if(k==='investigate'&&other&&n.cia&&!n.mission&&this.mission(n,b)){n.mission.bunker=true;return true}
 if(other&&this.war(n.i,id)&&!this.cfire(n.i,id)){
 const v=ops(b).vault;
 if(k==='buster'&&v?.known[n.i]&&pay(4)){delete ops(b).vault;return true}
 if(k==='plant'&&!b.plantOffline&&pay(5)){b.plantOffline=true;b.mil.plants=0;return true}
 }
 const a=this.army(id);if(!a||a.n!==n.i||a.f||a.mv||!friendly(this,n,a.r))return false;
 if(['armor','guns','battery'].includes(k)&&a.u.length<12){
 const marine=D.corps(a)==='marines',t={armor:'arm',guns:'art',battery:'def'}[k];
 if((k==='battery'?D.corps(a)!=='army':!marine)||this.recruitOk(n,t))return false;
 const unit=D.UNIT[t];this.issue(n,D.unitOrder(t));n.ec.tre-=this.uCost(n,t);n.mil.man-=unit.man;n.mil.arms-=unit.arms;
 const u=this.unit(t);u.attachment=k;a.u.push(u);return true
 }
 const u=a.u.find(u=>u.i===val);if(!u||u.drillDue>day||!['crew','weapon'].includes(k)||u.x>=140||!pay(.25))return false;
 u.drillDue=day+30;u.drill=k;return true
};
const world=M.worldTick;
M.worldTick=function(){const out=world.apply(this,arguments);for(const a of this.S.armies){for(const u of a.u){if(!u.drill)continue;
 if(a.mv||a.f||!friendly(this,this.n(a.n),a.r)){delete u.drill;delete u.drillDue;continue}
 if(u.drillDue<=this.S.day){if(u.drill==='crew'){const p=trooper(u);p.training=(p.training||0)+1}else u.rangeCourses=(u.rangeCourses||0)+1;
 u.x=Math.min(140,u.x+8);delete u.drill;delete u.drillDue}
 }}return out};
const battle=D.battleFrom;
D.battleFrom=function(s,f,side,watch){const b=battle.apply(this,arguments),ns=(side==='A'?[f.an,f.bn]:[f.bn,f.an]).map(i=>s.n(i));
 b.fieldOps=ns.map(n=>({sat:!!s.sats(n,'surv'),uav:!!ops(n).flown,base:friendly(s,n,f.r),boost:host(s,f.r)===n}));
 return b};
const upgrade=B.buyUp;B.buyUp=function(u,i){if(this.fieldOps&&u&&!this.fieldOps[u.s].base)return false;return upgrade.call(this,u,i)};
const screen=D.screen;
D.screen=function(b,p){if((p.rk||p.weapon||p.bomb)&&b.units.some(u=>u.airBattery&&u.hp>0&&u.s!==p.s&&Math.hypot(u.x-p.tx,u.y-p.ty)<170)&&b.r.chance(.65)){b.emit('boom',{x:p.tx,y:p.ty,r:12});return true}return screen(b,p)};
const V=D.BattleView.prototype,hud=V.hud;
V.hud=function(){hud.apply(this,arguments);const b=this.b,info=b.fieldOps?.[0];if(!info||this.watch)return;
 let box=this.root.querySelector('.fieldRecon');if(!box){box=document.createElement('div');box.className='fieldRecon';box.style.cssText='position:absolute;right:8px;top:22%;z-index:5;background:#10272bea;color:white;padding:5px;border-radius:6px;max-width:100px;font:12px system-ui';this.root.append(box)}
 box.title="Field intelligence";let label=box.querySelector("small");if(!label){label=document.createElement("small");box.append(label)}label.textContent=(b.override?"AI linked · ":"")+(b.blockedAt+3>b.t?"Intercepted":b.cover?.[0]?"Radar active":"");
 const night=(this.scene?.mood.k||b.sky)==='night';const active=info.sat||info.until>b.t;
 let display=box.querySelector('span');if(!display){display=document.createElement('span');box.append(display)}display.innerHTML=(night?'☾ Night':'☀ Day')+(active?'<svg viewBox="0 0 52 82" style="display:block;width:52px;background:#18383b">'+b.units.filter(u=>u.hp>0).map(u=>'<circle cx="'+u.x/10+'" cy="'+u.y/10+'" r="1.8" fill="'+(u.s?'#ff815e':'#83e8b0')+'"/>').join('')+'</svg>':'');
 if(b.override&&!box.querySelector('select')){
  const select=document.createElement('select');select.style.cssText='display:block;width:98px;font:12px system-ui;color:#fafafa;background:#18383b;padding:5px 0';
  select.setAttribute('aria-label','Enemy AI orders');
  for(const [v,t] of [['auto','Enemy AI'],['def','Hold'],['ret','Retreat'],['adv','Advance']])select.add(new Option(t,v));
  select.onchange=()=>b.directNetwork(select.value);box.append(select)
 }
 if(info.sat||!info.uav)return;const btn=box.querySelector('button')||document.createElement('button');btn.textContent=active?'UAV '+Math.ceil(info.until-b.t)+'s':info.next>b.t?'Recharge '+Math.ceil(info.next-b.t)+'s':'Launch UAV';btn.disabled=!!(info.next>b.t)||b.phase!=='fight';btn.onclick=()=>{info.until=b.t+15;info.next=b.t+45};if(!btn.parentNode)box.append(btn)
};
if(!U.PN)return;
U.ACT.baseExercise=id=>{
 const s=U.sim,n=s.me,a=s.army(+id);if(!U.mine()||!a||a.n!==n.i||a.mv||a.f||!friendly(s,n,a.r)||a.exerciseDue>s.S.day)return;
 const units=a.u.map(u=>({i:u.i,t:u.t,x:u.x,h:1})),team={name:n.name,col:n.col,col2:n.col2,tech:n.tech.mil,ready:1,mor:1,units,res:0};
 const b=new D.Battle({seed:s.S.seed+'/exercise/'+a.id+'/'+s.S.day,type:'field',terr:s.G.land[a.r].terr,me:0,drill:true,hard:1,sides:[team,{...team,name:'Training cadre',col:'#e38a69',units:units.map((u,i)=>({...u,i:-10-i}))}]});
 U.battle(b,{quit(){U.endBattle()},end(o){U.endBattle();a.exerciseDue=s.S.day+30;for(const u of a.u)u.x=Math.min(140,u.x+2+(o.xp?.[u.i]||0));U.autosave(1);U.panel();U.toast('Exercise completed')}});
};
const E=U.esc;
const button=(k,label,id=0,val=0)=>'<button class="btn" data-a="ops:'+k+':'+id+':'+val+'">'+label+'</button>';
U.ACT.ops=([k,id,val])=>{const s=U.sim;if(!U.mine()||s.may('budget'))return U.toast('Budget authority required');const ok=s.opsOrder(s.me,k,+id,+val);if(ok){U.events(s.drain());U.hud();U.panel();U.autosave(1)}U.toast(ok?'Order recorded':'Check funds, stores, base access and availability')};
U.PN.mil_operations=()=>{const s=U.sim,n=s.n(U.vn),z=ops(n);if(!U.mine())return '<p>National command access required.</p>';
 const land=s.S.R.filter(x=>owns(s,n,x.id)),armies=s.S.armies.filter(a=>a.n===n.i&&a.u.length&&!a.gar);
 let h='<section class="ops"><h3>Military bases</h3><p>All branches can train at home or allied bases. The host gains 15% combat strength on its base. Moving interrupts a course.</p>';
 for(const x of land)h+=z.bases[x.id]?'<p>⚑ '+E(x.nm)+'</p>':button('base','Build at '+E(x.nm)+' · $6B',x.id);
 for(const a of armies){h+='<details><summary>'+E(a.nm||'Formation')+' · '+E(s.S.R[a.r].nm)+'</summary>';if(!friendly(s,n,a.r)||a.mv||a.f)h+='<p>Move to a friendly base to train.</p>';else{
 h+='<button class="btn" data-a="baseExercise:'+a.id+'" '+(a.exerciseDue>s.S.day?'disabled':'')+'>Run practice battle</button>';
 for(const u of a.u){h+='<p>'+E(trooper(u).nm)+' · '+D.UNIT[u.t].n+' #'+u.i+' · '+Math.floor(u.x)+' XP</p>'+(u.drill?'Course ends '+s.date(u.drillDue):button('crew','Soldier drill · $250M',a.id,u.i)+button('weapon','Weapons practice · $250M',a.id,u.i))}
 if(D.corps(a)==='marines')h+=button('armor','Attach Marine tank',a.id)+button('guns','Attach Marine artillery',a.id);
 if(D.corps(a)==='army')h+=button('battery','Recruit air-defense battery',a.id)
 }h+='</details>'}
 h+='<h3>Reconnaissance</h3>'+(z.uav?(z.flown?'UAV combat qualified':'Complete a campaign battle to qualify'):button('uav','Buy UAV program · $2B'))+'<p>15 seconds on station, then 30 seconds to recharge. A surveillance satellite provides continuous coverage.</p>';
 h+='<h3>Mountain reserves</h3>'+(z.vault?E(z.vault.type)+' · '+E(s.S.R[z.vault.r].nm)+button('release','Return reserve to active inventory'):land.filter(x=>s.G.land[x.id].terr==='mount').map(x=>'<p>'+E(x.nm)+'</p>'+button('vaultAI','Build AI bunker · $10B',x.id)+button('vaultN','Build nuclear bunker · $10B',x.id)).join('')||'<p>No controlled mountain regions.</p>');
 if(n.plantOffline)h+=button('repair','Rebuild weapons plant · $8B');
 for(const b of s.live().filter(b=>b!==n)){const v=ops(b).vault;h+='<details><summary>'+E(b.name)+'</summary>'+button('investigate','Investigate with CIA · $1B',b.i);
 if(!s.P(n.i,b.i).al&&!s.cfire(n.i,b.i)&&!s.isNeu(n.i)&&!s.isNeu(b.i)&&s.S.O[n.i][b.i]<-20)h+=s.P(n.i,b.i).exchangeDue>s.S.day?' · Air exchange cooling down':button('standoff','Order limited air exchange · $3B',b.i);
 if(v?.known[n.i])h+='<p>'+E(v.type)+' · '+E(s.S.R[v.r].nm)+'</p>';
 if(s.war(n.i,b.i)){if(v?.known[n.i])h+=button('buster','Strike disclosed bunker · $4B',b.i);if(!b.plantOffline)h+=button('plant','Strike weapons production · $5B',b.i)}h+='</details>'}
 return h+'</section>'};
const space=U.PN.mil_space;U.PN.mil_space=()=>{const s=U.sim,n=s.n(U.vn),z=ops(n);return U.spaceDesk(s,n)+(U.mine()?'<section class="ops"><h3>Space exploration</h3>'+(z.rocket?'Rocket program operational':button('rocket','Establish rocket program · $12B'))+(z.flight?'<p>Rocket arrives '+s.date(z.flight.due)+'</p>':z.rocket?(z.mine?'Lunar mine · +2 metal/month':button('mine','Launch lunar mining rocket · $8B'))+(z.data?' · Orbital data center · +1 chip/month':button('data','Launch orbital data center · $10B')):'')+'</section>':'')+space()};
const trade=U.PN.econ_trade;U.PN.econ_trade=()=>{const s=U.sim,n=s.n(U.vn);return (U.mine()?'<section class="ops"><h3>Partner tariffs and internet access</h3>'+s.live().filter(b=>b!==n).map(b=>'<details><summary>'+E(b.name)+' · '+Math.round(price(n,b.i)*100)+'%</summary>'+[0,.1,.25,.5].map(v=>button('tariff',v*100+'%',b.i,v)).join('')+((lead(s,n)||ops(n).links[b.i])?button('link',ops(n).links[b.i]?'Restore internet transit':'Restrict internet transit · −20% trade access',b.i):'')+'</details>').join('')+'</section>':'')+trade()};
})(globalThis.D);
