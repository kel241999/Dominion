/* Orbital fleet controls and a schematic replay of the saved rounds. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,types=D.orbitTypes;
const paths={
 drone:'M-14 0 -6 -3 -10 -11 0 -7 14 0 0 7 -10 11 -6 3Z',
 bot:'M-11 -11H-6V-5H6V-11H11V11H6V5H-6V11H-11Z',
 craft:'M-16 -4 -8 -4 -12 -13 6 -6 18 0 6 6 -12 13 -8 4 -16 4Z',
 war:'M-15 -6H-6V-2H6V-6H15V6H6V2H-6V6H-15Z',
 surv:'M-15 -6H-6V-2H6V-6H15V6H6V2H-6V6H-15Z'
};
const icon=k=>'<path fill="currentColor" stroke="#d9faff" stroke-width=".7" d="'+paths[k]+'"/><path fill="#163958" d="M-4 0 0 -3 6 0 0 3Z"/>';
const goals={fleet:'Engage fleet',surv:'Attack surveillance satellite',war:'Attack warfare satellite'};
const button=(key,text,off=false)=>'<button class="btn" data-a="'+key+'" '+(off?'disabled':'')+'>'+text+'</button>';
function fleetCount(n){return Object.values(n?.space?.fleet||{}).reduce((v,k)=>v+k,0)}
function replay(r){
 const ships=r.start.map((f,i)=>{
  const rows=Object.keys(types).flatMap(k=>Array(f[k]).fill(k));
  if(i&&r.goal!=='fleet')rows.push(r.goal);
  return rows.map((k,j)=>({k,x:i?274-32*(j%2):46+32*(j%2),y:75+(j-(rows.length-1)/2)*Math.min(33,116/rows.length)}))
 });
 const still=D.display.reduced,lines=[];
 function fire(i,k,turn){
  const t=ships[i].find(v=>v.k===k&&!v.hit),from=ships[1-i].find(v=>v.hit==null||v.hit===turn);
  if(!t||!from)return;
  t.hit=turn;
  const path='M'+from.x+' '+from.y+'L'+t.x+' '+t.y;
  lines.push('<path d="'+path+'" stroke="'+(i?'#7ff1ec':'#ffb594')+'" stroke-width="1.7" stroke-dasharray="6 3" opacity=".2">'+
   (still?'':'<animate attributeName="opacity" values="0;.94;0" begin="'+turn+'s" dur=".55s" fill="freeze"/>')+'</path>')
 }
 r.rounds.forEach((pair,j)=>pair.forEach((k,i)=>{if(k)fire(i,k,j+1)}));
 if(r.sat)fire(1,r.sat,r.rounds.length+1);
 let svg='<svg class="orbitReplay" viewBox="0 0 320 150" role="img" aria-label="Orbital encounter. Attacker on the left and defender on the right."><defs><radialGradient id="earthArc" cx=".5" cy=".5" r=".5"><stop offset=".89" stop-color="#0b2444"/><stop offset=".98" stop-color="#2679b2"/><stop offset="1" stop-color="#aff6ff"/></radialGradient></defs><circle cx="160" cy="432" r="340" fill="url(#earthArc)"/>';
 for(let i=0;i<66;i++)svg+='<circle cx="'+(i*71%320)+'" cy="'+(i*i*13%87)+'" r="'+(.3+i%3*.23)+'" fill="#c8ecff" opacity=".65"/>';
 svg+=lines.join('');
 ships.forEach((row,i)=>row.forEach(v=>{
  const hit=v.hit!=null;
  svg+='<g transform="translate('+v.x+' '+v.y+') scale('+(i?'-.74':'.74')+' .74)" color="'+(i?'#fa9174':'#65e9df')+'"><g opacity="'+(still&&hit?.21:1)+'">'+icon(v.k)+
   (!still&&hit?'<animate attributeName="opacity" values="1;.15" dur=".4s" begin="'+(v.hit+.2)+'s" fill="freeze"/>':'')+'</g>'+
   (hit?'<path stroke="#ffc793" stroke-width="2.8" d="M-8 -8L8 8M8 -8L-8 8" opacity="'+Number(still)+'">'+(still?'':'<set attributeName="opacity" to="1" begin="'+(v.hit+.25)+'s" fill="freeze"/>')+'</path>':'')+'</g>'
 }));
 return svg+'</svg>'
}
function report(s,r){
 const a=E(s.n(r.a).name),b=E(s.n(r.b).name);
 const lost=k=>k?types[k].name:'No loss';
 return {t:r.success?'Attack succeeded':'Attack repelled',s:s.date(r.day)+' · '+goals[r.goal],
  b:'<section class="orbitFleet"><div class="orbitSides"><b>'+a+'</b><b>'+b+'</b></div>'+replay(r)+
   '<div class="orbitSides"><span>Lost '+r.loss[0]+'</span><span>Lost '+r.loss[1]+'</span></div>'+
   (r.goal==='fleet'?'':'<p>'+(r.sat?b+' lost a '+(r.sat==='war'?'warfare satellite. Ground support is weaker.':'surveillance satellite. Intelligence coverage is reduced.'):'The satellite survived.')+'</p>')+
   r.rounds.map(([x,y],i)=>'<small>ROUND '+(i+1)+'</small><div class="orbitSides"><span>'+lost(x)+'</span><span>'+lost(y)+'</span></div>').join('')+'</section>',
  f:button('orbitFleet','Back to orbital fleet')}
}
function command(){
 const s=U.sim,n=s.me;if(!n)return;
 const sp=n.space||{},f=sp.fleet||{},yard=sp.yard,stock=n.hz.stock;
 const rivals=s.live().filter(b=>b!==n&&s.war(n.i,b.i)&&!s.war(n.i,b.i).civil);
 const status=!n.branches?.space?'Establish Space Force first':!n.nationalAI?'National AI offline · launches and defense suspended':
  sp.ready>s.S.day?'Next attack '+s.date(sp.ready):fleetCount(n)?'Fleet ready · defending automatically':'Build a unit to defend your satellites';
 const build=Object.entries(types).map(([k,t])=>{
  const why=s.orbitBuildLock(n,k);
  return '<div class="orbitUnit"><svg viewBox="-20 -16 40 32" aria-hidden="true">'+icon(k)+'</svg><div><b>'+t.name+' · '+(f[k]||0)+'/'+t.max+'</b><p>'+t.role+'</p><small>'+t.days+' days · '+t.chips+' chips · '+t.metal+' metal · $'+t.run+'B/mo</small></div>'+
    (!yard?button('orbitBuild:'+k,why||'Build · $'+t.cost+'B',!!why):'')+'</div>'
 }).join('');
 const orders=rivals.map(b=>{
  const known=s.sure(n.i,b.i)>=70;
  const lock=s.orbitFightLock(n,b,'fleet');
  const options=lock&&lock!=='No target in orbit'?'<small>'+lock+'</small>':Object.entries(goals).map(([k,label])=>{
   const why=s.orbitFightLock(n,b,k);
   if(why==='No target in orbit'&&known)return '';
   return button('orbitReview:'+b.i+':'+k,label)
  }).join('');
  return '<div class="console"><b>'+E(b.name)+'</b><p>'+(known?fleetCount(b)+' fleet units · '+(b.space?.war||0)+' warfare · '+(b.space?.surv||0)+' surveillance':'Strength unknown · intelligence below 70')+'</p>'+
   (options||'<small>No targets in orbit</small>')+'</div>'
 }).join('');
 return {t:'Orbital fleet',s:E(n.name)+' · '+s.date(),b:'<section class="orbitFleet"><b>'+status+'</b>'+
  (yard?'<p>'+types[yard.k].name+' · '+(yard.due>s.S.day?'Launch '+s.date(yard.due):'Awaiting connection')+'</p>':'')+
  '<p>'+stock.chips+' chips · '+stock.metal+' metal · $'+D.money(n.ec.tre)+' available</p>'+
  (!n.branches?.space?button('tab:mil:space','Open Space Force'):!n.nationalAI?button('tab:mil:command','Open National AI'):build)+
  '<h3>Combat orders</h3>'+(orders||'<p>Only countries at war with you can be engaged. Your fleet guards your satellites in peacetime.</p>')+
  '<h3>Recent encounters</h3>'+((sp.encounters||[]).map((r,i)=>button('orbitReport:'+i,s.date(r.day)+' · '+E(s.n(r.a===n.i?r.b:r.a).name)+' →')).join('')||'<p>No encounters recorded.</p>')+'</section>'}
}
const space=U.PN.mil_space;
U.PN.mil_space=()=>{
 const s=U.sim,n=s.me;if(!n||!U.mine())return space();
 return '<section class="ops orbitFleet">'+button('orbitFleet','Orbital fleet · '+fleetCount(n)+' units →')+
  '<small>Drones, guard bots and combat spacecraft</small>'+'</section>'+space()
};
A.orbitFleet=()=>{if(U.sim.me)U.open(command)};
A.orbitBuild=k=>{
 const s=U.sim;if(!s.me||!s.buildOrbiter(s.me,k))return U.toast('Order unavailable');
 U.hud();U.panel();U.autosave(1);U.reSheet();U.toast('Construction started')
};
A.orbitReport=i=>{
 const s=U.sim,r=s.me?.space?.encounters?.[+i];if(r)U.open(()=>report(s,r))
};
A.orbitReview=([id,k])=>{
 const s=U.sim,b=s.n(+id),why=s.orbitFightLock(s.me,b,k);
 if(why)return U.toast(why);
 U.open(()=>({t:goals[k],s:E(b.name),b:'<p>Your fleet fights up to three rounds. Units and satellites can be permanently lost. Surviving guard bots protect satellites. Your fleet can attack again in 30 days.</p>',
  f:button('orbitFleet','Cancel')+button('orbitFight:'+id+':'+k,'Engage')}))
};
A.orbitFight=([id,k])=>{
 const s=U.sim,r=s.fightOrbit(s.me,s.n(+id),k);
 if(!r){A.orbitFleet();return U.toast('Order no longer available')}
 U.hud();U.panel();U.autosave(1);U.open(()=>report(s,r))
};
})(globalThis.D);
