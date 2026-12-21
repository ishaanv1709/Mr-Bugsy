import {pathsToValue} from './paths-to-value.js'
import {reviewProduct} from './product.js'
import {reviewFde} from './fde.js'
import {reviewSecurity} from './security/review.js'
import {analyze} from './analyze.js'
import {investigate} from './investigation.js'
import {assess,fingerprint} from './releases.js'
import {createHash} from 'node:crypto'

const idOf=s=>createHash('sha256').update(s).digest('hex').slice(0,16)
const words=x=>String(typeof x==='object'&&x?JSON.stringify(x):x??'').replace(/[\r\n\t]+/g,' ').slice(0,480)
const human=s=>s.replaceAll('-',' ')
const priorities={critical:0,high:1,medium:2,low:3}
const copy={
 'unscoped-record-read':['Can a customer open only their own records?','A customer could see another account’s information if no other permission check protects this lookup.','Use two disposable accounts. Each can open its own record and neither can view or edit the other’s.'],
 'tenant-scope-evidence':['Customer separation still needs proof','A sign-in screen alone cannot show which records each customer may open.','Check two synthetic accounts against their own and unrelated records. Verify both reading and saving.'],
 'audience-gap':['Some intended customers may miss their entry point','Visitors may leave before seeing how the product helps them.','Each audience can name its benefit and find its first action.'],
 'no-monitoring':['Will anyone know if a customer gets stuck?','A failed workflow may go unnoticed until a customer reports it.','Simulate a failed order locally. Confirm the responsible team gets a redacted diagnostic.'],
 'no-rate-limit':['How much work can one account consume?','A busy account may delay service for everyone else.','Check a bounded local queue model with two accounts. Both retain access to their allowance.']
}
export function projectMap(files){
 const rules=[['Next.js',/(^|\/)next\.config\.|(^|\/)app\/.+\b(page|route)\.[jt]sx?$/,'next'],['Express',/express\s*\(/,'express'],['Prisma',/schema\.prisma$|prisma\./,'@prisma/client'],['React',/\.tsx$/,'react'],['Stripe',/stripe\./i,'stripe'],['Supabase',/supabase\./i,'@supabase/supabase-js'],['Workers',/queue\.add|new Worker\(/,'bullmq'],['Redis',/redis\./i,'ioredis'],['Authentication',/getServerSession\(|auth\(\)/,'next-auth'],['Vercel',/vercel\.json$/,'@vercel/node']]
 return rules.flatMap(([name,re,dep])=>{
 const paths=files.filter(f=>re.test(f.path)||re.test(f.content)||(/package\.json$/.test(f.path)&&f.content.includes('"'+dep+'"'))).map(f=>f.path)
 return paths.length?[{name,paths:paths.slice(0,5)}]:[]
 })
}
export function founderReview(input,base,previous){
 const {files=[],pages=[],sourceType='folder'}=input
 const product=reviewProduct(input),fde=reviewFde(input),security=reviewSecurity(input)
 const contracts=security.contractTests,plan=contracts.bindingPlan
 const counts={matched:plan.matched,ambiguous:plan.items.filter(i=>i.status==='ambiguous').length,unmatched:plan.items.filter(i=>i.status==='unmatched').length}
 const issues=[]
 function add(area,id,title,impact,proof,fix,verify,priority,confidence){
  issues.push({key:idOf(area+'|'+id+'|'+proof),area,title:words(title),customerImpact:words(impact),evidence:words(proof),suggestedFix:words(fix),acceptance:words(verify),confidence,priority:priority??'medium'})
 }
 for(const row of contracts.items??[]){
  for(const test of row.cases.filter(c=>c.before.status==='failed')){
   add('Reliability',row.id+test.number,'Check '+human(row.id)+' before release','The supplied example returned a different result from the documented rule.',JSON.stringify({input:test.input,expected:test.expected,observed:test.before.actual}),row.fix,row.verify,'critical','Mismatch in supplied synthetic observations')
  }
 }
 for(const f of security.findings){
  const control=security.launchControls.items.find(i=>i.signals.includes(f.id))
  const [title,impact,acceptance]=copy[f.id]??[f.title,f.limitation,control?.verify]
  add('Security',f.id,title,impact,f.evidence?.location||'Sampled project',f.id==='unscoped-record-read'?'Confirm the ownership check. If absent, scope record access to the signed-in customer before returning or changing data.':f.action,acceptance||'Verify the change on isolated customer fixtures before release.',f.severity,f.confidence)
 }
 for(const d of base.investigation.delivery??[]){
  add('Reliability','delivery','Does “sent” mean the message actually arrived?','A customer may stop following up before the recipient has received anything.',d.frontend,'Show queued until the delivery provider acknowledges the message.','Simulate delayed acknowledgement and retry. Display the correct state and deliver only once.','high','Source path, delivery not executed')
 }
 for(const p of product.opportunities??[])add('Product',p.title,p.title,'A visitor may not reach the intended next step.',p.evidence,p.change,p.acceptance,p.priority,p.confidence)
 for(const f of base.findings){
  if(f.id==='tenant-scope-evidence'&&security.findings.some(x=>x.id==='unscoped-record-read'))continue
  if(f.id==='audience-gap'&&product.opportunities.some(p=>/homepage path/i.test(p.title)))continue
  const [title,impact,verify]=copy[f.id]??[f.title,f.detail,null]
  add(/security/i.test(f.area)?'Security':/journey|product/i.test(f.area)?'Product':'Reliability',f.id,title,impact,f.evidence,f.action,verify||'Repeat the affected customer journey and record the expected and observed outcomes.',f.severity,f.confidence)
 }
 for(const c of fde.shipPlan??[])add('Reliability',c.title,c.title,'Confirm this behavior before depending on it during a customer incident.',c.reason,c.acceptance,c.acceptance,'low','Needs verification')
 issues.sort((a,b)=>(priorities[a.priority]??2)-(priorities[b.priority]??2))
 const keys=new Set(issues.map(i=>i.key)),old=new Set(previous?.issueKeys??[])
 const limitations=[]
 if(!files.length)limitations.push('No implementation files were available.')
 if(base.coverage.files.truncated||base.coverage.files.failedEntries)limitations.push('Some source files could not be reviewed.')
 if(base.coverage.failedPages)limitations.push('Some pages could not be loaded.')
 if(!contracts.summary)limitations.push('No compatible recorded behavior was supplied.')
 else if(contracts.summary.incomplete||contracts.summary.untested)limitations.push('Not every control has a complete observation.')
 const decision=base.release.blockers?.length||contracts.summary?.failed?'Hold for review':base.release.verify?.length||limitations.length||issues.some(i=>['critical','high'].includes(i.priority))?'Verify before launch':'No blocker in this sample'
 const first=issues[0]??{title:'Confirm the first customer outcome',evidence:limitations[0]||'No blocking observation in this sample.',customerImpact:'Availability and real customer outcomes remain unknown.',suggestedFix:'Define one customer journey with an observable end state.',acceptance:'Complete the journey in a disposable account and verify the result survives a refresh.'}
 return {decision,first,coverage:{...counts,files:files.length,pages:pages.length,behavior:contracts.summary??'Not executed',scope:'Matches are candidate connections only. Recorded cases are synthetic. No production assurance.'},limitations,project:projectMap(files),connections:pathsToValue(files),
  sections:['Security','Reliability','Product'].map(name=>({name,issues:issues.filter(i=>i.area===name)})),
  changeSummary:previous?{introduced:[...keys].filter(k=>!old.has(k)),stillVisible:[...keys].filter(k=>old.has(k)),noLongerObserved:[...old].filter(k=>!keys.has(k)),note:'Disappearance alone does not verify a fix.'}:null,
  snapshot:{revision:base.revision,issueKeys:[...keys]},changesApplied:[],evidence:{security:security.sourceInventory,bindings:plan.items,customerPaths:product.audiencePaths,recovery:fde.failureModes,release:base.release,contractCases:contracts.items??[]}}
}
export function reviewFolder(files,args,previous){
 const input={...args,files,pages:[],sourceType:args.sourceType||'folder',mode:args.sourceType||'folder',audiences:args.audiences??[],journeys:args.journeys??[],description:args.description??''}
 const base=analyze(input)
 base.coverage={files:files.coverage??{analyzed:files.length},pages:0,failedPages:0}
 base.investigation=investigate(input)
 base.revision=fingerprint(input,{...input,source_type:input.sourceType}).revision
 base.release=assess(base,[])
 return founderReview(input,base,previous)
}
export function renderFounder(r){
 const line=i=>['### '+i.title,i.customerImpact,'Evidence — '+i.evidence,'Change — '+i.suggestedFix,'Verify — '+i.acceptance,'Confidence — '+(i.confidence||'Needs review')].join('\n\n')
 const c=r.coverage
 return ['# '+r.decision,'## First priority',line(r.first),c.files+' files · '+c.pages+' pages · '+c.matched+' matched · '+c.ambiguous+' ambiguous · '+c.unmatched+' unmatched',c.scope,...r.limitations,...r.sections.flatMap(s=>['## '+(s.name==='Reliability'?'Reliability and operations (FDE)':s.name),...(s.issues.length?s.issues.map(line):['No issue identified in this sample.'])]),'## Changes','No edits applied by this review.',...(r.changeSummary?[r.changeSummary.introduced.length+' new · '+r.changeSummary.stillVisible.length+' still visible · '+r.changeSummary.noLongerObserved.length+' no longer observed',r.changeSummary.note]:[])].join('\n\n')
}
