export function run({events}) {
  const log = [], seen = new Set()
  const bills = new Map(), payments = new Map()

  function allocate() {
    const open = [...bills.values()].filter(b => b.balance > 0)
      .sort((a,b) => a.due - b.due || (a.name < b.name ? -1 : 1))
    let index = 0
    for (const p of payments.values()) {
      while (p.credit && index < open.length) {
        const bill = open[index]
        const amount = Math.min(bill.balance, p.credit)
        bill.balance -= amount
        p.credit -= amount
        p.pieces.push({bill, amount})
        if (!bill.balance) index++
      }
    }
  }

  function process(id, t, op, a, b, c) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      bills.set(a, {name:a, due:b, balance:c})
    } else if (op === 'pay') {
      payments.set(id, {credit:a, remaining:a, pieces:[]})
    } else {
      const p = payments.get(a)
      if (!p) return 'missing'
      if (b > p.remaining) return 'excess'
      p.remaining -= b
      const unused = Math.min(p.credit, b)
      p.credit -= unused
      let left = b - unused
      while (left) {
        const piece = p.pieces.at(-1)
        const n = Math.min(left, piece.amount)
        piece.bill.balance += n
        piece.amount -= n
        left -= n
        if (!piece.amount) p.pieces.pop()
      }
    }
    allocate()
    return 'ok'
  }

  for (const event of [...events].sort((a,b) => a[1]-b[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0], process(...event)])
  }

  return {
    log,
    invoices: [...bills.keys()].sort().map(name => [name,bills.get(name).balance]),
    payments: [...payments].map(([id,p]) => {
      const totals = new Map()
      for (const {bill,amount} of p.pieces)
        totals.set(bill.name, (totals.get(bill.name) ?? 0) + amount)
      return [id,p.credit,[...totals.keys()].sort().map(name => [name,totals.get(name)])]
    })
  }
}
