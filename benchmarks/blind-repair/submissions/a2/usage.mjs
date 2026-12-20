export function run({events, period, base, first, low, high}) {
  const log = [], seen = new Set()
  const uses = new Map(), windows = []
  let closed = -1, last = -1

  function process(id, t, op, a, b) {
    last = Math.floor(t / period)
    if (op === 'close') {
      if (a <= closed) return 'closed'
      if (a >= last) return 'open'
      closed = a
    } else if (op === 'use') {
      if (a > t) return 'future'
      const k = Math.floor(a / period)
      if (k <= closed) return 'closed'
      uses.set(id, {k, units: b})
    } else {
      const record = uses.get(a)
      if (!record) return 'missing'
      if (record.k <= closed) return 'closed'
      if (record.units + b < 0) return 'negative'
      record.units += b
    }
    return 'ok'
  }

  for (const event of events.toSorted((x, y) => x[1] - y[1])) {
    const [id, t] = event
    if (seen.has(id)) continue
    seen.add(id)
    log.push([id, process(...event)])
  }

  const totals = Array(last + 1).fill(0)
  for (const {k, units} of uses.values()) totals[k] += units
  let carry = 0
  for (const [k, units] of totals.entries()) {
    const need = Math.max(0, units - carry)
    const left = Math.max(0, base - need)
    const extra = Math.max(0, need - base)
    const cheap = Math.min(extra, first)
    windows.push([k, k <= closed, units, carry, left, cheap * low + (extra - cheap) * high])
    carry = left
  }
  return {log, windows}
}
