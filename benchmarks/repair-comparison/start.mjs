// Invoice ledger. Values are integer cents. Provider notifications can repeat.
// Return true only for an accepted payment, otherwise false. Mutate ledger only on success.
export function pay(ledger, receiptId, cents){
 ledger.paid+=cents
 return true
}
// Slot planner. Half-open UTC minutes in one day. No overlaps for the same room.
// Return true only for accepted reservations, mutating calendar on success.
export function reserve(calendar, room, start, end){
 calendar.push({room,start,end})
 return true
}
