export function run({events,period,base,first,low,high}) {
  const log = [], seen = new Set()
  const records = new Map(), totals = []
  let closed = -1, last = -1

  function process(id,t,op,a,b) {
    if (op === 'use') {
      if (a > t) return 'future'
      const k = Math.floor(a/period)
      if (k <= closed) return 'closed'
      records.set(id,{k,units:b})
      totals[k] = (totals[k] ?? 0) + b
    } else if (op === 'adjust') {
      const record = records.get(a)
      if (!record) return 'missing'
      if (record.k <= closed) return 'closed'
      if (record.units + b < 0) return 'negative'
      record.units += b
      totals[record.k] += b
    } else {
      if (a <= closed) return 'closed'
      if (a >= last) return 'open'
      closed = a
    }
    return 'ok'
  }

  for (const event of events.toSorted((a,b) => a[1]-b[1])) {
    const [id,t] = event
    if (seen.has(id)) continue
    seen.add(id)
    last = Math.floor(t/period)
    log.push([id,process(...event)])
  }

  // Carry depends only on final corrected service totals.
  const windows = []
  let carry = 0
  for (let k = 0; k <= last; k++) {
    const units = totals[k] ?? 0
    const afterCarry = Math.max(0,units-carry)
    const unused = Math.max(0,base-afterCarry)
    const extra = Math.max(0,afterCarry-base)
    const cents = Math.min(extra,first)*low + Math.max(0,extra-first)*high
    windows.push([k,k<=closed,units,carry,unused,cents])
    carry = unused
  }
  return {log,windows}
}
