export function run({events}) {
  const bills = new Map(), paid = new Map()
  const byName = ([a],[b]) => a < b ? -1 : a > b ? 1 : 0

  function process(id,t,op,a,b,c) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      bills.set(a, {due:b, balance:c})
    } else if (op === 'pay') {
      paid.set(id, {remaining:a, credit:a, pieces:[]})
    } else {
      const payment = paid.get(a)
      if (!payment) return 'missing'
      if (b > payment.remaining) return 'excess'
      payment.remaining -= b
      payment.credit -= b
      while (payment.credit < 0) {
        const piece = payment.pieces.at(-1)
        const n = Math.min(-payment.credit, piece.amount)
        bills.get(piece.name).balance += n
        payment.credit += n
        piece.amount -= n
        if (!piece.amount) payment.pieces.pop()
      }
    }
    const open = [...bills].filter(([,bill]) => bill.balance)
      .sort((x,y) => x[1].due-y[1].due || byName(x,y))
    let i = 0
    for (const payment of paid.values()) {
      while (payment.credit && i < open.length) {
        const [name,bill] = open[i]
        const amount = Math.min(payment.credit,bill.balance)
        payment.credit -= amount
        bill.balance -= amount
        payment.pieces.push({name,amount})
        if (!bill.balance) i++
      }
    }
    return 'ok'
  }
  const log = [], seen = new Set()
  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const [id] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }
  const invoices = [...bills].sort(byName).map(([name,bill]) => [name,bill.balance])
  const payments = [...paid].map(([id,p]) => {
    const totals = new Map()
    for (const {name,amount} of p.pieces) totals.set(name,(totals.get(name) ?? 0)+amount)
    return [id,p.credit,[...totals].sort(byName)]
  })
  return {log,invoices,payments}
}
