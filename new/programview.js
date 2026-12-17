/* ==== programview.js ==== */
(function(D){
'use strict';
const U=D.ui,old=U.PN.mil_lab;
U.PN.mil_lab=function(){
  const s=U.sim,n=s.n(U.vn),p=s.program(n),own=U.mine();
  const k=p.focus,l=p.level[k]||0,progress=l===2?100:Math.floor(100*(p.work[k]||0)/(l?30:16));
  const details=Object.entries(D.fields).map(([id,title])=>{
    const level=p.level[id]||0;
    return `<details class="card lab"><summary>${title} · ${level}/2</summary>
      ${own&&level<2?`<button class="btn ${id===k?'pri':''}" data-a="study:${id}">${id===k?'Researching':'Prioritize'} · ${Math.floor(100*(p.work[id]||0)/(level?30:16))}%</button>`:''}
      ${Object.values(D.systems).filter(z=>z.field===id).map(z=>{
        const on=p.kit.includes(z.id),bought=p.owned.includes(z.id),reason=s.eligible(n,z.id);
        const host=D.UNIT[z.host]?.n||({sea:'Navy',intel:'Intelligence'}[z.host]);
        return `<div class="console"><b>${z.symbol} &nbsp; ${z.name}</b><small>${host} · Level ${z.level} · ${bought?'Owned':D.money(s.price(n,z.id))}</small>
        <span>${z.role}</span>${on?'<b class="ok">In service</b>':own?`<button class="btn" data-a="equip:${z.id}" ${reason?'disabled':''}>${reason||(bought?'Equip':'Acquire and equip')}</button>`:''}</div>`
      }).join('')}</details>`
  }).join('');
  return `<h3>Advanced programs</h3><p class="say">${D.fields[k]} · ${progress}% · ${p.kit.length} in service</p>
    <p class="say">Campuses specialize alongside core research. Allies can accelerate work. Each formation type carries one upgrade. Switching owned upgrades is free. Fleet and intelligence programs stack.</p>
    <div class="signal">TREASURY &nbsp; ${D.money(n.ec.tre)} &nbsp; / &nbsp; INDUSTRY ${n.tech.ind+n.mil.plants}</div>
    ${details}`+old();
};
for(const [key,action] of [['study','study'],['equip','equipSystem']]){
 U.ACT[key]=id=>{
   if(!U.mine())return;
   const open=[...document.querySelectorAll('.lab')].map(d=>d.open);
   const s=U.sim;if(!s[action](s.me,id))return;
   D.audio.play(key==='equip'?'build':'tap');U.panel();
   document.querySelectorAll('.lab').forEach((d,i)=>d.open=open[i]);
 };
}
})(globalThis.D);
