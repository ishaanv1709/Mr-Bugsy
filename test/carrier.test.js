import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fitCarrier} from '../src/carrier-fit.js'
import {checkRates} from '../src/carrier-local.js'
import {quote} from '../src/carrier-rate.js'

const load=name=>JSON.parse(readFileSync(new URL('../examples/'+name+'.json',import.meta.url)))
const rows=load('carriers'), checks=load('carrier-check')
const proposed=rows.map(r=>({...r,terms:fitCarrier(r).candidate}))
test('restore shipping terms and preserve the healthy control',()=>{
 const summary=checkRates(rows,proposed,checks)
 assert.deepEqual([summary.before,summary.after,summary.total,summary.regressed],[100,300,300,0])
 assert.deepEqual(rows,load('carriers'))
 assert.equal(fitCarrier(rows[0]).status,'unchanged')
 for(const row of proposed)for(const q of row.quotes)assert.equal(quote(row.terms,q.shipment),q.expected)
})
test('ask a quote question that rules out an exact alternative',()=>{
 const r=rows[2],{question:q}=fitCarrier(r)
 assert.notEqual(q.otherCents,q.candidateCents)
 const next=fitCarrier({...r,quotes:[...r.quotes,{shipment:q.shipment,expected:q.otherCents}]})
 assert.equal(next.status,'candidate')
 assert.equal(quote(next.candidate,q.shipment),q.otherCents)
})
test('contradictions and sparse evidence leave settings intact',()=>{
 const r=rows[1],first=r.quotes[0]
 for(const quotes of [[first],[...r.quotes,{...first,expected:first.expected+1}]]){
  const fit=fitCarrier({...r,quotes})
  assert.equal(fit.status,'pending')
  assert.deepEqual(fit.candidate,r.terms)
 }
 assert.throws(()=>fitCarrier({...r,terms:{...r.terms,rounding:'invalid'}}))
})
test('check the proposed rates exactly and show new losses',()=>{
 const bad=structuredClone(proposed)
 bad[0].terms.remote=bad[0].terms.remote===0?1:0
 const result=checkRates(rows,bad,checks)
 assert.ok(result.regressed>0)
 assert.ok(result.details[0].example.shipment.remote)
 assert.ok(result.absoluteErrorAfter>0)
})
test('reject reused checks, malformed terms and changed examples',()=>{
 const repeated=structuredClone(checks)
 repeated[0].quotes[0]=structuredClone(rows[0].quotes[0])
 repeated[0].quotes[0].shipment.packages.reverse()
 assert.throws(()=>checkRates(rows,proposed,repeated),/Repeated/)
 const wrong=structuredClone(proposed)
 wrong[1].terms.step=-1
 assert.throws(()=>checkRates(rows,wrong,checks))
 wrong[1].quotes.pop()
 assert.throws(()=>checkRates(rows,wrong,checks),/Only terms/)
})
