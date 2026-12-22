import ts from 'typescript'
import {posix} from 'node:path'
const parsed=new WeakMap()
function tree(f){
 if(!parsed.has(f))parsed.set(f,ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true))
 return parsed.get(f)
}
function unwrap(n){
 while(n&&(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)))n=n.expression
 return n
}
function record(n){
 if(!ts.isObjectLiteralExpression(n)||n.properties.length>20)throw Error()
 const pairs=[]
 for(const p of n.properties){
  if(!ts.isPropertyAssignment(p)||!ts.isIdentifier(p.name)||Object.hasOwn(Object.prototype,p.name.text))throw Error()
  const v=p.initializer
  if(ts.isStringLiteralLike(v))pairs.push([p.name.text,v.text])
  else if(ts.isArrayLiteralExpression(v)&&v.elements.length<=30&&v.elements.every(ts.isStringLiteralLike))pairs.push([p.name.text,v.elements.map(s=>s.text)])
  else throw Error()
 }
 return Object.fromEntries(pairs)
}
function imported(tree,name){
 for(const x of tree.statements)if(ts.isImportDeclaration(x)&&!x.importClause?.isTypeOnly&&x.importClause?.namedBindings?.elements?.some(e=>!e.isTypeOnly&&!e.propertyName&&e.name.text===name))return x.moduleSpecifier.text
}
function projected(call,test,files){
 if(!ts.isCallExpression(call)||!ts.isIdentifier(call.expression)||call.arguments.length!==1)throw Error()
 const name=call.expression.text,spec=imported(tree(test),name)
 if(!spec?.startsWith('.'))throw Error()
 const path=posix.join(posix.dirname(test.path),spec)
 const candidates=['','.ts','.js','.tsx','.jsx'].map(ext=>files.get(path+ext)).filter(Boolean)
 if(candidates.length!==1)throw Error()
 const source=tree(candidates[0])
 if(source.parseDiagnostics.length)throw Error()
 for(const st of source.statements){
  if(!ts.isVariableStatement(st)||!(st.declarationList.flags&ts.NodeFlags.Const)||!st.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))continue
  for(const decl of st.declarationList.declarations){
   const fn=decl.initializer
   if(decl.name.getText()!==name||!fn||!ts.isArrowFunction(fn)||fn.modifiers?.length||fn.parameters.length!==1||!ts.isIdentifier(fn.parameters[0].name))continue
   const body=unwrap(fn.body)
   if(!ts.isObjectLiteralExpression(body))continue
   const last=body.properties.at(-1)
   if(!last||!ts.isSpreadAssignment(last)||last.expression.getText()!==fn.parameters[0].name.text)continue
   // Only explicitly overridden properties can be read. Earlier defaults,
   // callbacks and enumeration are unavailable inside the guest.
   return record(call.arguments[0])
  }
 }
 throw Error()
}
export function registryFixtures(test,source,site,files){
 if(!test||!source||!test.content.includes('beforeEach')||!test.content.includes('.push(')||!/(jest|vi)\.mock\(/.test(test.content))return []
 const root=tree(test),line=Number(site.split(':').at(-1))
 const out=[]
 for(const st of root.statements){
  if(!ts.isExpressionStatement(st)||!ts.isCallExpression(st.expression))continue
  const mock=st.expression,[spec,fn]=mock.arguments
  if(!['jest.mock','vi.mock'].includes(mock.expression.getText())||!spec||!ts.isStringLiteral(spec)||!fn||!ts.isArrowFunction(fn)||fn.parameters.length||fn.modifiers?.length)continue
  const obj=unwrap(fn.body)
  if(!ts.isObjectLiteralExpression(obj)||obj.properties.length!==1)continue
  const field=obj.properties[0]
  if(!ts.isPropertyAssignment(field)||!ts.isIdentifier(field.name)||!ts.isArrayLiteralExpression(field.initializer)||field.initializer.elements.length)continue
  const key=field.name.text
  if(imported(root,key)!==spec.text||imported(tree(source),key)!==spec.text)continue
  if(spec.text.startsWith('.')&&posix.dirname(test.path)!==posix.dirname(source.path))continue
  function visit(n){
   if(ts.isBlock(n)&&root.getLineAndCharacterOfPosition(n.getStart()).line<line&&root.getLineAndCharacterOfPosition(n.end).line+1>=line){
    const hooks=n.statements.filter(x=>ts.isExpressionStatement(x)&&ts.isCallExpression(x.expression)&&x.expression.expression.getText()==='beforeEach')
    const body=hooks[0]?.expression.arguments[0]?.body
    if(hooks.length===1&&body&&ts.isBlock(body)&&body.statements.length===2){
     const [reset,push]=body.statements.map(x=>x.expression)
     if(reset&&ts.isBinaryExpression(reset)&&reset.operatorToken.kind===ts.SyntaxKind.EqualsToken&&reset.right.getText()==='0'&&ts.isPropertyAccessExpression(reset.left)&&reset.left.name.text==='length'&&unwrap(reset.left.expression).getText()===key&&push&&ts.isCallExpression(push)&&ts.isPropertyAccessExpression(push.expression)&&push.expression.name.text==='push'&&unwrap(push.expression.expression).getText()===key&&push.arguments.length===1&&ts.isSpreadElement(push.arguments[0])){
      const list=push.arguments[0].expression.getText()
      const vars=n.statements.filter(x=>ts.isVariableStatement(x)&&(x.declarationList.flags&ts.NodeFlags.Const)).flatMap(x=>[...x.declarationList.declarations])
      const value=vars.find(d=>d.name.getText()===list)?.initializer
      try{
       if(!value||!ts.isArrayLiteralExpression(value)||value.elements.length>32)throw Error()
       out.push([spec.text,[],{key,items:value.elements.map(c=>projected(c,test,files))}])
      }catch{out.push([spec.text,[],{key,unavailable:true}])}
     }
    }
   }
   ts.forEachChild(n,visit)
  }
  visit(root)
 }
 return out
}
