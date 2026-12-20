export function run({events,rooms}) {
  const active = new Map()
  function busy(room,start,end,except) {
    for (const r of active.values()) {
      if (r !== except && r.confirmed && r.room === room && start < r.end && end > r.start) return true
    }
    return false
  }
  function promote() {
    for (const r of active.values()) {
      if (!r.confirmed && !busy(r.room,r.start,r.end)) r.confirmed = true
    }
  }
  function process(id,t,op,a,b,c,d) {
    for (const [key,r] of active) {
      if (r.confirmed ? r.end <= t : r.start < t) active.delete(key)
    }
    promote()
    if (op === 'book') {
      if (!rooms.includes(a)) return 'room'
      if (b < t) return 'past'
      const confirmed = !busy(a,b,c)
      active.set(id,{room:a,start:b,end:c,confirmed})
      return confirmed ? 'ok' : 'waiting'
    }
    const r = active.get(a)
    if (!r) return 'missing'
    if (r.confirmed && r.start <= t) return 'started'
    if (op === 'cancel') active.delete(a)
    else {
      if (!rooms.includes(b)) return 'room'
      if (c < t) return 'past'
      if (busy(b,c,d,r)) return 'busy'
      active.set(a,{room:b,start:c,end:d,confirmed:true})
    }
    promote()
    return 'ok'
  }
  const log = [], seen = new Set()
  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const [id] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }
  const confirmed = [], waiting = []
  for (const [id,r] of active) {
    const target = r.confirmed ? confirmed : waiting
    target.push([id,r.room,r.start,r.end])
  }
  return {log,confirmed,waiting}
}
