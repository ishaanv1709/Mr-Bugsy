import ts from 'typescript'

// A callback parameter can shadow a top-level import. Only accept a fresh
// reimport of that same module after a supported feature was removed.
export function featureContext(node,ref,refs){
 const subject=node.expression.expression?.arguments?.[0]
 if(!subject||!ts.isCallExpression(subject)||!ts.isIdentifier(subject.expression))return {}
 const name=subject.expression.text
 for(let fn=node.parent;fn;fn=fn.parent){
  if(!ts.isFunctionLike(fn))continue
  for(const p of fn.parameters){
   if(ts.isIdentifier(p.name)&&p.name.text===name)return null
   if(!ts.isObjectBindingPattern(p.name))continue
   const binding=p.name.elements.find(b=>b.name.getText()===name)
   if(!binding)continue
   const caller=fn.parent
   if(binding.initializer||binding.dotDotDotToken||(binding.propertyName??binding.name).getText()!==ref.symbol||
    !ts.isCallExpression(caller)||caller.arguments.length!==1||!ts.isIdentifier(caller.expression))return null
   for(let scope=caller.parent;scope;scope=scope.parent){
    if(!ts.isBlock(scope)&&!ts.isSourceFile(scope))continue
    const helper=scope.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===caller.expression.text)
    if(!helper?.body||helper.parameters.length!==1)continue
    const aliases=new Set(['Intl'])
    let removed
    for(const stmt of helper.body.statements){
     if(ts.isVariableStatement(stmt)&&(stmt.declarationList.flags&ts.NodeFlags.Const)){
      for(const d of stmt.declarationList.declarations){
       const init=d.initializer
       if(!init||!ts.isIdentifier(d.name))return null
       if((ts.isAsExpression(init)?init.expression:init).getText()==='Intl')aliases.add(d.name.text)
       else if(!ts.isPropertyAccessExpression(init)||!aliases.has(init.expression.getText()))return null
      }
     }else if(ts.isExpressionStatement(stmt)){
      const e=stmt.expression
      if(ts.isDeleteExpression(e)&&ts.isPropertyAccessExpression(e.expression)&&aliases.has(e.expression.expression.getText())){
       if(removed||!['Segmenter','NumberFormat','DateTimeFormat'].includes(e.expression.name.text))return null
       removed=e.expression.name.text
      }else if(!/^(?:vi|jest)\.resetModules\(\)$|^expect\(['"]\w+['"] in Intl\)\.toBe\(false\)$/.test(e.getText()))return null
     }else if(ts.isTryStatement(stmt)&&removed&&stmt.tryBlock.statements.length===1){
      const ret=stmt.tryBlock.statements[0]
      const call=ts.isReturnStatement(ret)&&ret.expression
      if(!call||!ts.isCallExpression(call)||call.expression.getText()!==helper.parameters[0].name.getText()||call.arguments.length!==1)return null
      const arg=call.arguments[0]
      if(!ts.isAwaitExpression(arg)||!ts.isCallExpression(arg.expression)||arg.expression.expression.kind!==ts.SyntaxKind.ImportKeyword)return null
      const spec=arg.expression.arguments[0]
      if(!spec||!ts.isStringLiteral(spec)||refs.get(name)!==ref)return null
      const same=node.getSourceFile().statements.some(s=>ts.isImportDeclaration(s)&&s.moduleSpecifier.text===spec.text&&
       s.importClause?.namedBindings?.elements?.some(e=>e.name.text===name))
      return same?{absentIntl:removed}:null
     }else return null
    }
    return null
   }
   return null
  }
 }
 return {}
}
