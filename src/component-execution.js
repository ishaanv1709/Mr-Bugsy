import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {parseFragment} from 'parse5'
import {createHash} from 'node:crypto'
import ts from 'typescript'
import {scenarios} from './security/scenarios.js'

let renderer
export function reactRuntime(){
 if(!renderer){
  const require=createRequire(import.meta.url)
  const legacy=require.resolve('react-dom/package.json').replace(/package\.json$/,'cjs/react-dom-server-legacy.browser.production.js')
  const source='export {default as React} from "react";export {renderToStaticMarkup} from '+JSON.stringify(legacy)
  renderer=buildSync({stdin:{contents:source,resolveDir:import.meta.dirname},bundle:true,format:'iife',globalName:'view',platform:'browser',minify:true,define:{'process.env.NODE_ENV':'"production"'},write:false}).outputFiles[0].text
 }
 return renderer
}
const allowed=/^(?:label|text|title|children|description|name|message|value)$/
export function componentCases(files){
 const found=[]
 for(const f of files){
  if(!/\.[jt]sx$/.test(f.path)||/(\.test\.|\.spec\.|\.stories\.|\/fixtures\/)/.test(f.path)||!f.content.includes('<'))continue
  const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  for(const n of tree.statements){
   const defs=ts.isFunctionDeclaration(n)?[[n.name,n]]:ts.isVariableStatement(n)?n.declarationList.declarations.map(x=>[x.name,x.initializer]):[]
   for(const [name,fn] of defs){
    if(!fn||!name||!ts.isIdentifier(name)||!/^([A-Z])/.test(name.text)||!(ts.isFunctionDeclaration(fn)||ts.isArrowFunction(fn)||ts.isFunctionExpression(fn))||!fn.body||fn.parameters.length!==1||fn.asteriskToken||fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))continue
    const param=fn.parameters[0].name
    const props=new Map()
    if(ts.isObjectBindingPattern(param))for(const p of param.elements){
     const key=(p.propertyName??p.name).getText()
     if(allowed.test(key))props.set(p.name.getText(),key)
    }
    const inputs=new Set(),leaves=[]
    function visit(node){
     if(ts.isJsxExpression(node)&&node.expression&&ts.isJsxElement(node.parent)){
      const expr=node.expression.getText()
      if(props.has(expr)){
       inputs.add(props.get(expr))
       if(/^[a-z]+$/.test(node.parent.openingElement.tagName.getText())&&node.parent.children.length===1&&node.parent.openingElement.attributes.properties.every(a=>ts.isJsxAttribute(a)&&(!a.initializer||ts.isStringLiteral(a.initializer))))leaves.push({code:'({'+props.get(expr)+':'+expr+'})=>('+node.parent.getText()+')',prop:props.get(expr),fragment:true})
      }
      if(ts.isIdentifier(param)&&expr.startsWith(param.text+'.')&&allowed.test(expr.split('.')[1])&&expr.split('.').length===2)inputs.add(expr.split('.')[1])
     }
     ts.forEachChild(node,visit)
    }
    visit(fn.body)
    if(!inputs.size)continue
    const code=ts.isFunctionDeclaration(fn)?fn.getText().slice(fn.getText().indexOf('function')):fn.getText()
    if(code.length>6500||!/<[a-z]/.test(code)||/\b(?:use[A-Z]\w*|window|document|fetch|process|require)\b/.test(code))continue
    const site=f.path+':'+(tree.getLineAndCharacterOfPosition(fn.getStart()).line+1)
    const styleImports=tree.statements.filter(n=>ts.isImportDeclaration(n)&&n.moduleSpecifier.text.endsWith('.module.css')&&n.importClause?.name).map(n=>n.importClause.name.text)
    for(const prop of inputs)found.push({path:f.path,site,declaration:name.text,prop,code,styleImports})
    for(const item of leaves)found.push({path:f.path,site,declaration:name.text,...item})
   }
  }
 }
 return found.sort((a,b)=>Number(!!a.fragment)-Number(!!b.fragment)||a.code.length-b.code.length).slice(0,28)
}
function textOf(node){
 if(node.nodeName==='#text')return node.value
 return (node.childNodes??[]).map(textOf).join('')
}
export function componentText(html){
 if(typeof html!=='string'||html.length>16000)throw Error('no markup')
 return textOf(parseFragment(html))
}
export function runComponents(files,engine,invoke,end){
 const candidates=componentCases(files)
 const results=[]
 for(const c of candidates){
  if(!engine||Date.now()>=end||results.length>=3)break
  const unit=(c.styleImports??[]).map(k=>'const '+k+'={};').join('')+'const React=view.React;const Component='+c.code+';export default (label:string)=>view.renderToStaticMarkup(React.createElement(Component,{'+c.prop+':label}))'
  const program=reactRuntime()+ts.transpileModule(unit,{fileName:'component.tsx',compilerOptions:{target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS}}).outputText
  const render=value=>invoke(engine,program,{args:[value],symbol:'default',html:true},end)
  const marker='Bugsy_'+createHash('sha256').update(c.site+c.prop).digest('hex').slice(0,12)
  // A calibration render must identify a single unmodified text-only surface.
  // Never select the component on the basis of any of the scored outputs.
  if(render(marker).htmlText!==marker)continue
  const rows=scenarios['display-encoding'].map(({input,expect},vector)=>{
   const {path,site,declaration,prop}=c
   const id=createHash('sha256').update(JSON.stringify([site,declaration,prop,vector,input])).digest('hex').slice(0,16)
   const got=render(input.label)
   const row={path,site,id,symbol:declaration,prop,origin:c.fragment?'React JSX leaf':c.styleImports.length?'React static render without CSS':'React static render',catalogId:'display-encoding',vector,args:[input.label],expected:expect,attempted:true}
   if(got.htmlText===undefined)return {...row,status:'unknown',reason:got.reason??'render unavailable'}
   return {...row,status:got.htmlText===expect.textContent?'consistent':'different',observed:{textContent:got.htmlText===expect.textContent?got.htmlText:'withheld'}}
  })
  results.push(rows)
  if(rows.every(r=>r.status!=='unknown'))break
 }
 return {candidates:candidates.length,rows:results.at(-1)??[],scope:'One calibrated JSX component, actual React static markup and parsed text. No browser interaction or application-wide claim.'}
}
