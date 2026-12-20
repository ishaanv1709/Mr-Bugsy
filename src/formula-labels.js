import {randomInt} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync,writeFileSync,mkdtempSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {repairFormula} from './formula-repair.js'

// Substitute only field identifiers, retaining numeric values and math methods.
const swap=(formula,map)=>formula.replace(/[A-Za-z_$][\w$]*/g,(key,i,s)=>
  s.slice(0,i).trimEnd().endsWith('.')?key:map.get(key)??key)
function shuffle(items,index){
 for(let i=items.length-1;i>0;i--){
   const j=index(i+1)
   ;[items[j],items[i]]=[items[i],items[j]]
 }
 return items
}
export function maskCatalog(rows,index=randomInt){
 if(!Array.isArray(rows)||!rows.length||rows.length>100||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Use 1–100 unique IDs')
 const mapping=shuffle(rows.map((r,i)=>{
   if(typeof r.id!=='string'||!r.id)throw Error('Expected a calculation ID')
   repairFormula(r,{depth:0})
   const names=Object.keys(r.examples[0].input)
   if(names.some(k=>!/^[a-zA-Z_$][\w$]*$/.test(k))||/\/\*|\/\/|\b\d+(\.\d+)?e[+-]?\d+|\b0[xbo]\w+|\\/.test(r.formula))throw Error('Use plain identifiers and decimal literals')
   return {position:i,id:r.id,names:shuffle(names,index)}
 }),index)
 const masked=mapping.map(({position,names},i)=>{
   const r=rows[position]
   const map=new Map(names.map((name,j)=>[name,'v'+j]))
   const formula=swap(r.formula,map)
   const examples=r.examples.map(({input,expected})=>({input:Object.fromEntries(names.map(k=>[map.get(k),input[k]])),expected}))
   const maskedRow={id:'r'+i,formula,examples}
   repairFormula(maskedRow,{depth:0})
   return maskedRow
 })
 return {masked,mapping}
}
export function restoreCatalog(original,mapping,submitted){
 if(!Array.isArray(mapping)||!Array.isArray(submitted)||original.length!==mapping.length||submitted.length!==mapping.length||
    new Set(mapping.map(m=>m.position)).size!==mapping.length)throw Error('Check row count and mapping')
 const rows=original.slice()
 for(const [i,{position,id,names}] of mapping.entries()){
   const r=original[position],s=submitted[i]
   if(!r||r.id!==id||s.id!=='r'+i||!isDeepStrictEqual(Object.keys(s).sort(),['examples','formula','id']))throw Error('Unexpected metadata or row order')
   const keys=Object.keys(r.examples[0].input)
   if(!isDeepStrictEqual([...names].sort(),keys.sort()))throw Error('Invalid column mapping')
   const expected=r.examples.map(({input,expected})=>({input:Object.fromEntries(names.map((k,j)=>['v'+j,input[k]])),expected}))
   if(!isDeepStrictEqual(s.examples,expected))throw Error('Changed examples')
   repairFormula(s,{depth:0})
   const formula=swap(s.formula,new Map(names.map((k,j)=>['v'+j,k])))
   rows[position]={...r,formula}
   repairFormula(rows[position],{depth:0})
 }
 return rows
}
export function labelsLocal(files){
 const read=path=>{
   const stat=lstatSync(path)
   if(!stat.isFile()||stat.size>4194304)throw Error('Use a regular JSON file under 4 MiB')
   return JSON.parse(readFileSync(path,'utf8'))
 }
 if(files.length!==1&&files.length!==3)throw Error('Use labels catalog.json or labels catalog.json mapping.json candidate.json')
 const rows=read(files[0])
 const result=files.length===1?maskCatalog(rows):{restored:restoreCatalog(rows,read(files[1]),read(files[2]))}
 const directory=mkdtempSync('bugsy-labels-')
 for(const [name,data] of Object.entries(result))writeFileSync(join(directory,name+'.json'),JSON.stringify(data)+'\n',{flag:'wx',mode:0o600})
 return {directory,files:Object.keys(result),notice:'Review locally. Field labels change, but all numeric examples and business logic remain visible. Keep the mapping private.'}
}
