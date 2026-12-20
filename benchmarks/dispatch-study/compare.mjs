import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {quote} from '../../src/carrier-rate.js'
import {valid} from '../carrier-study/valid.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=p=>JSON.parse(readFileSync(p))
const arms=['plain','fast','vitest','bugsy']
const total={},results={}
let win=true
for(const batch of ['east','west']){
 const rows=read(batch+'/public/rates.json')
 const test=read(batch+'/private/holdout.json')
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
 assert.equal(test.length,rows.length)
 const scores=results[batch]={}
 for(const arm of arms){
  const sub=read('submissions/'+batch+'-'+arm+'/rates.json')
  assert.equal(rows.length,sub.length)
  const s=scores[arm]={broken:0,repaired:0,controls:0,preserved:0,baseline:0,correct:0,cases:0,lost:0}
  rows.forEach(({id,terms,quotes},i)=>{
    assert.equal(sub[i].id,id)
    assert(valid(sub[i].terms))
    const hidden=test.find(x=>x.id===id).quotes
    const key=({zone,packages,remote,residential})=>JSON.stringify([zone,remote,residential,packages.map(p=>[p.grams,p.cm3])])
    const seen=new Set(quotes.map(q=>key(q.shipment)))
    assert(hidden.length>=100)
    let before=true,after=true
    for(const {shipment,expected} of hidden){
      assert(!seen.has(key(shipment)))
      const a=quote(terms,shipment)===expected,b=quote(sub[i].terms,shipment)===expected
      before&&=a;after&&=b
      s.cases++;s.baseline+=a;s.correct+=b;s.lost+=a&&!b
    }
    if(before){s.controls++;s.preserved+=after}
    else {s.broken++;s.repaired+=after}
  })
  total[arm]??={}
  for(const k of Object.keys(s))total[arm][k]=(total[arm][k]??0)+s[k]
 }
 for(const a of arms.slice(0,3))win&&=scores.bugsy.repaired>scores[a].repaired&&scores.bugsy.correct>scores[a].correct
}
for(const a of arms.slice(0,3))win&&=total.bugsy.lost<=total[a].lost
const times=read('submissions/timing.json')
let faster=true
const latency={}
for(const [batch,scores] of Object.entries(results)){
 const t=latency[batch]={}
 for(const a of arms){
  const row=times.find(r=>r.name===batch+'-'+a)
  t[a]={rawMs:row.elapsed,chargedMs:row.reason||scores[a].correct!==scores[a].cases?240000:row.elapsed}
 }
 for(const a of arms.slice(0,3)){
  t[a].savingMs=t[a].chargedMs-t.bugsy.chargedMs
  faster&&=t.bugsy.chargedMs*5<=4*t[a].chargedMs
 }
}
console.log(JSON.stringify({results,total,win,latency,faster:faster&&total.bugsy.lost===0&&total.bugsy.correct===total.bugsy.cases},null,2))
