import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
const run=(content,body)=>replayExamples([{path:'inventory.ts',content},{path:'inventory.test.ts',content:"import {pick} from './inventory';"+body}],{browser:false})
test('undefined fields are optional only for non-strict equality',async()=>{
 const r=await run('export function pick(){return {a:1,x:undefined}}',"it('fields',()=>{expect(pick()).toEqual({a:1});expect(pick()).toStrictEqual({a:1});expect(pick()).toEqual({a:2})})")
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.different,2)
})
test('source tokens reach the isolated reviver with nested values and repeated keys',async()=>{
 const r=await run(`import {isSafeNumber} from 'lossless-json'
 export function pick(s){return JSON.parse(s,(k,v,c)=>typeof v==='number'&&!isSafeNumber(c.source)?c.source:v)}`,
 `it('stored amount',()=>{expect(pick('{"a":1,"a":9223372036854775807,"b":[1e500,1e3]}')).toEqual({a:"9223372036854775807",b:["1e500",1000]})})`)
 assert.equal(r.summary.consistent,1,JSON.stringify(r.rows))
})
test('combining sequences use separate feature-on and feature-off contexts',async()=>{
 const r=await run(`export function pick(s){return Intl.Segmenter?[...new Intl.Segmenter().segment(s)][0].segment:[...s][0]}`,
 `async function fallback(cb){const api=Intl; delete api.Segmenter;try{return cb(await import('./inventory'))}finally{}}
 it('normal',()=>{expect(pick('🇮🇳')).toBe('🇮🇳')})
 it('legacy',async()=>{await fallback(({pick})=>{expect(pick('🇮🇳')).toBe('🇮')})})`)
 assert.equal(r.summary.consistent,2,JSON.stringify(r.rows))
 assert.equal(r.rows.filter(x=>x.absentIntl==='Segmenter').length,1)
})
test('callback parameter with unknown source is never treated as its namesake import',async()=>{
 const r=await run('export function pick(){return 1}',"it('other',()=>{other(({pick})=>{expect(pick()).toBe(1)})})")
 assert.equal(r.summary.compared,0)
})
