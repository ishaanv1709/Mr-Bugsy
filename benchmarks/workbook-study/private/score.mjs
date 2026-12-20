import fs from 'node:fs'
import {isAbsolute,join} from 'node:path'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {fileURLToPath} from 'node:url'
import {compile} from './language.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const manifest=JSON.parse(fs.readFileSync(join(root,'private/manifest.json')))
function frozen(path){
  const bytes=fs.readFileSync(join(root,path))
  if(createHash('sha256').update(bytes).digest('hex')!==manifest[path])throw Error('Frozen input changed')
  return JSON.parse(bytes)
}
export function score(domain,dir){
  if(!['finance','operations'].includes(domain)||!isAbsolute(dir)) throw Error('Expected domain and absolute folder')
  const result={}
  for(const part of ['a','b']){
    const source=frozen(domain+'/public/'+part+'.json')
    const tests=frozen('private/'+domain+'-'+part+'.json')
    let submitted
    try{submitted=JSON.parse(fs.readFileSync(join(dir,part+'.json'),'utf8').replace(/^\uFEFF/,''))}catch{}
    const ok=Array.isArray(submitted)&&submitted.length===source.length
    const stats=result[part]={passed:[],failed:{},cases:0,failedCases:0}
    source.forEach((row,i)=>{
      const {id,examples}=row
      if(tests[i].id!==id)throw Error('Inconsistent inputs')
      const candidate=ok&&submitted[i]
      let f
      if(candidate&&isDeepStrictEqual(candidate,{...row,formula:candidate.formula})){
        try{f=compile(candidate.formula,Object.keys(examples[0].input))}catch{}
      }
      const indices=[]
      const cases=[...examples,...tests[i].tests]
      cases.forEach(({input,expected},j)=>{
        if(!f||f(input)!==expected)indices.push(j)
      })
      stats.cases+=cases.length
      stats.failedCases+=indices.length
      if(indices.length)stats.failed[id]={indices}
      else stats.passed.push(id)
    })
  }
  return result
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(score(...process.argv.slice(2))))
