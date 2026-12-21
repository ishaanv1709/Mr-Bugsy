import ts from 'typescript'

// Inference only proposes calls. An explicit trusted fixture run supplies fake dependencies.
export function infer(fn){
 const params=fn.parameters
 if(params.some(p=>p.initializer||p.dotDotDotToken||!ts.isIdentifier(p.name))||!fn.body)return
 const names=params.map(p=>p.name.text)
 const role=x=>/^(db|prisma|client|orm)$/i.test(x)?'db':/^(session|auth|viewer|user|actor)$/i.test(x)?'actor':/^(\w+Id|id)$/i.test(x)?'id':null
 const roles=names.map(role)
 if(names.length===3&&roles.every(Boolean)&&new Set(roles).size===3&&ts.isBlock(fn.body)){
  let expr=fn.body.statements.at(-1)?.expression
  if(!ts.isReturnStatement(fn.body.statements.at(-1)??fn)||!expr)return
  if(ts.isAwaitExpression(expr))expr=expr.expression
  if(!ts.isCallExpression(expr))return
  const parts=expr.expression.getText().split('.')
  if(parts.length!==3||parts[0]!==names[roles.indexOf('db')]||!/^\w+$/.test(parts[1])||!['findFirst','findUnique'].includes(parts[2]))return
  if(!expr.arguments[0]||!ts.isObjectLiteralExpression(expr.arguments[0]))return
  const fields=expr.arguments[0].properties
  if(fields.length!==1||fields[0].name?.getText()!=='where'||!fields[0].initializer||!ts.isObjectLiteralExpression(fields[0].initializer))return
  const filter=fields[0].initializer.properties
  if(!filter.some(p=>p.name?.getText()==='id'&&(p.initializer??p.name).getText()===names[roles.indexOf('id')]))return
  if(!filter.every(p=>p.name&&/^(id|ownerId|userId|customerId|accountId|tenantId)$/.test(p.name.getText())))return
  return ['record-ownership',{style:'fixture-read',roles,model:parts[1],operation:parts[2],outputs:['visible'],partial:true}]
 }
 if(names.length!==2||!ts.isIdentifier(params[0].name))return
 const keys=names.map(x=>/^(qty|quantity|units|itemCount)$/i.test(x)?'quantity':/^(unitPrice|price|unit|catalog|amount|rate)Cents$/i.test(x)?'catalogCents':null)
 if(keys.includes(null)||new Set(keys).size!==2)return
 let expr=fn.body
 if(ts.isBlock(expr)){
  if(expr.statements.length!==1||!ts.isReturnStatement(expr.statements[0]))return
  expr=expr.statements[0].expression
 }
 while(expr&&ts.isParenthesizedExpression(expr))expr=expr.expression
 if(expr&&ts.isBinaryExpression(expr)&&expr.operatorToken.kind===ts.SyntaxKind.AsteriskToken&&[expr.left,expr.right].every(n=>ts.isIdentifier(n)&&names.includes(n.text))&&expr.left.text!==expr.right.text)
  return ['price-integrity',{style:'args',keys}]
}

// Structural adapter for private TSX line calculators. Only a proven two-operand
// multiplication is lowered, never import the application or its dependencies.
export function lineModel(fn){
 if(!fn?.body||fn.parameters?.length!==2||fn.parameters.some(p=>!ts.isIdentifier(p.name)||p.initializer||p.dotDotDotToken))return
 const params=fn.parameters.map(p=>p.name.text)
 const unit=params.find(n=>/^(price|unitPrice|itemPrice|unitAmount|unitCost)$/i.test(n))
 const qty=params.find(n=>/^(quantity|qty|units|itemCount)$/i.test(n))
 if(!unit||!qty)return
 let e=fn.body
 if(ts.isBlock(e)){
  if(e.statements.length!==1||!ts.isReturnStatement(e.statements[0]))return
  e=e.statements[0].expression
 }
 if(!e)return
 const unwrap=n=>{while(ts.isParenthesizedExpression(n))n=n.expression;return n}
 e=unwrap(e)
 let stringResult=false
 if(ts.isCallExpression(e)&&e.arguments.length===0&&ts.isPropertyAccessExpression(e.expression)&&e.expression.name.text==='toString'){
  e=unwrap(e.expression.expression)
  stringResult=true
 }
 if(!ts.isBinaryExpression(e)||e.operatorToken.kind!==ts.SyntaxKind.AsteriskToken)return
 const sides=[unwrap(e.left),unwrap(e.right)]
 const price=sides.find(n=>ts.isCallExpression(n)&&n.expression.getText()==='Number'&&n.arguments.length===1&&n.arguments[0].getText()===unit)
 if(!price||!sides.some(n=>ts.isIdentifier(n)&&n.text===qty))return
 return {style:'decimal-line',parameters:params,stringResult,unit,qty,scope:'Modeled arithmetic in major units only. Price origin and checkout are untested.'}
}
