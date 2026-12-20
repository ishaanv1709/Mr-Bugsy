import {cpSync,copyFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const arm of ['plain','fast','vitest','bugsy']){
 const dir='../../.migration-runs/invoice/'+arm+'/'
 mkdirSync(dir,{recursive:true})
 cpSync('public',dir,{recursive:true,force:false,errorOnExist:true})
 copyFileSync('TASK.md',dir+'TASK.md',1)
 if(arm==='bugsy')copyFileSync('restore.mjs',dir+'restore.mjs',1)
}
