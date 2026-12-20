const byName = ([a],[b]) => a < b ? -1 : a > b ? 1 : 0

export function run({events}) {
  const bills = new Map(), accounts = new Map()
  const priority = []
  function process(id,t,op,a,b,c) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      const bill = {name:a, due:b, open:c}
      bills.set(a,bill)
      priority.push(bill)
      priority.sort((x,y) => x.due-y.due || byName([x.name],[y.name]))
    } else if (op === 'pay') {
      accounts.set(id,{remaining:a, credit:a, pieces:[]})
    } else {
      const p = accounts.get(a)
      if (!p) return 'missing'
      if (b > p.remaining) return 'excess'
      p.remaining -= b
      p.credit -= b
      while (p.credit < 0) {
        const piece = p.pieces.at(-1)
        const n = Math.min(-p.credit,piece.amount)
        piece.bill.open += n
        p.credit += n
        piece.amount -= n
        if (!piece.amount) p.pieces.pop()
      }
    }
    for (const p of accounts.values()) {
      if (!p.credit) continue
      for (const bill of priority) {
        if (!bill.open) continue
        const amount = Math.min(bill.open,p.credit)
        p.pieces.push({bill,amount})
        bill.open -= amount
        p.credit -= amount
        if (!p.credit) break
      }
    }
    return 'ok'
  }
  const seen = new Set(), log = []
  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const id = event[0]
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const invoices = Array.from(bills, ([name,bill]) => [name,bill.open]).sort(byName)
  const payments = Array.from(accounts, ([id,p]) => {
    const totals = new Map()
    for (const {bill,amount} of p.pieces) {
      totals.set(bill.name,(totals.get(bill.name) ?? 0)+amount)
    }
    return [id,p.credit,[...totals].sort(byName)]
  })
  return {log,invoices,payments}
}
