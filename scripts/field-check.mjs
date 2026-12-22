import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const srv=createServer(async(req,res)=>{try{
const f='public-demo'+req.url+(req.url.endsWith('/')?'index.html':'')
if(f.includes('..'))throw Error()
const data=await readFile(f)
res.setHeader('Content-Type',({png:'image/png',svg:'image/svg+xml',js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',json:'application/json'})[f.split('.').pop()]||'application/octet-stream')
res.end(data)}catch{res.writeHead(404);res.end()}})
await new Promise(r=>srv.listen(0,'127.0.0.1',r))
const base=process.argv[2]||'http://127.0.0.1:'+srv.address().port
const browser=await chromium.launch()
try{
for(const width of [1360,390,320]){
 const page=await browser.newPage({viewport:{width,height:895},permissions:['clipboard-read','clipboard-write']})
 page.setDefaultTimeout(30000);if(width===320)await page.emulateMedia({reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const path of ['','docs','demo']){
 await page.goto(base+'/'+(path?path+'/':''));await page.evaluate(()=>document.fonts.ready);assert(await page.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0)))
 if(process.env.SHOTS)await page.screenshot({animations:"disabled",path:process.env.SHOTS+'/'+(path||'home')+width+'.png',fullPage:width===390||width===1360})
 assert.equal(await page.locator('header .brand img').getAttribute('src'),'/mr-bugsy.png');if(!path){if(width===320)assert.equal(await page.locator('.console').evaluate(e=>getComputedStyle(e).animationName),'none');await page.click('.modes button:last-child');assert((await page.locator('.answer').innerText()).includes('workspace'));assert.equal(await page.locator('.lenses article').count(),3);assert((await page.locator('#features').innerText()).includes('Forward-Deployed Engineering (FDE)'));for(const el of await page.locator('.lenses summary').all()){await el.click();assert(await el.locator('..').locator('pre code').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)}await page.locator('.risk').last().click();await page.click('#briefcopy');assert((await page.evaluate(()=>navigator.clipboard.readText())).includes('retention'))}
 if(path==='docs'){
 for(const btn of await page.locator('.tabs button').all()){await btn.click();for(const code of await btn.locator('xpath=../..').locator('.pane:visible .code').all()){await code.locator('.copy').click();assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r',''),await code.locator('code').textContent())}}
 await page.fill('input[type=search]','docker');assert(await page.locator('aside a[href="#native"]').isVisible())}
 if(path==='demo'){
 await page.click('a[href="#case"]')
 const play=action=>page.click('[data-action="'+action+'"]')
 await play('pair1');await play('pay');await play('status')
 assert((await page.innerText('#balance')).includes('$80 charged'))
 await page.click('#startover')
 for(const a of ['pair2','pay','retry','browse','bookings','open','share'])await play(a)
 assert((await page.innerText('#balance')).includes('$160 charged'))
 assert((await page.innerText('#journey-ui')).includes('C09'))
 await play('review')
 await page.waitForSelector('.evidence')
 assert.equal(await page.locator('#badge').innerText(),'$160 charged')
 const expected=[['$80 charged','$80 charged','$80 charged'],['View tickets','View tickets'],['Email hidden','Email visible']]
 for(const [i,set] of expected.entries()){
 await page.locator('.cases button').nth(i).click()
 assert.equal(await page.locator('.evidence.pass').count(),0)
 if(i===1){await page.click('#ticket-action');assert((await page.innerText('#screen')).includes('Tickets not shown'))}
 await page.click('#repair')
 if(i===1){await page.click('#ticket-action');assert((await page.innerText('#screen')).includes('Ready to scan'))}
 for(const [j,v] of set.entries()){
 await page.selectOption('#scenario',String(j))
 assert((await page.locator('.evidence.pass').innerText()).includes('Observed · '+v))
 }
 await page.selectOption('#scenario','0')
 await page.click('#before')
 assert.equal(await page.locator('.evidence.pass').count(),0)
 await page.click('#after')
 }
 assert((await page.innerText('#count')).startsWith('3 of 3'))
 await page.click('#resetcase')
 assert((await page.innerText('#count')).startsWith('0 of 3'))
 await play('pay');await play('retry');await page.click('#allfix')
 assert((await page.innerText('#count')).startsWith('3 of 3'))
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savecase')])
 const report=JSON.parse(await readFile(await download.path(),'utf8'))
 assert.equal(report.visitorRun.replay.payment,'$80 charged');assert.equal(report.visitorRun.attempts,2)
 assert.equal(report.findings.flatMap(r=>r.after).filter(r=>r.pass).length,7)
 assert.equal(report.findings.flatMap(r=>r.before).filter(r=>!r.pass).length,4)
 await page.click('#archive > summary')
 await page.click('.round-options button');assert((await page.locator('output').textContent()).includes('floor'))
 await page.click('#proof-start');await page.click('#proof-apply');await page.waitForFunction(()=>document.querySelector('#proof-score').textContent.includes('60 / 60'))
 assert.equal(await page.locator('#projects option').count(),26);for(let i=0;i<26;i++){await page.selectOption('#projects',String(i));assert((await page.locator('#results').textContent()).length>15)}
 assert.equal(await page.locator('#answer').textContent(),'3')
 await page.locator('.round-options button').last().click()
 assert.equal(await page.locator('#answer').textContent(),'4')
 }
 const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 console.log(width,path,extra,errors);assert.equal(extra,0);assert.deepEqual(errors,[])
 }
 await page.close()
}
}finally{await browser.close();srv.close()}
