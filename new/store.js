/* ==== store.js ==== */
/* store: save slots. Browser database first, your Claude account as a second copy when it is available, a file when you ask */
(function(D){'use strict';
const X=D.store={cloud:null,meta:{},ready:null},K='dominion-v1';let db=null,mem={};
const idb=()=>new Promise(r=>{try{const q=indexedDB.open(K,1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null);setTimeout(()=>r(null),2500)}catch(e){r(null)}});
const tx=(m,f)=>new Promise((r,j)=>{try{const t=db.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)}catch(e){j(e)}});
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},un=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const pipe=async(d,s)=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
/* Packing a long campaign stops a phone for a tenth of a second, every twenty seconds. A helper thread does it where the browser allows one.
   When the page is about to go away there is no time for a helper: then it happens right here, as it always did. */
let hand=null,jobs=0;const due=new Map();
const helper=()=>{if(hand!==null)return hand;try{
  const src=`onmessage=async e=>{const[i,s]=e.data;try{const b=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());let t='';for(let k=0;k<b.length;k+=32768)t+=String.fromCharCode.apply(null,b.subarray(k,k+32768));postMessage([i,'z'+btoa(t)])}catch(x){postMessage([i,null])}}`;
  hand=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
  hand.onmessage=e=>{const f=due.get(e.data[0]);due.delete(e.data[0]);if(f)f(e.data[1])};
  hand.onerror=()=>{hand=false;for(const f of due.values())f(null);due.clear()};
}catch(e){hand=false}return hand};
const away=s=>new Promise(r=>{const w=helper();if(!w)return r(null);const i=++jobs;due.set(i,r);w.postMessage([i,s]);setTimeout(()=>{if(due.delete(i))r(null)},6000)});
X.pack=async(s,rush)=>{if(typeof CompressionStream==='function')try{return!rush&&await away(s)||'z'+b64(await pipe(new TextEncoder().encode(s),new CompressionStream('gzip')))}catch(e){}return'r'+s};
X.unpack=async s=>{s=String(s).trim();if(s[0]==='z')return new TextDecoder().decode(await pipe(un(s.slice(1)),new DecompressionStream('gzip')));return s[0]==='r'?s.slice(1):s};
const raw={async get(k){if(db)try{const v=await tx('readonly',o=>o.get(k));if(v!==undefined)return v}catch(e){}try{const v=localStorage.getItem(K+':'+k);if(v!==null)return v}catch(e){}return mem[k]??null},
  async set(k,v){mem[k]=v;if(db)try{await tx('readwrite',o=>o.put(v,k));return true}catch(e){}try{localStorage.setItem(K+':'+k,v);return true}catch(e){return false}},
  async del(k){delete mem[k];if(db)try{await tx('readwrite',o=>o.delete(k))}catch(e){}try{localStorage.removeItem(K+':'+k)}catch(e){}}};
