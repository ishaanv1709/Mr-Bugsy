import ts from 'typescript'
import {createHash} from 'node:crypto'

// A standalone check can install a view model, call a helper, then assert
// both its return value and the rows delivered to a local callback.
export function mountedExample(node,refs,literal){
 const stmt=node.parent
 if(!ts.isExpressionStatement(stmt)||!ts.isSourceFile(stmt.parent))return
 const tree=stmt.parent,statements=tree.statements
 const index=statements.indexOf(stmt)
 const op=node.expression.getText()
 if(!['assert.equal','assert.strictEqual','assert.deepEqual','assert.deepStrictEqual'].includes(op))return
 try{
  const value=node.arguments[0],expected=literal(node.arguments[1])
  if(expected!==null&&typeof expected==='object'&&!op.includes('deep'))return
  const direct=ts.isCallExpression(value)
  let call=value,prev=index-1
  if(!direct){
   if(!ts.isIdentifier(value)||prev<0||!ts.isExpressionStatement(statements[prev]))return
   call=statements[prev--].expression
   if(!ts.isCallExpression(call))return
   if(call.expression.getText().startsWith('assert.'))call=call.arguments[0]
  }
  if(!call||!ts.isCallExpression(call)||!ts.isIdentifier(call.expression))return
  const ref=refs.get(call.expression.text)
  if(!ref||prev<0||!ts.isExpressionStatement(statements[prev]))return
  const setup=statements[prev].expression
  if(!ts.isCallExpression(setup)||!ts.isIdentifier(setup.expression))return
  const fn=statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===setup.expression.text)
  if(!fn?.body||fn.asteriskToken||fn.modifiers?.length||fn.parameters.length!==1||!ts.isIdentifier(fn.parameters[0].name)||setup.arguments.length!==1)return
  const [reset,install]=fn.body.statements
  if(fn.body.statements.length!==2||![reset,install].every(n=>ts.isExpressionStatement(n)&&ts.isBinaryExpression(n.expression)&&n.expression.operatorToken.kind===ts.SyntaxKind.EqualsToken))return
  const dest=reset.expression.left,holder=install.expression.left,model=install.expression.right
  if(dest.text==='fn'||dest.text==='result'||fn.name.text==='fn'||fn.name.text==='result'||!ts.isIdentifier(dest)||!ts.isArrayLiteralExpression(reset.expression.right)||reset.expression.right.elements.length||!ts.isPropertyAccessExpression(holder)||holder.name.text!=='value'||!ts.isIdentifier(holder.expression))return
  if(!direct&&value.text!==dest.text)return
  if(!statements.slice(0,prev).some(n=>ts.isVariableStatement(n)&&n.declarationList.flags&ts.NodeFlags.Let&&n.declarationList.declarations.some(d=>d.name.getText()===dest.text&&d.initializer&&ts.isArrayLiteralExpression(d.initializer))))return
  const local=holder.expression.text,field=refs.get(local)
  if(!field||field.path!==ref.path||!ts.isObjectLiteralExpression(model)||model.properties.length!==2)return
  let reads=0,writes=0
  for(const p of model.properties){
   if(!ts.isPropertyAssignment(p)||!ts.isIdentifier(p.name)||!ts.isArrowFunction(p.initializer)||p.initializer.modifiers?.length)return
   const arrow=p.initializer
   const expr=ts.isParenthesizedExpression(arrow.body)?arrow.body.expression:arrow.body
   if(!arrow.parameters.length&&ts.isIdentifier(expr)&&expr.text===fn.parameters[0].name.text)reads++
   else if(arrow.parameters.length===1&&ts.isIdentifier(arrow.parameters[0].name)&&!arrow.parameters[0].initializer&&ts.isBinaryExpression(expr)&&expr.operatorToken.kind===ts.SyntaxKind.EqualsToken&&expr.left.getText()===dest.text&&expr.right.getText()===arrow.parameters[0].name.text)writes++
  }
  if(reads!==1||writes!==1||fn.getWidth()>1500||fn.parameters[0].initializer||fn.parameters[0].dotDotDotToken)return
  const arg=JSON.stringify(literal(setup.arguments[0])),args=JSON.stringify(call.arguments.map(literal))
  const src='function __run(fn){let '+dest.text+'=[];'+fn.getText()+';'+fn.name.text+'('+arg+');const result=fn(...'+args+');if(result?.then)throw Error();return '+(direct?'result':dest.text)+'}'
  const source=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText
  const bindings=[{local,symbol:field.symbol}]
  const id=createHash('sha256').update(JSON.stringify([ref,source,expected,bindings])).digest('hex').slice(0,16)
  return {...ref,id,args:[],expected,scenario:{source,bindings,matcher:op,fields:[]}}
 }catch{return}
}
