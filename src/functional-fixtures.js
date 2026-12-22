import ts from 'typescript'

// Recover only literal, top-level named factories whose return depends on one
// argument. Build new guest expressions from literals. Never execute test setup.
const cache=new WeakMap()
function parse(file){
 const out=[]
 if(!file||!/(jest|vi)\.mock\s*\(/.test(file.content))return out
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return out
 for(const s of tree.statements){
  if(!ts.isExpressionStatement(s)||!ts.isCallExpression(s.expression))continue
  const call=s.expression,method=call.expression.getText()
  if(!['jest.mock','vi.mock'].includes(method)||call.arguments.length!==2)continue
  const [name,factory]=call.arguments
  if(!ts.isStringLiteral(name)||!ts.isArrowFunction(factory)||factory.parameters.length||factory.modifiers)continue
  const obj=ts.skipParentheses(factory.body)
  if(!ts.isObjectLiteralExpression(obj)||!obj.properties.length)continue
  const fields=[]
  for(const prop of obj.properties){
   if(!ts.isPropertyAssignment(prop)||!ts.isIdentifier(prop.name)||prop.name.text==='__proto__')break
   const expr=prop.initializer
   if(!ts.isCallExpression(expr)||expr.expression.getText()!==method.split('.')[0]+'.fn'||expr.arguments.length!==1)break
   const [fn]=expr.arguments
   if(!ts.isArrowFunction(fn)||fn.modifiers||fn.parameters.length!==1)break
   const [arg]=fn.parameters
   if(!ts.isIdentifier(arg.name)||arg.initializer||arg.dotDotDotToken)break
   const body=fn.body
   if(!ts.isTemplateExpression(body)||body.templateSpans.length!==1)break
   const [span]=body.templateSpans
   if(!ts.isIdentifier(span.expression)||span.expression.text!==arg.name.text)break
   fields.push([prop.name.text,body.head.text,span.literal.text])
  }
  if(fields.length===obj.properties.length&&new Set(fields.map(x=>x[0])).size===fields.length)out.push([name.text,fields])
 }
 return out
}
export function namedFixtures(test,source){
 if(!test||!source)return []
 if(!cache.has(test))cache.set(test,parse(test))
 const entries=cache.get(test)
 if(!entries.length)return []
 if(/\b(?:mockImplementation\w*|mockReturnValue\w*|mockResolvedValue\w*|mockReset|resetAllMocks|restoreAllMocks|unmock|doMock)\s*\(/.test(test.content))return []
 const imports=ts.createSourceFile(source.path,source.content,ts.ScriptTarget.Latest,true).statements.filter(ts.isImportDeclaration).map(s=>s.moduleSpecifier.text)
 return entries.filter(([name])=>!name.startsWith('.')&&imports.includes(name)&&entries.filter(([n])=>n===name).length===1)
}
