import {lstat,readdir,realpath} from 'node:fs/promises'
import {homedir,tmpdir} from 'node:os'
import {basename,dirname,isAbsolute,join,parse,relative,resolve,sep} from 'node:path'

const markers=/^(?:\.git|package\.json|pnpm-workspace\.yaml|pyproject\.toml|requirements\.txt|setup\.py|Cargo\.toml|go\.mod|composer\.json|pom\.xml|Gemfile|build\.gradle(?:\.kts)?|Package\.swift|pubspec\.yaml|.*\.(?:sln|csproj))$/i
const artifact=/^(?:node_modules|site-packages|dist-packages|__pycache__|\.venv|\.git|\.mr-bugsy|\.next|vendor|\.cache|dist|build)$/i
const projectFiles=/^(?:index\.html?|main\.(?:py|js|ts|go)|app\.(?:py|js|ts|tsx)|manage\.py)$/i
const outside=(root,target)=>{const path=relative(root,target);return isAbsolute(path)||path==='..'||path.startsWith('..'+sep)}
const broad=p=>[parse(p).root,homedir(),tmpdir()].some(x=>relative(p,x)==='')
const needed='Choose the project most recently built or discussed in this conversation. Pass its folder as source or supply active_file from that project. Never scan a drive or choose by timestamps. If unclear, ask which project by name.'
const marker=names=>names.some(n=>markers.test(n))
const env=names=>names.includes('pyvenv.cfg')||names.includes('conda-meta')
const namesOf=async dir=>(await readdir(dir,{withFileTypes:true})).filter(e=>!e.isSymbolicLink()).map(e=>e.name)
export function skipTree(dir,names){
 if(artifact.test(basename(dir))||env(names))return 'environment or dependencies'
 if(names.includes('.git'))return 'nested project'
}

// The agent supplies a path from its current conversation, never chat history.
// Walk upward only from that file. No discovery by scanning sibling projects.
export async function projectScope(source,activeFile){
 if(!source)throw Error(needed)
 const requested=resolve(source)
 if(!activeFile&&broad(requested))throw Error(needed)
 const base=await realpath(requested)
 if(!(await lstat(base)).isDirectory())throw Error(needed)
 let root=base,selection='project folder'
 if(activeFile){
  const path=resolve(requested,activeFile)
  if(outside(requested,path))throw Error('Active file outside the supplied folder. '+needed)
  let current=requested
  for(const part of relative(requested,path).split(sep)){
   current=join(current,part)
   if(artifact.test(part)||(await lstat(current)).isSymbolicLink())throw Error('Use a saved project source file, not a link or dependency.')
  }
  const file=await realpath(path)
  if(outside(base,file)||!(await lstat(file)).isFile())throw Error(needed)
  let candidate,entry
  for(let dir=dirname(file);!outside(base,dir)&&!broad(dir);dir=dirname(dir)){
   const names=await namesOf(dir)
   if(env(names))throw Error('The active file belongs to a runtime environment. '+needed)
   if(!candidate&&marker(names))candidate=dir
   if(!entry&&names.some(n=>projectFiles.test(n)))entry=dir
   if(dir===base||names.includes('.git'))break
  }
  root=candidate||entry||base
  selection='active file'
 }
 if(broad(root)||artifact.test(basename(root)))throw Error(needed)
 const list=await readdir(root,{withFileTypes:true})
 const names=list.filter(e=>!e.isSymbolicLink()).map(e=>e.name)
 if(env(names))throw Error(needed)
 const standalone=marker(names)
 const dirs=list.filter(e=>e.isDirectory()&&!artifact.test(e.name)&&!e.name.startsWith('.'))
 if(!standalone&&dirs.length>64)throw Error(needed)
 if(!activeFile||!standalone){
  let children=0
  for(const dir of dirs.slice(0,65)){
   const inner=await namesOf(join(root,dir.name)).catch(()=>[])
   if(env(inner))continue
   if(inner.includes('.git')&&!activeFile)throw Error('Another repository is nested here. '+needed)
   if(marker(inner)||inner.some(n=>projectFiles.test(n)))children++
  }
  if(!standalone&&children>1&&!names.some(n=>projectFiles.test(n)))throw Error('Multiple projects share this folder. '+needed)
 }
 return {root,selection,project:basename(root)}
}
