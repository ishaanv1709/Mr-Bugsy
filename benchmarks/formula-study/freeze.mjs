import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual as equal} from 'node:util'
import {repairFormula} from '../../src/formula-repair.js'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../../.migration-runs/formula/'
const read=file=>JSON.parse(readFileSync(file))
const log=[]
for(const wave of [1,2,3,4])for(const r of read(dir+'wave'+wave+'.json')){
 const folder='submissions/'+r.name
 mkdirSync(folder,{recursive:true})
 for(const domain of ['billing','analytics','logistics']){
  const file=domain+'.json'
  const starter=read('public/'+file)
  const seconds=r.files[domain]?.seconds
  let rows,reason=null
  try{
    if(!(seconds>=0&&seconds<=240))throw Error('timestamp')
    rows=read(dir+'saved/'+r.name+'/'+file)
    if(!equal(rows.map((e,i)=>({...e,formula:starter[i].formula})),starter))throw Error('metadata')
    for(const entry of rows){
      if(entry.formula.length>240)throw Error('length')
      repairFormula(entry,{depth:0})
    }
  }catch(e){reason=e.message;rows=starter}
  if(existsSync(folder+'/'+file)){if(!equal(read(folder+'/'+file),rows))throw Error('Changed file')}else writeFileSync(folder+'/'+file,JSON.stringify(rows)+'\n',{flag:'wx'})
  log.push({name:r.name,domain,seconds,reason})
 }
}
if(log.length!==36)throw Error('Missing submissions')
writeFileSync('submissions/timing.json',JSON.stringify(log,null,2)+'\n')
console.log(log.length,log.filter(r=>r.reason))
