import {checkDependencies} from './workflow-gate.js'
import {formContracts} from './form-contracts.js'
import ts from 'typescript'
import {posix as path} from 'node:path'
import {createHash} from 'node:crypto'

const extensions=['','.ts','.tsx','.js','.jsx','.mjs','.cjs','.mts','.cts','.json','.d.ts']
const inside=p=>p!== '..'&&!p.startsWith('../')&&!p.startsWith('/')
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16)
const code=/\.[cm]?[jt]sx?$/
const scriptsOnly=/^(?:prettier|eslint|biome|tsc|xo|stylelint|echo)(?:\s|$)/
function read(text){
 try{return JSON.parse(text)}catch{return null}
}
function scriptGraph(scripts,key,stack=[]){
 if(stack.includes(key))return 'cycle'
 const cmd=scripts[key]
 if(typeof cmd!=='string')return 'missing'
 if(stack.length>20)return 'unknown'
 const ref=/^(?:npm run|pnpm(?: run)?|yarn(?: run)?|bun run)\s+([\w:.-]+)$/.exec(cmd.trim())
 if(ref&&Object.hasOwn(scripts,ref[1]))return scriptGraph(scripts,ref[1],[...stack,key])
 if(/(?:^|\s)(?:vitest|jest|mocha|ava|tap|playwright|cypress|node --test)(?:\s|$)/.test(cmd))return 'test runner'
 if(!/[|&;\x60$]/.test(cmd)&&scriptsOnly.test(cmd.trim()))return 'static only'
 return 'unknown'
}
function aliasPaths(config,spec){
 const opts=config?.compilerOptions
 if(!opts?.paths)return []
 const matches=[]
 for(const [pattern,targets] of Object.entries(opts.paths)){
  if(!Array.isArray(targets)||targets.length>20)continue
  const [pre,end]=pattern.split('*')
  if(end===undefined?spec!==pre:!spec.startsWith(pre)||!spec.endsWith(end))continue
  for(const t of targets)if(typeof t==='string')matches.push(path.join(typeof opts.baseUrl==='string'?opts.baseUrl:'.',t.replace('*',spec.slice(pre.length,spec.length-(end?.length??0)))))
 }
 return matches
}
export function moduleIndex(files){
 const map=new Map(files.map(f=>[f.path,f]))
 const configs=new Map()
 for(const f of files)if(/(^|\/)(js|ts)config.json$/.test(f.path)){
  const v=ts.parseConfigFileTextToJson(f.path,f.content)
  if(!v.error)configs.set(path.dirname(f.path),v.config)
 }
 const parsed=new Map()
 function ast(p){
  if(!parsed.has(p)&&map.has(p))parsed.set(p,ts.createSourceFile(p,map.get(p).content,ts.ScriptTarget.Latest,true))
  return parsed.get(p)
 }
 function locate(from,spec){
  let d=path.dirname(from)
  while(!configs.has(d)&&d!=='.'&&d!=='/')d=path.dirname(d)
  const roots=spec.startsWith('.')?[path.join(path.dirname(from),spec)]:aliasPaths(configs.get(d),spec).map(p=>path.join(d,p))
  if(!roots.length&&typeof configs.get(d)?.compilerOptions?.baseUrl==='string'&&!spec.startsWith('@')&&!spec.includes(':')){
   const p=path.join(d,configs.get(d).compilerOptions.baseUrl,spec)
   if(map.has(p)||[...map.keys()].some(k=>k.startsWith(p+'/')||k.startsWith(p+'.')))roots.push(p)
  }
  if(!roots.length)return null
  const hits=new Set()
  for(const root of roots.filter(inside)){
   if(map.has(root)&&/\.[cm]?[jt]sx?$/.test(root)){hits.add(root);continue}
   for(const stem of [root,root+'/index',...(/\.m?js$/.test(root)?[root.replace(/\.m?js$/,'')]:[])]){
    for(const ext of extensions)if(map.has(stem+ext))hits.add(stem+ext)
   }
  }
  const runtime=[...hits].filter(k=>!k.endsWith('.d.ts'))
  return runtime.length?runtime:[...hits]
 }
 return {ast,locate,map}
}
function symbols(tree){
 const names=new Set()
 let open=false
 if(!tree||tree.parseDiagnostics.length)return null
 for(const node of tree.statements){
  if(ts.isExportDeclaration(node)){
   if(!node.exportClause||!ts.isNamedExports(node.exportClause)){open=true;continue}
   for(const e of node.exportClause.elements)names.add(e.name.text)
  }else if(ts.isExportAssignment(node))names.add('default')
  else if(node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){
   if(node.modifiers.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword))names.add('default')
   else if(node.name)names.add(node.name.text)
   else if(ts.isVariableStatement(node))for(const d of node.declarationList.declarations){
    if(ts.isIdentifier(d.name))names.add(d.name.text)
    else open=true
   }
  }
 }
 return open||!names.size?null:names
}
const flatten=(x,depth=0)=>depth>8?[]:typeof x==='string'?[x]:x&&typeof x==='object'?Object.values(x).slice(0,80).flatMap(v=>flatten(v,depth+1)):[]
export function bindProject(files){
 const {ast,locate,map}=moduleIndex(files)
 const seen=new Set(),rows=[],exports=new Map()
 const limited=!!(files.coverage?.truncated||files.coverage?.failedEntries)
 let omitted=0
 function add(kind,site,target,status,detail){
  const key=hash(JSON.stringify([kind,site,target]))
  if(seen.has(key))return
  seen.add(key)
  if(rows.length>=4000){omitted++;return}
  rows.push({key,kind,site,target:target.slice(0,190),status,detail})
 }
 for(const {path:p,content} of files){
  if(/(^|\/)package\.json$/.test(p)){
   const pkg=read(content)
   if(!pkg||typeof pkg!=='object')continue
   const scripts=pkg.scripts??{}
   for(const [name,cmd] of Object.entries(scripts)){
    if(typeof cmd!=='string')continue
    if(name==='test'){
     const kind=scriptGraph(scripts,name)
     add('test command',p,'scripts.test',kind==='static only'||kind==='cycle'?'different':kind==='test runner'?'consistent':'unresolved',kind==='static only'?'The test command ends in a static tool. Add an executable behavior test to the release check.':kind)
    }
    for(const m of cmd.matchAll(/(?:^|[\s;&|])(?:npm run(?:-script)?|yarn run|pnpm run|bun run)\s+([\w:.-]+)/g)){
     const k=m[1]
     if(!/^[\w]/.test(k))continue
     add('script reference',p+'#'+name,k,Object.hasOwn(scripts,k)?'consistent':/--if-present|--workspace|--prefix/.test(cmd)?'unresolved':'different','Resolve the delegated script in the same package.')
    }
   }
   for(const name of ['main','module','types','typings','exports','bin']){
    for(const target of flatten(pkg[name])){
     if(!target||target.includes('*')||target.includes(':'))continue
     const dest=path.join(path.dirname(p),target)
     if(!inside(dest))continue
     const found=map.has(dest)||(!path.extname(dest)&&extensions.some(ext=>map.has(dest+ext)))
     add('package entry',p+'#'+name,target,found?'consistent':'unresolved','Confirm this entry exists in the published archive. Build output may be generated.')
    }
   }
  }
  if(/(^|\/)readme\.mdx?$/i.test(p)){
   const pack=map.get(path.join(path.dirname(p),'package.json'))
   const pkg=pack&&read(pack.content)
   if(pkg)for(const m of content.matchAll(/(?:^|\n)[ \t>]*[$]?\s*(npm|pnpm|yarn|bun) run ([\w:.-]+)/g)){
    if(!/^\w/.test(m[2]))continue
    add('documented command',p+':'+content.slice(0,m.index).split('\n').length,m[2],Object.hasOwn(pkg.scripts??{},m[2])?'consistent':'unresolved','Check the documented working directory against the package scripts.')
   }
  }
  if(/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p))checkDependencies(p,content,add)
  if(!code.test(p)||/\.d\.ts$/.test(p))continue
  const tree=ast(p)
  if(tree.parseDiagnostics.length)continue
  if(content.includes('<input')||content.includes('<textarea')||content.includes('<select'))for(const r of formContracts(tree))add(r.kind,r.site,r.target,r.status,r.detail)
  function checkRequire(n){
   if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='require'&&n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])){
    const spec=n.arguments[0].text
    const found=locate(p,spec)
    if(found)add('CommonJS connection',p+':'+(tree.getLineAndCharacterOfPosition(n.getStart()).line+1),spec,found.length===1?'consistent':'unresolved',found.length===1?'Resolved to '+found[0]:'Review generated and unresolved modules.')
   }
   ts.forEachChild(n,checkRequire)
  }
  if(content.includes('require('))checkRequire(tree)
  for(const node of tree.statements){
   if(!(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))||!node.moduleSpecifier||!ts.isStringLiteral(node.moduleSpecifier))continue
   const spec=node.moduleSpecifier.text
   if(!spec||/[?#]/.test(spec)||/\.(png|svg|css|scss|gif|woff2?|jpg|jpeg|mdx?)$/i.test(spec))continue
   const hits=locate(p,spec)
   if(!hits)continue
   const site=p+':'+(tree.getLineAndCharacterOfPosition(node.getStart()).line+1)
   let status=hits.length===1?'consistent':'unresolved'
   let detail=hits.length===1?'Resolved to '+hits[0]:hits.length?'Multiple possible implementations':'No implementation in sampled source'
   if(hits.length===1&&code.test(hits[0])&&ts.isImportDeclaration(node)){
    if(!exports.has(hits[0]))exports.set(hits[0],symbols(ast(hits[0])))
    const available=exports.get(hits[0])
    const clause=node.importClause,b=clause?.namedBindings
    if(available&&b&&ts.isNamedImports(b)&&!clause.isTypeOnly){
     const missing=b.elements.filter(e=>!e.isTypeOnly).map(e=>(e.propertyName??e.name).text).filter(x=>!available.has(x))
     if(missing.length){status=limited?'unresolved':'different';detail=hits[0]+' has no explicit export for '+missing.join(', ').slice(0,160)+'. Check barrel exports and generated declarations.'}
    }
   }
   add('module connection',site,spec,status,detail)
  }
 }
 const summary={matched:rows.filter(x=>x.status!=='unresolved').length,consistent:0,different:0,unresolved:0,omitted}
 for(const row of rows)summary[row.status]++
 return {summary,rows,scope:'Static checks on sampled files. A resolved reference does not execute the target. Separate from the 60 behavioral controls.'}
}
