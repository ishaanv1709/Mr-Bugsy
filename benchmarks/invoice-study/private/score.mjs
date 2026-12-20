import {readFileSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

if(process.argv.length!==3||!isAbsolute(process.argv[2]))throw Error('Expected absolute path to rates.json')
const read=name=>readFileSync(new URL(name,import.meta.url))
for(const line of read('SHA256SUMS').toString().trim().split(/\r?\n/)){
  const [hash,name]=line.split('  ')
  assert.equal(createHash('sha256').update(read(name)).digest('hex'),hash,'Fixture changed: '+name)
}
const ids=new Set(JSON.parse(read('reference-rates.json')).map(x=>x.id))
const candidate=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))
assert(Array.isArray(candidate)&&candidate.length===ids.size,'Wrong catalog size')
const rates=new Map()
for(const row of candidate){
  assert.deepEqual(Object.keys(row).sort(),['block','id','included','price'])
  const {id,price,included,block}=row
  assert(ids.delete(id),'Unknown or repeated ID')
  assert(Number.isInteger(price)&&price>=1&&price<=500,'Invalid price')
  assert(Number.isInteger(included)&&included>=0&&included<=300,'Invalid allowance')
  assert([1,5,10,20,25,50,100].includes(block),'Invalid block')
  rates.set(id,row)
}
const cases=JSON.parse(read('held.json'))
const failed=[]
cases.forEach(({lines,total},index)=>{
  let sum=0
  for(const {id,units} of lines){
    const r=rates.get(id)
    const excess=Math.max(0,units-r.included)
    sum+=r.price*Math.floor((excess+r.block-1)/r.block)
  }
  if(sum!==total)failed.push(index)
})
console.log(JSON.stringify({exact:cases.length-failed.length,total:cases.length,failed}))
