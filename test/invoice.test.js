import {fitInvoices} from '../src/invoice-fit.js'
import {checkInvoices} from '../src/invoice-local.js'
import assert from 'node:assert/strict'
import test from 'node:test'

test('invoice estimates tolerate an omitted adjustment and preserve source rates',()=>{
 const rates=[{id:'seat',included:8,price:50,block:5}]
 const history=Array.from({length:80},(_,units)=>({lines:[{id:'seat',units}],total:47*Math.ceil(Math.max(0,units-10)/5)+(units===60?77:0)}))
 const result=fitInvoices({rates,history})
 assert.deepEqual(result.candidate,[{id:'seat',included:10,price:47,block:5}])
 assert.deepEqual(result.discrepancies,[{index:60,difference:77}])
 assert.deepEqual(checkInvoices(result.candidate,history),result.discrepancies)
 assert.equal(rates[0].price,50)
})
test('unobserved items remain pending, duplicate invoice lines are rejected',()=>{
 const rates=[{id:'seat',included:8,price:50,block:5}]
 const line={id:'seat',units:5}
 const result=fitInvoices({rates,history:[{lines:[line],total:0}]})
 assert.deepEqual(result.pending,['seat'])
 assert.deepEqual(result.candidate,rates)
 assert.throws(()=>fitInvoices({rates,history:[{lines:[line,line],total:0}]}),/distinct/)
})
