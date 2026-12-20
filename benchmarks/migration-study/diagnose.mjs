import {readFileSync,writeFileSync} from 'node:fs'
import {prepare} from './prepare.mjs'
import {oracle} from './oracle.mjs'
import {reconcile,encode} from '../../src/reconcile.js'
for(const domain of process.argv.slice(2)){
 const result=reconcile({source:readFileSync(domain+'.mjs','utf8'),seeds:JSON.parse(readFileSync(domain+'.seeds.json')),oracle:xs=>xs.map(x=>encode(oracle(domain,x))),prepare,count:6000})
 writeFileSync(domain+'.candidate',result.source)
 writeFileSync(domain+'.json',JSON.stringify(result.report,null,2))
 const {examples,...info}=result.report
 console.log(domain,JSON.stringify(info),examples.slice(0,3).map(e=>JSON.stringify(e)))
}
