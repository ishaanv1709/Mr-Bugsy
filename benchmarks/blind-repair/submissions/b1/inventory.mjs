export function run({stock,events}) {
  const free = stock.map(row => [...row])
  const warehouses = new Map(), active = new Map()
  for (const row of free) {
    const [w,s] = row
    if (!warehouses.has(w)) warehouses.set(w,new Map())
    warehouses.get(w).set(s,row)
  }
  function reserve(order) {
    const bins = warehouses.get(order.w)
    for (const [s,n] of order.lines) if (bins.get(s)[2] < n) return false
    for (const [s,n] of order.lines) bins.get(s)[2] -= n
    order.held = true
    return true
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
      return reserve(order) ? 'ok' : 'queued'
    }
    if (op === 'receive') {
      const bin = warehouses.get(a)?.get(b)
      if (!bin) return 'unsupported'
      bin[2] += c
    } else {
      const order = active.get(a)
      if (!order) return 'missing'
      if (op === 'ship') {
        if (!order.held) return 'queued'
        const left = (order.lines.get(b) ?? 0)-c
        if (left < 0) return 'excess'
        if (left) order.lines.set(b,left)
        else order.lines.delete(b)
        if (!order.lines.size) active.delete(a)
        return 'ok'
      }
      active.delete(a)
      if (order.held) {
        for (const [s,n] of order.lines) warehouses.get(order.w).get(s)[2] += n
      }
    }
    for (const order of active.values()) if (!order.held) reserve(order)
    return 'ok'
  }
  const seen = new Set(), log = []
  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const id = event[0]
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const orders = Array.from(active, ([id,o]) => [
    id,o.w,o.held ? 'held' : 'queued',
    [...o.lines].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
  ])
  return {log,free,orders}
}
