import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import ts from 'typescript'
import {customerChecks} from './customer-checks.js'
import {compute} from './delay-model.js'
import {createHash} from 'node:crypto'

function git(folder,args,input){
 return execFileSync('git',['--no-replace-objects','-C',resolve(folder),...args],{input,windowsHide:true,timeout:12000,maxBuffer:10000000,stdio:['pipe','pipe','pipe'],env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0'}})
}
function readRevision(folder,sha){
 const tree=git(folder,['ls-tree','-lr','-z',sha]).toString().split('\0')
 const entries=[]
 let total=0,skipped=0
 for(const line of tree){
  const m=/^100\d+ blob ([a-f0-9]+)\s+(\d+)\t([^\r\n]+)$/.exec(line)
  if(!m||!(/\.[cm]?[jt]sx?$/.test(m[3]))||/(^|\/)(node_modules|dist|build|coverage|tests?|__tests__|fixtures?|vendor|\.next)\/|\.(test|spec|min|d)\./.test(m[3]))continue
  if(entries.length>=400||+m[2]>180000||total+Number(m[2])>4000000){skipped++;continue}
  total+=Number(m[2])
  entries.push({oid:m[1],size:+m[2],path:m[3]})
 }
 if(!entries.length)return {revision:sha,files:[],skipped}
 const data=git(folder,['cat-file','--batch'],entries.map(e=>e.oid+'\n').join(''))
 let p=0
 const files=entries.map(({oid,size,path})=>{
  const end=data.indexOf(10,p)
  if(data.toString('utf8',p,end)!==oid+' blob '+size)throw Error('Git object mismatch')
  const content=data.toString('utf8',end+1,end+1+size)
  p=end+2+size
  return {path,content}
 })
 return {revision:sha,files,skipped}
}

function extract(frame){
 const functions=new Map(),examples=new Map(),duplicates=new Set()
 function add(id,row){
  if(examples.has(id))duplicates.add(id)
  examples.set(id,row)
 }
 const native=customerChecks(frame.files)
 for(const c of native.checks){
  const id=[c.location.split(':')[0],c.kind,JSON.stringify(c.input)].join('|')
  add(id,{name:c.kind,location:c.location,input:c.input,value:c.status==='unresolved'?null:c.observed,expected:c.expected,fix:c.fix,area:c.area})
 }
 let excluded=0
 for(const {path,content} of frame.files){
  if(!/export\b|<input\b/.test(content))continue
  const source=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true)
  if(source.parseDiagnostics.length){excluded++;continue}
  const location=n=>path+':'+(source.getLineAndCharacterOfPosition(n.getStart()).line+1)
  for(const n of source.statements){
   if(!n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))continue
   const decls=ts.isFunctionDeclaration(n)?[[n.name?.text,n]]:ts.isVariableStatement(n)?n.declarationList.declarations.map(d=>[d.name.getText(),d.initializer]):[]
   for(const [name,fn] of decls){
    if(!fn||!name||!fn.parameters||!fn.body)continue
    if(functions.size>=100||!fn.parameters.length||fn.parameters.length>3||fn.body.getWidth()>1600||fn.parameters.some(p=>!ts.isIdentifier(p.name)||p.dotDotDotToken||p.initializer||p.questionToken||p.type&&p.type.getText()!=='number')){excluded++;continue}
    const params=fn.parameters.map(p=>p.name.text)
    if(params.some(p=>p==='__proto__'||p==='constructor')||new Set(params).size!==params.length)continue
    const literals=[]
    function visit(node){
     if(ts.isNumericLiteral(node)&&Number.isSafeInteger(+node.text))literals.push(+node.text)
     ts.forEachChild(node,visit)
    }
    visit(fn.body)
    const id=path+'|'+name
    const apply=values=>{
     try{
      const v=compute(source,fn,params.map((x,i)=>[x,values[i]]))
      return typeof v==='boolean'||Number.isFinite(v)?v:null
     }catch{return null}
    }
    if(!params.every(p=>fn.body.getText().includes(p))||apply(params.map(()=>1))===null){excluded++;continue}
    functions.set(id,{name,location:location(fn),params,literals,apply})
   }
  }
  if(!content.includes('<input'))continue
  function walk(n){
   if((ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n))&&n.tagName.getText()==='input'&&n.attributes.properties.every(ts.isJsxAttribute)){
    const fields=new Map(n.attributes.properties.map(a=>[a.name.getText(),a.initializer?.getText().replace(/^["'{]|["'}]$/g,'')??'true']))
    const name=fields.get('name')||fields.get('id')
    if(name&&/^[\w.-]+$/.test(name)){
     for(const key of ['required','min','max','minLength','maxLength','disabled','type']){
      const value=fields.get(key)??'unset'
      if(!/^(?:true|false|unset|\d{1,8}|email|tel|text|url|password|number|date)$/.test(value))continue
      add([path,'form',name,key].join('|'),{name:name+' '+key,area:'Product',location:location(n),input:{field:name,property:key},value})
     }
    }
   }
   ts.forEachChild(n,walk)
  }
  walk(source)
 }
 for(const k of duplicates)examples.delete(k)
 return {revision:frame.revision,examples,functions,skipped:(frame.skipped??0)+native.skipped+excluded+duplicates.size}
}
function vectors(group){
 const fn=group.find(Boolean)
 const seeds=new Set([0,1,2,3,5,10,99,100,101,1000])
 for(const f of group)for(const x of f?.literals??[])for(const v of [x-1,x,x+1])if(Number.isSafeInteger(v)&&v>=0&&seeds.size<32)seeds.add(v)
 const ordered=[...seeds].sort((a,b)=>a-b)
 const values=[]
 for(const x of ordered)for(let i=0;i<fn.params.length;i++)values.push(fn.params.map((_,j)=>i===j?x:1))
 if(fn.params.length>1)for(const x of ordered.slice(0,10))for(const y of ordered.slice(0,10))values.push(fn.params.map((_,i)=>i===0?x:i===1?y:1))
 return [...new Set(values.map(v=>JSON.stringify(v)))].map(v=>JSON.parse(v)).sort((a,b)=>a.reduce((s,x)=>s+x,0)-b.reduce((s,x)=>s+x,0))
}
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,20)
export function compareFrames(frames,complaint=''){
 if(frames.length<2)throw Error('Need at least two revisions')
 const series=frames.map(extract)
 const revisions=series.map(f=>f.revision)
 const seen=new Set(series.flatMap(f=>[...f.examples.keys()]))
 const changes=[],lost=[],added=[]
 let compared=0,unknown=0
 const words=complaint.toLowerCase().match(/[a-z0-9]{3,}/g)??[]
 function observe(id,rows){
  const meta=rows.find(Boolean),last=rows.at(-1)
  if(!rows[0]||!last){
   ;(last?added:lost).push({name:meta.name,location:meta.location})
   return
  }
  const values=rows.map(r=>r?.value??null)
  if(values.includes(null)){unknown++;return}
  compared++
  const transitions=[]
  for(let i=1;i<values.length;i++)if(values[i]!==values[i-1])transitions.push({at:revisions[i],before:values[i-1],after:values[i],location:rows[i].location})
  if(!transitions.length)return
  const classification=last.value===meta.value?'reverted':last.expected===undefined?'decision needed':last.expected===last.value?'matches example':'differs from example'
  const text=(last.name+' '+last.location+' '+JSON.stringify(last.input)).toLowerCase()
  changes.push({key:digest(id),name:meta.name,area:last.area,input:meta.input,classification,values,transitions,expected:last.expected,fix:last.fix,related:[...new Set(words.filter(w=>text.includes(w)))],question:'For '+meta.name+' with '+JSON.stringify(meta.input)+', should the result be '+meta.value+' or '+(classification==='reverted'?transitions[0].after:last.value)+'?',guard:{id,input:meta.input,expected:meta.value,source:revisions[0]}})
 }
 for(const key of seen)observe(key,series.map(s=>s.examples.get(key)))
 const ids=new Set(series.flatMap(f=>[...f.functions.keys()]))
 for(const id of ids){
  const group=series.map(s=>s.functions.get(id)),fn=group.find(Boolean)
  if(!group[0]||!group.at(-1)){(group.at(-1)?added:lost).push({name:fn.name,location:fn.location});continue}
  if(group.some(g=>!g||g.params.join()!==fn.params.join())){unknown++;continue}
  const start=changes.length
  for(const v of vectors(group)){
   const input=Object.fromEntries(fn.params.map((p,i)=>[p,v[i]]))
   const rows=group.map(g=>({name:g.name,input,location:g.location,value:g.apply(v),area:'Business rule'}))
   observe(id,rows)
   if(changes.length>start+1){changes[start].otherDifferences=(changes[start].otherDifferences??0)+1;changes.pop()}
  }
 }
 changes.sort((a,b)=>b.related.length-a.related.length)
 return {revisions,compared,unknown,skipped:series.map(f=>f.skipped),added,lost,changes,scope:'Bounded source models of committed snapshots only. No project code ran. An observed change requires owner confirmation. Uncommitted changes excluded.'}
}
export function rewind(folder,{depth=5,complaint='',working}={}){
 if(!Number.isInteger(depth)||depth<2||depth>12)throw Error('Choose 2 to 12 revisions')
 const hashes=git(folder,['rev-list','--first-parent','--max-count='+depth,'HEAD']).toString().trim().split('\n').reverse()
 if(!hashes.every(h=>/^[a-f0-9]{40,64}$/.test(h)))throw Error('Expected committed Git history')
 const frames=hashes.map(h=>readRevision(folder,h))
 if(working){
  const files=working.filter(f=>/\.[cm]?[jt]sx?$/.test(f.path)&&!/(^|\/)(node_modules|dist|build|coverage|tests?|__tests__|fixtures?|vendor|\.next)\/|\.(test|spec|min|d)\./.test(f.path))
  const head=new Map(frames.at(-1).files.map(f=>[f.path,f.content.replaceAll('\r\n','\n')]))
  if(files.length!==head.size||files.some(f=>head.get(f.path)!==f.content.replaceAll('\r\n','\n')))frames.push({revision:'working-copy',files,skipped:working.coverage?.truncated?1:0})
 }
 if(frames.length<2)return {revisions:hashes,compared:0,unknown:0,skipped:[],changes:[],added:[],lost:[],scope:'No comparison possible. Supply a second revision or working change.'}
 const result=compareFrames(frames,complaint)
 if(working)result.scope='Bounded source models, including the sampled working copy. No application code ran. Missing files can reflect sampling limits.'
 return result
}
export function verifyGuard(files,guard){
 if(!guard||typeof guard.id!=='string'||!guard.input||!Object.hasOwn(guard,'expected'))throw Error('Expected a saved Rewind guard')
 const s=extract({files}),fn=s.functions.get(guard.id)
 let actual=s.examples.get(guard.id)?.value??null
 if(fn&&fn.params.every(k=>Object.hasOwn(guard.input,k)&&Number.isFinite(guard.input[k])))actual=fn.apply(fn.params.map(k=>guard.input[k]))
 return {expected:guard.expected,actual,status:actual===null?'unresolved':actual===guard.expected?'consistent':'different'}
}
export function rewindText(r){
 return ['## Rewind',r.scope,r.revisions.length+' revisions · '+r.compared+' comparisons · '+r.unknown+' unresolved · '+r.changes.length+' changed examples · '+r.lost.length+' lost connections · '+r.added.length+' new connections',...r.changes.slice(0,15).map(c=>[c.name+' ('+c.classification+')',...c.transitions.map(t=>t.at.slice(0,10)+' '+t.location+' — '+t.before+' → '+t.after),c.classification==='decision needed'?c.question:'Input '+JSON.stringify(c.input),c.fix??'Confirm intended behavior before retaining the earlier result as a regression check.'].join('\n\n'))].join('\n\n')
}
