import {projectScope,skipTree} from './project-scope.js'
import {readdir,lstat,readFile} from 'node:fs/promises'
import {join,posix} from 'node:path'
import {createReadStream} from 'node:fs'
import {createGunzip} from 'node:zlib'

const supported=p=>!p.endsWith('.d.ts')&&(/\.[cm]?[jt]sx?$/.test(p)||/(^|\/)(package|tsconfig[^/]*|jsconfig)\.json$/.test(p))
const ignore=name=>['.','..','.git','node_modules','.next','.mr-bugsy'].includes(name)||name.startsWith('.env')||name.includes('\\')
export async function wholeProject(root){
 const seen=new Set(),files=[],assets=new Map(),imports=new Set()
 function remember(path,value){
  if(path.endsWith('.json')&&!supported(path)&&!path.split('/').some(ignore)&&!/(?:secret|credential|private|token|password|lock\.json)/i.test(path)){
   if(assets.has(path))throw Error('Duplicate JSON asset')
   if(value!==null&&((bytes+=Buffer.byteLength(value))>768*1024*1024))throw Error('Full project exceeds the 768 MiB source budget.')
   assets.set(path,value)
  }
 }
 let bytes=0,skipped=0
 function add(path,content){
  if(!supported(path)||path.split('/').some(x=>!x||ignore(x))||typeof content!=='string'||seen.has(path))throw Error('Invalid or duplicate source entry')
  if((bytes+=Buffer.byteLength(content))>768*1024*1024)throw Error('Full project exceeds the 768 MiB source budget. No partial result returned.')
  if(!path.endsWith('.json'))for(const [,rel] of content.matchAll(/\bfrom\s*['"](\.{1,2}\/[\w.\/-]+\.json)['"]/g))imports.add(posix.join(posix.dirname(path),rel))
  seen.add(path)
  files.push({path,content})
 }
 async function walk(prefix){
  const entries=await readdir(join(root,prefix),{withFileTypes:true})
  if(prefix&&skipTree(join(root,prefix),entries.map(e=>e.name)))return
  for(const e of entries){
   if(e.isSymbolicLink()||ignore(e.name))continue
   const path=prefix+e.name
   if(e.isDirectory())await walk(path+'/')
   else if(e.isFile()&&!supported(path))remember(path,null)
   else if(e.isFile()&&supported(path)){
    const data=await readFile(join(root,path))
    if(data.length>16777216){skipped++;continue}
    let content
    try{content=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(data)}catch{skipped++;continue}
    add(path,content)
   }
  }
 }
 const info=await lstat(root)
 if(info.isDirectory()){root=(await projectScope(root)).root;await walk('')}
 else if(info.isFile()&&root.endsWith('.jsonl.gz')){
  const stream=createReadStream(root)
  const gz=createGunzip()
  stream.on('error',err=>gz.destroy(err))
  // JSONL records end at LF only. Unicode line separators can legally
  // occur in strings and must not be interpreted as record boundaries.
  const decoder=new TextDecoder('utf8',{fatal:true,ignoreBOM:true})
  let pending=''
  function consume(line){
   const {path,content}=JSON.parse(line)
   if(typeof path==='string'&&!supported(path)&&path.endsWith('.json')&&typeof content==='string'&&Buffer.byteLength(content)<=262144)remember(path,content)
   else add(path,content)
  }
  try{
   for await(const chunk of stream.pipe(gz)){
    const text=pending+decoder.decode(chunk,{stream:true})
    let start=0,end
    while((end=text.indexOf('\n',start))!==-1){
     consume(text.slice(start,end))
     start=end+1
    }
    pending=text.slice(start)
    if(pending.length>104857600)throw Error('Source index record too large')
   }
   pending+=decoder.decode()
   if(pending)consume(pending)
  }finally{stream.destroy();gz.destroy()}
 }else throw Error('Select a source directory or a local .jsonl.gz project index.')
 if(!files.length)throw Error('No supported JavaScript or TypeScript source files found.')
 for(const path of imports){
  if(!assets.has(path)||seen.has(path))continue
  let content=assets.get(path)
  if(content===null){
   const file=join(root,path)
   const stat=await lstat(file)
   if(!stat.isFile()||stat.size>262144){skipped++;continue}
   content=await readFile(file,'utf8')
  }
  if(Buffer.byteLength(content)>262144||path.split('/').some(x=>!x||ignore(x))){skipped++;continue}
  try{JSON.parse(content)}catch{skipped++;continue}
  if(assets.get(path)===null&&(bytes+=Buffer.byteLength(content))>768*1024*1024)throw Error('Full project exceeds the 768 MiB source budget.')
  files.push({path,content})
 }
 Object.defineProperty(files,'skippedSources',{value:skipped})
 return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
}
