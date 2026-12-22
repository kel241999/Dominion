/* On home soil the FBI and the CIA fight too. In a battle on a nation's own ground, its core lands, or in a civil war,
   FBI tactical teams and CIA officers join whichever side they serve. They are not recruited and cost nothing.
   A team that is wiped out needs two months to regroup. */
(function(D){
'use strict';
const M=D.Sim.prototype;
D.agents=['fbi','cia'];
Object.assign(D.UNIT,{
 fbi:{n:'FBI tactical team',s:'Federal agents trained for close quarters. They hold ground twice as well and hit 30% harder up close',pw:.9,money:0,man:1,arms:0,mo:0},
 cia:{n:'CIA officers',s:'Paramilitary officers who see far and mark enemies for +20% damage',pw:.65,money:0,man:1,arms:0,mo:0}
});
if(D.BU){
 D.BU.fbi={...D.BU.delta,c:100,hp:175,sp:36,rg:104,dm:7,rt:3,r:13,capture:2,close:72};
 D.BU.cia={...D.BU.seal,c:85,hp:135,sp:40,rg:132,dm:5.5,rt:2.6,r:13,k:'foot',spot:160,mark:.2};
 D.UPG.fbi=D.UPG.delta;D.UPG.cia=D.UPG.seal;
}
const service=D.service;D.service=t=>D.agents.includes(t)?'special':service(t);
M.homeGround=function(n,x,foe){return x.owner===n.i||x.core===n.i||(!!foe&&(foe.rebel?.of===n.i||n.rebel?.of===foe.i))};
M.agentUnits=function(n,x,foe){
 const day=this.S.day,L=[];if(!n?.alive||!x||!this.homeGround(n,x,foe))return L;
 if(n.fbi&&!(n.fbiDown>day)){const k=x.id===n.cap||foe?.rebel?.of===n.i?2:1;for(let i=0;i<k;i++)L.push(this.unit('fbi',35,1))}
 if(n.cia&&!(n.ciaDown>day))L.push(this.unit('cia',45,1));
 return L;
};
M.callAgents=function(f){
 const x=this.S.R[f.r],A=this.n(f.an),B=this.n(f.bn),a=this.agentUnits(A,x,B),b=this.agentUnits(B,x,A),ag={};
 if(a.length)ag.A=a;if(b.length)ag.B=b;if(a.length||b.length)f.ag=ag;
};
const fight=M.fight;
M.fight=function(a,E,x,g,from){
 const k=this.S.fights.length,r=fight.call(this,a,E,x,g,from);
 if(this.S.fights.length>k)this.callAgents(this.S.fights[this.S.fights.length-1]);
 return r;
};
const sideU=M.sideU;
M.sideU=function(f,s){const o=sideU.call(this,f,s),L=f.ag?.[s];if(L)for(const u of L)o.push([u,{n:s==='A'?f.an:f.bn,mor:.95,gar:1,ag:1}]);return o};
D.agentWords=(L,their)=>{const k=L.filter(u=>u.t==='fbi').length,c=L.some(u=>u.t==='cia');return [k?(k>1?D.num(k)+' FBI tactical teams':their?'FBI tactical team':'an FBI tactical team'):'',c?'CIA officers':''].filter(Boolean).join(' and ')};
const settle=M.settle;
M.settle=function(f,o){
 const ag=f.ag;if(!ag)return settle.call(this,f,o);
 delete f.ag;
 const rep=settle.call(this,f,o),day=this.S.day,lost={},beaten=o.win?'B':'A';
 for(const s of['A','B'])for(const u of ag[s]||[]){const h=o.hp?.[u.i];if(h!=null&&h<=.1||o.auto&&s===beaten&&this.r.chance(.25)){const n=this.n(s==='A'?f.an:f.bn);(lost[n.i]??=[]).push(u.t);n[u.t==='fbi'?'fbiDown':'ciaDown']=day+60}}
 const line=[];
 for(const s of['A','B']){const L=ag[s];if(!L?.length)continue;const n=this.n(s==='A'?f.an:f.bn),gone=lost[n.i]?.length||0;
  line.push(`${D.cap(D.agentWords(L))} from ${n.name} fought beside the army${gone?`, and ${gone===1?'one team was':D.num(gone)+' teams were'} lost`:''}.`)}
 const nw=this.S.news[0];if(rep&&line.length&&nw?.t==='battle')nw.b.push(line.join(' '));
 return rep;
};
})(globalThis.D);
/* the battle card says who else is fighting */
(function(D){
'use strict';
const U=D.ui,card=U.mBattle;
if(card)U.mBattle=function(o){
 card.call(this,o);
 const f=o.f,s=U.sim;if(!s.S.fights.includes(f)||!f.ag)return;const mi=s.S.me.n,sd=f.A.some(i=>s.army(i)?.n===mi)?'A':'B',L=f.ag[sd],T=f.ag[sd==='A'?'B':'A'],c=document.querySelector('#md .mc');if(!c)return;
 let h='';if(L?.length)h+=`<p class="ok">${D.cap(D.agentWords(L))} join the fight on home soil</p>`;if(T?.length)h+=`<p class="bad">Their ${D.agentWords(T,true)} defend their home soil</p>`;
 if(h)c.insertAdjacentHTML('afterbegin',h);
};
})(globalThis.D);
