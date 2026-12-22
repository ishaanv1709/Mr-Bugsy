import ts from 'typescript'

// Interpret a local loader's return path. Never run the loader or test harness.
function wrapper(tree,name){
 if(!tree||tree.parseDiagnostics.length)return
 const matches=tree.statements.filter(s=>ts.isExpressionStatement(s)&&ts.isBinaryExpression(s.expression)&&s.expression.left.getText()==='exports.'+name)
 if(matches.length!==1)return
 const assignment=matches[0].expression,fn=assignment.right
 if(assignment.operatorToken.kind!==ts.SyntaxKind.EqualsToken||!ts.isFunctionExpression(fn)||fn.parameters.length!==1||fn.modifiers?.length||fn.asteriskToken)return
 const param=fn.parameters[0].name
 if(!ts.isIdentifier(param))return
 const excluded=new Set()
 for(const s of fn.body.statements.slice(0,-1)){
  if(!ts.isExpressionStatement(s)||!ts.isCallExpression(s.expression))return
  const call=s.expression,[a,b]=call.arguments
  if(!['assert.notEqual','assert.notStrictEqual'].includes(call.expression.getText())||a?.getText()!==param.text||!b||!ts.isStringLiteral(b)||call.arguments.slice(2).some(x=>!ts.isStringLiteralLike(x)))return
  excluded.add(b.text)
 }
 const ret=fn.body.statements.at(-1)
 if(!ret||!ts.isReturnStatement(ret)||!ret.expression||!ts.isCallExpression(ret.expression)||ret.expression.expression.getText()!=='require'||ret.expression.arguments.length!==1)return
 const arg=ret.expression.arguments[0]
 if(!ts.isTemplateExpression(arg)||arg.templateSpans.length!==1||arg.templateSpans[0].expression.getText()!==param.text||!arg.head.text.startsWith('.'))return
 return value=>excluded.has(value)?null:arg.head.text+value+arg.templateSpans[0].literal.text
}

export function commonImports(s,refs,namespaces,locate,ast){
 if(!s.text.includes('require('))return
 const helpers=new Map(),bindings=new Set()
 for(const stmt of s.statements){
  if(!ts.isVariableStatement(stmt))continue
  for(const d of stmt.declarationList.declarations){
   if(!(stmt.declarationList.flags&ts.NodeFlags.Const)){
    if(!ts.isIdentifier(d.name)||!/^[a-zA-Z_]\w*$/.test(d.name.text))continue
    const writes=s.text.match(new RegExp('\\b'+d.name.text+'\\s*=(?!=|>)','g'))
    if(writes?.length!==1)continue
   }
   const c=d.initializer
   if(!c||!ts.isCallExpression(c)||!ts.isIdentifier(c.expression)||c.arguments.length!==1||!ts.isStringLiteral(c.arguments[0]))continue
   const spec=c.arguments[0].text,loader=c.expression.text
   const helper=helpers.get(loader)
   if(loader!=='require'&&(!helper||!/^[\w-]+(?:\/[\w-]+)*$/.test(spec)))continue
   const path=helper?helper.build(spec):spec
   if(!path||(!path.startsWith('.')&&!path.includes('/')))continue
   const hits=locate(helper?.from??s.fileName,path)
   if(hits?.length!==1)continue
   const target=hits[0]
   if(ts.isIdentifier(d.name)){
    namespaces.set(d.name.text,target)
    bindings.add(d.name.text)
   }else if(ts.isObjectBindingPattern(d.name)){
    for(const el of d.name.elements){
     if(el.initializer||el.dotDotDotToken||!ts.isIdentifier(el.name)||el.propertyName&&!ts.isIdentifier(el.propertyName))continue
     const alias=el.name.text,symbol=el.propertyName?.text??alias
     const build=wrapper(ast(target),symbol)
     if(build)helpers.set(alias,{from:target,build})
     else {refs.set(alias,{path:target,symbol,commonCall:true});bindings.add(alias)}
    }
   }
  }
 }
 return bindings
}

export function shadowed(call,name){
 for(let n=call.parent;n&&!ts.isSourceFile(n);n=n.parent){
  if(ts.isFunctionLike(n)&&n.parameters.some(p=>p.name.getText()===name||!ts.isIdentifier(p.name)&&p.name.elements.some(e=>e.name?.getText()===name)))return true
  if(ts.isBlock(n)&&n.statements.some(s=>ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>d.name.getText()===name)))return true
 }
 return false
}

