import {retryEntries} from '../async-retry.js'
import ts from 'typescript'
import {scenarios} from './scenarios.js'
import {createHash} from 'node:crypto'

const canon=s=>s.replace(/[_-]/g,'').toLowerCase()
const patterns={
 'order-quantity':/^(isvalidquantity|isquantityallowed|validatequantity|isvalidorderquantity|canorderquantity)$/,
 'price-integrity':/^(calculat(e|eline)total(cents)?|linetotalcents|computetotalcents|subtotalcents|calculatesubtotal|calculateorder(total|totalcents))$/,
 'spend-guard':/^(withinbudget|canspend|fitsbudget|iswithinbudget)$/,
 'integration-timeouts':/^(countattempts|retrycount|attemptsforfailures)$/,
 'body-budget':/^(isbodywithinlimit|isvalidbodysize|canparsebody)$/,
 'hosting-limits':/^(withinconnectionbudget|canallocateconnections)$/,
 'error-boundary':/^(httpstatusforerror|errorstatustohttp|statuscodeforerror)$/,
 'idle-polling':/^(countpolls|initialpollcount)$/,
 'database-capacity':/^(paginate|pagequerymetrics)$/,
 'state-recovery':/^(cancommit|cancommitversion)$/
}
const synonyms={quantity:['qty','units','itemcount'],units:['qty','quantity','count','value'],catalogCents:['unitpricecents','pricecents','unitcents','ratecents','amountcents'],displayCents:['displaypricecents'],spent:['used','currentusage'],cap:['budget','limit','maximum'],cost:['amount','additionalcost'],bytes:['size','bytecount','bodybytes'],failuresBeforeSuccess:['failures'],maximum:['limit','maxconnections'],pool:['poolsize'],exception:['error','kind'],baseVersion:['version']}
const schemas=Object.entries(scenarios).map(([id,v])=>({id,inputs:Object.keys(v[0].input),outputs:Object.keys(v[0].expect),vectors:v}))
function signature(fn){
 const params=fn.parameters
 if(!params.length||params.some(p=>p.dotDotDotToken))return
 if(params.length===1&&ts.isObjectBindingPattern(params[0].name)){
  const fields=params[0].name.elements.map(e=>e.dotDotDotToken?'':(e.propertyName??e.name).text)
  if(fields.length&&fields.every(Boolean))return {object:true,fields}
 }
 if(params.every(p=>ts.isIdentifier(p.name)))return {object:false,fields:params.map(p=>p.name.text)}
}
function returnKeys(fn){
 const keys=new Set()
 function inspect(n){
  if(ts.isParenthesizedExpression(n))return inspect(n.expression)
  if(ts.isObjectLiteralExpression(n))for(const p of n.properties)if(p.name?.text)keys.add(p.name.text)
 }
 if(!ts.isBlock(fn.body))inspect(fn.body)
 else for(const node of fn.body.statements)if(ts.isReturnStatement(node)&&node.expression)inspect(node.expression)
 return keys
}
function objectKeys(fn){
 const target=fn.parameters[0]?.name
 const fields=new Set()
 if(fn.parameters.length!==1||!ts.isIdentifier(target))return fields
 function visit(n){
  if(ts.isPropertyAccessExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text===target.text)fields.add(n.name.text)
  ts.forEachChild(n,visit)
 }
 visit(fn.body)
 return fields
}
function helpers(definitions,fn){
 const used=new Set(),code=[]
 function collect(node){
  if(ts.isTypeNode(node))return
  if(ts.isIdentifier(node)&&definitions.has(node.text)&&!used.has(node.text)){
   const statement=definitions.get(node.text)
   if(statement===fn||!statement)return
   used.add(node.text)
   if(used.size>12)return
   collect(statement)
   code.push(statement.getText())
  }
  ts.forEachChild(node,collect)
 }
 collect(fn)
 return code.join('\n')+'\n'
}
export function fixedCases(files){
 const groups=new Map()
 for(const {path,content} of files){
  if(!/\.[cm]?[jt]sx?$/.test(path)||/\.d\.ts$|(?:^|\/)(?:tests?|fixtures?|__tests__|node_modules)\/|\.(?:test|spec)\./.test(path))continue
  const tree=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  const definitions=new Map()
  for(const n of tree.statements){
   if(ts.isFunctionDeclaration(n)&&n.name&&n.body)definitions.set(n.name.text,n)
   if(ts.isVariableStatement(n)&&n.declarationList.flags&ts.NodeFlags.Const&&n.declarationList.declarations.length===1){
    const d=n.declarationList.declarations[0]
    if(ts.isIdentifier(d.name)&&d.initializer)definitions.set(d.name.text,n)
   }
  }
  for(const n of tree.statements){
   const defs=ts.isFunctionDeclaration(n)?[[n.name,n]]:ts.isVariableStatement(n)?n.declarationList.declarations.map(d=>[d.name,d.initializer]):[]
   for(const [name,fn] of defs){
    if(!name||!ts.isIdentifier(name)||!fn||!(ts.isArrowFunction(fn)||ts.isFunctionExpression(fn)||ts.isFunctionDeclaration(fn))||!fn.body||fn.asteriskToken)continue
    if(fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)){
     const entries=retryEntries(tree,path,n,name,fn)
     if(entries){
      if(!groups.has('integration-timeouts'))groups.set('integration-timeouts',[])
      groups.get('integration-timeouts').push(entries)
     }
     continue
    }
    const sig=signature(fn)
    if(!sig)continue
    const label=canon(name.text),keys=returnKeys(fn),props=objectKeys(fn)
    for(const {id,inputs,outputs,vectors} of schemas){
     const named=canon(id)===label||patterns[id]?.test(label)
     const objectInput=props.size===inputs.length&&inputs.every(k=>props.has(k))
     const structured=outputs.every(k=>keys.has(k))&&(objectInput||inputs.every(k=>sig.fields.includes(k)))
     if(!named&&!structured)continue
     const opaque=objectInput
     const mapping=sig.fields.map(field=>inputs.find(k=>canon(field)===canon(k)||synonyms[k]?.includes(canon(field))))
     if(!opaque&&(mapping.includes(undefined)||new Set(mapping).size!==mapping.length||!inputs.every(k=>mapping.includes(k))))continue
     const expr=ts.isFunctionDeclaration(fn)?fn.getText().slice(fn.getText().indexOf('function')):fn.getText()
     const unit=helpers(definitions,fn)+'const subject='+expr+';\nexport default (...params:any[])=>{const value=subject(...params);if(value===undefined||value?.then)throw Error();return '+(outputs.length===1?'value===null||typeof value!=="object"||Array.isArray(value)?{'+outputs[0]+':value}:value':'value')+'}'
     const site=path+':'+(tree.getLineAndCharacterOfPosition(fn.getStart()).line+1)
     const entries=vectors.map(({input,expect},index)=>{
      const args=opaque?[input]:sig.object?[Object.fromEntries(mapping.map((k,i)=>[sig.fields[i],input[k]]))]:mapping.map(k=>input[k])
      const uid=createHash('sha256').update(JSON.stringify([id,index,site,name.text,args,expect])).digest('hex').slice(0,16)
      return {path,id:uid,unit,site,origin:'catalog/'+id,catalogId:id,vector:index,expected:expect,args,symbol:'default',declaration:name.text}
     })
     if(!groups.has(id))groups.set(id,[])
     groups.get(id).push(entries)
    }
   }
  }
 }
 return {entries:[...groups.values()].filter(v=>v.length===1).flat(2),ambiguous:[...groups].filter(([,v])=>v.length>1).map(([id])=>id)}
}
export function fixedResults(rows,ambiguous){
 const items=schemas.map(({id,vectors})=>{
  const observations=rows.filter(r=>r.catalogId===id)
  const compared=observations.filter(r=>r.attempted&&['consistent','different'].includes(r.status)).length
  const different=observations.filter(r=>r.status==='different').length
  const status=ambiguous.includes(id)?'ambiguous':!observations.length?'unmatched':compared!==vectors.length?'incomplete':different?'different':'consistent'
  return {id,status,compared,different,required:vectors.length,observations}
 })
 return {executed:items.filter(x=>['consistent','different'].includes(x.status)).length,comparisons:items.reduce((a,b)=>a+b.compared,0),items,scope:'All original vectors must return comparable outputs from one source declaration. Isolated examples do not establish deployed behavior.'}
}
