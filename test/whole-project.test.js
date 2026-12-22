import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {tmpdir} from 'node:os'
import {wholeProject} from '../src/whole-project.js'
import {projectReview} from '../src/project-review.js'
import {projectExamples} from '../src/project-examples.js'

test('whole project runs past both old ceilings and catches the last wrong answer',async()=>{
 const files=Array.from({length:605},(_,i)=>({path:'item'+i+'.ts',content:'export const x=1'}))
 files.push({path:'z.ts',content:'export function twice(n){return n*2}'})
 files.push({path:'z.test.ts',content:"import {twice} from './z';\n"+Array.from({length:751},(_,i)=>'expect(twice('+i+')).toBe('+(i===750?-1:i*2)+')').join('\n')})
 assert.equal(projectExamples(files,true).count,750)
 const result=(await projectReview(files,null,true)).structuredContent
 assert.equal(result.summary.files,607)
 assert.equal(result.summary.compared,751)
 assert.equal(result.summary.consistent,750)
 assert.equal(result.summary.different,1)
 assert.equal(result.rows.at(-1).site,'z.test.ts:752')
})
test('full indexes and folders agree across input types and grouped exports',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'whole-check-'))
 const files=[{path:'price.ts',content:"import {absent} from 'unavailable';const other=absent();const price=n=>n+2;export {price,other}"},{path:'price.test.ts',content:"import {price} from './price';expect(price(1)).toBe(3)"}]
 for(const f of files)await writeFile(join(dir,f.path),f.content)
 await mkdir(join(dir,'node_modules'))
 await writeFile(join(dir,'node_modules','bad.test.ts'),'invalid')
 const index=join(dir,'project.jsonl.gz')
 await writeFile(index,gzipSync(files.map(f=>JSON.stringify(f)).join('\n')))
 const folder=await wholeProject(dir)
 assert.deepEqual(await wholeProject(index),folder)
 const out=(await projectReview(folder,null,true)).structuredContent
 assert.equal(out.summary.consistent,1)
 assert.equal(out.summary.files,2)
})
test('invalid and duplicate indexes cannot return a partial result',async()=>{
 const root=await mkdtemp(join(tmpdir(),'invalid-index-'))
 const path=join(root,'data.jsonl.gz')
 const file=JSON.stringify({path:'x.js',content:'1'})
 for(const line of [file,JSON.stringify({path:'../x.js',content:'1'}),'broken']){
  await writeFile(path,gzipSync(file+'\n'+line))
  await assert.rejects(wholeProject(path))
 }
})

test('a chained Jest clock applies to dates without a timestamp',async()=>{
 const files=[{path:'label.ts',content:'export function day(){return new Date().toISOString().slice(0,10)}'},{path:'label.test.ts',content:"import {day} from './label';\ndescribe('label',()=>{\nbeforeEach(()=>{jest.useFakeTimers().setSystemTime( new Date( '2024-12-23' ) )})\nit('today',()=>{\nexpect(day()).toBe('2024-12-23')\n})})"}]
 assert.equal((await projectReview(files,null,true)).structuredContent.summary.consistent,1)
})
