import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'

function fixture(body,assertions){
 return [
  {path:'src/tested.ts',content:body},
  {path:'src/tested.test.ts',content:"import {lookup} from './tested';\nit('example',()=>{\n"+assertions+"\n})"}
 ]
}
test('an aliased named export is resolved through a star with the original source behavior',async()=>{
 const files=fixture("import {rename} from './index';export function lookup(n){return rename(n)}","expect(lookup(4)).toBe(8);expect(lookup(5)).toBe(8)")
 files.push({path:'src/index.ts',content:"export * from './nested';export * from './neighbor'"},
 {path:'src/neighbor.ts',content:'export const n=0'},
 {path:'src/nested.ts',content:"export {twice as rename} from './math'"},
 {path:'src/math.ts',content:'export function twice(n){return n*2}'})
 const r=(await projectReview(files,null,true)).structuredContent
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.different,1)
})
test('registry data survive initialization and unsupported labels remain unknown',async()=>{
 const files=fixture("import {i18n} from 'no-translator'; const rows=[{id:'sum',label:i18n.translate('sum',{defaultMessage:'Sum'}),labels:[i18n.translate('amount',{defaultMessage:'Amount'})]}];const registry={};for(const x of rows){registry[x.id]=x};export function lookup(k){return registry.sum[k]}","expect(lookup('id')).toBe('sum');expect(lookup('label')).toBe('Sum');expect(lookup('labels')).toEqual(['Amount'])")
 const r=(await projectReview(files,null,true)).structuredContent
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.unknown,2)
 assert.match(r.rows[0].environment,/on demand/)
})
test('LRU cache and distinct list helpers execute without trusting the expected value',async()=>{
 const f=fixture("import Cache from 'lru-cache';import uniq from 'lodash/uniqBy';const cache=new Cache({max:1});export function lookup(n){cache.set('x',uniq([n,n,0],v=>v));return cache.get('x').length}","expect(lookup(3)).toBe(2);expect(lookup(1)).toBe(1)")
 const r=(await projectReview(f,null,true)).structuredContent
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.different,1)
})
test('isolated warning output does not determine the functional assertion',async()=>{
 const f=fixture("import deprecated from '@wordpress/deprecated';export function lookup(n){deprecated('old',{since:'1.0.0'});return n+1}","expect(lookup(2)).toBe(3);expect(lookup(3)).toBe(0)")
 const r=(await projectReview(f,null,true)).structuredContent
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.different,1)
})

import {wholeProject} from '../src/whole-project.js'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {gzipSync} from 'node:zlib'
test('JSONL preserves literal Unicode separators and split UTF-8 code points',async()=>{
 const file=join(await mkdtemp(join(tmpdir(),'index-lf-')),'data.jsonl.gz')
 const rows=[{path:'alpha.ts',content:"const s='a\u2028b\u2029c'"+'✓'.repeat(18000)},{path:'beta.js',content:'export const b=42'}]
 await writeFile(file,gzipSync(rows.map(x=>JSON.stringify(x)).join('\r\n')))
 assert.deepEqual(await wholeProject(file),rows)
})

test('reset-and-push test fixtures only supply explicit overrides and cannot invent defaults',async()=>{
 const files=[
  {path:'registry.ts',content:'export const rows=[{key:"real"}]'},
  {path:'build.ts',content:'export const build=(overrides={})=>({key:"default",label:"default",...overrides})'},
  {path:'read.ts',content:"import {rows} from './registry';export function lookup(k){return rows[0][k]}"},
  {path:'read.test.ts',content:"import {lookup} from './read'; import {build} from './build';import {rows} from './registry';jest.mock('./registry',()=>({rows:[]}));\ndescribe('group',()=>{\nconst list=[build({key:'fixture'})];beforeEach(()=>{rows.length=0;rows.push(...list)});\nit('matches',()=>{\nexpect(lookup('key')).toBe('fixture');\nexpect(lookup('label')).toBe('default');\n})\n})"}
 ]
 const r=(await projectReview(files,null,true)).structuredContent
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.unknown,1)
 assert.match(r.rows[0].testMocks,/registry/)
})
