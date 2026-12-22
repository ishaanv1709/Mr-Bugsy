import test from 'node:test'
import assert from 'node:assert/strict'
import {behaviorSamples} from '../src/behavior-samples.js'
import {projectReview} from '../src/project-review.js'
const files=(content,path='src/cart.ts')=>[{path,content}]
const price='export function charge(quantity:number){return quantity>=10?quantity*3:quantity*4}'
test('find a business boundary without test files',async()=>{
 const r=(await projectReview(files(price),null,true)).structuredContent
 assert.equal(r.summary.compared,0)
 assert.equal(r.firstAction.kind,'sample')
 assert.match(r.verdict,/Behavior observed/)
 assert.ok(r.samples.rows.some(x=>x.args[0]===10&&x.display==='30'))
 const next=(await projectReview(files(price.replace('>=','>')),null,true,null,r.samples.outcomes)).structuredContent
 assert.equal(next.samples.changed,1)
 assert.deepEqual(next.samples.rows.find(x=>x.changed).args,[10])
 assert.match(next.verdict,/Review behavior/)
})
test('flat functions remain visible after a change',async()=>{
 const prior=await behaviorSamples(files(price))
 const flat=await behaviorSamples(files(price.replace('quantity*3:quantity*4','0:0')),prior.outcomes)
 assert.equal(flat.lost.length,0)
 assert.ok(flat.changed)
 assert.equal((await behaviorSamples([],prior.outcomes)).lost.length,prior.rows.length)
 await assert.rejects(behaviorSamples([],[...prior.outcomes,...prior.outcomes]))
})
test('UI property assignment and translation output remain private',async()=>{
 const r=await behaviorSamples(files("ui.formatLabel=function(text){return 'private_label_'+text.trim() }".replace('private_label','rare_label'),'app.min.js'))
 assert.ok(r.rows.length>1)
 assert.ok(!JSON.stringify(r).includes('rare_label'))
})
test('does not count constants, test files, missing dependencies or failed calls',async()=>{
 for(const input of [files('function times(n){return n*0}'),files(price,'tests/a.ts'),files('function f(n){return absent(n)}'),files('function f(n){throw Error(n)}')])assert.equal((await behaviorSamples(input)).rows.length,0)
})
test('list examples stay separate',async()=>{
 const r=await behaviorSamples(files('function distinct(items:Item[]){return items.filter((x,i)=>items.findIndex(y=>y.text===x.text)===i)}'))
 assert.ok(r.rows.some(x=>x.args[0].length===3&&x.display==='list (2 items)'))
})
test('plural form selection checks real output range in guest',async()=>{
 const {structuredContent:r}=await projectReview(files('const rule="nplurals=2; plural=n > 10 ? 2 : 1;"','l10n/en.js'),null,true)
 assert.equal(r.summary.compared,0)
 assert.equal(r.hypotheses.completed,8)
 assert.equal(r.hypotheses.disagrees,4)
})
test('no execution of unrelated module setup or nondeterministic functions',async()=>{
 const x=await behaviorSamples(files('throw Error();'+price+';function unstable(n:number){return Math.random()*n}'))
 assert.ok(x.rows.length)
 assert.ok(x.rows.every(r=>r.symbol==='charge'))
})
