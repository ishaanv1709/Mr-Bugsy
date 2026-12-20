import test from 'node:test'
import assert from 'node:assert/strict'
import {formulaCatalog} from '../src/formula-catalog.js'
import {repairFormula} from '../src/formula-repair.js'
import {readFileSync} from 'node:fs'

const read=name=>JSON.parse(readFileSync(new URL('../examples/formula/'+name+'.json',import.meta.url)))
const examples=[13,22,34,40].map(x=>({input:{x},expected:Math.floor(x/10)}))
const row={id:'fee',formula:'Math.ceil(x / 10)',examples}
test('the repair can ask for a new input separating two matching answers',()=>{
 const r=repairFormula(row)
 assert.equal(r.status,'candidate')
 assert.equal(r.matched,4)
 const {input,proposed,alternative}=r.question
 assert.notEqual(proposed,alternative)
 assert.ok(!examples.some(e=>e.input.x===input.x))
 const updated=repairFormula({...row,examples:[...examples,{input,expected:alternative}]})
 assert.equal(updated.matched,5)
 assert.notEqual(updated.candidate,r.candidate)
})
test('pending retains the starting expression and partial fits stay separate',()=>{
 const [e]=examples
 const conflict={...row,examples:[...examples,{input:e.input,expected:42}]}
 const r=formulaCatalog([conflict],undefined,{depth:1})
 assert.equal(r.summary.pending,1)
 assert.equal(r.candidates[0].formula,row.formula)
 assert.equal(r.summary.after,r.summary.before)
 assert.equal(formulaCatalog([{...row,examples:[e,e,e]}]).summary.pending,1)
})
test('the four demo repairs reproduce the separately evaluated cases',()=>{
 const rows=read('catalog')
 const copy=structuredClone(rows)
 const r=formulaCatalog(rows,read('validation'))
 assert.deepEqual(rows,copy)
 assert.equal(r.summary.after,44)
 assert.equal(r.summary.validation.after,44)
 assert.equal(r.summary.validation.regressed,0)
 assert.equal(r.summary.proposed,4)
 assert.throws(()=>formulaCatalog(rows,[{id:'wrong',examples}]),/IDs/)
})
test('input formulas are numeric expressions only',()=>{
 for(const formula of ['run(x)','x = 5','x; x','x.toString()','Math.random()','Math.PI','[x][0]','x => x','(x,42)']){
   assert.throws(()=>repairFormula({...row,formula}))
 }
 assert.throws(()=>formulaCatalog([row,row]),/unique/)
})
test('a validation miss is visible and cannot change the selected proposal',()=>{
 // The original ceil(35 / 10) returns 4. Both observed competing fits return 3.
 const r=formulaCatalog([row],[{id:row.id,examples:[{input:{x:35},expected:4}]}])
 assert.equal(r.summary.validation.after,0)
 assert.equal(r.summary.validation.regressed,1)
 assert.equal(r.candidates[0].formula,repairFormula(row).candidate)
})
