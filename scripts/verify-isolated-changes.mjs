import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {run} from '../bin/local-release.mjs'

const [original,cohort,out]=process.argv.slice(2).map(p=>resolve(p))
const records=[]
const file='apps/papra-server/src/modules/documents/documents.usecases.ts'
const jobs=[
 ['papra',original,1,[[file,s=>{const i=s.indexOf('export async function deleteExpiredDocuments(');assert(i>0);return s.slice(0,i)+s.slice(i).replace('  const limit = pLimit(10);\n\n  await Promise.all(\n    documents.map','  const limit = pLimit(10);\n  let completedCount = 0;\n\n  await Promise.all(\n    documents.map').replace("logger.error({ document, error }, 'Error while deleting expired document');","logger.error({ document, error }, 'Error while deleting expired document');\n        } else {\n          completedCount++;").replace('deletedDocumentsCount: documents.length,','deletedDocumentsCount: completedCount,\n    failedCount: documents.length - completedCount,')}]]],
 ['rybbit',join(cohort,'rybbit'),1,[['client/messages/it.json',s=>s.replace('"3kuvZk": "Eventi Personalizzati"','"3kuvZk": "Top {option}"')]]],
 ['classroomio',join(cohort,'classroomio'),3,[
 ['.cursor/plans/course_enroll_route_migration_883d0aae.plan.md',s=>s.replace('Per [email-only-invites-plan.md](planning/secure-student-invites/email-only-invites-plan.md):','Per the email-only invitation plan (external to this snapshot):')],
 ['prd/agent-knowledge-base/README.md',s=>s.replace('([plan](.cursor/plans/course_templates_on_org_home_63a7b19a.plan.md))','(plan unavailable in this snapshot)').replace('[AI Course Templates plan](../../.cursor/plans/course_templates_on_org_home_63a7b19a.plan.md)','AI Course Templates plan (unavailable in this snapshot)')]]]
]
mkdirSync(out,{recursive:true})
for(const [name,source,expectedCount,edits] of jobs){
 const dest=join(out,name)
 assert(!existsSync(dest))
 cpSync(source,dest,{recursive:true,errorOnExist:true,force:false})
 const original=await run(dest)
 assert.equal(original.result.observationCount,expectedCount)
 const script=original.followups.generate_regression_tests.script
 const runTest=()=>spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:dest,encoding:'utf8'})
 const red=runTest()
 assert.equal(red.status,1)
 assert.match(red.stderr,/AssertionError/)
 const patch=[]
 for(const [file,edit] of edits){
  const p=join(dest,file),before=readFileSync(p,'utf8'),after=edit(before)
  assert.notEqual(before,after)
  writeFileSync(p,after)
  const diff=spawnSync('git',['diff','--no-index','--',join(source,file),p],{encoding:'utf8'})
  assert.equal(diff.status,1)
  patch.push(['diff --git a/'+file+' b/'+file,'--- a/'+file,'+++ b/'+file,diff.stdout.slice(diff.stdout.indexOf('@@ '))].join('\n'))
 }
 writeFileSync(join(out,name+'.patch'),patch.join(''))
 const updated=await run(dest)
 assert.equal(updated.result.observationCount,0)
 const green=runTest()
 assert.equal(green.status,0,green.stderr)
 const record={name,before:original.result.observationCount,after:updated.result.observationCount,beforeRevision:original.result.revision,afterRevision:updated.result.revision,regressionExit:[red.status,green.status]}
 records.push(record)
 console.log(record)
 writeFileSync(join(out,'changes.json'),JSON.stringify(records,null,2))
}
