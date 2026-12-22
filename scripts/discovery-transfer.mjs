import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const client=new Client({name:'transfer-check',version:'1'},{versionNegotiation:{mode:'auto'}})
const source=mkdtempSync(join(tmpdir(),'studio-'))
try{
await client.connect(new StdioClientTransport({command:process.execPath,args:[join(process.env.BUGSY_PACKAGE||'.','mcp.js'),'--simple']}))
const request=execution_approved=>client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,execution_approved,discover_ui:true}},{timeout:120000})
assert((await request(false)).isError)
for(const fixed of [false,true]){
writeFileSync(join(source,'index.html'),`<main><label><input type=checkbox>Receive monthly studio updates</label><button>Subscribe</button></main><script>
const main=document.querySelector('main')
document.querySelector('button').onclick=()=>{
const requested=document.querySelector('input').checked
main.innerHTML='<p>Subscription paid</p><p>${fixed?'Preparing':'Activated'}</p><p>Workspace unavailable</p><p>Monthly updates: '+(${fixed?'requested':'true'}?'Yes':'No')+'</p><button>Reconnect</button>'
document.querySelector('button').onclick=()=>{main.innerHTML='<p>${fixed?'Workspace ready':'Workspace unavailable'}</p>'}
}</script>`)
const r=await request(true)
assert(!r.isError)
console.log(fixed,r.structuredContent.findings.map(x=>x.kind))
assert.equal(r.structuredContent.runs.length,2)
assert.equal(r.structuredContent.findings.length,fixed?0:3)
}
}finally{await client.close()}