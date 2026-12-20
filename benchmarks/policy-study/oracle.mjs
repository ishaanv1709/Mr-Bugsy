import {readFileSync,appendFileSync,existsSync} from 'node:fs'
import {evaluate} from './evaluate.mjs'
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
const schemas=json('schema.json')
const log=new URL('usage.log',import.meta.url)
const seen=new Map(Object.keys(schemas).map(k=>[k,new Set()]))
const reference=new Map()
if(existsSync(log))for(const s of readFileSync(log,'utf8').trim().split('\n').filter(Boolean)){
 const [domain,key]=JSON.parse(s)
 seen.get(domain).add(key)
}
export function remaining(domain){return 1000-seen.get(domain).size}
export function oracle(domain,input){
 if(!seen.has(domain))throw Error('Invalid domain')
 const fields=Object.entries(schemas[domain])
 if(!fields.every(([k,d])=>Array.isArray(d)?d.includes(input[k]):Number.isInteger(input[k])&&input[k]>=d.min&&input[k]<=d.max))throw Error('Invalid input')
 const key=JSON.stringify(fields.map(([k])=>input[k]))
 if(!seen.get(domain).has(key)){
  if(remaining(domain)<=0)throw Error('Reached budget for '+domain)
  appendFileSync(log,JSON.stringify([domain,key])+'\n')
  seen.get(domain).add(key)
 }
 if(!reference.has(domain))reference.set(domain,json('../../../benchmarks/policy-study/private/reference/'+domain+'.json'))
 return evaluate(reference.get(domain),input)
}
