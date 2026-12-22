import ts from 'typescript'
import {posix} from 'node:path'

// Read explicit constants only. A dynamic read of an unspecified field must
// invalidate an observation, even if the application catches the exception.
const factory = "function __known(x){return new Proxy(x,{get(t,k){if(!Object.hasOwn(t,k))return unavailable();return typeof t[k]==='object'&&t[k]!==null?__known(t[k]):t[k]}})};"
function object(n){
 if(!n||!ts.isObjectLiteralExpression(n))return
 const result=Object.create(null)
 for(const p of n.properties){
  if(ts.isSpreadAssignment(p))continue
  if(!ts.isPropertyAssignment(p)||!ts.isIdentifier(p.name)||p.name.text==='__proto__')return
  const v=p.initializer
  if(ts.isStringLiteral(v))result[p.name.text]=v.text
  else if(v.kind===ts.SyntaxKind.TrueKeyword||v.kind===ts.SyntaxKind.FalseKeyword)result[p.name.text]=v.kind===ts.SyntaxKind.TrueKeyword
  else return
 }
 return result
}
const callback=call=>call.arguments.find(ts.isArrowFunction)?.body
export function setupFor(file,site,path){
 if(!file||!/(ENV\b|addFilter|spyOn|defineProperty\(window|\.hoisted\(|body\.classList)/.test(file.content))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 const line=Number(site.split(':').at(-1))-1
 const lineno=pos=>tree.getLineAndCharacterOfPosition(pos).line
 const assignments=new Map(),classes=new Map()
 const spies=new Map()
 let locale,timeString,location,env,local,block=tree
 const steps=[],hooks=[],constants=new Map()
 while(block?.statements){
  for(const st of block.statements)if(ts.isVariableStatement(st)&&st.declarationList.flags&ts.NodeFlags.Const){
   for(const d of st.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.initializer&&ts.isStringLiteral(d.initializer))constants.set(d.name.text,d.initializer.text)
  }
  const calls=block.statements.filter(ts.isExpressionStatement).map(x=>x.expression).filter(ts.isCallExpression)
  for(const hook of calls.filter(x=>['beforeAll','beforeEach'].includes(x.expression.getText())))steps.push(...(callback(hook)?.statements??[]))
  const active=calls.filter(x=>['it','test','describe'].includes(x.expression.getText())&&lineno(x.getStart())<=line&&line<=lineno(x.end))
  if(active.length!==1)return
  block=callback(active[0])
  if(active[0].expression.getText()!=='describe'){local=block;break}
 }
 if(!local?.statements)return
 steps.push(...local.statements.filter(s=>lineno(s.end)<line))
 for(const s of steps){
  if(!ts.isExpressionStatement(s))continue
  const e=s.expression
  if(ts.isBinaryExpression(e)&&e.operatorToken.kind===ts.SyntaxKind.EqualsToken){
   const k=e.left.getText()
   if(ts.isIdentifier(e.left)&&ts.isCallExpression(e.right)&&/^(?:jest|vi)\.spyOn$/.test(e.right.expression.getText())){
    const [obj,key,mode]=e.right.arguments
    if(obj&&key&&ts.isStringLiteral(key)){
     if(['window.navigator','global.navigator','navigator'].includes(obj.getText())&&key.text==='language'&&mode&&ts.isStringLiteral(mode)&&mode.text==='get')spies.set(k,'locale')
     if(obj.getText()==='Date.prototype'&&key.text==='toLocaleTimeString')spies.set(k,'time')
    }
   }
   if(k==='window.ENV'||k==='ENV')env=object(e.right)
   else if(k==='ENV.FEATURES')env={FEATURES:object(e.right)}
   else if(ts.isStringLiteral(e.right))assignments.set(k,e.right.text)
   else assignments.delete(k)
  }
  if(!ts.isCallExpression(e))continue
  const [a,b,c]=e.arguments
  if(e.expression.getText()==='addFilter'&&e.arguments.length===3&&tree.statements.some(x=>ts.isImportDeclaration(x)&&x.moduleSpecifier.text==='@wordpress/hooks'&&x.importClause?.namedBindings?.elements?.some(y=>!y.propertyName&&y.name.text==='addFilter'))){
   const name=ts.isStringLiteral(a)?a.text:ts.isIdentifier(a)?constants.get(a.text):undefined
   if(!name||!ts.isStringLiteral(b)||!ts.isArrowFunction(c)||c.modifiers||c.parameters.length>1||ts.isBlock(c.body))return {unsupported:true}
   const arg=c.parameters[0]?.name.getText()
   const body=c.body
   let action
   if(body.getText()==='undefined')action='()=>undefined'
   if(arg&&ts.isArrayLiteralExpression(body)&&body.elements.length===2&&ts.isSpreadElement(body.elements[0])&&body.elements[0].expression.getText()===arg&&ts.isStringLiteral(body.elements[1]))action='list=>[...list,'+JSON.stringify(body.elements[1].text)+']'
   if(arg&&ts.isCallExpression(body)&&body.expression.getText()===arg+'.filter'&&body.arguments.length===1){
    const fn=body.arguments[0]
    if(ts.isArrowFunction(fn)&&!fn.modifiers&&fn.parameters.length===1&&ts.isBinaryExpression(fn.body)&&fn.body.left.getText()===fn.parameters[0].name.getText()&&fn.body.operatorToken.kind===ts.SyntaxKind.ExclamationEqualsEqualsToken&&ts.isStringLiteral(fn.body.right)){
     action='list=>list.filter(value=>value!=='+JSON.stringify(fn.body.right.text)+')'
    }
   }
   if(!action)return {unsupported:true}
   hooks.push([name,b.text,action])
  }
  if(ts.isPropertyAccessExpression(e.expression)&&e.expression.name.text==='mockReturnValue'&&a&&ts.isStringLiteral(a)){
   const kind=spies.get(e.expression.expression.getText())
   if(kind==='locale'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(a.text))locale=a.text
   if(kind==='time'&&/^[0-9: AMPMapm]{3,20}$/.test(a.text))timeString=a.text
  }
  if(e.expression.getText()==='Object.defineProperty'&&a?.getText()==='window'&&b&&ts.isStringLiteral(b)&&b.text==='location'&&c&&ts.isObjectLiteralExpression(c)){
   location=object(c.properties.find(p=>p.name?.getText()==='value')?.initializer)
  }
  if(a&&ts.isStringLiteral(a)&&e.arguments.length===1&&/^document\.body\.classList\.(add|remove)$/.test(e.expression.getText()))classes.set('body.'+a.text,e.expression.getText().endsWith('.add'))
 }
 const flags=[]
 if(posix.dirname(file.path)===posix.dirname(path)){
  for(const s of tree.statements){
   if(!ts.isExpressionStatement(s)||!ts.isCallExpression(s.expression)||s.expression.expression.getText()!=='vi.mock')continue
   const [spec,fn]=s.expression.arguments
   if(!spec||!ts.isStringLiteral(spec)||!spec.text.startsWith('.')||!fn||!ts.isArrowFunction(fn)||!ts.isParenthesizedExpression(fn.body))continue
   const body=fn.body.expression
   if(!ts.isObjectLiteralExpression(body)||body.properties.length!==1)continue
   const prop=body.properties[0]
   if(!ts.isGetAccessorDeclaration(prop)||!prop.body||prop.body.statements.length!==1)continue
   const ret=prop.body.statements[0]
   if(!ts.isReturnStatement(ret)||!ret.expression||!ts.isPropertyAccessExpression(ret.expression))continue
   const key=ret.expression.getText()
   if(assignments.has(key))flags.push({spec:spec.text,field:prop.name.getText(),value:assignments.get(key)})
  }
 }
 let code=timeString?'Date.prototype.toLocaleTimeString=()=>'+JSON.stringify(timeString)+';':''
 if(env&&Object.keys(env).length)code+='const ENV=__known('+JSON.stringify(env)+');'
 if(location)code+='const window=__known({location:'+JSON.stringify(location)+'});'
 if(classes.size)code+='const document={querySelector(k){const m='+JSON.stringify(Object.fromEntries(classes))+';return Object.hasOwn(m,k)?(m[k]?__known({}):null):unavailable()}};'
 if(code||flags.length||locale||hooks.length)return {hooks,locale,code:code?factory+code:'',flags,browser:!!location||classes.size>0}
}
