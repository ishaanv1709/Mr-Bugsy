export function run({events, stock}) {
  const log = [], seen = new Set()
  const free = stock.map(row => [...row])
  const stores = new Map(), active = new Map()
  for (const row of free) {
    if (!stores.has(row[0])) stores.set(row[0], new Map())
    stores.get(row[0]).set(row[1], row)
  }

  function reserve(order) {
    const store = stores.get(order.warehouse)
    for (const [sku, n] of order.lines) {
      if (store.get(sku)[2] < n) return false
    }
    for (const [sku, n] of order.lines) store.get(sku)[2] -= n
    order.state = 'held'
    return true
  }

  function process(id, t, op, a, b, c) {
    if (op === 'order') {
      const lines = new Map()
      for (const [sku, n] of b) {
        if (!stores.get(a)?.has(sku)) return 'unsupported'
        lines.set(sku, (lines.get(sku) ?? 0) + n)
      }
      const order = {warehouse: a, state: 'queued', lines}
      active.set(id, order)
      return reserve(order) ? 'ok' : 'queued'
    }
    if (op === 'receive') {
      const row = stores.get(a)?.get(b)
      if (!row) return 'unsupported'
      row[2] += c
    } else {
      const order = active.get(a)
      if (!order) return 'missing'
      if (op === 'ship') {
        if (order.state === 'queued') return 'queued'
        const held = order.lines.get(b) ?? 0
        if (c > held) return 'excess'
        if (held === c) order.lines.delete(b)
        else order.lines.set(b, held - c)
        if (!order.lines.size) active.delete(a)
        return 'ok'
      }
      active.delete(a)
      if (order.state === 'held') {
        const store = stores.get(order.warehouse)
        for (const [sku, n] of order.lines) store.get(sku)[2] += n
      }
    }
    for (const order of active.values()) {
      if (order.state === 'queued') reserve(order)
    }
    return 'ok'
  }

  for (const event of events.toSorted((x, y) => x[1] - y[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const orders = [...active].map(([id, o]) => [
    id, o.warehouse, o.state,
    [...o.lines].sort(([x], [y]) => x < y ? -1 : x > y ? 1 : 0)
  ])
  return {log, free, orders}
}
