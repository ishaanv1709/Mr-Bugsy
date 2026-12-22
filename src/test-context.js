// Reproduce straight-line, synchronous configuration in the assertion's own test.
// Never evaluate test callbacks, hooks, external providers or arbitrary statements.
export function testContext(ts,node,ref,refs,read){
 let statement=node
 while(statement&&!ts.isStatement(statement))statement=statement.parent
 const block=statement?.parent
 if(!block||!ts.isBlock(block)||!ts.isFunctionLike(block.parent))return {}
 const owner=block.parent.parent
 if(!ts.isCallExpression(owner)||!['it','test'].includes(owner.expression.getText()))return {}
 const setup=[]
 let caveat
 for(const prev of block.statements){
  if(prev===statement)break
  const text=prev.getText()
  if(/\b(?:await|mockImplementation|mockReturnValue|spyOn|useFakeTimers|setSystemTime)\b/.test(text))caveat='requires asynchronous setup or a mock'
  if(!ts.isExpressionStatement(prev)||!ts.isCallExpression(prev.expression))continue
  const call=prev.expression
  const target=refs.get(call.expression.getText())
  if(target?.path!==ref.path||!/^(?:set[A-Z]|configure|reset[A-Z]|initialize)/.test(target.symbol))continue
  try{
   if(setup.length>=6||call.arguments.length>8)throw Error()
   setup.push({symbol:target.symbol,args:call.arguments.map(read)})
  }catch{caveat='unsupported configuration arguments'}
 }
 return {setup,caveat}
}
