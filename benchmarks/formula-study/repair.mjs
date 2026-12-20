import {readFileSync,writeFileSync} from 'node:fs'
import {repairFormula} from '../../../src/formula-repair.js'
for(const domain of process.argv.length>2?process.argv.slice(2):['billing','analytics','logistics']){
 if(!['billing','logistics','analytics'].includes(domain))throw Error('Unknown catalog')
 const rows=JSON.parse(readFileSync(domain+'.json'))
 const reports=rows.map(row=>repairFormula(row))
 writeFileSync(domain+'.candidate',JSON.stringify(rows.map((r,i)=>({...r,formula:reports[i].candidate})),null,2))
 writeFileSync(domain+'.report',JSON.stringify(reports,null,2))
 for(const r of reports)console.log(domain,r.id,r.status,r.initial+'->'+r.matched+'/'+r.total,r.proposal,r.question?'ambiguous':'')
}
