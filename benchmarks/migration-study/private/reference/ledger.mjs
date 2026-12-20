export function run({ rates, minimum, feeBps, accounts, events, daily }) {
  const balances = accounts.map(({id, balance}) => ({ id, balance }))
  const owner = id => balances.find(a => a.id === id)
  const posted = []
  const outcomes = []
  let fees = 0
  for (const e of events) {
    if (e.type === 'reverse') {
      const t = posted.find(p => p.id === e.ref && !p.voided)
      if (!t) outcomes.push('ignored')
      else {
        owner(t.account).balance += t.value
        if (t.day === e.day) {
          owner(t.account).balance += t.cost
          fees -= t.cost
        }
        t.voided = true
        outcomes.push('reversed')
      }
      continue
    }
    const a = owner(e.account)
    const value = Math.round(e.amount * rates[e.currency] / 10000)
    const cost = Math.max(minimum, Math.ceil(value * feeBps / 10000))
    let total = value
    for (const p of posted) {
      if (p.account === e.account && p.day === e.day && !p.voided) total += p.value
    }
    if (total > daily) outcomes.push('limit')
    else if (a.balance < value + cost) outcomes.push('funds')
    else {
      posted.push({ ...e, value, cost })
      a.balance -= value + cost
      fees += cost
      outcomes.push('paid')
    }
  }
  return { balances, fees, outcomes }
}
