import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'

// Only run the reviewed function from one pinned file. No imports from either project.
const [papra,rybbit]=process.argv.slice(2)
const file='apps/papra-server/src/modules/documents/documents.usecases.ts'
const source=readFileSync(join(papra,file),'utf8')
const hash=createHash('sha256').update(source).digest('hex')
const patched=hash==='da176cf3732316150f83a9e65a42c2015563a51a734929ffe5b807d565c79c4d'
if(!patched)assert.equal(hash,'f16c835f8a2a4e1389763126704c378999bb0677226d2d222c10a0e8ad964bd9')
const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true)
const fn=tree.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='deleteExpiredDocuments')
const code=ts.transpile(fn.getText(tree).replace(/^export /,''),{target:ts.ScriptTarget.ES2022})
const results=[]
for(const failures of [0,3,10]){
 const logs=[],completed=[]
 const run=runInNewContext(code+'\ndeleteExpiredDocuments',{
  pLimit:()=>cb=>cb(),safely:async p=>p.then(value=>[value,null],error=>[null,error]),
  hardDeleteDocument:async({document})=>{if(document<failures)throw Error('synthetic failure');completed.push(document)}
 },{timeout:500})
 const {deletedDocumentsCount,failedCount}=await run({logger:{error:e=>logs.push(e)},documentsRepository:{getExpiredDeletedDocuments:async()=>({documents:Array.from({length:10},(_,i)=>i)})},config:{documents:{deletedDocumentsRetentionDays:5}}})
 assert.deepEqual([logs.length,completed.length,deletedDocumentsCount],[failures,10-failures,patched?10-failures:10])
 if(patched)assert.equal(failedCount,failures)
 results.push({attempts:10,loggedErrors:logs.length,completed:completed.length,reported:deletedDocumentsCount})
}
const samples=['Alpha42','Beta87']
const rendered={}
for(const lang of ['en','it']){
 const text=JSON.parse(readFileSync(join(rybbit,'client/messages/'+lang+'.json'),'utf8'))['3kuvZk']
 rendered[lang]=samples.map(value=>text.replaceAll('{option}',value))
}
assert.equal(new Set(rendered.en).size,2)
assert.equal(new Set(rendered.it).size,patched?2:1)
console.log(JSON.stringify({papra:{scope:'Pinned original function, in-memory repository and simulated deletion outcomes. No external operations.',results},rybbit:{scope:'Literal substitution on pinned translation data only.',samples,rendered}},null,2))
