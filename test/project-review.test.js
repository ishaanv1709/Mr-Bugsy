import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {changes,projectReview} from '../src/project-review.js'

test('a gain does not cancel a missing example or turn it into a recovery',()=>{
 const pair=(id,status)=>({id,status})
 const d=changes([pair('a','consistent'),pair('b','different'),pair('c','different')],[pair('a','unknown'),pair('c','consistent'),pair('d','consistent')])
 assert.deepEqual(d.lost,['a','b'])
 assert.deepEqual(d.gained,['d'])
 assert.deepEqual(d.recovered,['c'])
 assert.throws(()=>changes([pair('a','different'),pair('a','consistent')],[]),/unique/)
})
test('no assertions never produce a pass',async()=>{
 const r=await projectReview([{path:'main.js',content:'export const foo=1'}])
 assert.equal(r.structuredContent.verdict,'No examples completed')
})
test('agent can replay, catch a change, retest it and spot deleted coverage',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-proof-'))
 const app=s=>writeFileSync(join(source,'price.ts'),'export function total(n){return n*'+s+'}')
 const tests=s=>writeFileSync(join(source,'price.test.ts'),"import {total} from './price';"+s)
 app(2)
 tests('expect(total(4)).toBe(8);expect(total(5)).toBe(10)')
 const client=new Client({name:'project-test',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 const invoke=(args={})=>client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'project',...args}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../mcp.js',import.meta.url)),'--simple']}))
  assert.equal(client.getServerVersion().version,JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version)
  const before=(await invoke()).structuredContent
  assert.equal(before.summary.consistent,2)
  app(3)
  const changed=(await invoke({functional_baseline:before.outcomes})).structuredContent
  assert.equal(changed.delta.regressed.length,2)
  assert.equal(changed.verdict,'Review changes before shipping')
  app(2)
  const fixed=(await invoke({functional_baseline:changed.outcomes})).structuredContent
  assert.equal(fixed.delta.recovered.length,2)
  tests('expect(total(4)).toBe(8);expect(total(6)).toBe(12)')
  const swapped=(await invoke({functional_baseline:fixed.outcomes})).structuredContent
  assert.equal(swapped.summary.consistent,2)
  assert.equal(swapped.delta.lost.length,1)
  assert.equal(swapped.delta.gained.length,1)
  assert.equal(swapped.verdict,'Review changes before shipping')
  assert.equal((await invoke({source_type:'website',source:'https://example.invalid'})).isError,true)
  assert.equal((await invoke({compare_parent:true})).isError,true)
 }finally{await client.close()}
})
