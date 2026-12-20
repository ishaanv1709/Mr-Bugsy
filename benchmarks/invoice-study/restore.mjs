import {readFileSync,writeFileSync} from 'node:fs'
import {fitInvoices} from '../../../src/invoice-fit.js'
const read=name=>JSON.parse(readFileSync(name+'.json'))
const {candidate,...report}=fitInvoices({rates:read('rates'),history:read('history')})
writeFileSync('candidate.json',JSON.stringify(candidate,null,2))
writeFileSync('report.json',JSON.stringify(report,null,2))
const {changed,initial,matched,total,pending}=report
console.log({changes:changed.length,initial,matched,total,pending})
