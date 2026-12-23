import {describeFormatter} from './format-context.js'
import {renderContext} from './context-report.js'
import {renderPair} from './regression-pair.js'
import {impact,describeImpact} from './impact.js'
import {customerChecks} from './customer-checks.js'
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
 const native=customerChecks(files,{...input,audiences:product.audiencePaths.map(p=>p.audience)},previous)
 const evidencePlan=impact(input,native,base,previous)
 const counts={modeled:plan.modeled,partial:plan.partial,matched:plan.matched,ambiguous:plan.items.filter(i=>i.status==='ambiguous').length,unmatched:plan.items.filter(i=>i.status==='unmatched').length}
 const issues=[]
 function add(area,id,title,impact,proof,fix,verify,priority,confidence){
  issues.push({key:idOf(area+'|'+id+'|'+proof),area,title:words(title),customerImpact:words(impact),evidence:words(proof),suggestedFix:words(fix),acceptance:words(verify),confidence,priority:priority??'medium'})
 }
 for(const c of plan.project.rows.filter(c=>c.status==='different').slice(0,20))add('Reliability',c.key,c.kind==='test command'?'Does the release check run any behavior tests?':'Verify this '+c.kind,'A release may miss a broken workflow.',c.site+' → '+c.target,c.detail,'Run the affected test or build on a reviewed local checkout.','medium','Source declaration only')
 for(const o of evidencePlan.observations.filter(x=>x.status==='different'))add('Reliability',o.id,o.silent?'Customer sees success before confirmation':'Repeated customer effect',o.duplicate?'An operation may have happened twice.':'The customer may believe an unfinished action succeeded.',o.id+' · '+o.provider+' / '+o.visible+' / effects '+o.effects,o.action,'Repeat the same operation with delayed confirmation. Confirm one effect.','critical','Supplied observation')
 if([evidencePlan.ownership?.aSeesB,evidencePlan.ownership?.bSeesA].includes('YES'))add('Security','supplied-marker','Review shared customer data','A supplied test reported an unrelated marker.',JSON.stringify(evidencePlan.ownership),'Review server-side ownership enforcement.','Verify isolated test accounts against the approved policy.','critical','Supplied observation')
 for(const c of native.checks.filter(c=>c.status==='different')){
  if(c.kind==='decimal line total'){add(c.area,c.key,'Does the total retain extra decimal places?','A raw number can differ from the intended decimal. Check rounding before export or display.',c.location+' '+JSON.stringify(c.input)+' expected '+c.expected+', modeled '+c.observed,c.fix,c.verify,'medium','Arithmetic model only, customer impact unknown');continue}
  add(c.area,c.key,c.area==='Product'?'This link sends customers to the wrong destination':'A retry may fire too soon',c.area==='Product'?'Customers trying to continue from '+c.input.label+' may hit a missing page.':'A delayed operation may immediately repeat or stop yielding to the timer.',c.location+(c.via?' via '+c.via:'')+' '+JSON.stringify(c.input)+' expected '+c.expected+', modeled '+c.observed,c.fix,c.verify,'high','Source-derived model, verify in the application')
 }
 for(const p of native.obligations.filter(p=>p.missing.length)){
  add('Product',p.name,'Can customers find '+p.name+'?','A promised outcome may be difficult to reach.',p.claim+' — missing '+p.missing.join(' and ')+' in the sample.','Add or expose “'+p.copy+'” and connect it to the workflow.',p.accept,'medium','Sampled path gap')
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
 for(const c of fde.operations.checks.filter(c=>c.status==='receipt mismatch'))
  add('Reliability',c.id,c.title,c.detail,c.evidence,c.acceptance,c.acceptance,'high','Recorded evidence only')
 for(const c of fde.shipPlan??[])add('Reliability',c.title,c.title,'Confirm this behavior before depending on it during a customer incident.',c.reason,c.acceptance,c.acceptance,'low','Needs verification')
 issues.sort((a,b)=>(priorities[a.priority]??2)-(priorities[b.priority]??2))
 const keys=new Set(issues.map(i=>i.key)),old=new Set(previous?.issueKeys??[])
 const limitations=[]
 if(!files.length)limitations.push('No implementation files were available.')
 if(base.coverage.files.truncated||base.coverage.files.failedEntries)limitations.push('Some source files could not be reviewed.')
 if(base.coverage.failedPages)limitations.push('Some pages could not be loaded.')
 if(!contracts.summary)limitations.push('No separate recorded test file was supplied.')
 else if(contracts.summary.incomplete||contracts.summary.untested)limitations.push('Not every control has a complete observation.')
 if(!counts.matched)limitations.push('No legacy adapter proposals. Direct application replay is reported separately.')
 if(counts.partial)limitations.push('Read-only connection. Writes have no evidence and remain untested.')
 if(native.skipped)limitations.push(native.skipped+' eligible files skipped during example discovery.')
 const decision=issues.some(i=>i.priority==='critical')||base.release.blockers?.length||contracts.summary?.failed?'Hold for review':base.release.verify?.length||limitations.length||issues.some(i=>['critical','high'].includes(i.priority))?'Verify before launch':'No blocker in this sample'
 const first=issues[0]??{title:'Confirm the first customer outcome',evidence:limitations[0]||'No blocking observation in this sample.',customerImpact:'Availability and real customer outcomes remain unknown.',suggestedFix:'Define one customer journey with an observable end state.',acceptance:'Complete the journey in a disposable account and verify the result survives a refresh.'}
 return {decision,first,projectChecks:plan.project,evidencePlan,native,coverage:{...counts,files:files.length,pages:pages.length,behavior:contracts.summary??'Not executed',scope:'Matches are candidate connections only. Recorded cases are synthetic. No production assurance.'},limitations,project:projectMap(files),connections:pathsToValue(files),
  sections:['Security','Reliability','Product'].map(name=>({name,issues:issues.filter(i=>i.area===name)})),
  changeSummary:previous?{introduced:[...keys].filter(k=>!old.has(k)),stillVisible:[...keys].filter(k=>old.has(k)),noLongerObserved:[...old].filter(k=>!keys.has(k)),note:'Disappearance alone does not verify a fix.'}:null,
  snapshot:{activation:evidencePlan.activation.map(a=>a.id),surfaces:evidencePlan.changes.index,...native.snapshot,revision:base.revision,issueKeys:[...keys]},changesApplied:[],evidence:{toolAuthority:fde.toolAuthority,operations:fde.operations,firstProductPriority:product.firstPriority,interfaceChecks:product.checks,security:security.sourceInventory,bindings:plan.items,customerPaths:product.audiencePaths,recovery:fde.failureModes,release:base.release,contractCases:contracts.items??[]}}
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
 return ['# '+r.decision,...(r.sandboxReplay?['Original control vectors completed · '+r.sandboxReplay.fixed.executed+'/60 · '+r.sandboxReplay.fixed.comparisons+' returned vectors. Included in the totals below.',...r.sandboxReplay.fixed.items.filter(x=>x.compared).map(x=>x.id+' · '+x.status+' · '+x.compared+'/'+x.required+' · '+x.observations[0].site+' · '+x.observations[0].origin),...(r.sandboxReplay.render.rows.length?['Rendered one text surface with synthetic props. Layout, surrounding workflows and production behavior remain unverified.']:[]),'Executed sample · '+r.sandboxReplay.files+' files · '+r.sandboxReplay.summary.executedContracts+(r.sandboxReplay.summary.executedContracts===1?' contract · ':' contracts · ')+r.sandboxReplay.summary.compared+' comparisons · '+r.sandboxReplay.summary.different+' differences · '+r.sandboxReplay.summary.unknown+' unknown. Static links and models excluded.']:[]),...(r.measuredFinding&&r.measuredFinding!==r.first?['## First measured difference',line(r.measuredFinding)]:[]),...describeFormatter(r.sandboxReplay),...renderContext(r.sandboxReplay),...(r.regressionPair?[renderPair(r.regressionPair)]:[]),'## First priority',line(r.first),c.files+' files · '+c.pages+' pages · Legacy adapter proposals · '+c.matched+' matched ('+c.partial+' partial, '+c.modeled+' modeled) · '+c.ambiguous+' ambiguous · '+c.unmatched+' unmatched',c.scope,...r.limitations,'## Project connections',r.projectChecks.summary.matched+' checked · '+r.projectChecks.summary.different+' differences · '+r.projectChecks.summary.unresolved+' unresolved · '+r.projectChecks.summary.omitted+' omitted',r.projectChecks.scope,...(r.sandboxReplay?['## Isolated example replay',...r.sandboxReplay.contracts.filter(c=>c.executed).map(c=>c.path+' · '+c.family+' · '+(c.consistent+c.different)+' compared · '+c.different+' different'),r.sandboxReplay.summary.compared+' compared · '+r.sandboxReplay.summary.different+' different · '+r.sandboxReplay.summary.unknown+' unknown · '+r.sandboxReplay.summary.skipped+' unsupported',r.sandboxReplay.scope,'## Offline form checks',r.sandboxReplay.forms.checked+' fields checked · '+r.sandboxReplay.forms.unknown+' unknown · '+r.sandboxReplay.forms.conflicts+' conflicting limits',r.sandboxReplay.forms.scope,...r.sandboxReplay.forms.rows.map(f=>f.site+' '+f.kind+' · empty input '+(f.blankAccepted?'accepted':'blocked')+(f.conflict?' · align minimum and maximum lengths':'')),...r.sandboxReplay.rows.filter(x=>x.status==='different').slice(0,25).map(x=>x.fix?x.site+' '+x.symbol+' '+JSON.stringify(x.args)+' returned '+JSON.stringify(x.observed)+' (expected '+JSON.stringify(x.expected)+'). '+x.fix:x.origin==='email compatibility'?x.site+' '+x.args[0]+' returned '+x.observed+' (browser syntax reference '+x.expected+'). Confirm intentional restrictions, align the form and server, and rerun this example.':['decimal example','price-integrity arithmetic'].includes(x.origin)?x.site+' '+JSON.stringify(x.args)+' returned '+x.observed+' (expected '+x.expected+'). Use integer minor units and verify the final formatted total.':x.site+' → '+x.path+' ('+x.symbol+') — rerun the original assertion.')]:[]),...describeImpact(r.evidencePlan),...(r.invoiceExample?[['## Invoice reads','','| Customer | Owner | Expected visible | Before | Scoped sample |','|---|---|---|---|---|',...r.invoiceExample.cases.map(c=>'| '+[c.actor??'signed out',c.owner,c.expected,c.before,c.after].join(' | ')+' |')].join('\n')]:[]),'## Customer examples',r.native.scope,...(r.examplesRun?['Reviewed local execution — '+r.examplesRun.filter(v=>v.status==='consistent').length+' consistent of '+r.examplesRun.length,...r.examplesRun.filter(v=>v.status!=='consistent').map(v=>v.site+' — '+v.status)]:[]),r.native.existing.count+' existing project test calls linked · '+r.native.existing.skipped+' unsupported assertions. These are separate from the catalog.',r.native.summary.consistent+' consistent · '+r.native.summary.different+' different · '+r.native.summary.unresolved+' unresolved',...r.native.checks.filter(x=>x.status!=='consistent').slice(0,15).map(x=>'- '+x.location+' '+x.kind+' ('+x.status+') '+JSON.stringify(x.input)+' → '+(x.observed??'unknown')+' / expected '+x.expected),...r.native.audience.flatMap(a=>['### '+a.name,...a.steps.map((s,i)=>(i+1)+'. '+s.step+' ['+s.status+'] — '+s.evidence)]),...r.native.introduced.map(o=>'New promise to verify — '+o.name+'. '+o.accept),...r.native.changed.map(c=>'Changed example — '+c.location+' '+c.before+' → '+c.after),...(r.native.unseen.length?[r.native.unseen.length+' examples lost coverage. Verify manually.']:[]),...r.sections.flatMap(s=>['## '+(s.name==='Reliability'?'Reliability and operations (FDE)':s.name),...(s.issues.length?s.issues.map(line):['No issue identified in this sample.'])]),'## Changes','No edits applied by this review.',...(r.changeSummary?[r.changeSummary.introduced.length+' new · '+r.changeSummary.stillVisible.length+' still visible · '+r.changeSummary.noLongerObserved.length+' no longer observed',r.changeSummary.note]:[])].join('\n\n')
}
