import {cases} from './cases.mjs'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
const expected=JSON.parse(readFileSync(new URL('./gold.json',import.meta.url)))
let passed=0,total=0
const scenarios={}
for(const [name,inputs] of Object.entries(cases)){
  let run
  try { ({run}=await import(pathToFileURL(resolve(process.argv[2],name+'.mjs')))) } catch {}
  scenarios[name]=inputs.map((input,i)=>{
    let pass=false
    total++
    try{
      const output=run(structuredClone(input))
      pass=isDeepStrictEqual(JSON.parse(JSON.stringify(output)),expected[name][i])
    } catch {}
    if(pass) passed++
    return pass
  })
}
console.log(JSON.stringify({passed,total,scenarios}))
