import {copyFileSync,mkdirSync,cpSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const arm of ['plain','fast','vitest','bugsy']){
 const dir='../../.migration-runs/'+(process.argv[2]==='limited'?'limited':'policy')+'/'+arm+'/'
 mkdirSync(dir,{recursive:true})
 cpSync('public',dir,{recursive:true,force:false,errorOnExist:true})
 for(const p of ['TASK.md','oracle.mjs',...(arm==='bugsy'?['recover.mjs']:[])])copyFileSync(p,dir+p,1)
}
