/* opens the game in a phone-size Chrome and gives helpers. usage: const t=await require('./shot')(file,{w,h}) */
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
/* stand-ins with near-identical widths, because the real fonts cannot be fetched here */
const ff=(f,w,l)=>`@font-face{font-family:"${f}";font-weight:${w};src:local("${l}")}`;
const FF=[400,500].map(w=>ff('Barlow Condensed',w,'Liberation Sans Narrow')).concat([600,700,800].map(w=>ff('Barlow Condensed',w,'Liberation Sans Narrow Bold'))).concat([ff('Barlow',400,'Fira Sans'),ff('Barlow',500,'Fira Sans Medium'),ff('Barlow',600,'Fira Sans SemiBold'),ff('Source Serif 4',400,'Liberation Serif'),ff('Source Serif 4',600,'Liberation Serif Bold')]).join('\n');
module.exports=async(file='orig.html',o={})=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||['/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>fs.existsSync(p)),args:['--no-sandbox','--disable-gpu','--use-gl=swiftshader','--font-render-hinting=none']});
  const c=await b.newContext({viewport:{width:o.w||393,height:o.h||760},deviceScaleFactor:o.d||2,hasTouch:true,isMobile:true,reducedMotion:o.rm?'reduce':'no-preference',...(o.ctx||{})});
  const p=await c.newPage();const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,4).join('\n')));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});
  await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>/googleapis/.test(r.request().url())?r.fulfill({contentType:'text/css',body:FF}):r.abort());
  await p.goto('file://'+path.resolve(__dirname,'..',file));await p.waitForTimeout(o.wait||900);
  const t={b,c,p,errs,n:0,dir:path.resolve(__dirname,'../shots/'+(o.dir||'t')),
    async shot(nm){fs.mkdirSync(t.dir,{recursive:true});const f=t.dir+'/'+nm+'.png';await p.screenshot({path:f});return f},
    ev:(f,a)=>p.evaluate(f,a),wait:ms=>p.waitForTimeout(ms),
    async act(a){/* click a data-a element */return p.evaluate(a=>{const e=[...document.querySelectorAll('[data-a]')].find(x=>x.dataset.a===a&&x.offsetParent!==null)||document.querySelector(`[data-a="${a}"]`);if(!e)return'missing '+a;if(e.disabled)return'disabled '+a;e.click();return'ok'},a)},
    close:()=>b.close()};
  return t};
