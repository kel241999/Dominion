/* ==== store.js ==== */
/* store: save slots. Browser database first, your Claude account as a second copy when it is available, a file when you ask */
(function(D){'use strict';
const X=D.store={cloud:null,meta:{},ready:null},K='dominion-v1';let db=null,mem={};
const idb=()=>new Promise(r=>{try{const q=indexedDB.open(K,1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null);setTimeout(()=>r(null),2500)}catch(e){r(null)}});
const tx=(m,f)=>new Promise((r,j)=>{try{const t=db.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)}catch(e){j(e)}});
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},un=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const pipe=async(d,s)=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
X.pack=async s=>{if(typeof CompressionStream==='function')try{return'z'+b64(await pipe(new TextEncoder().encode(s),new CompressionStream('gzip')))}catch(e){}return'r'+s};
X.unpack=async s=>{s=String(s).trim();if(s[0]==='z')return new TextDecoder().decode(await pipe(un(s.slice(1)),new DecompressionStream('gzip')));return s[0]==='r'?s.slice(1):s};
const raw={async get(k){if(db)try{const v=await tx('readonly',o=>o.get(k));if(v!==undefined)return v}catch(e){}try{const v=localStorage.getItem(K+':'+k);if(v!==null)return v}catch(e){}return mem[k]??null},
  async set(k,v){mem[k]=v;if(db)try{await tx('readwrite',o=>o.put(v,k));return true}catch(e){}try{localStorage.setItem(K+':'+k,v);return true}catch(e){return false}},
  async del(k){delete mem[k];if(db)try{await tx('readwrite',o=>o.delete(k))}catch(e){}try{localStorage.removeItem(K+':'+k)}catch(e){}}};
