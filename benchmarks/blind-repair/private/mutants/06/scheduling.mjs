export function run({events,rooms}) {
  const log = [], seen = new Set()
  const active = new Map()
  function fits(key,r,s,e) {
    for (const [name,x] of active) {
      if (key!==name && x.ok && r===x.r && s<=x.e && x.s<e) return false
    }
    return true
  }
  function promote() {
    for (const [name,x] of active)
      if (!x.ok && fits(name,x.r,x.s,x.e)) x.ok = true
  }
  function process(id,t,op,a,b,c,d) {
    for (const [name,x] of active)
      if (x.ok ? x.e<=t : x.s<t) active.delete(name)
    promote()
    if (op === 'book') {
      if (!rooms.includes(a)) return 'room'
      if (b<t) return 'past'
      const ok = fits(id,a,b,c)
      active.set(id,{r:a,s:b,e:c,ok})
      return ok ? 'ok' : 'waiting'
    }
    const old = active.get(a)
    if (!old) return 'missing'
    if (old.ok && old.s<=t) return 'started'
    if (op==='cancel') active.delete(a)
    else {
      if (!rooms.includes(b)) return 'room'
      if (c<t) return 'past'
      if (!fits(a,b,c,d)) return 'busy'
      active.set(a,{r:b,s:c,e:d,ok:true})
    }
    promote()
    return 'ok'
  }
  for (const event of [...events].sort((x,y)=>x[1]-y[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  const confirmed=[], waiting=[]
  for (const [key,x] of active) (x.ok?confirmed:waiting).push([key,x.r,x.s,x.e])
  return {log,confirmed,waiting}
}

