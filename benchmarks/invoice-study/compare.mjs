import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const score=path=>JSON.parse(execFileSync(process.execPath,['private/score.mjs',resolve(path)]))
const results={}
const base=score('public/rates.json')
const starter=new Set(base.failed)
for(const arm of ['starter','plain','fast','vitest','bugsy']){
 const {total,exact,failed}=arm==='starter'?base:score('submissions/'+arm+'.json')
 const left=new Set(failed)
 results[arm]={total,exact,gained:[...starter].filter(i=>!left.has(i)).length,regressed:failed.filter(i=>!starter.has(i)).length}
}
console.log(JSON.stringify(results,null,2))
