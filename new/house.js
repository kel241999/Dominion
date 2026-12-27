/* ==== house.js ==== First families, marriage, affairs, scars and the Sacred See. Uses its own dice. */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,C=D.clamp,E=U.esc;
/* label, vote %, monthly bloc mood, scandal weight */
const SP=D.SPOUSE={sweet:['The nation’s sweetheart',2.5,{retire:.25,mid:.2},.4],crusader:['The campaigner',1,{youth:.35,new:.2,rural:-.15},.6],star:['The star',1.5,{youth:.25,mid:.1,work:-.1},1.6],schemer:['The power behind the throne',-1.5,{biz:.3,work:-.2},1.2],healer:['The healer',1.5,{retire:.25,work:.2},.3],quiet:['The private one',.5,{rural:.2},.2],tycoon:['The tycoon',0,{biz:.4,work:-.2},.8],soldier:['The veteran',1,{vet:.45,rural:.1},.4],wild:['The free spirit',-1,{youth:.35,retire:-.25},2.4]};
const KD=D.CHILD={dutiful:['Dutiful',1,{retire:.12},.2],rebel:['Rebel',-.5,{youth:.2,rural:-.12},1.2],genius:['Genius',.6,{mid:.15},.2],soldier:['Serves in uniform',.8,{vet:.25},.3],star:['Famous',.6,{youth:.15},1],trouble:['Troublemaker',-1.5,{mid:-.15},2.4]};
const pick=(r,sex)=>r.pick(D.FIRST.filter(f=>D.sexOf(f)===sex));
const person=(s,r,sex,age,kinds,last)=>{const p={nm:pick(r,sex)+' '+(last||r.pick(D.LAST)),sex,born:s.S.day-age*360-r.i(0,359),p:r.pick(Object.keys(kinds)),bond:r.i(40,82)};D.who.set(p.nm,p);return p};
const last=x=>x.split(' ').at(-1),other=x=>x==='f'?'m':'f';
M.home=function(n){
 const l=this.vital(n);if(n.home?.of===l.nm)return n.home;
 const r=new D.Rng(this.S.seed+'/home/'+l.nm),age=this.age(l),h={of:l.nm,sp:null,kids:[],ex:[],marks:[],cd:{}};
 if(r.chance(.86))h.sp=person(this,r,other(l.sex),C(age+r.i(-7,5),30,80),SP,last(l.nm));
 if(age>=36){const c=base.call(this,n);h.kids.push({...c,p:r.pick(Object.keys(KD)),bond:r.i(45,85)});
  if(h.sp)h.sp.born=Math.min(h.sp.born,c.born-20*360)}
 for(let i=r.i(0,2);i--;)h.kids.push({...person(this,r,r.pick(['f','m']),r.i(2,Math.max(3,Math.min(24,age-24))),KD,last(l.nm)),k:r.pick(Object.keys(D.TRAIT)),sk:r.i(2,5)});
 return n.home=h;
};
const base=M.family;
M.family=function(n){const L=this.home(n).kids.filter(k=>this.age(k)>=18);return L.find(k=>k.nm===n.home.heir)||L[0]};
/* every marriage in a country that somebody could break */
M.couples=function(n){
 const L=[],h=this.home(n);if(h.sp)L.push({id:'lead',of:n.leader.nm,role:h.sp.sex==='f'?'First Lady':'First Gentleman',sp:h.sp,w:38,set:v=>h.sp=v});
 const wed=(o,key,nm,sex)=>{if(o.sp===undefined){const r=new D.Rng(this.S.seed+'/wed/'+key);o.sp=person(this,r,other(sex),r.i(34,56),SP,last(nm))}return o.sp};
 if(n.gov==='mon'){const k=this.executive(n).main,x=D.sexOf(k.nm)||'m';if(wed(k,k.nm+n.i,k.nm,x))L.push({id:'crown',of:(x==='f'?'Queen ':'King ')+k.nm,role:k.sp.sex==='f'?'Queen consort':'Prince consort',sp:k.sp,w:34,set:v=>k.sp=v})}
 for(const a of this.S.armies.filter(a=>a.n===n.i&&a.u.length&&!a.gar).slice(0,2)){const g=this.officer(a);if(wed(g,g.id+n.i,g.nm,D.sexOf(g.nm)||'m'))L.push({id:'g'+a.id,of:D.grades[D.grade(g)]+' '+g.nm,role:'General’s '+(g.sp.sex==='f'?'wife':'husband'),sp:g.sp,w:18,army:a,set:v=>g.sp=v})}
 return L;
};
const mood=(n,k,v)=>{if(n.blocs[k])n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
const mark=(s,n,w,x)=>{const h=s.home(n);h.marks.push({w,d:s.S.day,x});if(h.marks.length>8)h.marks.shift()};
M.houseVote=function(n){
 const h=this.home(n);let v=0;
 if(h.sp)v+=h.sp.bond<30?-2:SP[h.sp.p][1]*C(h.sp.bond/60,0,1.4);
 for(const k of h.kids)if(this.age(k)>=18)v+=KD[k.p][1]*.7;
 for(const m of h.marks)v+=m.w*Math.pow(.5,(this.S.day-m.d)/1800);
 const e=this.S.see;if(e){v+=((e.fav[n.i]??50)-50)*.03;if(e.host===n.i)v+=1}
 if(h.bless>this.S.day)v+=3;return C(v,-12,9);
};
const vf=M.voteFactor;M.voteFactor=function(n,p){return vf.call(this,n,p)*(p.i===n.pm&&p.ld===n.leader?.nm&&this.S.faiths?1+this.houseVote(n)/100:1)};
/* a scar: a grudge the wronged country carries for decades */
M.takeSpouse=function(n,b,t){
 const S=this.S,h=this.home(n),x=t.sp,wrong=b!==n,why='the loss of '+x.nm+' to '+n.leader.nm;
 if(h.sp)h.ex.push(h.sp.nm);t.set(null);h.sp={...x,bond:76,from:b.i};
 if(t.id==='lead'){const o=this.home(b);if(o!==h){o.ex.push(x.nm);mark(this,b,3,'Sympathy for '+b.leader.nm)}}
 if(t.army){t.army.mor=C(t.army.mor-.25,.2,1);mood(b,'vet',-8);if(!wrong)n.stab=C(n.stab-6,0,100)}
 mark(this,n,-5,'Ran off with '+t.of+'’s spouse');mood(n,'retire',-6);mood(n,'rural',-6);mood(n,'youth',2);this.fav(n,-25);
 if(wrong){const p=this.P(b.i,n.i);if(p.al)this.breakDeal(n.i,b.i,'ally');
  this.mem(b.i,n.i,'betray',-t.w,why,300);this.op(b.i,n.i,-t.w);p.t=C(p.t+t.w*.9,0,100);b.pride=C(b.pride-6,-80,80);
  (S.scars??=[]).push({a:b.i,b:n.i,an:b.name,bn:n.name,x:why,w:t.w,d:S.day});if(S.scars.length>40)S.scars.shift()}
 this.news('scandal',wrong?[n.i,b.i]:n.i,x.nm+' Leaves '+t.of+' for '+n.leader.nm,[wrong?b.name+' calls it an insult to the nation.':'Officers across the army are furious.'],{i:3,r:n.cap,hist:true});
};
const cas=M.casus;M.casus=function(a,b){const o=cas.call(this,a,b);for(const q of this.S.scars||[])if(q.a===a&&q.b===b&&q.an===this.n(a).name&&q.bn===this.n(b).name){const v=q.w/90*Math.pow(.5,(this.S.day-q.d)/2520);if(v>.05){o.W.unshift(['grudge',v,q.x]);o.v+=v}}return o};
/* the Sacred See */
M.fav=function(n,v){const e=this.S.see;if(e)e.fav[n.i]=C((e.fav[n.i]??50)+v,0,100)};
M.seatSee=function(r,not){
 const S=this.S,L=this.live().filter(n=>n.i!==not),g=Math.max(...L.map(n=>n.ec.gdp)),w=L.map(n=>this.pow(n.i)),m=Math.max(1,...w),rank=L.map((n,i)=>[n,n.ec.gdp/g*.55+w[i]/m*.45]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]);
 if(!rank.length)return;const n=r.weighted(rank,x=>[.82,.1,.05,.03][rank.indexOf(x)]),R=this.own(n.i).filter(x=>x.ctrl===n.i),x=R.filter(x=>x.temple&&x.id!==n.cap).sort((a,b)=>b.pop-a.pop)[0]||S.R[n.cap];
 const e=S.see,old=e.host;e.host=n.i;e.r=x.id;if(old!==n.i)this.news('council',n.i,'The Sacred See Settles in '+n.name,['The holy seat now stands in '+x.nm+'.'],{i:3,r:x.id,hist:true});
};
const pont=(s,r)=>{const p=person(s,r,r.pick(['f','m']),r.i(58,74),SP);return{nm:p.nm,born:p.born}};
M.seeMonth=function(){
 const S=this.S,r=new D.Rng(S.seed+'/see/'+S.mo);let e=S.see;
 if(!e){e=S.see={fav:{},...pont(this,r)};this.seatSee(r)}
 const x=S.R[e.r],h=this.n(e.host);
 if(!h?.alive||x?.owner!==e.host||x.ctrl!==e.host){const by=x?.ctrl;if(by!==e.host&&this.n(by)?.alive)for(const b of this.live())if(b.i!==by)this.op(b.i,by,-8);this.seatSee(r,by===e.host?undefined:by)}
 else if(r.chance(D.hazard(this.age(e))/12)){const o=e.nm;Object.assign(e,pont(this,r));this.news('council',e.host,'Pontifex '+e.nm+' Elected',['Pontifex '+o+' has died. The conclave has chosen.'],{i:2,r:e.r});this.seatSee(r)}
 const n=this.n(e.host);if(n?.alive){this.mod(n,'hap',2,1,'the Sacred See');n.pride=C(n.pride+.15,-80,80);D.payIn(n,'pilgrims',n.ec.gdp*.0001);if(this.isMe(n.i))S.me.pc=C(S.me.pc+.5,0,150)}
 for(const b of this.live())e.fav[b.i]=(e.fav[b.i]??50)+((b.i===e.host?62:50)-(e.fav[b.i]??50))*.02;
};
const dec=M.declare;M.declare=function(a,b,...z){const e=this.S.see;if(e?.host===b){this.fav(this.n(a),-40);for(const n of this.live())if(n.i!==a&&n.i!==b)this.op(n.i,a,-6)}return dec.call(this,a,b,...z)};
/* the month at home */
M.houseMonth=function(n){
 const S=this.S,h=this.home(n),r=new D.Rng(S.seed+'/house/'+n.i+'/'+S.mo),me=this.isMe(n.i)&&S.me.office==='head',t=n.leader.t;
 const apply=(v,f)=>{for(const k in v)mood(n,k,v[k]*f)};
 if(h.sp){h.sp.bond=C(h.sp.bond-(h.sp.bond>35?.4:0)-(this.atWar(n.i)?.3:0)+r.r(-.5,.5),0,100);apply(SP[h.sp.p][2],C(h.sp.bond/60,.2,1.4));
  if(h.sp.p==='schemer'){n.corr=C(n.corr+.0004,.02,.95);if(me)S.me.pc=C(S.me.pc+.8,0,150)}
  if(r.chance(D.hazard(this.age(h.sp))/12)){this.news('lead',n.i,h.sp.nm+' Dies',[n.leader.nm+' is in mourning.'],{r:n.cap,i:2});mark(this,n,2,'Sympathy for a widowed leader');h.sp=null}}
 for(const k of h.kids)if(this.age(k)>=18)apply(KD[k.p][2],1);
 if(h.due&&S.day>=h.due){h.due=0;h.kids.push({...person(this,r,r.pick(['f','m']),0,KD,last(n.leader.nm)),born:S.day,k:r.pick(Object.keys(D.TRAIT)),sk:r.i(2,5),bond:70});mark(this,n,1.5,'A new baby');this.news('lead',n.i,'A Child Is Born to '+n.leader.nm,['Bells rang in '+S.R[n.cap].nm+'.'],{r:n.cap})}
 const who=[h.sp&&[h.sp,SP],...h.kids.filter(k=>this.age(k)>=18).map(k=>[k,KD])].filter(Boolean);
 for(const [p,K] of who)if(r.chance(.004*K[p.p][3])){mark(this,n,-2,p.nm+' in the papers');this.news('scandal',n.i,p.nm+' Shames the First Family',['A photographer was waiting outside.'],{r:n.cap,i:me?2:1})}
 if(me){
  const q=n.love;if(q){const b=this.n(q.n),c=b?.alive&&this.couples(b).find(c=>c.id===q.id&&c.sp.nm===q.nm);if(!c)delete n.love;else if(r.chance(.03+q.heat/1500))this.exposed(n,b,c)}
  if(h.sp&&h.sp.bond<35&&!(h.cd.rival>S.day)&&r.chance(.08)){const L=this.live().filter(b=>b!==n&&!this.home(b).sp);if(L.length&&S.dec.length<2){h.cd.rival=S.day+720;S.dec.push({k:'rival',a:r.pick(L).i});this.emit('decision')}}
  return;
 }
 if(this.isMe(n.i))return;
 if(!h.sp){if(r.chance(.02)){h.sp=person(this,r,other(n.leader.sex),C(this.age(n.leader)-r.i(0,10),28,75),SP,last(n.leader.nm));this.news('lead',n.i,n.leader.nm+' Marries '+h.sp.nm,['The capital took the day off.'],{r:n.cap})}}
 else if(h.sp.bond<34&&r.chance(.03)){this.divorce(n)}
 else if(!h.due&&h.sp.sex!==n.leader.sex&&this.age(h.sp.sex==='f'?h.sp:n.leader)<44&&r.chance(.008))h.due=S.day+270;
 if(r.chance(.0018*(1.4-t.hon))){const b=r.pick(this.live().filter(b=>b!==n&&!this.isMe(b.i)));const c=b&&this.couples(b).filter(c=>!c.army&&c.sp.bond<60)[0];if(c)this.takeSpouse(n,b,c)}
};
M.exposed=function(n,b,c){n.love.heat*=.6;const h=this.home(n);if(h.sp)h.sp.bond=C(h.sp.bond-25,0,100);mark(this,n,-3.5,'Affair with '+c.sp.nm);this.fav(n,-12);if(b!==n){this.mem(b.i,n.i,'betray',-c.w*.4,'the affair with '+c.sp.nm,160);this.op(b.i,n.i,-c.w*.4)}this.news('scandal',b===n?n.i:[n.i,b.i],n.leader.nm+' and '+c.sp.nm+': The Letters',['The affair is on every front page.'],{i:3,r:n.cap})};
M.divorce=function(n,annul){const h=this.home(n),x=h.sp;if(!x)return false;h.sp=null;h.ex.push(x.nm);D.payOnce(n,'household',n.ec.gdp*.0004);mark(this,n,annul?-1:-3,annul?'Annulment':'Divorce');for(const k of h.kids)k.bond=C(k.bond-15,0,100);if(!annul){this.fav(n,-12);mood(n,'retire',-3)}if(x.from!=null&&x.from!==n.i&&this.n(x.from)?.alive)this.op(x.from,n.i,-12);this.news('lead',n.i,n.leader.nm+' and '+x.nm+(annul?': Marriage Annulled':' Divorce'),['The palace asked for privacy.'],{i:2,r:n.cap,hist:true});return true};
M.matches=function(n){const h=this.home(n),r=new D.Rng([this.S.seed,'match',n.i,Math.floor(this.S.day/180)].join('/')),a=this.age(n.leader);return ['m','f','m','f'].map((_,i)=>person(this,r,i<3?other(n.leader.sex):n.leader.sex,C(a-r.i(0,12),25,70),SP)).filter(p=>!h.ex.includes(p.nm))};
M.houseOrder=function(n,k,a,b){
 const S=this.S,m=S.me,h=this.home(n),e=S.see,day=S.day;if(!this.authorizeTreasury(n))return false;
 const pay=(pc,cd,key=k,cash=0)=>{if(m.pc<pc||h.cd[key]>day||n.ec.tre<cash)return false;m.pc-=pc;if(cash)D.payOnce(n,'household',cash);h.cd[key]=day+cd;return true},r=new D.Rng([S.seed,k,day,m.pc].join('/'));
 if(k==='time')return h.sp&&pay(4,45)&&(h.sp.bond=C(h.sp.bond+11,0,100),'Time well spent');
 if(k==='tour'){if(!h.sp||!pay(5,360,k,.25))return false;for(const x of this.live())if(x!==n&&!this.war(x.i,n.i))this.op(x.i,n.i,3);h.sp.bond=C(h.sp.bond+4,0,100);return 'State tour: every friendly capital +3'}
 if(k==='kid'){const c=h.kids[+a];return c&&pay(3,60,'kid'+a)&&(c.bond=C(c.bond+12,0,100),'A day with '+c.nm.split(' ')[0])}
 if(k==='heir'){h.heir=h.kids[+a]?.nm;return 'Heir chosen'}
 if(k==='baby'){if(!h.sp||h.due||h.sp.sex===n.leader.sex||this.age(h.sp.sex==='f'?h.sp:n.leader)>45||!pay(2,120))return false;if(r.chance(.65)){h.due=day+270;return 'A baby is on the way'}return 'Not this time'}
 if(k==='adopt'){if(!pay(5,720))return false;h.kids.push({...person(this,r,r.pick(['f','m']),r.i(1,9),KD,last(n.leader.nm)),k:r.pick(Object.keys(D.TRAIT)),sk:r.i(2,5)});mark(this,n,1.5,'An adoption');return 'Welcome home'}
 if(k==='marry'){const p=this.matches(n)[+a];if(h.sp||!p||!pay(8,30))return false;h.sp={...p,bond:70};mark(this,n,2,'The wedding');this.fav(n,5);this.news('lead',n.i,n.leader.nm+' Marries '+p.nm,['The capital took the day off.'],{i:2,r:n.cap,hist:true});return 'Married'}
 if(k==='divorce')return h.sp&&pay(10,30)&&this.divorce(n)&&'Divorced';
 if(k==='annul')return h.sp&&(e?.fav[n.i]??50)>=60&&pay(8,30)&&this.divorce(n,true)&&'Annulled by the See';
 if(k==='court'){const x=this.n(+a),c=x?.alive&&this.couples(x).find(c=>c.id===b);if(!c||c.sp===h.sp||!pay(5,20,'woo'))return false;n.love={n:x.i,id:b,nm:c.sp.nm,heat:12};return 'A first letter to '+c.sp.nm}
 if(k==='woo'||k==='elope'){const q=n.love,x=q&&this.n(q.n),c=x?.alive&&this.couples(x).find(c=>c.id===q.id&&c.sp.nm===q.nm);if(!c){delete n.love;return 'It is over'}
  if(k==='elope'){if(q.heat<70||h.sp||!pay(10,30))return false;this.takeSpouse(n,x,c);delete n.love;return c.sp.nm+' is yours'}
  if(!pay(4,20))return false;q.heat=C(q.heat+r.r(8,20)*(1.35-c.sp.bond/100),0,100);if(r.chance(.12)){this.exposed(n,x,c);return 'You were seen'}return 'Closer'}
 if(k==='end'){delete n.love;return 'Letters burned'}
 if(!e)return false;const f=e.fav[n.i]??50;
 if(k==='audience')return pay(5,180)&&(this.fav(n,10),'Favor +10');
 if(k==='give')return pay(0,180,k,n.ec.gdp*.0008)&&(this.fav(n,12),'Favor +12');
 if(k==='bless')return f>=60&&pay(10,360)&&(h.bless=day+180,'Blessed for six months');
 if(k==='heal'){const q=(S.scars||[]).find(q=>q.b===n.i&&q.bn===n.name&&q.w>=6);if(!q||f<65||!pay(15,360,k,1))return false;q.w*=.5;for(const z of this.n(q.a).mem)if(z.x===q.x)z.w*=.5;this.op(q.a,n.i,8);return 'The scar with '+q.an+' is halved'}
 return false;
};
D.DEC.rival={t:(s,n,d)=>s.n(d.a).leader.nm+' has been writing to your spouse',x:(s,n)=>'The guards found the letters. '+(s.home(n).sp?.nm||'Your spouse')+' has not denied it.',o:[
 ['Win them back','10 influence',(s,n)=>{s.S.me.pc-=10;const p=s.home(n).sp;if(p)p.bond=C(p.bond+30,0,100)},s=>s.S.me.pc>=10],
 ['Threaten '+'them publicly','Tension rises',(s,n,d)=>{const p=s.P(n.i,d.a);p.t=C(p.t+18,0,100);n.pride=C(n.pride+4,-80,80)}],
 ['Look away','They will probably leave',(s,n,d)=>{const c=s.couples(n).find(c=>c.id==='lead');if(c&&new D.Rng(s.S.seed+'/leave/'+s.S.day).chance(.7))s.takeSpouse(s.n(d.a),n,c)}]]};
