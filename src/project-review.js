import {behaviorSamples} from './behavior-samples.js'
import {behaviorExamples} from './behavior-examples.js'
import {createHash} from 'node:crypto'
import {projectExamples} from './project-examples.js'
import {replayExamples} from './example-replay.js'
import {describeFormatter} from './format-context.js'

const excluded=/(?:auth|password|crypto|token|cookie|secret|session|permission|security|attack|xss|inject|sanitize|accesscontrol|exploit|credential|encrypt|decrypt|signing|webhook|sso|jwt|csrf)/i
const measured=x=>x==='consistent'||x==='different'
export function changes(before,after){
 const delta={regressed:[],recovered:[],lost:[],gained:[],stillDifferent:[],removedUnknown:[]}
 const prior=new Map(before.map(x=>[x.id,x.status]))
 const current=new Map(after.map(x=>[x.id,x.status]))
 if(prior.size!==before.length||current.size!==after.length)throw Error('Each example ID must be unique.')
 for(const [id,status] of prior){
  const now=current.get(id)
  if(measured(status)&&!measured(now))delta.lost.push(id)
  if(status==='consistent'&&now==='different')delta.regressed.push(id)
  if(status==='different'&&now==='consistent')delta.recovered.push(id)
  if(status==='different'&&now==='different')delta.stillDifferent.push(id)
  if(status==='unknown'&&!now)delta.removedUnknown.push(id)
 }
 for(const [id,status] of current)if(measured(status)&&!measured(prior.get(id)))delta.gained.push(id)
 return delta
}

