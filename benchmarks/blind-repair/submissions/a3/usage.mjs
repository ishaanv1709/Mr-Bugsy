export function run({events, period, base, first, low, high}) {
  const uses = new Map()
  const index = time => Math.floor(time / period)
  let last = -1, closed = -1

  function process(id, t, op, a, b) {
    last = index(t)
    if (op === 'close') {
      if (a <= closed) return 'closed'
      if (a >= last) return 'open'
      closed = a
    } else if (op === 'use') {
      if (a > t) return 'future'
      if (index(a) <= closed) return 'closed'
      uses.set(id, {k:index(a), units:b})
    } else {
      const use = uses.get(a)
      if (!use) return 'missing'
      if (use.k <= closed) return 'closed'
      if (use.units + b < 0) return 'negative'
      use.units += b
    }
    return 'ok'
  }

  const log = [], seen = new Set()
  for (const event of events.toSorted((a, b) => a[1] - b[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const totals = Array(last + 1).fill(0)
  for (const {k, units} of uses.values()) totals[k] += units
  let carry = 0
  const windows = totals.map((units, k) => {
    const incoming = carry
    const net = Math.max(0, units - incoming) - base
    carry = Math.max(0, -net)
    const extra = Math.max(0, net)
    const cents = Math.min(extra, first) * low + Math.max(0, extra - first) * high
    return [k, k <= closed, units, incoming, carry, cents]
  })
  return {log, windows}
}
