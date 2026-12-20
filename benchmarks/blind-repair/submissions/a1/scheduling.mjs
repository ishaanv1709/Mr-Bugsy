export function run({events,rooms}) {
  const log = [], seen = new Set()
  const known = new Set(rooms)
  // Updating an existing Map entry preserves original booking order.
  const active = new Map()
  const booked = new Set()
  const queue = new Set()

  function busy(room,start,end,except) {
    for (const other of booked) {
      if (other !== except && room === other.room &&
          start < other.end && end > other.start) return true
    }
    return false
  }

  function remove(request) {
    active.delete(request.id)
    booked.delete(request)
    queue.delete(request)
  }

  function promote() {
    for (const request of queue) {
      if (busy(request.room,request.start,request.end)) continue
      queue.delete(request)
      booked.add(request)
    }
  }

  function process(id,t,op,a,b,c,d) {
    if (op === 'book') {
      if (!known.has(a)) return 'room'
      if (b < t) return 'past'
      const request = {id,room:a,start:b,end:c}
      active.set(id,request)
      if (busy(a,b,c)) {
        queue.add(request)
        return 'waiting'
      }
      booked.add(request)
      return 'ok'
    }
    const request = active.get(a)
    if (!request) return 'missing'
    if (booked.has(request) && request.start <= t) return 'started'
    if (op === 'cancel') remove(request)
    else {
      if (!known.has(b)) return 'room'
      if (c < t) return 'past'
      if (busy(b,c,d,request)) return 'busy'
      queue.delete(request)
      Object.assign(request,{room:b,start:c,end:d})
      booked.add(request)
    }
    promote()
    return 'ok'
  }

  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const [id,t] = event
    if (seen.has(id)) continue
    seen.add(id)
    for (const r of booked) if (r.end <= t) remove(r)
    for (const r of queue) if (r.start < t) remove(r)
    promote()
    log.push([id,process(...event)])
  }
  const confirmed = [], waiting = []
  for (const r of active.values()) {
    const list = booked.has(r) ? confirmed : waiting
    list.push([r.id,r.room,r.start,r.end])
  }
  return {log,confirmed,waiting}
}
