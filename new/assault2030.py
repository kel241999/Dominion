"""Hooks that new/airborne2030.js, maps2030.js, missions2030.js and their views need in the older modules.
2030 only: the 2100 edition reads the same shared files and never sees these changes."""
import importlib,os
HERE=os.path.dirname(os.path.abspath(__file__))
read=lambda f:open(os.path.join(HERE,f)).read()
here=lambda f:os.path.exists(os.path.join(HERE,f))
RULES=['airborne2030.js','maps2030.js','missions2030.js','sea2030.js','crossing2030.js']
# what it looks like: the new maps, everything that flies or falls, the night, the mission screens.
# Each may bring a .py with an install(js) of its own for the hooks it needs in the older drawing code.
VIEWS=['mapview2030','airview2030','seaview2030','night2030','missionview2030']
STYLE='missions2030.css'

def install(js):
    def put(old,new,n=1):
        nonlocal js
        if js.count(old)!=n: raise ValueError('2030 assault hook changed: '+old[:90])
        js=js.replace(old,new)
    # ---- paratroopers, civilians and bomb trucks are units like any other
    put("DR.rifle=DR.inf;DR.helo=DR.air;","DR.rifle=DR.para=DR.civ=DR.inf;DR.helo=DR.air;DR.bomb=DR.gunboat=DR.destroyer=DR.trk;")
    put("w={rifle:1.6,","w={para:1.7,civ:0,bomb:0,gunboat:1.6,destroyer:2.2,rifle:1.6,")
    put("{inf:3,rifle:2,marine:2,rpg:2}","{inf:3,rifle:2,marine:2,rpg:2,para:2}")
    put("const mix={helo:.045,","const mix={para:n.tech?.mil>.9?.03:.012,civ:0,bomb:0,helo:.045,")
    put("({inf:.34,arm:.15,def:.13,rec:.09,","({para:.035,inf:.34,arm:.15,def:.13,rec:.09,")
    put("const SQUAD={inf:6,","const SQUAD={para:6,civ:4,inf:6,")
    put("4},KIND={fbi:'fbi',","4},KIND={para:'para',civ:'civ',fbi:'fbi',")
    put("const MEN={inf:1,","const MEN={para:1.3,inf:1,")
    put("const FOOT={inf:'rifle',","const FOOT={para:'para',civ:'civ',inf:'rifle',")
    put("const troops=['inf','rifle',","const troops=['para','civ','inf','rifle',")
    # ---- towers stand among the field works
    put("SIZE={mine:22,nest:15,aid:13,base:18}","SIZE={mine:22,nest:15,aid:13,base:18,tower:17,sam:17}")
    put("else if(w.k==='nest')nest(b,w,dt);","else if(w.k==='nest')nest(b,w,dt);\n    else if(D.towers[w.k])D.towers[w.k](b,w,dt);")
    # ---- battlegrounds: some are all concrete, and missions have places of their own that must stay open and within reach
    put("if(c.drill||c.relief===false)return;","if(c.drill||c.relief===false||LAY[L.k].still)return;")
    put("if(this.posts)for(const p of this.posts)keep.push([p.x,p.y,p.site?40:36]);","if(this.posts)for(const p of this.posts)keep.push([p.x,p.y,p.site?40:36]);if(this.spots)for(const p of this.spots)keep.push([p[0],p[1],p[2]||34]);")
    put("...(this.posts||[]).map(h=>[h.x,h.y]),...this.sites.map(h=>[h.x,h.y]),[260,30],[260,790]];open(this,goals);","...(this.posts||[]).map(h=>[h.x,h.y]),...this.sites.map(h=>[h.x,h.y]),...(this.spots||[]),[260,30],[260,790]];open(this,this.sea?goals.filter(([x,y])=>this.g[Math.floor(y/20)*26+Math.floor(x/20)]!==3):goals);")
    # ---- missions: more works, engineers who need nobody next to them, a goal for each unit, and no button for what cannot be built
    put("SIZE={mine:22,nest:15,aid:13,base:18,tower:17,sam:17}","SIZE={mine:22,nest:15,aid:13,base:18,tower:17,sam:17,gen:19,coast:18}")
    put("if(b.works.filter(q=>q.s===s&&q.hp>0).length>=CAP)return bad(CAP+' works is the limit');","const cap=s?CAP:b.ms?.cap||CAP;if(b.works.filter(q=>q.s===s&&q.hp>0&&!D.WORKS[q.k].hide).length>=cap)return bad(cap+' works is the limit');")
    put("return help?'':'Nobody near enough to build it';","return help||s===0&&b.ms?.handy?'':'Nobody near enough to build it';")
    put("this.ty==='skir'?this.post(u):this.goal(u.s)","this.ty==='skir'?this.post(u):this.goal(u.s,u)")
    put("s:'Drag a line. The best cover there is'}],...Object.entries(D.WORKS)];","s:'Drag a line. The best cover there is'}],...Object.entries(D.WORKS).filter(([,w])=>!w.hide)];")
    # ---- the sea may lie to the south of you, when you are the one who lands
    put("s.side==='w'?s.at(y)-x:x-(W-s.at(y))","s.side==='s'?y-(H-s.at(x)):s.side==='w'?s.at(y)-x:x-(W-s.at(y))")
    # ---- a mission can ask for an hour of the day
    put("const q=b.c.drill?'morning':r.weighted(['morning','noon','golden','overcast']","const q=b.c.drill?'morning':b.c.hour||r.weighted(['morning','noon','golden','overcast']")
    # ---- a landing takes its time: posts change hands more slowly in that mission
    put("p.v=C(p.v+n*dt*.052,-1,1)","p.v=C(p.v+n*dt*(this.ms?.def.pace||.052),-1,1)")
    # ---- the odds on the card know the new battlegrounds too
    put("D.fair=(ty,o,p0,p1,big,k,gen)=>{","D.LIE=LIE;D.fair=(ty,o,p0,p1,big,k,gen)=>{")
    # ---- the map offers a landing from the sea where one makes sense, also when there is no carrier to take the troops
    put("if(!known&&(!me()||!S().armies.some(a=>s.transportReady(a,to)&&!s.path(a,to))))return '';","const land=U.landButton?.(to)||'';if(!known&&(!me()||!S().armies.some(a=>s.transportReady(a,to)&&!s.path(a,to))))return land;")
    put('return `<button class="btn" style="margin-top:12px" data-a="embark:${to}">','return land+`<button class="btn" style="margin-top:12px" data-a="embark:${to}">')
    put("if(!deck){\n  const reason=","if(!deck){\n  if(U.landSheet?.(to,initial))return;\n  const reason=")
    put("${routes.some(([a,p])=>!p&&s.transportReady(a,id))?transportButton(id,true):''}","${routes.some(([a,p])=>!p&&s.transportReady(a,id))?transportButton(id,true):U.landButton?.(id)||''}")
    return js

def views(js):
    for v in VIEWS:
        if here(v+'.py'): js=importlib.import_module('new.'+v).install(js)
    return js

def append(js):
    for f in RULES+[v+'.js' for v in VIEWS]:
        if here(f): js+='\n'+read(f)
    return js

def css(): return '\n'+read(STYLE) if here(STYLE) else ''
