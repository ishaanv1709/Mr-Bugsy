#!/usr/bin/env node
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

export async function run(folder){
 const client=new Client({name:'mr-bugsy-local-review',version:'1.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../mcp.js',import.meta.url)),'--source-only']}))
  const names=(await client.listTools()).tools.map(t=>t.name)
  const calls=[]
  async function call(name){
   if(!names.includes(name))throw Error('Unregistered tool '+name)
   const response=await client.callTool({name,arguments:{source:resolve(folder),source_type:'folder',workflow:'release'}},undefined,{timeout:240000})
   if(response.isError||!response.structuredContent)throw Error('Missing result for '+name)
   calls.push(name)
   return response.structuredContent
  }
  const result=await call('review_saas_product')
  if(!result.receipts?.length||result.receipts.some(x=>x.status!=='completed')||!result.routes||names.some(n=>!Object.hasOwn(result.routes,n)))throw Error('Incomplete routing receipt')
  const followups={}
  for(const [name,route] of Object.entries(result.routes))if(route==='call next'){
   if(name!=='generate_regression_tests')throw Error('Unsupported follow-up')
   const data=await call(name)
   if(data.revision!==result.revision)throw Error('Source revision changed during review')
   followups[name]=data
  }
  return {client:'local stdio',registered:names.length,calls,result,followups}
 }finally{await client.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await run(process.cwd())))}
 catch(e){console.error('Review incomplete.',e.message);process.exitCode=1}
}
