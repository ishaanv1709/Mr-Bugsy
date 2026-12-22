import * as z from 'zod/v4'
import {receipt,movie} from '../src/rehearsal.js'
import {nextExample} from '../src/next-example.js'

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
