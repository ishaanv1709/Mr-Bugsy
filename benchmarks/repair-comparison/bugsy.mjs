// Invoice ledger. Values are integer cents. Provider notifications can repeat.
// Return true only for an accepted payment, otherwise false. Mutate ledger only on success.
export function pay(ledger, receiptId, cents) {
  if (typeof receiptId !== 'string' || !receiptId.trim() || ledger.receipts.has(receiptId)) {
    return false
  }
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > ledger.total - ledger.paid) {
    return false
  }

  ledger.receipts.add(receiptId)
  ledger.paid += cents
  return true
}

// Slot planner. Half-open UTC minutes in one day. No overlaps for the same room.
// Return true only for accepted reservations, mutating calendar on success.
export function reserve(calendar, room, start, end) {
  if (typeof room !== 'string' || !room.trim()) return false
  if (!Number.isInteger(start) || !Number.isInteger(end) ||
      start < 0 || start >= end || end > 1440) {
    return false
  }
  if (calendar.some(slot => slot.room === room && start < slot.end && slot.start < end)) {
    return false
  }

  calendar.push({ room, start, end })
  return true
}
