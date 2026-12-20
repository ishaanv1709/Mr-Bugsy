import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {quote,units} from '../../../../src/carrier-rate.js'

let seed=0x184cf2db
function int(a,b){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return a+Math.floor(seed/4294967296*(b-a+1))
}
const pick=a=>a[int(0,a.length-1)]
const divisors=[3000,4000,5000,6000,7000], steps=[100,250,500,1000]
const modes=['round','floor','ceil']
function schedule(i){
  const first=int(31,304), base=int(40,1450)
  const minimum=base+first*int(1,4)+int(1,first-1)
  const zones=[base,minimum+int(1,250),minimum+int(301,796),minimum+int(800,2048)]
  for(let j=3;j;j--){
    const k=int(0,j)
    ;[zones[j],zones[k]]=[zones[k],zones[j]]
  }
  return {divisor:divisors[i%5],step:steps[i%4],pool:i%7<3,
    included:(i+Math.floor(i/6))%6,threshold:i===1?8:i===2?40:int(12,39),
    first,extra:i%2?int(1,first-1):int(first+1,500),zones,minimum,
    remote:int(109,2918),residential:int(11,1180),fuelBps:10*int(17,349)+pick([1,3,7,9]),
    fuelOnFees:i%5<3,rounding:modes[Math.floor(i/2)%3]}
}
function damage(t,i){
  if(i%9===0) return {...t}
  const change=(a,x)=>pick(a.filter(y=>y!==x))
  const edits=[
    {divisor:change(divisors,t.divisor),pool:!t.pool},
    {step:change(steps,t.step),included:(t.included+int(1,5))%6},
    {threshold:8+(t.threshold-8+int(1,32))%33,first:t.extra,extra:t.first},
    {zones:[...t.zones.slice(1),t.zones[0]],minimum:int(0,5000)},
    {remote:t.residential,residential:t.remote,fuelOnFees:!t.fuelOnFees},
    {fuelBps:(t.fuelBps+int(33,1720))%3501,rounding:change(modes,t.rounding)}
  ]
  const out={...t}
  for(let j=0,n=2+i%5;j<n;j++) Object.assign(out,edits.splice(int(0,edits.length-1),1)[0])
  return out
}
// Compute the tariff by charging each billable band separately.
function price(t,s){
  const up=(x,d)=>Math.floor((x+d-1)/d)
  const masses=s.packages.map(p=>Math.max(p.grams,up(p.cm3,t.divisor/1000)))
  const sum=a=>a.reduce((x,y)=>x+y,0)
  const count=sum((t.pool?[sum(masses)]:masses).map(w=>up(w,t.step)))
  assert.equal(count,units(t,s))
  let fare=t.zones[s.zone]
  for(let k=t.included+1;k<=count;k++) fare+=k>t.threshold?t.extra:t.first
  if(fare<t.minimum) fare=t.minimum
  const fees=Number(s.remote)*t.remote+Number(s.residential)*t.residential
  const numerator=(fare+Number(t.fuelOnFees)*fees)*t.fuelBps
  const total=fare+fees+Math.floor((numerator+{round:5000,ceil:9999,floor:0}[t.rounding])/10000)
  assert.equal(total,quote(t,s))
  return total
}
const rates=[],tests=[]
let controls=0
for(let i=0;i<36;i++){
  const id='E'+String(i+1).padStart(3,'0'), t=schedule(i), terms=damage(t,i)
  const quotes=[],hidden=[],seen=new Set()
  function add(dest,zone,flags,make){
    for(let attempt=0;attempt<100;attempt++){
      const shipment={packages:make(),zone,remote:!!(flags&1),residential:!!(flags&2)}
      const key=JSON.stringify(shipment)
      if(seen.has(key)) continue
      seen.add(key)
      assert(shipment.packages.length>=1&&shipment.packages.length<=12)
      for(const p of shipment.packages) for(const x of Object.values(p)) assert(Number.isInteger(x)&&x>=1&&x<=1000000)
      dest.push({shipment,expected:price(t,shipment)})
      return
    }
    throw Error('duplicate')
  }
  const h=t.threshold,d=t.divisor/1000,w=t.step
  const scale=n=>[{grams:n*w-int(0,w-1),cm3:int(1,80)}]
  function mixed(){
    return Array.from({length:int(2,12)},(_,j)=>{
      const mass=int(1,w*int(1,19))
      return j%2?{grams:mass,cm3:int(1,mass*d)}:{grams:int(1,mass),cm3:mass*d-int(0,d-1)}
    })
  }
  for(let z=0;z<4;z++){
    const levels=new Set([1,2,3,4,5,6,7,8,9,10,h-2,h-1,h,h+1,h+2,h+3,h+9,h+32,h+97])
    while(levels.size<19) levels.add(int(11,110))
    for(const n of levels) add(quotes,z,0,()=>scale(n))
    for(const n of [1,7,h,h+1,h+9,h+97])
      for(let f=1;f<=3;f++) add(quotes,z,f,()=>scale(n))
    for(const k of [2,h,h+17]) for(const off of [-1,0,1])
      add(quotes,z,0,()=>[{grams:int(1,w),cm3:k*w*d+off}])
    for(let j=0;j<9;j++) add(quotes,z,j%4,mixed)
    for(let f=0;f<4;f++) for(let j=0;j<10;j++){
      add(hidden,z,f,()=>{
        if(j<4) return mixed()
        if(j<7) return scale(int(1,h+2))
        if(j===7) return [{grams:int(1,1000000),cm3:int(1,1000000)}]
        const k=pick([t.included+1,h-1,h,h+1,int(1,120)])
        return [{grams:int(1,k*w),cm3:k*w*d+int(-d,d)}]
      })
    }
  }
  assert.equal(quotes.length,220)
  assert.equal(hidden.length,160)
  const control=quotes.every(q=>quote(terms,q.shipment)===q.expected)
  assert.equal(control,i%9===0)
  if(control) controls++
  rates.push({id,terms,quotes})
  tests.push({id,quotes:hidden})
}
for(const [path,data] of [['../public/rates.json',rates],['holdout.json',tests]])
  writeFileSync(new URL(path,import.meta.url),JSON.stringify(data)+'\n')
console.log({contracts:rates.length,controls,approved:rates.length*220,hidden:tests.length*160})
