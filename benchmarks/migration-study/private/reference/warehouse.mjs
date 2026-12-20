export function run({ lots, pack, events, today }) {
  const orders = []
  const free = lots.map(l => l.qty)
  const index = id => lots.findIndex(l => l.id === id)
  for (const event of events) {
    const { type, order, day } = event
    if (type === 'hold') {
      const picks = []
      let left = event.qty * (event.unit === 'case' ? pack : 1)
      for (const lot of [...lots].sort((a,b) => a.expires - b.expires)) {
        if (lot.expires <= day || !left) continue
        const qty = Math.min(left, free[index(lot.id)])
        if (qty) picks.push({ id: lot.id, qty })
        left -= qty
      }
      if (left && !event.partial) picks.length = 0
      if (event.unit === 'case' && picks.length && left) {
        let trim = (pack - left % pack) % pack
        while (trim) {
          const last = picks.at(-1)
          const removed = Math.min(trim, last.qty)
          last.qty -= removed
          trim -= removed
          if (!last.qty) picks.pop()
        }
      }
      for (const pick of picks) free[index(pick.id)] -= pick.qty
      orders.push({ order, status: picks.length ? 'held' : 'rejected', picks })
    } else {
      const row = orders.find(r => r.order === order)
      if (row.status !== 'held') continue
      if (type === 'ship' && row.picks.every(p => lots[index(p.id)].expires > day)) {
        row.status = 'shipped'
      } else {
        row.status = type === 'cancel' ? 'cancelled' : 'expired'
        for (const pick of row.picks) free[index(pick.id)] += pick.qty
      }
    }
  }
  let available = 0
  for (let i = 0; i < lots.length; i++) if (lots[i].expires > today) available += free[i]
  return { orders, available, cases: Math.floor(available / pack) }
}