X.raw=raw;
X.init=function(){return X.ready=X.ready||(async()=>{db=await idb();try{X.meta=JSON.parse(await raw.get('meta')||'{}')}catch(e){X.meta={}}X.link()})()};
const Q={};X.keys={};let chain=Promise.resolve();
/* like push, but says whether the write landed */
const send=(id,doc)=>{if(!X.cloud)return Promise.resolve(false);return Q[id]=(Q[id]||Promise.resolve()).then(()=>doc?X.cloud.doc(X.base+'/'+id).set(doc):X.cloud.doc(X.base+'/'+id).delete()).then(()=>true,()=>false)};
const partId=(slot,key,i)=>key?slot+'-'+key+'-'+i:slot+'-'+i;
const push=(id,doc)=>{if(!X.cloud)return Promise.resolve();return Q[id]=(Q[id]||Promise.resolve()).then(()=>doc?X.cloud.doc(X.base+'/'+id).set(doc):X.cloud.doc(X.base+'/'+id).delete()).catch(()=>{})};
/* account copy: one small document per slot for the label, the save itself in pieces */
X.link=async function(){try{const c=window.claude;if(!c||!c.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;const id=await u.id();if(!id)return;X.base='data/users/'+id;X.cloud=d;const s=await Promise.race([d.collection(X.base).get(),new Promise((_,j)=>setTimeout(()=>j(0),10000))]);let ch=0;for(const q of s.docs){const v=q.data();if(v&&v.kind==='side'){try{const L=JSON.parse(await raw.get('side:'+v.k)||'null');if(!L||v.at>L.at+1500){await raw.set('side:'+v.k,JSON.stringify({at:v.at,v:JSON.parse(v.v)}));ch=1}}catch(e){}continue}if(!v||v.kind!=='meta')continue;X.keys[v.slot]={key:v.key||null,parts:v.parts};const m=X.meta[v.slot];if(!m||(v.m.at||0)>(m.at||0)+1500){X.meta[v.slot]=Object.assign({},v.m,{far:1});ch=1}}if(ch&&X.changed)X.changed()}catch(e){}};
X.keep=async(k,v)=>{const at=Date.now();await raw.set('side:'+k,JSON.stringify({at,v}));push('side-'+k,{kind:'side',k,at,v:JSON.stringify(v)})};X.kept=async(k,d)=>{try{const L=JSON.parse(await raw.get('side:'+k)||'null');return L?L.v:d}catch(e){return d}};
let lastC=0;X.put=async function(slot,sim,now){const S=sim.save(),n=S.me?S.N[S.me.n]:null,at=Date.now(),m={at,day:S.day,y0:S.y0,mode:S.mode,nm:n?n.name:'The world',flag:n?n.flag:S.N[0].flag,col:n?n.col:S.N[0].col,off:S.me?S.me.office:'',seed:S.seed,leg:S.me?S.me.leg:0};const p=await X.pack(JSON.stringify(S));const ok=await raw.set('s:'+slot,p);X.meta[slot]=m;await raw.set('meta',JSON.stringify(X.meta));
  /* the account copy waits its turn: at most every 90 seconds unless you save or leave */
  if(X.cloud&&(now||Date.now()-lastC>90000)){lastC=Date.now();const z=90000,c=Math.ceil(p.length/z);/* each save writes its pieces under its own name and switches the label last, so a page that closes or reloads mid-save leaves the last complete save in place */const key=String(at);chain=chain.then(async()=>{for(let i=0;i<c;i++)if(!await send(partId(slot,key,i),{kind:'part',slot,i,at,key,d:p.slice(i*z,i*z+z)}))return;const old=X.keys[slot];if(!await send(slot,{kind:'meta',slot,parts:c,key,m}))return;X.keys[slot]={key,parts:c};if(old&&old.key!==key)for(let i=0;i<old.parts;i++)send(partId(slot,old.key,i),null)})}return ok};
/* an account save: the label names its pieces, and every piece must carry the label's stamp */
const fetchSave=async(id,slot)=>{const v=(await X.cloud.doc(X.base+'/'+id).get()).data();if(!v||!v.parts||!v.m)return null;const a=[];for(let i=0;i<v.parts;i++){const q=(await X.cloud.doc(X.base+'/'+partId(slot,v.key,i)).get()).data();if(!q||q.at!==v.m.at)return null;a.push(q.d)}return{p:a.join(''),v}};
X.load=async function(slot){const m=X.meta[slot];let p=null;if(m&&m.far&&X.cloud){try{const r=await fetchSave(slot,slot);if(r){p=r.p;X.keys[slot]={key:r.v.key||null,parts:r.v.parts};await raw.set('s:'+slot,p);delete m.far;await raw.set('meta',JSON.stringify(X.meta))}}catch(e){p=null}}if(!p)p=await raw.get('s:'+slot);
 /* last resort: a backup copy of the same campaign kept in the account */
 if(!p&&X.cloud){try{const r=await fetchSave(slot+'~b',slot);if(r&&(!m||r.v.m.seed===m.seed))p=r.p}catch(e){}}
 if(!p)return null;return D.revive(await X.unpack(p))};
X.drop=async function(slot){const k=X.keys[slot];delete X.keys[slot];delete X.meta[slot];await raw.del('s:'+slot);await raw.set('meta',JSON.stringify(X.meta));push(slot,null);push(slot+'~b',null);for(let i=0;i<8;i++)push(slot+'-'+i,null);if(k?.key)for(let i=0;i<k.parts;i++)push(partId(slot,k.key,i),null)};
D.revive=function(t){const S=JSON.parse(t);if(!S||S.v!==1||!Array.isArray(S.N)||!Array.isArray(S.R))throw new Error('Not a Dominion save');const G=D.genGeo(S.seed,S.shape,S.extension);if(G.land.length!==S.R.length){
 const err=new Error('Incompatible map. Save has '+S.R.length+' regions, map has '+G.land.length+'.');
 err.code='MAP_SIZE';throw err;
}const sim=new D.Sim(S,G);sim.initializeHorizons();return sim};
X.export=async function(sim){const S=sim.save(),n=S.me?S.N[S.me.n].name:'World',name=`dominion-${n.toLowerCase().replace(/[^a-z]+/g,'-')}-${sim.year()}.txt`,d=await X.pack(JSON.stringify(S));try{const c=window.claude,k=c&&c.use?await c.use('downloads'):null;if(k){await k.save({filename:name,data:d});return'saved'}}catch(e){if(e&&e.code==='declined')return'declined'}return{name,d}};
})(globalThis.D=globalThis.D||{});

