import {mkdirSync,copyFileSync,statSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const starts={plain:'23:23:30',fast:'23:23:34',vitest:'23:23:38',bugsy:'23:26:50'}
const log=[]
for(const [arm,time] of Object.entries(starts)){
 const directory='submissions/'+arm
 mkdirSync(directory,{recursive:true})
 const start=Date.parse('2026-12-20T'+time+'+05:30')
 for(const file of ['warehouse.mjs','ledger.mjs','subscriptions.mjs']){
   const path='../../.migration-runs/'+arm+'/'+file
   const lastWrite=Math.ceil((statSync(path).mtimeMs-start)/1000)
   const late=lastWrite>480
   copyFileSync(late?'public/'+file:path,directory+'/'+file,1)
   log.push({arm,file,lastWrite,late})
 }
}
writeFileSync('submissions/timing.json',JSON.stringify(log,null,2))
console.table(log)
