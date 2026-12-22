import ts from 'typescript'
import {readFileSync} from 'node:fs'
import {moduleIndex} from './bind-project.js'

// No repository-controlled path is read from disk. Library code also runs in QuickJS.
const pins=new Map([['escape-string-regexp','5.0.0'],['@sindresorhus/transliterate','3.0.0']])
function library(name){
 const files=name==='escape-string-regexp'?['index.js']:['index.js','replacements.js','locale-replacements.js']
 // QuickJS rejects the literal hyphen in this v-mode alternative. The
 // pinned locale pattern uses no set operations, so u is equivalent here.
 const root=import.meta.resolve(name)
 return files.map(path=>({path,content:readFileSync(new URL(path,root),'utf8').replace('(?<suffix>-|$)/v','(?<suffix>-|$)/u')}))
}
export function bundle(file,files){
 if(!file||!file.content.includes('import '))return
 try{
  const modules=[],ids=new Map(),used=[],resolvers=new Map()
  let bytes=0
  function visit(f,scope,group){
   const key=JSON.stringify([scope,f.path])
   if(ids.has(key))return ids.get(key)
   const id=modules.length
   if(id>=24||(bytes+=f.content.length)>400000)throw Error()
   ids.set(key,id)
   modules.push('')
   const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
   if(tree.parseDiagnostics.length)throw Error()
   const refs=[]
   for(const stmt of tree.statements){
    if(!ts.isImportDeclaration(stmt)&&!ts.isExportDeclaration(stmt)||!stmt.moduleSpecifier||stmt.isTypeOnly||stmt.importClause?.isTypeOnly)continue
    const spec=stmt.moduleSpecifier.text
    let next
    if(!scope&&pins.has(spec)){
     const pkg=group.filter(x=>/(^|\/)package\.json$/.test(x.path)&&f.path.startsWith(x.path.slice(0,-12))).sort((a,b)=>b.path.length-a.path.length)[0]
     const version=pins.get(spec)
     if(![version,'^'+version,'~'+version].includes(JSON.parse(pkg.content).dependencies?.[spec]))throw Error()
     const lib=library(spec)
     used.push(spec+'@'+version)
     next=visit(lib[0],spec,lib)
    }else{
     if(!spec.startsWith('.'))throw Error()
     if(!resolvers.has(scope))resolvers.set(scope,moduleIndex(group))
     const matches=resolvers.get(scope).locate(f.path,spec)
     if(matches?.length!==1)throw Error()
     next=visit(group.find(x=>x.path===matches[0]),scope,group)
    }
    refs.push('if(name==='+JSON.stringify(spec)+')return get('+next+');')
   }
   const body=ts.transpileModule(f.content,{fileName:f.path,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,removeComments:true}}).outputText
   modules[id]='function(module,exports,get){function require(name){'+refs.join('')+'throw Error()}\n'+body+'\n}'
   return id
  }
  visit(file,'',files)
  return {used,program:'module.exports=(()=>{const parts=['+modules.join(',')+'],cache=[];function get(i){if(!cache[i]){const mod=cache[i]={exports:{}};parts[i](mod,mod.exports,get)}return cache[i].exports}return get(0)})();'}
 }catch{return null}
}

// Accept JSON data only. Neither objects nor callbacks from the guest reach Intl.
export function formatRequest(raw){
 if(raw.length>1200)throw Error()
 const [number,locale,options]=JSON.parse(raw)

 const tags=locale===null?['en-US']:[locale].flat()
 if(tags.length>4||tags.some(v=>typeof v!=='string'||v.length>48))throw Error()
 if(options==='lower'&&typeof number==='string')return number.toLocaleLowerCase(tags)
 if(!Number.isFinite(number))throw Error()
 const safe=Object.create(null)
 for(const [k,v] of Object.entries(options??{})){
  if(k==='notation'&&['standard','compact','scientific','engineering'].includes(v)||k==='compactDisplay'&&['long','short'].includes(v)){safe[k]=v;continue}
   if(k==='roundingMode'&&v==='trunc'){safe[k]=v;continue}
  if(!['minimumFractionDigits','maximumFractionDigits','minimumSignificantDigits','maximumSignificantDigits','useGrouping','minimumIntegerDigits'].includes(k)||!['boolean','number'].includes(typeof v))throw Error()
  safe[k]=v
 }
 return number.toLocaleString(tags,safe)
}
