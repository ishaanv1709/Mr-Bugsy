import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindProject} from '../src/bind-project.js'
import {bindings} from '../src/security/auto-bind.js'
import {replayExamples} from '../src/example-replay.js'
import {reviewFolder,renderFounder} from '../src/founder.js'
const file=(path,content)=>({path,content})
const fixtures=body=>[file('tsconfig.json',JSON.stringify({compilerOptions:{baseUrl:'.',paths:{'~/*':['src/*']}}})),file('src/cart/index.ts','export default '+body),file('tests/price.test.ts',"import fn from '~/cart'; expect(fn(1)).toBe(2)")]
test('aliases, index files and isolated caller produce a real result and a real disagreement',async()=>{
 for(const [src,status] of [['(x:number)=>x+1','consistent'],['(x:number)=>x+2','different'],['x=>{while(true){}}','unknown'],['x=>process.platform','unknown'],['async x=>2','unknown']]){
  const files=fixtures(src)
  assert.equal(bindProject(files).summary.consistent,1)
  const r=await replayExamples(files)
  assert.equal(r.rows[0]?.status,status,src+JSON.stringify(r))
 }
})
test('ambiguous and missing imports do not count as matches',async()=>{
 const files=fixtures('x=>2')
 files.push(file('src/cart.ts','export default x=>3'))
 assert.equal(bindProject(files).summary.unresolved,1)
 assert.equal((await replayExamples(files)).summary.compared,0)
 assert.equal(bindProject([file('a.js',"import {a} from './b'")]).summary.unresolved,1)
})
test('explicit named export, package entry and script chain are independently checked',()=>{
 const files=[file('package.json',JSON.stringify({main:'b.js',scripts:{test:'pnpm check',check:'prettier --check .'}})),file('a.js',"import {a} from './b'"),file('b.js','export const b=1')]
 const r=bindings(files)
 assert.equal(r.matched,0)
 assert.equal(r.project.summary.different,2)
 assert.equal(r.project.summary.consistent,1)
 assert.match(renderFounder(reviewFolder(files,{})),/static tool/)
 files[2].content='export const a=1'
 files[0].content=JSON.stringify({main:'b.js',scripts:{test:'node --test'}})
 assert.equal(bindProject(files).summary.different,0)
})
test('no fabricated links when only assets or unrelated files exist',()=>{
 assert.equal(bindProject([file('foo.txt','hello')]).summary.matched,0)
 assert.equal(bindProject([file('one.js',"import './image.jpg'")]).summary.matched,0)
})

test('README promises and a private line function get executed independently',async()=>{
 const files=[file('package.json',JSON.stringify({name:'fees',main:'index.js'})),file('index.js','export default x=>x*2'),file('README.md',"\x60\x60\x60js\nimport fee from 'fees';\nfee(5);\n//=> 11\n\x60\x60\x60"),file('cart.tsx','import React from "react"; function total(price:string,quantity:number){return (Number(price)*quantity).toString()}')]
 const r=await replayExamples(files)
 assert.equal(r.summary.compared,7)
 assert.equal(r.rows.filter(row=>row.origin==='price-integrity arithmetic').length,3)
 assert.equal(r.rows[0].status,'different')
 assert.equal(r.rows[0].observed,10)
 assert.equal(r.rows[1].status,'different')
})

test('type declarations do not compete with JS implementations and bare baseUrl imports resolve',async()=>{
 const input=[file('tsconfig.json','{"compilerOptions":{"baseUrl":"."}}'),file('src/a.js','export default x=>x+1'),file('src/a.d.ts','export default function f(x:number): number'),file('test.js',"import f from 'src/a.js';{const out=f(1);assert.is(out,2)}")]
 assert.equal(bindProject(input).summary.matched,1)
 assert.equal((await replayExamples(input)).summary.consistent,1)
})

test('job dependencies bind only when an actual release depends on a test',()=>{
 const yaml='jobs:\n  tests:\n    steps:\n      - run: npm test\n  publish:\n    needs: tests\n    steps:\n      - run: npm publish\n'
 const get=content=>bindings([file('.github/workflows/release.yml',content)])
 assert.equal(get(yaml).modeled,1)
 assert.deepEqual(get(yaml).items.find(i=>i.id==='build-pipeline').options[0].cases.map(c=>c.promote),[true,false,false])
 assert.equal(get(yaml.replace('needs: tests','if: always()')).matched,0)
})
test('label target errors are distinguished from unsupported dynamic IDs',()=>{
 const get=src=>bindProject([file('form.tsx','export const Form=()=> <form><label htmlFor="title">Title</label><input name="title" '+src+'/></form>')]).summary
 assert.equal(get('id="title"').consistent,1)
 assert.equal(get('id="text"').different,1)
 assert.equal(get('id={field}').different,0)
})

import {fields} from '../src/field-replay.js'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
test('workflow checks verify actual job edges and reject cycles',()=>{
 const report=bindProject([file('.github/workflows/test.yml','jobs: {a: {needs: [b, c]}, b: {needs: a}, c: {}, d: {needs: missing}}')])
 assert.equal(report.summary.different,3)
 assert.equal(report.summary.consistent,1)
})
test('native form extraction ignores dynamic constraints',()=>{
 const rows=fields([file('a.tsx','const x=<><input required type="email"/><input {...props}/><input required={flag}/></>')])
 assert.deepEqual(rows,[{site:'a.tsx:1',kind:'email',required:true}])
})
test('MCP follows namespace aliases into an isolated function and skips imported logic',async()=>{
 const root=mkdtempSync(join(tmpdir(),'bugsy-check-'))
 const client=new Client({name:'project',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  writeFileSync(join(root,'lib.ts'),"import {external} from 'provider'; export function isReady(x:string){return x.length>0} export function uses(x:string){return external(x)}")
  writeFileSync(join(root,'lib.test.ts'),"import * as api from './lib';const ready=api.isReady;const run=api.uses;expect(ready('a')).toBe(false);expect(run('b')).toBe(true)")
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js'),'--simple']}))
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:true}})
  const result=reply.structuredContent?.founder?.sandboxReplay
  assert.equal(result?.summary.different,1,reply.content[0].text.slice(0,250))
  assert.equal(result.summary.unknown,1)
  assert.match(reply.content[0].text,/Isolated example replay/)
 }finally{
  await client.close()
  for(const name of ['lib.test.ts','lib.ts'])unlinkSync(join(root,name))
  rmdirSync(root)
 }
})

test('email compatibility surfaces both policy gaps and nonboolean validators',async()=>{
 const run=body=>replayExamples([file('helpers.ts','function validateEmail(email:string){return '+body+'}')])
 assert.equal((await run("email.includes('@')")).summary.different,2)
 assert.equal((await run("email.includes('@')?1:0")).summary.unknown,6)
})
