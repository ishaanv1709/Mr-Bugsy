// Evaluate recorded operational outcomes without contacting the application.
// Never echo raw artifacts, identities, provider hosts or arbitrary log fields.
import {z} from 'zod'
import {createHash} from 'node:crypto'
import {productTraces,reliabilityTraces} from './outcome-rules.js'
import ts from 'typescript'
const id=z.string().trim().regex(/^[\w.-]{1,96}$/)
const integer=z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)
const time=z.string().datetime({offset:true})
const host=z.string().regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i).max(253)
const definitions=[
  ['retry',z.object({attemptsMs:z.array(integer).min(1).max(100),maxAttempts:integer.min(1),initialDelayMs:integer.min(1),factor:z.number().min(1).max(10),maxDelayMs:integer.min(1)}),
    'Respect retry limits','Use one retry budget and enforce the specified delay between attempts.',
    x=>{
      if(x.attemptsMs.length>x.maxAttempts)return 'The attempt count exceeds the retry budget.'
      if(x.attemptsMs.length<2)return null
      for(let i=1;i<x.attemptsMs.length;i++){
        const elapsed=x.attemptsMs[i]-x.attemptsMs[i-1]
        const required=Math.min(x.maxDelayMs,x.initialDelayMs*x.factor**(i-1))
        if(elapsed<required)return 'Retry '+i+' waited '+elapsed+' ms. Policy requires at least '+required+' ms.'
      }
      return true
    }],
  ['alert',z.object({event:id,deliveredEvent:id.nullable(),raisedAt:time,receivedAt:time.nullable(),targetSeconds:integer.min(1)}),
    'Confirm alerts arrive','Follow the same test event from monitor to on-call receipt within the target time.',
    x=>x.deliveredEvent!==x.event||!x.receivedAt?'The test alert has no matching receipt.':
       duration(x.raisedAt,x.receivedAt,x.targetSeconds)||'Alert delivery missed the expected time window.'],
  ['restore',z.object({backup:id,restoreSource:id,manifest:id,restoredManifest:id,started:time,completed:time,targetSeconds:integer.min(1),records:integer.min(1),restored:integer}),
    'Check the restore drill','Restore the identified backup into a disposable environment and compare the manifest, count and elapsed time.',
    x=>x.backup!==x.restoreSource?'The restore used another backup.':x.manifest!==x.restoredManifest||x.records!==x.restored?'The restored contents differ from the backup.':
       duration(x.started,x.completed,x.targetSeconds)||'Restore time is outside the recovery target.'],
  ['rollback',z.object({previous:id,failed:id,active:id,smokePassed:z.boolean(),dataMatches:z.boolean()}),
    'Confirm rollback','Return to the known good build and compare persisted data after a smoke test.',
    (x,r)=>x.failed!==r.build||x.previous===x.failed?null:x.active!==x.previous?'The previous build is still not active.':(x.smokePassed&&x.dataMatches)||'The smoke test or data comparison failed after rollback.'],
  ['staging',z.object({environment:z.enum(['staging','preview']),expectedBuild:id,observedBuild:id,status:integer.max(599)}),
    'Verify the staging build','Record a successful staging response and compare its build ID with the intended candidate.',
    (x,r)=>(x.expectedBuild===r.build&&x.observedBuild===x.expectedBuild&&x.status>=200&&x.status<300)||'Staging did not report the expected build on a successful response.'],
  ['domain',z.object({expectedHost:host,servedHost:host,protocol:z.enum(['http','https']),validUntil:time,trustedConnection:z.boolean()}),
    'Review custom domain evidence','Compare the configured host with a normal browser visit and the recorded certificate expiry.',
    (x,r,now)=>x.expectedHost.toLowerCase()!==x.servedHost.toLowerCase()?'The visit ended on a different domain.':
      (x.protocol==='https'&&x.trustedConnection&&Date.parse(x.validUntil)>now)||'The recorded visit lacks current HTTPS confirmation.'],
  ['uptime',z.object({samples:integer.min(2),successful:integer,p95Ms:integer,minimumPercent:z.number().positive().max(100),targetMs:integer.min(1)}),
    'Check availability and latency','Compare a complete monitoring window with the agreed availability and latency targets.',
    x=>x.successful>x.samples?null:x.successful*100<x.minimumPercent*x.samples?'Availability fell below target.':x.p95Ms<=x.targetMs||'The 95th percentile response time exceeded the target.'],
  ['cache',z.object({previousRevision:integer,committedRevision:integer,displayedRevision:integer,committedAt:time,refreshedAt:time,change:z.literal('owner changed')}),
    'Refresh ownership changes','After the transfer is committed, refresh the owner label and compare its revision against the saved record.',
    x=>x.previousRevision>=x.committedRevision||Date.parse(x.refreshedAt)<Date.parse(x.committedAt)?null:
      x.displayedRevision<x.committedRevision?'The owner label still shows an older revision after refresh.':x.displayedRevision===x.committedRevision||null],
  ['edits',z.object({base:integer,secondBase:integer,firstSaved:z.boolean(),secondResult:z.enum(['merged','conflict','saved']),retainedFirst:z.boolean(),retainedSecond:z.boolean()}),
    'Protect concurrent edits','Save two drafts from one revision. Keep both edits or show a conflict before overwriting.',
    x=>x.base!==x.secondBase||!x.firstSaved?null:(x.retainedFirst&&(x.secondResult==='conflict'||x.retainedSecond))||'An acknowledged edit disappeared without a conflict.'],
  ['incident',z.object({rotation:id.nullable(),assigned:id.nullable(),acknowledgedBy:id.nullable(),escalation:id.nullable()}),
    'Identify incident ownership','Record a primary rotation, a distinct escalation route and the responder who acknowledged the drill.',
    x=>(!!x.rotation&&!!x.escalation&&x.rotation!==x.escalation&&!!x.assigned&&x.assigned===x.acknowledgedBy)||'No matching acknowledgment with a separate escalation route.']
]
function duration(start,end,max){
  const seconds=(Date.parse(end)-Date.parse(start))/1000
  return seconds>=0&&seconds<=max
}
const schema=z.object({version:z.literal(1),build:id,recordedAt:time,observations:z.record(z.string(),z.unknown())}).strict()
function load(files,now){
  const file=files.find(f=>f.path==='bugsy-evidence.json')
  if(!file)return {reason:'No operational receipts supplied.'}
  if(file.content.length>96000)return {reason:'Receipt document exceeds the size limit.'}
  try{
    const r=schema.parse(JSON.parse(file.content))
    const age=now-Date.parse(r.recordedAt)
    if(age<0||age>30*86400000)return {reason:'Recorded date is in the future or older than 30 days.'}
    return {r}
  }catch{return {reason:'Invalid receipt document.'}}
}

