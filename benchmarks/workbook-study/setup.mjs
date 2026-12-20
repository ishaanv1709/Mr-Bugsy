import {copyFileSync,cpSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const tool of ['plain','fast','vitest','bugsy'])for(const domain of ['finance','operations']){
 const dir='../../.migration-runs/workbook/'+domain+'-'+tool+'/'
 mkdirSync(dir,{recursive:true})
 cpSync(domain+'/public',dir,{recursive:true,errorOnExist:true,force:false})
 copyFileSync('TASK.md',dir+'TASK.md',1)
 if(tool==='bugsy')copyFileSync('repair.mjs',dir+'repair.mjs',1)
}
