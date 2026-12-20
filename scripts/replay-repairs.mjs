// Run only in a trusted checkout. The migration scorer imports saved JS.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const studies=['migration','policy','invoice','formula','workbook','masked','carrier']
for(const study of studies){
 const masked=study==='masked'
 const base='benchmarks/'+(masked?'workbook':study)+'-study/'
 const output=execFileSync(process.execPath,[base+'compare.mjs',...(masked?['--masked']:[])],{encoding:'utf8',timeout:120000})
 const observed=JSON.parse(output)
 const stored=json(base+(masked?'masked-':'')+'results.json')
 assert.deepEqual(observed,stored,study+' scorer changed')
 console.log(study,'reproduced')
 if(['masked','workbook','carrier'].includes(study)){
  console.table(observed.total)
  console.log('Strict win:',observed.win)
 }
}
