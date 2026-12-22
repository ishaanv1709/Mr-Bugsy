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
   button.textContent=outcome.expected+' credits · '+(outcome.expected===3?'Round down':'Round to nearest')
   button.setAttribute('aria-pressed','false')
   button.addEventListener('click',()=>{
    for(const option of buttons)option.setAttribute('aria-pressed',String(button===option))
    panel.querySelector('#answer').textContent=outcome.expected;output.textContent=outcome.candidate
    status.textContent='At 35 units, you chose '+outcome.expected+' credits. Only this formula matches all five examples.'
   })
   buttons.push(button)
   actions.append(button)
  }
  panel.querySelector('[data-usage]').textContent=q.input.x
  status.textContent='Your choice will rule out one of the two formulas.'
 }catch{
  status.textContent='The replay could not load. Open the saved examples below.'
 }
}
start()
