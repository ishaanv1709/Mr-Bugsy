import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=p=>JSON.parse(readFileSync(p))
const masked=process.argv.includes('--masked')
for(const domain of ['finance','operations'])for(const arm of ['plain','fast','vitest','bugsy']){
 const dir=(masked?'masked-submissions/':'submissions/')+domain+'-'+arm+(masked?'/original-labels':'')
 let changed=0,controlChanges=0
 const inspect=[]
 for(const f of ['a','b']){
   const rows=read(dir+'/'+f+'.json')
   const original=read(domain+'/public/'+f+'.json')
   for(const [i,row] of rows.entries()){
     const old=original[i]
     if(row.formula===old.formula)continue
     changed++
     const branch=s=>s.split('?').length-1
     if(branch(row.formula)>branch(old.formula)||row.formula.length>old.formula.length*2.5+15)inspect.push([row.id,row.formula])
   }
 }
 console.log(domain,arm,changed,'changed,',inspect.length,'for review')
 if(inspect.length)console.log(inspect)
}
