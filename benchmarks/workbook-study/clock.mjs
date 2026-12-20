import {readFileSync,statSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../../.migration-runs/workbook/'
const wave=Number(process.argv[2])
const names=[['finance-plain','operations-bugsy'],['finance-fast','operations-vitest'],['finance-vitest','operations-plain'],['finance-bugsy','operations-fast']][wave-1]
const now=Date.parse(process.argv[3])
if(!Number.isFinite(now))throw Error('Missing start')
const log=names.map((name,i)=>({name,start:now+4000*i,files:{}}))
const logfile=dir+'wave'+wave+'.json'
if(existsSync(logfile))throw Error('Already started')
for(const row of log){
 mkdirSync(dir+'saved/'+row.name,{recursive:true})
 console.log(row.name,new Date(row.start).toTimeString(),new Date(row.start+240000).toTimeString())
}
function sample(){
 for(const row of log)for(const file of ['a','b']){
   const path=dir+row.name+'/'+file+'.json'
   try{
    const stamp=statSync(path).mtimeMs
    if(stamp===row.files[file]?.stamp||stamp>row.start+240000)continue
    const data=readFileSync(path)
    if(!Array.isArray(JSON.parse(data))||stamp!==statSync(path).mtimeMs)continue
    writeFileSync(dir+'saved/'+row.name+'/'+file+'.json',data)
    row.files[file]={stamp,seconds:Math.max(0,Math.ceil((stamp-row.start)/1000))}
   }catch{}
 }
 writeFileSync(logfile,JSON.stringify(log))
 if(Date.now()<now+249000)setTimeout(sample,300)
}
sample()
