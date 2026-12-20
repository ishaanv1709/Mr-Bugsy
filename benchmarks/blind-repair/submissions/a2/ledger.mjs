export function run({events}) {
  const log = [], seen = new Set()
  const bills = new Map(), funds = new Map()
  const byName = ([a], [b]) => a < b ? -1 : a > b ? 1 : 0

  function process(id, t, op, a, b, c) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      bills.set(a, {due: b, open: c})
    } else if (op === 'pay') {
      funds.set(id, {remaining: a, credit: a, pieces: []})
    } else {
      const p = funds.get(a)
      if (!p) return 'missing'
      if (b > p.remaining) return 'excess'
      p.remaining -= b
      const unused = Math.min(b, p.credit)
      p.credit -= unused
      b -= unused
      while (b > 0) {
        const piece = p.pieces.at(-1)
        const amount = Math.min(b, piece[1])
        bills.get(piece[0]).open += amount
        piece[1] -= amount
        if (!piece[1]) p.pieces.pop()
        b -= amount
      }
    }

    const open = [...bills].filter(([, bill]) => bill.open)
      .sort((x, y) => x[1].due - y[1].due || byName(x, y))
    let i = 0
    for (const p of funds.values()) {
      while (p.credit && i < open.length) {
        const [name, bill] = open[i]
        const amount = Math.min(p.credit, bill.open)
        p.pieces.push([name, amount])
        p.credit -= amount
        bill.open -= amount
        if (!bill.open) i++
      }
    }
    return 'ok'
  }

  for (const event of events.toSorted((x, y) => x[1] - y[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const invoices = [...bills].sort(byName).map(([name, bill]) => [name, bill.open])
  const payments = [...funds].map(([id, p]) => {
    const totals = new Map()
    for (const [name, n] of p.pieces) totals.set(name, (totals.get(name) ?? 0) + n)
    return [id, p.credit, [...totals].sort(byName)]
  })
  return {log, invoices, payments}
}
