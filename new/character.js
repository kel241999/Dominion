/* Phase 1 • Leadership and national memory. No campaign RNG draws. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,profiles=new WeakMap();
M.character=function(n){
 const l=n.leader,old=profiles.get(l);
 if(old&&old.name===l.nm&&old.traits===l.t)return old.value;
 const r=new D.Rng(this.S.seed+'/character/'+n.i+'/'+l.nm),t=l.t;
 const score=x=>Math.round(100*C(.72*x+.28*r.f(),0,1));
 const value={Aggression:score(t.agg),Loyalty:score(t.hon),Ambition:score(t.amb),
  Diplomacy:score(t.opn),Risk:score(1-t.cau),Forgiveness:r.i(5,95),Judgment:r.i(15,95)};
 profiles.set(l,{name:l.nm,traits:t,value});
 return value;
};
// Shift AI proposals within existing party, coalition and voting constraints.
M.leaderPolicy=function(n){
 const p=this.character(n),open=(p.Diplomacy-50)/125,
  mobilize=(p.Aggression+p.Risk-100)/200;
 return {trade:-open,fdi:open,draft:mobilize,emerg:(p.Ambition-50)/160};
};
// The existing capped ledger stores both witnesses and national history.
// Older saves without a witness remain national records.
M.recollection=function(n,e){
 const p=this.character(n),personal=!!e.witness&&e.witness===n.leader.nm;
 const major=e.w<=-20&&['war','betray','land','loss'].includes(e.k);
 const base=this.memW(e),age=Math.max(0,this.S.day-e.d)/360;
 const national=major?Math.min(base,e.w*.55*Math.pow(.5,age/32)):base;
 const weight=e.w<0?(100-p.Forgiveness)/100:p.Loyalty/100;
 const extra=personal?base*.36*weight:0;
 return {personal,major,delta:national-base+extra,impact:national+extra};
};
M.memoryShift=function(a,b){
 const n=this.n(a);
 if(!n.leader)return 0; // Initial relations precede the first election.
 let shift=0;
 for(const e of n.mem)if(e.a===b)shift+=this.recollection(n,e).delta;
 return C(shift,-12,12);
};
M.characterPanel=function(n,other,esc){
 const p=this.character(n),policy=this.leaderPolicy(n);
 const line=Object.entries(p).map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('');
 const rows=n.mem.filter(e=>other==null||e.a===other).map(e=>({e,...this.recollection(n,e)}))
  .filter(x=>Math.abs(x.impact)>=1).sort((a,b)=>Math.abs(b.impact)-Math.abs(a.impact));
 const row=({e,personal,major,impact})=>'<p style="margin:8px 0">'+this.year(e.d)+' · '+
  (personal?'Personal':major?'National rivalry':'National')+' · '+(impact>0?'Gratitude':'Grudge')+
  '<br>'+esc(e.x)+'</p>';
 const lean=(x,a,b)=>Math.abs(x)<.08?'':x>0?a:b;
 const style=[lean(policy.fdi,'Welcomes foreign investment','Favors trade barriers'),
  lean(policy.draft,'Favors conscription','Prefers volunteers'),
  lean(policy.emerg,'Favors emergency powers','Limits emergency powers')].filter(Boolean);
 return '<details style="margin:12px 0;font-size:14px;line-height:1.5"><summary style="cursor:pointer;padding:6px 0"><b>Leadership &amp; memory</b></summary>'+
  (style.join(' · ')||'Follows the party platform')+(n.tour?.action?'<p>'+esc(n.tour.action)+'</p>':'')+
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:10px 0">'+line+'</div><b>'+
  (other==null?'National record':'Memories of your country')+'</b>'+
  (rows.slice(0,5).map(row).join('')||'<p>No strong memories yet.</p>')+'</details>';
};
})(globalThis.D);
