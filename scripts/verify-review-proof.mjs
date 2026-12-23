import assert from 'node:assert/strict'
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {releaseReview,regressionSuite} from '../src/release-review.js'
const source=await mkdtemp(join(tmpdir(),'proof-'))
try{
 const put=(path,text)=>writeFile(join(source,path),text)
 await mkdir(join(source,'messages'))
 await put('messages/en.json',JSON.stringify({a:'Hi {name}',b:'{x} + {x}',c:'{n} items'}))
 await put('messages/fr.json',JSON.stringify({a:'Bonjour',b:'{x}',c:'{n, plural, one {item} other {items}}'}))
 await put('README.md','[guide](./guide.md)\n~~~\n[skip](skip.md)\n~~~')
 await put('example.ts','async function ok(){await Promise.allSettled([])}\nfunction test(x){switch(x){case "a":return 1;case "a":return 2}}')
 const args={source,workflow:'release',source_type:'folder'}
 const r=await releaseReview(args)
 assert.equal(Object.keys(r.routes).length,26)
 assert.equal(r.routes.generate_regression_tests,'call next')
 assert.deepEqual(r.findings.map(f=>f.kind),['repeated switch value','missing translation input','missing local documentation target'])
 const suite=await regressionSuite(args)
 assert.equal(suite.revision,r.revision)
 const replay=()=>spawnSync(process.execPath,['--input-type=module','-e',suite.script],{cwd:source,encoding:'utf8'})
 const fail=replay()
 assert.equal(fail.status,1);assert.match(fail.stderr,/AssertionError/)
 await put('example.ts','async function ok(){await Promise.allSettled([])}')
 await put('guide.md','hello')
 await put('messages/fr.json','{"a":"Bonjour {name}"}')
 const pass=replay()
 assert.equal(pass.status,0,pass.stderr)
 assert.equal((await releaseReview(args)).routes.generate_regression_tests,'No specific mismatch to retest')
 console.log('26 routing decisions, 3 reproduced checks, generated regression failed then passed after fixture changes.')
}finally{await rm(source,{recursive:true,force:true})}
