import {writeFileSync} from 'node:fs'
import {randomInt} from 'node:crypto'

const random=(a,b)=>randomInt(a,b+1)
const pick=a=>a[random(0,a.length-1)]
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=random(0,i)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
const put=(file,obj)=>writeFileSync(file,JSON.stringify(obj,null,file.endsWith('rates.json')?2:0)+'\n')
const products='events exports imports lookups labels alerts checks reports archives transfers uploads scans jobs renders emails messages requests searches'.split(' ')
const blocks=[1,5,10,20,25,50,100]
const changes=shuffle([...Array(6).fill(0),...Array(7).fill(1),...Array(9).fill(2),...Array(3).fill(4),...Array(10).fill(3),...Array(5).fill(5),...Array(5).fill(6),...Array(9).fill(7)])
const starter=products.flatMap(name=>['core','plus','team'].map((plan,i)=>({
  id:name+'-'+plan,
  price:random(35,455),
  included:random(4+i*14,28+i*14)*4,
  block:pick(blocks)
})))
function shift(x,lo,hi,size){
  return x+pick([-size,size].filter(d=>x+d>=lo&&x+d<=hi))
}
const rates=starter.map(({id,price,included,block},i)=>{
  const mask=changes[i]
  if(mask&1)price=shift(price,1,500,random(1,19))
  if(mask&2)included=shift(included,0,300,random(1,18))
  if(mask&4)block=blocks[shift(blocks.indexOf(block),0,blocks.length-1,1)]
  return {id,price,included,block}
})
const charge=({price,included,block},u)=>price*Math.ceil(Math.max(0,u-included)/block)
const usage=starter.map(()=>[])
function bundle(train){
  const tier=random(0,2), scale=pick([100,200,350,600,900])
  const indices=shuffle(starter.map((_,i)=>i))
  if(train&&random(1,100)<=60)indices.sort((a,b)=>Number(b%3===tier)-Number(a%3===tier))
  let total=0
  const lines=indices.slice(0,train?random(6,15):random(2,22)).map(i=>{
    const {id,included,block}=starter[i]
    const u= train ? pick([
      random(0,scale), random(0,450), random(0,750),
      included+random(-25,30), included+random(-30,150),
      included+random(0,5)*block+random(-24,24)
    ]) : random(0,1300)
    const units=Math.max(0,u)
    total+=charge(rates[i],units)
    if(train)usage[i].push(units)
    return {id,units}
  })
  return {lines,total}
}
let history
do{
  usage.forEach(a=>a.length=0)
  history=Array.from({length:1620},()=>bundle(true))
}while(rates.some(({included,block},i)=>[0,1].some(d=>usage[i].filter(u=>u>=included+d&&(u-included-d)%block===0).length<2)))
for(const row of shuffle([...history]).slice(0,126)){
  const size=pick([random(1,5000),random(1,100)*25,random(1,250)])
  row.total+=row.total>size&&random(0,9)<7?-size:size
}
const held=Array.from({length:500},()=>bundle(false))
for(const r of rates){
  for(const u of [0,r.included-1,r.included,r.included+1,r.included+r.block,r.included+r.block+1,r.included+5*r.block+1,random(301,1000)]){
    held.push({lines:[{id:r.id,units:u}],total:charge(r,u)})
  }
}
for(let k=0;k<180;k++){
  let total=0
  const lines=shuffle([...rates]).slice(0,random(4,12)).map(r=>{
    const units=r.included+random(0,4)*r.block+random(-1,1)
    total+=charge(r,units)
    return {id:r.id,units}
  })
  held.push({lines,total})
}
put('public/rates.json',starter)
put('public/history.json',history)
put('private/reference-rates.json',rates)
put('private/held.json',shuffle(held))
