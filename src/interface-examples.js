import ts from 'typescript'
import {buildSync} from 'esbuild'

// Product hypotheses use synthetic data only. Compare inside the existing guest
// and export a boolean or numeric positions, never project text, CSS tokens or translated strings.
const names=/\b(?:cn|classNames|cx|clsx|mergeClasses|getDir|getDirection|getTextDirection|textDirection|escapeCSVField|escapeCsvField|quoteCsvField|encodeCsvField|\w+ToArray)\b/
const unsafe=/\b(?:this|super|arguments|await|import|require|process|fetch|globalThis|Function|eval|window|navigator|document|random|performance|console|constructor|prototype|__proto__)\b/
const safeBody=fn=>fn?.body&&fn.body.getWidth()<=2500&&!fn.asteriskToken&&!fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)&&!unsafe.test(fn.getText())
function compile(code){
 return buildSync({stdin:{contents:code,loader:'ts',resolveDir:import.meta.dirname},bundle:true,platform:'browser',format:'iife',globalName:'__check',minify:true,write:false,logLevel:'silent'}).outputFiles[0].text+';const subject=__check.check;'
}
export function* interfaceExamples(file,excluded){
 if(!/\.[cm]?[jt]sx?$/.test(file.path)||excluded.test(file.path)||file.content.length>150000||!names.test(file.content))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 const funcs=new Map(),sets=[],imports=[]
 for(const n of tree.statements){
  if(ts.isFunctionDeclaration(n)&&n.name)funcs.set(n.name.text,n)
  if(ts.isImportDeclaration(n)&&['tailwind-merge','clsx'].includes(n.moduleSpecifier.text)&&n.importClause)imports.push('import '+n.importClause.getText()+' from '+JSON.stringify(n.moduleSpecifier.text))
  if(ts.isVariableStatement(n)&&n.declarationList.flags&ts.NodeFlags.Const)for(const d of n.declarationList.declarations){
   const init=d.initializer
   if(!init||!ts.isIdentifier(d.name))continue
   if(ts.isArrowFunction(init)||ts.isFunctionExpression(init))funcs.set(d.name.text,init)
   if(ts.isNewExpression(init)&&init.expression.getText()==='Set'&&init.arguments?.length===1&&ts.isArrayLiteralExpression(init.arguments[0])&&init.arguments[0].elements.every(x=>ts.isStringLiteral(x)&&/^[a-zA-Z-]{2,10}$/.test(x.text)))sets.push('const '+d.name.text+'='+init.getText())
  }
 }
 for(const [name,fn] of funcs){
  if(!names.test(name)||!safeBody(fn)||excluded.test(fn.body.getText())||fn.parameters.length!==1)continue
  const body=fn.body.getText(),examples=[]
  const add=(args,rule)=>examples.push({args,rule,mode:'product',expected:true})
  const emit=(name,f)=>'const '+name+'=('+f.getText().replace(/^(?:export\s+)?(?:default\s+)?function\s+/,'function ')+')'
  const code=[emit(name,fn)]
  if(/^(?:cn|cx|classNames|clsx|mergeClasses)$/.test(name)&&fn.parameters[0].dotDotDotToken&&/clsx|filter|join|twMerge/.test(body)){
   code.unshift(...imports)
   code.push('export function check(...values){return '+name+'(...values)===values.filter(Boolean).join(" ")}')
   for(const args of [['card',false,'active'],['panel',null,'small'],['row','','selected'],[false,'']])add(args,'Preserve visible CSS classes and omit inactive ones')
  }else if(/^(?:getDir|getDirection|getTextDirection|textDirection)$/.test(name)&&/rtl/i.test(body)){
   code.unshift(...sets)
   code.push('export function check(language,expected){return '+name+'(language)===expected}')
   for(const lang of ['en','ar','he','fr','fa'])add([lang,['en','fr'].includes(lang)?'ltr':'rtl'],'Use the expected reading direction for the interface language')
  }else if(/^(?:escape|quote|encode)csvfield$/i.test(name)&&/replace|String/.test(body)){
   code.push('export function check(value,quoted,plain){const actual='+name+'(value);return actual===quoted||(plain!==null&&actual===plain)}')
   for(const value of ['a,b','say "yes"','first\nsecond',0,false,'']){
    const text=String(value)
    add([value,'"'+text.replaceAll('"','""')+'"',/[",\r\n]/.test(text)?null:text],'Keep one spreadsheet cell intact when exporting CSV')
   }
  }else if(name.endsWith('ToArray')&&/Object\.(keys|values|entries)/.test(body)){
   const inverse=name.slice(0,-5)+'Object',other=funcs.get(inverse)
   if(!safeBody(other)||excluded.test(other.body.getText())||other.parameters.length!==1||!/(?:\.id\b|\[['"]id['"]\])/.test(other.body.getText()))continue
   code.push(emit(inverse,other),'export function check(rows){const original=rows.map(x=>JSON.stringify(x));const result='+name+'('+inverse+'(rows));return result.map(x=>original.indexOf(JSON.stringify(x)))}')
   for(const ids of [[],['a'],['b','a'],['10','2']])examples.push({args:[ids.map((id,i)=>({id,label:'Row '+i}))],rule:'Keep records and display order through a list → keyed object → list conversion',mode:'order',expected:ids.map((_,i)=>i)})
  }else continue
  let js
  try{js=compile(code.join(';\n'))}catch{continue}
  if(js.length>250000)continue
  yield {name,owner:'',line:tree.getLineAndCharacterOfPosition(fn.getStart()).line+1,js,examples}
 }
}
