import * as z from 'zod/v4'
import {receipt,movie} from '../src/rehearsal.js'
import {nextExample,amount} from '../src/next-example.js'

const checks={
  activation:['A new user can reach the first useful result','Restore the first action and its destination.','Start with an empty workspace and complete the first action.'],
  fulfillment:['A paid order grants access','Resume fulfillment from the paid order.','Resume the same order and confirm access without another payment.'],
  delivery:['The confirmation matches delivery','Wait for a receipt before showing success.','Compare the displayed state with the final receipt.'],
  retry:['A retry produces one effect','Reconcile the original operation before retrying.','Retry in a disposable fixture and count persisted effects.'],
  consent:['The saved preference matches the selection','Persist the explicit choice through checkout.','Opt out and reload the saved preference.'],
  approval:['Sensitive changes require human approval','Require approval before applying changes.','Verify the local approval test passes.'],
  privacy:['The privacy acceptance test passes','Hold release until the local privacy check passes.','Rerun the approved local privacy test.'],
  recovery:['Interrupted work resumes','Save progress and restore the last confirmed step.','Resume a synthetic interrupted job and verify its result.']
}
const keys=Object.keys(checks)
const outcomes=z.strictObject(Object.fromEntries(keys.map(k=>[k,z.enum(['passed','failed','unknown']).optional()]))).refine(x=>Object.keys(x).length>0)
const scope='Caller-reported outcomes only. No files read or tests executed here. Omitted checks remain unknown.'
function review(data){
 const rows=keys.map(id=>{
  const [expectation,fix,retest]=checks[id],status=data[id]??'unknown'
  return {id,status,expectation,...(status==='failed'?{fix}:{}),...(status==='passed'?{}:{retest})}
 })
 const failed=rows.filter(r=>r.status==='failed'),unknown=rows.filter(r=>r.status==='unknown')
 return {scope,verdict:failed.length?'Hold release':unknown.length?'More evidence needed':'Reported checks passed',first:failed[0]??unknown[0]??null,rows}
}
const policy=z.strictObject({checkpoint:z.boolean(),retry:z.boolean(),deduplicate:z.boolean(),waitForReceipt:z.boolean(),rejectStale:z.boolean()})
const number=z.number().int().min(0).max(10000000)
export function outcomeTools(tool){
 additionalTools(tool)
 const privacy=' Use only explicitly approved anonymous statuses. Never send source, paths, logs, identifiers or secrets. Do not infer a pass.'
 tool('review_saas_product','Summarize local acceptance outcomes across product, reliability and privacy. Ask the user to approve sharing statuses first.'+privacy,{outcomes},a=>review(a.outcomes))
 tool('compare_audit_reports','Compare two sets of local acceptance outcomes. Missing evidence is never a fix.'+privacy,{before:outcomes,after:outcomes},({before,after})=>{
  const transitions=keys.map(id=>{
   const a=before[id]??'unknown',b=after[id]??'unknown'
   return {id,before:a,after:b,change:a===b?'unchanged':b==='unknown'?'lost evidence':a==='unknown'?'new evidence':b==='failed'?'regressed':'reported fixed'}
  })
  return {...review(after),transitions}
 })
 tool('decide_release','Prioritize reported failures and missing evidence before release.'+privacy,{outcomes,previous:outcomes.optional()},({outcomes,previous})=>{
  const lost=keys.filter(k=>previous?.[k]==='failed'&&(outcomes[k]??'unknown')==='unknown')
  const report=review(outcomes)
  return {...report,...(lost.length?{verdict:'Hold release'}:{}),unverifiedPriorFailures:lost,blockers:keys.filter(k=>outcomes[k]==='failed')}
 })
 tool('review_fde','Compare customer confirmation, provider state and effect count for one anonymous operation. No logs.',{
  visible:z.enum(['completed','pending','failed']),provider:z.enum(['confirmed','pending','failed']),effects:z.number().int().min(0).max(1000)
 },r=>({scope,...receipt(r)}))
 tool('rehearse_recovery','Show customer-visible messages and retry effects before and after a modeled repair. Synthetic only.',{policy},({policy})=>({scope:'Synthetic recovery model',scenarios:movie({default:policy})}))
 tool('prepare_repair','Find a distinguishing input for anonymous numeric billing policies. Synthetic values only. No edits.',{
  rules:z.array(z.strictObject({free:number.optional(),unit:number.min(1),price:number,base:number.optional(),round:z.enum(['floor','round','ceil']),cap:number.optional()})).min(2).max(8),
  examples:z.array(z.strictObject({input:number.max(10000),expected:number})).max(100),min:number.max(10000).default(0),max:number.max(10000).default(100)
 },a=>nextExample({...a,rules:a.rules.map((r,i)=>({...r,id:'option-'+(i+1)}))}))
}

