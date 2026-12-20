import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=file=>JSON.parse(readFileSync(file))
const manifest=read('private/manifest.json')
for(const [name,hash] of Object.entries(manifest))assert.equal(createHash('sha256').update(readFileSync(name)).digest('hex'),hash,name)

function judge(domain,path){
 const result=JSON.parse(execFileSync(process.execPath,['private/score.mjs',domain,resolve(path)],{maxBuffer:4e6}))
 const failed=new Set(),publicFailed=new Set(),blocked=new Set(),all=new Set()
 for(const key of ['a','b']){
  const {passed,failed:misses,cases,failedCases}=result[key]
  const ids=read(domain+'/public/'+key+'.json').map(r=>r.id)
  assert.equal(cases,10400)
  assert.equal(passed.length+Object.keys(misses).length,100)
  assert.equal(Object.values(misses).reduce((n,r)=>n+r.indices.length,0),failedCases)
  for(const id of ids){
    const uid=key+'/'+id
    all.add(uid)
    if(passed.includes(id))continue
    const indices=misses[id].indices
    for(const i of indices){
      assert(Number.isInteger(i)&&i>=0&&i<104)
      if(i<24)publicFailed.add(uid+'/'+i)
      else {
        blocked.add(uid)
        failed.add(uid+'/'+i)
      }
    }
  }
 }
 assert.equal(all.size,200)
 return {failed,publicFailed,blocked}
}

const masked=process.argv.includes('--masked')
if(masked){
 const {maskedData}=await import('./mask.mjs')
 const {restoreCatalog}=await import('../../src/formula-labels.js')
 const data=maskedData()
 const hashes=read('mask-inputs.json')
 for(const [id,{original,masked:input,mapping}] of Object.entries(data)){
   const [domain,key]=id.split('-')
   assert.equal(createHash('sha256').update(JSON.stringify(input)+String.fromCharCode(10)).digest('hex'),hashes[id],id)
   for(const arm of ['plain','fast','vitest','bugsy']){
     const dir='masked-submissions/'+domain+'-'+arm+'/'
     const restored=restoreCatalog(original,mapping,read(dir+key+'.json'))
     assert.deepEqual(restored,read(dir+'original-labels/'+key+'.json'),id+' '+arm)
   }
 }
}
const score={}
const arms=['plain','fast','vitest','bugsy']
const tasks=['finance','operations']
const diff=(a,b)=>[...a].filter(x=>!b.has(x)).length
for(const domain of tasks){
 const base=judge(domain,domain+'/public')
 score[domain]={}
 const names=['starter',...arms]
 for(const name of names){
   const {failed,publicFailed,blocked}=name==='starter'?base:judge(domain,masked?'masked-submissions/'+domain+'-'+name+'/original-labels':'submissions/'+domain+'-'+name)
   score[domain][name]={full:200-blocked.size,exact:16000-failed.size,newFull:diff(base.blocked,blocked),lostFull:diff(blocked,base.blocked),regressed:diff(failed,base.failed),publicExact:4800-publicFailed.size}
 }
}
score.total={}
for(const arm of ['starter',...arms])score.total[arm]=Object.fromEntries(Object.keys(score.finance.starter).map(k=>[k,score.finance[arm][k]+score.operations[arm][k]]))
score.comparisons=arms.slice(0,-1).map(arm=>{
 const margins=tasks.map(domain=>({domain,full:score[domain].bugsy.full-score[domain][arm].full,exact:score[domain].bugsy.exact-score[domain][arm].exact}))
 return {arm,margins,win:margins.every(m=>m.full>0&&m.exact>0)&&score.total.bugsy.regressed<=score.total[arm].regressed}
})
score.win=score.comparisons.every(c=>c.win)
console.log(JSON.stringify(score,null,2))
