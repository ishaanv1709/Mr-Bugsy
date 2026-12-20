import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const hash=x=>createHash('sha256').update(x).digest('hex')
export function importTests(raw,contract){
 const {revision,tests:mappings}=contract
 if(!/^[a-f0-9]{64}$/.test(revision)||!Array.isArray(mappings)||mappings.length<1||mappings.length>150)throw Error('Expected a captured revision and 1 to 150 mappings')
 const result=JSON.parse(raw)
 if(!Array.isArray(result.testResults))throw Error('Expected Jest JSON')
 const groups=result.testResults
 const assertions=groups.flatMap(g=>g.assertionResults??[])
 const ids=new Set(), names=new Set()
 const digest=hash(raw)
 const tests=mappings.map(({id,name,critical})=>{
  if(!id||typeof id!=='string'||id.length>300||!name||typeof name!=='string'||typeof critical!=='boolean'||ids.has(id)||names.has(name))throw Error('Expected unique check IDs and exact assertion names')
  names.add(name);ids.add(id)
  const found=assertions.filter(a=>a.fullName===name)
  const failed=found.some(a=>a.status==='failed')
  const status=failed?'failed':found.length===1&&found[0].status==='passed'&&result.wasInterrupted===false&&result.success===true&&result.numFailedTests===0&&result.numFailedTestSuites===0?'passed':'unknown'
  return {id,critical,status,revision,reference:'jest-json:'+digest}
 })
 return {origin:'caller declaration',format:'Jest JSON',digest,contractDigest:hash(JSON.stringify(contract)),tests,
   warning:'The file is caller supplied. The importer did not observe execution. Missing, duplicate, skipped, interrupted or inconsistent positive results remain unknown.'}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [output,manifest]=process.argv.slice(2)
 if(!output||!manifest)throw Error('Usage: node scripts/import-tests.mjs jest.json mapping.json')
 console.log(JSON.stringify(importTests(readFileSync(output,'utf8'),JSON.parse(readFileSync(manifest,'utf8'))),null,2))
}
