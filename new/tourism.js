/* Visitor economy. Money in billions, flows per month. */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,C=D.clamp;
const sites=[['Heritage museum',12,.004],['National park',16,.006],['Resort district',22,.009],['World expo center',26,.012]];
const gates=['Open entry','Standard checks','Enhanced screening'];
const empty={built:0,gate:1,stress:0,hit:0};
const state=n=>n.tour??={...empty};
const cost=(n,i)=>Math.max(50,n.ec.gdp)*sites[i][2];
M.visitorMarket=function(n,t=n.tour||empty){
 const war=this.atWar(n.i),day=this.S.day,g=t.gate,G=Math.max(0,n.ec.gdp||0)/12;
 let appeal=0,upkeep=0;
 for(let i=0;i<sites.length;i++)if(t.built&(1<<i)){
  appeal+=sites[i][1];upkeep+=sites[i][2]*.12;
 }
 const rating=C(Math.round(10+D.hash(n.name)%9+n.stab*.15+n.pride*.09+appeal-(war?28:0)-(day<t.hit?24:0)),0,100);
 const volume=rating/100*[1.15,1,.83][g]*(war?.43:1)*(day<t.hit?.52:1);
 const visitors=Math.round(G*volume*110000),gross=visitors*1.6e-7,ops=G*(upkeep+[0,.00065,.002][g]);
 const police=D.hash(n.name)%3===0,patrol=t.patrol||0;
 const crossings=Math.round(Math.sqrt(G)*45*(1-patrol*.32));
 const resolved=Math.round((crossings+visitors*[.003,.001,.00025][g])*(police?.28:.06));
 const overstays=Math.round(visitors*[.003,.001,.00025][g]);
 // Targeting comes from hostile relations and armed groups, independently of visa status.
 let rivals=0;
 for(const b of this.S.N)if(b!==n&&b.alive&&this.S.O?.[b.i]?.[n.i]<-35)rivals++;
 const threat=Math.min(1,(war?.65:0)+rivals*.18);
 const risk=volume*(.002+.046*threat)*[1.5,1,.32][g];
 return {rating,visitors,gross,ops:ops+G*patrol*.00075,overstays,crossings,resolved,police,rivals,war,risk,shield:[0,.08,.32][g],demand:.018*volume};
};
M.visitorOrder=function(n,k,i){
 if(!n?.alive||!Number.isInteger(i)||i<0)return false;
 const t=state(n);
 if(k==='patrol'&&i<=2){t.patrol=i;return true}
 if(k==='gate'&&i<gates.length){t.gate=i;return true}
 if(k!=='build'||i>=sites.length||t.built&(1<<i)||n.ec.tre<cost(n,i))return false;
 D.payOnce(n,'attractions',cost(n,i));t.built|=1<<i;return true;
};
const books=M.books;
M.books=function(n,L){
 const b=books.call(this,n,L),v=this.visitorMarket(n);
 b.rb['Tourism']=v.gross;b.xb.visitorOps=v.ops;return b;
};
M.worldInitiative=function(n,v){
 const t=state(n),p=this.character(n),day=this.S.day;
 const strong=v.war||v.rivals>=2||t.stress>45;
 t.gate=strong||p.Risk<24?2:p.Risk>65&&p.Diplomacy>45?0:1;
 let move='ordered '+gates[t.gate].toLowerCase();
 const peers=this.live().filter(b=>b!==n&&!this.war(n.i,b.i));
 const opinion=b=>this.S.O[n.i][b.i];
 const rival=peers.reduce((a,b)=>!a||opinion(b)<opinion(a)?b:a,null);
 const friend=peers.reduce((a,b)=>!a||opinion(b)>opinion(a)?b:a,null);
 const i=sites.findIndex((_,j)=>!(t.built&(1<<j)));
 if(rival&&opinion(rival)<-20&&p.Aggression>p.Diplomacy+12&&!this.P(n.i,rival.i).al){
  const pair=this.P(n.i,rival.i);pair.t=Math.min(100,pair.t+3);
  this.op(rival.i,n.i,-2);move='issued a warning to '+rival.name;
 }else if(rival&&opinion(rival)<-15&&p.Forgiveness+p.Diplomacy>105){
  const pair=this.P(n.i,rival.i);pair.t=Math.max(0,pair.t-5);
  this.op(rival.i,n.i,3);this.op(n.i,rival.i,3);move='opened reconciliation talks with '+rival.name;
 }else if(i>=0&&!v.war&&n.ec.tre>cost(n,i)+n.ec.gdp*.012&&p.Ambition+p.Diplomacy>65&&this.visitorOrder(n,'build',i)){
  move='opened a '+sites[i][0].toLowerCase();
 }else if(friend&&opinion(friend)>15&&p.Loyalty>45){
  this.op(friend.i,n.i,3);move='hosted a delegation from '+friend.name;
 }
 t.action=this.date(day)+' · '+n.leader.nm+' '+move+'.';
};
M.visitorMonth=function(n,z){
 const day=this.S.day,t=state(n),v=this.visitorMarket(n);
 const r=new D.Rng('visits/'+this.S.seed+'/'+n.i+'/'+day);
 t.total=(t.total||0)+v.overstays;
 t.undocumented=Math.max(0,(t.undocumented||0)+v.crossings+v.overstays-v.resolved);
 t.stress=C(t.stress+v.overstays/Math.max(1,n.ec.gdp)*.55-5,0,100);
 if(t.stress>=80){
  t.stress=35;n.appr=Math.max(0,n.appr-3);n.stab=Math.max(0,n.stab-2);
  if(this.isMe(n.i))this.news('pol',n.i,'Visa backlog sparks public panic',['Approval −3, stability −2. Tighter screening reduces new overstays.'],{i:2});
 }
 if(day>=t.hit&&r.chance(v.risk)&&!z.groups.some(g=>g.plot?.visitor)){
  const g=z.groups.find(g=>g.power>=65&&!g.plot&&day>=g.lock);
  if(g)g.plot={visitor:true,due:day+90,seen:t.gate===2};
  if(g&&g.plot.seen&&this.isMe(n.i))this.news('battle',n.i,'Tourism security alert',[g.title+' threatens a tourist district. Review Military → Intel within 90 days.'],{i:3});
 }
 if(!this.isMe(n.i)&&(this.S.mo+n.i)%6===0)this.worldInitiative(n,v);
};
if(!U?.PN)return;
Object.assign(U.bookNames,{visitorOps:'Attraction upkeep & entry checks',attractions:'Tourist attractions'});
U.ACT.visit=([k,i])=>{
 const s=U.sim;
 if(!U.mine()||s.S.me.office!=='head'||!s.visitorOrder(s.me,k,+i))return;
 U.hud();U.panel();U.autosave(1);U.toast(k==='build'?'Attraction opened':'Entry policy updated');
};
U.PN.econ_tourism=function(){
 const s=U.sim,n=s.S.N[U.vn],t=n.tour||empty,v=s.visitorMarket(n),money=D.money;
 const can=U.mine()&&s.S.me.office==='head';
 const btn=(k,i,label,off)=>'<button class="btn" data-a="visit:'+k+':'+i+'" '+(!can||off?'disabled':'')+'>'+label+'</button>';
 const eligible=D.securityState(n).groups.some(g=>g.power>=65&&!g.plot&&s.S.day>=g.lock);
 const net=x=>x.gross-x.ops;
 return '<h3>'+U.esc(n.name)+' · Tourism '+v.rating+'/100</h3>'+
 '<p><b>'+v.visitors.toLocaleString('en-US')+' arrivals · '+money(net(v))+' net / month</b></p>'+
 '<p>Receipts '+money(v.gross)+' · Operations '+money(v.ops)+' · GDP demand +'+(100*v.demand).toFixed(2)+'%</p>'+
 (v.war?'<p>War is deterring visitors.</p>':'')+(t.hit>s.S.day?'<p>Travel warning until '+s.date(t.hit)+'</p>':'')+
 '<h3>Border patrol</h3><p>'+v.crossings+' estimated unauthorized crossings/month · '+v.resolved+' residency cases resolved/month by '+(v.police?'immigration police':'civil immigration officers')+'. Estimated undocumented residents: '+(t.undocumented||0)+'</p>'+
 ['Routine','Expanded','Intensive'].map((name,i)=>btn('patrol',i,name,i===(t.patrol||0))).join('')+
 '<h3>Entry policy</h3><p>'+v.overstays+' estimated visa overstays / month · Public concern '+Math.round(t.stress)+'/100. Panic at 80 costs 3 approval and 2 stability.</p>'+
 '<p>'+v.rivals+' hostile nations · '+(eligible&&t.hit<=s.S.day&&!n.civicSec.groups.some(g=>g.plot?.visitor)?(100*v.risk).toFixed(2):'0')+'% monthly chance of a new tourism plot. Check Military → Intel for threats.</p>'+
 '<p class="say">Open entry brings 15% more arrivals. Enhanced screening cuts arrivals by 17%, flags new plots and improves prevention. Hostile nations and war raise targeting risk.</p>'+
 gates.map((name,i)=>btn('gate',i,(i===t.gate?'✓ ':'')+name+' · '+money(net(s.visitorMarket(n,{...t,gate:i})))+' net/mo',i===t.gate)).join('')+
 '<h3>Attractions</h3><p class="say">Open immediately. Stability and national pride help attract visitors. Ratings cap at 100.</p>'+
 sites.map(([name,points],i)=>{
 const bit=1<<i,price=cost(n,i),next=s.visitorMarket(n,{...t,built:t.built|bit});
 return '<p><b>'+name+'</b> · '+(t.built&bit?'Open · +'+points:'+'+(next.rating-v.rating)+' rating · '+money(net(next)-net(v))+' change/mo<br>'+btn('build',i,'Build · '+money(price),n.ec.tre<price))+'</p>';
 }).join('')+'<h3>World tourism</h3>'+s.live().map(b=>[b,s.visitorMarket(b).rating]).sort((a,b)=>b[1]-a[1]).map(([b,r])=>'<p>'+U.esc(b.name)+' · '+r+'/100</p>').join('');
};
})(globalThis.D);