const hm=M.horizonMonth;M.horizonMonth=function(){hm.call(this);this.seeMonth();for(const n of this.live())this.houseMonth(n)};
if(!U.PN)return;
Object.assign(U.bookNames,{household:'First family'});if(U.incomeNames)U.incomeNames.pilgrims='Pilgrims to the Sacred See';if(D.DK)D.DK.rival=['mail','#7a3426'];
const btn=(a,t,off)=>`<button class="btn" data-a="house:${a}" ${off?'disabled':''}>${t}</button>`;
U.ACT.house=z=>{const [k,a,b,ok]=Array.isArray(z)?z:[z],s=U.sim,n=s.me;if(!U.mine())return;
 const ask={divorce:'Divorce costs votes, money and the children’s trust.',court:'An affair can leak any month. If you take a leader’s, monarch’s or general’s spouse, their side remembers for decades.',elope:'This breaks any alliance and leaves a lasting scar.'}[k];
 if(ask&&ok!=='yes'){U.modalOpen(`<div class="mt"><h2>Are you sure?</h2></div><div class="mc"><p>${ask}</p></div><div class="mf"><button class="btn" data-a="mclose">Cancel</button>${btn([k,a||0,b||0,'yes'].join(':'),'Do it')}</div>`,'#5d3352');return}
 const msg=s.houseOrder(n,k,a,b);if(U.modal)U.close(true);U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast(msg||'Not now · check influence, cash or wait')};
