import {createRequire} from 'node:module'
const load=createRequire(import.meta.url)
export function oracle(domain,input){
  if(!['warehouse','ledger','subscriptions'].includes(domain))throw Error('Invalid domain')
  return structuredClone(load('../../benchmarks/migration-study/private/reference/'+domain+'.mjs').run(structuredClone(input)))
}
