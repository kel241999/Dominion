/* ==== districts.js ==== Live atlas details and elected delegations. */
(function(D){
'use strict';
const U=D.ui,E=U.esc,M=D.Sim.prototype,C=D.clamp;
const sites=['Heritage museum','National park','Resort district','World expo center'];
const names={air:'Airfield',port:'Naval yard',radar:'Radar',silo:'Missile site',oil:'Oil & gas',solar:'Solar farm',wind:'Wind farm'};
const project=(n,id)=>n.queue?.find(q=>q.r===id&&!q.dead);
const local=(S,x)=>S.foundry?.lands?.find(q=>q.r===x.id);
const assets=(s,x)=>D.assets(s.S,s.G,s)[x.id]||[];
const features=(s,x,n)=>[...assets(s,x).map(k=>names[k]),...D.sites(x).map(b=>D.siteName(x,b)),
 local(s.S,x)&&'Chip foundry',...(n.cap===x.id?sites.filter((_,i)=>n.tour?.built&(1<<i)):[])].filter(Boolean);
const fieldKeys=['fac','farm','nrg','mine','fort','inf'];
const kind=x=>x.dev>.45?'Reconstruction':x.pop>=6?'Metropolis':x.fac>=1.8?'Industrial city':x.farm>1.5?'Farm belt':x.mine>1?'Mining town':x.nrg>1.5?'Energy hub':'Regional center';
const level=(x,k)=>k!=="farm"&&x[k]<.4?0:Math.min(k==='farm'?4:3,Math.ceil(Math.max(0,x[k]||0)*(k==='fac'?1.6:1.15)));
D.districtKey=(S,x,cap)=>{
 const n=S.N[x.owner],q=project(n,x.id);
 return [x.owner,x.ctrl,cap&&n.tour?.built,local(S,x)?.lv,q?.k,q&&Math.ceil(q.left/q.tot*4),...fieldKeys.map(k=>Math.round((x[k]||0)*10)),x.fallout>S.day].join('.');
};
// Near detail only. Lots sit on the local terrain. Leave the center free
// for the landmark, temple, and the older residential mesh.
D.districtMesh=function(c,x,t,S,cap){
 const m=new D.Mesh(c),n=S.N[x.owner],q=project(n,x.id);
 const intact=C(1-Math.floor(x.dev*10)/10,.17,1),lost=x.ctrl!==x.owner;
 const paint=parseInt(S.N[x.ctrl].col.slice(1),16),white=0xeae6ce,steel=0x576577;
 const plot=[];
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
  if(Math.max(Math.abs(i),Math.abs(j))!==4)continue;
  const X=c.x+4.43*i,Y=c.y+4.38*j;
  if(![-2,2].every(a=>[-2,2].every(b=>D.inPoly(c.poly,X+a,Y+b))))continue;
  if(t.lake&&Math.hypot(X-t.lake.x,Y-t.lake.y)<Math.max(t.lake.rx,t.lake.ry)+2)continue;
  const Z=Math.max(0,t.land.height?.(X,Y)||0);
  plot.push([X,Y,Z,D.hash(c.id+'lot'+i+','+j)])
 }
 plot.sort((a,b)=>a[3]-b[3]);
 const tasks=['hall',...(q?['build']:[]),...(local(S,x)?['fab']:[]),...(cap?['court',...sites.map((_,i)=>n.tour?.built&(1<<i)?'visit'+i:'').filter(Boolean)]:[])];
 for(let i=0;i<4;i++)for(const k of ['farm','nrg','mine','fac','fort'])if(level(x,k)>i)tasks.push(k);
 const wealth=C(Math.ceil(x.inf)+Math.ceil(x.pop*.64),1,D.display.quality==='Low'?4:12);
 for(let j=0;j<wealth;j++)tasks.push(j%3?'flat':'park');
 // Raised medians, arterial streets and cross streets at right angles.
 for(let i=-2;i<=2;i++)for(const dir of [-1,1]){
  const side=dir*(2.22+Math.abs(i)*4.4),w=x.inf>=3?.44:.27;
  if(i<0)continue;
  for(const cross of [0,1]){
   const X=c.x+(cross?side:0),Y=c.y+(cross?0:side);
   if(![-14,14].every(d=>D.inPoly(c.poly,X+(cross?0:d),Y+(cross?d:0))))continue;
   m.box(X,Y,.012,cross?w:14,cross?14:w,.052,steel,x.inf>1?0x435059:0x94795c);
   if(i===0&&x.inf>=2)m.box(X,Y,.065,cross?.055:13.9,cross?13.9:.055,.025,white,0xf3cf71);
  }
 }
 for(let i=0;i<Math.min(plot.length,tasks.length);i++){
  const [X,Y,Z,seed]=plot[i],k=tasks[i];
  const box=(a,b,z,w,d,h,col,roof=col,taper=1)=>m.box(X+a,Y+b,Z+.17+z,w,d,h,col,roof,taper);
  const circle=(a,b,z,r,h,col)=>m.round(X+a,Y+b,Z+.17+z,[[r,0],[r,h]],col,8);
  m.box(X,Y,Z-1,2.13,2.1,1.17,steel,k==='farm'||k==='park'||k==='visit1'?0x66804b:0x9b9b8b);
  if(k==='hall'||k==='court'){
   const h=k==='hall'?2.1:1.5;
   box(0,0,0,1.85,1.38,h,0xc6b898,white);
   for(let j=-2;j<=2;j++)box(j*.68,1.53,0,.12,.14,h,white);
   box(0,0,h,2,1.8,.32,white,k==='hall'?paint:0x8ba6ae);
   if(k==='hall')m.round(X,Y,Z+h+.49,[[1,0],[1,.53],[.68,1.2],[.13,1.6]],0x76b0ac,12);
   box(0,0,h+.35,.07,.07,2.62,steel);box(.65,0,h+2.3,.64,.06,.66,paint);
  }else if(k==='build'){
   box(0,0,0,1.6,1.55,.6+2*(1-q.left/q.tot),steel,0xc9b9a6);
   box(-1.6,-1.5,0,.16,.16,5.8,0xf7ae20);box(0,-1.5,5.38,2.35,.21,.32,0xffb52e);box(1.73,-1.5,3,.04,.04,2.4,steel);
  }else if(k==='farm'){
   for(let a=-2;a<=2;a++)box(a*.78,0,0,.33,1.98,.105,seed%2?0xd3b35c:0x96b753);
   box(-1,-1,0,.72,.46,1.02,white,0xa33c2b);
  }else if(k==='nrg'){
   for(let a of [-.97,.97])m.round(X+a,Y,Z+.17,[[.88,0],[.54,2*intact],[.7,3*intact]],0xb4bcc3,8);
   box(0,1.36,0,1.8,.44,.95,steel,0xd6a144);
  }else if(k==='mine'){
   for(let a=0;a<4;a++)box(0,0,a*.38,2-a*.43,1.85-a*.39,.4,0x72442a,a%2?0x926342:0xbc8965);
  }else if(k==='fac'||k==='fab'){
   box(0,.22,0,1.88,1.39,2*intact,steel,k==='fab'?0x57d2cd:0xacbcc6);
   for(let a of [-1,0,1])box(a,-.2,2*intact,.32,.8,.24,0x263848);
   if(k==='fac')for(let a of [-1,1])circle(a,-1.48,0,.29,4*intact,0xb4573e);
  }else if(k==='fort'){
   box(0,0,0,1.91,1.88,1.13,0x465a43,0x73816a);circle(0,0,1.12,1.05,1,0x34443e);box(0,1,1.86,.16,1.23,.22,steel);
  }else if(k==='park'||k==='visit1'){
   for(let a of [-1,1])for(let b of [-1,1])m.round(X+a,Y+b,Z+.2,[[.78,.2],[.1,2]],0x235943,5);
  }else if(k==='visit3'||k==='visit0'){
   m.round(X,Y,Z+.2,[[2,0],[2,1.4],[1,2.5],[.2,2.8]],k==='visit3'?0x79cccc:0xd0a55c,12);
  }else{
   const h=(2+seed%5+(k==='visit2'?4:0))*intact;
   box(0,0,0,1.53,1.49,h,lost?0x938582:0x59859b,white);
   for(let a=1;a<h;a+=1.5)box(0,0,a,1.57,1.54,.13,0xaccddd);
   m.shadow(X,Y,1.55,1.55,h)
  }
 }
 return m.finish()
};
D.cityLabel=(m,x,label,X,Y,dy)=>{
 if(m.c.z<2.22||!D.ui.live)return;
 const n=m.S.N[x.owner],q=project(n,x.id);
 if(m.lens==='pol'&&n.gov==='pres'&&m.sim){
  if(!n.sh?.house?.[x.id])m.sim.statehouse(n);
  if(!n.sen)m.sim.senate(n)
 }
 const H=n.gov==='pres'&&n.sh?.house?.[x.id];
 if(m.lens==='pol'&&H){
  const names=n.sen?.list.filter(j=>j.r===x.id).map(j=>j.nm.split(' ').at(-1));
  if(names?.length)label('Sen. '+names.join(' · '),X,Y+dy+18,13,'#9edbff');
  label('Rep. '+H.nm.split(' ').at(-1)+' · '+H.seats,X,Y+dy+34,13,'#ffd584');
 }else if(m.lens==='infra'||m.c.z>3.6){
  const building=q&&D.BUILD[q.k];
  label(x.pop.toFixed(1)+'M  ·  '+(building?building.n+' '+Math.ceil(q.left)+' mo':kind(x)),X,Y+dy+18,13,'#e7fdde');
 }
};
// Preserve the elected chamber's exact party totals. First seat existing
// delegation chairs, then place the other seats using local political lean.
M.districts=function(n){
 const H=this.statehouse(n);if(!H)return {};
 const states=this.states(n),left=n.parties.map(p=>p.seats),result={},used=new Set();
 for(const h of [...Object.values(H.house),...Object.values(H.gov),...(n.sen?.list||[])])used.add(h.nm);
 const pick=(st,d)=>{
  let best=-Infinity,win=-1;
  for(const p of n.parties)if(left[p.i]>0){
   const score=Math.log(left[p.i])+.95*D.wing(p)*st.lean+(D.hash(this.S.seed+'seat/'+st.r+'/'+d+'/'+p.i)%1000)*.0018;
   if(score>best){win=p.i;best=score}
  }
  return win
 };
 for(const st of states){
  const lead=H.house[st.r],p=n.parties.find(p=>p.id===lead.w);
  const a=result[st.r]=[];
  if(p&&left[p.i]>0){left[p.i]--;a.push({...lead,p:p.i,chair:true})}
 }
 for(const st of states){
  const a=result[st.r];
  while(a.length<st.h){
   const p=pick(st,a.length);if(p<0)break;
   left[p]--;
   const rng=new D.Rng([this.S.seed,n.i,'rep',n.tid,st.r,a.length,p].join('/'));
   let nm,j=0;do nm=rng.pick(D.FIRST)+' '+rng.pick(D.LAST);while(used.has(nm)&&++j<50);
   if(used.has(nm))nm+=' '+st.r+'-'+(a.length+1);
   used.add(nm);a.push({nm,p,k:rng.pick(Object.keys(D.TRAIT)),r:st.r})
  }
 }
 return result
};
const button=(a,l)=>'<button class="btn" data-a="'+a+'">'+l+'</button>';
const line=(n,x,role,info,action)=>{
 const p=n.parties[x.p]||n.parties.find(p=>p.id===x.w),tag=action?'button':'div';
 return '<'+tag+' class="li" '+(action?'data-a="'+action+'"':'')+'><div class="face s">'+D.face(x.nm,p?.c||n.col,false)+'</div><div class="g"><b>'+E(x.nm)+'</b><span>'+role+' · '+E(p?D.short(p):'Independent')+'</span><span>'+E(D.TRAIT[x.k]?.n||'')+(info?' · '+E(info):'')+'</span></div></'+tag+'>'
};
const person=(n,h)=>h.pact?.until>U.sim.S.day?'Pact with '+D.wingOf(h.pact.w):'';
function delegation(s,n,x){
 const sen=s.senate(n),house=s.statehouse(n),mine=n.i===s.S.me?.n;
 if(!sen&&!house)return '';
 const g=house?.gov[x.id],h=house?.house[x.id],L=sen?.list.filter(j=>j.r===x.id)||[];
 const who=L.map(j=>line(n,j,'Senator','Election '+s.year(sen.next+720*((j.c-sen.cls+3)%3)),'stateSenator:'+j.r+':'+j.id)).join('');
 const defy=g&&house.defy?.ids.includes(g.r)&&house.defy.until>s.S.day;
 return '<h3>'+(h?'State delegation':'Senate')+' · '+E(x.nm)+'</h3><div class="card">'+
 (g?line(n,g,'Governor',defy?'Defying federal law':person(n,g)):'')+who+
 (h?line(n,h,'House leader · '+h.seats+' seats',person(n,h)):'')+'</div><div class="paths">'+
 (h?button('rollState:'+x.id,'All representatives'):'')+(mine?button('stateCongress:'+x.id,'Congress'):'')+'</div>'
}
U.ACT.rollState=id=>U.open(()=>{
 const s=U.sim,x=s.S.R[+id],n=s.n(x.owner),L=s.districts(n)[x.id]||[];
 return {t:E(x.nm),s:'House of Representatives · '+L.length+' districts',b:'<p class="say">Seats reflect state population and national party totals. The delegation leader negotiates for this state. District members vote through their parties.</p><div class="card">'+L.map((j,i)=>line(n,j,'District '+(i+1),j.chair?'Delegation leader':'')).join('')+'</div>',f:button('stateCard:'+x.id,'State overview')}
});
U.ACT.stateSenator=([id,sen])=>{U.vn=U.sim.S.R[+id].owner;U.ACT.senator(+sen)};
U.ACT.stateCongress=id=>{U.vn=U.sim.S.R[+id].owner;U.go('gov','senate')};
U.ACT.stateCard=id=>U.region(+id);
U.ACT.stateMap=id=>{U.shut();U.go('world');U.ACT.inspect3d(+id)};
U.cityBrief=(s,n,x)=>{
 const L=features(s,x,n),q=project(n,x.id);
 return '<section class="ops"><div class="signal">'+kind(x).toUpperCase()+' · '+x.pop.toFixed(1)+'M</div>'+
 (L.length?'<p>'+L.map(E).join(' · ')+'</p>':'')+
 (q?'<p class="gold">'+E(D.BUILD[q.k]?.n||q.k)+' · '+Math.ceil(q.left)+' months remaining'+(x.dev>.5?' · paused by damage':'')+'</p>':'')+
 '<details><summary>Local economy · '+Math.round(x.dev*100)+'% damage</summary>'+
 fieldKeys.map(k=>'<div class="accountRow"><span>'+D.BUILD[k].n+'</span><b>'+Number(x[k]||0).toFixed(1)+'</b></div>').join('')+'</details>'+
 delegation(s,n,x)+'</section>'
};
const chamber=U.PN.gov_senate;
U.PN.gov_senate=function(){
 const s=U.sim,n=s.n(U.vn),page=chamber.apply(this,arguments);
 if(n.gov!=='pres')return page;
 const H=s.statehouse(n);if(!H)return page;
 return '<details class="card ops"><summary>Delegations by state · '+Object.keys(H.house).length+'</summary>'+
 Object.values(H.house).sort((a,b)=>b.seats-a.seats).map(h=>'<button class="li" data-a="stateCard:'+h.r+'"><div class="g"><b>'+E(s.S.R[h.r].nm)+'</b><span>'+E(h.nm)+' · '+h.seats+' House seats</span></div></button>').join('')+'</details>'+page
};
})(globalThis.D);
