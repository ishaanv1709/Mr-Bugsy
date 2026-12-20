function quote(e, config) {
  const principal = Math.round(e.amount * config.rates[e.currency] / 10000)
  const fee = Math.max(config.minimum, Math.ceil(principal * config.feeBps / 10000))
  return { principal, fee }
}

export function run(config) {
  const accounts = new Map(config.accounts.map(a => [a.id, { ...a, spent: 0, day: 0 }]))
  const transfers = new Map()
  const outcomes = []
  let fees = 0
  for (const e of config.events) {
    if (e.type === 'reverse') {
      const tx = transfers.get(e.ref)
      if (!tx || tx.reversed) {
        outcomes.push('ignored')
        continue
      }
      const a = accounts.get(tx.account)
      a.balance += tx.principal
      // Only a same-day reversal refunds the fee and restores daily capacity.
      if (tx.day === e.day) {
        a.balance += tx.fee
        fees -= tx.fee
        a.spent -= tx.principal
      }
      tx.reversed = true
      outcomes.push('reversed')
      continue
    }
    const a = accounts.get(e.account)
    if (a.day !== e.day) {
      a.day = e.day
      a.spent = 0
    }
    const { principal, fee } = quote(e, config)
    if (a.spent + principal > config.daily) outcomes.push('limit')
    else if (a.balance < principal + fee) outcomes.push('funds')
    else {
      a.balance -= principal + fee
      a.spent += principal
      fees += fee
      transfers.set(e.id, { account: e.account, day: e.day, principal, fee })
      outcomes.push('paid')
    }
  }
  const balances = [...accounts.values()].map(({ id, balance }) => ({ id, balance }))
  return { balances, fees, outcomes }
}
