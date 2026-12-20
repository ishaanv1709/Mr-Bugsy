import {writeFileSync,existsSync,readFileSync} from 'node:fs'
writeFileSync('ready','',{flag:'wx'})
const start=Date.now()
while(!existsSync('TASK.md')){
 if(Date.now()-start>9000)throw Error('runner unavailable')
 await new Promise(r=>setTimeout(r,30))
}
for(const f of ['TASK.md','CONTRACT.md','carrier-rate.mjs'])console.log(readFileSync(f,'utf8'))
