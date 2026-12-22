import {chaiExample} from './chai-example.js'
import {mountedExample} from './mounted-example.js'
import {projectReferenceLookup} from './project-references.js'
import {commonImports,shadowed} from './common-imports.js'
import {featureContext} from './feature-context.js'
import {fixtureValues} from './fixture-values.js'
import {testFlags} from './test-flags.js'
import {scenario} from './scenario-replay.js'
import {testContext} from './test-context.js'
import {runtimeCases} from './runtime-catalog.js'
import {additionalExamples} from './extra-examples.js'
import {moduleIndex} from './bind-project.js'
import ts from 'typescript'

import {createHash} from 'node:crypto'

// Lift a conservative literal subset of existing project tests. No eval or imports.
const fail=()=>{throw Error('unsupported literal')}
function literal(n,level=0,special=false){
 if(!n||level>8)fail()
 const next=x=>literal(x,level+1,special)
 if(special&&ts.isIdentifier(n)&&n.text==="undefined")return undefined
 if(special&&ts.isIdentifier(n)&&n.text==="NaN")return NaN
 if(ts.isAsExpression(n)||ts.isSatisfiesExpression(n))return next(n.expression)
 if(ts.isParenthesizedExpression(n))return next(n.expression)
 if(ts.isStringLiteralLike(n)&&n.text.length<=150)return n.text
 if(ts.isNumericLiteral(n)&&Number.isFinite(+n.text))return +n.text
 if(n.kind===ts.SyntaxKind.NullKeyword)return null
 if(n.kind===ts.SyntaxKind.TrueKeyword||n.kind===ts.SyntaxKind.FalseKeyword)return n.kind===ts.SyntaxKind.TrueKeyword
 if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.MinusToken&&ts.isNumericLiteral(n.operand))return -next(n.operand)
 if(ts.isBinaryExpression(n)){
  const a=next(n.left),b=next(n.right)
  if(typeof a==='boolean'&&n.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken)return a&&b
  if(typeof a!=='number'||typeof b!=='number')fail()
  const op=n.operatorToken.getText()
  const v=op==='*'?a*b:op==='+'?a+b:op==='-'?a-b:op==='/'?a/b:NaN
  if(Number.isFinite(v))return v
 }
 if(ts.isObjectLiteralExpression(n)&&n.properties.length<=12){
  const obj={}
  for(const p of n.properties){
   if(!ts.isPropertyAssignment(p)||ts.isComputedPropertyName(p.name)||Object.hasOwn(Object.prototype,p.name.text))fail()
   obj[p.name.text]=next(p.initializer)
  }
  return obj
 }
 if(ts.isArrayLiteralExpression(n)&&n.elements.length<=12)return n.elements.map(next)
 fail()
}
export function projectExamples(files,extra=false,whole=false){
 const limit=whole?Infinity:750
 const disabled=[],candidates=[],extended=[],seen=new Set(),{locate:direct,ast}=moduleIndex(files)
 const locate=extra?projectReferenceLookup(files,direct):direct
 const discovery={testFiles:0,parseErrors:0}
 let skipped=0
 for(const f of files){
  if(!/(^|\/)(?:__tests__\/|tests?\/|test[-.]|[^/]+\.(?:test|spec|unit|check|cy)\.)/.test(f.path)||!/[jt]sx?$/.test(f.path))continue
  discovery.testFiles++
  const s=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
  if(s.parseDiagnostics.length){discovery.parseErrors++;continue}
  const strictAssert=s.statements.some(stmt=>ts.isImportDeclaration(stmt)&&!stmt.importClause?.isTypeOnly&&stmt.importClause?.name?.text==='assert'&&['node:assert/strict','assert/strict'].includes(stmt.moduleSpecifier.text))
  const refs=new Map(),tables=new Map(),namespaces=new Map()
  const common=extra?commonImports(s,refs,namespaces,locate,ast):null
  for(const n of s.statements){
   if(!ts.isImportDeclaration(n)||!n.importClause||!n.moduleSpecifier.text)continue
   const matches=locate(f.path,n.moduleSpecifier.text)
   if(matches?.length!==1)continue
   const {name,namedBindings}=n.importClause
   if(name)refs.set(name.text,{path:matches[0],symbol:'default'})
   if(namedBindings&&ts.isNamespaceImport(namedBindings))namespaces.set(namedBindings.name.text,matches[0])
   if(namedBindings&&ts.isNamedImports(namedBindings))for(const x of namedBindings.elements)refs.set(x.name.text,{path:matches[0],symbol:(x.propertyName??x.name).text})
  }
  for(const n of s.statements){
   if(!ts.isVariableStatement(n)||!(n.declarationList.flags&ts.NodeFlags.Const))continue
   for(const d of n.declarationList.declarations){
    if(!ts.isIdentifier(d.name)||!d.initializer)continue
    const a=d.initializer
    if(ts.isPropertyAccessExpression(a)&&namespaces.has(a.expression.getText()))refs.set(d.name.text,{path:namespaces.get(a.expression.getText()),symbol:a.name.text})
    if(ts.isIdentifier(a)&&refs.has(a.text))refs.set(d.name.text,refs.get(a.text))
   }
  }
  const onlyDisabled=!refs.size&&!namespaces.size
  if(onlyDisabled){visit(s);continue}
  const withFlags=extra?testFlags(s,ast):x=>x
  function record(ref,node,args,expected){
   const group=ref?.namespaceCall||ref?.commonCall?extended:candidates
   if(!ref||group.length>=limit){skipped++;return}
   const feature=extra?featureContext(node,ref,refs):{}
   if(!feature){skipped++;return}
   const context=extra?testContext(ts,node,ref,refs,a=>literal(a,0,true)):{}
   const {namespaceCall,commonCall,...target}=ref
   const identity=[target,args,expected]
   if(feature.absentIntl)identity.push(feature)
   if(node.expression?.name?.text==='toStrictEqual'&&expected&&typeof expected==='object')identity.push('strict')
   if(context.setup?.length)identity.push(context.setup)
   if(context.storage)identity.push({storage:context.storage})
   const id=createHash('sha256').update(JSON.stringify(identity,(_,v)=>v===undefined?"\u0000undefined#":Number.isNaN(v)?"\u0000nan#":Object.is(v,-0)?"\u0000negativeZero#":v)).digest('hex').slice(0,16)
   const item=withFlags({...ref,...context,...feature,id,matcher:node.expression?.name?.text,site:f.path+':'+(s.getLineAndCharacterOfPosition(node.getStart()).line+1),args,expected},node)
   if(seen.has(item.id))return
   seen.add(item.id)
   group.push(item)
  }
  for(const n of s.statements){
   if(!ts.isFunctionDeclaration(n)||!n.name||!n.body||n.parameters.length!==1)continue
   const text=n.body.getText()
   if(!/for\s*\(const \w+ of cases\)/.test(text)||!text.includes('...defaultOptions')||!text.includes('...options')||!text.includes('length === 3')||!text.includes('strictEqual('))continue
   const refsUsed=[...refs].filter(([k])=>text.includes(k+'('))
   if(refsUsed.length===1)tables.set(n.name.text,refsUsed[0][1])
  }
  function disabledCall(n){
   let fn=n.expression
   const chain=[]
   while(ts.isCallExpression(fn)||ts.isPropertyAccessExpression(fn)||ts.isTaggedTemplateExpression(fn)){
    if(ts.isPropertyAccessExpression(fn))chain.unshift(fn.name.text)
    fn=ts.isTaggedTemplateExpression(fn)?fn.tag:fn.expression
   }
   if(!ts.isIdentifier(fn))return
   if(['xit','xtest','xdescribe','xsuite'].includes(fn.text))return fn.text
   if(!['it','test','describe','suite','specify'].includes(fn.text))return
   return chain.find(x=>['skip','todo','fixme','failing','fails'].includes(x))
  }
  function visit(n){
   if(ts.isCallExpression(n)){
    const reason=disabledCall(n)
    if(reason){
     disabled.push({path:f.path,start:s.getLineAndCharacterOfPosition(n.getStart()).line+1,end:s.getLineAndCharacterOfPosition(n.end).line+1,reason})
     return
    }
   }
   if(onlyDisabled)return ts.forEachChild(n,visit)
   if(ts.isCallExpression(n)){
    if(extra&&ts.isPropertyAccessExpression(n.expression)&&(n.expression.name.text.startsWith('to')||['eq','equal','equals'].includes(n.expression.name.text))){
     const scenarioItem=chaiExample(n,refs,a=>literal(a))??scenario(n,refs,a=>literal(a,0,true))
     const item=scenarioItem&&withFlags(scenarioItem,n)
     if(item){
      if(!seen.has(item.id)&&candidates.length<limit){
       seen.add(item.id)
       candidates.push({...item,site:f.path+':'+(s.getLineAndCharacterOfPosition(n.getStart()).line+1)})
      }
      return
     }
    }
    const op=n.expression.getText()
    let subject,expect
    if(extra&&strictAssert&&/^assert(?:\.|$)/.test(op)&&shadowed(n,'assert'))return
    if(extra&&strictAssert&&op.startsWith('assert.')){
     const item=mountedExample(n,refs,x=>literal(x))
     if(item){
      if(!seen.has(item.id)&&candidates.length<limit){
       seen.add(item.id)
       candidates.push({...item,site:f.path+':'+(s.getLineAndCharacterOfPosition(n.getStart()).line+1)})
      }
      return
     }
    }
    if(extra&&strictAssert&&op==='assert.deepEqual')[subject,expect]=n.arguments
    if(extra&&strictAssert&&['assert','assert.ok'].includes(op)&&n.arguments.length){
     const condition=n.arguments[0]
     if(ts.isBinaryExpression(condition)&&['>','>=','<','<=','===','!=='].includes(condition.operatorToken.getText())){
      const {left,right}=condition
      if(ts.isCallExpression(left)&&ts.isIdentifier(left.expression)&&refs.has(left.expression.text)&&!shadowed(left,left.expression.text)){
       try{
        const name=left.expression.text
        const call=x=>'fn(...'+JSON.stringify(x.arguments.map(v=>literal(v)))+')'
        const rhs=ts.isCallExpression(right)&&right.expression.getText()===name?call(right):JSON.stringify(literal(right))
        const source='function __run(fn){return ('+call(left)+condition.operatorToken.getText()+rhs+')}'
        const ref=refs.get(name)
        const id=createHash('sha256').update(JSON.stringify([ref,'node-comparison',source])).digest('hex').slice(0,16)
        const item=withFlags({...ref,id,expected:true,args:[],scenario:{source,matcher:'assert.ok',fields:[]},site:f.path+':'+(s.getLineAndCharacterOfPosition(n.getStart()).line+1)},n)
        if(item&&!seen.has(item.id)&&candidates.length<limit){seen.add(item.id);candidates.push(item)}
       }catch{skipped++}
       return
      }
     }
    }
    if(/^(?:assert\.(?:is|equal|strictEqual|deepStrictEqual)|t\.(?:is|deepEqual))$/.test(op))[subject,expect]=n.arguments
    if(ts.isPropertyAccessExpression(n.expression)&&['toBe','toEqual','toStrictEqual',...(extra?['toBeNull','toBeUndefined','toBeNaN']:[])].includes(n.expression.name.text)&&ts.isCallExpression(n.expression.expression)&&n.expression.expression.expression.getText()==='expect'){
     subject=n.expression.expression.arguments[0]
     expect=({toBeNull:ts.factory.createNull(),toBeUndefined:ts.factory.createIdentifier('undefined'),toBeNaN:ts.factory.createIdentifier('NaN')})[n.expression.name.text]??n.arguments[0]
    }
    if(subject&&ts.isIdentifier(subject)&&ts.isExpressionStatement(n.parent)&&ts.isBlock(n.parent.parent)){
     const previous=n.parent.parent.statements[n.parent.parent.statements.indexOf(n.parent)-1]
     if(previous&&ts.isVariableStatement(previous)&&(previous.declarationList.flags&ts.NodeFlags.Const)){
      const d=previous.declarationList.declarations.find(v=>ts.isIdentifier(v.name)&&v.name.text===subject.text)
      if(d)subject=d.initializer
     }
    }
    if(subject&&ts.isCallExpression(subject)&&extra){
     const expr=subject.expression
     if(ts.isPropertyAccessExpression(expr)&&ts.isIdentifier(expr.expression)&&namespaces.has(expr.expression.text)&&!expr.questionDotToken){
      if(shadowed(subject,expr.expression.text))subject=null
      else refs.set(expr.getText(),{path:namespaces.get(expr.expression.text),symbol:expr.name.text,namespaceCall:true})
     }else if(common?.has(expr.getText())&&shadowed(subject,expr.getText()))subject=null
    }
    if(subject&&ts.isCallExpression(subject)&&refs.has(subject.expression.getText())){
     if(extra&&strictAssert&&shadowed(subject,subject.expression.getText())){skipped++;return}
     try{record(refs.get(subject.expression.getText()),n,subject.arguments.map(a=>literal(a,0,extra)),literal(expect,0,extra))}catch{
      try{
       if(!extra||!['toEqual','toStrictEqual'].includes(n.expression.name?.text)||subject!==n.expression.expression.arguments[0])throw Error()
       const [args,value]=fixtureValues(n,subject,expect,x=>literal(x,0,true))
       record(refs.get(subject.expression.getText()),n,args,value)
      }catch{skipped++}
     }
    }
    if(tables.has(op)&&n.arguments[0]&&ts.isObjectLiteralExpression(n.arguments[0])){
     const prop=k=>n.arguments[0].properties.find(p=>p.name?.getText()===k)?.initializer
     const rows=prop('cases')
     if(rows&&ts.isArrayLiteralExpression(rows))for(const row of rows.elements){
      try{
       const a=literal(row)
       if(!Array.isArray(a)||![2,3].includes(a.length))fail()
       const defaults=prop('defaultOptions')?literal(prop('defaultOptions')):{}
       record(tables.get(op),row,[a[0],{...defaults,...(a.length===3?a[1]:{})}],a.at(-1))
      }catch{skipped++}
     }
    }
   }
   ts.forEachChild(n,visit)
  }
  visit(s)
 }
 if(extra){
  candidates.push(...extended)
  if(!whole){
  const other=additionalExamples(files,literal)
  candidates.push(...other.entries,...runtimeCases(files))
  skipped+=other.skipped
  }
 }
 return {discovery,count:candidates.length,skipped,disabled,candidates,links:candidates.map(({path,symbol,id,site})=>({path,symbol,id,site})),scope:'Candidate test calls from sampled project assertions. No execution or pass implied.'}
}
