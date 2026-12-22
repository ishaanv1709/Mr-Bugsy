import ts from 'typescript'
import {posix} from 'node:path'
import {createHash} from 'node:crypto'

// Only boolean values declared by the test. Never run a mock factory or hooks.
function bool(n){
 if(n?.kind===ts.SyntaxKind.TrueKeyword)return true
 if(n?.kind===ts.SyntaxKind.FalseKeyword)return false
}
function getAssignment(s){
 const e=ts.isExpressionStatement(s)&&s.expression
 if(e&&ts.isBinaryExpression(e)&&e.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isIdentifier(e.left))return [e.left.text,bool(e.right)]
}
function resolveValue(node,key){
 const blocks=[]
 for(let p=node;p;p=p.parent)if(ts.isBlock(p)||ts.isSourceFile(p))blocks.unshift(p)
 let value
 for(const scope of blocks){
  for(const s of scope.statements){
   if(getAssignment(s)?.[0]===key)return
   if(ts.isVariableStatement(s)){
    for(const d of s.declarationList.declarations)if(!ts.isSourceFile(scope)&&d.name.getText()===key)return
   }
   if(!ts.isExpressionStatement(s)||!ts.isCallExpression(s.expression))continue
   const name=s.expression.expression.getText()
   if(!['beforeEach','beforeAll'].includes(name))continue
   const fn=s.expression.arguments[0]
   if(!fn||!ts.isArrowFunction(fn)||!ts.isBlock(fn.body)||fn.modifiers?.length)return
   for(const statement of fn.body.statements){
    const pair=getAssignment(statement)
    if(!pair)return
    if(pair[0]===key)value=pair[1]
   }
  }
 }
 return value
}
export function testFlags(tree,ast){
 const specs=[]
 for(const s of tree.statements){
  if(!ts.isExpressionStatement(s)||!ts.isCallExpression(s.expression))continue
  const call=s.expression
  if(!['vi.mock','jest.mock'].includes(call.expression.getText()))continue
  const [name,fn]=call.arguments
  if(!name||!ts.isStringLiteral(name)||!name.text.startsWith('.')||!fn||!ts.isArrowFunction(fn)||fn.parameters.length||fn.modifiers?.length)continue
  const body=ts.isParenthesizedExpression(fn.body)?fn.body.expression:fn.body
  if(!ts.isObjectLiteralExpression(body)||body.properties.length!==1)continue
  const prop=body.properties[0]
  if(!ts.isGetAccessorDeclaration(prop)||!prop.body||prop.body.statements.length!==1||!ts.isIdentifier(prop.name))continue
  const ret=prop.body.statements[0]
  if(!ts.isReturnStatement(ret)||!ret.expression||!ts.isIdentifier(ret.expression))continue
  specs.push({spec:name.text,field:prop.name.text,key:ret.expression.text})
 }
 return (candidate,node)=>{
  if(!specs.length||posix.dirname(tree.fileName)!==posix.dirname(candidate.path))return candidate
  const flags=[]
  for(const {spec,field,key} of specs){
   const target=ast(candidate.path)
   if(!target?.statements.some(x=>ts.isImportDeclaration(x)&&x.moduleSpecifier.text===spec&&
    x.importClause?.namedBindings?.elements?.some(e=>(e.propertyName??e.name).text===field)))continue
   const value=resolveValue(node,key)
   if(typeof value==='boolean')flags.push({spec,field,value})
  }
  if(!flags.length)return candidate
  return {...candidate,flags,withoutFlags:candidate.id,id:createHash('sha256').update(JSON.stringify([candidate.id,flags])).digest('hex').slice(0,16)}
 }
}
