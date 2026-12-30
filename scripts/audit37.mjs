import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const read=f=>JSON.parse(readFileSync(f))
const load=k=>JSON.parse(gunzipSync(readFileSync('benchmarks/'+k+'-results.json.gz')))
const check=(a,b)=>assert.deepEqual(a,b)
function measured(r){
 const ids=new Set(),out=new Map()
 for(const c of r.cases){
  assert(!ids.has(c.id))
  ids.add(c.id)
  if(c.status==='unknown')continue
  assert(c.attempted&&['different','consistent'].includes(c.status))
  out.set(c.id,c.status)
 }
 check(out.size,r.completed)
 check(ids.size-out.size,r.unknown)
 check([...out.values()].filter(x=>x==='different').length,r.different)
 return out
}
const earlier=load('holdout35'),repair=load('replay36'),fresh=load('holdout37')
check(new Set([...earlier,...fresh].map(r=>r.project.toLowerCase())).size,20)
const notes=[]
function audit(rows,cohort,base){
 const pins=read('benchmarks/holdout'+cohort+'-pins.json')
 const table=['| Project | Files / eligible | Before | After | Agreed | Different | Unknown | Lost IDs | Changed outcomes |','|---|---:|---:|---:|---:|---:|---:|---:|---:|']
 const totals=[0,0,0,0,0,0,0]
 let passes=0,wins=0
 check(rows.length,10)
 for(const [i,r] of rows.entries()){
  check(pins[i],{project:r.project,revision:r.revision})
  check(r.previous.version,'0.20.0-preview.'+(base?10:11))
  check(r.current.version,'0.20.0-preview.'+(rows===earlier?11:12))
  if(process.env['VERIFY_'+cohort]){
   const data=read(resolve(process.env['VERIFY_'+cohort],i+'.json'))
   check(createHash('sha256').update(JSON.stringify(data.files)).digest('hex'),r.digest)
   check(data.files.length,r.sampled)
   check(data.revision,r.revision)
  }
  if(!base){check(r.previous,earlier[i].current);check(r.digest,earlier[i].digest)}
  const old=measured(r.previous),a=base?old:measured(earlier[i].previous),b=measured(r.current)
  const missing=m=>[...m.keys()].filter(k=>!b.has(k))
  const changed=m=>[...m.keys()].filter(k=>b.has(k)&&m.get(k)!==b.get(k))
  check(r.dropped,missing(old));check(r.changed,changed(old));check(r.added,[...b.keys()].filter(k=>!old.has(k)))
  const lost=missing(a).length,delta=changed(a).length
  if(b.size&&b.size>=a.size&&!lost&&!delta)passes++
  if(b.size>a.size)wins++
  const stats=[a.size,b.size,b.size-r.current.different,r.current.different,r.current.unknown,lost,delta]
  stats.forEach((x,j)=>totals[j]+=x)
  const url='https://github.com/'+r.project
  table.push('| ['+r.project+']('+url+'/tree/'+r.revision+') | '+r.sampled+'/'+r.eligible+' | '+stats.join(' | ')+' |')
  if(rows===fresh)for(const c of r.current.cases.filter(c=>c.status==='different')){
   const [path,line]=c.site.split(':')
   notes.push('- '+r.project+' · '+c.symbol+' · ['+c.site+']('+url+'/blob/'+r.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line+') · '+(a.get(c.id)==='different'?'also differed before':'new disagreement'))
  }
 }
 table.push('| Total | | '+totals.join(' | ')+' |','',passes+'/10 returned at least one output, preserved all prior measured IDs and outcomes, and matched or increased coverage. '+wins+'/10 increased.')
 console.log(cohort,passes,wins,totals)
 return table
}
const mcp=read('benchmarks/canvas37.json')
const sample=fresh.find(r=>r.project===mcp.project)
check(mcp.revision,sample.revision)
check(mcp.receipts[0].summary.compared,0)
check(mcp.receipts[1].summary.consistent,18)
check(mcp.receipts[1].summary.unknown,0)
check(new Set(mcp.receipts[1].added.map(x=>x.id)),new Set(sample.added))
check(mcp.receipts[1].added.filter(x=>x.symbol==='isExcused').length,9)
check(mcp.receipts[1].added.filter(x=>x.symbol==='isMissing').length,9)
const first=audit(earlier,35,true),second=audit(repair,35,false),third=audit(fresh,37,true)
const text=['# Mr Bugsy functional replay audit','',
'## Final blind comparison • preview.10 to preview.12','',
'Ten projects frozen in f430d82 before source retrieval. No project replacements or runtime changes. Each package received the same JS/TS sample, with evaluation order alternated. Only completed calls from existing project assertions count. Inputs and outcomes are tracked per project and case ID.','',...third,'',
'The added calls came from [Canvas grade entry tests](https://github.com/instructure/canvas-lms/blob/'+fresh[5].revision+'/ui/shared/grading/__tests__/GradeInputHelper.test.js#L35). They cover how excused and missing grades are recognized. All 18 matched. The count measures examples, not unique functions. A tie means retained coverage. It does not establish a competitive win.','',
'## Independent transport check','','With both package roots configured, run node scripts/canvas37.mjs. The script fetches two public files, checks their digests, and calls review_saas_product over local MCP stdio. Preview.10 ran zero examples on this pair. Preview.12 ran nine isExcused and nine isMissing examples. All 18 agreed and their IDs match the additions from the larger sample. These are the same cases and receive no extra credit.','','## First blind comparison • preview.10 to preview.11','',
'This earlier group was pinned in 3e512d5. Grist produced zero results. Chatwoot gained four net comparisons while losing seven earlier IDs. The volume increase alone hid this regression.','',...first,'',
'## Same inputs after correction • preview.10 to preview.12','',
'Separate capacity for additional namespace calls protects the earlier named imports. Explicit TypeScript project references now help resolve sibling imports. This table uses the first baseline on the same ten projects after development.','',...second,'',
'## Final blind disagreements','',
'These calls need reproduction in their original test environment. Setup, unavailable dependencies and runtime differences may explain them. None are counted as confirmed application defects.','',...notes,'',
'## Scope and reproduction','',
'These measurements use the packaged function replay engine with a common installed dependency tree. Samples favor test pairs and include at most 600 files. No full applications were booted. The runner excludes generated checks, the original 60-control catalog and browser sessions. Unknown counts cover linked examples only. An agreement does not guarantee that the app is correct.','',
'From the checkout with dependencies installed, set BUGSY_SAMPLES to a fresh temporary directory and BUGSY_PREVIOUS and BUGSY_CURRENT to the extracted preview.10 and preview.12 roots. Run python scripts/final28-sample.py --holdout37 and node scripts/holdout33.mjs --holdout37. Set VERIFY_37 to that sample directory for optional digest verification. Run node scripts/audit37.mjs to audit the compressed receipts. The two earlier runs use --holdout35 with preview.10 and preview.11, then --repair35 with preview.12 on the same cache.','']
writeFileSync('docs/reports/FUNCTIONAL-AUDIT.md',text.join('\n'))
