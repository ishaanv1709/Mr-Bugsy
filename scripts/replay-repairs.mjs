// Run only in a trusted checkout. The migration scorer imports saved JS.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const studies=['migration','policy','invoice','formula','workbook','masked','carrier','dispatch']
for(const study of studies){
 const masked=study==='masked'
 const base='benchmarks/'+(masked?'workbook':study)+'-study/'
 const output=execFileSync(process.execPath,[base+'compare.mjs',...(masked?['--masked']:[])],{encoding:'utf8',timeout:120000})
 const observed=JSON.parse(output)
 const stored=json(base+(masked?'masked-':'')+'results.json')
 assert.deepEqual(observed,stored,study+' scorer changed')
 if(study==='dispatch'){
  const clock=json(base+'submissions/timing.json')
  const seen=new Set()
  for(const r of clock){
   assert(!seen.has(r.name))
   seen.add(r.name)
   if(r.elapsed!==null)assert.equal(r.received-r.start,r.elapsed)
   const [batch,arm]=r.name.split('-')
   assert.equal(observed.latency[batch][arm].rawMs,r.elapsed)
  }
  assert.equal(seen.size,8)
  console.log('Dispatch timing criterion:',observed.faster)
 }
 console.log(study,'reproduced')
 if(['masked','workbook','carrier','dispatch'].includes(study)){
  console.table(observed.total)
  console.log('Strict win:',observed.win)
 }
}
