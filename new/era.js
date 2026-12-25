/* ==== era.js ==== A seasonal strategy campaign independent of the daily simulation. */
(function(D){
'use strict';
D.eras={1600:{title:'Age of Crowns',year:1600,
  houses:['Valenne','Ostgard','Thessan','Caldris','Rovain','Eldmere'],
  colors:['#b84938','#426f89','#698054','#93648a','#c58c32','#427a71']}};
const heirs=['Elian','Mira','Renaud','Odelia','Aster','Rurik','Aveline','Cedric','Leonor','Tomas','Adela','Rafael'];
const seasons=['Spring','Summer','Autumn','Winter'];
const orders=D.eraOrders={
 farm:['Enclose farms',8,'+1 harvest per season'],market:['Charter merchants',12,'+2 tax per trade partner'],
 pike:['Raise pikemen',6,'+2 companies · check cavalry'],horse:['Muster knights',10,'+1 cavalry · stronger in plains'],
 shot:['Train musketeers',10,'+1 company · stronger at sieges'],castle:['Improve castle',14,'+1 wall · delays conquest'],
 sail:['Launch galleon',12,'+1 ship · sea crossings and colonies'],colony:['Found colony',22,'Overseas taxes · requires 2 ships'],
 press:['Printing press',16,'Faster learning and stronger claims'],powder:['Powder mills',18,'Unlock musketeers'],
 chart:['Ocean charts',15,'Unlock overseas settlement'],treaty:['Merchant pact',5,'Trade and truce for 8 seasons'],
 siege:['Lay siege',8,'Contest a neighboring province over several seasons']
};
const pact=(a,b)=>[a,b].sort().join('/');
class Realm{
  constructor(state){
    this.s=state;this.era=D.eras[state.era];this.g=D.genGeo(state.seed,state.shape);
    this.r=new D.Rng(state.rng);
  }
  static create(era,seed,player=0){
    if(!D.eras[era])throw Error('Unknown era');
    // Reuse only physical geography and starting partitions. No modern clock, parties or armies persist.
    const world=D.newGame({seed,me:-1,shape:1,classicMap:true}),r=new D.Rng('crown'+seed);
    const realms=D.eras[era].houses.map((house,i)=>({i,house,name:r.pick(heirs),age:r.i(30,59),heir:r.pick(heirs),
      reign:1,gold:38,grain:26,pike:5,horse:2,shot:0,sail:1,colony:0,market:1,leg:65,learn:0,tech:[],spent:false}));
    const provinces=world.S.R.map(x=>({i:x.id,nm:x.nm,owner:x.owner,farm:Math.max(1,Math.round(x.farm*2)),
      wall:world.n(x.owner).cap===x.id?2:0}));
    return new Realm({v:1,era,seed,shape:world.S.shape,player,turn:0,realms,provinces,trade:{},wars:[],log:[],rng:r.s.slice()});
  }
  save(){this.s.rng=this.r.s.slice();return this.s}
  date(){return seasons[this.s.turn%4]+' '+(this.era.year+Math.floor(this.s.turn/4))}
  land(i){return this.s.provinces.filter(p=>p.owner===i)}
  coast(i){return this.land(i).some(p=>this.g.land[p.i].coast)}
  partners(i){return this.s.realms.filter(n=>this.peace(i,n.i)&&this.land(n.i).length)}
  peace(i,j){return (this.s.trade[pact(i,j)]||0)>this.s.turn}
  notes(msg){this.s.log.unshift(this.date()+' · '+msg);this.s.log.length=Math.min(12,this.s.log.length)}
  front(i,p){return this.g.adj[p.i].find(e=>this.s.provinces[e.r].owner===i&&(!e.sea||this.s.realms[i].sail>0))}
  needs(i,k,id){
    const s=this.s,a=s.realms[i],p=s.provinces[id];
    if(s.end||!a||!p||!orders[k]||!this.land(i).length)return 'Unavailable';
    if(a.spent)return 'Advance the season';
    if(a.gold<orders[k][1])return 'Need more gold';
    if(['farm','castle'].includes(k)&&p.owner!==i)return 'Select your land';
    if(k==='castle'&&p.wall>=3||k==='farm'&&p.farm>=6)return 'Fully improved';
    if(['press','powder','chart'].includes(k)){
      if(a.tech.includes(k))return 'Already known';
      if(a.learn<3)return 'Need 3 learning';
    }
    if(k==='shot'&&!a.tech.includes('powder'))return 'Needs powder mills';
    if(['sail','colony'].includes(k)&&!this.coast(i))return 'Needs a port';
    if(k==='colony'&&(!a.tech.includes('chart')||a.sail<2+a.colony))return 'Need charts and '+(2+a.colony)+' ships';
    if(['siege','treaty'].includes(k)){
      if(p.owner===i)return 'Select another kingdom';
      if(this.peace(i,p.owner))return 'Truce in effect';
      if(s.wars.some(w=>w.target===id||w.by===i||k==='treaty'&&w.by===p.owner&&s.provinces[w.target].owner===i))return 'Siege underway';
      if(k==='siege'&&!this.front(i,p))return 'No shared border or sea lane';
      if(k==='siege'&&a.grain<8)return 'Need 8 grain';
    }
    return '';
  }
  order(i,k,id){
    if(this.needs(i,k,id))return false;
    const s=this.s,a=s.realms[i],p=s.provinces[id],b=s.realms[p.owner];
    a.gold-=orders[k][1];a.spent=true;
    if(k==='farm')p.farm++;
    else if(k==='castle')p.wall++;
    else if(['press','powder','chart'].includes(k)){a.tech.push(k);a.learn-=3}
    else if(k==='treaty'){
      s.trade[pact(i,b.i)]=s.turn+8;
      this.notes(a.house+' and '+b.house+' sign a merchant pact.');
    }else if(k==='siege'){
      a.grain-=8;
      s.wars.push({by:i,target:id,left:2+p.wall,sea:!!this.front(i,p).sea});
      this.notes(a.house+' lays siege to '+p.nm+'.');
    }else a[k]+=k==='pike'?2:1;
    return true;
  }
  ai(a){
    const i=a.i,own=this.land(i);if(!own.length)return;
    const other=this.s.provinces.filter(p=>p.owner!==i);
    const near=other.filter(p=>this.front(i,p));
    const moves=this.r.shuffle(['farm','pike','horse','sail','castle','market','treaty','shot']);
    if(this.r.chance(.33))moves.unshift('siege');
    if(a.learn>=3)moves.unshift(...this.r.shuffle(['chart','press','powder']));
    if(this.r.chance(.25))moves.unshift('colony');
    for(const k of moves){
      const targets=k==='siege'?near:k==='treaty'?other:own;
      if(targets.length&&this.order(i,k,this.r.pick(targets).i))break;
    }
  }
  economy(a){
    const lands=this.land(a.i),summer=this.s.turn%4===2,winter=this.s.turn%4===3;
    if(!lands.length)return;
    const harvest=D.sum(lands.map(p=>p.farm)),partners=this.partners(a.i).length;
    a.grain=D.clamp(a.grain+Math.floor(harvest*(summer?1.25:winter?.14:.65))-Math.ceil((a.pike+a.shot+2*a.horse)*.55),0,120);
    a.gold+=Math.max(1,Math.round(lands.length*.52+2*partners*a.market+4*a.colony-(a.sail+a.horse+a.shot)*.45));
    a.learn+=a.tech.includes('press')?2:1;
    if(!a.grain){a.leg=Math.max(5,a.leg-6);a.pike=Math.max(1,a.pike-1)}
    else a.leg=Math.min(100,a.leg+1+(a.tech.includes('press')?1:0));
    if(winter&&++a.age>=60&&this.r.chance(.22)){
      a.name=a.heir;a.age=this.r.i(18,32);a.heir=this.r.pick(heirs);a.reign++;a.leg=Math.max(20,a.leg-24);
      this.notes(a.name+' inherits the crown of '+a.house+'.');
    }
    a.spent=false;
  }
  resolve(w){
    const s=this.s,p=s.provinces[w.target],a=s.realms[w.by],b=s.realms[p.owner];
    if(a===b||!this.front(a.i,p)||this.peace(a.i,b.i))return true;
    if(--w.left>0)return false;
    const open=['plains','farm'].includes(this.g.land[p.i].terr);
    const power=(n,m,att)=>(n.pike+Math.max(0,n.horse*(open?3:2)-m.pike*.18)+n.shot*(att?2.6:2)+
      (w.sea?n.sail*2:0)+(att?0:p.wall*2))*(.7+n.leg/250)*(n.grain?1:.72)*this.r.r(.8,1.2);
    const won=power(a,b,true)>power(b,a,false),loser=won?b:a;
    loser.pike=Math.max(1,loser.pike-2);loser.leg=Math.max(10,loser.leg-7);
    if(won){p.owner=a.i;p.wall=Math.max(0,p.wall-1)}
    this.notes(won?a.house+' captures '+p.nm+'.':b.house+' holds '+p.nm+'.');
    if([a.i,b.i].includes(s.player))s.battle={a:a.i,b:b.i,won,nm:p.nm,sea:w.sea};
    return true;
  }
  next(){
    const s=this.s;if(s.end)return;
    s.battle=null;
    for(const a of s.realms)if(a.i!==s.player)this.ai(a);
    for(const a of s.realms)this.economy(a);
    s.wars=s.wars.filter(w=>!this.resolve(w));s.turn++;
    const alive=s.realms.filter(a=>this.land(a.i).length);
    if(!this.land(s.player).length)s.end='Your dynasty has fallen';
    else if(alive.length===1)s.end='The kingdoms are united';
    else if(s.turn>=160){
      const score=a=>this.land(a.i).length*10+a.colony*6+a.leg/5+a.market*2;
      s.end=alive.sort((a,b)=>score(b)-score(a))[0].house+' leads the age';
    }
  }
}
D.Realm=Realm;
})(globalThis.D);
