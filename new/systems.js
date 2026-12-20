/* ==== systems.js ==== Fictional equipment attached to existing formation cards.
   Field effects use the game's abstract supply, morale and combat ratings. */
(function(D){
'use strict';
const catalog=D.systems={};
function system(id,name,field,level,cost,host,symbol,role,apply){
  catalog[id]={id,name,field,level,cost,host,symbol,role,apply};
}
system('suit','Network infantry','link',1,3,'inf','◇','Better on guard, slower on the move',u=>{u.dig=.77;u.sp*=.97});
system('mech','Mechanized section','auto',1,5,'inf','▰','Faster advance, less endurance',u=>{u.sp*=1.22;u.mx*=.95;u.hp*=.95});
system('mbt','Heavy armor','mat',1,6,'arm','⬢','More endurance, slower advance',u=>{u.mx*=1.13;u.hp*=1.13;u.sp*=.92});
system('rover','Ground automata','robot',1,4,'rec','▣','More staying power, narrower scan',u=>{u.mx*=1.18;u.hp*=1.18;u.spot*=.94});
system('eye','Recon drones','space',1,4,'rec','◎','Wider scouting, lighter attacks',u=>{u.spot*=1.38;u.dm*=.94});
system('wing','Combat drones','robot',2,6,'air','✣','Faster attacks, fragile hulls',u=>{u.rt*=1.18;u.mx*=.9;u.hp*=.9});
system('flock','Autonomous flight','ai',2,8,'air','⁙','Extra power while connected, vulnerable to disruption',u=>{u.dm*=1.16});
system('veil','Stealth flight','aero',2,9,'air','◢','Faster airborne movement, shorter reach',u=>{u.sp*=1.28;u.rg*=.95});
system('hawk','Attack rotorcraft','aero',1,6,'air','✚','Air control at the expense of ground power',u=>{u.vs=u.vs.slice();u.vs[3]*=1.4;u.vs[0]*=.94});
system('lift','Transport rotorcraft','auto',2,7,'sup','✜','Mobile resupply, lower durability',u=>{u.sp*=1.32;u.feed*=1.14;u.mx*=.92;u.hp*=.92});
system('ew','Signal disruption','link',2,7,'sup','≋','Jams drone scans and cuts drone fire rate by 45%. Smaller supply area',u=>{u.feed*=.94});
system('dome','Air screen','link',1,5,'def','⌒','Occasional strike interception, slower attacks',u=>{u.rt*=.97});
system('arc','Hypersonic flight','mat',2,10,'art','➤','Faster projectiles with smaller impact area',u=>{u.sh*=1.6;u.spl*=.93});
system('beam','Energy screen','energy',2,9,'def','✳','Intercepts more often, smaller protection area',u=>{u.ward*=.94});
system('fleet','Ocean fleet','energy',1,7,'sea','⚓','Stronger in naval contests only');
system('tide','Autonomous flotilla','auto',2,8,'sea','⛵','Adds maritime strength, needs a fleet');
system('orbit','Orbital intelligence','space',2,9,'intel','◉','Improves estimates, no direct combat effect');
system('net','Cyber command','cyber',1,5,'intel','⌘','Limits rival supply gains. Unlocks cyberattacks and adds 10 points to success odds');
system('guard','Resilient network','cyber',2,6,'intel','⬡','Resists disruption and reduces cyberattack success by up to 15 points');
system('plan','Predictive logistics','ai',1,5,'intel','∑','Improves supply income, vulnerable to cyber pressure');
// Air support and AI packages attach to existing formations, with a separate branch defense slot.
for(const [id,label,host,field,role,apply] of [
 ['kestrel','Kestrel escort flight','arm','aero','Armor gets +25% damage against aircraft',u=>{u.vs=u.vs.slice();u.vs[3]*=1.25}],
 ['relay','Relay AI sights','ifv','ai','Carrier fire rate +18%',u=>u.rt*=1.18],
 ['petrel','Petrel air support','mortar','aero','Marine mortar reach +15%',u=>u.rg*=1.15],
 ['shoal','Shoal AI drones','marine','ai','Marine damage +16%',u=>u.dm*=1.16],
 ['comet','Comet fighter escort','air','aero','Gunship anti-air damage +55%',u=>{u.vs=u.vs.slice();u.vs[3]*=1.55}],
 ['prism','Prism AI wingmen','swarm','ai','Swarm fire rate +20%',u=>u.rt*=1.2]
]){
 system(id,label,field,1,6,host,'✦',role,apply);catalog[id].branch=D.service(host);
}
for(const [branch,title] of Object.entries(D.services)){
 const id='aa_'+branch;
 system(id,title+' air defense','link',1,4,id,'⌒','Intercepts incoming fire and boosts damage against aircraft. Stacks with formation gear.',u=>{
  u.vs=u.vs.slice();u.vs[3]=Math.max(1,u.vs[3]*1.45);
 });
 Object.assign(catalog[id],{aa:true,branch});
}
const has=(b,s,id)=>b.c.sides[s].kit?.includes(id);
D.equip=(b,u)=>{
  const side=b.c.sides[u.s],gear=side.alliedGear?.[u.u]||side,kit=gear.kit||[];
  u.modules=kit.filter(id=>catalog[id]?.host===u.t||id==='aa_'+D.service(u.t));
  for(const id of u.modules)catalog[id].apply(u);
  D.applyRefit(u,gear.refits?.[u.t]);
};
D.fieldInit=b=>{
  b.stats=[0,1].map(s=>{
    const a=b.c.sides[s],reliable=D.clamp((a.ready??1)*.65+(a.logistics??1)*.35,.6,1.08);
    const connected=!has(b,1-s,'net')||has(b,s,'guard');
    const supply=(1+(reliable-1)*.16+(has(b,s,'plan')&&connected?.055:0)-(connected?0:.035));
    const cargo=a.sea?.cargo??1;
    b.inc[s]*=supply*cargo;
    b.supply[s]=Math.round(b.supply[s]*(1+(cargo-1)*.55));
    return {supply:supply*cargo,reliable,air:0,intercepts:0,loss:0,saved:0,recon:0,offline:0};
  });
};
D.fieldTick=b=>{
  const air=[0,0],noise=[false,false];
  for(const u of b.units)if(u.hp>0&&!(u.offline>b.t)){
    if(u.k==='air')air[u.s]+=u.hp/u.mx;
    if(u.modules.includes('ew'))noise[1-u.s]=true;
  }
  for(const s of [0,1]){
    const f=b.stats[s],ahead=air[s]>air[1-s],jam=noise[s]&&!has(b,s,'guard');
    if(ahead)f.air++;
    if(jam)f.offline++;
    f.control=ahead;f.jam=jam;
  }
};
D.jammedDrone=(b,u)=> (D.drones.includes(u.t)||u.t==='walker')&&!u.secure&&!!b.stats[u.s].jam;
D.fieldRate=(b,u)=>{
  const f=b.stats[u.s];
  if(D.jammedDrone(b,u))return .55;
  if(!b.c.sides[u.s].kit)return 1;
  return (1+(f.reliable-1)*.12+(f.control&&u.k==='air'?.045:0))*
    (f.jam&&u.modules.some(k=>['wing','rover','flock','eye','prism','shoal','relay'].includes(k))?.83:1);
};
D.screen=(b,p)=>{
  if(!p.bomb&&!p.arc)return false;
  const s=1-p.s,f=b.stats[s];
  if((f.next||0)>b.t)return false;
  const u=b.units.find(v=>v.s===s&&v.hp>0&&!(v.offline>b.t)&&v.modules.some(k=>k==='dome'||k==='beam'||catalog[k]?.aa));
  if(!u)return false;
  const laser=u.modules.includes('beam');
  f.next=b.t+(laser?12:21);f.intercepts++;
  b.emit('screen',{x:u.x,y:u.y,tx:p.tx,ty:p.ty,laser});return true;
};
D.fieldReport=b=>{
  const report=[D.TERR[b.c.terr]?.n||'Open ground',D.SKY[b.sky].n];
  const f=b.stats[0],e=b.stats[1],pair=(k,m=1)=>[f,e].map(x=>Math.round(x[k]*m)).join(' / ');
  report.push('Your side / opposition','Supply rate '+pair('supply',100)+'% · reliability '+pair('reliable',100)+'%',
    'Damage prevented by cover and support '+pair('saved'),'Damage from scouting bonuses '+pair('recon'));
  for(const a of b.c.sides)if(a.sea)report.push(a.name+' · '+D.convoyText(a.sea));
  if(f.air+e.air)report.push('Air control in seconds '+pair('air',.5));
  if(f.offline+e.offline)report.push('Signal disruption in seconds '+pair('offline',.5));
  if(f.intercepts+e.intercepts)report.push('Interceptions '+pair('intercepts'));
  const strikes=Object.entries(f.weapons||{}).map(([id,count])=>D.ARSENAL[id].n+' × '+count);
  if(strikes.length)report.push('Your strikes · '+strikes.join(' · '));
  if(b.mor)report.push('Final morale '+b.mor.map(Math.round).join(' / '));
  const lead=f.saved>e.saved?'Your side':'The opposition';
  if(Math.abs(f.saved-e.saved)>10)report.push(lead+' absorbed more damage through protection.');
  if(D.SKY[b.sky].s)report.push(D.SKY[b.sky].s);
  return report;
};
})(globalThis.D);
