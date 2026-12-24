import {posix} from 'node:path'
import {createHash} from 'node:crypto'

export const fingerprint=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24)
const excluded=/(?:^|\/)(?:tests?|__tests__|testdata|fixtures?|examples?|generated|mocks?|stories|dist|node_modules|vendor|migrations|spec|docs|e2e(?:[-_]tests?)?)\/|(?:\.test|\.spec|_test|\.stories|\.gen|\.generated)\.\w+$|(?:^|\/)test_\w+\.py$/i
export const production=path=>!excluded.test(path)
const languages={js:'JavaScript',mjs:'JavaScript',jsx:'JavaScript',cjs:'JavaScript',ts:'TypeScript',tsx:'TypeScript',vue:'Vue',svelte:'Svelte',astro:'Astro',html:'HTML',htm:'HTML',py:'Python',rb:'Ruby',go:'Go',php:'PHP',java:'Java',rs:'Rust',cs:'C#'}
const types={
 screen:/<(?:form|input|select|button|textarea|dialog)\b/i,
 endpoint:/\b(?:Route::|router\.|app\.(?:get|post|patch|put|delete)\(|urlpatterns\s*=|HandleFunc\(|@(?:Get|Post|Request)Mapping\b|@[\w.]+\.route\()/i,
 storage:/\b(?:INSERT INTO|UPDATE \w+ SET|\.save\(|\.create\(|\.upsert\(|\.insert\(|\.SaveChanges|db\.Exec|repository\.|\.commit\()/i,
 model:/\b(?:models\.Model|Schema::create|@Entity\b|ActiveRecord::Base|extends Model\b|CREATE TABLE|gorm:)/i,
 worker:/\b(?:enqueue|dispatch_async|perform_async|ShouldQueue|shared_task|BackgroundService|queue\.add|\.delay\(|JobScheduler|@Scheduled)\b/i,
 completion:/\b(?:saved successfully|payment successful|booking confirmed|order complete|invite sent|upload complete|successfully created)\b/i,
 calculation:/\b(?:calculate\w*|compute\w*|[a-z_]*(?:discount|sales_tax|subtotal|rounding|quota)[a-z_]*)\b/i,
 policy:/\b(?:privacy policy|data retention|retention period|consent record|privacy notice)\b/i
}
const lane=[
 ['booking',/\b(?:booking|reservation|reserveSeat|bookAppointment|reserve_slot)s?\b/i,'Use two synthetic requests for the last available slot.','At most one confirmed allocation and a clear alternative for the other request.'],
 ['checkout',/\b(?:checkout|payment_intent|createOrder|placeOrder|capturePayment)\b/i,'Return payment success, interrupt fulfillment and retry the same order.','One payment and one fulfilled order, or an explicit pending state with recovery.'],
 ['export',/\b(?:exportCsv|export_file|exportData|downloadReport|export_to_csv|exportCSV|export data)\b/i,'Export two synthetic records containing a comma and a line break, then re-import.','Both records and every value survive the round trip.'],
 ['invite',/\b(?:sendInvite|send_invitation|inviteMember|inviteUser|invite user|invite team)\b/i,'Queue an invitation, pause delivery and retry once.','A single delivered message, with pending shown until delivery.'],
 ['search',/\b(?:searchQuery|search_term|searchResults|search_query|search results|type="search")/i,'Search for an absent value, clear the filter, then repeat a known query.','An actionable empty state, then the original results without stale filters.'],
 ['upload',/\b(?:uploadFile|fileUpload|upload_file|type="file")/i,'Interrupt an upload near completion, resume once and reopen the destination.','One complete item is visible and no premature success is shown.'],
 ['subscription',/\b(?:startTrial|trial_ends_at|cancelSubscription|subscription_plan|start trial)\b/i,'Advance a controlled clock across the published trial deadline.','Access and billing messages agree with the declared cutoff before and after.']
]
const routePattern=/(?:\b(?:app|router|Route:)[.:](?:get|put|post|patch|delete|route)|\b(?:path|HandleFunc|re_path)|@(?:Get|Post|Request)Mapping)\s*\(\s*['"]([/\w.-]{2,120})['"]/gi
const callPattern=/(?:\b(?:fetch|axios\.(?:get|put|post|patch|delete)|request)\s*\(\s*|\baction\s*=\s*)['"](\/[\w./-]{1,120})['"]/gi
const route=s=>('/'+s).replace(/\/+/g,'/').replace(/\/$/,'')
const where=(file,i)=>file.path+':'+(file.content.slice(0,i).split('\n').length)
export function applicationMap(files){
 const languagesSeen={},roles={},journeys=new Map(),defs=new Map(),calls=[],imports=[],paths=new Set(files.map(f=>f.path)),byFile=new Map()
 let eligible=0,skipped=0
 for(const f of files){
  const lang=languages[posix.extname(f.path).toLowerCase().slice(1)]
  if(!lang||!production(f.path))continue
  if(f.content.length>450000){skipped++;continue}
  eligible++
  languagesSeen[lang]=(languagesSeen[lang]||0)+1
  const text=f.content,markers={}
  for(const [key,re] of Object.entries(types)){
   const m=re.exec(text)
   if(!m)continue
   const entry=roles[key]??={files:0,examples:[]}
   entry.files++
   markers[key]=where(f,m.index)
   if(entry.examples.length<3)entry.examples.push(markers[key])
  }
  byFile.set(f.path,markers)
  for(const [name,re,input,expect] of lane){
   const match=re.exec(text)
   if(!match)continue
   const j=journeys.get(name)||{name,input,expect,evidence:[],status:'proposed only'}
   if(j.evidence.length<4)j.evidence.push(where(f,match.index))
   journeys.set(name,j)
  }
  for(const m of text.matchAll(routePattern)){
   const k=route(m[1])
   if(!k)continue
   defs.set(k,defs.has(k)?null:{at:where(f,m.index),markers})
  }
  for(const m of text.matchAll(callPattern))if(calls.length<3000)calls.push({from:where(f,m.index),target:route(m[1])})
  if(markers.screen)for(const m of text.matchAll(/(?:from\s+|require\(\s*)['"](\.\.?\/[\w./-]{1,145})['"]/g)){
   if(imports.length>=3000)break
   const base=posix.join(posix.dirname(f.path),m[1])
   const targets=['','.js','.ts','.tsx','.jsx','.vue','/index.ts','/index.js'].map(x=>base+x).filter(x=>paths.has(x))
   if(targets.length===1)imports.push({from:where(f,m.index),to:targets[0]})
  }
 }
 const links=[]
 for(const {from,target} of calls){
  const hit=defs.get(target)
  if(hit&&from.split(':')[0]!==hit.at.split(':')[0])links.push({from,to:hit.at,basis:'same literal route',nearby:hit.markers.storage||hit.markers.worker})
 }
 for(const {from,to} of imports){
  const m=byFile.get(to)
  if(m?.storage||m?.worker||m?.calculation||m?.endpoint)links.push({from,to,basis:'resolved relative import',nearby:m.storage||m.worker||m.calculation||m.endpoint})
 }
 return {eligible,skipped,languages:languagesSeen,roles,linkCount:links.length,links:links.slice(0,10),journeys:[...journeys.values()],limits:'File signals and literal links only. A nearby write does not prove the handler reached it. Journey expectations are proposals for owner review.'}
}
