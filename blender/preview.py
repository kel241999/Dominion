"""Build an offline opt-in preview from the current single-page game."""
from pathlib import Path
import json

here = Path(__file__).resolve().parent
game = (here.parent/'index.html').read_text()
kit = json.loads((here/'kit.json').read_text())
renderer = (here/'field.js').read_text().replace('FIELD_DATA', json.dumps(kit, separators=(',',':')))


def insert(anchor, before):
    global game
    if game.count(anchor) != 1:
        raise ValueError('Review game integration point: ' + anchor)
    game = game.replace(anchor, before + '\n' + anchor)


insert('D.ui.boot();', renderer)
insert("  if(t==='wounded'||t==='carry'){", """
  if (t==='inf' || t==='arm' && !twin || t==='jet' || t==='ship') {
    if (t==='inf') {
      for (const [x,y,phase] of [[2,0,step],[-5,-7.5,step?1+(step+1)%4:0],[-5,7.5,step]])
        D.fieldMesh(base,t,paint,dark,x,y,0,1,1,1,phase,kick);
    } else {
      D.fieldMesh(base,t,paint,dark);
      if (t==='arm') D.fieldMesh(head,'turret',paint,dark,0,0,0,1,1,1,0,kick);
    }
    return cache(models,key,{base:base.finish(),head:head.finish()},170);
  }""")
insert('    m.box(X,Y,0,w,d,h,col,glass?', """
    if (capital && a*a+b*b<90 && glass && damage<=.12 && h>9) {
      D.fieldMesh(m,'tower',col,0x254058,X,Y,0,w,d,h);
      continue;
    }""")
insert('  return m.finish();\n}\nfunction trees(c,rng)', """
  if (mt) {
    // Anchor the snow cap at the highest actual terrain vertex.
    let top = center;
    for (const col of cols) for (const p of col) if (p[2]>top[2]) top=p;
    if (top[2]>12) D.fieldMesh(m,'peak',0,0,...top,5,5,6);
  }""")
(here.parent/'preview.html').write_text(game)
print('Built preview.html')
