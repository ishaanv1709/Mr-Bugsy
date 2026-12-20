import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {maskedData} from './mask.mjs'
import {restoreCatalog} from '../../src/formula-labels.js'
const data=maskedData()
const read=path=>JSON.parse(readFileSync(path))
const manifest=read('mask-inputs.json')
const dir='../../.migration-runs/masked/'
const log=[]
for(const wave of [1,2,3,4])for(const r of read(dir+'wave'+wave+'.json')){
 const [domain]=r.name.split('-')
 const folder='masked-submissions/'+r.name
 mkdirSync(folder+'/original-labels',{recursive:true})
 for(const k of ['a','b']){
   const {masked,mapping,original}=data[domain+'-'+k]
   if(createHash('sha256').update(JSON.stringify(masked)+'\n').digest('hex')!==manifest[domain+'-'+k])throw Error('Changed masking procedure')
   const seconds=r.files[k]?.seconds
   let submission=masked,rows=original,reason=null
   try{
     if(!(seconds>=0&&seconds<=240))throw Error('timestamp')
     submission=read(dir+'saved/'+r.name+'/'+k+'.json')
     const restored=restoreCatalog(original,mapping,submission)
     if(restored.some(r=>r.formula.length>240))throw Error('length')
     rows=restored
   }catch(e){reason=e.message}
   writeFileSync(folder+'/'+k+'.json',JSON.stringify(submission)+'\n',{flag:'wx'})
   writeFileSync(folder+'/original-labels/'+k+'.json',JSON.stringify(rows)+'\n',{flag:'wx'})
   log.push({name:r.name,file:k+'.json',seconds,reason})
 }
}
if(log.length!==16)throw Error('Missing submissions')
writeFileSync('masked-submissions/timing.json',JSON.stringify(log,null,2)+'\n',{flag:'wx'})
console.table(log)
