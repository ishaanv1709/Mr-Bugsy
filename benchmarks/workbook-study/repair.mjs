import {formulaFiles} from '../../../src/formula-catalog.js'
import {readFileSync,copyFileSync} from 'node:fs'
for(const name of ['a','b']){
 const summary=formulaFiles(name+'.json')
 const {details}=JSON.parse(readFileSync(summary.directory+'/report.json'))
 console.log(name,summary)
 copyFileSync(summary.directory+'/candidate.json',name+'.candidate')
 for(const r of details)if(r.status==='pending')console.log('pending',r.id,r.initial,r.matched,r.proposal)
}
