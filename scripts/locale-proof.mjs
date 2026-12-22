import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {replayExamples} from '../src/example-replay.js'
import assert from 'node:assert/strict'

const revision='5af68d14a35ae259c2d94c8d8a6ac9e873a5f693'
const base='app/client/src/widgets/InputWidget/component/'
async function source(file,hash){
 const path=base+file
 let content
 if(process.argv.includes('--download')){
  const res=await fetch('https://raw.githubusercontent.com/appsmithorg/appsmith/'+revision+'/'+path,{signal:AbortSignal.timeout(25000)})
  assert(res.ok,'Pinned source unavailable')
  content=await res.text()
 }else{
  if(!process.env.APPSMITH_FOLDER)throw Error('Pass --download or set APPSMITH_FOLDER to the pinned checkout')
  content=readFileSync(process.env.APPSMITH_FOLDER+'/'+path,'utf8')
 }
 assert.equal(createHash('sha256').update(content).digest('hex'),hash)
 return {path,content}
}
const original=await source('utilities.ts','07a17e8d9c13a25a6449572e117cfab5ccde71bf20eb045d232b898f8b770512')
const tests=await source('utilities.test.ts','2f2b7d79622df4c880b85bb728414fc1afc974f0ed92886337f2a368b9c6f403')
const proposed={...original,content:original.content.replace('const numberWithDecimalSeparator = 1000.1;','const numberWithDecimalSeparator = 10000.1;')}
const probe=n=>new Intl.NumberFormat('it').formatToParts(n).find(p=>p.type==='group')?.value
console.log('Appsmith',revision,'Node',process.version,'ICU',process.versions.icu)
console.log('Italian grouping at 1000.1 and 10000.1',probe(1000.1)??'absent',probe(10000.1)??'absent')
for(const [label,entry] of [['original',original],['proposed',proposed],['restored',original]]){
 const r=await replayExamples([entry,tests],{browser:false})
 const results=r.rows.filter(x=>x.symbol==='getGroupSeparator')
 const status=line=>results.find(x=>x.site.endsWith(':'+line))?.status
 assert.equal(status(72),'consistent')
 assert.equal(status(77),(probe(label==='proposed'?10000.1:1000.1)??',')==='.'?'consistent':'different')
 console.log(label,'English',status(72),'Italian',status(77))
}
console.log('Isolated upstream helper and assertions only. All edits were in memory.')
