/* World controls live outside the frequently replaced clock and resource HUD. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT;
U.mountCamera=function(){
  const m=U.map,e=document.getElementById('camera');
  const button=(k,title,label)=>`<button data-a="camera:${k}" aria-label="${title}" title="${title}">${label}</button>`;
  e.innerHTML=`<button class="compass" data-a="camera:open" aria-label="Map camera" aria-expanded="false" title="Map camera">
    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" stroke="#7fa6bc" stroke-dasharray="1 3.71" fill="none" stroke-width="2.5"/>
    <path d="M20 4L26 23L20 20L14 23Z" fill="#72f4ed"/><path d="M20 36L26 23L20 20L14 23Z" fill="#c6dbe9"/></svg>
    <b>3D</b></button>
    <div class="orbit" hidden>
      <div>${button('out','Zoom out','−')}${button('in','Zoom in','+')}${button('left','Rotate left','↶')}${button('right','Rotate right','↷')}${button('north','North up','N')}</div>
      <label>Tilt<input type="range" aria-label="Map tilt" min="0" max="62" data-i="pitch"><output></output></label>
      <div>${button('world','Fit world','World')}${button('mode','Switch map dimension','2D map')}</div>
      <small>Pinch to zoom. Twist to rotate.</small>
    </div>`;
  const drawer=e.querySelector('.orbit'),button3=e.querySelector('.compass'),needle=button3.querySelector('svg'),
    value=e.querySelector('output'),slider=e.querySelector('input'),tag=e.querySelector('b');
  m.syncCompass=()=>{
    const enabled=D.display.terrain;
    needle.style.transform='rotate('+Math.atan2(m.si,m.co*m.up)+'rad)';
    tag.textContent=enabled?'3D':'2D';
    value.textContent=Math.round(m.tilt)+'°';slider.value=m.tilt;
    if(e.dataset.mode===tag.textContent)return;
    e.dataset.mode=tag.textContent;
    e.querySelector('[data-a="camera:mode"]').textContent=enabled?'2D map':'3D map';
    for(const k of ['left','right','north'])e.querySelector('[data-a="camera:'+k+'"]').disabled=!enabled;
    slider.disabled=!enabled;e.querySelector('small').textContent=enabled?'Pinch to zoom. Twist to rotate.':'Pinch to zoom. Drag to pan.';
  };
  const show=on=>{drawer.hidden=!on;button3.setAttribute('aria-expanded',on)};
  document.addEventListener('pointerdown',ev=>{if(!drawer.hidden&&!e.contains(ev.target))show(false)});
  A.camera=k=>{
    D.audio.play('tap');
    if(k==='open')show(drawer.hidden);
    if(k==='mode'){m.mode(!D.display.terrain);show(false)}
    if(k==='world'){m.fit();show(false)}
    if(k==='in'||k==='out')m.zoom(k==='in'?1.6:1/1.6);
    if(k==='left'||k==='right'||k==='north')m.orbit(k==='north'?0:m.yaw+(k==='left'?-30:30),m.tilt);
    m.syncCompass();
  };
  U.INP.pitch=val=>{m.orbit(m.yaw,+val);m.syncCompass()};
  m.syncCompass();
  addEventListener('resize',()=>{if(U.live&&!U.bv&&!U.court){U.hud();m.dirty=true}});
};
A.inspect3d=id=>{
  const m=U.map,c=m.G.land[+id];
  if(!c)return;
  U.shut();if(!D.display.terrain)m.mode(true);
  m.orbit(m.yaw,52);m.go(c.x,c.y,Math.max(4.5,Math.min(6,m.vw()/75)));
};
A.dimension=()=>{U.map.mode(!D.display.terrain);U.shut();U.hud()};
U.showcase=function(){
  const m=U.map;
  if(!D.display.terrain||!m.w)return;
  // Frame a coastal capital and its neighboring high ground in the title view.
  const score=n=>{
    const c=m.G.land[n.cap];
    return Number(c.coast)*3+Number(c.terr==='mount')*2+
      m.G.adj[c.r].filter(e=>m.G.land[e.r].terr==='mount').length;
  };
  const n=m.S.N.filter(n=>n.alive).sort((a,b)=>score(b)-score(a))[0];
  if(!n)return;
  const c=m.G.land[n.cap];m.lens='sat';m.angles(-24,54);m.zf=m.fitZ();
  m.go(c.x,c.y,Math.min(4.8,Math.max(2.15,m.vw()/170)),true);
};
})(globalThis.D);
