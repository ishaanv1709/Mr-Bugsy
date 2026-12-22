import {readdir,lstat,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createReadStream} from 'node:fs'
import {createGunzip} from 'node:zlib'

const supported=p=>!p.endsWith('.d.ts')&&(/\.[cm]?[jt]sx?$/.test(p)||/(^|\/)(package|tsconfig[^/]*|jsconfig)\.json$/.test(p))
const ignore=name=>['.','..','.git','node_modules','.next','.mr-bugsy'].includes(name)||name.startsWith('.env')||name.includes('\\')
export async function wholeProject(root){
 const seen=new Set(),files=[]
 let bytes=0,skipped=0
 function add(path,content){
  if(!supported(path)||path.split('/').some(x=>!x||ignore(x))||typeof content!=='string'||seen.has(path))throw Error('Invalid or duplicate source entry')
  if((bytes+=Buffer.byteLength(content))>768*1024*1024)throw Error('Full project exceeds the 768 MiB source budget. No partial result returned.')
  seen.add(path)
  files.push({path,content})
 }
 async function walk(prefix){
  for(const e of await readdir(join(root,prefix),{withFileTypes:true})){
   if(e.isSymbolicLink()||ignore(e.name))continue
   const path=prefix+e.name
   if(e.isDirectory())await walk(path+'/')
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
 if(info.isDirectory())await walk('')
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
   add(path,content)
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
 Object.defineProperty(files,'skippedSources',{value:skipped})
 return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
}
