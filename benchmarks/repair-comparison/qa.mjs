function validId(value) {
  return typeof value === 'string' && value.trim().length > 0
}

// Integer cents. Record a receipt only after the payment passes all checks.
export function pay(ledger, receiptId, cents) {
  if (!validId(receiptId) || !Number.isSafeInteger(cents) || cents <= 0) return false
  if (!(ledger?.receipts instanceof Set) || ledger.receipts.has(receiptId)) return false
  const { total, paid } = ledger
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(paid) ||
      paid < 0 || cents > total - paid) return false

  ledger.receipts.add(receiptId)
  ledger.paid = paid + cents
  return true
}

// Half-open UTC minutes. Adjacent reservations may share an endpoint.
export function reserve(calendar, room, start, end) {
  if (!Array.isArray(calendar) || !validId(room)) return false
  if (!Number.isInteger(start) || !Number.isInteger(end) ||
      start < 0 || start >= end || end > 1440) return false
  if (calendar.some(slot => slot.room === room && start < slot.end && slot.start < end)) {
    return false
  }

  calendar.push({ room, start, end })
  return true
}
