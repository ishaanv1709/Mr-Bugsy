import {testAliases} from './test-aliases.js'
import {workspaceIndex} from './workspace-exports.js'
import {posix} from 'node:path'
import ts from 'typescript'

// Some monorepo tests import a sibling compiler project by its directory.
// Never infer a root from a basename or override an explicit resolution.
export function projectReferenceLookup(files,locate){
 const alias=testAliases(files,locate)
 const roots=[],external=new Set()
 for(const f of files){
  if(/(^|\/)package\.json$/.test(f.path)){
   try{
    const pkg=JSON.parse(f.content)
    for(const field of ['dependencies','devDependencies','optionalDependencies','peerDependencies']){
     for(const name of Object.keys(pkg[field]??{}))external.add(name)
    }
   }catch{}
  }
  if(!/(^|\/)tsconfig\.json$/.test(f.path))continue
  const parsed=ts.parseConfigFileTextToJson(f.path,f.content)
  if(parsed.error||!Array.isArray(parsed.config?.references))continue
  for(const ref of parsed.config.references){
   if(typeof ref?.path!=='string'||!/^\.\/[\w-]+(?:\/[\w-]+)*$/.test(ref.path))continue
   const dir=posix.dirname(f.path)
   roots.push({dir:dir==='.'?'':dir+'/',prefix:ref.path.slice(2)+'/'})
  }
 }
 const workspace=workspaceIndex(files,new Set(files.map(f=>f.path)))
 return (from,spec)=>{
  const configured=alias(from,spec)
  if(configured)return configured
  const direct=locate(from,spec)
  if(direct?.length||!spec)return direct
  const mapped=workspace(from,spec)
  if(mapped?.manifest)return [mapped.path]
  if(!roots.length||external.has(spec.split('/')[0])||!/^([\w-]+\/)+[\w.-]+$/.test(spec))return direct
  const hits=new Set()
  for(const {dir,prefix} of roots){
   if(!from.startsWith(dir)||!spec.startsWith(prefix))continue
   const relative=posix.relative(posix.dirname(from),dir+spec)
   for(const hit of locate(from,'./'+relative)??[])hits.add(hit)
  }
  return hits.size?[...hits]:direct
 }
}
