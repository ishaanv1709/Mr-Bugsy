export function run({events,stock}) {
  const log = [], seen = new Set()
  const free=stock.map(row=>row.slice()), orders=[]
  const find=(w,s)=>free.find(row=>row[0]===w && row[1]===s)
  function process(id,t,op,a,b,c,d) {
    if (op==='receive') {
      const row=find(a,b)
      if (!row) return 'unsupported'
      row[2]+=c
    } else if (op==='order') {
      for (const [sku,n] of b) {
        const row=find(a,sku)
        if (!row) return 'unsupported'
        if (row[2]<n) {
          orders.push([id,a,'queued',b])
          return 'queued'
        }
        row[2]-=n
      }
      orders.push([id,a,'held',b])
    } else {
      const i=orders.findIndex(row=>row[0]===a)
      if (i<0) return 'missing'
      orders.splice(i,1)
    }
    return 'ok'
  }
  for (const event of events) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  return {log,free,orders}
}

