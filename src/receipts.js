import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {generate} from './regression.js'

const sha=x=>createHash('sha256').update(x).digest('hex')
export function coverageManifest(report,tests){
 const expected=generate(report.investigation).plans
 const checks=[...new Set([...expected,...tests].map(t=>t.id))].map(id=>{
  const t=tests.find(e=>e.id===id), plan=expected.find(p=>p.id===id)
  return {id,critical:Boolean(plan?.critical||t?.critical),status:t?.status||'unknown',scope:plan?'current':'retained or supplied'}
 })
 const counts=Object.fromEntries(['passed','failed','unknown','out of scope'].map(key=>[key,checks.filter(t=>t.status===key).length]))
 return {checks,counts,missingOptional:checks.filter(t=>!t.critical&&t.status==='unknown').map(t=>t.id),
   sample:report.coverage,framework:report.investigation.graph?.limits,partial:!!report.investigation.limits.partial,uninspected:'Unknown outside sampled inputs',
   exclusions:['Production deployment','Customer outcomes','Unobserved paths'],production:'unverified',
   recovery:'Policy simulations alone establish no application behavior',origin:'caller declaration'}
}
export function evidenceInputs({revision,suite,adapter,dependencies,source}){
 return {revision,suite:sha(suite),adapter:sha(adapter),dependencies:sha(dependencies),source:sha(source)}
}
export function validateReceipt(r,current,log){
 if(!r||!current||!log||!Number.isInteger(r.exit)||r.origin!=='local runner'||r.runner!==runner||
 !Number.isFinite(Date.parse(r.time))||r.output!==sha(log)||!['revision','suite','adapter','dependencies','source'].every(k=>current[k]&&r.inputs?.[k]===current[k]))return 'unknown'
 let tests
 try{tests=parseLog(log)}catch{return 'unknown'}
 if(!tests.length||new Set(tests.map(t=>t.id)).size!==tests.length||tests.some(t=>t.revision!==current.revision||!['passed','failed'].includes(t.status))||
 JSON.stringify(tests)!==JSON.stringify(r.tests))return 'unknown'
 return tests.some(t=>t.status==='failed')?(r.exit===1?'failed':'unknown'):r.exit===0?'passed':'unknown'
}
const runner='Mr Bugsy '+JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
const parseLog=log=>log.split(/\r?\n/).filter(l=>/^(?:# )?BUGSY \{/.test(l)).map(l=>JSON.parse(l.slice(l.indexOf('BUGSY ')+6)))
// Private entry point for bundled synthetic fixtures. Never accept commands from a tool call.
export async function observeFixture(dir,filename,revision,readInputs){
 const inputs=readInputs()
 let log,exit=0
 try{log=(await promisify(execFile)(process.execPath,[filename,'--approved-local-fixture'],{cwd:dir,env:{...process.env,MR_BUGSY_REVISION:revision},windowsHide:true,timeout:90000})).stdout}
 catch(error){if(error.code!==1)throw error;log=error.stdout;exit=error.code}
 const receipt={runner,node:process.version,platform:process.platform,origin:'local runner',time:new Date().toISOString(),inputs,output:sha(log),exit,tests:parseLog(log)}
 const status=validateReceipt(receipt,readInputs(),log)
 if(status==='unknown')throw Error('Receipt incomplete or inconsistent. '+log.slice(0,450))
 return {receipt,log,exit,status}
}
export function fixtureInputs(dir,filename,revision){
 const read=p=>readFileSync(join(dir,p),'utf8')
 const bundle=names=>JSON.stringify(names.map(n=>[n,read(n)]))
 const team=filename==='expanded.mjs'
 return evidenceInputs({revision,suite:read(filename),adapter:bundle(team?['fixture.mjs','base.mjs','app/controls.mjs']:['fixture.mjs']),
 source:bundle(['app/invoice.mjs','app/package.json',...(team?['app/workspace.mjs','app/workspace.test.mjs','app/amounts.mjs','app/amounts.test.mjs']:[])]),
 dependencies:readFileSync(new URL('../package.json',import.meta.url),'utf8')+readFileSync(new URL('./dependency-lock.json',import.meta.url),'utf8')})
}
