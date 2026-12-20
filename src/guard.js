import {readFileSync,writeFileSync,realpathSync,mkdtempSync,rmSync,lstatSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'

// Pure generator. The opt-in profile assumes a stream of [id,time,operation,...]
// tuples that supports missing references, reordered events and repeated operations.
export function variants(input){
 const out=[], original=input.events
 if(!Array.isArray(original)||original.length>64||!original.every(e=>Array.isArray(e)&&typeof e[0]==='string'&&Number.isSafeInteger(e[1])&&e[1]>=0&&typeof e[2]==='string'))return out
 const put=(kind,events)=>out.push({kind,input:{...input,events}})
 const replace=(i,next)=>original.map((e,j)=>i===j?next:e)
 const times=[...new Set(original.map(e=>e[1]))].sort((a,b)=>a-b)
 const ids=new Set(original.map(e=>e[0]))
 let uid='extra'
 while(ids.has(uid))uid+='X'
 put('original',original)
 put('reverse arrival',original.slice().reverse())
 put('same tick',original.map(e=>[e[0],times.at(-1),...e.slice(2)]))
 put('reversed clock',original.map(e=>[e[0],times[times.length-1-times.indexOf(e[1])],...e.slice(2)]))
 for(let i=0;i<original.length;i++){
  const e=original[i], previous=original[i-1]
  put('prefix',original.slice(0,i))
  put('missing event',original.filter((_,j)=>j!==i))
  put('repeat',original.concat([e]))
  put('repeat with fresh identity',original.concat([[uid,times.at(-1),...e.slice(2)]]))
  if(previous){
   put('identity conflict',replace(i,[previous[0],...e.slice(1)]))
   put('earlier conflict',replace(i-1,[e[0],...previous.slice(1)]))
   put('swap order',original.slice(0,i-1).concat([e,previous],original.slice(i+1)))
   put('collapse timestamps',replace(i,[e[0],previous[1],...e.slice(2)]))
   put('same-time retry',[...original.slice(0,i),[e[0],e[1],...previous.slice(2)],...original.slice(i)])
  }
  for(const t of new Set([0,...times,...original.flatMap(a=>a.slice(3).filter(Number.isSafeInteger)).slice(0,16)])){
   for(const offset of [0,-1,1]){
    const time=t+offset
    if(time>=0&&time<=times.at(-1)&&time!==e[1])put('clock boundary',replace(i,[e[0],time,...e.slice(2)]))
   }
  }
  for(let slot=3;slot<e.length;slot++){
   if(typeof e[slot]==='string'&&ids.has(e[slot])){
    for(const id of [...ids].slice(0,12)){
     const next=[...e];next[slot]=id
     put('cross reference',replace(i,next))
    }
   }
   if(Array.isArray(e[slot])&&e[slot].length&&Array.isArray(e[slot][0])){
    const next=[...e];next[slot]=e[slot].concat([e[slot][0]])
    put('repeated line',replace(i,next))
   }
   if(!Number.isSafeInteger(e[slot]))continue
   // Preserve strict numeric ordering within tuples, including start/end.
   const args=original.filter(a=>a[2]===e[2]).map(a=>a[slot]).filter(Number.isSafeInteger)
   for(const v of new Set([1,2,e[slot]+1,e[slot]-1,...args])){
    if(v===e[slot]||v<1||v>100000)continue
    if(e.slice(3).some(x=>Number.isSafeInteger(x)&&x!==e[slot]&&Math.sign(x-e[slot])!==Math.sign(x-v)))continue
    const next=[...e];next[slot]=v
    put('quantity boundary',replace(i,next))
   }
  }
 }
 return out
}

function canonical(value){
 if(Array.isArray(value))return value.map(canonical)
 if(value!==null&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]))
 return value
}
function digest(value){return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex')}
function replayGuard(runners,rows){
 for(const [name,kind,input,expected] of rows){
  const actual=digest(runners[name](structuredClone(input)))
  assert.equal(actual,expected,name+' / '+kind+' / '+JSON.stringify(input).slice(0,2000))
 }
 console.log(rows.length+' approved-release behaviors matched')
}
const runtime="import {createHash} from 'node:crypto'\n"+canonical.toString()+'\n'+digest.toString()+'\n'
function emit(names,rows){
 return ["import assert from 'node:assert/strict'",runtime,...names.map((n,i)=>"import {run as r"+i+"} from './"+n+"'"),
  replayGuard.toString(),'const runners={'+names.map((n,i)=>JSON.stringify(n)+':r'+i).join(',')+'}',
  'const rows=JSON.parse('+JSON.stringify(JSON.stringify(rows))+')','replayGuard(runners,rows)'].join('\n')
}
function execute(dir,script){
 const result=spawnSync(process.execPath,['--permission','--allow-fs-read='+dir,'--max-old-space-size=256',script],{cwd:dir,timeout:30000,maxBuffer:16e6,encoding:'utf8',windowsHide:true,env:{SystemRoot:process.env.SystemRoot,NO_COLOR:'1'}})
 if(result.status!==0)throw Error('Baseline or generated suite failed. No guard saved. '+(result.error?.message||result.stderr.slice(-1000)))
 return result.stdout
}
export function protect(files){
 if(Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24+')
 if(!Array.isArray(files)||files.length<2||files.length>12||new Set(files).size!==files.length||!files.includes('regression.mjs')||!files.every(x=>/^[\w-]+\.mjs$/.test(x)&&x!=='bugsy-guard.mjs'))throw Error('Supply regression.mjs and adjacent synthetic modules')
 const dir=mkdtempSync(join(realpathSync.native(tmpdir()),'approved-release-'))
 try{
  const modules=files.filter(x=>x!=='regression.mjs')
  const hashes={}
  for(const name of files){
   const stat=lstatSync(name)
   if(!stat.isFile()||stat.size>200000)throw Error('Small local modules only')
   const contents=readFileSync(name)
   hashes[name]=createHash('sha256').update(contents).digest('hex')
   writeFileSync(join(dir,name),contents)
  }
  execute(dir,'regression.mjs')
  for(const name of modules){
   const body=readFileSync(name)
   writeFileSync(join(dir,'original-'+name),body)
   writeFileSync(join(dir,name),"import {run as actual} from './original-"+name+"'\nexport function run(x){console.log('BUGSY_SEED '+JSON.stringify(['"+name+"',x]));return actual(x)}")
  }
  const seeds=execute(dir,'regression.mjs').split(/\r?\n/).filter(x=>x.startsWith('BUGSY_SEED ')).map(x=>JSON.parse(x.slice(11)))
  const counts={},rows=[]
  for(const name of modules){
   writeFileSync(join(dir,name),readFileSync(join(dir,'original-'+name)))
   const seen=new Set(),inputs=[]
   const samples=seeds.filter(([n,x])=>n===name&&Array.isArray(x?.events)&&x.events.length<=64&&JSON.stringify(x).length<=8000).slice(0,200)
   // Prefer full traces to avoid spending the budget on redundant prefixes.
   samples.sort((a,b)=>b[1].events.length-a[1].events.length)
   const batches=samples.slice(0,48).map(([,x])=>variants(x))
   for(let i=0;inputs.length<1600&&batches.some(b=>i<b.length);i++)for(const batch of batches){
    const item=batch[i]
    if(!item||inputs.length>=1600)continue
    const key=digest(item.input)
    if(seen.has(key))continue
    seen.add(key)
    inputs.push([item.kind,item.input])
   }
   if(!inputs.length)throw Error('No supported trace observed for '+name)
   const script=runtime+"\nimport {run} from './"+name+"'\nconst cases=JSON.parse("+JSON.stringify(JSON.stringify(inputs))+"); for(const [,x] of cases){const value=run(x); if(value===undefined||value?.then)throw Error('Expected synchronous JSON'); console.log('BUGSY_HASH '+digest(value))}"
   writeFileSync(join(dir,'record.mjs'),script)
   const outputs=execute(dir,'record.mjs').split(/\r?\n/).filter(l=>l.startsWith('BUGSY_HASH ')).map(l=>l.slice(11))
   if(outputs.length!==inputs.length)throw Error('Incomplete observation for '+name)
   counts[name]={captured:samples.length,recorded:inputs.length}
   inputs.forEach(([kind,x],i)=>rows.push([name,kind,x,outputs[i]]))
  }
  const generated=emit(modules,rows)
  if(Buffer.byteLength(generated)>16000000)throw Error('Use a smaller trace set')
  writeFileSync(join(dir,'bugsy-guard.mjs'),generated)
  execute(dir,'bugsy-guard.mjs')
  writeFileSync(resolve('bugsy-guard.mjs'),generated,{flag:'wx'})
  return {counts,hashes,total:rows.length,scope:'Characterization only. Review intended changes and recorded examples. The saved file contains synthetic inputs.'}
 }finally{rmSync(dir,{recursive:true,force:true})}
}
