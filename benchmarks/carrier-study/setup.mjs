import {mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
for(const batch of ['parcel','freight'])for(const arm of ['plain','bugsy','fast','vitest']){
 const dir='../../.migration-runs/carrier/'+batch+'-'+arm+'/'
 mkdirSync(dir,{recursive:true})
 for(const file of ['TASK.md','CONTRACT.md',...(arm==='bugsy'?['repair.mjs']:[])])copyFileSync(file,dir+file,1)
 copyFileSync('../../src/carrier-rate.js',dir+'carrier-rate.mjs',1)
 copyFileSync(batch+'/public/rates.json',dir+'rates.json',1)
}
