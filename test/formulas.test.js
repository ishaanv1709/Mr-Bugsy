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

import {maskCatalog,restoreCatalog} from '../src/formula-labels.js'
test('labels round-trip without losing row identity, method names, constants or examples',()=>{
 const original=read('catalog')
 const {masked,mapping}=maskCatalog(original,()=>0)
 assert.deepEqual(restoreCatalog(original,mapping,masked),original)
 assert.ok(masked.some(r=>r.formula.includes('Math.ceil')))
 assert.ok(!JSON.stringify(masked).includes('members'))
 const index=masked.findIndex(r=>r.formula.includes('Math.min'))
 masked[index].formula=masked[index].formula.replace('Math.min','Math.max')
 const restored=restoreCatalog(original,mapping,masked)
 assert.equal(restored[0].formula,original[0].formula.replace('Math.min','Math.max'))
 masked[0].examples[0].expected++
 assert.throws(()=>restoreCatalog(original,mapping,masked),/Changed examples/)
})
test('labels do not change Math method names when a field shares a name',()=>{
 const rows=[{...row,formula:'Math.ceil(ceil / 10)',examples:examples.map(e=>({input:{ceil:e.input.x},expected:e.expected}))}]
 const {masked,mapping}=maskCatalog(rows)
 assert.equal(masked[0].formula,'Math.ceil(v0 / 10)')
 assert.deepEqual(restoreCatalog(rows,mapping,masked),rows)
})

import {verifyFormulas} from '../src/formula-verify.js'
test('independent verification checks the exact candidate and catches recycled examples',()=>{
 const catalog=read('catalog'), validation=read('validation')
 const {candidates}=formulaCatalog(catalog)
 const result=verifyFormulas(catalog,candidates,validation)
 assert.equal(result.passed,true)
 assert.equal(result.totals.validation,44)
 assert.equal(verifyFormulas(catalog,catalog,validation).passed,false)
 assert.equal(verifyFormulas(catalog,candidates,catalog).totals.overlap,44)
 const tamper=structuredClone(candidates)
 tamper[0].examples.pop()
 assert.throws(()=>verifyFormulas(catalog,tamper,validation),/metadata/)
 for(const c of candidates)c.formula='-1'
 const failed=verifyFormulas(catalog,candidates,validation)
 assert.equal(failed.passed,false)
 assert.equal(failed.totals.regressions,9)
})
