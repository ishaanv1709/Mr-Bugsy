import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {join,resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const client=new Client({name:'discovery-proof',version:'1.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[join(process.env.BUGSY_PACKAGE||'.','mcp.js'),'--simple']}))
 const version=client.getServerVersion().version
 console.log(version)
 for(const mode of ['original','repaired']){
 const args={source_type:'folder',source:resolve('public-demo/fieldlight',mode),discover_ui:true,execution_approved:true}
 const response=await client.callTool({name:'review_saas_product',arguments:args},{timeout:150000})
 assert(!response.isError,response.content[0].text.slice(0,200))
 const data=response.structuredContent
 console.log(mode,data.runs?.length,data.findings,data.skips)
 assert.equal(data.runs.length,8)
 assert.equal(data.skips.length,0)
 assert.equal(data.findings.length,mode==='original'?3:0)
 writeFileSync('public-demo/fieldlight/discovery-'+mode+'.json',JSON.stringify({version,mode,inputs:'folder, discovery mode and execution consent only',...data},null,2)+'\n')
 }
}finally{await client.close()}