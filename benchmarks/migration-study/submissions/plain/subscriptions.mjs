const plans = {
  basic: { monthly: 1200, included: 100, block: 20, minimum: 1 },
  pro: { monthly: 3500, included: 400, block: 12, minimum: 3 }
}

function price(segment, days) {
  const plan = plans[segment.plan]
  const seats = Math.max(plan.minimum, segment.seats)
  const base = Math.round(plan.monthly * seats * segment.length / days)
  const allowance = Math.floor(plan.included * seats * segment.length / days)
  const extra = Math.max(0, segment.units - allowance)
  const usage = Math.ceil(extra / 10) * plan.block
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
  const base = lines.reduce((sum, line) => sum + line.base, 0)
  const discount = Math.min(input.limit, Math.round(base * input.percent / 100))

  const taxable = gross - discount
  const tax = Math.round(taxable * input.taxBps / 10000)
  const credit = Math.min(input.credit, taxable + tax)
  return { lines, discount, tax, due: taxable + tax - credit, carry: input.credit - credit }
}
