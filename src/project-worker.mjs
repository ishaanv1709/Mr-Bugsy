import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
const rows=JSON.parse(readFileSync(0,'utf8'))
const results=[]
for(const {path,symbol,id,site,args,expected} of rows){
 let status='unknown',reason
 try{
  const fn=(await import(pathToFileURL(resolve(path)).href))[symbol]
  if(typeof fn==='function')status=isDeepStrictEqual(await fn(...args),expected)?'consistent':'different'
 }catch(e){reason=e?.code==='ERR_ACCESS_DENIED'?'Local read permission denied':e?.code==='ERR_MODULE_NOT_FOUND'?'Dependency unavailable':'Example did not complete'}
 results.push({id,site,path,symbol,status,reason})
}
console.log(JSON.stringify(results))
