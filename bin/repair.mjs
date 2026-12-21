#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs'
import {repairPlan,compileSuite} from '../src/repair-kit.js'
const [mode,file,output]=process.argv.slice(2)
async function carriers(demo){
 const {carrierFiles}=await import('../src/carrier-local.js')
 const paths=demo?['carriers','carrier-check'].map(name=>new URL('../examples/'+name+'.json',import.meta.url)):[file,output]
 const report=carrierFiles(...paths)
 console.log(JSON.stringify(report,null,2))
 return report
}
async function invoices(demo){
 const {fitLocal}=await import('../src/invoice-local.js')
 const files=demo?['rates','history'].map(f=>new URL('../benchmarks/invoice-study/public/'+f+'.json',import.meta.url)):process.argv.slice(3)
 if(demo)files.push(new URL('../benchmarks/invoice-study/private/held.json',import.meta.url))
 const result=fitLocal(files)
 console.log(JSON.stringify(result,null,2))
 return result
}
async function formulas(demo){
 const {formulaFiles}=await import('../src/formula-catalog.js')
 const paths=demo?['catalog','validation'].map(name=>new URL('../examples/formula/'+name+'.json',import.meta.url)):[file,output]
 const report=formulaFiles(...paths)
 console.log(JSON.stringify(report,null,2))
 return report
}
if(mode==='contracts'){
 const {contracts}=await import('../src/security/contracts-cli.js')
 await contracts(process.argv.slice(3))
}
else if(mode==='headers'&&file&&output){
 const {headerCandidate}=await import('../src/security/control-report.js')
 const policy=JSON.parse(readFileSync(file,'utf8'))
 if(!policy||Array.isArray(policy)||typeof policy!=='object')throw Error('Provide a response header object')
 const proposal=headerCandidate(policy)
 writeFileSync(output,JSON.stringify(proposal.candidate,null,2)+'\n',{flag:'wx',mode:0o600})
 console.log(JSON.stringify({...proposal,output},null,2))
}
else if(mode==='verify-carriers'){
 const {verifyCarriers}=await import('../src/carrier-local.js')
 const result=verifyCarriers(process.argv.slice(3))
 console.log(JSON.stringify(result,null,2))
 if(!result.passed)process.exitCode=1
}
else if(mode==='verify-formulas'){
 const {verifyFiles}=await import('../src/formula-verify.js')
 const result=verifyFiles(process.argv.slice(3))
 console.log(JSON.stringify(result,null,2))
 if(!result.passed)process.exitCode=1
}
else if(mode==='labels'){
 const {labelsLocal}=await import('../src/formula-labels.js')
 console.log(JSON.stringify(labelsLocal(process.argv.slice(3)),null,2))
}
else if(mode==='carriers'&&file)await carriers(file==='demo')
else if(mode==='formulas'&&file)await formulas(file==='demo')
else if(mode==='invoices')await invoices(file==='demo')
else if(mode==='showcase'){
 const {execFileSync}=await import('node:child_process')
 const {runLocal,recoverLocal}=await import('../src/reconcile-runner.js')
 const {resolve}=await import('node:path')
 const shipping=await carriers(true)
 if(shipping.pending.length||!shipping.questions.length||shipping.validation.after!==shipping.validation.total||shipping.validation.before>=shipping.validation.after)throw Error('Shipping replay failed')
 const catalog=await formulas(true)
 if(catalog.validation.regressed||catalog.validation.after!==catalog.validation.total)throw Error('Formula replay failed')
 const billing=runLocal([],true)
 const benefits=recoverLocal([],true)
 if(billing.initial>=billing.checked||billing.matched!==billing.checked||!benefits.initialMisses||benefits.pending.length||benefits.remainingMisses)throw Error('Incomplete recovery')
 for(const [name,r] of [['Billing',billing],['Benefits',benefits]]){
   console.log(name+' | '+(r.initialMisses??r.checked-r.initial)+' sample mismatches before repair | '+r.directory)
   const cwd=resolve(r.directory)
   execFileSync(process.execPath,['--permission','--allow-fs-read='+cwd,'regression.mjs'],{cwd,stdio:'inherit',timeout:15000,windowsHide:true})
 }
 console.log('Restoring metered rates from synthetic invoice history')
 const fitted=await invoices(true)
 if(fitted.holdout.matched!==fitted.holdout.total||fitted.matched<=fitted.initial)throw Error('No improvement on historical records')
 console.log('Review the reports and candidate files in the new directories. History agreement does not establish future accuracy.')
}
else if(mode==='demo'){
 if(Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24+ for the repair comparison')
 const {execFileSync}=await import('node:child_process')
 const {fileURLToPath}=await import('node:url')
 execFileSync(process.execPath,[fileURLToPath(new URL('../benchmarks/blind-repair/drift-study.mjs',import.meta.url))],{stdio:'inherit',windowsHide:true})
}
else if(mode==='recover'&&(file==='--approved-local-fixture'||file==='demo')){
 const {recoverLocal}=await import('../src/reconcile-runner.js')
 console.log(JSON.stringify(recoverLocal(process.argv.slice(4),file==='demo'),null,2))
}
else if(mode==='reconcile'&&(file==='--approved-local-fixture'||file==='demo')){
 const {runLocal}=await import('../src/reconcile-runner.js')
 console.log(JSON.stringify(runLocal(process.argv.slice(4),file==='demo'),null,2))
}
else if(mode==='plan'&&file)console.log(JSON.stringify(repairPlan(readFileSync(file,'utf8')),null,2))
else if(mode==='build'&&file&&output)writeFileSync(output,compileSuite(JSON.parse(readFileSync(file,'utf8'))).code,{flag:'wx'})
else if(mode==='protect'&&file==='--approved-local-fixture'){
 const {protect}=await import('../src/guard.js')
 console.log(JSON.stringify(protect(process.argv.slice(4)),null,2))
}
else if(mode==='measure'&&file==='--approved-local-fixture'){
 const {measure}=await import('../src/measure.js')
 console.log(JSON.stringify(measure(process.argv.slice(4)),null,2))
}
else {
 if(mode&&!['-h','--help','help'].includes(mode))process.exitCode=2
 console.log("Mr Bugsy repair kit · use local synthetic fixtures\n  mr-bugsy-repair showcase                         Run all five examples on Node 24+\n  mr-bugsy-repair contracts auto-demo\n  mr-bugsy-repair contracts demo\n  mr-bugsy-repair contracts checkout https://github.com/owner/repo\n  mr-bugsy-repair contracts folder --inspect\n  mr-bugsy-repair contracts vectors\n  mr-bugsy-repair contracts folder --trusted-local [--plan | --apply DIGEST | --compare previous.json]\n  mr-bugsy-repair headers policy.json candidate.json\n  mr-bugsy-repair verify-carriers rates.json candidate.json checks.json\n  mr-bugsy-repair carriers demo\n  mr-bugsy-repair carriers rates.json [checks.json]\n  mr-bugsy-repair formulas demo                    Try a catalog with separate validation\n  mr-bugsy-repair formulas catalog.json [validation.json]\n  mr-bugsy-repair verify-formulas catalog.json candidate.json validation.json\n  mr-bugsy-repair labels catalog.json [mapping.json candidate.json]\n  mr-bugsy-repair invoices rates.json history.json [holdout.json]\n  mr-bugsy-repair plan brief.md\n  mr-bugsy-repair build traces.json regression.mjs\n  mr-bugsy-repair demo                             Replay the original regression study\n\nOnly run these on reviewed trusted fixtures, Node 24+\n  mr-bugsy-repair reconcile --approved-local-fixture current.mjs approved.mjs seeds.json [normalize.mjs]\n  mr-bugsy-repair recover --approved-local-fixture schema.json rules.json approved.mjs [budget]\n  mr-bugsy-repair measure --approved-local-fixture regression.mjs module.mjs [...]\n  mr-bugsy-repair protect --approved-local-fixture regression.mjs module.mjs [...]\n\nReview candidates before use. Label substitution preserves numeric data.\nhttps://github.com/ishaanv1709/Mr-Bugsy/blob/main/REPAIR.md")
}
