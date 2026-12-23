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
 assert.equal(await page.locator('.manual section').nth(1).getAttribute('id'),'start')
 assert.equal(await page.locator('#connector a').first().getAttribute('href'),'#hosted')
 for(const [id,count] of [['hosted',14],['start',26]]){
  const list=page.locator('#'+id+' [data-tool]')
  assert.equal(await list.count(),count)
  await list.first().evaluate(el=>el.closest('details').open=true)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
 }
 assert.equal(await page.locator('.manual section:not(#start) pre').filter({hasText:'npx'}).count(),0)
 assert.equal(await page.locator('#prompts details').count(),9)
 const prompt=page.locator('#prompts details').first()
 await prompt.locator('summary').click()
 await prompt.locator('.copy').click()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await prompt.locator('code').textContent())
 const config=await page.request.get(base+'/bugsy-mcp.json')
 const args=(await config.json()).mcpServers['saas-audit-mcp'].args
 assert.equal(args.at(-1),'saas-audit-mcp')
 const setup=page.locator('#start .code').first()
 assert.equal(await page.locator('.manual pre').filter({hasText:'npx'}).count(),1)
 await setup.locator('.copy').click()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),"npx -y --package=https://saas-audit-mcp-demo.vercel.app/mr-bugsy-setup-0.25.0.tgz mr-bugsy-setup")
 await page.locator('#start details').first().evaluate(el=>el.open=true)
 const url=page.locator('#hosted .code').first()
 await url.locator('.copy').click()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'https://saas-audit-mcp-demo.vercel.app/api/mcp')
 const icon=await page.request.get(base+'/bugsy-icon.png')
 assert(icon.ok() && (await icon.body()).length<10240)
 assert((await page.locator('#hosted .pane:visible').innerText()).includes('Server URL'))
 for(const btn of await page.locator('.tabs button').all()){await btn.click();for(const code of await btn.locator('xpath=../..').locator('.pane:visible .code').all()){await code.locator('.copy').click();assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r',''),await code.locator('code').textContent())}}
 await page.fill('input[type=search]','docker');assert(await page.locator('aside a[href="#native"]').isVisible())}
 if(path==='demo'){
 await page.click('a[href="#case"]')
 await page.click('#pay')
 assert.equal(await page.innerText('#message'),'Course ready')
 assert.equal(await page.locator('#restore,#service').count(),0)
 await page.waitForFunction(()=>!document.querySelector('#replay').disabled)
 assert.equal(await page.innerText('#access'),'Course locked')
 await page.click('#replay')
 await page.waitForSelector('#start')
 assert.equal(await page.innerText('#access'),'Lesson 1 unlocked')
 assert.equal(await page.innerText('#score'),'3 mismatches before · 0 after')
 await page.click('#start')
 assert((await page.innerText('#studio')).includes('Blue hour'))
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#download')])
 assert.equal(JSON.parse(await readFile(await download.path(),'utf8')).rows.length,3)
 await page.click('#startover')
 await page.selectOption('#name','Alex')
 await page.check('#news')
 await page.click('#pay')
 await page.waitForFunction(()=>!document.querySelector('#replay').disabled)
 assert((await page.innerText('#score')).startsWith('2 mismatches'))
 await page.click('#replay')
 await page.waitForSelector('#start')
 assert.equal(await page.innerText('#score'),'2 mismatches before · 0 after')
 await page.click('#old')
 assert.equal(await page.innerText('#access'),'Course locked')
 await page.click('#fixed')
 assert.equal(await page.innerText('#access'),'Lesson 1 unlocked')
 await page.click('#startover')
 await page.click('#pay')
 await page.click('#startover')
 await page.waitForTimeout(1800)
 assert.equal(await page.locator('#pay').count(),1)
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
