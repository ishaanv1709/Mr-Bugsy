import {projectExamples} from './project-examples.js'
import {lineModel} from './security/infer.js'
import ts from 'typescript'
import {posix} from 'node:path'
import {createHash} from 'node:crypto'
import {delayChecks} from './delay-model.js'
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16)
const where=(source,node)=>source.fileName+':'+(source.getLineAndCharacterOfPosition(node.getStart()).line+1)
const clean=s=>s.replace(/\s+/g,' ').trim().slice(0,120)
const routePath=p=>{
 const m=p.match(/(?:^|\/)app\/(.*?)page\.[jt]sx?$/)
 if(m)return '/'+m[1].split('/').filter(v=>v&&!v.startsWith('(')&&!v.startsWith('@')).join('/')
 const n=p.match(/(?:^|\/)pages\/(?!api\/)(.*)\.[jt]sx?$/)
 if(n)return '/'+n[1].split('/').filter(v=>v!=='index').join('/')
}
function resolveModule(path,spec,paths){
 const bases=spec.startsWith('.')?[posix.join(posix.dirname(path),spec)]:spec.startsWith('@')?['src/'+spec.replace(/^@\/?/,''),spec.slice(2)]:[]
 const found=bases.flatMap(p=>['','.tsx','.jsx','.js','.ts','/index.tsx','/index.jsx','/index.js','/index.ts'].map(x=>p+x)).filter(p=>paths.has(p))
 if(new Set(found).size===1)return found[0]
}
const rules=[
 ['team collaboration',/invite (?:your |a )?(?:team|members)|team collaboration|shared workspace/i,/invite|members|workspace/i,'Invite a teammate','A second member accepts and sees the shared workspace.'],
 ['export',/export|download (?:a )?(?:csv|pdf)/i,/export|download/i,'Download a sample','The saved file opens and contains the selected records.'],
 ['invoicing',/send (?:an |your )?invoice/i,/send|invoice/i,'Create an invoice','A saved draft survives refresh and sending shows a delivery receipt.'],
 ['checkout',/buy now|checkout|place order/i,/checkout|cart|buy now/i,'Continue to checkout','The customer sees one receipt for the order.']
]
export function customerChecks(files,input={},previous){
 const paths=new Set(files.map(f=>f.path))
 const routes=new Set(files.map(f=>routePath(f.path)).filter(Boolean))
 const wrappers=new Map(),links=[],checks=[],obligations=[],claims=[]
 const actions=[]
 let parsed=0,skipped=0
 for(const {path,content} of files){
  if(!/\.[cm]?[jt]sx?$/.test(path)||/((^|\/)(__tests__|tests?|spec|fixtures?|mocks?|node_modules|dist|build)\/|\.(test|spec)\.|\.d\.ts$)/.test(path))continue
  if(!/(?:href\s*=|minTimeout|Number\s*\(|<button|<Button|<h[12]|<main|<p[ >])/.test(content))continue
  if(content.length>250000||parsed>=500){skipped++;continue}
  const s=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true)
  if(s.parseDiagnostics.length){skipped++;continue}
  parsed++
  const imports=new Map()
  for(const n of s.statements){
   if(ts.isImportDeclaration(n)&&n.importClause?.name)imports.set(n.importClause.name.text,resolveModule(path,n.moduleSpecifier.text,paths))
   const candidates=ts.isFunctionDeclaration(n)?[n]:ts.isVariableStatement(n)?n.declarationList.declarations.map(d=>d.initializer):[]
   for(const fn of candidates){
    const model=lineModel(fn)
    if(!model)continue
    for(const [price,quantity] of [['0.10',3],['0.29',3],['15.99',7],['25.00',1]]){
     const expected=Number(price.replace('.',''))*quantity/100
     const observed=Number(price)*quantity
     checks.push({area:'Reliability',kind:'decimal line total',location:where(s,fn),input:{price,quantity},expected,observed,status:observed===expected?'consistent':'different',fix:'Use integer minor units for arithmetic and explicitly format at the display boundary.',verify:'Check stored and displayed amounts after multiplying the sample quantity. A floating-point difference alone does not establish an incorrect charge.'})
    }
   }
   if(ts.isFunctionDeclaration(n))checks.push(...delayChecks(s,n))
   if(ts.isVariableStatement(n))for(const d of n.declarationList.declarations)if(d.initializer)checks.push(...delayChecks(s,d.initializer))
  }
  function walk(n){
   if(ts.isJsxText(n)&&n.text.trim()&&routePath(path)==='/')claims.push(clean(n.text))
   if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
    const tag=n.tagName.getText()
    const attr=name=>n.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText()===name)?.initializer
    const h=attr('href')
    const loc=where(s,n)
    if(h&&ts.isJsxExpression(h)&&h.expression&&ts.isTemplateExpression(h.expression)){
     const t=h.expression
     if(t.head.text==='/'&&t.templateSpans.length===2&&/^(countryCode|locale|lang|region)$/.test(t.templateSpans[0].expression.getText())&&t.templateSpans[1].expression.getText()==='href'&&t.templateSpans.every(x=>x.literal.text==='')){
      wrappers.set(path,{loc,variable:t.templateSpans[0].expression.getText()})
     }
    }
    const label=clean(attr('aria-label')?.text??(ts.isJsxElement(n.parent)?n.parent.children.map(c=>c.getText().replace(/<[^>]*>|\{[^{}]*\}/g,' ')).join(' '):''))
    if(h&&ts.isStringLiteral(h)&&!/[?#]|^\/\/|:/.test(h.text)&&h.text.length<160){
     const link={label,href:h.text,location:loc,component:imports.get(tag),tag}
     links.push(link)
     if(routePath(path)==='/')actions.push(link)
    }else if(/button$/i.test(tag)&&label&&routePath(path)==='/')actions.push({label,location:loc})
   }
   ts.forEachChild(n,walk)
  }
  walk(s)
 }
 for(const l of links){
  const w=wrappers.get(l.component)
  if(w){
   const expected='/us/'+l.href.replace(/^\//,'')
   const observed='/us'+l.href
   const route='/['+w.variable+']/'+l.href.replace(/^\//,'')
   const known=routes.has(route.replace(/\/$/,''))
   checks.push({area:'Product',kind:'localized navigation',location:l.location,via:w.loc,input:{label:l.label,locale:'us'},expected,observed,status:!known?'unresolved':observed===expected?'consistent':'different',fix:'Use href="/'+l.href.replace(/^\//,'')+'" so the region and destination are separate path segments.',verify:'Choose '+(l.label||'this link')+' with region us and confirm the destination is '+expected+'.'})
  }else if((l.tag==='a'||l.tag==='Link')&&l.href.startsWith('/')&&routes.size){
   const known=routes.has(l.href.replace(/\/$/,'')||'/')
   checks.push({area:'Product',kind:'local destination',location:l.location,input:{label:l.label},expected:l.href,observed:known?l.href:'route absent from sample',status:known?'consistent':'unresolved',fix:'Connect the action to a page or document the external rewrite.',verify:'Follow the action and confirm the next page loads.'})
  }
 }
 const promiseText=[input.description,...claims].join(' ')
 for(const [name,claim,cta,copy,accept] of rules){
  const match=promiseText.match(claim)
  if(!match)continue
  const action=actions.find(a=>cta.test(a.label+' '+(a.href??'')))
  const route=[...routes].find(p=>cta.test(p))
  obligations.push({name,claim:match[0],action:action?.location,route,copy,accept,missing:[...(!action?['homepage action']:[]),...(!route?['matching route']:[])]})
 }
 const audience=(input.audiences??[]).slice(0,30).map(name=>{
  const entry=actions.find(a=>a.label.toLowerCase().includes(name.toLowerCase()))??actions[0]
  const target=obligations[0]
  return {name,steps:[
   {step:'Find a benefit for '+name,evidence:claims.find(s=>s.toLowerCase().includes(name.toLowerCase()))??'Missing from sampled homepage'},
   {step:'Choose '+(entry?.label||target?.copy||'Get started'),evidence:entry?.location??'No visible entry action found'},
   {step:'Reach '+(entry?.href??'the next screen'),evidence:routes.has(entry?.href)?'Route found, browser outcome unknown':'Destination needs verification'},
   {step:target?.accept??'Save the first result and reopen it.',evidence:'Requires a completed journey'}]}
 })
 const instances=new Map()
 for(const c of checks){
  const key=JSON.stringify([c.location.split(':')[0],c.kind,c.input])
  const seq=instances.get(key)??0
  instances.set(key,seq+1)
  c.key=hash(key+seq)
 }
 const old=new Map((previous?.outcomes??[]).map(v=>[v.key,v.status]))
 const changed=checks.filter(c=>old.has(c.key)&&old.get(c.key)!==c.status).map(c=>({key:c.key,location:c.location,before:old.get(c.key),after:c.status}))
 const unseen=[...old.keys()].filter(k=>!checks.some(c=>c.key===k))
 const introduced=previous?.promises?obligations.filter(o=>!previous.promises.includes(o.name)):[]
 const outcome=checks.map(({key,status})=>({key,status}))
 const summary=Object.fromEntries(['consistent','different','unresolved'].map(k=>[k,checks.filter(c=>c.status===k).length]))
 const {candidates,...existing}=projectExamples(files)
 return {existing,summary,checks,audience,obligations,changed,unseen,introduced,parsed,skipped,snapshot:{outcomes:outcome.slice(0,2000),promises:obligations.map(o=>o.name)},scope:'Source-derived examples only. No application, live service or browser was exercised.'}
}
