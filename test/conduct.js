// How troops behave under fire. node test/conduct.js
const assert=require('node:assert/strict'),D=require('./eng')('new');
const side=n=>({units:['inf','inf','arm','rec'].map((t,i)=>({i:n+i,t,x:12,h:1})),res:2,name:n,col:'#5f86d8',col2:'#2b4587',tech:1,ready:1,mor:1});
const make=(seed='c',o={})=>{const b=new D.Battle({seed,type:'field',terr:'plains',ground:'country',me:0,hard:1,sides:[side('a'),side('b')],...o});b.start();for(const u of b.units)u.hp=0;b.g.fill(0);b.tall=null;b.houses=[];b.trenches=[];b.sites=[];return b};
const put=(b,t,s,x,y,k=1)=>{const u=b.mk(t,s,x,y,{i:-1,x:0,h:1},k);u.mode='hold';u.px=x;u.py=y;return u};
const steps=(b,s)=>{for(let i=0;i<s*30;i++)b.step(1/30)};
/* walls, hills and thick woods hide what is behind them */
{const b=make();assert(D.sight(b,100,400,300,400));for(let y=300;y<500;y+=20)b.set(200,y,4),b.set(220,y,4);assert(!D.sight(b,100,400,320,400));assert(D.sight(b,100,400,130,400),'arm’s length is always seen');b.g.fill(0);for(let x=160;x<=260;x+=20)b.set(x,400,1);assert(!D.sight(b,100,400,340,400));
 const wall=make('w');for(let x=0;x<520;x+=20)for(const y of[400,420])wall.set(x,y,4);const a=put(wall,'inf',0,260,355),e=put(wall,'inf',1,260,455);assert.equal(wall.pick(a),null);wall.g.fill(0);assert.equal(wall.pick(a),e)}
/* armor: thick in front, thin behind */
{const b=make(),v=put(b,'arm',1,260,400);v.a=Math.PI/2;const hit=y=>{v.hp=v.mx;v.rh=0;b.hurt(v,100,0,{x:260,y,t:'arm',s:0,id:9});return v.mx-v.hp};const front=hit(500),back=hit(300);assert(back>front*1.6,`front ${front} back ${back}`);assert(b.ev.some(e=>e.k==='rear'))}
/* fire sends people to the ground: slower on their feet, slower to shoot, until it lets up */
{const b=make(),u=put(b,'inf',0,260,500);const walk=b.spd(u);for(let i=0;i<12;i++)b.hurt(u,u.mx*.03,1,{x:260,y:300,t:'def',s:1,id:9});assert(D.pressed(u));const s=b.spd(u);assert(s<walk);u.sup=90;assert(D.pinned(u));assert.equal(D.mood(b,u),'Pinned');assert(b.spd(u)<walk*.25);const h=u.hp;b.hurt(u,10,1,{x:260,y:300,t:'inf',s:1,id:9});assert(h-u.hp<10,'lying down is safer');u.sup=60;steps(b,6);assert(!D.pressed(u),'nerves settle');
 u.sup=90;b.phase='fight';b.cd.rally=0;assert(b.ability('rally',260,500,0));assert.equal(u.sup,0)}
/* a tank is not frightened by rifles */
{const b=make(),v=put(b,'arm',0,260,500);v.sup=100;assert(!D.pinned(v)&&!D.pressed(v))}
/* the farther the target, the more shots go wide; half a squad does less harm than a whole one */
{const rate=d=>{const b=make('r'+d),u=put(b,'inf',0,260,600),g=put(b,'arm',1,260,600-d,50);let n=0,m=0;for(let i=0;i<1500;i++){u.cd=0;b.fire(u,g,d);for(const e of b.drain())if(e.k==='shot'){n++;if(!e.hit)m++}}return m/n};const near=rate(20),far=rate(D.BU.inf.rg-4);assert(far>near+.08,`near ${near} far ${far}`);
 const b=make(),u=put(b,'inf',0,260,600),g=put(b,'inf',1,260,560,200),harm=h=>{u.hp=u.mx*h;let s=0;for(let i=0;i<400;i++){g.hp=g.mx;u.cd=0;u.dm=D.BU.inf.dm;b.fire(u,g,40);s+=g.mx-g.hp}return s};assert(harm(1)>harm(.25)*1.25)}
/* vehicles turn before they go, and guns come round before they fire */
{const b=make(),v=put(b,'arm',0,260,500);v.a=0;v.mode='move';v.way=[[60,500]];const x=v.x;b.step(1/30);assert(Math.abs(v.x-x)<1);steps(b,1);assert(v.x<x);
 const c=make('t'),t=put(c,'arm',0,260,500),e=put(c,'arm',1,260,400);t.a=t.ta=Math.PI/2;t.cd=0;const h=e.hp;c.fire(t,e,100);assert.equal(e.hp,h);assert(t.cd<.1&&t.cd>0)}
/* the same battle always goes the same way */
{const run=()=>{const b=new D.Battle({seed:'same',type:'conq',terr:'hills',me:0,hard:1,auto0:1,sides:[side('a'),side('b')]});b.autoDeploy(0);b.start();let n=0;while(b.phase==='fight'&&n++<9000)b.step(1/30);return[b.win,b.t,b.kills.join(),b.units.map(u=>u.hp.toFixed(3)).join()]};assert.deepEqual(run(),run())}
console.log('Line of sight, armor facing, suppression, rally, accuracy, traverse and repeatability passed.');
