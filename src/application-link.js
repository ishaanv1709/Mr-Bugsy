import {testAliases} from './test-aliases.js'
import {barrelResolver} from './workspace-exports.js'
import {buildSync} from 'esbuild'
import ts from 'typescript'
import {createRequire} from 'node:module'
import satisfies from 'semver/functions/satisfies.js'
import {sourceRoot} from './source-root.js'
import {posix} from 'node:path'
import {moduleIndex} from './bind-project.js'

const requirePinned=createRequire(import.meta.url)
const {dependencies}=requirePinned('../package.json')
const runtimes=new Map(['vue','ssf','i18next','js-yaml','json5','svelte/store','svelte','zod','acorn','acorn-walk','css-tree','papaparse','chroma-js'].map(spec=>[spec,spec.split('/')[0]]))
runtimes.set('zustand/vanilla','zustand')
for(const name of ['@codemirror/state','@codemirror/language','fast-diff','@lezer/highlight','@haraka/email-address','react-router-dom','css-color-names','iso-639-1','iso-3166-1','decimal.js-light','emoji-regex','ramda','inflection','decimal.js'])runtimes.set(name,name)
runtimes.set('@codemirror/legacy-modes/mode/yaml','@codemirror/legacy-modes')
for(const key of ['isObject','clone','memoize','isEmpty','set','cloneDeep','get','isEqual','merge','omit','pick','debounce','unset','has','isPlainObject']){
 for(const suffix of ['','.js'])if(!['isEqual','memoize'].includes(key)||suffix)runtimes.set('lodash/'+key+suffix,'lodash')
}
for(const path of Object.keys(requirePinned('date-fns/package.json').exports)){
 if(/^\.\/locale\/[a-z]{2,3}(?:-[A-Z]{2,3})?$/.test(path))runtimes.set('date-fns/'+path.slice(2),'date-fns')
}

