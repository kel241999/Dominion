/* Shared silhouettes for city markers and the national inventory. */
(function(D){
'use strict';
const U=D.ui,esc=U.esc;
const pillars='M3 26h26v2H3zM5 16h4v9H5zM11 16h4v9h-4zM17 16h4v9h-4zM23 16h4v9h-4z';
const forms={
 seat:[
  pillars+'M2 15l6-4q1-7 7-7V1h2v3q6 0 7 7l6 4z',
  'M3 28V10l9-6v24zM20 28V4l9 6v18zM13 13h6v4h-6zM13 22h6v6h-6z',
  pillars+'M1 14L16 3l15 11z',
  'M2 28l3-12 5-3-2 15zM10 28l6-27 6 27zM24 28l-2-15 5 3 3 12z',
  'M2 28V8l3-5 3 5v20zM24 28V8l3-5 3 5v20zM9 13l7-8 7 8zM10 15h12v13h-4v-7h-4v7h-4z',
  pillars+'M3 11h26v3H3zM7 7h18v3H7zM11 3h10v3H11z',
  'M2 28V12Q16-7 30 12v16h-5V14q-9-11-18 0v14zM10 28V16q6-8 12 0v12h-4v-9h-4v9z',
  'M2 28v-6h28v6zM5 20v-6h22v6zM9 12V5l4 3 3-6 3 6 4-3v7z',
  'M3 28v-4h26v4zM5 22V12l5 3v7zM12 22V5l4-4 4 4v17zM22 22v-7l5-3v10z',
  'M2 28V9l14-6 14 6v19h-7V17a7 7 0 0 0-14 0v11zM12 28l4-10 4 10z',
  pillars+'M2 14l10-6 4-7 4 7 10 6z',
  'M4 28V3h5v5h4V3h6v5h4V3h5v25h-9v-8h-6v8z',
  'M2 28V11l8-8v25zM12 28V5l8 7v16zM22 28V11l8-8v25z',
  pillars+'M2 13V4Q16 16 30 4v9z',
  'M6 28V13h20v15zM9 11l7-9 7 9zM14 17h4v5h-4z',
  'M3 28V4h6v24zM23 28V4h6v24zM11 28V14h10v14zM10 9h12v3H10z',
  'M2 28v-8q14-9 28 0v8zM7 17V8l3-3 3 3v7zM19 15V8l3-3 3 3v9z',
  'M1 28L11 9l5 8 5-12 10 23z',
  'M4 28v-9a12 12 0 0 1 24 0v9zM15 8V2h2v6zM8 22h16v2H8z',
  'M2 28v-4h28v4zM5 23v-4h22v4zM8 18v-4h16v4zM12 13V4h8v9z'
 ],
 temple:[
  'M16 1L5 10h22zM10 11l-8 7h28l-8-7zM6 20h5v8H6zM21 20h5v8h-5zM13 20h6v8h-6z',
  'M2 28V11l3-8 3 8v17zM24 28V11l3-8 3 8v17zM10 28V15l6-9 6 9v13h-4v-8h-4v8z',
  'M2 5q14 4 28 0v4Q16 13 2 9zM7 11h4v17H7zM21 11h4v17h-4zM3 14h26v3H3z',
  'M16 1Q0 13 7 18h18q7-5-9-17zM6 20h20v8h-7v-4q-3-5-6 0v4H6z'
 ]
};
const path=b=>b.level===2?'M2 28V16l7 6 3-9 5 11 4-6 4 3 5-9v16z':forms[b.kind][b.style];
const ink=b=>b.level===2?'#ff8774':b.level?'#ffaf61':b.kind==='seat'?'#ffdc8b':'#9fece0';
const paths=new Map();
D.siteMarker=function(g,x,X,Y,k){
  const buildings=D.sites(x);
  buildings.forEach((b,i)=>{
    const radius=Math.min(16,8+2*k)*(b.kind==='temple'?.86:1);
    const dx=buildings.length===2?(i?1:-1)*radius:0;
    g.save();g.translate(X+dx,Y-9);g.scale(radius/18,radius/18);
    g.beginPath();g.arc(0,0,18,0,Math.PI*2);g.fillStyle='#071a27';g.fill();
    g.lineWidth=1.8;g.strokeStyle=g.fillStyle=ink(b);g.stroke();
    const p=path(b);if(!paths.has(p))paths.set(p,new Path2D(p));
    g.translate(-16,-15);g.fill(paths.get(p));
    if(b.level===1){g.strokeStyle='#071a27';g.lineWidth=3;g.stroke(new Path2D('M21 3L13 16h6l-7 13'))}
    g.restore();
  });
};
U.siteRows=function(n,region){
  const s=U.sim,rows=[];
  const regions=region?[region]:s.own(n.i).sort((a,b)=>Number(!!b.seat)-Number(!!a.seat));
  for(const x of regions)for(const b of D.sites(x)){
    const label=b.kind==='seat'?'Seat of government':'Place of worship';
    const cost=s.restorationCost(n,b),months=Math.ceil(b.left/(b.funded?3:1));
    const paused=x.owner!==x.ctrl;
    const status=b.level?(paused?'Repairs paused during occupation':(b.funded?'Expedited':'Reopens')+' in '+months+(months===1?' month':' months')):D.siteState(b);
    const fund=b.level&&!paused&&!b.funded&&b.left>1&&s.isMe(n.i)&&s.S.me.office==='head';
    const stakes=b.kind==='seat'?'24 pride and 12 approval':'12 pride and 6 approval';
    const risk=region&&!b.level?`<span class="siteRisk">Damage costs ${stakes} points. Destruction costs more.</span>`:'';
    const link=region?'div':'button',attr=region?'':' data-a="where:'+x.id+'"';
    const icon='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="'+ink(b)+'" d="'+path(b)+'"/></svg>';
    rows.push(`<div class="siteRow"><${link}${attr} class="siteInfo">${icon}<span><small>${label}</small><b>${esc(D.siteName(x,b))}</b><span style="color:${ink(b)}">${b.level?D.siteState(b)+' · ':''}${status}</span>${risk}</span>${region?'':D.ic('eye')}</${link}>
      ${fund?`<button class="btn" data-a="restore:${x.id}:${b.kind}" ${n.ec.tre<cost?'disabled':''}>Speed up repairs 3× · ${D.money(cost)}</button>`:''}</div>`);
  }
  if(!rows.length)return '';
  const loss=s.landmarkPenalty(n);
  return `<h3>National landmarks</h3><div class="card sites"><div class="siteStats">Pride ${Math.round(n.pride)} · Approval ${Math.round(n.appr)}%${loss?'<br><span class="bad">Landmark damage costs '+loss.toFixed(1)+' approval points</span>':''}</div>${rows.join('')}</div>`;
};
})(globalThis.D);
