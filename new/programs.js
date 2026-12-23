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
  if(k==='ai'&&!this.aiEconomy(n)||!fields.includes(k)||p.level[k]>=2)return false;
  p.focus=k;return true;
};
M.price=function(n,id){return Math.max(.1,D.systems[id].cost*n.ec.gdp/1000)};

M.eligible=function(n,id){
  const p=this.program(n),z=D.systems[id];
  if(!z)return 'Unknown program';
  if((p.level[z.field]||0)<z.level)return D.fields[z.field]+' '+z.level+' needed';
  if(z.host==='sea'&&!this.coastal(n.i))return 'Needs a coastline';
  if(!p.owned.includes(id)){
    if(z.branch&&D.branches[z.branch]&&!n.branches?.[z.branch])return 'Establish '+D.services[z.branch];
    const missing=this.shortage(n,D.systemOrder(z));if(missing)return missing;
    if(n.mil.plants+n.tech.ind<z.level)return 'Needs industrial capacity '+z.level;
    if(n.ec.tre<this.price(n,id))return 'Insufficient treasury';
  }
  return '';
};
M.equipSystem=function(n,id){
  const p=this.program(n);
  if(this.eligible(n,id)||p.kit.includes(id))return false;
  const z=D.systems[id];
  if(!p.owned.includes(id)){this.issue(n,D.systemOrder(z));D.payOnce(n,'procurement',this.price(n,id));p.owned.push(id)}
  if(D.formations.includes(z.host))p.kit=p.kit.filter(k=>D.systems[k].host!==z.host);
  p.kit.push(id);return true;
};
M.specialize=function(n){
  const p=this.program(n),ai=!this.isMe(n.i),war=this.atWar(n.i);
  const options=fields.filter(k=>(k!=='ai'||this.aiEconomy(n))&&!(p.level[k]>=2));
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
    p.work[k]=(p.work[k]||0)+rate*(n.nationalAI?1.5:1);
    if(p.work[k]>=need){
      p.work[k]=0;p.level[k]=level+1;
      if(!ai)this.emit('tech',{k,nm:D.fields[k]+' '+p.level[k]+' · equipment available'});
    }
  }
  if(!ai||this.S.mo%3||n.ec.tre<n.ec.gdp*(war?.012:.035))return;
  const candidates=Object.values(D.systems).filter(z=>!p.owned.includes(z.id)&&!this.eligible(n,z.id)&&
    !p.kit.some(k=>D.formations.includes(z.host)&&D.systems[k].host===z.host&&D.systems[k].level>=z.level));
  const score=z=>priority(z.field)+z.level+(war&&D.formations.includes(z.host)?.7:0)-z.cost*.05;
  if(candidates.length)this.equipSystem(n,candidates.sort((a,b)=>score(b)-score(a))[0].id);
};
D.hasSystem=(n,k)=>!!n.program?.kit.includes(k);
D.seaBonus=n=>1+(n.branches?.navy?.2:0)+(n.corvette?.12:0)+(D.hasSystem(n,'fleet')?.07:0)+(D.hasSystem(n,'tide')?.06:0);
/* Permanent upgrades belong to a nation, separate from its research kit
   and from supply spent on a single squad. Each path adds one effect per mark. */
