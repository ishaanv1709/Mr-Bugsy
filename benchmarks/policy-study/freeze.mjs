import {mkdirSync,copyFileSync,statSync,writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const mode=process.argv[2]
const arms=['plain','fast','bugsy','vitest']
const times=mode==='policy'?['23:31:45','23:31:48','23:31:51','23:32:52']:process.argv.slice(3)
const log=[]
for(const [i,arm] of arms.entries()){
 const directory='submissions/'+mode+'/'+arm
 mkdirSync(directory,{recursive:true})
 const start=Date.parse('2026-12-20T'+times[i]+'+05:30')
 if(!Number.isFinite(start))throw Error('Missing start')
 const dir='../../.migration-runs/'+mode+'/'+arm+'/'
 const usage=readFileSync(dir+'usage.log','utf8').trim().split('\n').map(x=>JSON.parse(x))
 for(const domain of ['shipping','benefits','rebates']){
   const file=domain+'.json'
   const path=dir+'rules/'+file
   const lastWrite=Math.ceil((statSync(path).mtimeMs-start)/1000)
   const calls=new Set(usage.filter(([d])=>d===domain).map(([,k])=>k)).size
   const rejected=lastWrite>300||calls>(mode==='policy'?1000:400)
   copyFileSync(rejected?'public/rules/'+file:path,directory+'/'+file,1)
   log.push({arm,domain,lastWrite,calls,rejected})
 }
}
writeFileSync('submissions/'+mode+'/timing.json',JSON.stringify(log,null,2))
console.table(log)
