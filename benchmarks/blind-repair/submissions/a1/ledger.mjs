const byName = ([a], [b]) => a < b ? -1 : a > b ? 1 : 0

export function run({events}) {
  const log = [], seen = new Set()
  const bills = new Map(), paid = new Map()
  // Only one side can have a balance after matching all available credit.
  const open = []
  const credits = []
  function allocate() {
    if (!credits.length || !open.length) return
    open.sort((a,b) => b.due - a.due || byName([b.name], [a.name]))
    while (credits.length && open.length) {
      const p = credits[0], invoice = open.at(-1)
      const n = Math.min(p.credit, invoice.balance)
      p.pieces.push({invoice, n})
      invoice.balance -= n
      p.credit -= n
      if (!invoice.balance) open.pop()
      if (!p.credit) credits.shift()
    }
  }

  function process(id,t,op,a,b,c) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      const invoice = {name:a, due:b, balance:c}
      bills.set(a, invoice)
      open.push(invoice)
    } else if (op === 'pay') {
      const p = {credit:a, remaining:a, pieces:[]}
      paid.set(id,p)
      credits.push(p)
    } else {
      const p = paid.get(a)
      if (!p) return 'missing'
      if (b > p.remaining) return 'excess'
      p.remaining -= b
      const unused = Math.min(p.credit,b)
      if (unused && unused === p.credit) credits.splice(credits.indexOf(p),1)
      p.credit -= unused
      b -= unused
      while (b) {
        const piece = p.pieces.at(-1)
        const n = Math.min(piece.n,b)
        if (!piece.invoice.balance) open.push(piece.invoice)
        piece.invoice.balance += n
        piece.n -= n
        b -= n
        if (!piece.n) p.pieces.pop()
      }
    }
    allocate()
    return 'ok'
  }

  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const id = event[0]
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id,process(...event)])
  }
  const invoices = Array.from(bills, ([name,i]) => [name,i.balance]).sort(byName)
  const payments = Array.from(paid, ([id,p]) => {
    const totals = new Map()
    for (const {invoice:{name},n} of p.pieces)
      totals.set(name, (totals.get(name) ?? 0) + n)
    return [id,p.credit,[...totals].sort(byName)]
  })
  return {log,invoices,payments}
}
