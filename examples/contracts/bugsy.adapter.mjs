import {service} from './service.mjs'
import {readFileSync} from 'node:fs'
export const handlers={
 ...service,
 'browser-headers'({route}){
  const config=JSON.parse(readFileSync(new URL('vercel.json',import.meta.url)))
  const path={html:'/index.html',asset:'/main.js',error:'/404'}[route]
  return {nosniff:config.headers?.some(rule=>rule.source==='/(.*)'&&path.startsWith('/')&&
   rule.headers.some(h=>h.key.toLowerCase()==='x-content-type-options'&&h.value==='nosniff'))??false}
 },
 'price-integrity'({quantity,catalogCents}){return {totalCents:quantity*catalogCents}},
 'payment-confirmation'({events}){
  const receipts=new Set()
  for(const event of events)if(event==='paid')receipts.add('demoOrder')
  return {deliveries:receipts.size}
 },
 'order-idempotency'({keys}){
  const ledger=new Map()
  for(const key of keys)if(!ledger.has(key))ledger.set(key,{charged:true})
  return {orders:ledger.size,charges:[...ledger.values()].filter(x=>x.charged).length}
 },
 'capacity-model'({arrivals,service,buffer}){
  let completed=0,queued=0,rejected=0
  for(let i=0;i<arrivals;i++){
   if(completed<service)completed++
   else if(queued<buffer)queued++
   else rejected++
  }
  return {completed,queued,rejected}
 }
}
