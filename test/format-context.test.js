import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples,addReplay} from '../src/example-replay.js'
import {formatterSpy,describeFormatter} from '../src/format-context.js'
const fixture=(mock='vi.spyOn(Intl,"NumberFormat").mockImplementation(locale=>({format:(value:number)=>value.toLocaleString(locale)}))')=>[
 {path:'cart.ts',content:'export function total(n){return new Intl.NumberFormat(navigator.language,{maximumFractionDigits:2}).format(n)}'},
 {path:'cart.test.ts',content:`import {total} from './cart'
 ${mock}
 it('uses the display contract',()=>{expect(total(1234.567)).toEqual("1,234.567")})`}]
test('an optimistic mock gets a separate comparison and no extra coverage credit',async()=>{
 const report={decision:'No blocker in this sample'}
 const r=await addReplay(report,fixture(),{browser:false})
 assert.equal(r.summary.compared,1)
 assert.equal(r.summary.different,1)
 assert.equal(report.decision,'Verify before launch')
 assert.match(report.first.title,/mock/)
 assert.equal(r.rows[0].formatterComparison.mock,'1,234.567')
 assert.equal(r.rows[0].formatterComparison.native,'1,234.57')
 assert.match(describeFormatter(r).join(' '),/cart.test.ts:2/)
})
test('no supported mock means no claim about its behavior',async()=>{
 for(const spy of ['','vi.spyOn(Intl,"NumberFormat").mockImplementation(()=>external())','beforeEach(()=>vi.spyOn(Intl,"NumberFormat").mockImplementation(()=>({})))']){
  const r=await replayExamples(fixture(spy),{browser:false})
  assert.equal(r.summary.different,1)
  assert.deepEqual(describeFormatter(r),[])
 }
 assert.equal(formatterSpy(fixture('vi.spyOn(Intl,"NumberFormat").mockImplementation(()=>fetch("/"))')[1]),undefined)
})
test('unrelated browser capabilities stay unverified',async()=>{
 const files=fixture()
 files[0].content=files[0].content.replace('navigator.language','navigator.userAgent')
 const r=await replayExamples(files,{browser:false})
 assert.equal(r.summary.unknown,1)
 assert.equal(r.summary.compared,0)
})
test('mock does not replace real output or pass a broken native test',async()=>{
 const files=fixture('jest.spyOn(Intl,"NumberFormat").mockImplementation(()=>({format:()=> "fake"}))')
 files[1].content=files[1].content.replace('"1,234.567"','"1,234.57"')
 const r=await replayExamples(files,{browser:false})
 assert.equal(r.rows[0].status,'consistent')
 assert.equal(r.rows[0].formatterComparison.status,'different')
 assert.equal(r.rows[0].formatterComparison.mock,'withheld')
 assert.equal(r.rows[0].formatterComparison.masked,false)
})
