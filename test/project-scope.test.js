import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,symlink} from 'node:fs/promises'
import {join,parse} from 'node:path'
import {tmpdir,homedir} from 'node:os'
import {snapshot,releaseReview,regressionSuite} from '../src/release-review.js'
import {filesFromFolder} from '../core.js'
import {projectScope} from '../src/project-scope.js'
import {reviewCompletion} from '../src/action-evidence.js'

async function work(paths){
 const base=await mkdtemp(join(tmpdir(),'Project selection '))
 for(const path of paths){const f=join(base,path);await mkdir(join(f,'..'),{recursive:true});await writeFile(f,'{}')}
 return base
}
test('refuses a drive, home, temporary root or an ambiguous collection before scanning',async()=>{
 for(const root of [parse(tmpdir()).root,homedir(),tmpdir()]){
  await assert.rejects(snapshot(root),/Choose the project/)
  await assert.rejects(filesFromFolder(root),/Choose the project/)
 }
 const base=await work(['one/package.json','two/requirements.txt','two/app.py'])
 await assert.rejects(snapshot(base),/Multiple projects/)
 assert.equal((await snapshot(base,'two/requirements.txt')).coverage.analyzed,1)
})
test('a recent file selects an independent nested project, not the enclosing repository',async()=>{
 const base=await work(['package.json','src/root.ts','nested/.git/HEAD','nested/requirements.txt','nested/cup/film.py','venv/pyvenv.cfg','venv/lib/junk.py'])
 await assert.rejects(snapshot(base),/nested here/)
 const args={source:base,workflow:'release',source_type:'folder',active_file:'nested/cup/film.py'}
 const report=await releaseReview(args)
 assert.equal(report.project.project,'nested')
 assert.equal(report.coverage.analyzed,1)
 const suite=await regressionSuite(args)
 assert.equal(suite.revision,report.revision)
 assert.deepEqual(suite.project,report.project)
 const parent=await snapshot(base,'package.json')
 assert.deepEqual(parent.files.map(f=>f.path),['package.json','src/root.ts'])
 assert.deepEqual(parent.project.skipped.map(e=>e.path),['nested','venv'])
 await assert.rejects(snapshot(base,'venv/lib/junk.py'),/runtime environment/)
 await assert.rejects(snapshot(base,'../file.ts'),/outside/)
})
test('rejects links outside the project and selects the project from drive context',async()=>{
 const base=await work(['app/requirements.txt','app/src/main.py','other/package.json'])
 const file=join(base,'app/src/main.py')
 const chosen=await projectScope(parse(file).root,file)
 assert.equal(chosen.project,'app')
 await symlink(join(base,'other'),join(base,'app/linked'),'junction')
 await assert.rejects(snapshot(base,'app/linked/package.json'),/link/)
})
test('preserves normal monorepo packages and omits Python environments of any name',async()=>{
 const base=await work(['package.json','client/package.json','server/package.json','custom-name/pyvenv.cfg','custom-name/lib/hidden.py'])
 assert.equal((await snapshot(base)).coverage.analyzed,3)
 assert.equal((await filesFromFolder(base)).length,3)
})
test('a failure response that can record completion deserves a focused retest',()=>{
 const check=(op,code)=>{const found=[]
  reviewCompletion({path:'task.ts',content:'async function finish(){try{await store();await completeTask(id)}catch(e){if(last){await '+op+'}return res.status('+code+').json({})}}'},x=>found.push(x))
  return found}
 assert.equal(check('completeTask(id)',500)[0].certainty,'needs behavior check')
 assert.deepEqual(check('releaseLock(id)',500),[])
 assert.deepEqual(check('completeTask(other)',500),[])
 assert.deepEqual(check('completeTask(id)',200),[])
})
