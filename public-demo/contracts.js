import {scenarios} from './proof/scenarios.js'
import {autoHandlers} from './proof/auto-handlers.js'
import {evaluate,suite} from './proof/evaluate.js'
import * as pricing from './proof/pricing.js'
import * as service from './proof/service.js'
const root=document.querySelector('#proof')
const get=id=>root.querySelector('#'+id)
let config={},before,report,plan
const modules={'pricing.mjs':pricing,'fixtures/service.mjs':service}
async function run(){
 const handlers=autoHandlers(plan,path=>modules[path],()=>JSON.stringify(config))
 const rows={}
 for(const [id,list] of Object.entries(scenarios)){
  if(!handlers[id])continue
  rows[id]=[]
  for(const test of list)rows[id].push({value:await handlers[id](structuredClone(test.input))})
 }
 return {suite,rows}
}
function render(after){
 const s=report.summary
 get('proof-score').textContent=after?'59 → '+s.passed+' / 60':s.passed+' / 60'
 get('proof-title').textContent=after?'All three responses passed the retest.':'Three responses lacked a browser safeguard.'
 get('proof-result').textContent=after?'The sample now tells browsers to use the declared file type. '+s.corrected+' cases corrected, '+s.regressed+' regressions.':'The page, asset and error response lack the nosniff rule. Adding it tells the browser to respect the file type the app declares.'
 get('proof-change').textContent='vercel.json  •  X-Content-Type-Options: nosniff'
 get('proof-meta').textContent=plan.matched+' matched · 0 ambiguous · 0 unmatched · '+s.cases+' cases'
 const list=get('proof-list')
 list.replaceChildren()
 for(const item of [...report.items].sort((a,b)=>Number(b.id==='browser-headers')-Number(a.id==='browser-headers'))){
  const detail=document.createElement('details'),label=document.createElement('summary')
  label.textContent=item.id.replaceAll('-',' ')+' · '+item.status
  detail.append(label)
  if(item.id==='browser-headers')detail.open=true
  for(const c of item.cases){
   const p=document.createElement('p')
   p.textContent=JSON.stringify(c.input)+' · Expected '+JSON.stringify(c.expected)+' · Before '+JSON.stringify(c.before.actual)+(c.after?' · After '+JSON.stringify(c.after.actual):'')
   detail.append(p)
  }
  list.append(detail)
 }
 get('proof-panel').hidden=false
 get('proof-apply').hidden=after
 get('proof-start').textContent='Run again'
}
async function start(){
 get('proof-start').disabled=true
 try{
  config={}
  plan??=await (await fetch('/proof/fixture.json')).json()
  before=await run()
  report=evaluate(before)
  if(report.summary.passed!==59||report.summary.cases!==190)throw Error()
  render(false)
  get('proof-note').textContent='Only this disposable browser sample will change.'
 }catch{get('proof-panel').hidden=true;get('proof-note').textContent='The example could not run. Reload to retry.'}
 finally{get('proof-start').disabled=false}
}
get('proof-start').onclick=start
get('proof-apply').onclick=async()=>{
 get('proof-apply').disabled=true
 try{
  config={headers:[{source:'/(.*)',headers:[{key:'X-Content-Type-Options',value:'nosniff'}]}]}
  report=evaluate(before,await run())
  if(report.summary.passed!==60||report.summary.corrected!==3||report.summary.regressed)throw Error()
  render(true)
  get('proof-note').textContent='Synthetic configuration retested in memory. No site was deployed.'
 }catch{config={};report=evaluate(before);render(false);get('proof-note').textContent='Retest incomplete. Restored the original sample.'}
 finally{get('proof-apply').disabled=false}
}
get('proof-save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({...report,bindingPlan:plan,config},null,2)],{type:'application/json'}))
 a.download='mr-bugsy-synthetic-report.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
if(location.hash==='#proof')start()
