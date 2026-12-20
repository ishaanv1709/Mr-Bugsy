import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../../.migration-runs/dispatch/'
const c='../carrier-study/'
const wave=Number(process.argv[2])
const names=[['east-bugsy','west-fast'],['east-plain','west-bugsy'],['east-fast','west-vitest'],['east-vitest','west-plain']][wave-1]
mkdirSync(dir,{recursive:true})
const tool={plain:'Plain Node builtins only.',fast:"Use fast-check 4.3.0 (import fc from 'fast-check', fc.sample or fc.assert(fc.property(...))).",vitest:"Use Vitest 4.0.18 (node ../../node_modules/vitest/vitest.mjs run, import {test,expect} from 'vitest', test.each).",bugsy:'Use Mr Bugsy (node repair.mjs writes candidate.json and report.json, inspect and improve).'}
async function run(name){
 const [batch,arm]=name.split('-')
 const p=dir+name+'/'
 mkdirSync(p)
 const saved=dir+'saved/'+name+'/'
 mkdirSync(saved,{recursive:true})
 copyFileSync('start.mjs',p+'start.mjs')
 const wait=()=>new Promise(r=>setTimeout(r,25))
 while(!existsSync(p+'ready'))await wait()
 copyFileSync('submit.mjs',p+'submit.mjs')
 copyFileSync(c+'CONTRACT.md',p+'CONTRACT.md')
 copyFileSync('../../src/carrier-rate.js',p+'carrier-rate.mjs')
 if(arm==='bugsy')copyFileSync(c+'repair.mjs',p+'repair.mjs')
 copyFileSync(batch+'/public/rates.json',p+'rates.json')
 const start=Date.now()
 writeFileSync(p+'TASK.md',`Repair rates.json as quickly as possible while getting ALL unseen quotes correct. Preserve working contracts. After checking, run node submit.mjs once to submit rates.json. Only that first submission counts. Maximum 240s, deadline ${new Date(start+240000).toTimeString()}. Any mismatch scores as timeout for timing. Use Node builtins and any custom scripts here. ${tool[arm]} No outside files, network, git or agents. Do not edit supplied scripts.`)
 while(!existsSync(p+'entry.json')&&Date.now()-start<=240000)await wait()
 const received=Date.now()
 const elapsed=existsSync(p+'entry.json')?received-start:null
 if(elapsed!==null&&elapsed>=0&&elapsed<=240000)copyFileSync(p+'entry.json',saved+'rates.json',1)
 const result={name,start,received,elapsed}
 writeFileSync(saved+'clock.json',JSON.stringify(result))
 console.log(result)
 return result
}
await Promise.all(names.map(run))
