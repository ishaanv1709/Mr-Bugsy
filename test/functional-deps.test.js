import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'

for(const [pkg,expr,input,expected] of [
 ['pluralize','helper(x)','person','people'],
 ['url-join',"helper('/billing/', x)",'plans','/billing/plans'],
 ['moment',"helper.utc(x).add(1,'day').format('YYYY-MM-DD')",'2024-02-28','2024-02-29'],
 ['moment-timezone',"helper.utc(x).tz('America/New_York').format('HH:mm Z')",'2024-07-01T12:00:00Z','08:00 -04:00'],
 ['psl','helper.get(x)','www.example.co.uk','example.co.uk'],
 ['markdown-it','new helper().renderInline(x)','**yes**','<strong>yes</strong>']
]){
 test(pkg+' compares real output including a wrong expectation',async()=>{
  const files=[{path:'helper.ts',content:"import helper from '"+pkg+"';\nexport function label(x:string){return "+expr+"}"},{path:'helper.test.ts',content:"import {label} from './helper';\nit('formats',()=>{\n"+[expected,'wrong'].map(value=>'expect(label('+JSON.stringify(input)+')).toBe('+JSON.stringify(value)+')').join('\n')+'\n})'}]
  const {rows}= (await projectReview(files,null,true)).structuredContent
  assert.deepEqual(rows.map(r=>r.reason||r.status).sort(),['consistent','different'])
 })
}

test('whole replay guards browser state even inside caught feature detection',async()=>{
 const files=[{path:'label.ts',content:"export function label(x){if(x===0)return 'offline';try{if(x===1)return typeof window;document.title='hello'}catch{}return 'offline'}"},{path:'label.test.ts',content:"import {label} from './label';\nit('context',()=>{\nexpect(label(0)).toBe('offline')\nexpect(label(1)).toBe('undefined')\nexpect(label(2)).toBe('offline')\n})"}]
 const {rows}=(await projectReview(files,null,true)).structuredContent
 assert.deepEqual(rows.map(r=>r.status),['consistent','unknown','unknown'])
})

for(const [spec,expression] of [
 ["import {parse} from 'jsonc-parser'", "parse('/*example*/{\"n\":'+x+'}').n"],
 ["import setWith from 'lodash/setWith'", "setWith({},'a.b',x,Object).a.b"]
]){
 test(spec+' executes inside the guest',async()=>{
  const files=[{path:'number.ts',content:spec+';\nexport function choose(x){return '+expression+'}'},{path:'number.test.ts',content:"import {choose} from './number';\nit('compares',()=>{\nexpect(choose(5)).toBe(5)\nexpect(choose(5)).toBe(6)\n})"}]
  const {rows}=(await projectReview(files,null,true)).structuredContent
  assert.deepEqual(rows.map(r=>r.reason||r.status).sort(),['consistent','different'])
 })
}

test('mocked helpers are scoped to one test file and preserve mismatches',async()=>{
 const files=[{path:'route.ts',content:"import {url} from '@app/urls'; export function choose(x){return url(x)}"}]
 for(const [i,prefix] of ['shop','sale'].entries()){
  files.push({path:'route'+i+'.test.ts',content:"import {choose} from './route';\njest.mock('@app/urls',()=>({url:jest.fn((id:string)=>`"+prefix+":${id}`)}));\nit('routes',()=>{\nexpect(choose('a')).toBe('"+prefix+":a')\nexpect(choose('b')).toBe('wrong-"+prefix+"')\n})"})
 }
 const {rows}=(await projectReview(files,null,true)).structuredContent
 assert.deepEqual(rows.map(r=>r.status).sort(),['consistent','consistent','different','different'])
 assert(rows.every(r=>r.testMocks?.includes('caller behavior only')))
})
