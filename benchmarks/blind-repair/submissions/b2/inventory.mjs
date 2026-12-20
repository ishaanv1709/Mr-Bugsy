export function run({stock,events}) {
  const log = [], seen = new Set(), orders = new Map()
  const free = stock.map(row => [...row])
  const warehouses = new Map()
  for (const row of free) {
    if (!warehouses.has(row[0])) warehouses.set(row[0],new Map())
    warehouses.get(row[0]).set(row[1],row)
  }
  function reserve(order) {
    const rows = warehouses.get(order.warehouse)
    for (const [sku,n] of order.lines) if (rows.get(sku)[2] < n) return false
    for (const [sku,n] of order.lines) rows.get(sku)[2] -= n
    order.held = true
    return true
  }
  function process(id,t,op,a,b,c) {
    if (op === 'order') {
      const lines = new Map()
      for (const [sku,n] of b) {
        if (!warehouses.get(a)?.has(sku)) return 'unsupported'
        lines.set(sku,(lines.get(sku) ?? 0) + n)
      }
      const order = {warehouse:a,lines,held:false}
      orders.set(id,order)
      return reserve(order) ? 'ok' : 'queued'
    }
    if (op === 'receive') {
      const row = warehouses.get(a)?.get(b)
      if (!row) return 'unsupported'
      row[2] += c
    } else {
      const order = orders.get(a)
      if (!order) return 'missing'
      if (op === 'ship') {
        if (!order.held) return 'queued'
        const remaining = (order.lines.get(b) ?? 0) - c
        if (remaining < 0) return 'excess'
        if (remaining) order.lines.set(b,remaining)
        else order.lines.delete(b)
        if (!order.lines.size) orders.delete(a)
        return 'ok'
      }
      orders.delete(a)
      if (order.held) {
        const rows = warehouses.get(order.warehouse)
        for (const [sku,n] of order.lines) rows.get(sku)[2] += n
      }
    }
    for (const order of orders.values()) if (!order.held) reserve(order)
    return 'ok'
  }
  for (const event of [...events].sort((a,b) => a[1]-b[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  return {log,free,orders:[...orders].map(([id,{warehouse,held,lines}]) =>
    [id,warehouse,held ? 'held' : 'queued',[...lines.keys()].sort().map(sku => [sku,lines.get(sku)])])}
}
