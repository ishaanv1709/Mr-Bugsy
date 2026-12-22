import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
import {answerRequest} from '../src/runtime-bridge.js'
const file=(path,content)=>({path,content})
async function run(source,examples,config){
 const files=[file('value.ts',source),file('value.test.ts',examples)]
 if(config)files.push(file('vitest.config.ts','export default defineConfig({test:{'+config+'}})'))
 return (await projectReview(files,null,true)).structuredContent.rows
}
const fallback='export function label(value){if(typeof window==="undefined")return value;return window.translate(value)}'
const example="import {label} from './value';expect(label('hi')).toBe('hi')"
test('an explicit node runner enables server-side labels',async()=>{
 const [row]=await run(fallback,example,"environment:'node'")
 assert.equal(row.status,'consistent')
 assert.equal(row.environment,'Declared Node test environment')
})
for(const config of ["environment:'jsdom'","environment:'node',setupFiles:['./init.ts']",undefined]){
 test('unsupported fixture remains unknown '+config,async()=>{
  const [row]=await run(fallback,example,config)
  assert.equal(row.status,'unknown')
 })
}
test('a caught direct browser read still invalidates the comparison',async()=>{
 const [row]=await run('export function label(x){if(typeof window==="undefined"){try{return window.label}catch{return x}}return x}',example,"environment:'node'")
 assert.equal(row.status,'unknown')
})
test('country names and fallback match native locale behavior',async()=>{
 const rows=await run("export function label(x){try{return new Intl.DisplayNames(['fr'],{type:'region',fallback:'code'}).of(x)}catch{return x}}",
 "import {label} from './value';expect(label('DE')).toBe('Allemagne');expect(label('bad!')).toBe('bad!');expect(label('IT')).toBe('incorrect')")
 assert.deepEqual(rows.map(x=>x.status),['consistent','consistent','different'])
 assert.equal(answerRequest(JSON.stringify(['displayNames',null,'bad!',{type:'region'}])).error,'RangeError')
})
const setter="function select(os){Object.defineProperty(process,'platform',{value:os})}"
const source="import {join} from 'node:path';export function label(){return process.platform==='win32'?join(process.env['SystemRoot'],'assets').replaceAll('\\\\','/'):'other'}"
test('literal test platform and directory are scoped to the current example',async()=>{
 const rows=await run(source,"import {label} from './value';"+setter+";test('folder',()=>{select('win32');process.env['SystemRoot']='D:/Test';expect(label()).toBe('D:/Test/assets')});test('without directory',()=>{select('win32');expect(label()).toBe('unset')})")
 assert.deepEqual(rows.map(x=>x.status),['consistent','unknown'])
 assert.match(rows[0].environment,/win32/)
})
test('implicit platform cannot become a pass through a caught exception',async()=>{
 const rows=await run('export function label(x){try{return process.platform||x}catch{return x}}',example)
 assert.equal(rows[0].status,'unknown')
})
