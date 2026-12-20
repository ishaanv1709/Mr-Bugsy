export function run({period,base,first,low,high,events}) {
  const log = [], seen = new Set(), uses = new Map()
  const index = time => Math.floor(time / period)
  let closed = -1, last = -1
  function process(id,t,op,a,b) {
    if (op === 'close') {
      if (a <= closed) return 'closed'
      if (a >= last) return 'open'
      closed = a
    } else if (op === 'use') {
      if (a > t) return 'future'
      if (index(a) <= closed) return 'closed'
      uses.set(id,{k:index(a),units:b})
    } else {
      const use = uses.get(a)
      if (!use) return 'missing'
      if (use.k <= closed) return 'closed'
      if (use.units + b < 0) return 'negative'
      use.units += b
    }
    return 'ok'
  }
  for (const event of [...events].sort((a,b) => a[1]-b[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    last = index(event[1])
    log.push([event[0],process(...event)])
  }
  const totals = Array(last+1).fill(0)
  for (const {k,units} of uses.values()) totals[k] += units
  let carry = 0
  const windows = totals.map((units,k) => {
    const incoming = carry
    const used = Math.max(0,units-incoming)
    carry = Math.max(0,base-used)
    const extra = Math.max(0,used-base)
    const cents = Math.min(first,extra)*low + Math.max(0,extra-first)*high
    return [k,k<=closed,units,incoming,carry,cents]
  })
  return {log,windows}
}
