import {isDeepStrictEqual} from 'node:util'
import {readFileSync,writeFileSync,mkdtempSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {fitCarrier} from './carrier-fit.js'
import {quote} from './carrier-rate.js'

function catalog(path){
 if(statSync(path).size>16*1024*1024)throw Error('Use a JSON array under 16 MiB')
 const rows=JSON.parse(readFileSync(path,'utf8'))
 if(!Array.isArray(rows)||!rows.length||rows.length>100||new Set(rows.map(x=>x.id)).size!==rows.length)
  throw Error('Provide 1–100 contracts with distinct IDs')
 return rows
}
const key=({packages,zone,remote,residential})=>JSON.stringify([zone,remote,residential,packages.map(({grams,cm3})=>[grams,cm3]).sort()])

// Validation never enters the search. Reject overlap, including reordered pieces.
export function checkRates(rows,candidates,checks){
 if(checks.length!==rows.length||candidates.length!==rows.length)throw Error('Missing contracts')
 const summary={before:0,after:0,total:0,regressed:0,absoluteErrorBefore:0,absoluteErrorAfter:0,details:[]}
 for(const [i,{id,terms,quotes}] of rows.entries()){
  const test=checks.find(x=>x.id===id)
  if(!test||candidates[i].id!==id)throw Error('Contract IDs must match')
  const candidate=candidates[i].terms
  const seen=new Set(quotes.map(q=>key(q.shipment)))
  if(!isDeepStrictEqual({...candidates[i],terms},rows[i]))throw Error('Only terms may change')
  for(const list of [quotes,test.quotes]){
   if(!Array.isArray(list)||!list.length||list.length>2000)throw Error('Provide 1–2000 quotes per contract')
   for(const q of list)if(!Number.isInteger(q.expected)||q.expected<0||q.expected>1e12)throw Error('Invalid quote amount')
  }
  // A one-row check validates structure and cannot enter the search (requires eight bare quotes).
  for(const q of quotes)fitCarrier({id,terms,quotes:[q]})
  for(const q of test.quotes)fitCarrier({id,terms:candidate,quotes:[q]})
  const result={id,misses:0,regressed:0,worstGap:0}
  for(const {shipment,expected} of test.quotes){
   const hash=key(shipment)
   if(seen.has(hash))throw Error('Repeated shipment in validation or training')
   seen.add(hash)
   const a=quote(terms,shipment),b=quote(candidate,shipment)
   summary.before+=a===expected
   summary.after+=b===expected
   summary.total++
   summary.absoluteErrorBefore+=Math.abs(a-expected)
   summary.absoluteErrorAfter+=Math.abs(b-expected)
   if(a===expected&&b!==expected){summary.regressed++;result.regressed++}
   if(b!==expected)result.misses++
   if(Math.abs(b-expected)>result.worstGap){
    result.worstGap=Math.abs(b-expected)
    result.example={shipment,expected,before:a,after:b}
   }
  }
  summary.details.push(result)
 }
 return summary
}

export function verifyCarriers(files){
 if(files.length!==3)throw Error('Expected rates, candidate and validation files')
 const summary=checkRates(...files.map(catalog))
 return {...summary,passed:summary.after===summary.total}
}

export function carrierFiles(file,validation){
 const rows=catalog(file)
 const reports=rows.map(row=>fitCarrier(row))
 const candidates=rows.map((row,i)=>({...row,terms:reports[i].candidate}))
 const checks=validation?checkRates(rows,candidates,catalog(validation)):undefined
 const directory=mkdtempSync('bugsy-carriers-')
 const save=(name,data)=>writeFileSync(join(directory,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600})
 const summary={directory,contracts:rows.length,proposed:reports.filter(r=>r.status==='candidate').length,
  pending:reports.filter(r=>r.status==='pending').map(r=>r.id),
  questions:reports.filter(r=>r.question).map(({id,question})=>({id,...question})),
  validation:checks,notice:'Review before use. An exact sample fit can have multiple explanations.'}
 save('candidate',candidates)
 save('report',{...summary,reports})
 return summary
}
