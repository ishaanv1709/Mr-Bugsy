import {createHash} from 'node:crypto'

// Read only recognised test report names. Never print failure text, test titles or attachments.
export const receiptFile=/(?:^|\/)(?:(?:playwright|vitest|jest)(?:-report|-results)\.json|(?:test-results|playwright-report)\/(?:results|report)\.json)$/i
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const validName=x=>typeof x==='string'&&x.trim().length>0&&x.length<=4096
function readCases(data,emit){
 if(Array.isArray(data.testResults)){
  let count=0
  for(const suite of data.testResults){
   if(!validName(suite.name)||!Array.isArray(suite.assertionResults))throw Error()
   if(suite.status==='failed'&&!suite.assertionResults.some(t=>t.status==='failed'))throw Error()
   for(const t of suite.assertionResults){
    const state={passed:'passed',failed:'failed',skipped:'skipped',pending:'skipped',todo:'skipped',disabled:'skipped'}[t.status]
    if(!validName(t.fullName)||typeof state!=='string')throw Error()
    emit(['assertion',suite.name,t.fullName],state,'testResults/'+count++)
   }
  }
  if(data.numTotalTests!==count||data.numRuntimeErrorTestSuites>0)throw Error()
  return 'Jest / Vitest'
 }
 if(!Array.isArray(data.suites)||!data.stats||data.errors?.length)throw Error()
 let count=0
 function walk(suites,depth=0){
  if(depth>40)throw Error()
  for(const suite of suites){
   for(const spec of suite.specs??[]){
    if(!validName(spec.id)||!Array.isArray(spec.tests))throw Error()
    for(const test of spec.tests){
     const last=test.results?.at(-1)?.status
     let state
     if(test.status==='skipped'||test.expectedStatus==='skipped')state='skipped'
     else if(test.status==='flaky')state='flaky'
     else if(test.status==='unexpected')state='failed'
     else if(test.status==='expected'&&test.expectedStatus==='passed'&&last==='passed')state='passed'
     else if(test.status==='expected'&&test.expectedStatus==='failed'&&last==='failed')state='expectedFailure'
     else throw Error()
     const images=test.results?.at(-1)?.attachments?.filter(a=>a.contentType==='image/png')??[]
     const visual=state==='failed'&&['expected','actual','diff'].every(tag=>images.some(image=>image.name?.endsWith('-'+tag+'.png')))
     emit(['browser',spec.id,test.projectId??test.projectName??''],state,'spec/'+count++,visual)
    }
   }
   if(suite.suites)walk(suite.suites,depth+1)
  }
 }
 walk(data.suites)
 const counts=['expected','unexpected','flaky','skipped'].map(s=>data.stats[s])
 if(!counts.every(Number.isSafeInteger)||count!==counts.reduce((a,b)=>a+b,0))throw Error()
 return 'Playwright'
}
export function testReceipts(files,now=Date.now()){
 const result={reports:0,cases:0,passed:0,failed:0,skipped:0,flaky:0,expectedFailure:0,incomplete:0,examples:[],scope:'Recorded CI results only. Build identity and provenance unverified. No project code executed.'}
 const keys=new Set()
 result.visualDifferences=0
 for(const f of files.filter(f=>receiptFile.test(f.path))){
  result.reports++
  try{
   if(result.reports>100||f.size>8*1024*1024)throw Error()
   const data=JSON.parse(f.content)
   const time=data.testResults?data.startTime:Date.parse(data.stats?.startTime)
   if(!Number.isFinite(time)||time>now||now-time>30*86400000)throw Error()
   const rows=new Map()
   const format=readCases(data,(identity,state,index,visual=false)=>{
    const key=hash([f.path,identity])
    if(rows.has(key)||keys.has(key)||keys.size+rows.size>=50000)throw Error()
    rows.set(key,{state,index,visual})
   })
   const totals=Array.from(rows.values())
   if(!rows.size)throw Error()
   if(data.testResults){
    const failed=totals.filter(t=>t.state==='failed').length
    if(data.numFailedTests!==failed||(data.success===false&&!failed))throw Error()
   }else if(['flaky','skipped','unexpected'].some(k=>data.stats[k]!==totals.filter(t=>t.state===(k==='unexpected'?'failed':k)).length))throw Error()
   for(const [key,{state,index,visual}] of rows){
    keys.add(key)
    if(visual)result.visualDifferences++
    result.cases++
    result[state]++
    if(state!=='passed'&&result.examples.length<12)result.examples.push({source:f.path,format,index,state,caseId:key.slice(0,16)})
   }
  }catch{
   result.incomplete++
   if(result.examples.length<12)result.examples.push({source:f.path,state:'Incomplete, stale, inconsistent or unsupported report'})
  }
 }
 result.inventory=hash([...keys].sort())
 result.status=!result.reports?'not supplied':result.incomplete?'incomplete':result.failed?'failed':result.passed!==result.cases?'verification required':'recorded pass'
 return result
}
