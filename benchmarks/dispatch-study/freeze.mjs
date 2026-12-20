import fs,{existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual as equal} from 'node:util'
import {valid} from '../carrier-study/valid.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../../.migration-runs/dispatch/'
const read=file=>JSON.parse(readFileSync(file))
const log=[]
for(const name of fs.readdirSync(dir+'saved')){
 const r=read(dir+'saved/'+name+'/clock.json')
 const folder='submissions/'+r.name
 mkdirSync(folder,{recursive:true})
 for(const file of ['rates.json']){
  const starter=read(r.name.split('-')[0]+'/public/'+file)
  const seconds=r.elapsed===null?Infinity:r.elapsed/1000
  let rows,reason=null
  try{
    if(!(seconds>=0&&seconds<=240))throw Error('timestamp')
    rows=read(dir+'saved/'+r.name+'/'+file)
    if(!equal(rows.map((e,i)=>({...e,terms:starter[i].terms})),starter))throw Error('metadata')
    for(const entry of rows){
      if(!valid(entry.terms))throw Error('terms')
    }
  }catch(e){reason=e.message;rows=starter}
  if(existsSync(folder+'/'+file)){if(!equal(read(folder+'/'+file),rows.map(({id,terms})=>({id,terms}))))throw Error('Changed file')}
  else writeFileSync(folder+'/'+file,JSON.stringify(rows.map(({id,terms})=>({id,terms})))+'\n',{flag:'wx'})
  log.push({...r,file,seconds,reason})
 }
}
if(log.length!==8)throw Error('Missing submissions')
writeFileSync('submissions/timing.json',JSON.stringify(log,null,2)+'\n')
console.table(log)