const pricing=z.strictObject({free:number.optional(),unit:number.min(1),price:number,base:number.optional(),round:z.enum(['floor','round','ceil']),cap:number.optional()})
const numeric=z.array(z.strictObject({input:number,expected:z.number().int().min(0).max(100000010000000)})).min(1).max(100)
const stages=['arrival','signup','setup','activation','return']
const funnel=z.array(z.number().int().min(0).max(100000000)).length(5)
function analyzeFunnel(counts){
 const steps=counts.slice(1).map((remaining,i)=>{
  if(remaining>counts[i])throw Error('Use one cohort, with counts in descending order.')
  return {from:stages[i],to:stages[i+1],lost:counts[i]-remaining,lossRate:counts[i]?(counts[i]-remaining)/counts[i]:null}
 })
 const biggest=steps.reduce((a,b)=>a.lost>=b.lost?a:b)
 return {steps,largestLoss:biggest.lost?biggest:null,activationRate:counts[0]?counts[3]/counts[0]:null}
}
function additionalTools(tool){
 tool('review_product_engineering','Measure funnel losses for one anonymous cohort. Supply five cumulative user counts in order: arrival, signup, setup, activation, return. Optional baseline in the same order. No identifiers.',{counts:funnel,baseline:funnel.optional()},({counts,baseline})=>{
  const current=analyzeFunnel(counts),previous=baseline?analyzeFunnel(baseline):null
  return {scope:'Supplied cohort counts only. Loss does not establish cause.',current,previous,activationDelta:previous?.activationRate!=null&&current.activationRate!=null?current.activationRate-previous.activationRate:null}
 })
 const status=z.enum(['passed','failed','unknown'])
 const journey=z.strictObject(Object.fromEntries(stages.map(s=>[s,status])))
 tool('review_audience_journey','Compare anonymous journey outcomes by audience. Use the same audience order before and after. No browsing or personal data.',{current:z.array(journey).min(1).max(8),before:z.array(journey).min(1).max(8).optional()},({current,before})=>{
  if(before&&before.length!==current.length)throw Error('Match audience counts.')
  return {scope:'Reported steps only. No browser run.',audiences:current.map((row,i)=>{
   const first=stages.find(k=>row[k]!=='passed')
   return {audience:i+1,firstGap:first??null,status:first?row[first]:'passed',retest:first?['Check the entry link','Complete registration','Finish the initial setup','Confirm the first useful result','Reopen the saved result'][stages.indexOf(first)]:null,
    regressions:stages.filter(k=>before?.[i][k]==='passed'&&row[k]==='failed'),lostEvidence:stages.filter(k=>before&&before[i][k]!=='unknown'&&row[k]==='unknown'),reportedFixed:stages.filter(k=>before?.[i][k]==='failed'&&row[k]==='passed')}
  })}
 })
 tool('review_business_rules','Evaluate a synthetic numeric pricing rule against approved integer examples. No code or real customer data.',{rule:pricing,examples:numeric},({rule,examples})=>{
  const results=examples.map(({input,expected})=>{const actual=amount(rule,input);return {input,expected,actual,delta:actual-expected,passed:actual===expected}})
  return {scope:'Supplied formula only',results,failures:results.filter(x=>!x.passed).length}
 })
 tool('generate_regression_tests','Return a Node test file for approved synthetic input and output pairs. The file expects a local named calculate export from ./pricing.mjs. No files read or written.',{examples:numeric},({examples})=>{
  const unique=new Map()
  for(const {input,expected} of examples){
   if(unique.has(input)&&unique.get(input)!==expected)throw Error('Conflicting expectations for one input.')
   unique.set(input,expected)
  }
  return {filename:'pricing.test.mjs',scope:'Generated only. Review before saving and running locally.',cases:unique.size,source:["import test from 'node:test'","import assert from 'node:assert/strict'","import {calculate} from './pricing.mjs'",...Array.from(unique,([x,y])=>"test('input "+x+"',async()=>assert.equal(await calculate("+x+"),"+y+"))")].join('\n')}
 })
}
