import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'

async function check(body,manifest={}){
 const files=[
 {path:'package.json',content:JSON.stringify({dependencies:{zod:'^4.0.0'}})},
 {path:'app/package.json',content:JSON.stringify(manifest)},
 {path:'app/helper.ts',content:body},
 {path:'app/helper.test.ts',content:"import {calc} from './helper';it('data',()=>{expect(calc(5)).toBe(6);expect(calc(5)).toBe(8)})"}]
 return (await projectReview(files,null,true)).structuredContent
}
const schema="import {z} from 'zod';export function calc(n){return z.number().parse(n)+1}"
for(const [name,body] of [
 ['schema',schema],
 ['syntax visitor',"import {parse} from 'acorn';import {simple} from 'acorn-walk';export function calc(n){let result=0;simple(parse(String(n),{ecmaVersion:2020}),{Literal(node){result=node.value+1}});return result}"],
 ['spreadsheet',"import ssf from 'ssf';export function calc(n){return Number(ssf.format('0',n))+1}"],
 ['yaml',"import {load} from 'js-yaml';export function calc(n){return load('x: '+n).x+1}"],
 ['json5',"import json5 from 'json5';export function calc(n){return json5.parse('{x:'+n+'}').x+1}"],
 ['translations',"import i18next from 'i18next';export function calc(n){const i=i18next.createInstance();i.init({initAsync:false,lng:'fr',resources:{fr:{translation:{unit:'1'}}}});return n+Number(i.t('unit'))}"],
 ['store',"import {writable,get} from 'svelte/store';export function calc(n){const x=writable(n);x.update(v=>v+1);return get(x)}"],
 ['syntax',"import {parse} from 'acorn';export function calc(n){return parse(String(n),{ecmaVersion:2020}).body[0].expression.value+1}"],
 ['stylesheet',"import {parse} from 'css-tree';export function calc(n){return Number(parse(String(n),{context:'value'}).children.first.value)+1}"],
 ['color',"import chroma from 'chroma-js';export function calc(n){return chroma(n,0,0).rgb()[0]+1}"],
 ['csv',"import Papa from 'papaparse';export function calc(n){return Number(Papa.parse('x,'+n).data[0][1])+1}"],
 ['locale',"import {enUS} from 'date-fns/locale/en-US';export function calc(n){return n+enUS.options.firstWeekContainsDate}"]
])test('replays '+name+' logic including a deliberately different expectation',async()=>{
 const result=await check(body)
 assert.equal(result.summary.consistent,1,JSON.stringify(result.rows.map(r=>r.reason)))
 assert.equal(result.summary.different,1)
})
test('an incompatible workspace range overrides a compatible root',async()=>{
 const result=await check(schema,{dependencies:{zod:'^3.21.0'}})
 assert.equal(result.summary.compared,0)
 assert.equal(result.rows.length,2)
})

test('whole review loads only imported JSON data and points to the first different value',async()=>{
 const {mkdtemp,writeFile}=await import('node:fs/promises')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const {wholeProject}=await import('../src/whole-project.js')
 const path=await mkdtemp(join(tmpdir(),'bugsy-locale-'))
 for(const [name,data] of Object.entries({
  'labels.json':'{"unit":6}','unrelated.json':'{}',
  'prices.ts':"import labels from './labels.json';export function calc(n){return n+labels.unit}",
  'prices.test.ts':"import {calc} from './prices';expect(calc(4)).toBe(10);expect(calc(6)).toBe(11)"
 }))await writeFile(join(path,name),data)
 const files=await wholeProject(path)
 assert.equal(files.length,3)
 const {structuredContent:r}=await projectReview(files,null,true)
 assert.equal(r.summary.consistent,1)
 assert.equal(r.firstAction.kind,'difference')
 assert.match(r.firstAction.message,/Expected 11 and got 12/)
 assert.match(r.firstAction.site,/prices.test.ts/)
})
test('incompatible dependencies have an actionable missing-evidence explanation',async()=>{
 const {firstAction}=await check(schema,{dependencies:{zod:'^3'}})
 assert.equal(firstAction.kind,'unresolved')
 assert.equal(firstAction.count,2)
 assert.match(firstAction.message,/workspace/)
})
