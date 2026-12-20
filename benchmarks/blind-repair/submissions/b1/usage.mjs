export function run({period,base,first,low,high,events}) {
  const records = new Map()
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
      records.set(id,{k,units:b})
    } else {
      const use = records.get(a)
      if (!use) return 'missing'
      if (use.k <= closed) return 'closed'
      if (use.units+b < 0) return 'negative'
      use.units += b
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

  const totals = Array(last+1).fill(0)
  for (const {k,units} of records.values()) totals[k] += units
  let carry = 0
  const windows = totals.map((units,k) => {
    const incoming = carry
    const afterCarry = Math.max(0,units-incoming)
    carry = Math.max(0,base-afterCarry)
    const extra = Math.max(0,afterCarry-base)
    const cents = Math.min(first,extra)*low + Math.max(0,extra-first)*high
    return [k,k <= closed,units,incoming,carry,cents]
  })
  return {log,windows}
}
