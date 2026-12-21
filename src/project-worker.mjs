import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
const rows=JSON.parse(readFileSync(0,'utf8'))
const results=[]
for(const {path,symbol,id,site,args,expected} of rows){
 let status='unknown'
 try{
  const fn=(await import(pathToFileURL(resolve(path)).href))[symbol]
  if(typeof fn==='function')status=isDeepStrictEqual(await fn(...args),expected)?'consistent':'different'
 }catch{}
 results.push({id,site,path,symbol,status})
}
console.log(JSON.stringify(results))
