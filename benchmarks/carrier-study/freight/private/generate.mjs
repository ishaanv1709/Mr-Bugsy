import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const path = name => new URL(name, import.meta.url)
const source = readFileSync(path('../../../../src/carrier-rate.js'))
const forward = await import('data:text/javascript;base64,' + source.toString('base64'))

let seed = 2938172
function int(a,b) {
  seed = (Math.imul(1664525,seed)+1013904223) >>> 0
  return a + Math.floor((b+1-a)*seed/4294967296)
}
function shuffle(list) {
  for(let i=list.length-1;i>0;i--) {
    const j=int(0,i)
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
const pick = list => list[int(0,list.length-1)]
const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i))
const divisors=[3000,4000,5000,6000,7000], steps=[100,250,500,1000], modes=['floor','round','ceil']
const up = (x,d) => Math.floor((x+d-1)/d)
function calculate(t,s) {
  const masses=s.packages.map(p=>Math.max(p.grams,up(p.cm3,t.divisor/1000)))
  const sum=a=>a.reduce((x,y)=>x+y,0)
  const count=t.pool?up(sum(masses),t.step):sum(masses.map(m=>up(m,t.step)))
  let price=t.zones[s.zone]
  for(let k=t.included+1;k<=count;k++) price+=k<=t.threshold?t.first:t.extra
  price=Math.max(price,t.minimum)
  const fees=Number(s.remote)*t.remote+Number(s.residential)*t.residential
  const taxable=price+(t.fuelOnFees?fees:0)
  const bias={ceil:9999,round:5000,floor:0}[t.rounding]
  return [count,price+fees+Math.floor((taxable*t.fuelBps+bias)/10000)]
}

function contract(i) {
  const minimum=int(720,2950), first=int(63,385)
  const extra=i%2?int(1,first-34):int(first+34,500)
  return {
    divisor:divisors[i%5],step:steps[i%4],pool:Boolean(i&4),
    included:i%6,threshold:int(8,40),first,extra,
    zones:shuffle([minimum-int(1,Math.min(minimum,first*2)),minimum-int(10,Math.min(minimum,first*4)),minimum+int(1,620),minimum+int(621,1900)]),
    minimum,remote:int(55,3000),residential:int(12,2250),
    fuelBps:int(21,3500),fuelOnFees:Boolean(i&8),rounding:modes[(i+Math.floor(i/6))%3]
  }
}

function corrupt(t,i) {
  const u=structuredClone(t)
  const bounds={included:[0,5],threshold:[8,40],first:[1,500],extra:[1,500],minimum:[0,5000],remote:[0,3000],residential:[0,3000],fuelBps:[0,3500]}
  const groups=[['divisor','pool','step'],['included','threshold','first','extra','minimum','zones'],['remote','residential','fuelBps','fuelOnFees','rounding']]
  for(const group of groups) {
    for(const key of shuffle(group).slice(0,int(1,group.length))) {
      if(key==='zones') {
        for(const z of shuffle([0,1,2,3]).slice(0,int(1,4))) u.zones[z]=(t.zones[z]+int(15,790))%5001
      } else if(typeof t[key]==='boolean') u[key]=!t[key]
      else {
        const choices={step:steps,divisor:divisors,rounding:modes}[key]
        do u[key]=choices?pick(choices):int(...bounds[key])
        while(u[key]===t[key])
      }
    }
  }
  return u
}

const training=[],holdout=[]
const controls=new Set(shuffle(repeat(36,i=>i)).slice(0,4))
for(const i of shuffle(repeat(36,i=>i))) {
  const id='FR-'+(10000+179*i+int(0,178))
  const t=contract(i), terms=controls.has(i)?structuredClone(t):corrupt(t,i)
  const seen=new Set(), quotes=[], hidden=[]
  function add(out,zone,mask,packages) {
    const shipment={packages,zone,remote:!!(mask&1),residential:!!(mask&2)}
    const key=JSON.stringify(shipment)
    if(seen.has(key)) return false
    seen.add(key)
    assert(packages.length>=1 && packages.length<=12)
    for(const p of packages) for(const v of [p.grams,p.cm3]) assert(Number.isInteger(v)&&v>=1&&v<=1000000)
    const [count,expected]=calculate(t,shipment)
    assert.equal(forward.units(t,shipment),count)
    assert.equal(forward.quote(t,shipment),expected)
    out.push({shipment,expected})
    return true
  }
  const dense=g=>({grams:g,cm3:int(1,2*g)})
  const light=v=>({grams:int(1,Math.floor(v/8)),cm3:v})
  const mixed=()=>repeat(int(2,12),()=>pick([dense(int(1,14*t.step)),light(int(50,75*t.step))]))
  const h=t.threshold,d=t.step*t.divisor/1000
  for(let z=0;z<4;z++) {
    const levels=new Set([1,2,3,4,5,6,7,8,h-3,h-2,h-1,h,h+1,h+2,h+3,h+6,h+11,60,93,131])
    while(levels.size<25) levels.add(int(9,120))
    for(const n of levels) {
      while(!add(quotes,z,0,[dense(n*t.step-pick([0,t.step-1,int(0,t.step-1)]))])) {}
    }
    for(let j=0;j<9;j++) {
      const edge=[5,5,h,h,48,48,19,67,101][j]*d
      while(!add(quotes,z,0,[light(edge+[0,1,0,1,0,1,int(2,d-1),-1,1][j])])) {}
    }
    for(let j=0;j<4;j++) while(!add(quotes,z,0,mixed())) {}
    for(let j=0;j<5;j++) {
      const n=[1,Math.max(6,h-2),h+1,int(h+2,55),int(57,110)][j]
      const pieces=j===4?mixed():[dense(n*t.step-int(0,t.step-1))]
      for(let mask=1;mask<=3;mask++) assert(add(quotes,z,mask,pieces))
    }
  }
  for(let j=0;j<144;j++) {
    const z=j%4,mask=Math.floor(j/4)%4
    const n=pick([int(1,9),h+int(-3,4),int(10,140)])
    const sample=()=>pick([[dense(n*t.step-int(0,t.step-1))],[light(n*d+int(-2,2))],mixed(),repeat(int(1,4),()=>({grams:int(1,1000000),cm3:int(1,1000000)}))])
    while(!add(hidden,z,mask,sample())) {}
  }
  assert.equal(quotes.length,212)
  assert.equal(hidden.length,144)
  assert.equal(quotes.every(q=>forward.quote(terms,q.shipment)===q.expected),controls.has(i))
  training.push({id,terms,quotes:shuffle(quotes)})
  holdout.push({id,quotes:shuffle(hidden)})
}
assert.equal(new Set(training.map(x=>x.id)).size,36)
for(const [name,data] of [['../public/rates.json',training],['holdout.json',holdout]]) {
  writeFileSync(path(name),JSON.stringify(data)+'\n')
  assert.deepEqual(JSON.parse(readFileSync(path(name),'utf8')),data)
}
console.log('Verified 36 contracts, 4 controls, 7632 approved and 5184 unseen quotes.')
