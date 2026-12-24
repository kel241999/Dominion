/* ==== fullscreen.js ==== A button that hands the whole screen to the game, wherever the browser or app allows it. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,doc=document,root=doc.documentElement;
D.ICONS.full='M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5';
const on=()=>doc.fullscreenElement||doc.webkitFullscreenElement;
const can=()=>!!(doc.fullscreenEnabled||doc.webkitFullscreenEnabled)&&!matchMedia('(display-mode: standalone)').matches;
A.full=()=>{
 const no=()=>U.toast('This app keeps its bar. Try the game in Safari');
 try{
  const r=on()?(doc.exitFullscreen||doc.webkitExitFullscreen).call(doc):(root.requestFullscreen||root.webkitRequestFullscreen).call(root,{navigationUI:'hide'});
  if(r&&r.catch)r.catch(no);
 }catch(e){no()}
};
const button=()=>`<button class="btn" data-a="full">${D.ic('full')}${on()?'Leave full screen':'Full screen'}</button>`;
const title=U.title;
U.title=function(){title.apply(this,arguments);if(can())doc.querySelector('#ti .plat')?.insertAdjacentHTML('afterbegin',button())};
const menu=U.menu;
U.menu=function(){
 menu.apply(this,arguments);if(!can()||!U.sheet)return;
 const f=U.sheet.f;U.sheet.f=()=>{const r=f();if(r)r.b=`<div style="margin-bottom:8px;display:grid">${button()}</div>`+r.b;return r};U.reSheet(true);
};
for(const e of ['fullscreenchange','webkitfullscreenchange'])doc.addEventListener(e,()=>{
 const b=doc.querySelector('#ti .plat [data-a=full]');if(b)b.outerHTML=button();
 if(U.sheet)U.reSheet();setTimeout(()=>dispatchEvent(new Event('resize')),60);
});
})(globalThis.D);
