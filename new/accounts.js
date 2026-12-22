/* Every coin that leaves or reaches the treasury has a name on the budget page.
   Choices you make in a crisis are booked as one-time spending or income, never as "other transfers". */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,sum=o=>D.sum(Object.values(o||{}));
const dec=M.decide;
M.decide=function(i){
 const n=this.me;if(!n)return dec.call(this,i);
 const e=n.ec,t0=e.tre,q0=sum(e.oq),i0=sum(e.iq);
 const r=dec.call(this,i);
 if(this.me!==n||!n.ec)return r;
 const left=(e.tre-t0)+(sum(e.oq)-q0)-(sum(e.iq)-i0);
 if(left<-1e-9){const q=e.oq??={};q.decisions=(q.decisions||0)-left}
 else if(left>1e-9){const q=e.iq??={};q.decisions=(q.decisions||0)+left}
 return r;
};
Object.assign(U.bookNames,{
 industry:'Industry and suppliers',supplies:'Supplies from abroad',assets:'Commodities and crypto',publicWorks:'Public works',community:'Community programs',
 covertOps:'Covert operations',espionage:'Espionage',shipyard:'Shipyards',carrier:'Aircraft carrier construction',carriers:'Carrier operations',
 decisions:'Crisis decisions',campaign:'Campaign deals',currency:'Currency defense',foreignAid:'Foreign aid',reparations:'War reparations',relief:'Council relief',
 cartel:'Lost to cartels',civilwar:'Treasury lost to the rebels',lobbying:'Council lobbying',nuclearProgram:'Nuclear program',space:'Space command'
});
U.incomeNames={office:"Head of state's office",aid:'Foreign aid received',relief:'Council relief',reparations:'War reparations',decisions:'Crisis decisions',
 supplyLoans:'Supply loans repaid',contracts:'Business contracts',reunion:'Reunification',
 exports:'Supplies sold abroad',asylumFee:'Shelter for a foreign government',civicFunds:'Private donors'};
})(globalThis.D);
