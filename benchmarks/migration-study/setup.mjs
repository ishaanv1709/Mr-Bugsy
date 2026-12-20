import {copyFileSync,mkdirSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const name of ['plain','fast','vitest','bugsy']){
 const dir='../../.migration-runs/'+name+'/'
 mkdirSync(dir,{recursive:true})
 for(const p of [...readdirSync('public').map(p=>'public/'+p),'TASK.md','oracle.mjs','prepare.mjs',...(name==='bugsy'?['diagnose.mjs']:[])])
   copyFileSync(p,dir+p.split('/').pop(),1)
}
