import {readdir,lstat,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createReadStream} from 'node:fs'
import {createGunzip} from 'node:zlib'
import {createInterface} from 'node:readline'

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
  const lines=createInterface({input:stream.pipe(gz),crlfDelay:Infinity})
  try{for await(const line of lines){
   const {path,content}=JSON.parse(line)
   add(path,content)
  }}finally{stream.destroy();gz.destroy()}
 }else throw Error('Select a source directory or a local .jsonl.gz project index.')
 if(!files.length)throw Error('No supported JavaScript or TypeScript source files found.')
 Object.defineProperty(files,'skippedSources',{value:skipped})
 return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
}
