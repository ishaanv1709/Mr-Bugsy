import {projectScope,skipTree} from './project-scope.js'
import {expandWorkspace} from './workspace-exports.js'
import {sourceRoot} from './source-root.js'
import {readdir,readFile,lstat} from 'node:fs/promises'
import {join,posix} from 'node:path'

// Keep the ordinary review sample intact. Additional sources are only used by
// approved replay, and must be files enumerated under the selected root.
export async function replaySources(root,skip){
 root=(await projectScope(root)).root
 const paths=new Map()
 let visits=0
 async function walk(rel,depth){
  if(depth>30)return
  const entries=await readdir(join(root,rel),{withFileTypes:true})
  if(rel&&skipTree(join(root,rel),entries.map(e=>e.name)))return
  for(const ent of entries){
   if(++visits>70000)return
   const name=ent.name
   if(ent.isSymbolicLink()||skip.has(name)||/^\.env/i.test(name)||name.includes('\\'))continue
   const key=posix.join(rel,name)
   if(ent.isDirectory())await walk(key,depth+1).catch(()=>{})
   else if(ent.isFile()&&(/\.[cm]?[jt]sx?$/.test(name)||/^(package|tsconfig|jsconfig)\.json$/.test(name)))paths.set(key,join(root,key))
  }
 }
 await walk('',0)
 const result=new Map()
 // Small projects include the full eligible source set. Larger ones reserve
 // extra slots specifically for imports of already selected modules.
 const ceiling=680
 let total=0
 async function add(key,dependency=false){
  if(!paths.has(key)||result.has(key)||result.size>=ceiling||total>=24000000)return
  try{
   const p=paths.get(key),s=await lstat(p)
   if(!s.isFile()||s.size>(dependency?384000:100000)||total+s.size>24000000)return
   const content=await readFile(p,'utf8')
   total+=s.size
   result.set(key,{path:key,content})
  }catch{}
 }
 const ordered=[...paths.keys()].sort()
 if(ordered.length>ceiling){
  for(const p of ['package.json','tsconfig.json','jsconfig.json'])await add(p)
  for(const key of ordered.filter(k=>/\.(test|spec)\.[jt]sx?$|\/__tests__\//.test(k)).sort((a,b)=>score(a)-score(b)).slice(0,120))await add(key)
  for(const key of ordered.filter(k=>/\.[jt]sx$/.test(k)&&!/\.(test|spec|stories)\./.test(k)).sort((a,b)=>score(a)-score(b)).slice(0,120))await add(key)
  for(const {content,path} of result.values()){
   if(result.size>=560)break
   for(const [,spec] of content.matchAll(/(?:from\s*|require\(\s*)['"]([^'"]+)['"]/g)){
    const roots=[]
    if(spec.startsWith('.'))roots.push(posix.join(posix.dirname(path),spec))
    else if(/^[@~]\//.test(spec)){
     const parts=path.split('/').slice(0,-1)
     for(let n=parts.length;n>=0;n--)for(const d of ['','src'])roots.push(posix.join(...parts.slice(0,n),d,spec.slice(2)))
    }else if(spec.startsWith('@')){
     const [,pkg,...rest]=spec.split('/')
     if(pkg)for(const d of ['','src'])roots.push(posix.join('packages',pkg,d,...rest))
    }
    for(const r of roots)for(const stem of new Set([r,r.replace(/\.js$/,'')]))for(const e of ['','.ts','.tsx','.js','.jsx','/index.ts','/index.tsx'])if(paths.has(stem+e))await add(stem+e,true)
   }
  }
 }
 for(const key of ordered){if(result.size>=(ordered.length>ceiling?600:ceiling))break;await add(key)}
 if(ordered.length>ceiling){
  let budget=8000000,reads=0
  const cache=new Map()
  await expandWorkspace(paths,result,async key=>{
   if(cache.has(key))return cache.get(key)
   const p=paths.get(key)
   if(!p||++reads>1800)return
   try{
    const st=await lstat(p)
    if(!st.isFile()||st.size>100000||st.size>budget)return
    budget-=st.size
    const item={path:key,content:await readFile(p,'utf8')}
    cache.set(key,item)
    return item
   }catch{}
  },add)
 }
 const weights=new Map()
 for(const {path,content} of result.values()){
  const stem=path.replace(/\.(spec|test)\.[cm]?[jt]sx?$/,'')
  if(stem!==path)weights.set(stem,content.split('expect(').length-1)
 }
 const priority=p=>weights.get(p.slice(0,p.lastIndexOf('.')))??0
 const sources=[...result.values()].sort((a,b)=>priority(b.path)-priority(a.path)||a.path.localeCompare(b.path))
 for(const {path,content} of sources){
  if(result.size>=ceiling)break
  for(const [,spec] of content.matchAll(/(?:from\s*|require\(\s*)['"]([^'"]+)['"]/g)){
   const root=sourceRoot(path,spec)
   if(root)for(const ext of ['.ts','.tsx','.js','.jsx','/index.ts','/index.tsx'])await add(root+ext,true)
  }
 }
 return [...result.values()]
}
function score(k){return (/format|price|quantity|billing|util|helper|label|title|badge|message|text|invoice|amount|currency/i.test(k)?0:1000)+k.length}
