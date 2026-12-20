import {fitCarrier} from './carrier-fit.js'
import {quote} from './carrier-rate.js'

const card=document.querySelector('#shipping')
const status=card.querySelector('[role=status]')
const result=card.querySelector('output')
const money=n=>'$'+(n/100).toFixed(2)
try{
 const row=await (await fetch('/shipping.json')).json()
 const initial=fitCarrier(row)
 const q=initial.question
 const buttons=[]
 for(const expected of [q.candidateCents,q.otherCents]){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=money(expected)
  button.setAttribute('aria-pressed','false')
  buttons.push(button)
  card.querySelector('.round-options').append(button)
  button.addEventListener('click',()=>{
   const quotes=[...row.quotes,{shipment:q.shipment,expected}]
   const fit=fitCarrier({...row,quotes})
   const t=fit.candidate
   for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
   const correct=quotes.filter(x=>quote(t,x.shipment)===x.expected).length
   result.textContent=correct+' of '+quotes.length+' quotes match'
   status.textContent='Proposed minimum '+money(t.minimum)+', zone 0 base '+money(t.zones[0])+', '+t.included+' free steps. '+(fit.solutionsFound>1?'Multiple fits remain.':'Verify on fresh quotes.')
  })
 }
 result.textContent=initial.initial+' of '+row.quotes.length+' matched before repair'
 status.textContent=initial.solutionsFound+' settings fit all '+row.quotes.length+'. Choose a price to rerun the solver.'
}catch{
 status.textContent='Unable to load the example. Run mr-bugsy-repair carriers demo locally.'
}
