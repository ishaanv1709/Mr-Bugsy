export function run({events,}) {
  const log = [], seen = new Set()
  const invoices=[], payments=[]
  function process(id,t,op,a,b,c,d) {
    if (op==='bill') invoices.push([a,c])
    if (op==='pay') {
      const allocations=[]
      for (const invoice of invoices) {
        const amount=Math.min(a,invoice[1])
        if (amount) allocations.push([invoice[0],amount])
        a-=amount
        invoice[1]-=amount
      }
      payments.push([id,a,allocations])
    }
    if (op==='refund') {
      const p=payments.find(row=>row[0]===a)
      if (!p) return 'missing'
      p[1]-=b
    }
    return 'ok'
  }
  for (const event of events) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  return {log,invoices,payments}
}