// Extract the transitive declaration set, leaving dependencies lazy. Missing
// providers only disqualify paths that actually read them, including inside catch.
export function needsBrowser(code){
 const tree=ts.createSourceFile('body.js',code,ts.ScriptTarget.Latest,true)
 let missing=false
 function visit(n){
  if(ts.isIdentifier(n)&&ts.isBindingElement(n.parent)&&n.parent.propertyName===n)return
  if(ts.isIdentifier(n)&&['document','navigator','window','chrome','browser'].includes(n.text)&&!(ts.isPropertyAccessExpression(n.parent)&&n.parent.name===n))missing=true
  if(!missing)ts.forEachChild(n,visit)
 }
 visit(tree)
 return missing
}
// A descriptor can contain localized display text even when the caller
// only reads its numeric/data fields. Defer literal translation expressions
// in plain records. Reading them still requires the real translation module.
function descriptorText(node){
 const text=node.getText()
 if(!/\.(?:translate|t)\(/.test(text))return text
 const changes=[]
 function walk(n){
  if(ts.isPropertyAssignment(n)&&ts.isIdentifier(n.name)&&['paramNames','labels','titles','title','label','description','displayName','helpText','name'].includes(n.name.text)){
   const calls=ts.isArrayLiteralExpression(n.initializer)?n.initializer.elements:[n.initializer]
   if(calls.length&&calls.every(fn=>ts.isCallExpression(fn)&&ts.isPropertyAccessExpression(fn.expression)&&ts.isIdentifier(fn.expression.expression)&&
    /^(i18n|I18n|intl)$/.test(fn.expression.expression.text)&&['translate','t'].includes(fn.expression.name.text)&&
    fn.arguments.length>=1&&fn.arguments.length<=2&&ts.isStringLiteralLike(fn.arguments[0])&&
    (fn.arguments.length===1||ts.isObjectLiteralExpression(fn.arguments[1])&&fn.arguments[1].properties.every(p=>ts.isPropertyAssignment(p)&&ts.isIdentifier(p.name)&&ts.isStringLiteralLike(p.initializer))))){
    changes.push([n.getStart()-node.getStart(),n.end-node.getStart(),'get '+n.name.text+'(){return '+n.initializer.getText()+'}'])
    return
   }
  }
  ts.forEachChild(n,walk)
 }
 walk(node)
 return changes.reverse().reduce((s,[a,b,replacement])=>s.slice(0,a)+replacement+s.slice(b),text)
}
export function applicationLink(files){
 const manifests=new Map()
 for(const file of files)if(posix.basename(file.path)==='package.json'){
  try{manifests.set(posix.dirname(file.path),JSON.parse(file.content))}catch{manifests.set(posix.dirname(file.path),null)}
 }
 function compatible(path,spec){
  if(!runtimes.has(spec))return true
  const name=runtimes.get(spec),version=dependencies[name==='vue'?'@vue/reactivity':name]
  let dir=posix.dirname(path)
  for(;;){
   if(manifests.has(dir)){
    const pkg=manifests.get(dir)
    if(!pkg)return false
    const range=pkg.dependencies?.[name]??pkg.devDependencies?.[name]??pkg.peerDependencies?.[name]
    if(name==='lodash'&&typeof range==='string'&&!satisfies(version,range)&&satisfies(dependencies.lodash418.slice('npm:lodash@'.length),range))return 'lodash418/'+spec.slice(7)
    if(spec==='acorn'&&typeof range==='string'&&dependencies.acorn816==='npm:acorn@'+range)return 'acorn816'
    if(spec==='zod'&&typeof range==='string'&&dependencies.zod3==='npm:zod@'+range)return 'zod3'
    if(range!==undefined)return typeof range==='string'&&satisfies(version,range)
   }
   const parent=posix.dirname(dir)
   if(parent===dir)return true
   dir=parent
  }
 }
 const allowed=new Set([...runtimes.keys(),'lru-cache','lodash/uniqBy','lodash/setWith','pluralize','jsonc-parser','url-join','moment','moment-timezone','psl','markdown-it','pinyin-tone/v2','format-message','big.js','bson','@wordpress/deprecated','@wordpress/url','druid-query-toolkit','@wordpress/hooks','antlr4ng','semver/functions/valid','semver/functions/compare','semver/functions/coerce','semver/functions/gt','semver/functions/gte','semver/functions/lt','semver/functions/lte','semver/functions/parse','lodash/memoize','lodash/isEqual','lodash/uniq','lodash/sortBy','yaml','cronstrue','deepmerge','@elastic/datemath','uri-js','es-toolkit/compat','lodash','lodash.omit','semver','millify','numeral','bignumber.js','lossless-json','rrule','qs','lodash-es','colord','date-fns','dayjs','clsx','tailwind-merge','change-case','@sniptt/guards','chrono-node','date-fns-tz','date-fns/locale'])
 const {map,locate,ast}=moduleIndex(files),cache=new Map()
 const alias=testAliases(files,locate)
 const barrels=barrelResolver(files,map)
 function resolve(path,spec){
  if(/^\.{1,2}\/.*\.json$/.test(spec)){
   const asset=posix.join(posix.dirname(path),spec)
   if(map.has(asset))return asset
  }
  const configured=alias(path,spec)
  if(configured)return configured.length===1?configured[0]:null
  const workspace=barrels.resolve(path,spec)
  if(workspace?.manifest)return workspace.path
  const direct=locate(path,spec)
  if(direct?.length)return direct.length===1?direct[0]:null
  const roots=[]
  const root=sourceRoot(path,spec)
  if(root)roots.push(root)
  if(/^[@~]\//.test(spec)){
   const parts=posix.dirname(path).split('/')
   for(let i=parts.length;i>=0;i--){
    const dir=parts.slice(0,i).join('/')
    for(const rel of [spec.slice(2),'src/'+spec.slice(2)])roots.push(posix.join(dir,rel))
   }
  }else if(spec.startsWith('@')){
   const [,pkg,...rest]=spec.split('/')
   if(pkg)for(const dir of ['','src'])roots.push(posix.join('packages',pkg,dir,...rest))
  }
  if(/^@[a-zA-Z0-9_-]+\//.test(spec)){const tail=spec.slice(spec.indexOf('/')+1);for(const p of map.keys())if(p.endsWith('/src/'+tail+'.ts')||p.endsWith('/src/'+tail+'.tsx'))roots.push(p)}
  if(spec.startsWith('#')&&!spec.includes('..')){
   const dir=path.lastIndexOf('/src/')
   if(dir>=0)roots.push(path.slice(0,dir)+'/src/'+spec.slice(1))
  }
  // Resolve scoped package subpaths only when the package directory and
  // complete path suffix together identify exactly one source in the sample.
  const scoped=/^@[\w-]+\/([\w-]+)\/(.+)$/.exec(spec)
  if(scoped&&!scoped[2].includes('..'))for(const p of map.keys()){
   const [pkg,tail]=[scoped[1],scoped[2].replace(/\.js$/,'')]
   const dir=p.split('/src/')[0].split('/').at(-1)
   if((dir===pkg||dir.endsWith('-'+pkg))&&p.replace(/\.[jt]sx?$/,'').endsWith('/src/'+tail))roots.push(p)
  }
  const hits=new Set(roots.flatMap(r=>['','.js','.ts','.jsx','.tsx','/index.ts','/index.tsx'].map(e=>r+e)).filter(p=>map.has(p)))
  if(hits.size===1)return [...hits][0]
 }
 function compiled(path,requested){
  const key=JSON.stringify([path,requested])
  if(cache.has(key))return cache.get(key)
  if(path==='node:path'||path==='path'){
   return 'exports.join=(...parts)=>typeof __fixturePlatform==="string"?request("path-join",parts,__fixturePlatform):unavailable();const posix={sep:"/",delimiter:":"},win32={sep:String.fromCharCode(92),delimiter:";"};function strict(obj){return new Proxy(obj,{get(t,k){if(!Object.hasOwn(t,k))return unavailable();return t[k]}})}exports.win32=strict(win32);exports.posix=strict(posix);exports.default=strict({win32:exports.win32,posix:exports.posix})'
  }
  // Only this pure string predicate is bridged. Constructors, generation and
  // arbitrary BSON methods remain unavailable to guest programs.
  if(path==='bson'&&requested.length===1&&requested[0]==='ObjectId'){
   return 'exports.ObjectId=new Proxy({isValid(value){if(typeof value!=="string"||value.length>1024)return unavailable();return request("object-id-text",value)}},{get(t,k){return k==="isValid"?t.isValid:unavailable()}});'
  }
  if(path.endsWith('.json')&&map.has(path)){
   const raw=map.get(path).content
   if(Buffer.byteLength(raw)>262144||requested.some(n=>n!=='default'))throw Error()
   JSON.parse(raw)
   return 'exports.default=JSON.parse('+JSON.stringify(raw)+');'
  }
  if(path==='acorn816'||path==='zod3'||path.startsWith('lodash418/')&&runtimes.has('lodash/'+path.slice(10))||allowed.has(path)){
   const names=requested.filter(k=>/^[a-zA-Z_$][\w$]*$/.test(k))
   if(path!=='antlr4ng'&&names.length!==requested.length)throw Error()
   if(path==='react-router-dom'&&names.some(n=>!['matchPath','generatePath','resolvePath','createPath','parsePath'].includes(n)))throw Error()
   if(path==='vue'&&names.some(n=>!['shallowRef','ref','reactive','unref','isRef','computed','toRaw'].includes(n)))throw Error()
   const contents=path==='vue'?'export {'+names.join(',')+'} from "@vue/reactivity"':path==='antlr4ng'?'export * from "antlr4ng"':path==='lodash'&&!names.includes('default')?names.map(name=>'export {default as '+name+'} from '+JSON.stringify('lodash/'+name+'.js')).join(';'):path==='lodash-es'
    ?names.map(name=>'export {default as '+name+'} from '+JSON.stringify('lodash-es/'+name+'.js')).join(';')
    :'export {'+names.join(',')+'} from '+JSON.stringify(path)
   let code=buildSync({external:path==='@haraka/email-address'?['node:url']:[],stdin:{contents,resolveDir:import.meta.dirname},bundle:true,format:'cjs',platform:'browser',minify:true,write:false,define:{...(['react-router-dom','@wordpress/hooks','@codemirror/language','vue','yaml','json5','i18next','ssf','js-yaml','papaparse','svelte','svelte/store'].includes(path)?{window:'undefined',document:'undefined',navigator:'undefined'}:{}),...(path==='qs'?{window:'undefined',document:'undefined',navigator:'undefined'}:{}),'process.env.NODE_ENV':'"production"'}}).outputFiles[0].text
   if(path==='@haraka/email-address'){
    if(!code.includes('require("node:url")'))throw Error()
    code='const Buffer={byteLength:(x,e)=>typeof x==="string"&&x.length<=1024&&e==="utf8"?request("utf8-length",x):unavailable()};'+code.replaceAll('require("node:url")','({domainToASCII:x=>typeof x==="string"&&x.length<=1024?request("ascii-domain",x):unavailable()})')
   }
   if(path==='@wordpress/deprecated'){const quiet='const console=Object.freeze({warn(){}});'+code;cache.set(key,quiet);return quiet}
   cache.set(key,code)
   return code
  }
  const tree=ast(path)
  if(!tree||tree.parseDiagnostics.length)throw Error()
  if(tree.statements.length===1&&ts.isExportDeclaration(tree.statements[0])&&!tree.statements[0].exportClause&&tree.statements[0].moduleSpecifier&&requested.every(k=>/^[a-zA-Z_$][\w$]*$/.test(k))){
   const spec=tree.statements[0].moduleSpecifier.text
   return 'const barrel = require('+JSON.stringify(spec)+');'+requested.map(k=>'exports.'+k+'=barrel.'+k+';').join('')
  }
  const defs=new Map(),keep=new Set(),names=new Set(requested)
  for(const n of tree.statements){
   if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)){if(ts.isExportDeclaration(n)&&n.exportClause?.elements&&!n.exportClause.elements.some(x=>requested.includes(x.name.text)))continue;keep.add(n);continue}
   if(ts.isVariableStatement(n))for(const d of n.declarationList.declarations){
    function bind(name){
     if(ts.isIdentifier(name))defs.set(name.text,n)
     else for(const child of name.elements)if(ts.isBindingElement(child))bind(child.name)
    }
    bind(d.name)
   }
   if(n.name?.text)defs.set(n.name.text,n)
   if(ts.isExportAssignment(n)||n.modifiers?.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword))defs.set('default',n)
  }
  function visit(n){
   if(ts.isTypeNode(n))return
   if(ts.isIdentifier(n)&&!names.has(n.text))names.add(n.text)
   ts.forEachChild(n,visit)
  }
  for(const n of keep)if(ts.isExportDeclaration(n)){
   if(ts.isNamedExports(n.exportClause??n)){
    for(const x of n.exportClause.elements)if(requested.includes(x.name.text))visit(x.propertyName??x.name)
   }else visit(n)
  }
  // Preserve table initialization when a selected declaration reads a
  // lookup populated by a top-level loop. Follow the loop's dependencies too.
  const writers=new Map()
  function indexWrites(n,root){
   if(ts.isFunctionLike(n))return
   if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&
      (ts.isElementAccessExpression(n.left)||ts.isPropertyAccessExpression(n.left))&&ts.isIdentifier(n.left.expression)){
    const key=n.left.expression.text
    if(defs.has(key)){
     if(!writers.has(key))writers.set(key,new Set())
     writers.get(key).add(root)
    }
   }
   ts.forEachChild(n,x=>indexWrites(x,root))
  }
  for(const n of tree.statements)if(ts.isForOfStatement(n)&&!n.awaitModifier)indexWrites(n.statement,n)
  for(const name of names){
   for(const loop of writers.get(name)??[])if(!keep.has(loop)){keep.add(loop);visit(loop)}
   const n=defs.get(name)
   if(n&&!keep.has(n)){keep.add(n);visit(n)}
  }
  // Retain only explicitly exported shorthand entries of a single CommonJS object.
  let suffix=''
  const objects=tree.statements.filter(n=>ts.isExpressionStatement(n)&&ts.isBinaryExpression(n.expression)&&n.expression.left.getText()==='module.exports')
  if(objects.length===1&&objects[0].expression.operatorToken.kind===ts.SyntaxKind.EqualsToken){
   const rhs=objects[0].expression.right
   if(ts.isObjectLiteralExpression(rhs)&&rhs.properties.every(p=>ts.isShorthandPropertyAssignment(p))){
    const fields=rhs.properties.filter(p=>requested.includes(p.name.text)).map(p=>p.name.text)
    if(fields.length)suffix='\nmodule.exports={'+fields.join(',')+'};'
   }
  }
  const source=tree.statements.filter(n=>keep.has(n)).map(n=>{
   if(!ts.isExportDeclaration(n)||!n.exportClause||!ts.isNamedExports(n.exportClause))return descriptorText(n)
   const members=n.exportClause.elements.filter(x=>requested.includes(x.name.text)).map(x=>x.getText())
   return 'export '+(n.isTypeOnly?'type ':'')+'{'+members.join(',')+'}'+(n.moduleSpecifier?' from '+n.moduleSpecifier.getText():'')+';'
  }).join('\n')+suffix
  const code=ts.transpileModule(source,{fileName:path.replace(/\.m([jt])s$/,'.$1s'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,removeComments:true}}).outputText
  if(/\b(?:fetch|globalThis|eval|Function|WebAssembly)\b/.test(code)){
   // Data such as /failed to fetch/ is not a reference to a runtime API.
   const tree=ts.createSourceFile('slice.js',code,ts.ScriptTarget.Latest,true)
   if(tree.parseDiagnostics.length)throw Error()
   function check(node){
    if(ts.isRegularExpressionLiteral(node))return
    if(!node.getChildCount(tree)&&/\b(?:fetch|globalThis|eval|Function|WebAssembly)\b/.test(node.getText(tree)))throw Error()
    ts.forEachChild(node,check)
   }
   check(tree)
  }
  const result=/\bprocess\.(?:platform|env)\b/.test(code)?'const process={env:__fixtureEnv};\n'+code:code
  if(result===code&&/\bprocess\b/.test(code))throw Error()
  cache.set(key,result)
  return result
 }
 return (file,symbol,setup=[],flags=[],hooks=[],mocks=[])=>{
  const ids=new Map(),parts=[],used=[]
  const external=setup.filter(x=>x.spec).map(x=>({...x,target:resolve(x.from,x.spec)}))
  if(external.some(x=>!x.target))return
  let size=0
  function add(path,requested){
   // Keep parser classes and token identities shared across all generated imports.
   if(path==='@wordpress/hooks'&&hooks.length)requested=['applyFilters','addFilter']
   if(path==='antlr4ng')requested=['*runtime*']
   // A visitor and its parser must see the same constructor for instanceof.
   // Compile all public classes of a grammar together, once per guest.
   if(map.get(path)?.content.includes('antlr4ng')){
    const classes=ast(path)?.statements.filter(n=>ts.isClassDeclaration(n)&&n.name&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)).map(n=>n.name.text)??[]
    if(classes.length&&requested.every(k=>classes.includes(k)))requested=classes
   }
   requested=[...new Set([...requested,...external.filter(x=>x.target===path).map(x=>x.symbol)])]
   const key=JSON.stringify([path,requested])
   if(ids.has(key))return ids.get(key)
   if(parts.length>=40)return -1
   const targets=requested.length?barrels.select(path,requested):null
   if(targets){
    const id=parts.length
    ids.set(key,id);parts.push('');used.push(path)
    const body=targets.map(([name,target])=>{
     const prop=JSON.stringify(name)
     return 'Object.defineProperty(exports,'+prop+',{get:()=>load('+add(target,[name])+')['+prop+']});'
    })
    parts[id]='function(exports,load){'+body.join('')+'}'
    return id
   }
   let code
   try{code=compiled(path,requested)}catch{return -1}
   if(!code||(size+=code.length)>(used.includes('antlr4ng')?2600000:path==='moment-timezone'||used.includes('moment-timezone')?1600000:650000))return -1
   const id=parts.length
   ids.set(key,id);parts.push('');used.push(path)
   const refs=[]
   for(const m of code.matchAll(/\b(?:var|const|let) (\w+) = require\("([^"\n]+)"\)/g)){
    const [,local,spec]=m
    const mock=path===file.path&&mocks.find(([name])=>name===spec)
    if(mock){
     const fields=mock[1].map(([k,a,b])=>'['+JSON.stringify(k)+']:(x)=>'+JSON.stringify(a)+'+String(x)+'+JSON.stringify(b))
     if(mock[2]){
      const {key,items}=mock[2]
      if(items)fields.push('['+JSON.stringify(key)+']:'+JSON.stringify(items)+'.map(x=>new Proxy(x,{get(t,k){if(!Object.hasOwn(t,k))return unavailable();return t[k]},ownKeys(){return unavailable()},has(){return unavailable()}}))')
     }
     refs.push('if(s==='+JSON.stringify(spec)+')return new Proxy({'+fields.join(',')+'},{get(t,k){if(!Object.hasOwn(t,k))return unavailable();return t[k]}});')
     continue
    }
    const settings=path===file.path?flags.filter(f=>f.spec===spec):[]
    if(settings.length){
     if(settings.length!==1)return -1
     const {field,value}=settings[0]
     refs.push('if(s==='+JSON.stringify(spec)+')return new Proxy({['+JSON.stringify(field)+']:'+JSON.stringify(value)+'},{get(t,k){if(!Object.hasOwn(t,k))return unavailable();return t[k]}});')
     continue
    }
    const runtime=compatible(path,spec)
    const next=typeof runtime==='string'?runtime:!runtime?null:allowed.has(spec)||spec==='node:path'||spec==='path'?spec:resolve(path,spec)
    const props=[...new Set([...code.matchAll(new RegExp('\\b'+local.replaceAll('$','\\$')+'\\.(\\w+)','g'))].map(z=>z[1]))]
    if(next==='antlr4ng'&&props.length){
     const runtime=add(next,props)
     if(runtime>=0)refs.push('if(s==="antlr4ng")return new Proxy({},{get(_,key){return load('+runtime+')[key]}});')
     continue
    }
    if(next&&props.length){
     const target=add(next,props)
     if(target<0)continue
     // Preserve lazy loading at the original slice boundary. Grammars also
     // reference display-only modules during initialization. Resolve
     // their named imports only when the isolated parser actually reads one.
     if((code.includes('require("antlr4ng")')||target>=15)&&target>=0)refs.push('if(s==='+JSON.stringify(spec)+')return new Proxy({},{get(_,key){return load('+target+')[key]}});')
     else refs.push('if(s==='+JSON.stringify(spec)+')return load('+target+');')
    }
   }
   parts[id]='function(exports,load){const module={exports};function require(s){'+refs.join('')+'return new Proxy({},{get(){return unavailable(s)}})}\n'+code+'\n;if(module.exports!==exports)Object.assign(exports,module.exports)}'
   return id
  }
  if(add(file.path,[symbol,...setup.filter(x=>!x.spec).map(x=>x.symbol)])!==0)return
  if(external.some(x=>used.filter(p=>p===x.target).length!==1))return
  const hookModule=used.indexOf('@wordpress/hooks')
  if(hooks.length&&hookModule<0)return
  const registration=hooks.map(([name,ns,action])=>'load('+hookModule+').addFilter('+JSON.stringify(name)+','+JSON.stringify(ns)+','+action+');').join('')
  const config=registration+external.map(x=>'Object.defineProperty(entry,'+JSON.stringify(x.slot)+',{value:load('+used.indexOf(x.target)+')['+JSON.stringify(x.symbol)+']});').join('')
  return {used,program:'module.exports=(()=>{const parts=['+parts.join(',')+'],cache=[];function load(i){if(!cache[i]){const out={};cache[i]=new Proxy(out,{get(t,k){if(!Object.hasOwn(t,k))return unavailable();return t[k]}});if(i>=0)parts[i](out,load)}return cache[i]}const entry=load(0);'+config+'return entry})();'}
 }
}