X.raw=raw;
X.init=function(){return X.ready=X.ready||(async()=>{db=await idb();try{X.meta=JSON.parse(await raw.get('meta')||'{}')}catch(e){X.meta={}}X.pick=await X.kept('continue',null);X.linking=X.link()})()};
const Q={};X.keys={};let chain=Promise.resolve();
/* like push, but says whether the write landed */
const send=(id,doc)=>{if(!X.cloud)return Promise.resolve(false);return Q[id]=(Q[id]||Promise.resolve()).then(()=>doc?X.cloud.doc(X.base+'/'+id).set(doc):X.cloud.doc(X.base+'/'+id).delete()).then(()=>true,()=>false)};
const partId=(slot,key,i)=>key?slot+'-'+key+'-'+i:slot+'-'+i;
const push=(id,doc)=>{if(!X.cloud)return Promise.resolve();return Q[id]=(Q[id]||Promise.resolve()).then(()=>doc?X.cloud.doc(X.base+'/'+id).set(doc):X.cloud.doc(X.base+'/'+id).delete()).catch(()=>{})};
/* account copy: one small document per slot for the label, the save itself in pieces */
X.link=async function(){try{const c=window.claude;if(!c||!c.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;const id=await u.id();if(!id)return;X.base='data/users/'+id;X.cloud=d;const s=await Promise.race([d.collection(X.base).get(),new Promise((_,j)=>setTimeout(()=>j(0),10000))]);let ch=0;for(const q of s.docs){const v=q.data();if(v&&v.kind==='side'){try{const L=JSON.parse(await raw.get('side:'+v.k)||'null');if(!L||v.at>L.at+1500){await raw.set('side:'+v.k,JSON.stringify({at:v.at,v:JSON.parse(v.v)}));ch=1}}catch(e){}continue}if(!v||v.kind!=='meta')continue;X.keys[v.slot]={key:v.key||null,parts:v.parts};const m=X.meta[v.slot];if(!m||(v.m.at||0)>(m.at||0)+1500){X.meta[v.slot]=Object.assign({},v.m,{far:1});ch=1}}if(ch&&X.changed)X.changed()}catch(e){}};
X.keep=async(k,v)=>{const at=Date.now();await raw.set('side:'+k,JSON.stringify({at,v}));push('side-'+k,{kind:'side',k,at,v:JSON.stringify(v)})};X.kept=async(k,d)=>{try{const L=JSON.parse(await raw.get('side:'+k)||'null');return L?L.v:d}catch(e){return d}};
// Take a snapshot at the time of the request. Finish writes in order even
// if an older, larger campaign takes longer to compress.
let writes=Promise.resolve(),lastC=0;
X.put=function(slot,sim,now){const S=sim.save(),n=S.me?S.N[S.me.n]:null,at=Date.now(),m={at,day:S.day,y0:S.y0,mode:S.mode,nm:n?n.name:'The world',flag:n?n.flag:S.N[0].flag,col:n?n.col:S.N[0].col,off:S.me?S.me.office:'',seed:S.seed,leg:S.me?S.me.leg:0};const snapshot=JSON.stringify(S);
 const task=writes.then(async()=>{
 const p=await X.pack(snapshot,typeof document!=='undefined'&&document.hidden),old=await raw.get('s:'+slot);
 if(old&&old!==p)await raw.set('previous:'+slot,old);
 const ok=await raw.set('s:'+slot,p);
 if(!ok&&!X.cloud)return false;
 X.meta[slot]=m;await raw.set('meta',JSON.stringify(X.meta));
  /* the account copy waits its turn: at most every 90 seconds unless you save or leave */
  if(X.cloud&&(now||Date.now()-lastC>90000)){lastC=Date.now();const z=90000,c=Math.ceil(p.length/z);/* each save writes its pieces under its own name and switches the label last, so a page that closes or reloads mid-save leaves the last complete save in place */const key=String(at);chain=chain.then(async()=>{for(let i=0;i<c;i++)if(!await send(partId(slot,key,i),{kind:'part',slot,i,at,key,d:p.slice(i*z,i*z+z)}))return;const old=X.keys[slot];if(!await send(slot,{kind:'meta',slot,parts:c,key,m}))return;X.keys[slot]={key,parts:c};if(old&&old.key!==key)for(let i=0;i<old.parts;i++)send(partId(slot,old.key,i),null)})}return ok});
 writes=task.catch(()=>{});return task};
X.choose=async function(slot,sim){
 const S=sim.S;
 X.pick={slot,seed:S.seed,day:S.day};
 await raw.set('side:continue',JSON.stringify({at:Date.now(),v:X.pick}));
};
X.continuation=function(){
 const p=X.pick,m=p&&X.meta[p.slot];
 return m&&m.seed===p.seed&&m.day>=p.day?[p.slot,m]:null;
};
/* an account save: the label names its pieces, and every piece must carry the label's stamp */
const fetchSave=async(id,slot)=>{const v=(await X.cloud.doc(X.base+'/'+id).get()).data();if(!v||!v.parts||!v.m)return null;const a=[];for(let i=0;i<v.parts;i++){const q=(await X.cloud.doc(X.base+'/'+partId(slot,v.key,i)).get()).data();if(!q||q.at!==v.m.at)return null;a.push(q.d)}return{p:a.join(''),v}};
// Do not load an older local body under a newer label, or replace a
// different local campaign when opening an account copy.
const matches=(m,S)=>!m||((m.seed==null||m.seed===S.seed)&&(m.day==null||m.day===S.day)&&(m.y0==null||m.y0===S.y0));
X.load=async function(slot){
 const m=X.meta[slot];
 const read=async p=>{
  if(!p)return null;
  const sim=D.revive(await X.unpack(p));
  return matches(m,sim.S)?sim:null;
 };
 if(m?.far&&X.cloud)try{
  const r=await fetchSave(slot,slot),sim=await read(r?.p);
  if(sim)return sim;
 }catch(e){}
 let error;
 try{const sim=await read(await raw.get('s:'+slot));if(sim)return sim}catch(e){error=e}
 if(X.cloud)try{
  const r=await fetchSave(slot+'~b',slot);
  if(r&&(!m||r.v.m.seed===m.seed)){
   const sim=D.revive(await X.unpack(r.p));
   if(matches(r.v.m,sim.S)&&(!m||sim.S.seed===m.seed)){
    /* not called recovery: every campaign has a function of that name, and it made Continue treat every save as a backup */
    sim.fromBackup=true;return sim;
   }
  }
 }catch(e){}
 if(error)throw error;
 return null;
};
X.slotNames=()=>['auto','1','2','3',...Object.keys(X.meta).filter(k=>/^copy[0-9]+$/.test(k))];
// Read-only discovery includes orphaned saves and the fallback store on
// devices where IndexedDB became available again after a failed write.
X.findCopies=async function(){
 await X.init();await writes;
 const found=[],seen=new Set();
 const add=async(p,slot,source)=>{
  if(!p||seen.has(p))return;
  try{
   const S=JSON.parse(await X.unpack(p));
   if(S.v!==1||!S.N?.length||!S.R?.length||!Number.isFinite(S.day))return;
   const name=S.me?S.N[S.me.n].name:'The world';
   found.push({p,slot,source,name,day:S.day,y0:S.y0,seed:S.seed});seen.add(p);
  }catch(e){}
 };
 for(const slot of X.slotNames()){
  for(const [key,source] of [['s:','On this device'],['previous:','Previous save']]){
   await add(await raw.get(key+slot),slot,source);
   try{await add(localStorage.getItem(K+':'+key+slot),slot,'Browser fallback')}catch(e){}
  }
  if(X.cloud)for(const suffix of ['','~b'])try{
   const r=await fetchSave(slot+suffix,slot);
   await add(r?.p,slot,suffix?'Account backup':'Account');
  }catch(e){}
 }
 return found.sort((a,b)=>(b.y0-a.y0)*360+b.day-a.day);
};
X.copySlot=async function(sim){
 await writes;let i=1;
 while(X.meta['copy'+i]||await raw.get('s:copy'+i))i++;
 const key='copy'+i;
 if(!await X.put(key,sim,true)&&!X.cloud)throw Error('Storage full');
 return key;
};
X.drop=async function(slot){const k=X.keys[slot];delete X.keys[slot];delete X.meta[slot];await raw.del('s:'+slot);await raw.del('previous:'+slot);await raw.set('meta',JSON.stringify(X.meta));push(slot,null);push(slot+'~b',null);for(let i=0;i<8;i++)push(slot+'-'+i,null);if(k?.key)for(let i=0;i<k.parts;i++)push(partId(slot,k.key,i),null)};
D.revive=function(t){const S=JSON.parse(t);if(!S||S.v!==1||!Array.isArray(S.N)||!Array.isArray(S.R))throw new Error('Not a Dominion save');const G=D.genGeo(S.seed,S.shape,S.extension);if(G.land.length!==S.R.length){
 const err=new Error('Incompatible map. Save has '+S.R.length+' regions, map has '+G.land.length+'.');
 err.code='MAP_SIZE';throw err;
}const sim=new D.Sim(S,G);sim.initializeHorizons();return sim};
X.export=async function(sim){const S=sim.save(),n=S.me?S.N[S.me.n].name:'World',name=`dominion-${n.toLowerCase().replace(/[^a-z]+/g,'-')}-${sim.year()}.txt`,d=await X.pack(JSON.stringify(S));try{const c=window.claude,k=c&&c.use?await c.use('downloads'):null;if(k){await k.save({filename:name,data:d});return'saved'}}catch(e){if(e&&e.code==='declined')return'declined'}return{name,d}};
})(globalThis.D=globalThis.D||{});

