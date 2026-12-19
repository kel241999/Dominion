/* DOMINION private website. Local play never waits for the network. */
(function(D){
'use strict';
const U=D.ui,X=D.store,A=U.ACT,E=U.esc;
const btn=(action,title,style='')=>`<button class="btn ${style}" data-a="${action}">${title}</button>`;
const request=async (params='',options={})=>{
 const res=await fetch('/campaigns'+params,{...options,cache:'no-store',headers:{'x-dominion':'1',...options.headers}});
 if(!res.ok||res.redirected)throw Error('Cloud unavailable');
 return res;
};
let list=[],next=null,device='',message='Checking connection…',loading=false,sending=false,ready=false;
const pending=new Map(),last=new Map();
const title=U.title;
U.title=function(){
 title.apply(this,arguments);
 const bar=document.querySelector('#ti .plat');
 if(bar)bar.innerHTML='<button class="btn" data-a="cloudDesk" style="background:#0b2638ef;color:#8ef4e6;min-height:42px;font-size:17px;padding:8px 15px;border:1px solid #7be3dc75">Cloud saves</button>';
};
const panel=()=>({
 t:'Cloud saves',s:'Private · This ChatGPT account',
 b:`<section class="ops"><article class="console"><small>SYNC STATUS</small><b>${E(message)}</b>
 <p>Each upload creates a separate copy. Open the newest date for your country on another device. Older copies stay available.</p>
 ${U.live?btn('cloudNow','Save to cloud now','pri'):btn('slots','On this device · Import a save')}
 ${btn('cloudRefresh','Refresh and retry')}</article>
 <h3>Campaign history</h3>${list.map((v,i)=>`<article class="console">
 <small>${E(new Date(v.at).toLocaleString())} · ${v.device===device?'This device':'Other device'}</small>
 <b>${E(v.name)} · ${E(D.fdate(v.day,v.y0))}</b>
 <p>World ${E(v.seed)}</p>
 <div class="paths">${btn('cloudOpen:'+v.id,'Open a copy','pri')}${btn('cloudRemove:'+v.id,'Delete')}</div></article>`).join('')||
 (loading?'Checking your saves…':'No copies shown. Open a local campaign and use Save to cloud now.')}
 ${next?btn('cloudMore','Earlier saves'):''}</section>`
});
const redraw=()=>{if(U.sheet?.f===panel)U.reSheet()};
const status=m=>{message=m;redraw()};
const menu=U.menu;
U.menu=function(){
 menu.apply(this,arguments);
 const wrap=document.querySelector('#sh .shb');
 if(wrap)wrap.insertAdjacentHTML('afterbegin','<div class="ops">'+btn('cloudDesk','Cloud saves')+'<small>'+E(message)+'</small></div>');
};
const slots=U.slots;
U.slots=function(){
 slots.apply(this,arguments);
 document.querySelector('#sh .shb')?.insertAdjacentHTML('afterbegin','<div class="ops">'+btn('cloudDesk','Cloud saves')+'</div>');
};
async function refresh(more=false){
 if(loading)return;
 loading=true;redraw();
 try{
  const page=await (await request(more&&next?'?cursor='+encodeURIComponent(next):'')).json();
  list=more?list.concat(page.saves):page.saves;next=page.cursor;
  if(!sending)status(pending.size?'Saved on device · Waiting to upload':'Connected · '+(list.length?'Latest upload '+new Date(list[0].at).toLocaleString():'Ready for your first save'));
 }catch{status('Cloud unavailable · Check your connection and sign-in')}
 finally{loading=false;redraw()}
}
const persist=()=>X.raw.set('site-pending',JSON.stringify([...pending]));
async function flush(){
 if(!ready||sending||!pending.size)return;
 sending=true;
 try{
  while(pending.size){
   const [slot,v]=pending.entries().next().value;
   status('Uploading '+v.info.name+'…');
   const answer=await (await request('',{method:'POST',body:v.p,headers:{'x-save':encodeURIComponent(JSON.stringify(v.info))}})).json();
   if(!answer.id)throw Error('No receipt');
   if(pending.get(slot)===v)pending.delete(slot);
   await persist();last.set(slot,Date.now());
   status('Saved to cloud · '+v.info.name+' · '+D.fdate(v.info.day,v.info.y0));
  }
  if(U.sheet?.f===panel)await refresh();
 }catch{status('Upload pending · Reconnect or tap Refresh and retry')}
 finally{sending=false}
}
const init=(async()=>{
 await X.init();
 device=await X.raw.get('site-device')||crypto.randomUUID().slice(0,8);
 await X.raw.set('site-device',device);
 try{for(const [k,v] of JSON.parse(await X.raw.get('site-pending')||'[]'))pending.set(k,v)}catch{}
 ready=true;flush();refresh();
})();
// Never replace the device autosave when importing from another host.
U.importText=async t=>{
 if(!t?.trim())return U.toast('Choose a file or paste a save first');
 await U.load(null,{p:t.trim()});
};
const put=X.put;
let restoring=false;
X.put=async function(slot,sim,now){
 const S=sim.S,info={name:sim.me?.name||'The world',day:S.day,y0:S.y0,seed:String(S.seed)};
 const downloaded=restoring&&slot.startsWith('copy');
 const ok=await put.call(this,slot,sim,now);
 if(downloaded)return ok;
 if(!ok){status('Device storage full · Export a copy');return false}
 if(!now&&Date.now()-(last.get(slot)||0)<90000)return ok;
 await init;
 const p=await X.raw.get('s:'+slot),m=X.meta[slot];
 if(p&&m?.day===info.day&&m.seed===info.seed){
  info.device=device;pending.set(slot,{info,p});await persist();flush();
 }
 return ok;
};
addEventListener('online',flush);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()});
A.cloudDesk=()=>{U.open(panel);refresh()};
A.cloudRefresh=()=>{flush();refresh()};
A.cloudMore=()=>refresh(true);
A.cloudNow=async()=>{if(U.live&&!U.bv){status('Saving on device…');await X.put(U.slot||'auto',U.sim,true)}};
A.cloudOpen=async id=>{
 const v=list.find(z=>z.id===id);if(!v||sending)return U.toast('Wait for sync to finish');
 try{
  status('Opening '+v.name+'…');
  const p=await (await request('?id='+id)).text(),S=JSON.parse(await X.unpack(p));
  if(S.day!==v.day||S.seed!==v.seed||S.y0!==v.y0)throw Error('Invalid save');
  if(U.live&&!await X.put(U.slot||'auto',U.sim,true))return;
  status('Downloaded · '+v.name);
  restoring=true;
  try{await U.load(null,{p})}finally{restoring=false}
 }catch{status('Could not open this copy. Your device saves are unchanged.')}
};
A.cloudRemove=id=>{
 const v=list.find(z=>z.id===id);if(!v)return;
 U.open(()=>({t:'Delete this cloud copy?',s:E(v.name)+' · '+D.fdate(v.day,v.y0),b:'<p>Uploaded '+E(new Date(v.at).toLocaleString())+'. Other copies and local saves will remain.</p>',f:btn('cloudDesk','Cancel')+btn('cloudDelete:'+id,'Delete copy','war')}));
};
A.cloudDelete=async id=>{
 try{await request('?id='+id,{method:'DELETE'});list=list.filter(v=>v.id!==id);U.open(panel);refresh()}
 catch{U.toast('Delete failed. Refresh your cloud saves.')}
};
})(globalThis.D);
