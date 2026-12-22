import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'

const pins=JSON.parse(readFileSync(new URL('../benchmarks/currency32-pins.json',import.meta.url)))
async function fetchSource({path,sha256}){
 const url='https://raw.githubusercontent.com/'+pins.project+'/'+pins.revision+'/'+path
 const res=await fetch(url,{signal:AbortSignal.timeout(30000)})
 assert(res.ok,'Could not read '+path+' ('+res.status+')')
 const content=await res.text()
 assert.equal(createHash('sha256').update(content).digest('hex'),sha256,'Source changed at '+path)
 return {path,content}
}
const files=[]
for(let i=0;i<pins.files.length;i+=4)files.push(...await Promise.all(pins.files.slice(i,i+4).map(fetchSource)))
console.log('Medusa currency conversion',pins.revision)
const base=await replayExamples(files.slice(0,2),{browser:false})
assert.equal(base.summary.unknown,16)
const original=await replayExamples(files,{browser:false})
assert.equal(original.summary.consistent,16)
assert.equal(original.summary.unknown,0)
assert.deepEqual(original.rows.map(x=>x.id),base.rows.map(x=>x.id))
console.log('Two isolated files:',base.summary.unknown,'unknown. With dependencies:',original.summary.consistent,'matched.')
console.log('One conversion used',original.rows[0].sourceModules.join(' → '))
const altered=files.map(f=>f.path===original.rows[0].path?{...f,content:f.content.replace('Math.pow(10, power)','Math.pow(10, power + 1)')}:f)
const wrong=await replayExamples(altered,{browser:false})
assert(wrong.summary.different>0)
assert.equal(wrong.summary.compared,16)
const restored=await replayExamples(files,{browser:false})
assert.deepEqual(restored.rows,original.rows)
console.log('Deliberate in-memory multiplier change:',wrong.summary.different,'disagreements. Original restored:',restored.summary.consistent,'matched.')
console.log('No payment service was contacted. Only the pinned original comparisons count toward coverage.')
