import ts from 'typescript'
import {createHash} from 'node:crypto'

// Preserve inputs defined in the test's lexical scope. Only a bounded subset of
// declarations and the selected assertion run in the existing isolated guest.
function declared(block,name,before){
 for(const statement of block.statements){
  if(statement.pos>=before)break
  if(!ts.isVariableStatement(statement)||!(statement.declarationList.flags&ts.NodeFlags.Const))continue
  for(const d of statement.declarationList.declarations)
   if(ts.isIdentifier(d.name)&&d.name.text===name)return d.initializer
 }
}
function clockSource(block,statement){
 for(const s of block.statements){
  if(s===statement)break
  if(!ts.isExpressionStatement(s)||!ts.isCallExpression(s.expression))continue
  const call=s.expression,name=call.expression.getText()
  if(/^(vi|jest)\.setSystemTime$/.test(name))return s.getText()
  if(!ts.isIdentifier(call.expression))continue
  for(let scope=block;scope;scope=scope.parent){
   if(!ts.isBlock(scope)&&!ts.isSourceFile(scope))continue
   const init=declared(scope,name,s.pos)
   if(!init)continue
   if(ts.isArrowFunction(init)&&/\b(?:vi|jest)\.setSystemTime\(/.test(init.getText()))
    return 'const '+name+'='+init.getText()+';'+s.getText()
   break
  }
 }
}
const clock=`
const __NativeDate=Date
let __instant
const __mock={setSystemTime(v){__instant=new __NativeDate(v).valueOf();if(!Number.isFinite(__instant))throw Error()}}
const vi=__mock,jest=__mock
const __TestDate=class extends __NativeDate{
 constructor(...a){if(!a.length&&__instant===undefined)throw Error();super(...(a.length?a:[__instant]))}
 static now(){if(__instant===undefined)throw Error();return __instant}
}
`
export function scenario(n,refs,literal){
 const member=n.expression
 if(!ts.isPropertyAccessExpression(member)||!ts.isExpressionStatement(n.parent))return
 const matcher=member.name.text
 if(!['toBe','toEqual','toStrictEqual','toHaveLength','toContain','toBeNull','toBeUndefined'].includes(matcher))return
 const neg=ts.isPropertyAccessExpression(member.expression)&&member.expression.name.text==='not'
 const expect=neg?member.expression.expression:member.expression
 if(!ts.isCallExpression(expect)||expect.expression.getText()!=='expect'||expect.arguments.length!==1)return
 const statement=n.parent,block=statement.parent
 if(!ts.isBlock(block)||!ts.isFunctionLike(block.parent)||!ts.isCallExpression(block.parent.parent)||!['test','it'].includes(block.parent.parent.expression.getText()))return
 let target=expect.arguments[0]
 const fields=[]
 while(ts.isPropertyAccessExpression(target)&&!target.questionDotToken){
  fields.unshift(target.name.text)
  target=target.expression
 }
 if(ts.isIdentifier(target))target=declared(block,target.text,statement.pos)
 if(!target||!ts.isCallExpression(target)||!ts.isIdentifier(target.expression))return
 const ref=refs.get(target.expression.text)
 if(!ref)return
 if(target.questionDotToken||target.arguments.some(ts.isSpreadElement))return
 const time=clockSource(block,statement)
 const enhanced=neg||fields.length||['toHaveLength','toContain'].includes(matcher)
 if(!time&&!enhanced){
  try{target.arguments.forEach(a=>literal(a));return}catch{}
 }
 let expected
 try{expected=matcher==='toBeNull'?null:matcher==='toBeUndefined'?undefined:literal(n.arguments[0])}catch{return}
 if(matcher==='toBe'&&expected!==null&&typeof expected==='object')return
 if(neg&&expected!==null&&typeof expected==='object')return
 if(matcher==='toContain'&&expected!==null&&typeof expected==='object')return
 const declarations=[],used=new Set()
 function bind(node){
  if(ts.isTypeNode(node))return
  if(ts.isIdentifier(node)){
   if(ts.isPropertyAssignment(node.parent)&&node.parent.name===node||ts.isPropertyAccessExpression(node.parent)&&node.parent.name===node)return
   if(['undefined','NaN'].includes(node.text)||used.has(node.text))return
   const init=declared(block,node.text,target.pos)
   if(!init)throw Error()
   literal(init)
   if(used.size>=16)throw Error()
   declarations.push('const '+node.text+'='+init.getText()+';')
   used.add(node.text)
   return
  }
  if(ts.isCallExpression(node)||ts.isNewExpression(node)||ts.isSpreadElement(node)||ts.isSpreadAssignment(node)||ts.isFunctionLike(node))throw Error()
  ts.forEachChild(node,bind)
 }
 try{for(const arg of target.arguments)bind(arg)}catch{return}
 for(const prev of block.statements){
  if(prev===statement)break
  if(ts.isVariableStatement(prev))continue
  if(ts.isExpressionStatement(prev)&&ts.isCallExpression(prev.expression)){
   if(prev.expression.getText().startsWith('expect('))continue
   if(time?.endsWith(prev.getText()))continue
  }
  return
 }
 let result='const actual=fn('+target.arguments.map(a=>a.getText()).join(',')+');'
 result+='if(actual&&typeof actual.then==="function")throw Error();let value=actual;'
 for(const field of fields)result+='value=value['+JSON.stringify(field)+'];'
 if(matcher==='toHaveLength')result+='value=value.length;'
 if(matcher==='toContain'){
  result+='if(typeof value!=="string"&&!Array.isArray(value))throw Error();value=value.includes('+JSON.stringify(expected)+');'
  expected=true
 }
 if(neg){
  result+='value=!Object.is(value,'+(expected===undefined?'void 0':JSON.stringify(expected))+');'
  expected=true
 }
 const body=(time??'')+';'+(time?'if(__instant===undefined)throw Error();':'')+declarations.join('')+result+'return value;'
 if(body.length>5000||/\b(?:globalThis|process|import|require|eval|Function|WebAssembly|fetch)\b/.test(body))return
 const source=ts.transpileModule('function __run(fn){'+body+'}',{compilerOptions:{target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText
 const id=createHash('sha256').update(JSON.stringify([ref,source,matcher,expected,neg])).digest('hex').slice(0,16)
 return {...ref,id,expected,args:[],scenario:{source,clock:!!time,matcher,fields}}
}
export function wrapScenario(program,item){
 const {clock:timed,source}=item.scenario
 const key=JSON.stringify(item.symbol)
 const locals=(item.scenario.bindings??[]).map(x=>'const '+x.local+'=module.exports['+JSON.stringify(x.symbol)+'];').join('')
 return (timed?clock+';((Date)=>{':'(()=>{')+'\n'+program+'\n;const __subject=module.exports['+key+'];'+locals+source+';module.exports={['+key+']:()=>__run(__subject)};})('+(timed?'__TestDate':'')+');'
}
