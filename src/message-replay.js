import {posix} from 'node:path'
import {production,fingerprint} from './application-map.js'

// Deliberately small recognizer. Reject ICU branches, escaped formats and mixed styles.
// Never evaluate template expressions or include the original message in the result.
function template(s){
 if(typeof s!=='string'||s.length>3000||s.includes('%%')||s.includes('plural,')||s.includes('select,'))return
 const named=[...s.matchAll(/\{\{\s*([a-zA-Z_][\w.]{0,79})\s*\}\}/g)]
 const fmt=[...s.matchAll(/%(?:\[(\d+)\]|(\d+)\$)?(?:\.\d{1,2})?([dsf])/g)]
 if(named.length&&fmt.length||!named.length&&!fmt.length&&/[{}%]/.test(s))return
 const tokens=named.length?named:fmt
 let next=1
 const fields=tokens.map(m=>{
  if(named.length)return m[1]
  const n=Number(m[1]||m[2]||next);next=n+1
  return n+':'+m[3]
 })
 if(tokens.length>16||s.replace(/\{\{\s*[\w.]+\s*\}\}|%(?:\[\d+\]|\d+\$)?(?:\.\d{1,2})?[dsf]/g,'').match(/[{}%]/))return
 return {fields:[...new Set(fields)].sort(),render:(field,trial)=>{
  let value=s
  for(let i=tokens.length-1;i>=0;i--){
   const m=tokens[i],arg=fields[i]===field?trial:17
   value=value.slice(0,m.index)+arg+value.slice(m.index+m[0].length)
  }
  return value
 }}
}
function entries(file){
 const out=new Map()
 function walk(data,path,depth){
  if(depth>18)return
  if(typeof data==='string'){out.set(path.join('.'),data);return}
  if(!data||typeof data!=='object'||Array.isArray(data))return
  for(const [k,v] of Object.entries(data))walk(v,[...path,k],depth+1)
 }
 try{walk(JSON.parse(file.content),[],0)}catch{return}
 return out
}
export function messageReplay(files,add){
 const byDir=new Map(),summary={catalogs:0,comparisons:0,divergent:0,unsupported:0,limited:false,examples:[]}
 for(const f of files){
  if(!production(f.path)||!/(?:^|\/)(?:lang|langs|locales?|i18n|messages|translations?|languages?)\/.*\.json$/i.test(f.path))continue
  const dir=posix.dirname(f.path)
  if(!byDir.has(dir))byDir.set(dir,new Map())
  byDir.get(dir).set(posix.basename(f.path,'.json'),f)
 }
 for(const family of byDir.values()){
  for(const [stem,ref] of family){
   const en=/^en(?:[-_]us)?$/i.test(stem)
   if(!en&&!/^(?:main|messages|translation|strings|common|default)$/i.test(stem))continue
   const base=entries(ref)
   if(!base)continue
   const contracts=[]
   for(const [key,val] of base){
    if(!val.includes('%')&&!val.includes('{{'))continue
    const a=template(val)
    if(!a?.fields.length){summary.unsupported++;continue}
    // Bare locale files already have named-placeholder checks in compareMessages.
    if(en&&!val.includes('%'))continue
    contracts.push({key,a})
   }
   if(!contracts.length)continue
   const drift=new Map()
   for(const [other,f] of family){
    const locale=en?other:other.startsWith(stem+'-')||other.startsWith(stem+'_')?other.slice(stem.length+1):''
    if(!/^[a-z]{2,3}([_-][\w]{2,4})?$/i.test(locale)||/^en([-_]|$)/i.test(locale))continue
    const target=entries(f)
    if(!target)continue
    summary.catalogs++
    for(const {key,a} of contracts){
     if(summary.comparisons>=100000){summary.limited=true;break}
     if(!target.has(key)||!target.get(key).trim())continue
     const b=template(target.get(key))
     if(!b){summary.unsupported++;continue}
     for(const field of a.fields){
      const originalChanges=a.render(field,23)!==a.render(field,41),localizedChanges=b.render(field,23)!==b.render(field,41)
      summary.comparisons++
      const row={key:key.slice(0,100),field,reference:ref.path,target:f.path,originalChanges,localizedChanges}
      if(summary.examples.length<2)summary.examples.push(row)
      if(!originalChanges||localizedChanges)continue
      summary.divergent++
      const group=drift.get(key)||{count:0,samples:[]}
      group.count++
      if(group.samples.length<3)group.samples.push(row)
      drift.set(key,group)
     }
    }
    if(summary.limited)break
   }
   for(const [key,{count,samples}] of drift){
    add({kind:'formatted message loses a dynamic value',certainty:'snapshot mismatch',
     evidence:[ref.path,...new Set(samples.map(r=>r.target))],proof:{identity:fingerprint([ref.path,key]),count,inputs:[23,41],samples,method:'Literal interpolation model, not the application renderer.'},
     detail:'Changing an argument in '+key.slice(0,100)+' changes the reference message but leaves a translation unchanged. Check intentional wording and locale fallback.',
     fix:'Keep the expected placeholder name, argument number and format in the translated message.',
     retest:'Render the same message in the affected locale with values 23 and 41. Verify both values are communicated correctly.'})
   }
   if(summary.limited)return summary
  }
 }
 return summary
}
