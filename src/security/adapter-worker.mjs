import {autoHandlers} from './auto-handlers.js'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {scenarios} from './scenarios.js'
import {suite} from './execution.js'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const plan=process.argv[2]==='--auto'?JSON.parse(readFileSync(0,'utf8')):null
const handlers=process.argv[2]==='--auto'?
 autoHandlers(plan,file=>import(pathToFileURL(resolve(file)).href),file=>readFileSync(file,'utf8')):
 (await import(pathToFileURL(process.argv[2]).href)).handlers
if(!handlers||typeof handlers!=='object')throw Error('Expected named handlers export')
const rows={}
for(const [id,tests] of Object.entries(scenarios)){
 if(!Object.hasOwn(handlers,id))continue
 rows[id]=[]
 for(const {input,expect} of tests){
  try{
   const observed=await handlers[id](structuredClone(input))
   const value={}
   for(const k of Object.keys(expect))if(Object.hasOwn(observed,k)){
    const v=observed[k]
    value[k]=JSON.stringify(v)===JSON.stringify(expect[k])?expect[k]:typeof v==='boolean'||Number.isSafeInteger(v)?v:'[withheld]'
   }
   const partial=id==='record-ownership'&&process.argv[2]==='--auto'&&Object.hasOwn(value,'visible')&&!Object.hasOwn(value,'writable')
   const model=['decimal-line','job-needs'].includes(plan?.items.find(x=>x.id===id)?.options[0]?.style)
   rows[id].push(partial?{value,partial:true}:model?{value,model:true}:{value})
  }catch{rows[id].push({error:true})}
 }
}
writeFileSync(process.argv[3],JSON.stringify({suite,rows})+'\n',{flag:'wx',mode:0o600})
