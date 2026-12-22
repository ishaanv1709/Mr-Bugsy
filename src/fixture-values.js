import ts from 'typescript'

// Interpret data-only builders. Never execute project fixture code on the host.
export function fixtureValues(node,call,expected,literal){
 const stop=()=>{throw Error('unsupported fixture')}
 const statement=node.parent,block=statement.parent
 if(!ts.isExpressionStatement(statement)||!ts.isBlock(block)||!ts.isFunctionLike(block.parent)||block.parent.parameters.length||!ts.isCallExpression(block.parent.parent)||!['test','it'].includes(block.parent.parent.expression.getText()))stop()
 const file=node.getSourceFile(),local=new Map(),factories=new Map()
 for(const s of file.statements){
  if(s.pos>=statement.pos)break
  if(ts.isFunctionDeclaration(s)&&s.name)factories.set(s.name.text,s)
  if(ts.isVariableStatement(s)&&(s.declarationList.flags&ts.NodeFlags.Const)){
   for(const d of s.declarationList.declarations)
    if(ts.isIdentifier(d.name)&&d.initializer&&ts.isArrowFunction(d.initializer))factories.set(d.name.text,d.initializer)
  }
 }
 let budget=400
 function read(n,scope,depth=0){
  if(!n||--budget<0||depth>12)stop()
  const next=x=>read(x,scope,depth+1)
  if(ts.isIdentifier(n)&&scope.has(n.text))return scope.get(n.text)
  if(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isSatisfiesExpression(n))return next(n.expression)
  if(ts.isArrayLiteralExpression(n)&&n.elements.length<=24)return n.elements.map(next)
  if(ts.isObjectLiteralExpression(n)&&n.properties.length<=24){
   const out={}
   for(const p of n.properties){
    if(ts.isSpreadAssignment(p)){
     const v=next(p.expression)
     if(!v||Object.getPrototypeOf(v)!==Object.prototype)stop()
     Object.assign(out,v)
    }else{
     if(!(ts.isPropertyAssignment(p)||ts.isShorthandPropertyAssignment(p))||ts.isComputedPropertyName(p.name)||Object.hasOwn(Object.prototype,p.name.text))stop()
     out[p.name.text]=next(p.initializer??p.name)
    }
   }
   return out
  }
  if(ts.isElementAccessExpression(n)||ts.isPropertyAccessExpression(n)){
   const base=next(n.expression),key=n.name?.text??next(n.argumentExpression)
   if(!base||typeof base!=='object'||!['number','string'].includes(typeof key)||!Object.hasOwn(base,key))stop()
   return base[key]
  }
  // Array-to-record builders are interpreted as literal data only. Each
  // callback has a fresh lexical scope and consumes the shared read budget.
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='map'&&n.arguments.length===1){
   const source=next(n.expression.expression),fn=n.arguments[0]
   if(!Array.isArray(source)||source.length>24||!ts.isArrowFunction(fn)||fn.modifiers?.length||fn.parameters.length<1||fn.parameters.length>2||ts.isBlock(fn.body))stop()
   if(fn.parameters.some(p=>p.initializer||p.dotDotDotToken||!ts.isIdentifier(p.name)))stop()
   if(new Set(fn.parameters.map(p=>p.name.text)).size!==fn.parameters.length)stop()
   return source.map((entry,index)=>{
    const inner=new Map(scope)
    inner.set(fn.parameters[0].name.text,entry)
    if(fn.parameters.length===2)inner.set(fn.parameters[1].name.text,index)
    return read(fn.body,inner,depth+1)
   })
  }
  if(ts.isCallExpression(n)&&scope===local&&ts.isIdentifier(n.expression)&&!local.has(n.expression.text)){
   const f=factories.get(n.expression.text)
   if(!f?.body||f.modifiers?.length||f.asteriskToken||f.parameters.length<n.arguments.length)stop()
   const inner=new Map()
   for(const [i,p] of f.parameters.entries()){
    if(!ts.isIdentifier(p.name)||p.dotDotDotToken)stop()
    const v=n.arguments[i]?next(n.arguments[i]):undefined
    inner.set(p.name.text,v===undefined?read(p.initializer,inner,depth+1):v)
   }
   let body=f.body
   if(ts.isBlock(body)){
    if(body.statements.length!==1||!ts.isReturnStatement(body.statements[0]))stop()
    body=body.statements[0].expression
   }
   return read(body,inner,depth+1)
  }
  return literal(n)
 }
 for(const s of block.statements){
  if(s===statement)break
  if(!ts.isVariableStatement(s)||!(s.declarationList.flags&ts.NodeFlags.Const))stop()
  for(const d of s.declarationList.declarations){
   if(!ts.isIdentifier(d.name)||d.name.text===call.expression.getText())stop()
   local.set(d.name.text,read(d.initializer,local))
  }
 }
 const args=call.arguments.map(x=>read(x,local)),value=read(expected,local)
 const seen=new Set()
 function check(x,d=0){
  if(--budget<0||d>14)stop()
  if(x&&typeof x==='object'){
   if(seen.has(x))stop()
   seen.add(x)
   for(const v of Object.values(x))check(v,d+1)
  }
 }
 check(args)
 seen.clear()
 check(value)
 return [args,value]
}
