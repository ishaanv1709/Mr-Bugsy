import {readdir,readFile,lstat} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {gzipSync} from 'node:zlib'
export async function snapshot(directory){
 const files=[]
 let bytes=0
 const root=resolve(directory)
 const visit=async rel=>{
  const dir=join(root,rel)
  for(const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
   if(e.isSymbolicLink()||e.name.startsWith('.')||/[\\\x00-\x1f]/.test(e.name)||/^(?:node_modules|vendor|__pycache__|dist|build|coverage|venv|target|bower_components)$/.test(e.name))continue
   const path=rel+e.name
   if(e.isDirectory()){await visit(path+'/');continue}
   if(!e.isFile()||!/(\.[cm]?[jt]sx?|\.vue|\.json|\.py|\.s?css|\.html|\.svg|\.php|\.xml|\.txt|\.md|\.ya?ml|\.coffee|\.rb|\.svelte|\.snap)$/i.test(path)&&!(/(?:^|\/)tests?\//i.test(path)&&/\.jpe?g$/i.test(path))||/secret|credentials|private.key|(?:^|\/)env[.-]/i.test(path))continue
   const stat=await lstat(join(root,path))
   if(!stat.isFile()||stat.size>3000000)continue
   if((bytes+=stat.size)>300000000||files.length>=60000)throw Error('Native project input exceeds the source budget.')
   files.push(JSON.stringify([path,(await readFile(join(root,path))).toString('base64')]))
  }
 }
 await visit('')
 if(!files.length)throw Error('No supported source files available.')
 return gzipSync(files.join('\n')+'\n',{level:1})
}
