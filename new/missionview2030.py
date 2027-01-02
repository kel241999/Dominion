"""Hooks new/missionview2030.js needs in the older screens: the top bar of a mission, the true outline of the
deployment zone, cards for warships, and the sheet with what is new."""
def install(js):
    def put(old,new,n=1):
        nonlocal js
        if js.count(old)!=n: raise ValueError('mission view hook changed: '+old[:90])
        js=js.replace(old,new)
    # a mission shows its own words in the top bar, never those of the battle type it is built on
    put("let h='';\n    if(b.ty==='city')h=bar(","let h='';\n    if(b.ms)h='<div class=\"msc\"></div><div class=\"msb\"></div>';else if(b.ty==='city')h=bar(")
    put("if(b.phase!=='deploy'&&!b.c.endless&&!b.c.drill&&!this.watch){const n=b.foes()","if(b.phase!=='deploy'&&!b.ms&&!b.c.endless&&!b.c.drill&&!this.watch){const n=b.foes()")
    # where units may go is read from the rules, in 3D and in the flat view
    put("if((b.phase==='deploy'||pl)&&!this.watch&&calm>0){","if(!this.under2030?.(calm)&&(b.phase==='deploy'||pl)&&!this.watch&&calm>0){")
    put("if((b.phase==='deploy'||pl)&&!this.watch){g.fillStyle=","if(!this.under2030?.(1)&&(b.phase==='deploy'||pl)&&!this.watch){g.fillStyle=")
    put("'Tap a card below, then tap the field. Or drag the card there.'","(this.first2030?.()||'Tap a card below, then tap the field. Or drag the card there.')")
    # warships wait as cards too, unless somebody has already put them there
    cards="L=[...(D.agents||[]),...D.formations].filter(k=>ro[k]"
    if js.count(cards)==1: js=js.replace(cards,"L=[...(D.agents||[]),...(D.ships2030||[]),...D.formations].filter(k=>ro[k]")
    # what is new
    put("U.seen!=='15'","U.seen!=='16'")
    put("U.seen='15';X.keep('seen','15')","U.seen='16';X.keep('seen','16')")
    put("<b>New</b>Senators · Wall Street · AI chips","<b>New</b>Missions · Sea landings · Night fights")
    put("s:'December 2026',b:`<div class=\"nwl\">${[[","s:'January 2027',b:`<div class=\"nwl\">${[...(D.news2030||[]),[")
    return js
