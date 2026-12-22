const el=id=>document.getElementById(id)
const booking={id:1042,seats:['A12','A13'],unit:40,email:'maya@example.invalid'}
const original={retry:false,shortcut:false,privateShare:false}
const repaired={retry:true,shortcut:true,privateShare:true}
function checkout(policy,attempts){
 const receipts=new Map()
 for(let n=0;n<attempts;n++){
  const key=policy.retry?booking.id:n
  if(!receipts.has(key))receipts.set(key,booking.unit*booking.seats.length)
 }
 return '$'+[...receipts.values()].reduce((a,b)=>a+b,0)+' charged'
}
function ticketPage(policy,where){
 const actions=where==='My bookings'?['View tickets','Share']:['Browse shows']
 if(!where.startsWith('My')&&policy.shortcut)actions.unshift('View tickets')
 return actions
}
function ticketCopy(policy,owner){
 const ticket={show:'Midnight Radio',seat:'A13'}
 if(owner||!policy.privateShare)ticket.email=booking.email
 return ticket
}
const checks=[
 {lens:'Forward-Deployed Engineering (FDE)',title:'One booking, two charges',story:'Two seats cost $40 each. Your first payment went through, but the confirmation never arrived. Try paying again.',label:'Checkout attempts',options:['Retry once','Pay once','Retry twice'],expected:['$80 charged','$80 charged','$80 charged'],fix:'Reuse the same booking reference on every retry so the sample checkout records one payment.',run(app,i){return checkout(app,[2,1,3][i])}},
 {lens:'Product Engineering',title:'Paid, but where are the tickets?',story:'You’re outside the venue. The payment confirmation sends you back to the show listings. Can you open the tickets from this screen?',label:'Starting screen',options:['Payment confirmation','My bookings'],expected:['View tickets','View tickets'],fix:'Put “View tickets” first on the confirmation screen. Keep the existing route in My bookings.',run(app,i){return ticketPage(app,this.options[i])[0]}},
 {lens:'Security',title:'Sharing a seat also shares your email',story:'Your friend needs seat A13. Compare the shared ticket with your own copy. Only your personal copy should include your contact details.',label:'Ticket copy',options:['Shared with a friend','My own copy'],expected:['Email hidden','Email visible'],fix:'Leave the buyer’s email off the shared copy and keep it on their own receipt.',run(app,i){return ticketCopy(app,i===1).email?'Email visible':'Email hidden'}}
]
let selected=0,choice=0,preview=false
const evaluate=(check,app)=>check.options.map((input,i)=>{
 const actual=check.run(app,i),expected=check.expected[i]
 return {input,expected,actual,pass:actual===expected}
})
const baseline=checks.map(c=>evaluate(c,original))
let after=[null,null,null]
function rerun(i){after[i]=evaluate(checks[i],repaired)}
function load(i){
 selected=i;choice=0;preview=!!after[i]
 const c=checks[i]
 el('scenario').replaceChildren(...c.options.map((option,j)=>new Option(option,String(j))))
 document.querySelectorAll('.cases button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 for(const [id,key] of Object.entries({lens:'lens',issue:'title',context:'story',inputname:'label'}))el(id).textContent=c[key]
 render()
}
function render(){
 const i=selected,c=checks[i],tested=after[i],active=preview&&tested
 const row=(active?tested:baseline[i])[choice]
 el('before').setAttribute('aria-pressed',!active)
 el('after').disabled=!tested
 el('after').setAttribute('aria-pressed',!!active)
 el('badge').textContent=i===0?row.actual:i===1?'Paid':'Seat A13'
 const app=document.querySelector('.app')

 app.querySelector('small').textContent=i===2?row.input:'My booking'
 el('screen').innerHTML='<small></small><strong></strong>'
 el('screen').firstChild.textContent=['Seats at $40 each · '+row.input,'First available action','Buyer email'][i]
 el('screen').lastChild.textContent=i===2?(row.actual==='Email visible'?booking.email:'Hidden'):row.actual

 app.querySelector('.amount').textContent=i===2?'A13':'A12 + A13'
 if(i===1){
 const action=document.createElement('button')
 action.id='ticket-action'
 action.textContent=row.actual
 action.onclick=()=>{el('screen').firstChild.textContent=row.actual==='View tickets'?'Your tickets':'Show listings';action.replaceWith(row.actual==='View tickets'?'A12 + A13 · Ready to scan':'More concerts · Tickets not shown')}
 el('screen').lastChild.replaceWith(action)
 }
 el('prooftext').innerHTML='<div class="evidence '+(row.pass?'pass':'')+'"><b>'+(row.pass?'Matches expectation':'Mismatch')+'</b><br>Expected · '+row.expected+'<br>Observed · '+row.actual+(active?'<br>Before · '+baseline[i][choice].actual:'')+'</div><p><b>'+(tested?'Applied fix':'Proposed fix')+'</b> · '+c.fix+'</p>'
 el('repair').hidden=!!tested
 el('next').textContent=i===2?'See summary ↓':'Next finding →'
 const passed=after.filter(rows=>rows?.every(r=>r.pass)).length
 el('count').textContent=passed+' of 3 findings resolved'
 el('allfix').textContent=passed===3?'Run all checks again':'Apply all sample fixes & retest'
 el('ledger').replaceChildren()
 checks.forEach((c,j)=>{
 const section=document.createElement('details')
 const score=rows=>rows.filter(r=>r.pass).length+'/'+rows.length
 section.innerHTML='<summary>'+['Payment','Tickets','Privacy'][j]+' <span>'+score(baseline[j])+' → '+(after[j]?score(after[j]):'Not retested')+'</span></summary>'+baseline[j].map((r,k)=>'<p><b>'+r.input+'</b> · Expected '+r.expected+'<br>Before · '+r.actual+'<br>After · '+(after[j]?.[k].actual??'Not retested')+'</p>').join('')
 el('ledger').append(section)
 })
 el('conclusion').textContent=passed===3?'All seven sample outcomes now match. One $80 charge, tickets one tap away and a shared copy without your email.':'Open a row to compare every scenario. Scores show matching outcomes before and after each change.'
}
document.querySelectorAll('.cases button').forEach((b,i)=>b.onclick=()=>load(i))
el('scenario').onchange=e=>{choice=Number(e.target.value);render()}
el('before').onclick=()=>{preview=false;render()}
el('after').onclick=()=>{preview=true;render()}
el('repair').onclick=()=>{rerun(selected);preview=true;render();el('next').focus({preventScroll:true})}
el('next').onclick=()=>{if(selected<2){load(selected+1);document.querySelector('.cases').scrollIntoView()}else document.querySelector('.audit').scrollIntoView()}
el('allfix').onclick=()=>{checks.forEach((_,i)=>rerun(i));preview=true;render();el('ledger').firstChild.open=true}
el('resetcase').onclick=()=>{after=[null,null,null];load(0);el('case').scrollIntoView()}
el('savecase').onclick=()=>{
 const report={scope:'Browser simulation with fictional records. No production assurance.',booking:1042,findings:checks.map(({lens,title,fix},i)=>({lens,title,fix,applied:!!after[i],before:baseline[i],after:after[i]}))}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
 a.download='mr-bugsy-booking-1042.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
load(0)

function archive(){
 if(['#question','#proof','#native','#examples'].includes(location.hash)){
 el('archive').open=true
 el(location.hash.slice(1)).scrollIntoView()
 }
}
window.addEventListener('hashchange',archive)
archive()
