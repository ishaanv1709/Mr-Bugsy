export function run({events}) {
  const bills = new Map(), pays = new Map()
  const compare = ([a], [b]) => a < b ? -1 : a > b ? 1 : 0

  function process(id, t, op, a, b, c) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      bills.set(a, {due:b, balance:c})
    } else if (op === 'pay') {
      pays.set(id, {credit:a, remaining:a, pieces:[]})
    } else {
      const p = pays.get(a)
      if (!p) return 'missing'
      if (b > p.remaining) return 'excess'
      p.remaining -= b
      const unused = Math.min(b, p.credit)
      p.credit -= unused
      b -= unused
      while (b) {
        const piece = p.pieces.at(-1)
        const amount = Math.min(b, piece.amount)
        bills.get(piece.name).balance += amount
        b -= amount
        piece.amount -= amount
        if (!piece.amount) p.pieces.pop()
      }
    }

    const open = [...bills].filter(([, bill]) => bill.balance)
      .sort((x,y) => x[1].due - y[1].due || compare(x,y))
    let i = 0
    for (const p of pays.values()) {
      if (i === open.length) break
      while (p.credit && i < open.length) {
        const [name, bill] = open[i]
        const amount = Math.min(p.credit, bill.balance)
        p.pieces.push({name, amount})
        bill.balance -= amount
        p.credit -= amount
        if (!bill.balance) i++
      }
    }
    return 'ok'
  }

  const log = [], seen = new Set()
  for (const event of events.toSorted((a, b) => a[1] - b[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const invoices = [...bills].sort(compare).map(([name, bill]) => [name, bill.balance])
  const payments = [...pays].map(([id, p]) => {
    const totals = new Map()
    for (const {name, amount} of p.pieces)
      totals.set(name, (totals.get(name) ?? 0) + amount)
    return [id, p.credit, [...totals].sort(compare)]
  })
  return {log, invoices, payments}
}
