import test from 'node:test'
import assert from 'node:assert/strict'
import {behaviorExamples} from '../src/behavior-examples.js'
import {projectReview} from '../src/project-review.js'

const files=[{path:'src/filter.js',content:"export default class extends HTMLElement { isEmpty(obj){return typeof obj==='string'&&obj.length===0} }"},{path:'src/state.ts',content:'export const toggle = (key:string) => state => ({[key]:!state[key]})'}]
test('no project assertions is still zero coverage, even for executed hypotheses',async()=>{
 const r=await projectReview(files,null,true)
 assert.equal(r.structuredContent.summary.compared,0)
 assert.deepEqual(r.structuredContent.outcomes,[])
 assert.equal(r.structuredContent.hypotheses.agrees,4)
 assert.match(r.content[0].text,/Generated behavior/)
 assert.equal((await projectReview(files,null,false)).structuredContent.hypotheses,undefined)
})
test('same example identifies a changed boundary before and after repair',async()=>{
 const run=async op=>behaviorExamples([{path:'quantity.ts',content:'export function clamp(n:number,min:number,max:number){return Math.max(min,Math.min(n,max'+op+'))}'}])
 const a=await run('-1'),b=await run('')
 assert.equal(a.disagrees,2)
 assert.equal(b.agrees,5)
 assert.deepEqual(a.rows.map(x=>x.id),b.rows.map(x=>x.id))
 assert.equal(a.rows[3].actual,4)
 assert.equal(b.rows[3].actual,5)
})
test('class state, tests and missing dependencies cannot create passing checks',async()=>{
 const result=await behaviorExamples([{path:'a.js',content:'export class X { isEmpty(x){return this.ok && x.length===0} }'},{path:'x.test.js',content:files[1].content},{path:'y.js',content:'export function isEven(n){return missing(n)}'}])
 assert.equal(result.completed,0)
 assert.equal(result.unknown,4)
})
test('formatting and list rules can disagree and include the failing input',async()=>{
 const r=await behaviorExamples([{path:'misc.ts',content:"export const slugify=(s:string)=>s+'x';export const unique=(x:number[])=>Array.from(new Set(x)).sort()"}])
 assert.equal(r.disagrees,4)
 assert.deepEqual(r.rows.at(-1).args,[[3,2,3,1]])
})

import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
test('MCP reports changed and lost generated cases independently of authored coverage',async()=>{
 const source=await mkdtemp(join(tmpdir(),'functional-mcp-'))
 const client=new Client({name:'behavior-test',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 const run=(extra={})=>client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'whole',...extra}})
 const change=content=>writeFile(join(source,'quantity.ts'),content)
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../mcp.js',import.meta.url)),'--simple']}))
  await change('export const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))')
  const initial=(await run()).structuredContent
  const behavior_baseline=initial.hypotheses.outcomes
  assert.equal(behavior_baseline.length,5)
  await change('export const clamp=(value,min,max)=>Math.max(min,Math.min(max-1,value))')
  const broken=(await run({behavior_baseline})).structuredContent
  assert.equal(broken.hypotheses.delta.changed.length,2)
  assert.equal(broken.summary.compared,0)
  await change('export const label="quantity"')
  const removed=await run({behavior_baseline})
  assert.equal(removed.structuredContent.hypotheses.delta.lost.length,5)
  assert.match(removed.content[0].text,/5 lost/)
  assert.equal((await run({behavior_baseline,replay_examples:'project'})).isError,true)
 }finally{await client.close()}
})

test('a default dependency runs within the isolated numeric helper',async()=>{
 const r=await behaviorExamples([{path:'limits.ts',content:"import _ from 'lodash';export function clamp(n:number,lower?:number,upper?:number){return _.isNil(lower)?n:Math.min(upper,Math.max(n,lower))}"}])
 assert.equal(r.agrees,5)
})

test('authored comparisons preserve nested list mappings, lexical scope and wrong outcomes',async()=>{
 const source={path:'pick.js',content:'export default function pick(rows){return rows.filter(x=>x.labels.length>0)}'}
 const suite={path:'pick.test.js',content:"import pick from './pick';\nconst build=(id,keys)=>({id,labels:keys.map((key,index)=>({key,index,id}))});\nit('keeps labeled rows',()=>{\nconst rows=[build('a',['x']),build('b',[])];\nexpect(pick(rows)).toEqual([rows[0]])\n})"}
 const run=async s=>(await projectReview([s,suite],null,true)).structuredContent.summary
 assert.equal((await run(source)).consistent,1)
 assert.equal((await run({...source,content:source.content.replace('>0','===0')})).different,1)
 suite.content=suite.content.replace('({key,index,id})','unknownFactory(key)')
 assert.equal((await run(source)).compared,0)
})

test('query formatting checks distinguish dropped fields and include reserved punctuation',async()=>{
 const run=body=>behaviorExamples([{path:'query.js',content:'export function serialize(obj){return '+body+'}'}])
 assert.equal((await run("Object.entries(obj).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&')")).agrees,3)
 assert.equal((await run("encodeURIComponent('')")).disagrees,2)
})

test('a separating input identifies both median conventions and respects sorted parameters',async()=>{
 const files=['Math.floor((sorted.length-1)/2)','Math.floor(sorted.length/2)'].map((expr,i)=>({path:'layout'+i+'.ts',content:'function median(sorted:number[]){return sorted['+expr+']}'}))
 files.push({path:'strings.ts',content:'function isString(x:string){if(x==="")return;return x}'})
 const r=await projectReview(files,null,true)
 assert.equal(r.structuredContent.hypotheses.completed,6)
 const [d]=r.structuredContent.hypotheses.disagreements
 assert.deepEqual(d.args,[[1,3,5,7]])
 assert.deepEqual(d.observed.map(x=>x.actual),[3,5])
 assert.match(r.content[0].text,/Same input, different behavior/)
})