D.marks=['Base','Mk I','Mk II','Mk III'];
D.refits={
 ifv:[['Run-flat tires','sp',10],['Slat armor','hp',15,'rt',10],['Smart turret','rt',14,'dm',12]],
 rpg:[['Tandem warheads','dm',10],['Thermal sights','rg',12,'rt',10],['Fire and forget','dm',14,'hp',12]],
 walker:[['Light frame','sp',10],['Sentinel','hp',15,'rg',12],['Vanguard','rt',16,'dm',14]],
 mortar:[['Float kit','hp',10],['Quick tubes','rt',15,'sp',15],['Heavy shell','spl',18,'dm',12]],
 battery:[['Guidance','sh',15],['Horizon','rg',15,'mn',-20],['Salvo','spl',14,'rt',15]],
 patrol:[['Hull','hp',10],['Beacon','spot',15,'rg',10],['Interceptor','sp',20,'dm',15]],
 marine:[['Landing kit','hp',10],['Beachhead','ward',25,'rg',12],['Expedition','sp',22,'dm',15]],
 scout:[['Optics','spot',10],['Horizon','spot',18,'sp',16],['Specter','hp',16,'rg',15]],
 swarm:[['Rotors','sp',10],['Hornet','rt',14,'dm',12],['Cyclone','spl',20,'hp',14]],
 art:[['Fire control','sh',20],['Longbow','rg',15,'mn',-30],['Thunderhead','spl',16,'rt',15]],
 inf:[['Combat vest','hp',10],['Rangers','sp',18,'rg',12],['Line guard','rt',12,'hp',15]],
 arm:[['Stabilizer','dm',8],['Lancer','rg',12,'sh',30],['Bastion','hp',14,'rt',12]],
 def:[['Shield grid','ward',12],['Sentinel','rg',14,'rt',12],['Citadel','hp',16,'ward',20]],
 rec:[['Sensor mast','spot',12],['Pathfinder','sp',20,'spot',22],['Outrider','dm',16,'rg',15]],
 sup:[['Field depot','feed',12],['Relay','feed',15,'repair',30],['Lifeline','sp',20,'hp',18]],
 air:[['Flight control','sp',10],['Kestrel','rg',12,'rt',12],['Osprey','hp',16,'dm',12]],
 med:[['Trauma kit','heal',12],['Sanctuary','heal',15,'care',20],['Rescue','sp',20,'hp',20]],
 ranger:[['Trail boots','sp',10],['Assault vest','hp',14,'dm',12],['Rapid fire','rt',15,'rg',12]],
 pathfinder:[['Optics','spot',12],['Concealment','hp',15,'sp',16],['Long watch','rg',15,'spot',10]],
 seal:[['Dive gear','sp',10],['Triton','spot',18,'rg',12],['Undertow','hp',14,'rt',12]],
 delta:[['Assault kit','hp',9],['Vanguard','sp',16,'dm',14],['Overwatch','rg',14,'rt',10]]
};
D.refits.rifle=D.refits.inf;D.refits.helo=D.refits.air;
D.refitLabels={sh:'shot speed',rg:'range',mn:'minimum range',spl:'blast radius',rt:'fire rate',hp:'health',sp:'speed',dm:'damage',ward:'shield radius',spot:'scan radius',feed:'supply radius',heal:'healing radius',repair:'repairs',care:'healing'};
D.applyRefit=(u,plan)=>{
  const a=D.refits[u.t];
  if(!a||!plan)return u;
  u.markLevel=plan.level;
  const path=a[plan.path];
  for(let i=1;i<=plan.level;i++){
    const [k,v]=i===1?a[0].slice(1):path.slice(i===2?1:3);
    if(!k)continue;
    const f=1+v/100;
    if(k==='hp'){u.hp*=f;u.mx*=f}
    else u[k]=(u[k]??1)*f;
  }
  return u;
};
M.refitOffer=function(n,t){
  if(!Object.hasOwn(D.refits,t))return null;
  const level=(n.refits?.[t]?.level||0)+1;
  if(level>3)return null;
  const cost=Math.max(.1,n.ec.gdp*[0,.0015,.003,.005][level]),months=2*level;
  const reason=this.shortage(n,D.unitOrder(t,level))||(t==='walker'&&!n.nationalAI?'National AI required':n.refitJob?'Workshop busy':n.tech.mil<level-1?'Requires Arms '+(level-1):n.ec.tre<cost?'Insufficient treasury':'');
  return {t,level,cost,months,reason};
};
M.startRefit=function(n,t,path){
  const o=this.refitOffer(n,t);
  if(!o||o.reason||![1,2].includes(path))return false;
  this.issue(n,D.unitOrder(t,o.level));
  n.ec.tre-=o.cost;
  const oq=n.ec.oq??={};oq.rec=(oq.rec||0)+o.cost;
  n.refitJob={t,level:o.level,path,months:o.months,left:o.months};
  return true;
};
M.switchRefit=function(n,t,path){
  const plan=n.refits?.[t];
  if(!plan||plan.level<2||![1,2].includes(path)||n.refitJob?.t===t)return false;
  plan.path=path;return true;
};
M.workshop=function(n){
  const j=n.refitJob;
  if(j&&--j.left<=0){
    (n.refits??={})[j.t]={level:j.level,path:j.path};
    delete n.refitJob;
    if(this.isMe(n.i))this.emit('tech',{k:'mil',nm:D.UNIT[j.t].n+' '+D.marks[j.level]+' in service'});
  }
  if(this.isMe(n.i)||n.refitJob||this.S.mo%6!==n.i%6||n.ec.tre<n.ec.gdp*.023)return;
  const have=new Set(this.S.armies.filter(a=>a.n===n.i).flatMap(a=>a.u.map(u=>u.t)));
  const opts=[...have].filter(t=>{const o=this.refitOffer(n,t);return o&&!o.reason});
  const hash=D.hash(this.S.seed+'refit'+n.i+this.S.mo);
  if(opts.length)this.startRefit(n,opts[hash%opts.length],1+(hash%2));
};
D.unitBonus=(n,t)=>(n.program?.kit.some(k=>D.systems[k].host===t)?1.045:1)*(1+.045*(n.refits?.[t]?.level||0));
})(globalThis.D);
