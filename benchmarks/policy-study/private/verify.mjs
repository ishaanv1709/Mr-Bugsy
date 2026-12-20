import { readFileSync } from 'node:fs'
import { evaluate } from '../public/evaluate.mjs'
import { isDeepStrictEqual as equal } from 'node:util'
import { join } from 'node:path'

const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
const local = path => read(new URL(path, import.meta.url))
const schema = local('../public/schema.json')
const sameKeys = (a,b) => a && typeof a === 'object' && !Array.isArray(a) &&
  equal(Object.keys(a).sort(), Object.keys(b).sort())

function valid(field, values) {
  if (!Array.isArray(values)) return false
  if (Array.isArray(field)) return values.length > 0 &&
    new Set(values).size === values.length && values.every(v => field.includes(v))
  const [lo,hi] = values
  return values.length === 2 && values.every(Number.isInteger) &&
    field.min <= lo && lo <= hi && hi <= field.max
}

function check(fields, rules, reference) {
  if (!Array.isArray(rules) || rules.length !== reference.length) throw Error('Invalid catalog length')
  reference.forEach((original,i) => {
    const r = rules[i]
    if (!sameKeys(r,original) || r.id !== original.id || r.label !== original.label ||
        !sameKeys(r.when,original.when) ||
        !Object.entries(r.when).every(([k,a]) => valid(fields[k],a))) {
      throw Error('Invalid rule at index '+i)
    }
  })
}

function cases(fields, reference) {
  let seed = 891937
  const rand = n => (seed = seed * 16807 % 2147483647) % n
  const choose = a => a[rand(a.length)]
  const keys = Object.keys(fields)
  const found = new Map()
  const add = x => found.set(JSON.stringify(x), x)
  function sample(a={},b={}) {
    const input = {}
    for (const k of keys) {
      const f = fields[k]
      if (Array.isArray(f)) {
        const choices = (a[k] ?? f).filter(x => (b[k] ?? f).includes(x))
        if (!choices.length) return
        input[k] = choose(choices)
      } else {
        const lo = Math.max(a[k]?.[0] ?? f.min,b[k]?.[0] ?? f.min)
        const hi = Math.min(a[k]?.[1] ?? f.max,b[k]?.[1] ?? f.max)
        if (lo > hi) return
        input[k] = lo + rand(hi-lo+1)
      }
    }
    return input
  }
  for (const [i,{when}] of reference.entries()) {
    for (let j=0;j<4;j++) add(sample(when))
    for (const [k,a] of Object.entries(when)) {
      const f = fields[k]
      const probes = Array.isArray(f) ? f :
        [...new Set([f.min,f.max,...a.flatMap(v => [v-1,v,v+1])])]
          .filter(v => v >= f.min && v <= f.max)
      for (let j=0;j<2;j++) {
        const base = sample(when)
        for (const v of probes) add({...base,[k]:v})
      }
    }
    for (const other of reference.slice(i+1)) {
      const both = sample(when,other.when)
      if (both) add(both)
    }
  }
  for (let j=0;j<200;j++) add(sample())
  let neutral = 0
  for (let j=0;j<20000 && neutral<60;j++) {
    const x = sample()
    if (!evaluate(reference,x).length) { add(x); neutral++ }
  }
  if (neutral<60) throw Error('Insufficient neutral coverage')
  const result = [...found.values()]
  for (let i=result.length-1;i>0;i--) {
    const j=rand(i+1)
    ;[result[i],result[j]]=[result[j],result[i]]
  }
  return result
}

for (const [domain,fields] of Object.entries(schema)) {
  const reference = local('./reference/'+domain+'.json')
  const draft = local('../public/rules/'+domain+'.json')
  const tests = cases(fields,reference)
  const labels = new Set(reference.map(r=>r.label))
  if(labels.size!==reference.length) throw Error('Duplicate labels')
  let changed=0
  reference.forEach((r,i)=>{
    for(const [k,a] of Object.entries(r.when)){
      const b=draft[i].when[k]
      if(equal(a,b))continue
      changed++
      const altered={...r,when:{...r.when,[k]:b}}
      if(!tests.some(x=>evaluate([r],x).length!==evaluate([altered],x).length)) throw Error('Uncovered drift')
    }
  })
  console.log(domain,changed,'isolated changes covered')
}
