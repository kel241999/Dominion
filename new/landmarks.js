/* Civic and religious landmarks belong to regions. Never consume the campaign RNG. */
(function(D){
'use strict';
const M=D.Sim.prototype;
const halls=['Assembly Dome','Union Towers','High Council Hall','Civic Spire',
  'Palace of Unity','Senate House','National Forum','Crown Terrace','Beacon Hall','Unity Arch','Star Pavilion','Silver Keep','Harbor Exchange','Sky Court',
  'Lantern House','Twin Pillars','River Parliament','Summit Hall','Compass Rotunda','Granite Steps'];
const faiths=['Temple of Dawn','Star Basilica','Shrine of Rivers','Sanctuary of Light'];
const losses={
  seat:[[0,0,0],[24,12,12],[48,25,24]],
  temple:[[0,0,0],[12,6,6],[24,12,12]]
};
const make=(kind,style)=>({kind,style,level:0,left:0});
D.siteName=(x,b)=>x.nm+' '+(b.kind==='seat'?halls:faiths)[b.style];
D.siteState=b=>['Intact','Damaged','Destroyed'][b.level];
D.siteLoss=b=>losses[b.kind][b.level];
D.sites=x=>[x.seat,x.temple].filter(Boolean);
M.placeSites=function(n){
  if(!n.alive)return;
  const cap=this.S.R[n.cap],regions=this.own(n.i);
  if(!cap||cap.owner!==n.i)return;
  cap.seat??=make('seat',(D.hash(this.S.seed)+n.i)%(this.S.N.length>14?halls.length:14));
  // After a transfer retain existing houses of worship. Seed new ones only
  // when a nation has none, keeping the largest cities outside the capital first.
  if(regions.some(x=>x.temple))return;
  const count=1+D.hash(this.S.seed+'faith'+n.i)%3;
  const cities=regions.filter(x=>x!==cap).sort((a,b)=>b.pop-a.pop);
  for(const x of (cities.length?cities:[cap]).slice(0,count)){
    x.temple=make('temple',D.hash(this.S.seed+'shrine'+x.id)%faiths.length);
  }
};
M.landmarkPenalty=function(n){
  let loss=0;
  for(const x of this.own(n.i))for(const b of D.sites(x)){
    if(b.level&&b.blame===n.i){
      const [,points,months]=D.siteLoss(b);
      loss+=points*b.left/months;
    }
  }
  return loss;
};
M.hitSites=function(x,ruin=false){
  const n=this.n(x.owner),reports=[];
  for(const b of D.sites(x)){
    if(b.level===2)continue;
    const [oldP,oldA,duration]=D.siteLoss(b),same=b.blame===n.i;
    const prior=same?oldA*b.left/duration:0;
    b.level=ruin?2:b.level+1;
    b.blame=n.i;b.funded=false;
    const [pride,approval,months]=D.siteLoss(b);
    b.left=months;
    const before=n.appr,p=n.pride;
    n.pride=D.clamp(p-pride+(same?oldP:0),-80,80);
    n.appr=Math.max(0,before-approval+prior);
    const title=D.siteName(x,b)+' '+D.siteState(b).toLowerCase();
    const effect=n.name+' lost '+Math.round(p-n.pride)+' pride. '+n.leader.nm+' lost '+Math.round(before-n.appr)+' approval points.';
    this.news('battle',n.i,title,[effect],{i:b.kind==='seat'?3:2,r:x.id,hist:true});
    reports.push(title+'. '+effect);
  }
  if(reports.length)this.emit('map');
  return reports;
};
M.restorationCost=function(n,b){
  return this.bcost(n,'inf')*(b.kind==='seat'?1:.5)*b.left/12;
};
M.fundSite=function(id,kind){
  const x=this.S.R[id],n=this.me;
  if(!n||this.S.me.office!=='head'||x?.owner!==n.i||x.ctrl!==n.i)return false;
  const b=D.sites(x).find(b=>b.kind===kind);
  if(!b?.level||b.funded)return false;
  const cost=this.restorationCost(n,b);
  if(n.ec.tre<cost)return false;
  n.ec.tre-=cost;
  const q=n.ec.oq??={};q.bld=(q.bld||0)+cost;
  b.funded=true;
  return true;
};
M.restoreSites=function(){
  for(const x of this.S.R){
    if(x.ctrl!==x.owner)continue;
    for(const b of D.sites(x)){
      if(!b.level)continue;
      b.left=Math.max(0,b.left-(b.funded?3:1));
      if(b.left)continue;
      b.level=0;b.funded=false;delete b.blame;
      this.news('terr',x.owner,D.siteName(x,b)+' reopens','Restoration is complete. The local community has returned.',{r:x.id,i:1});
      this.emit('map');
    }
  }
};
})(globalThis.D);
