import {readFileSync,writeFileSync} from 'node:fs'
import {recoverPolicy} from '../../../src/recover-policy.js'
import {oracle,remaining} from './oracle.mjs'
const schemas=JSON.parse(readFileSync('schema.json'))
for(const [domain,schema] of Object.entries(schemas)){
 const rules=JSON.parse(readFileSync('rules/'+domain+'.json'))
 const {candidate,replay,...report}=recoverPolicy({schema,rules,oracle:x=>oracle(domain,x),budget:Math.min(950,remaining(domain))})
 writeFileSync(domain+'.candidate',JSON.stringify(candidate,null,2))
 writeFileSync(domain+'.report',JSON.stringify({...report,replay}))
 console.log(domain,JSON.stringify({...report,changes:report.changes.length,remaining:remaining(domain)}))
}
