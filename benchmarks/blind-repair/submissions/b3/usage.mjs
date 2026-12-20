export function run({events,period,base,first,low,high}) {
  const uses = new Map()
  let last = -1, closed = -1
  function process(id,t,op,a,b) {
    last = Math.floor(t/period)
    if (op === 'close') {
      if (a <= closed) return 'closed'
      if (a >= last) return 'open'
      closed = a
    } else if (op === 'use') {
      if (a > t) return 'future'
      const k = Math.floor(a/period)
      if (k <= closed) return 'closed'
      uses.set(id,{k,units:b})
    } else {
      const record = uses.get(a)
      if (!record) return 'missing'
      if (record.k <= closed) return 'closed'
      if (record.units+b < 0) return 'negative'
      record.units += b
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
  const totals = Array(last+1).fill(0)
  for (const {k,units} of uses.values()) totals[k] += units
  let carry = 0
  const windows = totals.map((units,k) => {
    const incoming = carry
    const spent = Math.max(0,units-incoming)
    carry = Math.max(0,base-spent)
    const extra = Math.max(0,spent-base)
    const cents = Math.min(extra,first)*low + Math.max(0,extra-first)*high
    return [k,k<=closed,units,incoming,carry,cents]
  })
  return {log,windows}
}
