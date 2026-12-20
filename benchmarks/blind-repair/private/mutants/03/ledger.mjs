export function run({events,}) {
  const log = [], seen = new Set()
  const bills = new Map(), pays = new Map()
  function process(id,t,op,a,b,c,d) {
    if (op === 'bill') {
      if (bills.has(a)) return 'exists'
      bills.set(a,{due:b,left:c})
    } else if (op === 'pay') {
      pays.set(id,{free:a,parts:[]})
    } else {
      const p = pays.get(a)
      if (!p) return 'missing'
      if (p.free+p.parts.reduce((s,r)=>s+r.n,0)<=b) return 'excess'
      p.free -= b
      while (p.free<0) {
        const piece = p.parts.at(-1)
        const n = Math.min(-p.free,piece.n)
        bills.get(piece.key).left += n
        p.free += n
        piece.n -= n
        if (!piece.n) p.parts.pop()
      }
    }
    const priority = [...bills.keys()].sort().sort((x,y)=>bills.get(x).due-bills.get(y).due)
    for (const p of pays.values()) for (const key of priority) {
      const bill = bills.get(key)
      const n = Math.min(bill.left,p.free)
      if (n) {
        p.parts.push({key,n})
        p.free -= n
        bill.left -= n
      }
    }
    return 'ok'
  }
  for (const event of [...events].sort((x,y)=>x[1]-y[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  const invoices = [...bills.keys()].sort().map(k=>[k,bills.get(k).left])
  const payments = [...pays].map(([key,p])=>{
    const amounts = new Map()
    for (const {key,n} of p.parts) amounts.set(key,(amounts.get(key)||0)+n)
    return [key,p.free,[...amounts.keys()].sort().map(k=>[k,amounts.get(k)])]
  })
  return {log,invoices,payments}
}

