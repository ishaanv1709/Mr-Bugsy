import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {filesFromFolder,sourceFromGithub} from '../core.js'
import {reviewSecurity} from '../src/security/review.js'

test('offline GitHub import and local checkout give the same file evidence',async t=>{
 const repo=mkdtempSync(join(tmpdir(),'bugsy-source-'))
 t.after(()=>rmSync(repo,{recursive:true,force:true}))
 const git=(...args)=>execFileSync('git',args,{cwd:repo,windowsHide:true,encoding:'utf8'}).trim()
 git('init','--quiet')
 writeFileSync(join(repo,'app.js'),'export const load = (id,currentUser) => currentUser && records.findById(id)\n')
 writeFileSync(join(repo,'.env'),'EXCLUDED=DUMMY_VALUE')
 git('add','app.js')
 git('-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm','Synthetic sample')
 const url='https://github.com/fixture-owner/fixture-project'
 // Disable all non-file Git transports and redirect only this synthetic name.
 Object.assign(process.env,{GIT_ALLOW_PROTOCOL:'file',GIT_CONFIG_COUNT:'1',
  GIT_CONFIG_KEY_0:'url.'+pathToFileURL(repo).href+'.insteadOf',GIT_CONFIG_VALUE_0:url})
 const local=reviewSecurity({files:await filesFromFolder(repo)})
 const imported=reviewSecurity({files:await sourceFromGithub(url),sourceType:'github'})
 assert.equal(imported.sourceInventory.coverage.revision,git('rev-parse','HEAD'))
 assert.deepEqual(local.sourceInventory.paths,['app.js'])
 assert.deepEqual(imported.sourceInventory.paths,local.sourceInventory.paths)
 assert.ok(local.sourceInventory.coverage.excludedEntries>=2)
 assert.ok(!JSON.stringify(local).includes('DUMMY_VALUE'))
 assert.deepEqual(imported.launchControls,local.launchControls)
 const evidence=local.launchControls.items.find(i=>i.id==='record-ownership').evidence
 assert.match(evidence[0].location,/app\.js:1/)
 await assert.rejects(sourceFromGithub(url+'?token=fake'),/public GitHub/)
})
test('missing or truncated source stays visible',()=>{
 const files=[]
 files.coverage={truncated:true,failedEntries:1}
 assert.equal(reviewSecurity({files}).sourceInventory.coverage.truncated,true)
 const site=reviewSecurity({sourceType:'website'})
 assert.equal(site.sourceInventory.paths.length,0)
 assert.equal(site.launchControls.summary.withoutExamples,60)
})
