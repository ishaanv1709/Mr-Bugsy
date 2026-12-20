import {importTests} from '../scripts/import-tests.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const mapping={revision:'1'.repeat(64),tests:[{id:'delivery',name:'invoice waits',critical:true}]}
function run(statuses,opts={}){
 return importTests(JSON.stringify({success:true,wasInterrupted:false,numFailedTests:0,numFailedTestSuites:0,testResults:[{assertionResults:statuses.map(status=>({status,fullName:'invoice waits'}))}],...opts}),mapping)
}
test('Jest import keeps caller status and fails closed on ambiguous observations',()=>{
 assert.equal(run(['passed']).origin,'caller declaration')
 assert.equal(run(['passed']).tests[0].status,'passed')
 assert.equal(run(['failed','passed']).tests[0].status,'failed')
 for(const statuses of [[],['passed','passed'],['pending'],['skipped']])assert.equal(run(statuses).tests[0].status,'unknown')
 for(const opts of [{wasInterrupted:true},{success:false},{numFailedTestSuites:1}])assert.equal(run(['passed'],opts).tests[0].status,'unknown')
})
