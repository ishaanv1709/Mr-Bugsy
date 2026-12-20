export function run({events, rooms}) {
  const log = [], seen = new Set()
  const active = new Map()

  function fits(id, room, start, end) {
    for (const [key, r] of active) {
      if (key !== id && !r.wait && r.room === room && start < r.end && end > r.start)
        return false
    }
    return true
  }

  function promote() {
    for (const [id, r] of active) {
      if (r.wait && fits(id, r.room, r.start, r.end)) r.wait = false
    }
  }

  function process(id, t, op, a, b, c, d) {
    for (const [key, r] of active) {
      if (r.wait ? r.start < t : r.end <= t) active.delete(key)
    }
    promote()

    if (op === 'book') {
      if (!rooms.includes(a)) return 'room'
      if (b < t) return 'past'
      const wait = !fits(id, a, b, c)
      active.set(id, {room: a, start: b, end: c, wait})
      return wait ? 'waiting' : 'ok'
    }

    const r = active.get(a)
    if (!r) return 'missing'
    if (!r.wait && r.start <= t) return 'started'
    if (op === 'move') {
      if (!rooms.includes(b)) return 'room'
      if (c < t) return 'past'
      if (!fits(a, b, c, d)) return 'busy'
      active.set(a, {room: b, start: c, end: d, wait: false})
    } else {
      active.delete(a)
    }
    promote()
    return 'ok'
  }

  for (const event of events.toSorted((x, y) => x[1] - y[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const confirmed = [], waiting = []
  for (const [id, r] of active) {
    const list = r.wait ? waiting : confirmed
    list.push([id, r.room, r.start, r.end])
  }
  return {log, confirmed, waiting}
}