function regressionEvidence(files,journeys){
  const tests=files.filter(f=>/(^|\/)(?:tests?|__tests__|e2e|spec)\/|[._-](?:test|spec)\./i.test(f.path))
  if(!journeys.length)return []
  const cases=[]
  for(const f of tests.filter(f=>/\.[cm]?[jt]sx?$/.test(f.path)&&f.content.length<=150000).slice(0,250)){
    if(!/\b(?:it|test)\s*\(/.test(f.content))continue
    const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
    if(tree.parseDiagnostics.length)continue
    function visit(n){
      if(ts.isCallExpression(n)){
        const method=n.expression.getText(tree)
        if(/^(?:it|test|describe)\.(?:skip|todo|failing)$/.test(method))return
        if(/^(?:it|test)(?:\.only)?$/.test(method)){
          const [title,...rest]=n.arguments
          const fn=rest.at(-1)
          if(!title||!ts.isStringLiteralLike(title)||!fn||!(ts.isArrowFunction(fn)||ts.isFunctionExpression(fn)))return
          let asserted=false
          function check(node){
            if(ts.isFunctionLike(node))return
            if(ts.isCallExpression(node)){
              const callee=node.expression
              if(callee.getText(tree)==='assert'||(ts.isPropertyAccessExpression(callee)&&
                (callee.expression.getText(tree)==='assert'||(ts.isCallExpression(callee.expression)&&callee.expression.expression.getText(tree)==='expect'&&/^to[A-Z]/.test(callee.name.text)))))asserted=true
            }
            if(!asserted)ts.forEachChild(node,check)
          }
          check(fn.body)
          if(asserted)cases.push({words:title.text.toLowerCase().split(/[^a-z0-9]+/),ref:f.path+':'+(tree.getLineAndCharacterOfPosition(n.getStart(tree)).line+1)})
          return
        }
      }
      ts.forEachChild(n,visit)
    }
    visit(tree)
  }
  return journeys.map(journey=>{
    const terms=journey.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    const refs=cases.filter(c=>terms.length&&terms.every(t=>c.words.includes(t))).slice(0,3).map(c=>c.ref)
    return {journey,status:refs.length?'assertion candidate':'not verified',refs,acceptance:'Run the linked test and verify that changing the customer outcome makes it fail.'}
  })
}
const risks=[
  [100,'Customers could lose money, work or access.',new Set(['restore','storage','capacity','refund','rollback','edits','reconcile','webhookReplay','requestReplay','migration'])],
  [85,'A paid or queued task could stop or run twice.',new Set(['timeoutBudget','retry','breaker','jobReplay','heartbeat','failedJob','cacheFill','failover','degrade'])],
  [65,'Customers may wait longer or support may miss a failure.',new Set(['lookup','queries','memory','uptime','logging','trace','incident','alert','rollout'])],
  [50,'A release may behave differently than expected.',null]
]
const caseId=id.optional()
function evaluate(files,now,rules){
  const {r,reason}=load(files,now)
  const checks=rules.map(([id,shape,title,acceptance,verify])=>{
    const value=r?.observations[id]
    const samples=Array.isArray(value)?value:[value]
    const results=[]
    const validator=shape.extend({caseId}).strict()
    const ids=[]
    for(const sample of samples.slice(0,200)){
      const parsed=validator.safeParse(sample)
      if(parsed.success&&parsed.data.caseId)ids.push(parsed.data.caseId)
      const invalidTime=parsed.success&&Object.entries(parsed.data).some(([key,v])=>
        ['raisedAt','receivedAt','started','completed','committedAt','refreshedAt'].includes(key)&&v&&
        (Date.parse(v)>Date.parse(r.recordedAt)||now-Date.parse(v)>30*86400000))
      const outcome=parsed.success&&!invalidTime?verify(parsed.data,r,now):null
      results.push(outcome)
    }
    const failed=results.findIndex(x=>typeof x==='string')
    const invalidIds=ids.length>0&&(ids.length!==samples.length||new Set(ids).size!==ids.length)
    const inventory=ids.length&&!invalidIds?createHash('sha256').update(JSON.stringify(ids.sort())).digest('hex'):undefined
    const outcome=failed>=0?results[failed]:invalidIds||!samples.length||samples.length>200||results.includes(null)?null:true
    const status=outcome===true?'consistent receipt':outcome===null?'not verified':'receipt mismatch'
    const counts={supplied:value===undefined?0:samples.length,matched:results.filter(x=>x===true).length,mismatched:results.filter(x=>typeof x==='string').length,omitted:Math.max(0,samples.length-200)}
    return {id,title,status,acceptance,counts,inventory,...(outcome===null?{required:Object.keys(shape.shape)}:{}),evidence:value===undefined?null:'bugsy-evidence.json#/observations/'+id+(failed>=0&&Array.isArray(value)?'/'+failed:''),
      detail:reason??(value===undefined?'No observation supplied.':outcome===null?'Incomplete, invalid or non-comparable evidence.':outcome===true?'Recorded outcomes agree for this example.':outcome)}
  })
  return {r,checks}
}
export function productOutcomes(files,now=Date.now()){
  return evaluate(files,now,productTraces).checks
}
export function operationalReview(files,journeys=[],now=Date.now()){
  const {r,checks}=evaluate(files,now,[...definitions,...reliabilityTraces])
  const ranked=checks.filter(c=>c.status==='receipt mismatch').map(c=>{
    const [priority,impact]=risks.find(([, ,ids])=>!ids||ids.has(c.id))
    return {...c,priority,impact}
  }).sort((a,b)=>b.priority-a.priority)
  return {ranked,scope:'Recorded evidence only. No live services were contacted. Build identity and receipt provenance require independent confirmation.',
    recordedAt:r?.recordedAt,build:r?.build,checks,regressions:regressionEvidence(files,journeys)}
}
