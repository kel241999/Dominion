// Strategic orders use the 2030 campaign's distance scale, treasury, war rules
// and interception roll. All costs and effects are game balance values.
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,E=U.esc;
const fleet={
 icbm:{name:'Conventional ICBM',km:12000,cost:5,days:2,wait:30,hit:'−4 arms, −10% factories, −0.4 infrastructure'},
 cruise:{name:'Kestrel · Long-range cruise',km:6500,cost:2,days:3,wait:14,hit:'−3 arms'},
 arc:{name:'Atlas · Extended-range ballistic',km:9500,cost:4,days:1,wait:23,hit:'−5 arms, −0.2 infrastructure'},
 horizon:{name:'Horizon · Global ICBM',km:20000,cost:9,days:3,wait:45,hit:'−6 arms, −15% factories, −0.5 infrastructure'}
};
D.missile2030=q=>fleet[q.type]||fleet.icbm;
const launchers=(s,n)=>s.S.R.filter(x=>s.baseOwner(x.id)===n.i);
function closest(s,sites,r){
 const b=s.G.land[r];
 let km=Infinity,base;
 for(const x of sites){
  const a=s.G.land[x.id],d=Math.round(20000*Math.hypot(a.x-b.x,a.y-b.y)/Math.hypot(s.G.W,s.G.H));
  if(d<km){base=x.id;km=d}
 }
 return {km,base}
}
function check(s,n,type,id,r,sites=launchers(s,n)){
 const b=s.n(id),x=s.S.R[r],f=fleet[type];
 if(!Object.hasOwn(fleet,type)||!n.alive||!b?.alive||n===b||!x||x.owner!==id||x.ctrl!==id)return {reason:'Target unavailable'};
 const {km,base}=closest(s,sites,r);
 let reason='';
 if(!sites.length)reason='Build a base';
 else if(s.P(n.i,id).al||s.cfire(n.i,id)||s.isNeu(n.i)||s.isNeu(id))reason='Treaty protected';
 else if(km>f.km)reason='Out of range';
 else if(n.commandGrid?.next>s.S.day)reason='Ready '+s.date(n.commandGrid.next);
 else if(n.ec.tre<f.cost)reason='Insufficient treasury';
 else if(s.isMe(n.i))reason=s.may('budget')||(!s.war(n.i,id)&&s.may('war',id))||'';
 return {km,base,reason}
}
M.launch2030=function(n,type,id,r){
 const {reason,base}=check(this,n,type,id,r);
 if(reason)return false;
 const f=fleet[type],b=this.n(id),S=this.S;
 if(!this.war(n.i,id)){
  this.declare(n.i,id,[f.name+' launch'],r);
  if(!this.war(n.i,id))return false
 }
 D.payOnce(n,'operations',f.cost);
 (n.commandGrid??={sites:{}}).next=S.day+f.wait;
 const due=S.day+f.days;
 (S.inbound??=[]).push({from:n.i,to:id,r,due,type,base,start:S.day});
 this.news('war',[n.i,id],(this.radar(b)?'Radar alert · ':'')+'Missile inbound to '+S.R[r].nm,
  [n.name+' launched '+f.name+'. Impact expected '+this.date(due)+'.'],{i:3,r,hist:true});
 this.emit('map');return true
};
M.resolve2030=function(q){
 const {from,to,r,type}=q,x=this.S.R[r],b=this.n(to);
 if(!b?.alive||x?.owner!==to||x.ctrl!==to)return 'Target vacated';
 if(!type||type==='icbm')return this.gridImpact(this.n(from),b,r);
 const f=fleet[type];
 if(!f)return 'Flight ended';
 if(this.intercept(b))return x.nm+' · intercepted';
 const loss=type==='cruise'?3:type==='arc'?5:6;
 b.mil.arms=Math.max(0,b.mil.arms-loss);
 if(type==='horizon'){x.fac*=.85;b.ec.shock+=.03}
 if(type!=='cruise')x.inf=Math.max(0,x.inf-(type==='arc'?.2:.5));
 this.emit('map');return x.nm+' · '+f.hit
};
const chosen=new WeakMap();
U.ACT.target2030=id=>{
 const s=U.sim,x=s.S.R[+id];
 if(!s.me||!x||s.me.i===x.owner)return;
 chosen.set(s,x.id);U.go('mil','missiles')
};
U.INP.strikeRegion=value=>{chosen.set(U.sim,+value);U.panel()};
U.ACT.launch2030=([type,id,r])=>{
 const s=U.sim;if(!U.mine())return;
 const n=s.me,f=fleet[type],b=s.n(+id),order=check(s,n,type,+id,+r);
 if(order.reason)return U.toast(order.reason);
 const warning=s.war(n.i,+id)?'':' This starts a war with '+b.name+'.';
 if(!confirm('Launch '+f.name+' at '+s.S.R[+r].nm+' for $'+f.cost+'B?'+warning))return;
 if(!s.launch2030(n,type,+id,+r))return U.toast('Order unavailable');
 U.events(s.drain());U.hud();U.panel();U.autosave(1);
 U.toast('Launch confirmed · arrival '+s.date(s.S.day+f.days))
};
U.PN.mil_missiles=()=>{
 if(!U.mine())return '<p>National command access required.</p>';
 const s=U.sim,n=s.me,sites=launchers(s,n),S=s.S,ready=n.commandGrid?.next;
 let h='<section class="ops"><div class="signal">STRATEGIC COMMAND</div><h3>Long-range missiles</h3><p>Conventional payloads · $'+Math.floor(n.ec.tre)+'B available. All launchers share one cooldown. Base radar can intercept incoming flights.</p>';
 for(const q of S.inbound||[])if(q.from===n.i||q.to===n.i){
  h+='<p><b>'+(q.from===n.i?'Outbound':'Incoming')+' · '+D.missile2030(q).name+'</b> → '+E(S.R[q.r].nm)+' · '+s.date(q.due)+'</p>'
 }
 if(!sites.length)h+='<p>Build a military base on territory you control to launch.</p><button class="btn" data-a="tab:mil:operations">Bases &amp; operations · $6B per base</button>';
 else h+='<p>'+sites.length+' launch base'+(sites.length===1?'':'s')+' · '+(ready>S.day?'Ready '+s.date(ready):'Ready now')+'</p>';
 h+='<p>Choose a region here or open Missile command from its map card. Launching in peacetime starts a war.</p>';
 const peers=s.live().filter(b=>b!==n);
 if(!peers.length)return h+'<p>No foreign regions.</p></section>';
 const pick=S.R[chosen.get(s)],x=pick&&peers.some(b=>b.i===pick.owner)?pick:S.R[peers[0].cap];
 h+='<label>Target region<select data-c="strikeRegion" style="width:100%;min-height:44px;background:#122531;color:#fff;border:1px solid #607783;padding:8px;border-radius:8px">';
 for(const b of peers){
  h+='<optgroup label="'+E(b.name)+'">';
  for(const a of S.R.filter(a=>a.owner===b.i).sort((a,c)=>(c.id===b.cap)-(a.id===b.cap))){
   h+='<option value="'+a.id+'"'+(a===x?' selected':'')+'>'+E(a.nm)+(a.id===b.cap?' ★':'')+' · '+E(b.name)+'</option>'
  }
  h+='</optgroup>'
 }
 h+='</select></label>';
 const id=x.owner,b=s.n(id),{km,base}=closest(s,sites,x.id);
 if(sites.length)h+='<p>'+E(S.R[base].nm)+' → '+E(x.nm)+' · '+km.toLocaleString('en-US')+' km</p>';
 for(const [type,f] of Object.entries(fleet)){
  h+='<div class="card"><b>'+f.name+' · $'+f.cost+'B</b><p>'+f.km.toLocaleString('en-US')+' km · '+f.days+'d flight · '+f.wait+'d cooldown<br>'+f.hit+'</p>';
  const {reason}=check(s,n,type,id,x.id,sites);
  h+=reason?'<small>'+E(reason)+'</small>':'<button class="btn" data-a="launch2030:'+type+':'+id+':'+x.id+'">'+(s.war(n.i,id)?'Launch':'Start war')+' · '+E(x.nm)+' · '+E(b.name)+'</button>';
  h+='</div>'
 }
 return h+'</section>'
};
// Only the launching player sees their base. Defenders see the incoming
// marker, never a line back to a hidden enemy installation.
D.tracks2030=function(m,g,fr){
 const S=m.S,me=S.me?.n;
 if(!S.inbound?.length||me==null)return;
 for(const q of S.inbound){
  if(q.from!==me&&q.to!==me)continue;
  const b=m.G.land[q.r],a=m.G.land[q.base];if(!b)continue;
  const [x,y]=m.screen(b.x,b.y);
  g.save();g.strokeStyle=q.to===me?'#ff795a':'#ffd586';g.fillStyle='#fff6cc';g.lineWidth=1.8;
  if(q.from===me&&a){
   const [u,v]=m.screen(a.x,a.y),i=(x+u)/2,j=(y+v)/2-Math.min(155,Math.hypot(x-u,y-v)*.43);
   g.setLineDash([5,4]);g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(i,j,x,y);g.stroke();g.setLineDash([]);
   const p=D.clamp((S.day+(D.display.reduced?0:fr||0)-q.start)/(q.due-q.start),0,1),k=1-p;
   g.beginPath();g.arc(k*k*u+2*k*p*i+p*p*x,k*k*v+2*k*p*j+p*p*y,4,0,Math.PI*2);g.fill()
  }
  g.beginPath();g.arc(x,y,16,0,Math.PI*2);g.stroke();g.restore()
 }
};
})(globalThis.D);
