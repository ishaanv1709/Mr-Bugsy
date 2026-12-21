import {readdir,readFile,lstat} from 'node:fs/promises'
import {join,posix} from 'node:path'

// Keep the ordinary review sample intact. Additional sources are only used by
// approved replay, and must be files enumerated under the selected root.
export async function replaySources(root,skip){
 const paths=new Map()
 let visits=0
 async function walk(rel,depth){
  if(depth>30)return
  for(const ent of await readdir(join(root,rel),{withFileTypes:true})){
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
 let total=0
 async function add(key){
  if(!paths.has(key)||result.has(key)||result.size>=600||total>=24000000)return
  try{
   const p=paths.get(key),s=await lstat(p)
   if(!s.isFile()||s.size>100000)return
   const content=await readFile(p,'utf8')
   total+=s.size
   result.set(key,{path:key,content})
  }catch{}
 }
 const ordered=[...paths.keys()].sort()
 if(ordered.length>600){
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
    for(const r of roots)for(const stem of new Set([r,r.replace(/\.js$/,'')]))for(const e of ['','.ts','.tsx','.js','.jsx','/index.ts','/index.tsx'])if(paths.has(stem+e))await add(stem+e)
   }
  }
 }
 for(const key of ordered){if(result.size>=600)break;await add(key)}
 return [...result.values()]
}
function score(k){return (/format|price|quantity|billing|util|helper|label|title|badge|message|text|invoice|amount|currency/i.test(k)?0:1000)+k.length}
