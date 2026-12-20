import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const score=dir=>JSON.parse(execFileSync(process.execPath,['private/score.mjs',resolve(dir)]))
const base=score('public/rules')
const output={}
function summarize(current){
 const result={passed:0,total:0,gained:0,regressed:0}
 for(const [key,r] of Object.entries(current)){
  const misses=new Set(r.failed)
  const originals=new Set(base[key].failed)
  result[key]=r.exact
  result.passed+=r.exact
  result.total+=r.total
  result.gained+=[...originals].filter(i=>!misses.has(i)).length
  result.regressed+=[...misses].filter(i=>!originals.has(i)).length
 }
 return result
}
output.starter=summarize(base)
for(const mode of ['policy','limited']){
 output[mode]={}
 for(const arm of ['plain','fast','vitest','bugsy'])output[mode][arm]=summarize(score('submissions/'+mode+'/'+arm))
}
console.log(JSON.stringify(output,null,2))
