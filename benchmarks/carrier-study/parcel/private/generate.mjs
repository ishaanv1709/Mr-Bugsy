import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { quote, units } from '../../../../src/carrier-rate.js'

let state = 0x82ba7c15
function int(lo, hi) {
  state = (Math.imul(1664525,state) + 1013904223) >>> 0
  return lo + Math.floor(state / 2**32 * (hi-lo+1))
}
const choose = xs => xs[int(0,xs.length-1)]
function shuffle(xs) {
  for (let i=xs.length-1;i>0;i--) {
    const j=int(0,i)
    ;[xs[i],xs[j]]=[xs[j],xs[i]]
  }
  return xs
}
const steps=[100,250,500,1000], divisors=[3000,4000,5000,6000,7000]
const rounding=['ceil','round','floor']
function terms(i) {
  const minimum=int(900,2850), first=int(65,325)
  return {
    divisor:divisors[i%5], step:steps[i%4], pool:!!(Math.floor(i/4)%2),
    included:int(0,5), threshold:int(11,40), first,
    extra:i%2 ? int(13,first-23) : int(first+22,499),
    zones:shuffle([minimum-int(320,850),minimum-int(1,285),minimum+int(30,520),minimum+int(600,1900)]),
    minimum, remote:int(121,2950), residential:int(60,1380),
    fuelBps:int(80,690)*5, fuelOnFees:!!int(0,1), rounding:rounding[i%3]
  }
}
function damage(t) {
  const u=structuredClone(t)
  const fields=shuffle(Object.keys(t)).slice(0,int(6,14))
  for (const k of fields) {
    do {
      if (typeof t[k]==='boolean') u[k]=!t[k]
      else if (k==='zones') {
        for (const z of shuffle([0,1,2,3]).slice(0,int(2,4))) u.zones[z]=int(100,4800)
      } else u[k]=terms(int(0,59))[k]
    } while (JSON.stringify(u[k])===JSON.stringify(t[k]))
  }
  return u
}
function evaluate(t,s) {
  const up=(a,b)=>Math.trunc((a+b-1)/b)
  const masses=s.packages.map(p=>up(Math.max(p.grams*t.divisor,p.cm3*1000),t.divisor))
  const n=t.pool ? up(masses.reduce((a,b)=>a+b),t.step) : masses.reduce((a,b)=>a+up(b,t.step),0)
  let subtotal=t.zones[s.zone]
  for(let j=t.included+1;j<=n;j++) subtotal+=j>t.threshold?t.extra:t.first
  if(subtotal<t.minimum) subtotal=t.minimum
  let after=0
  for(const k of ['remote','residential']) if(s[k]) {
    if(t.fuelOnFees) subtotal+=t[k]
    else after+=t[k]
  }
  const offset={floor:0,round:5000,ceil:9999}[t.rounding]
  const expected=after+Math.trunc((subtotal*(10000+t.fuelBps)+offset)/10000)
  assert.equal(n,units(t,s))
  assert.equal(expected,quote(t,s))
  return expected
}
function samples(t) {
  const seen=new Set(), approved=[], test=[]
  const {step:d,threshold:h,divisor:v,included:f}=t
  function add(dest,packages,zone,bits) {
    for(const p of packages) for(const a of Object.values(p)) assert(Number.isInteger(a)&&a>=1&&a<=1000000)
    const shipment={packages,zone,remote:!!(bits&1),residential:!!(bits&2)}
    const key=JSON.stringify(shipment)
    if(seen.has(key)) return false
    seen.add(key)
    dest.push({shipment,expected:evaluate(t,shipment)})
    return true
  }
  const dense=grams=>({grams,cm3:int(1,Math.min(1000000,grams*2))})
  const bulky=cm3=>({grams:int(1,Math.max(1,Math.floor(cm3/9))),cm3})
  function mixed(count) {
    return Array.from({length:count},()=>int(0,1)?dense(int(10,10*d)):bulky(int(50,40*d)))
  }
  for(let z=0;z<4;z++) {
    const levels=[1,2,f+1,f+2,f+3,f+4,h-3,h-2,h-1,h,h+1,h+2,h+3,h+9,h+24,int(120,400),int(450,900)]
    for (const [i,n] of levels.entries()) {
      const p=[dense(n*d-choose([0,1,d-1,int(1,d-2)]))]
      add(approved,p,z,0)
      add(approved,p,z,1+(i+z)%3)
    }
    for(const n of [2,5,8,h,h+1]) {
      add(approved,[bulky(n*d*v/1000+choose([-1,0,1]))],z,0)
      add(approved,mixed(int(2,7)),z,0)
    }
  }
  while(approved.length<216) {
    const z=int(0,3), p=mixed(int(1,10))
    for(let b=0;b<4&&approved.length<216;b++) add(approved,p,z,b)
  }
  while(test.length<160) {
    const n=choose([1,f+1,h,h+1,int(1,65)])
    const p=choose([
      [dense(n*d+int(-2,2))],
      [bulky(n*d*v/1000+int(-2,2))],
      mixed(int(2,12)),
      Array.from({length:int(1,5)},()=>({grams:int(1,18000),cm3:int(1,95000)})),
      [dense(int(1,420000))]
    ])
    add(test,p,int(0,3),int(0,3))
  }
  return [shuffle(approved),shuffle(test)]
}
const publicRows=[], hiddenRows=[]
for(let i=0;i<40;i++) {
  const id='parcel-'+String(i+1).padStart(3,'0')
  const t=terms(i), control=[4,17,24,36].includes(i)
  const [quotes,hidden]=samples(t)
  const exported=control?t:damage(t)
  for(const set of [quotes,hidden]) assert.equal(set.every(q=>quote(exported,q.shipment)===q.expected),control)
  publicRows.push({id,terms:exported,quotes})
  hiddenRows.push({id,quotes:hidden})
}
for(const [file,rows] of [['../public/rates.json',publicRows],['holdout.json',hiddenRows]]) {
  writeFileSync(new URL(file,import.meta.url),'[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n')
  console.log(rows.length, rows.reduce((s,r)=>s+r.quotes.length,0))
}

