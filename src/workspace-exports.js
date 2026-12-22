import {posix} from 'node:path'
import ts from 'typescript'

export function workspaceIndex(files,paths){
 const packages=new Map(),outputs=new Map()
 for(const {path,content} of files){
  if(posix.basename(path)==='tsconfig.json'){
   const config=ts.parseConfigFileTextToJson(path,content)
   const {rootDir,outDir}=config.config?.compilerOptions??{}
   if(!config.error&&rootDir!==outDir&&[rootDir,outDir].every(v=>typeof v==='string'&&v&&!v.includes('..')&&!v.includes('\\')&&!posix.isAbsolute(v)&&!v.includes(':'))){
    const dir=posix.dirname(path)
    outputs.set(dir,{out:posix.join(dir,outDir)+'/',src:posix.join(dir,rootDir)})
   }
  }
  if(!/(^|\/)package\.json$/.test(path))continue
  try{
   const pkg=JSON.parse(content)
   if(typeof pkg.name==='string')packages.set(pkg.name,packages.has(pkg.name)?null:{pkg,path})
  }catch{}
 }
 function resolve(from,spec){
  let stem,manifest
  if(spec.startsWith('.'))stem=posix.join(posix.dirname(from),spec)
  else{
   const parts=spec.split('/')
   const name=parts.splice(0,spec.startsWith('@')?2:1).join('/')
   const item=packages.get(name)
   if(!item)return
   const {pkg,path}=item
   const sub=parts.length?'./'+parts.join('/') : '.'
   let value=pkg.exports?.[sub]??(sub==='.'?(pkg.exports??pkg.source??pkg.module??pkg.main):undefined)
   for(let depth=0;depth<3&&value&&typeof value==='object';depth++)value=value.source??value.import??value.default
   if(typeof value!=='string'||value.includes('..')||value.includes('*'))return
   const dir=posix.dirname(path),entry=posix.join(dir,value),mapping=outputs.get(dir)
   if(mapping&&entry.startsWith(mapping.out))stem=posix.join(mapping.src,entry.slice(mapping.out.length))
   else stem=posix.join(posix.dirname(path),value.replace(/^(?:\.\/)?(?:dist|lib|build|target(?:\/node)?)\//,'src/'))
   manifest=path
  }
  stem=stem.replace(/\.[cm]?js$/,'')
  const hits=['','.ts','.tsx','.js','.mts','.cts','.mjs','.cjs','/index.ts','/index.tsx','/index.js','/index.mts','/index.cts','/index.mjs','/index.cjs'].map(ext=>stem+ext).filter(p=>paths.has(p))
  if(hits.length===1)return {path:hits[0],manifest}
 }
 return resolve
}

function edges(f){
 const stars=[],names=new Set(),imports=[]
 const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return {stars,names,imports}
 for(const s of tree.statements){
  if(ts.isExportDeclaration(s)&&!s.isTypeOnly&&s.moduleSpecifier&&!s.exportClause)stars.push(s.moduleSpecifier.text)
  if(ts.isExportDeclaration(s)&&!s.isTypeOnly&&s.exportClause&&ts.isNamedExports(s.exportClause)){
   for(const item of s.exportClause.elements)if(!item.isTypeOnly&&item.name.text!=='default')names.add(item.name.text)
  }
  if(ts.isImportDeclaration(s)&&!s.importClause?.isTypeOnly){
   const symbols=s.importClause?.namedBindings?.elements?.filter(x=>!x.isTypeOnly).map(x=>(x.propertyName??x.name).text)
   if(symbols?.length)imports.push([s.moduleSpecifier.text,symbols])
  }
  if(!s.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))continue
  if(ts.isFunctionDeclaration(s)||ts.isClassDeclaration(s)||ts.isEnumDeclaration(s))names.add(s.name?.text)
  if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)if(ts.isIdentifier(d.name))names.add(d.name.text)
 }
 return {stars,names,imports}
}

// Only use a unique declaration reachable through actual star exports.
// Preserve provenance so execution reports name the real source modules.
export function barrelResolver(files,map){
 const resolve=workspaceIndex(files,map),cache=new Map()
 function find(path,name,seen){
  if(seen.has(path)||seen.size>=680||!map.has(path))return []
  seen.add(path)
  if(!cache.has(path))cache.set(path,edges(map.get(path)))
  const {stars,names}=cache.get(path)
  if(names.has(name))return [path]
  return stars.flatMap(spec=>find(resolve(path,spec)?.path,name,seen))
 }
 return {resolve,select(path,names){
  if(!map.get(path)?.content.match(/export\s+\*\s+from/))return
  const result=[]
  for(const name of names){
   const matches=find(path,name,new Set())
   if(matches.length!==1||matches[0]===path)return
   result.push([name,matches[0]])
  }
  return result
 }}
}

// Inspect enumerated workspace paths only. Stage just the imports and barrel
// chains needed by named imports. Never install or execute project packages.
export async function expandWorkspace(paths,selected,load,add){
 const manifests=new Map()
 for(const key of [...paths.keys()].filter(k=>/(^|\/)package\.json$/.test(k)).sort().slice(0,500)){
  const f=await load(key)
  if(f)manifests.set(key,f)
 }
 for(const path of [...manifests.keys()]){
  const config=posix.join(posix.dirname(path),'tsconfig.json')
  if(paths.has(config)){const f=await load(config);if(f)manifests.set(config,f)}
 }
 const resolve=workspaceIndex(manifests.values(),paths)
 const parsed=new Map(),queued=new Set()
 const queue=[...selected.values()].filter(f=>!f.path.endsWith('.json')&&/from\s*['"]@/.test(f.content))
 async function trace(path,name,seen){
  if(!path||seen.has(path)||seen.size>=600||parsed.size>=1400)return []
  seen.add(path)
  if(!parsed.has(path)){
   const f=selected.get(path)??await load(path)
   if(!f)return []
   if(!/export\s+\*/.test(f.content)&&!f.content.includes(name))return []
   parsed.set(path,edges(f))
  }
  const e=parsed.get(path)
  if(e.names.has(name))return [[path]]
  const matches=[]
  for(const spec of e.stars){
   const next=resolve(path,spec)
   if(!next)continue
   for(const tail of await trace(next.path,name,seen))matches.push([path,...(next.manifest?[next.manifest]:[]),...tail])
  }
  return matches
 }
 for(const f of queue){
  if(queued.has(f.path)||selected.size>=680)continue
  queued.add(f.path)
  const tree=edges(f)
  for(const [spec,names] of tree.imports){
   const ref=resolve(f.path,spec)
   if(!ref||(!ref.manifest&&!parsed.has(f.path)))continue
   for(const name of names.slice(0,20)){
    const matches=await trace(ref.path,name,new Set())
    if(matches.length!==1)continue
    for(const path of [...(ref.manifest?[ref.manifest]:[]),...matches[0]]){
     await add(path,true)
     const x=selected.get(path)
     if(x&&path===matches[0].at(-1)&&!queued.has(path))queue.push(x)
    }
   }
  }
 }
}
