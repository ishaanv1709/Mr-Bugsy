// Reproduce straight-line, synchronous configuration in the assertion's own test.
// Never evaluate test callbacks, hooks, external providers or arbitrary statements.
export function testContext(ts,node,ref,refs,read){
 let statement=node
 while(statement&&!ts.isStatement(statement))statement=statement.parent
 const inner=statement?.parent
 const outer=inner?.parent
 const block=outer&&ts.isTryStatement(outer)&&outer.tryBlock===inner?outer.parent:inner
 if(block!==inner)statement=outer
 if(!block||!ts.isBlock(block)||!ts.isFunctionLike(block.parent))return {}
 const owner=block.parent.parent
 if(!ts.isCallExpression(owner)||!['it','test'].includes(owner.expression.getText()))return {}
 const imported=new Map()
 for(const n of node.getSourceFile().statements){
  if(!ts.isImportDeclaration(n)||n.importClause?.isTypeOnly)continue
  const bindings=n.importClause?.namedBindings
  if(!bindings||!ts.isNamedImports(bindings))continue
  for(const v of bindings.elements)if(!v.isTypeOnly)imported.set(v.name.text,{spec:n.moduleSpecifier.text,symbol:(v.propertyName??v.name).text})
 }
 const setup=[],storage=[]
 let caveat
 for(const prev of block.statements){
  if(prev===statement)break
  const text=prev.getText()
  if(/\b(?:vi|jest)\.stubGlobal\(/.test(text))return {caveat:"requires global fixture"}
  if(/\b(?:await|mockImplementation|mockReturnValue|spyOn|useFakeTimers|setSystemTime)\b/.test(text))caveat='requires asynchronous setup or a mock'
  if(ts.isExpressionStatement(prev)&&ts.isBinaryExpression(prev.expression)&&prev.expression.operatorToken.kind===ts.SyntaxKind.EqualsToken)caveat='requires prior state mutation'
  if(!ts.isExpressionStatement(prev)||!ts.isCallExpression(prev.expression))continue
  const call=prev.expression
  const key=call.expression.getText()
  if(key==='localStorage.setItem'){
   try{
    const pair=call.arguments.map(read)
    if(setup.length||storage.length>=8||pair.length!==2||!pair.every(v=>typeof v==='string'&&v.length<=1024))throw Error()
    storage.push(pair)
   }catch{caveat='requires storage setup'}
   continue
  }
  const target=refs.get(key)?.path===ref.path?refs.get(key):imported.get(key)
  if(target&&refs.get(key)?.path===ref.path&&/^(remember|store|mark)[A-Z]/.test(target.symbol)){
   if(prev.expression.arguments.length>8||setup.length>=6){caveat='requires prior state mutation';continue}
   try{setup.push({symbol:target.symbol,args:call.arguments.map(read)})}catch{caveat='requires prior state mutation'}
   continue
  }
  if(!target||!/^(?:set[A-Z]|configure|reset[A-Z]|initialize)/.test(target.symbol))continue
  try{
   if(setup.length>=6||call.arguments.length>8)throw Error()
   setup.push({symbol:target.symbol,...(target.spec?{spec:target.spec,from:node.getSourceFile().fileName}:{}),args:call.arguments.map(read)})
  }catch{caveat='unsupported configuration arguments'}
 }
 return {setup,caveat,...(storage.length?{storage}:{})}
}
