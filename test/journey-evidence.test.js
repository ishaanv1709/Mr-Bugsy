import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {createServer} from 'node:http'
import {fixedEnvironment,retainedGrowth} from '../src/runtime-evidence.js'
import {releaseReview} from '../src/release-review.js'
import {inspectPublicExperience} from '../src/experience.js'
import {browserExecutable} from '../browser.js'

test('browser compares distance and repeated operations for different viewport widths',async t=>{
 let fixed=false
 const server=createServer((req,res)=>{
  res.setHeader('Content-Type','text/html')
  res.end('<html lang="en"><title>Demo</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>@media(max-width:500px){p{margin-top:'+(fixed?5:900)+'px}}</style><button>Buy now</button><p>Trusted by 500 customers</p><section><table><tbody>'+
    '<tr><td><button>Archive</button></td></tr>'.repeat(20)+'</tbody></table>'+(fixed?'<button>Select all</button>':'<button disabled>Select all</button>')+'</section></html>')
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>server.close())
 const run=async()=>inspectPublicExperience({url:'http://127.0.0.1:'+server.address().port,max_pages:1},{allowHttpForTest:true,urlValidator:async s=>new URL(s)})
 const before=await run()
 assert.equal(before.findings.filter(f=>f.id==='repeated-single-action').length,2)
 assert.deepEqual(before.findings.filter(f=>f.id==='proof-spacing').map(f=>f.evidence.slice(0,3)),['390'])
 fixed=true
 const after=await run()
 assert.equal(after.pages[0].layouts.length,2)
 assert.ok(!after.findings.some(f=>['repeated-single-action','proof-spacing'].includes(f.id)))
})
test('catalog gaps link to literal journey call sites and clear after translation',async()=>{
 const root=mkdtempSync(join(tmpdir(),'translation-'))
 mkdirSync(join(root,'locales'))
 writeFileSync(join(root,'locales/en.json'),'{"plan":{"next":"Continue","name":"My plan"}}')
 writeFileSync(join(root,'billing.tsx'),'const t=useTranslations("plan"); const label=t("next")')
 writeFileSync(join(root,'locales/es.json'),'{}')
 const run=async()=> (await releaseReview({source:root})).results.review_product_engineering.localizedJourneys
 const hits=await run()
 assert.equal(hits.length,1)
 assert.equal(hits[0].key,'plan.next')
 assert.equal(hits[0].source,'billing.tsx:1')
 writeFileSync(join(root,'locales/es.json'),'{"plan":{"next":"Siguiente"}}')
 assert.deepEqual(await run(),[])
})
test('regional English baselines match nested catalogs and show intentional fallback hints',async()=>{
 const source=mkdtempSync(join(tmpdir(),'regional-'))
 for(const locale of ['en-GB','es','de']){
  const path=join(source,'app/src/locales',locale)
  mkdirSync(path,{recursive:true})
  writeFileSync(join(path,'form.json'),locale==='en-GB'?'{"continue":"Continue"}':'{}')
 }
 writeFileSync(join(source,'app/src/onboarding.ts'),'const label=t("continue")')
 writeFileSync(join(source,'app/src/i18n.ts'),"const defaultLocale='en-GB';merge(defaults,labels)")
 const result=await releaseReview({source})
 const missing=result.findings.filter(f=>f.kind==='missing translation entries')
 assert.equal(missing.length,1)
 assert.deepEqual(missing[0].proof.catalogs.map(x=>x.missing),[1,1])
 assert.equal(result.results.review_product_engineering.localizedJourneys[0].fallbackHint,'app/src/i18n.ts')
})
test('a singular noun can carry count but other interpolation inputs still matter',async()=>{
 const source=mkdtempSync(join(tmpdir(),'plural-'))
 mkdirSync(join(source,'locales'))
 mkdirSync(join(source,'.cursor'))
 writeFileSync(join(source,'.cursor/notes.md'),'[plan](missing.md)')
 writeFileSync(join(source,'locales/en.json'),'{"forms_one":"{{count}} form by {{names}}","forms_other":"{{count}} forms"}')
 writeFileSync(join(source,'locales/ar.json'),'{"forms_one":"نموذج واحد","forms_other":"{{count}} نماذج"}')
 const {findings}=await releaseReview({source})
 assert.equal(findings.length,1)
 assert.match(findings[0].detail,/names/)
})
test('literal dependency review excludes comments and configurable destinations',()=>{
 const files=[{path:'src/live.ts',content:[
  '// fetch("http://localhost:9876")',
  'fetch(process.env.API_URL)',
  'axios.get("https://staging.example.org/orders")',
  'fs.readFileSync("/Users/sample/settings.json")',
  'fetch("http://[::1]:7000/api")',
  'api.post("/users/current/state")'
 ].join('\n')},{path:'scripts/test.js',content:'fetch("http://localhost")'},{path:'prod.py',content:'requests.get("https://dev.example.org")'}]
 const result=fixedEnvironment(files)
 assert.deepEqual(result.map(x=>x.evidence),['src/live.ts:3','src/live.ts:4','src/live.ts:5','prod.py:1'])
 assert.ok(!JSON.stringify(result).includes('sample/settings'))
})
test('retained memory measurements distinguish spikes, sustained growth and step changes',()=>{
 const run=retainedMiB=>retainedGrowth({retainedMiB,intervalSeconds:30,allowedGrowthMiB:4})
 assert.equal(run([12,11,12,11,10,12,11,12,25]),true)
 assert.match(run([12,11,12,16,15,17,23,20,21]),/three windows/)
 assert.equal(run([10,10,10,20,20,20,20,20,20]),null)
})
test('measured steady allocation growth and bounded reuse in a separate runtime',()=>{
 for(const bounded of [true,false]){
  const result=spawnSync(process.execPath,['--expose-gc','-e','const held=[],samples=[];for(let i=0;i<12;i++){held['+(bounded?'0':'i')+']=new Array(300000).fill(i);global.gc();samples.push(Math.round(process.memoryUsage().heapUsed/1048576))};console.log(JSON.stringify(samples))'],{encoding:'utf8',windowsHide:true})
  assert.equal(result.status,0,result.stderr)
  const outcome=retainedGrowth({retainedMiB:JSON.parse(result.stdout),intervalSeconds:1,allowedGrowthMiB:6})
  assert.equal(outcome===true,bounded)
 }
})
test('Playwright screenshot drift is recorded without reading images or test titles',async()=>{
 const source=mkdtempSync(join(tmpdir(),'visual-regression-'))
 const require=createRequire(import.meta.url)
 const cli=join(dirname(require.resolve('playwright/package.json')),'cli.js')
 const run=async(color,update=false)=>{
  const code="const {test,expect}=require("+JSON.stringify(require.resolve('playwright/test'))+");test.use({viewport:{width:320,height:200},launchOptions:{executablePath:"+JSON.stringify(browserExecutable())+"}});test('plan',async({page})=>{await page.setContent('<body style=\"background:"+color+"\">Plan</body>');await expect(page).toHaveScreenshot('plan.png',{timeout:8000})})"
  writeFileSync(join(source,'plan.spec.cjs'),code)
  const r=spawnSync(process.execPath,[cli,'test','--reporter=json','--workers=1',...(update?['--update-snapshots']:[])],{cwd:source,encoding:'utf8',windowsHide:true,timeout:35000})
  const parsed=JSON.parse(r.stdout)
  writeFileSync(join(source,'playwright-report.json'),r.stdout)
  const report=await releaseReview({source})
  return {status:r.status,visual:report.results.review_business_rules.ci.visualDifferences,images:parsed.suites[0]?.specs[0]?.tests[0]?.results[0].attachments.map(a=>a.name)}
 }
 assert.equal((await run('blue',true)).status,0)
 const changed=await run('purple')
 assert.equal(changed.status,1)
 assert.equal(changed.visual,1,JSON.stringify(changed.images))
 const repaired=await run('blue')
 assert.equal(repaired.status,0)
 assert.equal(repaired.visual,0)
})
