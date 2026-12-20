export function run({rooms,events}) {
  const log = [], seen = new Set(), requests = new Map()
  function busy(room,start,end,except) {
    for (const req of requests.values()) {
      if (req !== except && req.confirmed && req.room === room &&
          req.start < end && start < req.end) return true
    }
    return false
  }
  function promote() {
    for (const req of requests.values()) {
      if (!req.confirmed && !busy(req.room,req.start,req.end))
        req.confirmed = true
    }
  }
  function process(id,t,op,a,b,c,d) {
    if (op === 'book') {
      if (!rooms.includes(a)) return 'room'
      if (b < t) return 'past'
      const confirmed = !busy(a,b,c)
      requests.set(id,{room:a,start:b,end:c,confirmed})
      return confirmed ? 'ok' : 'waiting'
    }
    const req = requests.get(a)
    if (!req) return 'missing'
    if (req.confirmed && req.start <= t) return 'started'
    if (op === 'cancel') requests.delete(a)
    else {
      if (!rooms.includes(b)) return 'room'
      if (c < t) return 'past'
      if (busy(b,c,d,req)) return 'busy'
      Object.assign(req,{room:b,start:c,end:d,confirmed:true})
    }
    promote()
    return 'ok'
  }
  for (const event of [...events].sort((a,b) => a[1]-b[1])) {
    const [id,t] = event
    if (seen.has(id)) continue
    seen.add(id)
    for (const [key,req] of requests) {
      if (req.confirmed ? req.end <= t : req.start < t) requests.delete(key)
    }
    promote()
    log.push([id,process(...event)])
  }
  const confirmed = [], waiting = []
  for (const [id,req] of requests) {
    const list = req.confirmed ? confirmed : waiting
    list.push([id,req.room,req.start,req.end])
  }
  return {log,confirmed,waiting}
}
