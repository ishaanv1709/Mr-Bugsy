import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const entry=resolve(process.argv[2]||'mcp.js')
const start=async id=>{
 const client=new Client({name:'startup-smoke',version:'1.0'},{versionNegotiation:{mode:'auto'}})
 const t=performance.now()
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[entry,'--source-only']}))
  const handshake=Math.round(performance.now()-t)
  const {tools}=await client.listTools()
  assert.equal(new Set(tools.map(x=>x.name)).size,26)
  assert(tools.some(x=>x.name==='review_saas_product'))
  console.log(JSON.stringify({id,handshake,inventory:Math.round(performance.now()-t),tools:tools.length}))
 }finally{await client.close()}
}
await Promise.all([1,2,3].map(start))
