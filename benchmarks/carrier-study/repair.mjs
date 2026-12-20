import {fitCarrier} from '../../../src/carrier-fit.js'
import {readFileSync,writeFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('rates.json'))
const reports=data.map(row=>fitCarrier(row))
writeFileSync('candidate.json',JSON.stringify(data.map((r,i)=>({...r,terms:reports[i].candidate}))))
writeFileSync('report.json',JSON.stringify(reports,null,2))
console.table(reports.map(({id,status,solutionsFound,question})=>({id,status,solutionsFound,question:!!question})))
