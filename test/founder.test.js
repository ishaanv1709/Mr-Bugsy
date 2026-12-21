import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {resolve} from 'node:path'
import {reviewFolder,renderFounder} from '../src/founder.js'
import {filesFromFolder} from '../core.js'
const args={audiences:['freelancers','agencies'],description:'Invoice tracking'}
test('one founder report explains the customer decision and every lens',async()=>{
 const files=await filesFromFolder(resolve('examples/demo-app'))
 const r=reviewFolder(files,args)
 assert.equal(r.sections.length,3)
 for(const section of r.sections)assert.ok(section.issues.length,section.name)
 for(const k of ['customerImpact','evidence','suggestedFix','acceptance'])assert.ok(r.first[k],k)
 assert.ok(r.first.evidence.includes('invoice.js'),r.first.evidence)
 assert.match(renderFounder(r),/Customer|customer/)
 assert.equal(r.coverage.matched+r.coverage.ambiguous+r.coverage.unmatched,60)
 const r2=reviewFolder(files,args,r.snapshot)
 assert.equal(r2.changeSummary.introduced.length,0)
 assert.ok(r2.changeSummary.stillVisible.length)
 const r3=reviewFolder([{path:'index.js',content:'export const demo=1'}],args,r.snapshot)
 assert.ok(r3.changeSummary.noLongerObserved.length)
 assert.ok(r3.limitations.length)
})
test('simple mode only exposes the unified MCP entry point',async()=>{
 const client=new Client({name:'onboarding',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js'),'--simple']}))
  assert.deepEqual((await client.listTools()).tools.map(t=>t.name),['review_saas_product'])
  const reply=await client.callTool({name:'review_saas_product',arguments:{...args,source_type:'folder',source:resolve('examples/demo-app')}})
  assert.ok(reply.structuredContent?.founder?.first,reply.content[0].text.slice(0,180))
  assert.match(reply.content[0].text,/First priority/)
 }finally{await client.close()}
})
