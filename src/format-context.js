import ts from 'typescript'

// Bind only reads of navigator.language(s) to an explicit locale. Other
// browser operations still require a real fixture.
export function localeOnly(program){
 const tree=ts.createSourceFile('example.js',program,ts.ScriptTarget.Latest,true)
 let used=false,ok=!tree.parseDiagnostics.length
 function visit(n){
  if(!ok)return
  if(ts.isIdentifier(n)&&['document','navigator','window','chrome','browser'].includes(n.text)){
   const p=n.parent
   if(ts.isPropertyAccessExpression(p)&&p.name===n)return
   if(n.text==='navigator'&&ts.isTypeOfExpression(p))return
   if(n.text!=='navigator'||!ts.isPropertyAccessExpression(p)||!['language','languages'].includes(p.name.text))ok=false
   else used=true
  }
  ts.forEachChild(n,visit)
 }
 visit(tree)
 return ok&&used
}
export const localeSource='const navigator=Object.freeze({language:"en-US",languages:Object.freeze(["en-US"])});\n'

// Isolated formatter implementations only. Never run the surrounding test
// suite or let its callbacks reach the host.
export function formatterSpy(file){
 if(!file||!file.content.includes('spyOn')||!file.content.includes('Intl'))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 let found,unsupported=false
 function visit(n){
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='spyOn'&&n.arguments[0]?.getText()==='Intl'){
   const name=n.arguments[1],m=n.parent,c=m.parent
   if(found||!['jest','vi'].includes(n.expression.expression.getText())||
    !name||!ts.isStringLiteral(name)||!['NumberFormat','DateTimeFormat'].includes(name.text)||
    !ts.isPropertyAccessExpression(m)||m.name.text!=='mockImplementation'||!ts.isCallExpression(c)||
    !ts.isExpressionStatement(c.parent)||c.parent.parent!==tree||c.arguments.length!==1){unsupported=true;return}
   const fn=c.arguments[0]
   if(!ts.isArrowFunction(fn)||fn.modifiers?.length||fn.getText().length>4000){unsupported=true;return}
   function check(x){
    if(ts.isTypeNode(x))return
    if(ts.isIdentifier(x)&&['require','process','globalThis','Function','eval','WebAssembly','fetch','module','exports','request','replies','pending','unsupported','Intl','__spyUsed'].includes(x.text))unsupported=true
    if(ts.isBlock(x)||x.kind===ts.SyntaxKind.ImportKeyword||ts.isNewExpression(x)||ts.isAwaitExpression(x))unsupported=true
    ts.forEachChild(x,check)
   }
   check(fn)
   if(unsupported)return
   const source=ts.transpileModule('const __makeFormatter='+fn.getText()+';',{compilerOptions:{target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText
   found={name:name.text,site:file.path+':'+(tree.getLineAndCharacterOfPosition(n.getStart()).line+1),source:source+'let __spyUsed=false;Intl.'+name.text+'=function(...args){__spyUsed=true;return __makeFormatter(...args)};\n'}
  }
  ts.forEachChild(n,visit)
 }
 visit(tree)
 if(unsupported||/\b(?:mockRestore|restoreAllMocks|resetAllMocks|mockImplementationOnce)\s*\(/.test(file.content))return
 return found
}
function display(v){
 return typeof v==='string'&&/^[0-9.,+ %\u00a0\u202f-]{1,32}$/.test(v)?v:'withheld'
}
export function compareFormatter(spy,program,item,result,run){
 if(!spy||result.status==='unknown'||!program.includes(spy.name))return
 const key=JSON.stringify(item.symbol)
 const shadow=run(spy.source+program+'\n;const __target=module.exports['+key+'];module.exports={['+key+']:(...args)=>{const v=__target(...args);if(!__spyUsed)unavailable();return v}};')
 if(shadow.status==='unknown')return {site:spy.site,formatter:spy.name,status:'unknown'}
 return {site:spy.site,formatter:spy.name,status:shadow.status,masked:result.status==='different'&&shadow.status==='consistent',
  native:display(result.preview),mock:display(shadow.preview)}
}
export function describeFormatter(replay){
 const diffs=replay?.rows?.filter(r=>r.formatterComparison?.masked)??[]
 if(!diffs.length)return []
 return ['## Where a mock hides a different result',
  'These calls matched the test formatter and disagreed with native formatting. Each input counts once. Confirm the intended display in the supported locales.',
  ...diffs.slice(0,12).map(r=>{
   const x=r.formatterComparison
   return '- '+r.site+' · '+r.symbol+' · mock '+JSON.stringify(x.mock)+' · native '+JSON.stringify(x.native)+' · mock defined at '+x.site
  })]
}

export function textareaOnly(program){
 if(!program.includes('textarea'))return false
 const ast=ts.createSourceFile('example.js',program,ts.ScriptTarget.Latest,true)
 let seen=false,ok=!ast.parseDiagnostics.length
 function visit(n){
  if(!ok)return
  if(ts.isIdentifier(n)&&['document','navigator','window','chrome','browser'].includes(n.text)){
   const p=n.parent
   if(ts.isPropertyAccessExpression(p)&&p.name===n)return
   const call=p.parent
   if(n.text==='document'&&ts.isPropertyAccessExpression(p)&&p.name.text==='createElement'&&ts.isCallExpression(call)&&call.expression===p&&call.arguments.length===1&&ts.isStringLiteral(call.arguments[0])&&call.arguments[0].text==='textarea')seen=true
   else ok=false
  }
  ts.forEachChild(n,visit)
 }
 visit(ast)
 return ok&&seen
}
export const textareaSource=`const document={createElement(tag){
 if(tag!=='textarea')return unavailable()
 let value=''
 return new Proxy({},{
  get(t,k){if(k==='value')return value;return unavailable()},
  set(t,k,v){if(k!=='innerHTML')return unavailable();value=request('textarea',v===null?'':String(v));return true}
 })
}};\n`
