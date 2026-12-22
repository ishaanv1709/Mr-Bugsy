import {createHash} from 'node:crypto'
import ts from 'typescript'
import {shadowed} from './common-imports.js'

// Recover a direct helper call, or one saved into a const before a Chai assertion.
// Only empty, parameterless function fixtures are represented as callable values.
function binding(id){
 for(let p=id.parent;p;p=p.parent){
  if(ts.isFunctionLike(p)&&p.parameters.some(x=>x.name.getText()===id.text))return
  if(!ts.isBlock(p)&&!ts.isSourceFile(p))continue
  for(const stmt of p.statements){
   if(ts.isFunctionDeclaration(stmt)&&stmt.name?.text===id.text)return stmt
   if(!ts.isVariableStatement(stmt))continue
   for(const d of stmt.declarationList.declarations){
    if(!ts.isIdentifier(d.name)||d.name.text!==id.text)continue
    if(d.end>=id.getStart()||!(stmt.declarationList.flags&ts.NodeFlags.Const))return
    return d.initializer
   }
  }
 }
}
function argSource(n,read){
 const v=ts.isIdentifier(n)?binding(n):n
 if(!v)throw Error()
 if(ts.isFunctionDeclaration(v)||ts.isArrowFunction(v)||ts.isFunctionExpression(v)){
  if(v.parameters.length||v.asteriskToken||!v.body||!ts.isBlock(v.body)||v.body.statements.length)throw Error()
  const prefix=v.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':''
  if(!ts.isIdentifier(n)||!/^[$A-Za-z_][$\w]*$/.test(n.text))throw Error()
  return '(()=>{const '+n.text+'='+prefix+(ts.isArrowFunction(v)?'()=>{}':'function(){}')+';return '+n.text+'})()'
 }
 if(ts.isIdentifier(n)){
  const end=n.getStart()
  function checkUse(node){
   if(node.end<=v.end||node.pos>=end)return
   if(ts.isIdentifier(node)&&node.text===n.text&&node.getStart()<end)throw Error()
   ts.forEachChild(node,checkUse)
  }
  checkUse(n.getSourceFile())
 }
 const value=read(v)
 if(value===undefined||typeof value==='number'&&!Number.isFinite(value))throw Error()
 return JSON.stringify(value)
}
export function chaiExample(node,refs,read){
 if(!ts.isExpressionStatement(node.parent)||!ts.isPropertyAccessExpression(node.expression))return
 const member=node.expression,to=member.expression
 if(!['eq','equal','equals'].includes(member.name.text)||!ts.isPropertyAccessExpression(to)||to.name.text!=='to'||node.arguments.length!==1)return
 const expect=to.expression
 if(!ts.isCallExpression(expect)||expect.expression.getText()!=='expect'||expect.arguments.length!==1||shadowed(node,'expect'))return
 const value=expect.arguments[0]
 const subject=ts.isIdentifier(value)?binding(value):value
 if(!subject||!ts.isCallExpression(subject)||!ts.isIdentifier(subject.expression)||subject.arguments.length>8)return
 const name=subject.expression.text,ref=refs.get(name)
 if(!ref||shadowed(subject,name))return
 try{
  const expected=read(node.arguments[0])
  if(typeof expected==='number'&&!Number.isFinite(expected))return
  if(expected!==null&&!['boolean','string','number'].includes(typeof expected))return
  const args=subject.arguments.map(n=>argSource(n,read))
  const source='function __run(fn){return fn('+args.join(',')+')==='+JSON.stringify(expected)+'}'
  const id=createHash('sha256').update(JSON.stringify([ref,'chai-equality',source])).digest('hex').slice(0,16)
  return {...ref,id,expected:true,args:[],scenario:{source,matcher:'to.equal',fields:[]}}
 }catch{return}
}
