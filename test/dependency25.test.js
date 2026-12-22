import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
import {sourceRoot} from '../src/source-root.js'
const run=async (src,cases,files=[])=>replayExamples([{path:'app/src/helper.ts',content:src},{path:'app/src/helper.test.ts',content:"import {demo} from './helper';"+cases},...files],{browser:false})
test('source roots stay local and do not invent missing values',async()=>{
 const src="import {minimum} from 'logic/config'; export function demo(x){return x>=minimum}"
 const checks='expect(demo(4)).toBe(false);expect(demo(5)).toBe(true)'
 assert.equal(sourceRoot('src/app.ts','logic/config'),'src/logic/config')
 assert.equal(sourceRoot('src/app.ts','logic/../access'),undefined)
 assert.equal((await run(src,checks)).summary.unknown,2)
 const r=await run(src,checks,[{path:'app/src/logic/config.ts',content:'export const minimum=5'}])
 assert.equal(r.summary.consistent,2,JSON.stringify(r.rows))
})
test('a guest can ask for the host time-zone list',async()=>{
 const r=await run("export function demo(z){return Intl.supportedValuesOf('timeZone').includes(z)}","expect(demo('Europe/Paris')).toBe(true);expect(demo('Synthetic/Unknown')).toBe(false)")
 assert.equal(r.summary.consistent,2,JSON.stringify(r.rows))
})
test('recurrence and nested query libraries run in isolated guests',async()=>{
 const a=await run("import {RRule} from 'rrule'; export function demo(x){return RRule.fromString(x).options.count}","expect(demo('FREQ=DAILY;COUNT=4')).toBe(4)")
 const b=await run("import qs from 'qs';export function demo(x){return qs.parse(x).item.color}","expect(demo('item[color]=blue')).toBe('blue')")
 assert.equal(a.summary.consistent+b.summary.consistent,2,JSON.stringify([a.rows,b.rows]))
})

test('only referenced larger source files enter replay and can affect a comparison',async()=>{
 const {replaySources}=await import('../src/replay-sources.js')
 const {mkdtempSync,mkdirSync,writeFileSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const root=mkdtempSync(join(tmpdir(),'bugsy-source-'))
 mkdirSync(join(root,'src','logic'),{recursive:true})
 const write=(p,c)=>writeFileSync(join(root,'src',p),c)
 write('helpers.ts',"import {limit} from 'logic/config';export function check(x){return x>=limit}")
 write('helpers.test.ts',"import {check} from './helpers';expect(check(4)).toBe(false);expect(check(5)).toBe(true)")
 const source='//'+'.'.repeat(280000)+'\nexport const limit=5'
 write('logic/config.ts',source)
 write('logic/unrelated.ts',source)
 const files=await replaySources(root,new Set())
 assert.equal(files.length,3)
 assert(!files.some(f=>f.path.endsWith('/unrelated.ts')))
 const ok=await replayExamples(files,{browser:false})
 assert.equal(ok.summary.consistent,2,JSON.stringify(ok.rows))
 write('logic/config.ts',source.replace('limit=5','limit=6'))
 const changed=await replayExamples(await replaySources(root,new Set()),{browser:false})
 assert.equal(changed.summary.different,1)
 write('logic/config.ts',source+' '.repeat(110000))
 assert.equal((await replaySources(root,new Set())).length,2)
})

test('browser text conversion preserves UTF-8 and rejects non-byte characters',async()=>{
 const r=await run("export function demo(x){return btoa(String.fromCodePoint(...new TextEncoder().encode(x)))}","expect(demo('hello')).toBe('aGVsbG8=');expect(demo('€')).toBe('4oKs')")
 assert.equal(r.summary.consistent,2,JSON.stringify(r.rows))
 const invalid=await run("export function demo(x){return btoa(x)}","expect(demo('€')).toBe('4oKs')")
 assert.equal(invalid.summary.unknown,1)
})
