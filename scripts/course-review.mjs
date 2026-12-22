import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {join,resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const client=new Client({name:'mock-review',version:'1'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[join(process.env.BUGSY_PACKAGE||'.','mcp.js')]}))
 const version=client.getServerVersion().version
 assert.equal(version,'0.24.0')
 for(const mode of process.argv.slice(2)){
 const source=resolve('public-demo/fieldlight',mode)
 const reviews={}
 for(const name of ['review_fde','review_product_engineering']){
 const r=await client.callTool({name,arguments:{source_type:'folder',source}},{timeout:120000})
 assert(!r.isError,r.content[0].text.slice(0,180))
 reviews[name]=r.structuredContent||JSON.parse(r.content[0].text)
 console.log(name,Object.keys(reviews[name]))
 }
 writeFileSync('public-demo/fieldlight/'+mode+'.json',JSON.stringify({version,mode,inputs:'Folder only',reviews},null,2)+'\n')
 }
}finally{await client.close()}
