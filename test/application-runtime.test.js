import test from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
import {scenarios} from '../src/security/scenarios.js'
const replay=files=>replayExamples(Object.entries(files).map(([path,content])=>({path,content})),{browser:false})
test('React markup must preserve every catalog text example, detects content changes',async()=>{
 const sample=body=>replay({'src/label.tsx':'export function Example({label}){return '+body+'}'})
 const good=await sample('<strong>{label}</strong>')
 assert.equal(good.fixed.executed,1)
 assert.deepEqual(good.render.rows.map(r=>r.observed),scenarios['display-encoding'].map(v=>v.expect))
 const problem=await sample('<strong>{label}{label.includes("&")?"!":""}</strong>')
 assert.equal(problem.fixed.items.find(x=>x.id==='display-encoding').different,1)
 const unbound=await sample('<strong>Fixed</strong>')
 assert.equal(unbound.fixed.executed,0)
})
test('leaf scope is distinguished from rendering the parent tree',async()=>{
 const result=await replay({'card.tsx':'function Card({message}){return <Layout><p>{message}</p></Layout>}'})
 assert.equal(result.render.rows[0].origin,'React JSX leaf')
})
test('module linker follows shared helpers and leaves used unavailable dependencies unresolved inside catches',async()=>{
 const r=await replay({'src/data.ts':"import {format} from './format';import {missing} from 'external';export function label(n){try{return n===0?missing():format(n)}catch{return 'unknown'}}",'src/format.ts':"export const format=n=>String(n)+' days'",'src/data.test.ts':"import {label} from './data';expect(label(2)).toBe('2 days');expect(label(0)).toBe('unknown')"})
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.unknown,1)
})
test('URL parsing, parameters, negative zero and locale parts execute without any network',async()=>{
 const r=await replay({'src/helpers.ts':"export function get(x){try{const u=new URL(x);u.searchParams.set('q','two words');return u.href}catch{return 'invalid'}};export const sign=x=>-x;export const money=x=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).formatToParts(x)[0].value",'src/helpers.test.ts':"import {get,sign,money} from './helpers';expect(get('https://example.com')).toBe('https://example.com/?q=two+words');expect(get('bad')).toBe('invalid');expect(sign(0)).toBe(-0);expect(money(4)).toBe('$')"})
 assert.equal(r.summary.consistent,4,JSON.stringify(r.rows))
})
test('an unsupported browser environment cannot count as evidence',async()=>{
 const r=await replay({'copy.js':"export const fallback=()=>typeof document==='undefined'?'no':'yes'",'test.js':"import {fallback} from './copy';expect(fallback()).toBe('no')"})
 assert.equal(r.summary.compared,0)
 assert.equal(r.summary.unknown,1)
})
