export function run({ days, plan, seats, events, percent, limit, taxBps, credit }) {
  const lines = []
  let start = 1, units = 0, rent = 0, metered = 0
  function close(end) {
    const n = end - start
    const premium = plan === 'pro'
    const billed = Math.max(premium ? 3 : 1, seats)
    const base = Math.round((premium ? 3500 : 1200) * n * billed / days)
    const free = Math.floor((premium ? 400 : 100) * n * billed / days)
    const usage = Math.ceil(Math.max(0, units - free) / 10) * (premium ? 12 : 20)
    rent += base
    metered += usage
    lines.push({ start, base, usage })
    units = 0
    start = end
  }
  for (let day = 1; day <= days; day++) {
    for (const e of events) {
      if (e.day !== day) continue
      if (e.type === 'use') units += e.units
      else {
        if (day !== start) close(day)
        plan = e.plan
        seats = e.seats
      }
    }
  }
  close(days + 1)
  const discount = Math.min(limit || Infinity, Math.round(rent * percent / 100))
  const net = rent + metered - discount
  const tax = Math.round(net * taxBps / 10000)
  const balance = net + tax - credit
  return { lines, discount, tax, due: Math.max(balance, 0), carry: Math.max(0, -balance) }
}
