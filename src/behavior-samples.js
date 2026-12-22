import ts from 'typescript'
import {transformSync} from 'esbuild'
import {getQuickJS} from 'quickjs-emscripten'
import {createHash} from 'node:crypto'

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24)
const omit=/hash|sha[0-9]|md5|digest|cipher|hmac|checksum|escapeHtml|auth|password|crypto|token|cookie|secret|session|permission|security|attack|xss|inject|sanitize|credential|encrypt|decrypt|signing|webhook|sso|jwt|csrf|payment|private|fetch|require|import\b|globalThis|document|window|process\.|prototype|constructor|__proto__|eval\b|random|\bDate\b|Intl\b|performance|console|\bthis\b|\bawait\b|\basync\b/i
const ignore=/(?:^|\/)(?:vendor|generated|dist|build|coverage|__\w+__|tests?|specs?|e2e|cypress|fixtures?|mocks?|examples?|scripts?|docs?|stories|locales?|l10n|i18n)(?:\/|$)|\.(?:spec|test|cy|stories|config|bundle)\./i
const safe=n=>n&&ts.isIdentifier(n)&&/^[a-zA-Z_$][\w$]{0,63}$/.test(n.text)
function values(param,body){
 if(!safe(param.name)||param.dotDotDotToken)return
 const key=param.name.text,type=param.type?.getText()??''
 if(/^(?:unknown|[A-Z]\w*)\[\]$/.test(type)&&/\.(?:filter|map|sort)\(/.test(body)){
  const a={id:1,text:'Blue',name:'A'},b={id:2,text:'Red',name:'B'}
  return [[a,b],[a,a,b],[],[b]]
 }
 if(!type&&key==='args'&&/replace\(/.test(body))return [['Blue'],['Green','Red']]
 if(key==='str'&&/replace\(/.test(body)&&/args\[/.test(body))return ['Hello {0}','{0} + {1}','{}']
 if(type&&!/^(?:number|string|boolean|number\[\]|string\[\]|Array<(?:string|number)>|any|unknown)$/.test(type))return
 const token=key.replaceAll('$','\\$')
 const use=exp=>new RegExp('\\b'+token+'\\b\\s*'+exp).test(body)
 if(!use(''))return
 if(!type&&/^(?:arrayToSort|array|numbers|values)$/i.test(key))return [[3,1,2],[2,1,3]]
 if(!type&&/Index$/.test(key))return [0,1,2]
 if(!type&&/^(currency|currencyCode)$/i.test(key))return ['USD','EUR','JPY']
 if(type==='boolean'||!type&&/^(is|has|show|use|can)[A-Z]/.test(key))return [false,true]
 if(type==='string[]'||type==='Array<string>')return [[],['Blue'],['Blue','Red','Blue']]
 if(type==='number[]'||type==='Array<number>')return [[],[1],[3,1,3]]
 if(!type&&use('')&&/typeof\s+\w+\s*===?\s*['"]string/.test(body))return ['Blue',3,false]
 if(type==='string'||type!=='number'&&(use('\\.(?:trim|split|replace|toLowerCase|toUpperCase|charAt|substring|startsWith|endsWith|match)\\(')||/^(?:str|text|name|title|label|word|message|color|filename)$/i.test(key)))return ['Blue','', '  Blue Sky  ','café 2','Blue.txt']
 if(type==='number'||use('(?:[*/%\\-]|[<>]=?\\s*\\d|\\.toFixed\\()')||/^(?:n|num|number|size|count|amount|price|total|bytes|days|seconds|minutes|width|height|index|length|limit|offset|x|y)$/i.test(key)){
  const choices=[1,0,2,100,1000]
  const match=body.match(new RegExp('\\b'+token+'\\s*(?:[<>]=?|===?)\\s*(\\d{1,6})\\b'))
  if(match)choices.push(+match[1]-1,+match[1],+match[1]+1)
  return [...new Set(choices)]
 }
}
function* discover(file){
 if(!/\.[cm]?[jt]sx?$/.test(file.path)||ignore.test(file.path)||/vendor[.-]/i.test(file.path)||omit.test(file.path)||file.content.length>160000||!/(?:\bfunction\b|=>)/.test(file.content))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 const seen=new Set()
 const nodes=[]
 function visit(n){
  if(ts.isFunctionDeclaration(n)||ts.isVariableStatement(n)||ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(n.left)||ts.isPropertyAssignment(n))nodes.push(n)
  ts.forEachChild(n,visit)
 }
 visit(tree)
 for(const n of nodes){
  const pairs=ts.isBinaryExpression(n)?[[n.left.name,n.right]]:ts.isPropertyAssignment(n)?[[n.name,n.initializer]]:ts.isFunctionDeclaration(n)?[[n.name,n]]:ts.isVariableStatement(n)&&n.declarationList.flags&ts.NodeFlags.Const?n.declarationList.declarations.map(d=>[d.name,d.initializer]):[]
  for(const [id,fn] of pairs){
   if(!safe(id)||!fn||!(ts.isArrowFunction(fn)||ts.isFunctionDeclaration(fn)||ts.isFunctionExpression(fn))||!fn.body||fn.asteriskToken||fn.getWidth()>2000||/\bFunction\b/.test(fn.getText())||omit.test(id.text+' '+fn.getText())||seen.has(id.text))continue
   seen.add(id.text)
   if((!tree.statements.includes(n)||/\.min\./.test(file.path))&&!/(?:format|convert|compute|calculate|sort|normalize|isString|isNumber|isArray|isEmpty|size|label|title|color|price|amount|duration)/i.test(id.text))continue
   const required=fn.parameters.filter(p=>!p.initializer&&!p.questionToken)
   if(!required.length||required.length>3||required.some((p,i)=>p!==fn.parameters[i]))continue
   const domains=required.map(p=>values(p,fn.body.getText()))
   if(domains.some(d=>!d))continue
   const first=domains.map(d=>d[0]),inputs=[first]
   for(const [i,d] of domains.entries())for(const x of d.slice(1))inputs.push(first.with(i,x))
   const code=fn.getText().replace(/^(?:export\s+)?(?:default\s+)?function\s+/,'function ')
   let js
   try{js=transformSync('const subject=('+code+');',{loader:'ts',target:'es2020',legalComments:'none'}).code}catch{continue}
   yield {js,inputs,symbol:id.text,site:file.path+':'+(tree.getLineAndCharacterOfPosition(id.getStart()).line+1)}
  }
 }
}
// The guest sees only literal inputs. Return a digest for text, never application strings.
function trial(engine,js,args,end){
 const vm=engine.newContext()
 let h
 try{
  vm.runtime.setMemoryLimit(8*1024*1024)
  vm.runtime.setMaxStackSize(256*1024)
  const until=Math.min(end,Date.now()+60)
  vm.runtime.setInterruptHandler(()=>Date.now()>=until)
  const result=vm.evalCode('(()=>{"use strict";'+js+';const v=subject(...'+JSON.stringify(args)+');if(Array.isArray(v)&&v.length<=16&&v.every(x=>Number.isFinite(x)||typeof x==="string"||x&&typeof x==="object"&&Object.keys(x).every(k=>["id","text","name"].includes(k))))return JSON.stringify(v);if(!(typeof v==="boolean"||Number.isFinite(v)||typeof v==="string"&&v.length<=256))throw Error();return JSON.stringify(v)})()')
  h=result.error||result.value
  if(result.error||vm.typeof(h)!=='string')return
  const raw=vm.getString(h)
  if(raw.length>1550)return
  const value=JSON.parse(raw)
  if(Array.isArray(value))return {fingerprint:hash(value),display:'list ('+value.length+' items)'}
  if(!['string','number','boolean'].includes(typeof value))return
  return {fingerprint:hash(value),display:typeof value==='string'?'text ('+value.length+' characters)':typeof value==='number'&&Math.abs(value)>1000000?'number':String(value)}
 }catch{return}finally{h?.dispose();vm.dispose()}
}
export async function behaviorSamples(files,prior=[],budget=4500){
 const end=Date.now()+budget,rows=[],old=new Map(prior.map(r=>[r.id,r.fingerprint]))
 if(old.size!==prior.length)throw Error('Duplicate sample ID')
 let engine,attempted=0,unknown=0,flat=0,limited=false
 const rank=f=>/(?:util|helper|format|calcul|price|display|label|common|convert)/i.test(f.path)?0:1
 const sorted=[...files].sort((a,b)=>rank(a)-rank(b)||(a.path<b.path?-1:a.path>b.path?1:0))
 outer:for(const file of sorted){
  if(Date.now()>=end){limited=true;break}
  for(const {js,inputs,symbol,site} of discover(file)){
   engine??=await getQuickJS()
   const group=[]
   for(const args of inputs){
    if(attempted>=180||Date.now()>=end){limited=true;break}
    attempted++
    const a=trial(engine,js,args,end)
    if(!a||a.fingerprint!==trial(engine,js,args,end)?.fingerprint){unknown++;continue}
    const id=hash([file.path,symbol,args])
    group.push({id,symbol,site,args,...a,changed:old.has(id)&&old.get(id)!==a.fingerprint})
   }
   if(limited){rows.push(...group.filter(x=>old.has(x.id)));break outer}
   if(new Set(group.map(x=>x.fingerprint)).size<2&&!group.some(x=>old.has(x.id))){flat+=group.length;continue}
   rows.push(...group)
  }
 }
 const outcomes=rows.map(({id,fingerprint})=>({id,fingerprint}))
 const ids=new Set(rows.map(x=>x.id))
 return {rows,outcomes,attempted,unknown,flat,limited,changed:rows.filter(x=>x.changed).length,lost:[...old.keys()].filter(id=>!ids.has(id)),scope:'Generated inputs repeated in fresh isolated contexts. Output changes need review. These observations do not establish correctness.'}
}
