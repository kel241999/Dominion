/* ==== core.js ==== */
/* core: seeded random, noise, small helpers. No DOM in here. */
(function(D){'use strict';
D.clamp=(v,a,b)=>v<a?a:v>b?b:v;
D.lerp=(a,b,t)=>a+(b-a)*t;
D.dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
D.sum=a=>a.reduce((x,y)=>x+y,0);
D.hash=s=>{s=String(s);let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return(h^h>>>16)>>>0};
class Rng{
  constructor(seed){
    if(Array.isArray(seed)){this.s=seed.slice();return}
    let h=D.hash(seed);
    const sm=()=>{h=h+0x9e3779b9|0;let t=h^h>>>16;t=Math.imul(t,0x21f0aaad);t^=t>>>15;t=Math.imul(t,0x735a2d97);return(t^t>>>15)>>>0};
    this.s=[sm(),sm(),sm(),sm()];for(let i=0;i<12;i++)this.f();
  }
  f(){const s=this.s;let a=s[0]|0,b=s[1]|0,c=s[2]|0,d=s[3]|0;const t=(a+b|0)+d|0;d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;c=c+t|0;s[0]=a>>>0;s[1]=b>>>0;s[2]=c>>>0;s[3]=d>>>0;return(t>>>0)/4294967296}
  r(a,b){return a+(b-a)*this.f()}
  i(a,b){return a+Math.floor(this.f()*(b-a+1))}
  chance(p){return this.f()<p}
  pick(a){return a[Math.floor(this.f()*a.length)]}
  gauss(m=0,s=1){let u=0;for(let i=0;i<6;i++)u+=this.f();return m+(u-3)*1.414*s}
  shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(this.f()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  weighted(a,w){const W=a.map(w);let t=0;for(const x of W)t+=Math.max(0,x);if(t<=0)return this.pick(a);let u=this.f()*t;for(let i=0;i<a.length;i++){u-=Math.max(0,W[i]);if(u<=0)return a[i]}return a[a.length-1]}
}
D.Rng=Rng;
/* gradient noise */
D.noise=function(seed){
  const r=new Rng('noise:'+seed),P=new Uint8Array(512),p=[...Array(256).keys()];
  const q=r.shuffle(p);for(let i=0;i<512;i++)P[i]=q[i&255];
  const G=[...Array(256)].map(()=>{const a=r.f()*Math.PI*2;return[Math.cos(a),Math.sin(a)]});
  const fade=t=>t*t*t*(t*(t*6-15)+10);
  const n2=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fade(fx),v=fade(fy);
    const g=(ix,iy)=>{const h=G[P[(P[ix&255]+iy)&255]];return h[0]*(x-ix)+h[1]*(y-iy)};
    return D.lerp(D.lerp(g(X,Y),g(X+1,Y),u),D.lerp(g(X,Y+1),g(X+1,Y+1),u),v)*1.5};
  const fbm=(x,y,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*n2(x*f,y*f);a*=.5;f*=2.03}return s};
  return{n2,fbm};
};
D.MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
D.MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
/* 360-day years, 30-day months */
D.date=(day,y0)=>{const k=((day%360)+360)%360;return{y:y0+Math.floor(day/360),m:Math.floor(k/30),d:k%30+1}};
D.fdate=(day,y0)=>{const x=D.date(day,y0);return x.d+' '+D.MON[x.m]+' '+x.y};
D.ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
D.list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const NW=['no','one','two','three','four','five','six','seven','eight','nine','ten'];D.num=n=>NW[n]||String(n);D.an=s=>(/^[aeiou]/i.test(s)?'an ':'a ')+s;
D.moN=n=>n===1?'1 month':`${n} months`;D.mos=n=>n===1?'a month':`${n} months`;
D.title=s=>s.split(' ').map((w,i)=>i&&/^(a|an|the|of|to|in|on|and|for|at|by|from)$/.test(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
D.cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
})(globalThis.D=globalThis.D||{});

