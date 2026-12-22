import * as original from './fieldlight/original/model.js'
import * as repaired from './fieldlight/repaired/model.js'
const $=id=>document.getElementById(id)
let run=null,fixed=false,done=false,restored=false,lesson=false,report
function review(app){
 const order=app.purchase(run.name,run.news,run.online)
 const result=app.refresh(order,true)
 return {message:app.receipt(order),enrolled:result.enrolled,newsletter:order.newsletter,charge:order.charge,order,result}
}
function render(){
 const studio=$('studio')
 $('old').setAttribute('aria-pressed',!fixed)
 $('fixed').setAttribute('aria-pressed',fixed)
 $('replay').disabled=!run
 $('download').disabled=!run
 if(!run){
 studio.innerHTML='<h2>After the sun sets</h2><p>Landscape photography · 8 lessons · $49</p><label>Learner<select id="name"><option>Maya</option><option>Alex</option></select></label><label><input type="checkbox" id="news"> Send me weekly photography tips</label><label>Course service<select id="service"><option value="offline">Temporarily offline</option><option value="online">Online</option></select></label><button id="pay">Buy course · $49</button>'
 $('pay').onclick=()=>{run={name:$('name').value,news:$('news').checked,online:$('service').value==='online'};restored=run.online;done=fixed;render()}
 $('events').textContent='No payment yet. Try checking out with weekly tips turned off.'
 $('score').textContent='Your before and after results will appear here.'
 $('results-course').replaceChildren()
 return
 }
 const first=review(original),second=done?review(repaired):null,view=fixed?second:first
 const state=restored?view.result:view.order
 studio.innerHTML=lesson?'<h2>Lesson 1 · Blue hour</h2><p>Set up before sunset. Use a tripod and compare a one-second exposure with a four-second exposure.</p>':'<h2>Thanks, '+run.name+'</h2><p>Payment received · $49</p><strong id="message">'+(fixed?repaired:original).receipt(state)+'</strong><p id="access">'+(state.enrolled?'Lesson 1 unlocked':'Course locked')+'</p><p>Weekly tips · '+(state.newsletter?'On':'Off')+'</p>'+(!restored?'<button id="restore">Restore course service</button>':'')+(state.enrolled?'<button id="start">Start lesson 1</button>':'')
 if($('restore'))$('restore').onclick=()=>{restored=true;render()}
 if($('start'))$('start').onclick=()=>{lesson=true;render()}
 $('events').innerHTML='<ol><li>Payment accepted · $49</li><li>Enrollment at checkout · '+(view.order.enrolled?'Active':view.order.pending?'Queued':'Not saved')+'</li><li>Confirmation · '+view.message+'</li><li>Tips requested · '+(run.news?'Yes':'No')+' / Saved · '+(view.newsletter?'Yes':'No')+'</li>'+(restored&&!run.online?'<li>Service restored · '+(state.enrolled?'Access granted':'Still locked')+'</li>':'')+'</ol>'
 const specs=[
 ['FDE · Course access','Enrollment after service returns','Save the paid enrollment and retry it when the service returns.',v=>v.enrolled?'Unlocked':'Locked','Unlocked'],
 ['Product · Confirmation','Message immediately after checkout','Use the enrollment status to decide whether to show “Course ready”.',v=>v.message,run.online?'Course ready':'Payment received · Preparing your course'],
 ['Privacy · Email preference','Saved weekly tips setting','Save the learner’s actual checkbox choice.',v=>v.newsletter?'On':'Off',run.news?'On':'Off']]
 const rows=specs.map(([name,check,fix,get,expected])=>({name,check,fix,expected,before:get(first),after:second?get(second):null}))
 report={scope:'Local simulation. The table runs a recovery probe even if you have not restored the service manually.',run,rows}
 const failures=rows.filter(r=>r.before!==r.expected).length
 $('score').textContent=failures+' mismatches before'+(done?' · '+rows.filter(r=>r.after!==r.expected).length+' after':'')
 $('results-course').innerHTML='<p>Includes an automatic service recovery check.</p>'+rows.map(r=>'<details open><summary>'+r.name+'</summary><p>'+r.check+' · Expected '+r.expected+'</p><div class="evidence '+((done?r.after:r.before)===r.expected?'pass':'')+'">Before · '+r.before+(done?'<br>After · '+r.after:'')+'</div><p>'+r.fix+'</p></details>').join('')
}
$('replay').onclick=()=>{fixed=done=restored=true;lesson=false;render()}
$('old').onclick=()=>{fixed=lesson=false;render()}
$('fixed').onclick=()=>{fixed=done=true;lesson=false;render()}
$('startover').onclick=()=>{run=null;fixed=done=restored=lesson=false;render()}
$('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='fieldlight.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
render()
if(['#question','#proof','#native','#examples'].includes(location.hash)){$('archive').open=true;document.querySelector(location.hash).scrollIntoView()}
