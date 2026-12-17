const assert=require('node:assert/strict'),D=require('./eng')('new');
for(const win of [true,false]){
 const s=D.newGame({seed:'a',me:0,sb:{gov:['pres']}}),n=s.me,m=s.S.me;
 n.camp=1;n.nextEl=150;
 const i=n.parties.find(z=>z.i!==m.party).i;
 assert.deepEqual(s.candidate(n,n.parties[i]),new D.Sim(JSON.parse(JSON.stringify(s.save()))).candidate(n,n.parties[i]));
 const before=n.turn;
 for(let j=0;j<3;j++){
   const q=s.question(n),r=s.exchange(n,i,j===0?q.choices.find(z=>z.d).d:0);
   assert(r.answer&&Number.isFinite(r.swing));
 }
 assert(n.turn!==before);assert(!s.exchange(n,i,0));
 assert.equal(new Set(n.forum.rounds.map(r=>r.k)).size,3);
 for(const p of n.parties)p.sup=p.i===(win?m.party:i)?.98:.005;
 s.election(n);
 assert.equal(m.office==='head',win);
 if(win){
  assert.equal(n.record.length,3);s.S.day=390;s.auditForum(n);
  assert.deepEqual(n.record.map(x=>x.status),['Broken','Kept','Kept']);
 }
}
console.log('Debate rounds, turnout, leadership loss and follow-through passed');
