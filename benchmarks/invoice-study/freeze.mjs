import {mkdirSync,copyFileSync,statSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const log=[]
for(const [arm,time] of Object.entries({plain:'23:41:33',fast:'23:41:36',bugsy:'23:41:39',vitest:'23:43:30'})){
 const path='../../.migration-runs/invoice/'+arm+'/rates.json'
 const lastWrite=Math.ceil((statSync(path).mtimeMs-Date.parse('2026-12-20T'+time+'+05:30'))/1000)
 const late=lastWrite>300
 mkdirSync('submissions',{recursive:true})
 copyFileSync(late?'public/rates.json':path,'submissions/'+arm+'.json',1)
 log.push({arm,lastWrite,late})
}
writeFileSync('submissions/timing.json',JSON.stringify(log,null,2))
console.table(log)
