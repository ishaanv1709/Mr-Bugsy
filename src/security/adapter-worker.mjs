import {scenarios} from './scenarios.js'
import {suite} from './execution.js'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const {handlers}=await import(pathToFileURL(process.argv[2]).href)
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
   rows[id].push({value})
  }catch{rows[id].push({error:true})}
 }
}
writeFileSync(process.argv[3],JSON.stringify({suite,rows})+'\n',{flag:'wx',mode:0o600})
