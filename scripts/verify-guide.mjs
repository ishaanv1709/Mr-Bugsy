import assert from 'node:assert/strict'
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {hosted,local} from './guide.mjs'
import {resolve} from 'node:path'

async function verify(transport,inventory){
 const client=new Client({name:'guide-verification',version:'1.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(transport)
  const {tools}=await client.listTools()
  assert.deepEqual(tools.map(t=>t.name).sort(),Object.keys(inventory).sort())
  console.log(client.getServerVersion(),tools.length,'documented tools matched')
 }finally{await client.close()}
}
await verify(new StdioClientTransport({command:process.execPath,args:[resolve(process.argv[2]||'mcp.js')]}),local)
if(process.argv[3])await verify(new StreamableHTTPClientTransport(new URL(process.argv[3])),hosted)
