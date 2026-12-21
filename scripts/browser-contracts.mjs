import {rewindDemo} from '../src/rewind-demo.js'
import {copyFileSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {filesFromFolder} from '../core.js'
import {bindings} from '../src/security/auto-bind.js'
import {controls} from '../src/security/launch-controls.js'
import {suite} from '../src/security/execution.js'
const base='public-demo/proof/'
mkdirSync(base,{recursive:true})
for(const file of ['scenarios.js','auto-handlers.js'])copyFileSync('src/security/'+file,base+file)
for(const file of ['pricing.mjs','fixtures/service.mjs'])copyFileSync('examples/automatic/'+file,base+file.split('/').pop().replace('.mjs','.js'))
const plan=bindings(await filesFromFolder('examples/automatic'))
if(plan.matched!==60)throw Error('Incomplete sample')
const body=readFileSync('src/security/execution.js','utf8').split('const own=')[1].split('export function sourceExecution')[0]
writeFileSync(base+'evaluate.js',"import {scenarios} from './scenarios.js'\nconst equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)\nexport const suite="+JSON.stringify(suite)+"\nconst controls="+JSON.stringify(controls)+"\nconst own="+body)
writeFileSync(base+'fixture.json',JSON.stringify(plan)+'\n')

writeFileSync('public-demo/rewind.json',JSON.stringify(rewindDemo(),null,2)+'\n')

for(const file of ['recovery.js','rehearsal.js'])copyFileSync('src/'+file,base+file)
copyFileSync('examples/demo-app/src/api/invoice.js',base+'invoice-fixture.js')
writeFileSync(base+'ownership.js',readFileSync('src/ownership.js','utf8').replace('../examples/demo-app/src/api/invoice.js','./invoice-fixture.js'))
