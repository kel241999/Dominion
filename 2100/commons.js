/* Voluntary projects use time freed by automation. Contributions settle monthly. */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,C=D.clamp;
const paths={
 care:['Neighborhood care','Neighbors share meals and visit isolated households.','Happiness',(n,v)=>n.hap=C(n.hap+v,0,100)],
 labs:['Citizen labs','Residents classify telescope images and test designs.','Research',(n,v)=>n.tech.p+=v],
 arts:['Open studios','Local festivals, sports leagues and public art build national pride.','Pride',(n,v)=>n.pride=C(n.pride+v,-80,80)],
 rescue:['Rescue network','Volunteer crews run flood drills and coastal rescue stations.','Safety',(n,v)=>n.safe=C(n.safe+v,0,100)]
};
M.civicPlan=function(n){
 const key=n.commons?.key||'care';
 const free=C((n.nationalAI?.47:.13)+.035*n.tech.ind+n.ec.un/200,.15,.86);
 const share=free*C(.24+.004*n.hap+.003*n.stab,.18,.87);
 const people=this.pop(n.i)*share;
 const gain=+(share*(key==='labs'?1.15:2.2)).toFixed(2);
 return {key,people,share,gain,free}
};
M.civicChoose=function(key){
 if(!this.authorizeTreasury(this.me)||!Object.hasOwn(paths,key))return false;
 (this.me.commons??={}).key=key;return true
};
M.civicMonth=function(n){
 const {key,people,gain}=this.civicPlan(n),q=n.commons??={};
 if(q.day===this.S.day)return;
 q.day=this.S.day;
 const [name,,label,apply]=paths[key];
 apply(n,gain);
 q.total=(q.total||0)+people*8;
 q.report=`${name} · ${(people*8).toFixed(1)}M hours · ${label} +${gain}`;
 if(this.isMe(n.i)&&this.S.day%90===0)this.news('pol',n.i,name+' volunteers report back',[q.report,paths[key][1]],{i:2,r:n.cap})
};
const month=M.monthParts;
M.monthParts=function*(){
 yield*month.call(this);
 for(const n of this.live())this.civicMonth(n)
};
U.ACT.civicPick=k=>{
 if(!U.sim.civicChoose(k))return;
 U.panel();U.autosave(1)
};
U.PN.gov_commons=()=>{
 const s=U.sim,n=s.n(U.vn),q=n.commons||{},p=s.civicPlan(n);
 return `<section class="watchPanel"><small>CIVIC LIFE　/　${s.date()}</small><h2>Time of our own</h2>
 <p>Automation frees about ${Math.round(100*p.free)}% of residents to take part. People choose to join based on happiness and stability. Each volunteer gives eight hours a month.</p>
 <div class="watchStat"><b>${p.people.toFixed(2)}M volunteers</b><span>${(q.total||0).toFixed(1)}M hours to date</span></div>
 <p>${q.report?'Last month · '+U.esc(q.report):'The first report arrives at month’s end.'}</p>
 <h3>Monthly priority</h3><p>Choose one project. Changing it takes effect at the next report.</p>
 ${Object.entries(paths).map(([k,[title,desc,stat]])=>`<button class="watchCard" data-a="civicPick:${k}" aria-pressed="${p.key===k}" ${s.authorizeTreasury(n)?'':'disabled'}><b>${title}${p.key===k?' ✓':''}</b><span>${desc}</span><strong>${stat} +${(p.share*(k==='labs'?1.15:2.2)).toFixed(2)} / month</strong></button>`).join('')}</section>`
};
})(globalThis.D);