function resultLabel(value){
 if(typeof value==='boolean'||Number.isFinite(value)&&Math.abs(value)<1000000)return String(value)
 return undefined
}
function nextStep(priority,rows,delta,reasons){
 const first=priority[0]
 if(first){
  const related=priority.filter(r=>r.path===first.path&&r.symbol===first.symbol)
  const observation=first.assertionFailed?' The assertion evaluated to false in isolation.':first.comparison?' Expected '+first.comparison.expected+' and got '+first.comparison.actual+' in isolation.':''
  return {kind:'difference',id:first.id,site:first.site,count:related.length,
   message:'Check '+first.symbol+' in '+first.path+' against '+first.site+'.'+observation+' '+related.length+(related.length===1?' differing example calls':' differing examples call')+' this helper. Run the cited test with the project’s own setup. If it passes, compare its fixtures and dependencies with the replay before changing the app. If it fails, verify the intended result and rerun the same test after the fix.'}
 }
 if(delta?.lost.length){
  const id=delta.lost[0],row=rows.find(r=>r.id===id)
  return {kind:'lost',id,count:delta.lost.length,message:'Restore evidence for '+(row?.site||id)+'. '+(row?.reason||'Check for a renamed, changed or removed test.')+' Compare the same example against the previous revision again.'}
 }
 if(reasons.size){
  const [reason,count]=[...reasons].sort((a,b)=>b[1]-a[1])[0]
  const row=rows.find(r=>r.status==='unknown'&&(r.reason??'Unresolved')===reason)
  const action=reason.startsWith('Missing import ')?'Check the import and package version in its workspace. The isolated runner may lack support even when the app has the dependency.':'Check the original setup and run the test in its native environment.'
  return {kind:'unresolved',id:row.id,site:row.site,count,message:count+(count===1?' example has this blocker. ':' examples share this blocker. ')+reason+'. Start with '+row.site+'. '+action}
 }
}
export async function projectReview(files,baseline,whole=false,behaviorBaseline,sampleBaseline){
 const source=files.replayFiles??files
 const {candidates,skipped,disabled,discovery}=projectExamples(source,true,whole)
 const eligible=candidates.filter(c=>!c.origin&&!c.catalogId&&!c.generated&&!c.unit&&!excluded.test(c.path+' '+c.symbol+' '+c.site))
 const ids=new Set(eligible.map(c=>c.id))
 const replay={rows:[],summary:{compared:0,consistent:0,different:0,unknown:0}}
 const batch=whole?200:Math.max(1,eligible.length)
 for(let i=0;i<eligible.length;i+=batch){
  const linkedCases=eligible.slice(i,i+batch)
  const page=await replayExamples(source,{browser:false,onlyIds:ids,linkedCases,guardBrowser:whole})
  for(const key of Object.keys(replay.summary))replay.summary[key]+=page.summary[key]
  replay.rows.push(...page.rows)
 }
 const expectedById=new Map(eligible.map(c=>[c.id,c.expected]))
 const rows=replay.rows.map(({scenario,observed,id,path,symbol,site,status,attempted,reason,fixture,environment,testMocks,contextWarning,formatterComparison})=>{
  if(!ids.delete(id)||measured(status)&&!attempted)throw Error('Unexpected or unexecuted example.')
  const expected=resultLabel(expectedById.get(id)),actual=resultLabel(observed)
  const comparison=scenario&&status==='different'&&observed===false?{assertionFailed:true}:status==='different'&&expected!==undefined&&actual!==undefined?{comparison:{expected,actual}}:{}
  return {...comparison,id,path,symbol,site,status,attempted:!!attempted,reason,fixture,environment,testMocks,contextWarning,formatterComparison}
 })
 if(ids.size)throw Error('Incomplete example ledger.')
 const outcomes=rows.map(({id,status})=>({id,status}))
 const delta=baseline?changes(baseline,outcomes):null
 const summary={...discovery,disabledBlocks:disabled.length,...(whole?{whole:true,skippedSources:source.skippedSources??0}:{}),files:source.length,eligible:rows.length,compared:replay.summary.compared,consistent:replay.summary.consistent,different:replay.summary.different,unknown:replay.summary.unknown,skipped,excluded:candidates.length-eligible.length}
 const digest=createHash('sha256')
 for(const f of [...source].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0))digest.update(JSON.stringify([f.path,f.content]))
 const revision=digest.digest('hex')
 let verdict=delta?.regressed.length||delta?.lost.length?'Review changes before shipping':!summary.compared?'No examples completed':summary.different?'Reproduce differences':summary.unknown?'Partial evidence':'Sampled expectations matched'
 const scope=(whole?'Whole JS/TS source index. '+summary.skippedSources+' unreadable or oversized source entries. ':'')+'Project examples only. Isolated function calls omit the full test harness. Setup and dependencies may differ. No production, catalog or security assurance.'
 const reasons=new Map()
 for(const r of rows)if(!measured(r.status))reasons.set(r.reason??'Unresolved',1+(reasons.get(r.reason??'Unresolved')??0))
 const priority=rows.filter(x=>x.status==='different').sort((a,b)=>Number(delta?.regressed.includes(b.id)??false)-Number(delta?.regressed.includes(a.id)??false))
 let firstAction=nextStep(priority,rows,delta,reasons)
 const text=['# '+verdict,summary.compared+' completed · '+summary.consistent+' matched · '+summary.different+' different · '+summary.unknown+' unknown · '+summary.files+' files',scope]
 if(disabled.length)text.push(disabled.length+' explicitly skipped or special test blocks excluded. They provide no passing or failing evidence.')
 if(firstAction)text.push('## What to check first',firstAction.message)
 if(delta){
  text.push('## Changes since the previous run',delta.regressed.length+' newly different · '+delta.lost.length+' lost comparisons · '+delta.recovered.length+' recovered · '+delta.gained.length+' newly measured')
  if(delta.lost.length)text.push('Check removed tests, changed expectations and missing dependencies before treating these cases as fixed. Lost IDs include '+delta.lost.slice(0,8).join(', ')+'.')
 }
 if(priority.length)text.push('## Reproduce first','Run the original test with its normal setup and check the expected behavior before editing code.',...priority.slice(0,10).map(x=>'- '+x.site+' · '+x.symbol+' · '+x.id))
 const mocked=rows.filter(x=>x.testMocks)
 if(mocked.length)text.push(mocked.length+' comparisons use test-defined mock helpers. They check the caller only. Reproduce in the native test harness before attributing a failure to an integrated service.')
 const contexts=new Map()
 for(const row of rows){
  if(measured(row.status)&&/^(Declared Node test environment|Synthetic platform |Isolated in-memory localStorage)/.test(row.environment??''))contexts.set(row.environment,(contexts.get(row.environment)??0)+1)
 }
 if(contexts.size)text.push('## Test setup used',...[...contexts].map(([name,n])=>'- '+name+' ('+n+' completed).'),'These comparisons use isolated test conditions. Confirm differences in the original test runner before editing the application.')
 const timed=rows.filter(x=>x.fixture)
 if(timed.length)text.push(timed.length+' examples used recovered clock setup. Fixed dates use a synthetic UTC calendar. Check local timezone and browser events in the original test suite.')
 text.push(...describeFormatter({rows}))
 if(reasons.size)text.push('## Missing evidence',...[...reasons].sort((a,b)=>b[1]-a[1]).map(([label,n])=>'- '+n+' · '+label))
 const hypotheses=whole?await behaviorExamples(source,behaviorBaseline):null
 if(hypotheses?.disagrees&&!firstAction){
  const r=hypotheses.rows.find(x=>x.status==='disagrees')
  const order=r.mode==='order'&&Array.isArray(r.actual)
  const evidence=order?'Input IDs '+JSON.stringify(r.args[0].map(x=>x.id))+' came back as '+JSON.stringify(r.actual.map(i=>r.args[0][i]?.id??'(unmatched)'))+'.':'Input '+JSON.stringify(r.args)+' gave '+JSON.stringify(r.actual)+' under the proposed rule “'+r.rule+'”.'
  firstAction={kind:'hypothesis',id:r.id,site:r.site,message:r.site+' · '+r.symbol+'. '+evidence+' '+(order?'Check whether the UI depends on the original order. If it does, retain an explicit ordered ID list and rerun this round trip.':'Confirm the intended behavior with the owner and save the chosen result as a project test.')+' This generated example needs confirmation.'}
  text.splice(3,0,'## Question to resolve',firstAction.message)
 }
 const samples=whole?await behaviorSamples(source,sampleBaseline):null
 if(samples){
  if(!summary.compared&&(samples.rows.length||hypotheses.completed)){
   if(verdict==='No examples completed')verdict='Behavior observed · No project assertions completed'
   text[0]='# '+verdict
   text[1]=samples.rows.length+' repeated observations · '+hypotheses.completed+' generated checks · '+summary.unknown+' unresolved project examples · '+summary.files+' files'
  }
  const changed=samples.rows.filter(x=>x.changed)
  const first=changed[0]??samples.rows[0]
  const details=samples.rows.length+' repeatable observations from generated inputs · '+samples.unknown+' unavailable · '+samples.flat+' without an input contrast'+(samples.limited?' · budget reached':'')
  text.push('## Behavior without tests',details,samples.scope)
  if(sampleBaseline)text.push(changed.length+' changed · '+samples.lost.length+' missing since the previous review')
  if(first){
   const same=[first,...samples.rows.filter(x=>x.id!==first.id&&x.symbol===first.symbol&&x.site===first.site)]
   const message=first.site+' · '+first.symbol+' '+(changed.length?'changed to '+first.display+' for ':'returned '+first.display+' for ')+JSON.stringify(first.args)+'. '+(changed.length?'Confirm whether this change was intended before shipping.':'Confirm the intended result and keep it as a regression example.')+' Ask your agent to keep these inputs for the next review.'
   if(!firstAction||firstAction.kind==='unresolved'&&changed.length){
    firstAction={kind:'sample',message,site:first.site,id:first.id}
    text.splice(3,0,'## '+(changed.length?'Behavior changed':'First example to confirm'),message)
   }
   text.push(...same.slice(0,6).map(x=>x.symbol+' '+JSON.stringify(x.args)+' → '+x.display+(x.changed?' (changed)':'')))
  }
  if(changed.length||samples.lost.length){
   verdict+=' · Review behavior changes'
   text[0]='# '+verdict
   text.push(...changed.slice(0,8).map(x=>x.site+' · '+x.symbol+' changed for '+JSON.stringify(x.args)))
  }
 }
 if(!firstAction&&hypotheses?.completed){
  const h=hypotheses.rows.find(x=>x.status==='agrees')
  if(h){
   firstAction={kind:'generated-example',id:h.id,site:h.site,message:h.site+' · '+h.rule+' for '+JSON.stringify(h.args)+'. This generated example matched. Confirm the rule with the owner before treating it as a requirement.'}
   text.splice(3,0,'## First example to confirm',firstAction.message)
  }
 }
 if(!rows.length){
  const {testFiles,parseErrors,excluded,disabledBlocks}=summary
  const facts='No supported literal assertions were linked. '+testFiles+(testFiles===1?' candidate test file, ':' candidate test files, ')+parseErrors+' with parse errors, '+disabledBlocks+' disabled blocks and '+excluded+' excluded examples.'
  const action=!testFiles?'Open the project root that contains both the JS or TS tests and their source. If your tests use a different language, run the native suite.':
   parseErrors?'Run the original suite with its normal compiler. Check whether the test syntax needs a framework transform.':
   disabledBlocks?'Check which tests are intentionally disabled and run an active example in the original suite.':
   'Ask your coding agent to show one active test and trace its imported helper to the source. Browser interactions and custom fixtures may require the original runner.'
  if(!firstAction){
   firstAction={kind:'no-examples',message:facts+' '+action}
   text.splice(3,0,'## What to check first',firstAction.message)
  }else text.push(facts)
 }
 if(hypotheses?.disagrees||hypotheses?.delta?.lost.length||hypotheses?.delta?.changed.length){
  verdict+=' · Review generated behavior'
  text[0]='# '+verdict
 }
 if(hypotheses?.limited)text.push('Generated checks reached their budget. Some helpers may be untested.')
 if(hypotheses?.delta){
  const d=hypotheses.delta
  text.push('## Generated behavior since last run',d.changed.length+' changed outputs · '+d.lost.length+' lost · '+d.recovered.length+' recovered · '+d.added.length+' added')
  if(d.lost.length)text.push('Previously completed examples missing or unavailable: '+d.lost.slice(0,8).join(', ')+'. Check renamed helpers, unavailable dependencies and the execution budget.')
  for(const change of d.changed.slice(0,8)){
   const r=hypotheses.rows.find(x=>x.id===change.id)
   text.push(r.site+' · '+r.symbol+' '+JSON.stringify(r.args)+' · '+change.from+' → '+change.to+' · now '+JSON.stringify(r.actual))
  }
 }
 if(hypotheses?.disagreements.length){
  text.push('## Same input, different behavior','These helpers may serve different purposes. Confirm the rule before editing either implementation.')
  for(const d of hypotheses.disagreements.slice(0,4))text.push(d.symbol+' · '+JSON.stringify(d.args)+'\n'+d.observed.map(o=>'- '+o.site+' returned '+JSON.stringify(o.actual)).join('\n')+'\n'+d.question+' '+d.acceptance)
 }
 if(hypotheses?.rows.length){
  text.push('## Generated behavior checks',hypotheses.scope,hypotheses.completed+' ran · '+hypotheses.agrees+' agreed · '+hypotheses.disagrees+' disagreed · '+hypotheses.unknown+' unknown'+(hypotheses.limited?' · budget reached':''))
  text.push('Reuse hypotheses.outcomes as behavior_baseline on the next whole-project run to compare these same inputs.')
  const ordered=['disagrees','agrees','unknown'].flatMap(status=>hypotheses.rows.filter(r=>r.status===status))
  for(const r of ordered.slice(0,8))text.push('- '+r.site+' · '+r.symbol+' · '+r.rule+' · inputs '+JSON.stringify(r.args)+' · expected '+JSON.stringify(r.expected)+' · observed '+(r.status==='unknown'?'unknown':JSON.stringify(r.actual)))
  if(hypotheses.disagrees)text.push('Ask the owner which result is intended, add the agreed example to the project tests and rerun the same input.')
 }
 text.push('No edits made. To compare a later run of this same project, reuse the returned outcomes as functional_baseline.')
 return {content:[{type:'text',text:text.join('\n\n')}],structuredContent:{mode:'project',revision,verdict,scope,summary,disabled,firstAction,outcomes,delta,rows,...(whole?{hypotheses,samples}:{})}}
}
