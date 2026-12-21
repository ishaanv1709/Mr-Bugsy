import {scenarios} from './security/scenarios.js'
import ts from 'typescript'
import {createHash} from 'node:crypto'
import {posix} from 'node:path'
import {lineModel} from './security/infer.js'

export function additionalExamples(files,literal){
 const entries=[],seen=new Set()
 const modules=new Map(files.map(f=>[f.path,f]))
 let skipped=0
 function record(path,symbol,site,args,expected,origin,unit){
  const id=createHash('sha256').update(JSON.stringify([path,symbol,site,args,expected,origin])).digest('hex').slice(0,16)
  if(seen.has(id))return
  if(entries.length>=250){skipped++;return}
  seen.add(id)
  entries.push({id,path,symbol,site,args,expected,origin,unit})
 }
 for(const {path,content} of files){
  if(/(^|\/)readme\.md$/i.test(path)){
   const root=posix.dirname(path)
   let pkg
   try{pkg=JSON.parse(modules.get(posix.join(root,'package.json')).content)}catch{continue}
   const main=pkg?.exports?.['.']??pkg?.exports
   const item=(typeof main==='string'?main:main?.import??main?.default)??pkg?.module??pkg?.main??'index.js'
   if(typeof item!=='string'||!pkg?.name)continue
   const target=posix.join(root,item)
   if(!modules.has(target)||target.startsWith('../'))continue
   for(const fenced of content.matchAll(/^`{3}(?:js|javascript|ts|typescript)\s*\n([\s\S]*?)^`{3}/gm)){
    const code=fenced[1]
    const s=ts.createSourceFile('snippet.ts',code,ts.ScriptTarget.Latest,true)
    const refs=new Map()
    for(const n of s.statements){
     if(ts.isImportDeclaration(n)&&n.moduleSpecifier.text===pkg.name&&n.importClause){
      if(n.importClause.name)refs.set(n.importClause.name.text,'default')
      const bindings=n.importClause.namedBindings
      if(bindings&&ts.isNamedImports(bindings))for(const b of bindings.elements)refs.set(b.name.text,(b.propertyName??b.name).text)
     }
     if(!ts.isExpressionStatement(n)||!ts.isCallExpression(n.expression))continue
     const call=n.expression,symbol=refs.get(call.expression.getText())
     if(!symbol)continue
     const out=code.slice(n.end).match(/^\s*\/\/\s*(?:=>|→)\s*([^\r\n]+)/)
     if(!out)continue
     try{
      const expected=ts.createSourceFile('v.ts','('+out[1]+')',ts.ScriptTarget.Latest,true)
      if(expected.parseDiagnostics.length)throw Error()
      const value=literal(expected.statements[0].expression)
      const line=content.slice(0,fenced.index+fenced[0].indexOf(code)+n.getStart()).split('\n').length
      record(target,symbol,path+':'+line,call.arguments.map(a=>literal(a)),value,'documentation')
     }catch{skipped++}
    }
   }
  }
  if(!/\.[jt]sx?$/.test(path)||!/(?:Number\(|email)/i.test(content)||/(?:^|\/)(?:tests?|fixtures?)\/|\.(test|spec)\./.test(path))continue
  const s=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true)
  if(s.parseDiagnostics.length)continue
  for(const n of s.statements){
   if(!ts.isFunctionDeclaration(n)||!n.name||n.asteriskToken||n.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)||n.parameters.some(p=>p.name.getText()==='Number'))continue
   if(/^(?:isValidEmail|validateEmail|isEmail|isEmailValid|isEmailAddress|validateEmailAddress)$/i.test(n.name.text)&&n.parameters.length===1&&ts.isIdentifier(n.parameters[0].name)&&n.body&&/\.(?:test|includes)\(/.test(n.body.getText())){
    const unit='export default function '+n.name.text+'('+n.parameters[0].getText()+')'+n.body.getText()
    const site=path+':'+(s.getLineAndCharacterOfPosition(n.getStart()).line+1)
    for(const [address,expected] of [['sam@example.com',true],['sam+orders@example.com',true],['sam@example.technology',true],['sam.example.com',false],['sam@',false],['sam@@example.com',false]]){
     record(path,'default',site,[address],expected,'email compatibility',unit)
    }
   }
   const m=lineModel(n)
   if(!m)continue
   const unit='export default function '+n.name.text+'('+n.parameters.map(p=>p.getText()).join(',')+')'+n.body.getText()
   for(const [cents,qty] of [[10,3],[29,3],[2500,1],...scenarios['price-integrity'].map(({input})=>[input.catalogCents,input.quantity])]){
    const vector=scenarios['price-integrity'].find(v=>v.input.catalogCents===cents&&v.input.quantity===qty)
    const expected=(vector?.expect.totalCents??cents*qty)/100
    record(path,'default',path+':'+(s.getLineAndCharacterOfPosition(n.getStart()).line+1),m.parameters.map(p=>p===m.unit?(cents/100).toFixed(2):qty),m.stringResult?String(expected):expected,vector?'price-integrity arithmetic':'decimal example',unit)
   }
  }
 }
 return {entries,skipped}
}
