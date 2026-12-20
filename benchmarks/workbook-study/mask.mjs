import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {maskCatalog,restoreCatalog} from '../../src/formula-labels.js'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
let seed=105732
function index(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
export function maskedData(){
 seed=105732
 return Object.fromEntries(['finance','operations'].flatMap(domain=>['a','b'].map(key=>{
   const original=JSON.parse(readFileSync(domain+'/public/'+key+'.json'))
   const {mapping,masked}=maskCatalog(original,index)
   assert.deepEqual(restoreCatalog(original,mapping,masked),original)
   return [domain+'-'+key,{mapping,masked,original}]
 })))
}
if(process.argv.includes('--setup')){
 const rows=maskedData(),manifest={}
 for(const domain of ['finance','operations'])for(const arm of ['plain','fast','vitest','bugsy']){
  const folder='../../.migration-runs/masked/'+domain+'-'+arm+'/'
  mkdirSync(folder,{recursive:true})
  for(const key of ['a','b']){
   const file=domain+'-'+key
   const data=JSON.stringify(rows[file].masked)+'\n'
   writeFileSync(folder+key+'.json',data,{flag:'wx'})
   manifest[file]=createHash('sha256').update(data).digest('hex')
  }
  for(const file of ['TASK.md',...(arm==='bugsy'?['repair.mjs']:[])])copyFileSync(file,folder+file,1)
  const brief=readFileSync(domain+'/public/README.md','utf8')
  writeFileSync(folder+'README.md',brief+'\nField names and IDs were replaced by spreadsheet aliases independently per row and the row order was shuffled. Retain them. A reviewer will restore original labels before checking the 240-character limit, so keep expressions concise. All other constraints unchanged.\n')
 }
 writeFileSync('mask-inputs.json',JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
}
