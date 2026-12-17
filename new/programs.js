/* ==== programs.js ==== Parallel specialization of existing research campuses. */
(function(D){
'use strict';
const M=D.Sim.prototype;
D.fields={ai:'Artificial intelligence',robot:'Robotics',aero:'Aerospace',cyber:'Cybersecurity',link:'Communications',mat:'Advanced materials',energy:'Energy systems',auto:'Autonomous vehicles',space:'Space infrastructure'};
const fields=Object.keys(D.fields);
M.program=function(n){
  return n.program??={focus:fields[D.hash(this.S.seed+n.i)%fields.length],level:{},work:{},kit:[],owned:[]};
};
M.study=function(n,k){
  const p=this.program(n);
  if(!fields.includes(k)||p.level[k]>=2)return false;
  p.focus=k;return true;
};
M.price=function(n,id){return Math.max(.1,D.systems[id].cost*n.ec.gdp/1000)};
M.eligible=function(n,id){
  const p=this.program(n),z=D.systems[id];
  if(!z)return 'Unknown program';
  if((p.level[z.field]||0)<z.level)return D.fields[z.field]+' '+z.level+' needed';
  if(z.host==='sea'&&!this.coastal(n.i))return 'Needs a coastline';
  if(!p.owned.includes(id)){
    if(n.mil.plants+n.tech.ind<z.level)return 'Needs industrial capacity '+z.level;
    if(n.ec.tre<this.price(n,id))return 'Insufficient treasury';
  }
  return '';
};
M.equipSystem=function(n,id){
  const p=this.program(n);
  if(this.eligible(n,id)||p.kit.includes(id))return false;
  const z=D.systems[id];
  if(!p.owned.includes(id)){n.ec.tre-=this.price(n,id);p.owned.push(id)}
  if(D.UK.includes(z.host))p.kit=p.kit.filter(k=>D.systems[k].host!==z.host);
  p.kit.push(id);return true;
};
M.specialize=function(n){
  const p=this.program(n),ai=!this.isMe(n.i),war=this.atWar(n.i);
  const options=fields.filter(k=>!(p.level[k]>=2));
  const priority=k=>{
    const industrial=n.tech.ind+n.mil.plants,defense=['mat','aero','link'].includes(k);
    return (D.hash(this.S.seed+n.i+k+Math.floor(this.year()/4))%100)/80+
      (defense?(war?1.8:0)+n.leader.t.agg:.2)+
      (['space','cyber'].includes(k)?n.leader.t.cau:0)+
      (k==='energy'&&this.coastal(n.i)?.5:0)+
      (n.ec.tre<n.ec.gdp*.04&&['ai','link'].includes(k)?.8:0)-
      (p.level[k]&&industrial<2?2:0);
  };
  if(options.length){
    if(!options.includes(p.focus)||ai&&(!p.work[p.focus]||this.S.mo%12===1)){
      p.focus=options.sort((a,b)=>priority(b)-priority(a))[0];
    }
    const k=p.focus,level=p.level[k]||0,need=level?30:16;
    const allies=this.live().filter(a=>a!==n&&this.P(n.i,a.i).al&&a.program?.level[k]>level).length;
    const rate=D.clamp((.36+.21*n.tech.lab+.12*n.edu+.04*n.tech.ind+.06*Math.min(3,allies))*
      Math.pow(Math.max(.01,n.ec.gdp/600),.14),.24,2.5);
    p.work[k]=(p.work[k]||0)+rate;
    if(p.work[k]>=need){
      p.work[k]=0;p.level[k]=level+1;
      if(!ai)this.emit('tech',{k,nm:D.fields[k]+' '+p.level[k]+' · equipment available'});
    }
  }
  if(!ai||this.S.mo%3||n.ec.tre<n.ec.gdp*(war?.012:.035))return;
  const candidates=Object.values(D.systems).filter(z=>!p.owned.includes(z.id)&&!this.eligible(n,z.id)&&
    !p.kit.some(k=>D.UK.includes(z.host)&&D.systems[k].host===z.host&&D.systems[k].level>=z.level));
  const score=z=>priority(z.field)+z.level+(war&&D.UK.includes(z.host)?.7:0)-z.cost*.05;
  if(candidates.length)this.equipSystem(n,candidates.sort((a,b)=>score(b)-score(a))[0].id);
};
D.hasSystem=(n,k)=>!!n.program?.kit.includes(k);
D.seaBonus=n=>1+(n.corvette?.12:0)+(D.hasSystem(n,'fleet')?.07:0)+(D.hasSystem(n,'tide')?.06:0);
D.unitBonus=(n,t)=>n.program?.kit.some(k=>D.systems[k].host===t)?1.045:1;
})(globalThis.D);
