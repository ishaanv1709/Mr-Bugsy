export function run({events, stock}) {
  const free = stock.map(row => row.slice())
  const warehouses = new Map(), active = new Map()
  for (const row of free) {
    if (!warehouses.has(row[0])) warehouses.set(row[0], new Map())
    warehouses.get(row[0]).set(row[1], row)
  }

  function reserve(order) {
    const rows = warehouses.get(order.w)
    for (const [sku, n] of order.lines)
      if (rows.get(sku)[2] < n) return
    for (const [sku, n] of order.lines) rows.get(sku)[2] -= n
    order.state = 'held'
  }

  function process(id, t, op, a, b, c) {
    if (op === 'order') {
      const lines = new Map()
      for (const [sku, n] of b) {
        if (!warehouses.get(a)?.has(sku)) return 'unsupported'
        lines.set(sku, (lines.get(sku) ?? 0) + n)
      }
      const order = {w:a, lines, state:'queued'}
      active.set(id, order)
      reserve(order)
      return order.state === 'held' ? 'ok' : 'queued'
    }
    if (op === 'receive') {
      const row = warehouses.get(a)?.get(b)
      if (!row) return 'unsupported'
      row[2] += c
    } else {
      const order = active.get(a)
      if (!order) return 'missing'
      if (op === 'ship') {
        if (order.state === 'queued') return 'queued'
        const n = order.lines.get(b) ?? 0
        if (c > n) return 'excess'
        if (c === n) order.lines.delete(b)
        else order.lines.set(b, n - c)
        if (!order.lines.size) active.delete(a)
        return 'ok'
      }
      if (order.state === 'held')
        for (const [sku, n] of order.lines) warehouses.get(order.w).get(sku)[2] += n
      active.delete(a)
    }
    for (const order of active.values())
      if (order.state === 'queued') reserve(order)
    return 'ok'
  }

  const log = [], seen = new Set()
  for (const event of events.toSorted((a, b) => a[1] - b[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const orders = [...active].map(([id, {w, state, lines}]) =>
    [id, w, state, [...lines].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)])
  return {log, free, orders}
}
