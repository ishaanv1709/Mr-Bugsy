export function run({events,stock}) {
  const log = [], seen = new Set()
  const free = stock.map(row => row.slice())
  const locations = new Map(), active = new Map(), queued = new Set()
  for (const row of free) {
    const [w,sku] = row
    if (!locations.has(w)) locations.set(w,new Map())
    locations.get(w).set(sku,row)
  }

  function reserve(order) {
    const {items,lines} = order
    for (const [sku,n] of lines) if (items.get(sku)[2] < n) return false
    for (const [sku,n] of lines) items.get(sku)[2] -= n
    return true
  }

  function promote() {
    for (const order of queued) if (reserve(order)) queued.delete(order)
  }

  function process(id,t,op,a,b,c) {
    if (op === 'order') {
      const items = locations.get(a), lines = new Map()
      for (const [sku,n] of b) {
        if (!items?.has(sku)) return 'unsupported'
        lines.set(sku,(lines.get(sku) ?? 0) + n)
      }
      const order = {warehouse:a,items,lines}
      active.set(id,order)
      if (!reserve(order)) {
        queued.add(order)
        return 'queued'
      }
    } else if (op === 'receive') {
      const row = locations.get(a)?.get(b)
      if (!row) return 'unsupported'
      row[2] += c
      promote()
    } else {
      const order = active.get(a)
      if (!order) return 'missing'
      const {items,lines} = order
      if (op === 'ship') {
        if (queued.has(order)) return 'queued'
        const held = lines.get(b) ?? 0
        if (c > held) return 'excess'
        if (c === held) lines.delete(b)
        else lines.set(b,held-c)
        if (!lines.size) active.delete(a)
      } else {
        active.delete(a)
        if (!queued.delete(order)) {
          for (const [sku,n] of lines) items.get(sku)[2] += n
        }
        promote()
      }
    }
    return 'ok'
  }

  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const id = event[0]
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id,process(...event)])
  }
  const orders = Array.from(active, ([id,o]) => [
    id,o.warehouse,queued.has(o) ? 'queued' : 'held',
    [...o.lines].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
  ])
  return {log,free,orders}
}
