export function run({events, rooms}) {
  const active = new Map()

  function fits(id, room, start, end) {
    for (const [key, r] of active) {
      if (key !== id && !r.wait && room === r.room && start < r.end && end > r.start)
        return false
    }
    return true
  }

  function promote() {
    for (const [id, r] of active)
      if (r.wait && fits(id, r.room, r.start, r.end)) r.wait = false
  }

  function process(id, t, op, ...args) {
    for (const [key, r] of active)
      if (r.wait ? r.start < t : r.end <= t) active.delete(key)
    promote()

    const key = op === 'book' ? id : args.shift()
    if (op !== 'book') {
      const r = active.get(key)
      if (!r) return 'missing'
      if (!r.wait && r.start <= t) return 'started'
    }
    if (op === 'cancel') active.delete(key)
    else {
      const [room, start, end] = args
      if (!rooms.includes(room)) return 'room'
      if (start < t) return 'past'
      const wait = !fits(key, room, start, end)
      if (wait && op === 'move') return 'busy'
      active.set(key, {room, start, end, wait})
      if (wait) return 'waiting'
    }
    if (op !== 'book') promote()
    return 'ok'
  }

  const log = [], seen = new Set()
  for (const event of events.toSorted((a, b) => a[1] - b[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const confirmed = [], waiting = []
  for (const [id, r] of active)
    (r.wait ? waiting : confirmed).push([id, r.room, r.start, r.end])
  return {log, confirmed, waiting}
}
