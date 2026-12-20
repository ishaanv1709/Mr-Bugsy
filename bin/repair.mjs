#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs'
import {repairPlan,compileSuite} from '../src/repair-kit.js'
const [mode,file,output]=process.argv.slice(2)
if(mode==='plan'&&file)console.log(JSON.stringify(repairPlan(readFileSync(file,'utf8')),null,2))
else if(mode==='build'&&file&&output)writeFileSync(output,compileSuite(JSON.parse(readFileSync(file,'utf8'))).code,{flag:'wx'})
else if(mode==='protect'&&file==='--approved-local-fixture'){
 const {protect}=await import('../src/guard.js')
 console.log(JSON.stringify(protect(process.argv.slice(4)),null,2))
}
else if(mode==='measure'&&file==='--approved-local-fixture'){
 const {measure}=await import('../src/measure.js')
 console.log(JSON.stringify(measure(process.argv.slice(4)),null,2))
}
else throw Error('Use plan brief.md or build traces.json regression.mjs')
