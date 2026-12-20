export function run({stock,events}) {
  const free = stock.map(row => row.slice())
  const active = new Map(), warehouses = new Map()
  for (const row of free) {
    const [w,s] = row
    if (!warehouses.has(w)) warehouses.set(w,new Map())
    warehouses.get(w).set(s,row)
  }
  function reserve(order) {
    const items = warehouses.get(order.w)
    for (const [s,n] of order.lines) if (items.get(s)[2] < n) return 'queued'
    for (const [s,n] of order.lines) items.get(s)[2] -= n
    order.held = true
    return 'ok'
  }
  function process(id,t,op,a,b,c) {
    if (op === 'order') {
      const lines = new Map()
      for (const [s,n] of b) {
        if (!warehouses.get(a)?.has(s)) return 'unsupported'
        lines.set(s,(lines.get(s) ?? 0)+n)
      }
      const order = {w:a,lines,held:false}
      active.set(id,order)
      return reserve(order)
    }
    if (op === 'receive') {
      const row = warehouses.get(a)?.get(b)
      if (!row) return 'unsupported'
      row[2] += c
    } else {
      const order = active.get(a)
      if (!order) return 'missing'
      const {lines,w,held} = order
      if (op === 'ship') {
        if (!held) return 'queued'
        const n = lines.get(b) ?? 0
        if (c > n) return 'excess'
        if (c === n) lines.delete(b)
        else lines.set(b,n-c)
        if (!lines.size) active.delete(a)
        return 'ok'
      }
      active.delete(a)
      if (held) for (const [s,n] of lines) warehouses.get(w).get(s)[2] += n
    }
    for (const order of active.values()) if (!order.held) reserve(order)
    return 'ok'
  }
  const log = [], seen = new Set()
  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const [id] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }
  const orders = [...active].map(([id,{w,held,lines}]) =>
    [id,w,held ? 'held' : 'queued',[...lines].sort(([x],[y]) => x < y ? -1 : x > y ? 1 : 0)])
  return {log,free,orders}
}
