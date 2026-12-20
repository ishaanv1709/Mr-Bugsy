function allocate(lots, e, pack) {
  const candidates = lots.filter(l => l.expires > e.day && l.free > 0)
  // Stable sort preserves input order for lots with the same expiry.
  candidates.sort((a, b) => a.expires - b.expires)
  const size = e.unit === 'case' ? pack : 1
  // Check whole units before reserving items. One case may span several lots.
  const free = candidates.reduce((sum, lot) => sum + lot.free, 0)
  const units = Math.min(e.qty, Math.floor(free / size))
  if (!units || (units < e.qty && !e.partial)) return []
  let need = units * size
  const picks = []
  for (const lot of candidates) {
    const qty = Math.min(lot.free, need)
    picks.push({ id: lot.id, qty })
    lot.free -= qty
    need -= qty
    if (!need) break
  }
  return picks
}

export function run({ lots, pack, events, today }) {
  const stock = new Map(lots.map(l => [l.id, { ...l, free: l.qty }]))
  const orders = new Map()
  for (const e of events) {
    if (e.type === 'hold') {
      const picks = allocate([...stock.values()], e, pack)
      orders.set(e.order, { order: e.order, status: picks.length ? 'held' : 'rejected', picks })
      continue
    }
    const row = orders.get(e.order)
    if (row.status !== 'held') continue
    // Shipping fails for the entire hold if any picked lot has expired.
    const expired = row.picks.some(p => stock.get(p.id).expires <= e.day)
    if (e.type === 'cancel' || expired) {
      for (const p of row.picks) stock.get(p.id).free += p.qty
      row.status = e.type === 'cancel' ? 'cancelled' : 'expired'
    } else {
      row.status = 'shipped'
    }
  }
  const available = [...stock.values()].reduce((n, l) => n + (l.expires > today ? l.free : 0), 0)
  return { orders: [...orders.values()], available, cases: Math.floor(available / pack) }
}
