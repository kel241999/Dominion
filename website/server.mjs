// The Site gateway supplies the authenticated identity. Never accept an owner from the client.
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const valid=/^[0-9]{13}-[0-9a-f-]{36}$/;
const limit=12*1024*1024;
export default {
 async fetch(request,env){
  const url=new URL(request.url),path=url.pathname;
  if(path==='/'||path==='/index.html')return new Response(GAME,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-cache'}});
  if(path!=='/campaigns')return reply({error:'Not found'},404);
  const user=request.headers.get('oai-authenticated-user-id');
  if(!user)return reply({error:'Sign in to open cloud saves'},401);
  const prefix='v1/'+encodeURIComponent(user)+'/',bucket=env.BUCKET;
  const id=url.searchParams.get('id');
  if(id!==null&&!valid.test(id))return reply({error:'Invalid save'},400);
  if(request.method==='GET'){
   if(!id){
    const cursor=url.searchParams.get('cursor')||undefined;
    const page=await bucket.list({prefix,limit:40,include:['customMetadata'],cursor});
    return reply({saves:page.objects.filter(x=>x.key.startsWith(prefix)).map(x=>({
     id:x.key.slice(prefix.length),...JSON.parse(x.customMetadata.info),at:new Date(x.uploaded).getTime()
    })),cursor:page.truncated?page.cursor:null});
   }
   const obj=await bucket.get(prefix+id);
   return obj?new Response(obj.body,{headers:{'Cache-Control':'private, no-store','Content-Type':'text/plain; charset=utf-8'}}):reply({error:'Save missing'},404);
  }
  if(request.headers.get('x-dominion')!=='1'||(request.headers.has('origin')&&request.headers.get('origin')!==url.origin))return reply({error:'Forbidden'},403);
  if(request.method==='DELETE'&&id){await bucket.delete(prefix+id);return reply({ok:true})}
  if(request.method!=='POST'||id)return reply({error:'Unsupported'},405);
  if(+request.headers.get('content-length')>limit)return reply({error:'Too large'},413);
  const body=await request.arrayBuffer();
  if(body.byteLength>limit)return reply({error:'Too large'},413);
  let info;
  try{info=JSON.parse(decodeURIComponent(request.headers.get('x-save')||''))}catch{}
  if(!info||typeof info.name!=='string'||info.name.length>80||typeof info.seed!=='string'||info.seed.length>100||
     !Number.isSafeInteger(info.day)||!Number.isSafeInteger(info.y0)||!body.byteLength||![114,122].includes(new Uint8Array(body)[0]))return reply({error:'Invalid campaign'},400);
  const key=String(9999999999999-Date.now()).padStart(13,'0')+'-'+crypto.randomUUID();
  const meta=JSON.stringify({name:info.name,seed:info.seed,day:info.day,y0:info.y0,device:String(info.device||'').slice(0,20)}).replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  if(meta.length>1800)return reply({error:'Label too long'},400);
  await bucket.put(prefix+key,body,{customMetadata:{info:meta}});
  return reply({id:key},201);
 }
};
