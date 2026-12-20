import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {units,quote} from '../../../../src/carrier-rate.js'

let state=9176141
function int(a,b){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  return a+Math.floor((b-a+1)*state/4294967296)
}
const pick=a=>a[int(0,a.length-1)]
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=int(0,i)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
const steps=[100,250,500,1000], divisors=[3000,4000,5000,6000,7000], modes=['floor','round','ceil']
function schedule(i){
  const first=int(28,355), minimum=int(2400,3499)
  return {
    divisor:divisors[i%5],step:steps[i%4],pool:!!(Math.floor(i/4)%2),
    included:int(0,5),threshold:i%3===0?int(8,14):int(15,40),
    first, extra:i%2?int(4,first-14):int(first+14,500),
    zones:shuffle([minimum-int(2,5)*first+int(1,first-1),minimum-int(1,first),minimum+int(1,450),minimum+int(451,1500)]),
    minimum,remote:int(90,2900),residential:int(25,1700),fuelBps:10*int(8,349)+pick([1,3,7,9]),
    fuelOnFees:!!(Math.floor(i/3)%2),rounding:modes[i%3]
  }
}
function migrated(t,i){
  const bad=structuredClone(t)
  if([4,13,22,31].includes(i))return bad
  const other=schedule(i+int(1,19))
  const groups=[['step','pool','divisor'],['included','threshold','first','extra','zones','minimum'],
    ['remote','residential','fuelBps','fuelOnFees','rounding']]
  const changed=new Set(groups.map(pick))
  const count=int(5,14)
  while(changed.size<count)changed.add(pick(groups.flat()))
  for(const key of changed){
    if(key==='zones'){
      for(const j of shuffle([0,1,2,3]).slice(0,int(1,4)))bad.zones[j]=(t.zones[j]+int(50,2200))%5001
    }else if(typeof t[key]==='boolean')bad[key]=!t[key]
    else{
      while(other[key]===t[key])other[key]=schedule(int(0,59))[key]
      bad[key]=other[key]
    }
  }
  return bad
}
function invoice(t,s){
  const up=(a,b)=>Math.floor((a+b-1)/b)
  const masses=s.packages.map(p=>Math.max(p.grams,up(p.cm3,t.divisor/1000)))
  const sum=a=>a.reduce((x,y)=>x+y,0)
  const n=t.pool?up(sum(masses),t.step):sum(masses.map(m=>up(m,t.step)))
  let freight=t.zones[s.zone]
  for(let k=t.included+1;k<=n;k++)freight+=k<=t.threshold?t.first:t.extra
  freight=Math.max(freight,t.minimum)
  const fees=Number(s.remote)*t.remote+Number(s.residential)*t.residential
  const product=(freight+Number(t.fuelOnFees)*fees)*t.fuelBps
  const tax=Math.floor((product+({floor:0,round:5000,ceil:9999})[t.rounding])/10000)
  assert.equal(n,units(t,s))
  assert.equal(freight+fees+tax,quote(t,s))
  return freight+fees+tax
}
const published=[],blind=[]
for(let i=0;i<36;i++){
  const id='W-'+(7100+i),t=schedule(i),terms=migrated(t,i)
  const seen=new Set(),quotes=[],hold=[]
  function add(target,zone,mask,make){
    let shipment,key
    do{
      shipment={packages:make(),zone,remote:!!(mask&1),residential:!!(mask&2)}
      key=JSON.stringify(shipment.packages)
    }while(seen.has(key))
    seen.add(key)
    for(const p of shipment.packages)for(const x of Object.values(p))assert(Number.isInteger(x)&&x>=1&&x<=1000000)
    target.push({shipment,expected:invoice(t,shipment)})
  }
  const dense=grams=>({grams,cm3:int(1,grams*2)})
  const light=cm3=>({grams:int(1,Math.max(1,Math.floor(cm3/9))),cm3})
  const h=t.threshold,d=t.divisor/1000,b=t.step
  for(let z=0;z<4;z++){
    const counts=new Set([1,2,3,4,5,6,7,8,9,10,11,h-2,h-1,h,h+1,h+2,h+3,h+10,80,151,300,500])
    while(counts.size<22)counts.add(int(12,110))
    for(const n of counts)add(quotes,z,0,()=>[dense(n*b-pick([0,b-1,int(0,b-1)]))])
    for(const n of [h-1,h,h+2,42,73,121]){
      add(quotes,z,0,()=>[light(n*d*b+pick([-1,0,1]))])
    }
    for(let k=0;k<9;k++)add(quotes,z,0,()=>Array.from({length:int(2,10)},()=>k%2?
      dense(b*int(1,9)+int(1,10)):pick([dense(int(30,8*b)),light(int(500,38*b))])))
    for(let mask=1;mask<=3;mask++)for(const n of [1,h-1,h+1,55,109])
      add(quotes,z,mask,()=>[dense(n*b-int(0,b-1))])
  }
  for(let j=0;j<160;j++)add(hold,j%4,Math.floor(j/4)%4,()=>{
    if(j<48)return [dense(pick([t.included+1,h,h+1,int(2,65)])*b+int(-5,5))]
    if(j<80)return [light(int(2,133)*b*d+int(-7,7))]
    return Array.from({length:int(2,12)},()=>pick([dense(int(5,13*b)),light(int(10,57*b)),
      {grams:int(1,80000),cm3:int(1,300000)}]))
  })
  assert.equal(seen.size,368)
  for(const examples of [quotes,hold])assert.equal(examples.some(q=>quote(terms,q.shipment)!==q.expected),[4,13,22,31].includes(i)===false)
  published.push({id,terms,quotes:shuffle(quotes)})
  blind.push({id,quotes:shuffle(hold)})
}
for(const [path,data] of [['../public/rates.json',published],['holdout.json',blind]])
  writeFileSync(new URL(path,import.meta.url),JSON.stringify(data)+'\n')
console.log('Verified',published.length,'contracts,',published.flatMap(x=>x.quotes).length,'approved,',blind.flatMap(x=>x.quotes).length,'unseen')
