export function run({rooms,events}) {
  const active = new Map()
  function busy(id,room,start,end) {
    for (const x of active.values()) {
      if (x.id !== id && x.confirmed && x.room === room && start < x.end && end > x.start) return true
    }
    return false
  }
  function promote() {
    for (const x of active.values()) {
      if (!x.confirmed && !busy(x.id,x.room,x.start,x.end)) x.confirmed = true
    }
  }
  function process(id,t,op,...args) {
    for (const x of active.values()) {
      if (x.confirmed ? x.end <= t : x.start < t) active.delete(x.id)
    }
    promote()
    const key = op === 'book' ? id : args.shift()
    if (op !== 'book') {
      const x = active.get(key)
      if (!x) return 'missing'
      if (x.confirmed && x.start <= t) return 'started'
      if (op === 'cancel') {
        active.delete(key)
        promote()
        return 'ok'
      }
    }
    const [room,start,end] = args
    if (!rooms.includes(room)) return 'room'
    if (start < t) return 'past'
    const confirmed = !busy(key,room,start,end)
    if (!confirmed && op === 'move') return 'busy'
    active.set(key,{id:key,room,start,end,confirmed})
    if (op === 'move') promote()
    return confirmed ? 'ok' : 'waiting'
  }
  const seen = new Set(), log = []
  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const id = event[0]
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const confirmed = [], waiting = []
  for (const x of active.values()) {
    (x.confirmed ? confirmed : waiting).push([x.id,x.room,x.start,x.end])
  }
  return {log,confirmed,waiting}
}
