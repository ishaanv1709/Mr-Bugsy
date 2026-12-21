import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{})
try{
for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.hostname!=='example.test')return r.abort()
  return r.fulfill({path:'public-demo'+url.pathname+(url.pathname.endsWith('/')?'index.html':'')}).catch(()=>r.abort())
 })
 const start=Date.now()
 await page.goto('https://example.test/demo/#proof',{waitUntil:'domcontentloaded',timeout:90000})
 await page.locator('#proof-apply').waitFor({timeout:30000})
 assert.match(await page.innerText('#proof-score'),/59/)
 await page.click('#proof-apply')
 await page.getByText(/All three responses passed/).waitFor()
 assert.equal(await page.locator('#proof-list details').count(),60)
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#proof-save')])
 const data=JSON.parse(readFileSync(await dl.path()))
 assert.equal(data.summary.corrected,3)
 assert.equal(data.summary.cases,190)
 assert.equal(data.summary.passed,60)
 assert.equal(data.summary.regressed,0)
 assert.ok(await page.locator('#proof').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 console.log(width,Date.now()-start,errors)
 assert.deepEqual(errors,[])
 await page.click('#proof-start')
 await page.locator('#proof-apply').waitFor()
 await page.click('#rw-start')
 await page.locator('#rw-free').waitFor()
 assert.equal(await page.locator('.rw-cell').count(),4)
 await page.click('#rw-paid')
 assert.match(await page.innerText('#rw-status'),/1 and 4/)
 await page.click('#rw-free')
 assert.match(await page.innerText('#rw-status'),/2 and 3/)
 const [guard]=await Promise.all([page.waitForEvent('download'),page.click('#rw-save')])
 assert.equal(JSON.parse(readFileSync(await guard.path())).expected,0)
 assert.ok(await page.locator('#rewind').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 assert.deepEqual(errors,[])
 await page.click('#run-ownership')
 assert.match(await page.innerText('#run-invoice-before'),/A sees B . YES/)
 assert.match(await page.innerText('#run-invoice-scoped'),/A sees B . NO/)
 for(let i=0;i<8;i++){
  await page.selectOption('#run-failure',{index:i})
  assert.match(await page.innerText('#run-recovered-count'),/lost receipt . 1 effects/)
  await page.click('#run-next')
  assert.match(await page.innerText('#run-phase'),/Step 2/)
 }
 for(let i=0;i<3;i++){
  await page.selectOption('#run-lens',{index:i})
  await page.locator('#run-answers button').last().click()
  assert.match(await page.innerText('#run-decision'),/Keep B/)
 }
 const [run]=await Promise.all([page.waitForEvent('download'),page.click('#run-save')])
 const summary=JSON.parse(readFileSync(await run.path()))
 assert.equal(summary.failures.length,8)
 assert.equal(Object.keys(summary.decisions).length,3)
 assert.equal(summary.invoice.scoped.aSeesB,'NO')
 assert.ok(await page.locator('#rehearse').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 assert.deepEqual(errors,[])
 console.log('Release rehearsal verified',width)
 await page.close()
}
}finally{await browser.close()}
