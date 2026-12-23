import * as original from './fieldlight/original/model.js'
import * as repaired from './fieldlight/repaired/model.js'
const $=id=>document.getElementById(id)
let run=null,fixed=false,lesson=false,report,first,second,timer,phase='idle'
function activity(detail){document.dispatchEvent(new CustomEvent('bugsy:activity',{detail}))}
function payment(name,news){
 activity('demo_start')
 run={name,news,charge:49}
 fixed=false
 phase='paid'
 render()
 timer=setTimeout(()=>{
  first=attempt(original)
  phase='interrupted'
  render()
  timer=setTimeout(()=>{
   first.result=original.refresh(first.order,true)
   phase='reviewed'
   render()
  },950)
 },750)
}
function attempt(app){
 const order=app.purchase(run.name,run.news,false)
 return {order,message:app.receipt(order),newsletter:order.newsletter}
}
function replay(){
 if(phase!=='reviewed')return
 phase='retrying'
 fixed=true
 lesson=false
 second=attempt(repaired)
 render()
 timer=setTimeout(()=>{
  second.result=repaired.refresh(second.order,true)
  phase='reviewed'
  render()
  if(second.result.enrolled)activity('demo_complete')
 },1100)
}
function render(){
 const studio=$('studio')
 const ready=phase==='reviewed'
 $('old').disabled=!ready
 $('fixed').disabled=!ready||!second
 $('old').setAttribute('aria-pressed',!fixed)
 $('fixed').setAttribute('aria-pressed',fixed)
 $('replay').disabled=!ready
 $('download').disabled=!ready
 $('results-course').replaceChildren()
 $('score').textContent='Your before and after results will appear here.'
 if(!run){
 studio.innerHTML='<h2>After the sun sets</h2><p>Landscape photography · 8 lessons · $49</p><label>Learner<select id="name"><option>Maya</option><option>Alex</option></select></label><label><input type="checkbox" id="news"> Send me weekly photography tips</label><button id="pay">Buy course · $49</button>'
 $('pay').onclick=()=>payment($('name').value,$('news').checked)
 $('events').textContent='Your payment receipt and enrollment history will appear here.'
 return
 }
 studio.innerHTML='<h2>Thanks, '+run.name+'</h2><p>Payment received · $49</p>'
 if(phase==='paid'){
 studio.innerHTML+='<strong role="status">Setting up your course…</strong>'
 $('events').textContent='Payment accepted · $49. Enrollment request sent.'
 return
 }
 const view=fixed?second:first,state=view.result||view.order
 studio.innerHTML=lesson?'<h2>Lesson 1 · Blue hour</h2><p>Set up before sunset. Use a tripod and compare a one-second exposure with a four-second exposure.</p>':studio.innerHTML+'<strong id="message">'+(fixed?repaired:original).receipt(state)+'</strong><p id="access">'+(state.enrolled?'Lesson 1 unlocked':'Course locked')+'</p><p>Weekly tips · '+(state.newsletter?'On':'Off')+'</p>'+(state.enrolled?'<button id="start">Start lesson 1</button>':'')
 if($('start'))$('start').onclick=()=>{lesson=true;render();activity('demo_lesson')}
 $('events').innerHTML='<ol><li>Payment accepted · $49</li><li>Enrollment timed out · '+(view.order.pending?'Saved for retry':'Request lost')+'</li><li>Confirmation · '+view.message+'</li><li>Tips requested · '+(run.news?'Yes':'No')+' / Saved · '+(view.newsletter?'Yes':'No')+'</li><li>'+(ready?(state.enrolled?'Automatic retry succeeded · Access granted':'Enrollment service recovered · No retry scheduled'):fixed?'Retrying the saved request…':'Checking course access…')+'</li></ol>'
 if(!ready){$('score').textContent=fixed?'Replaying enrollment without another charge…':'Checking the paid order…';return}
 const done=!!second
 const specs=[
 ['FDE · Course access','Enrollment after service returns','Save the paid enrollment and retry it when the service returns.',v=>v.result.enrolled?'Unlocked':'Locked','Unlocked'],
 ['Product · Confirmation','Message immediately after checkout','Use the enrollment status to decide whether to show “Course ready”.',v=>v.message,'Payment received · Preparing your course'],
 ['Privacy · Email preference','Saved weekly tips setting','Save the learner’s actual checkbox choice.',v=>v.newsletter?'On':'Off',run.news?'On':'Off']]
 const rows=specs.map(([name,check,fix,get,expected])=>({name,check,fix,expected,before:get(first),after:second?get(second):null}))
 report={scope:'Local simulation. A single payment and a background enrollment timeout. Replay uses the same learner and preferences.',run,rows,original:first,repaired:second||null}
 const failures=rows.filter(r=>r.before!==r.expected).length
 $('score').textContent=failures+' mismatches before'+(done?' · '+rows.filter(r=>r.after!==r.expected).length+' after':'')
 $('results-course').innerHTML='<p>Includes an automatic service recovery check.</p>'+rows.map(r=>'<details open><summary>'+r.name+'</summary><p>'+r.check+' · Expected '+r.expected+'</p><div class="evidence '+((done?r.after:r.before)===r.expected?'pass':'')+'">Before · '+r.before+(done?'<br>After · '+r.after:'')+'</div><p>'+r.fix+'</p></details>').join('')
}
$('replay').onclick=replay
$('old').onclick=()=>{fixed=lesson=false;render()}
$('fixed').onclick=()=>{fixed=true;lesson=false;render()}
$('startover').onclick=()=>{clearTimeout(timer);run=first=second=report=null;fixed=lesson=false;phase='idle';render()}
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='fieldlight.json';a.click();activity('report_download');setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
render()
if(['#question','#proof','#native','#examples'].includes(location.hash)){$('archive').open=true;document.querySelector(location.hash).scrollIntoView()}
