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
 const setup=[]
 let caveat
 for(const prev of block.statements){
  if(prev===statement)break
  const text=prev.getText()
  if(/\b(?:vi|jest)\.stubGlobal\(/.test(text))return {caveat:"requires global fixture"}
  if(/\b(?:await|mockImplementation|mockReturnValue|spyOn|useFakeTimers|setSystemTime)\b/.test(text))caveat='requires asynchronous setup or a mock'
  if(!ts.isExpressionStatement(prev)||!ts.isCallExpression(prev.expression))continue
  const call=prev.expression
  const key=call.expression.getText()
  const target=refs.get(key)?.path===ref.path?refs.get(key):imported.get(key)
  if(!target||!/^(?:set[A-Z]|configure|reset[A-Z]|initialize)/.test(target.symbol))continue
  try{
   if(setup.length>=6||call.arguments.length>8)throw Error()
   setup.push({symbol:target.symbol,...(target.spec?{spec:target.spec,from:node.getSourceFile().fileName}:{}),args:call.arguments.map(read)})
  }catch{caveat='unsupported configuration arguments'}
 }
 return {setup,caveat}
}
