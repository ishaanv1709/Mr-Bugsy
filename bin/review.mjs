#!/usr/bin/env node
import {execFileSync} from 'node:child_process'
import {projectExamples} from '../src/project-examples.js'
import {rewind,rewindText,verifyGuard} from '../src/rewind.js'
import {rewindDemo,demoFrames} from '../src/rewind-demo.js'
import {filesFromFolder,sourceFromGithub} from '../core.js'
import {reviewFolder,renderFounder} from '../src/founder.js'
import {resolve,join} from 'node:path'
import {realpathSync,readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const [source,...args]=process.argv.slice(2)
if(!source||source==='--help'){
 console.log('mr-bugsy-review <folder | GitHub URL | --demo> [--observe | --native] [--brief description] [--audiences a,b] [--previous report.json] [--rewind --depth 5 --complaint text] [--check example.json] [--replay-examples | --functions | --compare-parent] [--trusted-examples] [--rehearse]')
}else if(args.includes('--native')){
 if(args.length!==1||source==='--demo')throw Error('Use mr-bugsy-review <folder or GitHub URL> --native')
 const {nativeReview}=await import('../src/native-review.js')
 const result=source.startsWith('https://github.com/')?await (await import('../core.js')).withGithubFolder(source,nativeReview):await nativeReview(source)
 console.log(result.content[0].text)
 if(!result.structuredContent.passed)process.exitCode=2
}else if(args.includes('--observe')){
 if(args.length!==1||source==='--demo')throw Error('Use mr-bugsy-review <folder or GitHub URL> --observe')
 const github=source.startsWith('https://github.com/')
 const files=github?await sourceFromGithub(source,undefined,'whole'):await filesFromFolder(resolve(source),'whole')
 const result=await (await import('../src/project-review.js')).projectReview(files,undefined,true)
 console.log(result.content[0].text)
}else{
 const opt=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:null
 const demo=source==='--demo',github=source.startsWith('https://github.com/')
 const folder=demo?fileURLToPath(new URL('../examples/demo-app',import.meta.url)):resolve(source)
 if(args.includes('--compare-parent')){if(github||demo)throw Error('Select a local Git folder.');args.push('--functions')}
 const replay=args.includes('--functions')||args.includes('--replay-examples')
 const files=github?await sourceFromGithub(source,args.includes('--rewind')?{depth:Number(opt('--depth')??5),complaint:opt('--complaint')??''}:undefined,replay):await filesFromFolder(folder,replay)
 if(!files.length)throw Error('No eligible project files were found.')
 if(opt('--check')){
  const check=verifyGuard(demo?demoFrames().at(-1).files:files,JSON.parse(readFileSync(opt('--check'),'utf8')))
  console.log(JSON.stringify(check))
  process.exitCode=check.status==='consistent'?0:check.status==='different'?1:2
 }else{
 const previous=opt('--previous')?JSON.parse(readFileSync(opt('--previous'),'utf8')).snapshot:null
 if(opt('--previous')&&!Array.isArray(previous?.issueKeys))throw Error('Expected a prior founder report')
 const report=reviewFolder(files,{rehearse:demo||args.includes('--rehearse'),sourceType:github?'github':'folder',description:opt('--brief')||(demo?'Invoicing software for freelancers and agencies':''),audiences:(opt('--audiences')||(demo?'freelancers,agencies':'')).split(',').map(x=>x.trim()).filter(Boolean)},previous)
 if(demo)await (await import('../src/invoice-example.js')).invoiceExample(report)
 if(args.includes('--rewind')){

  report.rewind=demo?rewindDemo():files.rewind??rewind(folder,{working:files,depth:Number(opt('--depth')??5),complaint:opt('--complaint')??''})
 }
 if(args.includes('--replay-examples')||args.includes('--functions')){
  const {summary,forms}=await (await import('../src/example-replay.js')).addReplay(report,files,{browser:!args.includes("--functions")})
  if(args.includes('--compare-parent')){
   const {pairedExamples,parentSources}=await import('../src/regression-pair.js')
   const sample=files.replayFiles??files
   const {applyRevision}=await import('../src/prior-expectations.js')
   applyRevision(report,await pairedExamples(sample,parentSources(folder,sample),report.sandboxReplay))
  }
  if(summary.different||forms.conflicts||report.regressionPair?.counts.regressed||report.regressionPair?.priorExpectations?.regressed)process.exitCode=1
  else if(report.regressionPair?.priorExpectations?.removed||report.regressionPair?.counts.unverified||!summary.compared||summary.unknown||forms.unknown)process.exitCode=2
 }
 if(args.includes('--trusted-examples')){
  if(github||parseInt(process.versions.node)<24)throw Error('Use Node 24+ with a reviewed trusted local fixture only.')
  const worker=realpathSync(fileURLToPath(new URL('../src/project-worker.mjs',import.meta.url)))
  const trustedRoot=realpathSync(folder)
  const {candidates}=projectExamples(files)
  const raw=execFileSync(process.execPath,['--permission','--allow-fs-read='+trustedRoot,'--allow-fs-read='+worker,worker],{cwd:trustedRoot,timeout:45000,windowsHide:true,input:JSON.stringify(candidates),env:{NODE_ENV:'test',SystemRoot:process.env.SystemRoot},stdio:['pipe','pipe','ignore']})
  const rows=JSON.parse(raw)
  if(rows.length!==candidates.length||rows.some((r,i)=>r.id!==candidates[i].id))throw Error('Incomplete example results')
  report.examplesRun=rows
  if(!rows.length||rows.some(r=>r.status!=='consistent'))process.exitCode=1
 }
 const directory=mkdtempSync('bugsy-release-')
 for(const [file,data] of [['report.md',renderFounder(report)+(report.rewind?'\n\n'+rewindText(report.rewind):'')],['report.json',JSON.stringify(report,null,2)]]){
  writeFileSync(join(directory,file),data+'\n',{flag:'wx',mode:0o600})
 }
 if(report.rewind){
  console.log(rewindText(report.rewind))
  for(const c of report.rewind.changes)writeFileSync(join(directory,'candidate-'+c.key+'.json'),JSON.stringify(c.guard,null,2)+'\n',{mode:0o600,flag:'wx'})
 }
 console.log(renderFounder(report).split('## Security')[0])
 console.log('Full review saved to '+resolve(directory))
 }
}
