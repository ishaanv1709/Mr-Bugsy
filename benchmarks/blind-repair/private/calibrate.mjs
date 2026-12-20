import {cases} from './cases.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const gold={},src={}
for(const [name,inputs] of Object.entries(cases)){
 const {run}=await import('./reference/'+name+'.mjs')
 gold[name]=inputs.map(x=>run(structuredClone(x)))
 src[name]=readFileSync('reference/'+name+'.mjs','utf8')
}
writeFileSync('gold.json',JSON.stringify(gold))
const score=dir=>JSON.parse(execFileSync(process.execPath,['score.mjs',resolve(dir)]))
console.log(score('reference'),score('../public'))
let i=0
for(const [name,edits] of Object.entries({
 ledger:[['parts.at(-1)','parts.at(0)'],['.sort().sort(','.sort('],['0)<b','0)<=b']],
 scheduling:[['x.s<t','x.s<=t'],['key!==name && ',''],['s<x.e','s<=x.e']],
 inventory:[['(lines.get(s)||0)+n','n'],['if (x.state===\'queued\') reserve(x)','if (x.state===\'queued\' && !reserve(x)) break'],['if (!x.lines.size) active.delete(a)','']],
 usage:[['a>=last','a>last'],['n-base-carry','n-base'],['x.n+b<0','x.n+b<=0']]
})){
 for(const [from,to] of edits){
  const dir='mutants/'+String(++i).padStart(2,'0')
  mkdirSync(dir,{recursive:true})
  for(const [n,s] of Object.entries(src)){
   let code=n===name?s.replace(from,to):s
   if(i===1 && n===name)code=code.replace('parts.pop()','parts.shift()')
   writeFileSync(dir+'/'+n+'.mjs',code)
  }
  const r=score(dir)
  console.log(dir,r.passed)
  if(r.passed===r.total)throw Error('undetected')
 }
}

