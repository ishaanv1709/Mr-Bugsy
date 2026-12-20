export function run({events,period,base,first,low,high}) {
  const log = [], seen = new Set()
  const uses = new Map()
  let last=-1, closed=-1
  function process(id,t,op,a,b,c,d) {
    last = Math.floor(t/period)
    if (op==='close') {
      if (a<=closed) return 'closed'
      if (a>=last) return 'open'
      closed=a
    } else if (op==='use') {
      if (a>t) return 'future'
      const k = Math.floor(a/period)
      if (k<=closed) return 'closed'
      uses.set(id,{k,n:b})
    } else {
      const x = uses.get(a)
      if (!x) return 'missing'
      if (x.k<=closed) return 'closed'
      if (x.n+b<=0) return 'negative'
      x.n += b
    }
    return 'ok'
  }
  for (const event of [...events].sort((x,y)=>x[1]-y[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  const totals = Array(last+1).fill(0)
  for (const {k,n} of uses.values()) totals[k]+=n
  let carry=0
  const windows = totals.map((n,k)=>{
    const extra=Math.max(0,n-base-carry)
    const cents=Math.min(extra,first)*low+Math.max(0,extra-first)*high
    const out=base-Math.min(base,Math.max(0,n-carry))
    const row=[k,k<=closed,n,carry,out,cents]
    carry=out
    return row
  })
  return {log,windows}
}

