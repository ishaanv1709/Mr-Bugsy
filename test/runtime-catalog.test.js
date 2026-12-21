import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindings} from '../src/security/auto-bind.js'
import {replayExamples} from '../src/example-replay.js'
const run=content=>replayExamples([{path:'renamed.tsx',content}],{browser:false})
test('a private predicate can be fixed, renamed, retested or missing',async()=>{
 const bad='function hasText(x:any,k:string):x is {[key:string]:string}{return !!x && k in x}'
 const fixed=bad.replace('k in x','k in x && typeof x[k]==="string"')
 const plan=bindings([{path:'elsewhere.ts',content:bad}])
 assert.equal(plan.runtime[0].cases,5)
 assert.equal(plan.matched,0)
 assert.equal((await run(bad)).summary.different,3)
 assert.equal((await run(fixed.replace('hasText','renamed'))).summary.consistent,5)
 assert.equal((await run('')).summary.executedContracts,0)
 const unavailable=await run(bad.replace('!!x','missingProvider(x)'))
 assert.equal(unavailable.summary.unknown,5)
 assert.equal(unavailable.summary.executedContracts,0)
})
test('form rendering exercises prop forwarding, not just JSX attributes',async()=>{
 const form='function Example({action,children}:any){return <form action={action}><label htmlFor="a">A</label><input id="a" name="a"/>{children}</form>}'
 assert.equal((await run(form)).summary.consistent,2)
 assert.equal((await run(form.replace('action={action}','action="lost"'))).summary.different,2)
})
test('a clock controlled by the guest compares singular and plural boundaries',async()=>{
 const source='function elapsed(d:Date){const seconds=(new Date().getTime()-d.getTime())/1000;return seconds<3600?"2 minutes ago":"2 hours ago"}'
 const a=await run(source)
 assert.equal(a.summary.compared,6)
 assert.equal(a.summary.different,4)
})
test('factories and destructured JSX do not run when there is no matching contract',async()=>{
 assert.equal((await run('export function Plain(){return <div/>}')).summary.compared,0)
})
