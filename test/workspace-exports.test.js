import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
import {expandWorkspace,barrelResolver} from '../src/workspace-exports.js'
const pair=(content,assertions)=>[{path:'store.ts',content},{path:'store.test.ts',content:"import {price} from './store';"+assertions}]
test('explicit configuration survives unrelated environment setup, implicit reads stay unknown even if caught',async()=>{
 const files=pair("export function price(env=process.env){return env.mode}","it('other',()=>{vi.stubEnv('mode','x')});it('manual',()=>{expect(price({mode:'retail'})).toBe('retail')});it('default',()=>{expect(price()).toBeUndefined()})")
 const run=await replayExamples(files,{browser:false})
 assert.equal(run.summary.consistent,1)
 assert.equal(run.summary.unknown,1)
 files[0].content='export function price(){try{return process.env.mode}catch{return undefined}}'
 const caught=await replayExamples(files,{browser:false})
 assert.equal(caught.summary.compared,0)
})
test('nested workspace reexports execute actual decimal arithmetic and detect a mutation',async()=>{
 const selected=new Map(pair("import {convert} from '@store/shared/money'; export function price(x){return convert(x)}","it('money',()=>expect(price(2.675)).toBe(268))").map(f=>[f.path,f]))
 const data={
 'libs/shared/package.json':'{"name":"@store/shared","exports":{"./money":"./dist/pay/index.js"}}',
 'libs/shared/src/pay/index.ts':"export * from '@store/currency'",
 'libs/number/package.json':'{"name":"@store/currency","main":"dist/index.js"}',
 'libs/number/src/index.ts':"export * from './conversion';export * from './unrelated'",
 'libs/number/src/conversion.ts':"import {BigNumber} from 'bignumber.js';export function convert(input){return Math.round(new BigNumber(input).times(100).toNumber())}",
 'libs/number/src/unrelated.ts':'export const label="sample"'
 }
 const pool=new Map(Object.entries(data).map(([path,content])=>[path,{path,content}]))
 await expandWorkspace(pool,selected,k=>pool.get(k),k=>selected.set(k,pool.get(k)))
 assert(!selected.has('libs/number/src/unrelated.ts'))
 const run=()=>replayExamples([...selected.values()],{browser:false})
 const first=await run()
 assert.equal(first.summary.consistent,1,JSON.stringify(first.rows))
 const conversion=selected.get('libs/number/src/conversion.ts')
 conversion.content=conversion.content.replace('times(100)','times(10)')
 assert.equal((await run()).summary.different,1)
})
test('conflicting package manifests and duplicate exported symbols do not bind',()=>{
 const files=[{path:'a/package.json',content:'{"name":"@x/y","main":"src/index.ts"}'},{path:'b/package.json',content:'{"name":"@x/y","main":"src/index.ts"}'},{path:'a/src/index.ts',content:"export * from './one';export * from './two'"},...['one','two'].map(name=>({path:'a/src/'+name+'.ts',content:'export const price=1'}))]
 const index=barrelResolver(files,new Map(files.map(f=>[f.path,f])))
 assert.equal(index.resolve('shop.ts','@x/y'),undefined)
 assert.equal(index.select('a/src/index.ts',['price']),undefined)
})
