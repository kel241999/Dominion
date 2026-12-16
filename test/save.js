const fs=require('fs'),zlib=require('zlib'),path=require('path');
const L=fs.readFileSync(path.join(__dirname,'mysave.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x));
const meta=L.find(x=>x.data.kind==='meta'),parts=L.filter(x=>x.data.kind==='part').sort((a,b)=>a.data.i-b.data.i);
const p=parts.map(x=>x.data.d).join('');
const un=s=>s[0]==='z'?zlib.gunzipSync(Buffer.from(s.slice(1),'base64')).toString():s.slice(1);
module.exports={meta:meta.data,raw:p,json:un(p)};
if(require.main===module){console.log(JSON.stringify(meta.data.m).slice(0,600),meta.data.slot,meta.data.parts,p.length);const S=JSON.parse(module.exports.json);console.log('day',S.day,'mode',S.mode,'seed',S.seed,'shape',S.shape,'keys',Object.keys(S).join(','));if(S.me)console.log('me',JSON.stringify(S.me).slice(0,900));console.log('wars',S.wars.map(w=>w.nm+' '+w.A+' v '+w.B+' ws '+w.ws.toFixed(0)));console.log(S.N.map(n=>`${n.i} ${n.name} ${n.gov} gdp ${n.ec.gdp.toFixed(0)} hap ${n.hap.toFixed(0)} stab ${n.stab.toFixed(0)} appr ${n.appr.toFixed(0)} alive ${n.alive} regs ${S.R.filter(r=>r.owner===n.i).length}`).join('\n'))}
