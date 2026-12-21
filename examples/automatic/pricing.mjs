export function calculateTotal(quantity,catalogCents){
 return quantity*catalogCents
}
export function countDeliveries(events){
 return Number(events.includes('paid'))
}
export function processOrders({keys}){
 const ledger=new Set(keys)
 return {orders:ledger.size,charges:ledger.size}
}
export function simulateQueue(arrivals,service,buffer){
 let completed=0,queued=0,rejected=0
 for(let i=0;i<arrivals;i++){
  if(completed<service)completed++
  else if(queued<buffer)queued++
  else rejected++
 }
 return {completed,queued,rejected}
}
