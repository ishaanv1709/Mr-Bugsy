import {copyFileSync,cpSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const arm of ['plain','fast','vitest','bugsy'])for(const run of [1,2,3]){
 const dir='../../.migration-runs/formula/'+arm+run+'/'
 mkdirSync(dir,{recursive:true})
 cpSync('public',dir,{recursive:true,errorOnExist:true,force:false})
 copyFileSync('README.md',dir+'README.md',1)
 copyFileSync('TASK.md',dir+'TASK.md',1)
 if(arm==='bugsy')copyFileSync('repair.mjs',dir+'repair.mjs',1)
}
