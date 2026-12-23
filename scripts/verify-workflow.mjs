import assert from 'node:assert/strict'
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
const root=await mkdtemp(join(tmpdir(),'review-orchestration-'))
const client=new Client({name:'bugsy-workflow-test',version:'1.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(process.argv[2]||'mcp.js'),'--source-only']}))
 const args={workflow:'release',source_type:'folder',source:root}
 const run=(name='review_saas_product',opts={})=>client.callTool({name,arguments:{...args,...opts}})
 const get=async (...a)=>{const r=await run(...a);assert(!r.isError,r.content[0].text.slice(0,120));return r.structuredContent}
 assert((await run()).isError)
 await mkdir(join(root,'locales'))
 await writeFile(join(root,'locales/en.json'),'{"greeting":"Hi {name}"}')
 await writeFile(join(root,'locales/fr.json'),'{"greeting":"Bonjour {user}"}')
 await writeFile(join(root,'.env'),'PRIVATE_EXAMPLE')
 await writeFile(join(root,'index.html'),'<label for="same">Name</label><h1 id="same">Hello</h1><p id="same"></p>')
 const input='async function copy(rows){await Promise.all(rows.map(async row=>{const [,err]=await safely(copyOne(row));if(err){logger.error(err);}}));return {copiedCount:rows.length}}'
 await writeFile(join(root,'batch.ts'),input)
 await writeFile(join(root,'one.test.ts'),"test('a behavior',()=>{})")
 const initial=await get()
 assert.equal(initial.receipts.length,4)
 assert(initial.receipts.every(r=>r.status==='completed'))
 assert.equal(initial.coverage.analyzed,5)
 assert.equal(initial.results.review_business_rules.exampleFiles,1)
 assert.equal(initial.findings.length,3)
 assert.equal(initial.findings[0].kind,'attempts counted as completions')
 assert(!JSON.stringify(initial).includes('PRIVATE_EXAMPLE'))
 for(const name of ['review_product_engineering','review_business_rules','review_fde']){
  const r=await get(name);assert.deepEqual(r.results[name],initial.results[name])
 }
 assert.deepEqual((await get('decide_release',{tests:[]})).results.decide_release,initial.results.decide_release)
 for(const opts of [{discover_ui:true},{execution_approved:true},{workflow:undefined},{source_type:'website'}])assert((await run(undefined,opts)).isError)
 await writeFile(join(root,'index.html'),'<h1 id="title">Hello</h1>')
 await writeFile(join(root,'locales/fr.json'),'{"greeting":"Bonjour {name}"}')
 await writeFile(join(root,'batch.ts'),input.replace('rows.length','successful.length, failedCount:rows.length-successful.length, attemptedCount:rows.length'))
 const clean=await get()
 assert.notEqual(clean.revision,initial.revision)
 assert.equal(clean.findings.length,0)
 assert.equal(clean.verdict,'Verification required')
 console.log('Workflow verified: 4 shared handlers, 3 findings to 0, no execution or silent pass.')
}finally{
 await client.close()
 await rm(root,{recursive:true,force:true})
}
