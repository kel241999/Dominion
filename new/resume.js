/* ==== resume.js ==== */
/* A new version of the page can land in the middle of a campaign. Save, then come back to the same desk. */
(function(D){'use strict';
const U=D.ui,hot=globalThis.claude&&globalThis.claude.hot;
if(!hot||!hot.snapshot)return;
hot.snapshot(()=>{
  if(U.court)return{era:1};
  if(!U.live||!U.sim)return{};
  U.autosave(1);
  return{slot:U.slot||'auto'};
});
const back=d=>{
  if(!d)return;
  if(d.era)D.store.init().then(()=>U.ACT.crowns());
  else if(d.slot)D.store.init().then(()=>U.load(d.slot));
};
if(hot.ready)hot.ready(back);else back(hot.data);
})(globalThis.D);
