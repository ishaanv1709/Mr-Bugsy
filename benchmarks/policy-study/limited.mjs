import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
execFileSync(process.execPath,['setup.mjs','limited'])
for(const arm of ['plain','fast','vitest','bugsy']){
 const dir='../../.migration-runs/limited/'+arm+'/'
 const edit=(file,fn)=>writeFileSync(dir+file,fn(readFileSync(dir+file,'utf8')))
 edit('TASK.md',s=>s.replace('1000','400'))
 edit('oracle.mjs',s=>s.replace('1000','400'))
 if(arm==='bugsy')edit('recover.mjs',s=>s.replace('recover-policy','packed-policy').replaceAll('recoverPolicy','packedPolicy').replace('950','400'))
}