const box=(t,h)=>`<div class="console">${t?'<b>'+t+'</b>':''}${h}</div>`;
U.PN.gov_family=()=>{
 const s=U.sim,n=s.n(U.vn),h=s.home(n),me=U.mine()&&s.S.me.office==='head',b=(...x)=>me?btn(...x):'',face=p=>`<div class="face">${D.face(p.nm,n.col,false,{sex:p.sex,age:s.age(p)})}</div>`,v=s.houseVote(n),q=n.love;
 let o=`<section class="ops"><div class="signal">FIRST FAMILY · ${E(n.name)} · ${v>=0?'+':''}${v.toFixed(1)}% VOTE</div>`;
 o+=h.sp?box('',`<div class="row">${face(h.sp)}<div class="g"><small>${h.sp.sex==='f'?'First Lady':'First Gentleman'}</small><b>${E(h.sp.nm)}</b><p>${s.age(h.sp)} · ${SP[h.sp.p][0]}</p></div></div><progress max="100" value="${h.sp.bond}"></progress><p>Bond ${Math.round(h.sp.bond)}/100${h.due?' · expecting a child':''}</p>`+b('time','Spend time together · 4 influence')+b('tour','State tour · 5 influence, $250M')+b('baby','Try for a child · 2 influence',!!h.due)+b('divorce','Divorce · 10 influence')+b('annul','Ask the See for an annulment · favor 60')):box('Unmarried',me?s.matches(n).map((p,i)=>`<div class="row">${face(p)}<div class="g"><b>${E(p.nm)}</b><p>${s.age(p)} · ${SP[p.p][0]}</p></div></div>`+b('marry:'+i,'Marry · 8 influence')).join(''):'');
 o+='<h3>Children</h3>'+(h.kids.map((k,i)=>box('',`<div class="row">${s.age(k)>=16?face(k):''}<div class="g"><b>${E(k.nm)}</b><p>${s.age(k)} · ${KD[k.p][0]} · bond ${Math.round(k.bond??50)}</p></div></div>`+b('kid:'+i,'Spend a day · 3 influence')+(s.age(k)>=18?b('heir:'+i,h.heir===k.nm?'Chosen heir':'Choose as heir',h.heir===k.nm):''))).join('')||'<p>None yet.</p>')+b('adopt','Adopt a child · 5 influence');
 if(me){if(q)o+=box('Secret romance · '+E(q.nm),`<progress max="100" value="${q.heat}"></progress><p>${E(s.n(q.n).name)} · needs 70 and you must be single</p>`+b('woo','Meet in secret · 4 influence')+b('elope','Run away together · 10 influence',q.heat<70||!!h.sp)+b('end','End it'));
  else o+='<h3>Other people’s marriages</h3>'+s.live().map(x=>`<details><summary>${E(x.name)}</summary>${s.couples(x).filter(c=>c.sp!==h.sp).map(c=>`<p><b>${E(c.sp.nm)}</b> · ${c.role} of ${E(c.of)} · ${SP[c.sp.p][0]}</p>`+b('court:'+x.i+':'+c.id,'Pursue · 5 influence')).join('')}</details>`).join('')}
 const L=(s.S.scars||[]).filter(q=>q.a===n.i&&q.an===n.name||q.b===n.i&&q.bn===n.name);if(L.length)o+='<h3>Scars</h3>'+L.map(q=>box(E(q.an)+' → '+E(q.bn),`<p>${s.year(q.d)} · ${E(q.x)}</p>`)).join('');
 return o+(h.marks.length?box('What voters remember',h.marks.map(m=>`<p>${E(m.x)} · ${m.w>0?'+':''}${m.w}</p>`).join('')):'')+'</section>'};
U.PN.gov_see=()=>{const s=U.sim,n=s.n(U.vn),e=s.S.see,me=U.mine()&&s.S.me.office==='head',b=(...x)=>me?btn(...x):'';if(!e)return '<section class="ops"><p>The Sacred See takes its seat next month.</p></section>';const f=e.fav[n.i]??50;
 return `<section class="ops"><div class="signal">THE SACRED SEE</div>`+box('Pontifex '+E(e.nm),`<p>${s.age(e)} years old · seated in ${E(s.S.R[e.r].nm)}, ${E(s.n(e.host).name)}</p><p>The host gains happiness, pride, pilgrim money and votes. Attack the host and the world turns on you. The seat usually goes to the strongest nation and is reconsidered when a Pontifex dies.</p><progress max="100" value="${f}"></progress><p>Favor toward ${E(n.name)}: ${Math.round(f)}/100</p>`+b('audience','Audience · 5 influence')+b('give','Donate · '+D.money(n.ec.gdp*.0008))+b('bless','Ask for a blessing · favor 60, +3% vote',f<60)+b('heal','Heal a scar · favor 65, 15 influence, $1B',f<65))+'</section>'};
})(globalThis.D);
