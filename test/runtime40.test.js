import {projectReview} from '../src/project-review.js'
import test from 'node:test'
import assert from 'node:assert/strict'

async function run(body,spec){
 const review=await projectReview([{path:'a.ts',content:body},{path:'a.test.ts',content:"import {read} from './a'\n"+spec}])
 return review.structuredContent.rows
}
test('isolated textarea preserves literal tags and decodes named and numeric references',async()=>{
 const r=await run("export function read(s){const t=document.createElement('textarea');t.innerHTML=s;return t.value}","expect(read('A &amp; B &#35; <b>')).toBe('A & B # <b>')\nexpect(read('a')).toBe('z')")
 assert.deepEqual(r.map(x=>x.status),['consistent','different'])
 assert.match(r[0].environment,/parse5/)
})
test('textarea support leaves arbitrary browser state unknown',async()=>{
 const r=await run("export function read(s){const t=document.createElement('textarea');t.innerHTML=s;return document.title}","expect(read('a')).toBe('a')")
 assert.equal(r[0].status,'unknown')
})
test('compact display uses the actual locale formatter',async()=>{
 const r=await run("export function read(n){return n.toLocaleString('en-US',{notation:'compact',compactDisplay:'short'})}","expect(read(12500)).toBe('13K')")
 assert.equal(r[0].status,'consistent')
})
test('a partial feature fixture never silently supplies missing fields',async()=>{
 const spec=["it('uses flags',()=>{","ENV.FEATURES={enabled:true}","expect(read()).toBe(true)","})"].join('\n')
 const r=await run("export function read(){return ENV.FEATURES.enabled}",spec)
 assert.equal(r[0].status,'consistent')
 const unsupported=await run("export function read(){try{return ENV.FEATURES.other}catch{return true}}",spec)
 assert.equal(unsupported[0].status,'unknown')
})
test('uses the explicit per-test URL fragment without a browser connection',async()=>{
 const spec=["it('fragment',()=>{","Object.defineProperty(window,'location',{value:{hash:'#cart'}})","expect(read()).toBe('cart')","})"].join('\n')
 const r=await run("export function read(){return window.location.hash.slice(1)}",spec)
 assert.equal(r[0].status,'consistent')
})
test('the parser runtime shares token classes across generated modules',async()=>{
 const files=[{path:'tok.ts',content:"import {CommonToken} from 'antlr4ng';export function make(){return CommonToken.fromType(7)}"},{path:'a.ts',content:"import {make} from './tok';import {CommonToken} from 'antlr4ng';export function read(){return make() instanceof CommonToken}"},{path:'a.test.ts',content:"import {read} from './a';expect(read()).toBe(true)"}]
 const r=await projectReview(files)
 assert.equal(r.structuredContent.rows[0].status,'consistent')
})

test('language and date spies apply within their own suite only',async()=>{
 const spec=[
  "describe('local',()=>{",
  "let locale;let clock;",
  "beforeAll(()=>{",
  "locale=jest.spyOn(window.navigator,'language','get');",
  "locale.mockReturnValue('es-ES');",
  "clock=jest.spyOn(Date.prototype,'toLocaleTimeString');",
  "clock.mockReturnValue('00:00:00');",
  "})",
  "it('localized',()=>{",
  "expect(read()).toBe('es-ES 00:00:00')",
  "})})"
 ].join('\n')
 const rows=await run("export function read(){return navigator.language+' '+new Date().toLocaleTimeString()}",spec)
 assert.equal(rows[0].status,'consistent')
})
test('one registered filter cannot leak into the next isolated assertion',async()=>{
 const spec=[
  "import {addFilter} from '@wordpress/hooks'",
  "describe('events',()=>{",
  "const hook='inventory';",
  "it('added',()=>{",
  "addFilter(hook,'check',(list:string[])=>[...list,'m'])",
  "expect(read('m')).toBe(true)",
  "})",
  "it('default',()=>{",
  "expect(read('m')).toBe(false)",
  "})})"
 ].join('\n')
 const rows=await run("import {applyFilters} from '@wordpress/hooks';export function read(s){return applyFilters('inventory',['a']).includes(s)}",spec)
 assert.deepEqual(rows.map(r=>r.status),['consistent','consistent'])
})
test('unsupported callback is never replaced by a default result',async()=>{
 const spec=[
  "import {addFilter} from '@wordpress/hooks'",
  "it('unsupported',()=>{",
  "addFilter('inventory','check',list=>custom(list))",
  "expect(read('m')).toBe(false)",
  "})"
 ].join('\n')
 const rows=await run("import {applyFilters} from '@wordpress/hooks';export function read(s){return applyFilters('inventory',['a']).includes(s)}",spec)
 assert.equal(rows[0].status,'unknown')
})
