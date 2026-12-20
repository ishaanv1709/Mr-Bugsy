async function start(){
 const panel=document.querySelector('#question')
 const status=panel.querySelector('[role="status"]')
 try{
  const response=await fetch('/rounding.json')
  if(!response.ok)throw Error()
  const {row,q,decisions}=await response.json()
  const output=panel.querySelector('output')
  const actions=panel.querySelector('.round-options')
  const buttons=[]
  for(const outcome of decisions){
   const button=document.createElement('button')
   button.type='button'
   button.textContent=outcome.expected+' credits'
   button.setAttribute('aria-pressed','false')
   button.addEventListener('click',()=>{
    for(const option of buttons)option.setAttribute('aria-pressed',String(button===option))
    output.textContent=outcome.candidate
    status.textContent=outcome.matched+' of '+(row.examples.length+1)+' examples match. Review this candidate before using it.'
   })
   buttons.push(button)
   actions.append(button)
  }
  panel.querySelector('[data-usage]').textContent=q.input.x
  status.textContent='Choose an approved answer to see the revised formula.'
 }catch{
  status.textContent='The replay could not load. Open the saved examples below.'
 }
}
start()
