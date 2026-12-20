const plans = {
  basic: { monthly: 1200, included: 100, block: 20 },
  pro: { monthly: 3500, included: 400, block: 12 }
}

function price(segment, days) {
  const plan = plans[segment.plan]
  const fraction = segment.length / days
  const seats = Math.max(1, segment.seats)
  const base = Math.round(plan.monthly * fraction * seats)
  const allowance = Math.round(plan.included * seats * fraction)
  const extra = Math.max(0, segment.units - allowance)
  const usage = Math.floor(extra / 10) * plan.block
  return { start: segment.start, base, usage }
}

function segments({ days, events, plan, seats }) {
  let active = { start: 1, plan, seats, units: 0 }
  const result = []
  for (const e of events) {
    if (e.type === 'use') {
      active.units += e.units
    } else {
      if (active.start < e.day) result.push({ ...active, length: e.day - active.start })
      active = { start: e.day, plan: e.plan, seats: e.seats, units: 0 }
    }
  }
  result.push({ ...active, length: days + 1 - active.start })
  return result
}

export function run(input) {
  const lines = segments(input).map(s => price(s, input.days))
  const gross = lines.reduce((sum, line) => sum + line.base + line.usage, 0)
  const discount = Math.min(input.limit, Math.round(gross * input.percent / 100))
  const credit = Math.min(input.credit, gross - discount)
  const tax = Math.round((gross - discount - credit) * input.taxBps / 10000)
  return { lines, discount, tax, due: gross - discount + tax - credit, carry: input.credit - credit }
}
