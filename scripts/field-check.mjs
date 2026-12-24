import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,readdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const library=JSON.parse(await readFile('src/prompt-library.json','utf8'))
const manifest=JSON.parse(await readFile('public-demo/release.json','utf8'))
const emDash=/\u2014|&(?:mdash|#0*8212|#x0*2014);|\\u(?:2014|\{2014\})|\\2014\b/i
for(const file of await readdir('public-demo',{recursive:true})){
 if(/\.(?:html?|css|m?js|svg|txt|json)$/i.test(file)){
  assert.doesNotMatch(await readFile('public-demo/'+file,'utf8'),emDash,file)
 }
}
const srv=createServer(async(req,res)=>{try{
const f='public-demo'+req.url+(req.url.endsWith('/')?'index.html':'')
if(f.includes('..'))throw Error()
const data=await readFile(f)
res.setHeader('Content-Type',({png:'image/png',webp:'image/webp',svg:'image/svg+xml',js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',json:'application/json'})[f.split('.').pop()]||'application/octet-stream')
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
 assert.equal(await page.locator('header .brand img').getAttribute('src'),'/brand.webp');if(!path){
   if(width===320)assert.equal(await page.locator('.dawn .sun img').evaluate(e=>getComputedStyle(e).animationName),'none')
   for(const [label,proof] of [['Product','empty workspace'],['Reliability','Enrollment times out'],['Security','billing permissions']]){
     await page.locator('.dawn .input',{hasText:label}).click()
     assert.equal(await page.locator('.dawn .input[aria-pressed=true]').textContent(),label)
     await page.locator('.dawn .proof-link').click()
     assert((await page.locator('.dawn dialog').innerText()).includes(proof))
     assert.equal(await page.locator('.dawn dialog a').isVisible(),label==='Reliability')
     await page.keyboard.press('Escape')
     assert.equal(await page.locator('.dawn dialog').isVisible(),false)
   }
   assert.equal(await page.locator('.lenses article').count(),3);assert.equal(await page.locator('.lenses li').count(),12);assert((await page.locator('#features').innerText()).includes('Forward-Deployed Engineering (FDE)'));for(const el of await page.locator('.lenses summary').all()){await el.click();assert(await el.locator('..').locator('pre code').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)}await page.locator('.risk').last().click();await page.click('#briefcopy');assert((await page.evaluate(()=>navigator.clipboard.readText())).includes('retention'))}
 if(path==='docs'){
 assert.equal(await page.locator('.manual section').nth(1).getAttribute('id'),'start')
 assert.equal(await page.locator('#connector a').first().getAttribute('href'),'#full-review')
 const app=page.locator('#setup-app')
 assert.equal(await app.inputValue(),'1')
 for(const [id,label] of [['1','Codex Desktop'],['4','Claude Code Desktop'],['2','Claude Code CLI'],['3','Codex + Claude Code CLI']]){
  await app.selectOption(id)
  const setup=page.locator('#setup-steps .code:visible')
  assert.equal(await setup.count(),1)
  assert((await setup.innerText()).includes(label))
  await setup.locator('.copy').click()
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npx -y https://mr-bugsy.vercel.app'+manifest.installer+' '+id)
 }
 const archive=page.locator('details:has(#archive-command)')
 await archive.locator('summary').click()
 assert.equal(await archive.locator('a').getAttribute('href'),'https://mr-bugsy.vercel.app'+manifest.installer)
 await archive.locator('.copy').click()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'npx -y --package=".'+manifest.installer+'" mr-bugsy-setup')
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
 await archive.locator('summary').click()
 assert.equal(await page.locator('.manual section').nth(2).getAttribute('id'),'sources')
 assert.equal(await page.locator('#sources [role=tab]').count(),3)
 for(const [id,type,needle] of [['local-folder','folder','workflow "release"'],['github-repo','github','https://github.com/OWNER/REPO'],['live-url','website','https://example.com']]){
  const section=page.locator('#'+id)
  await page.locator('#tab-'+id).click()
  assert.equal(new URL(page.url()).hash,'#'+id)
  assert.equal(await page.locator('#sources [role=tabpanel]:visible').count(),1)
  assert.equal(await page.locator('#tab-'+id).getAttribute('aria-selected'),'true')
  await section.locator('.copy').click()
  const text=(await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r','')
  assert.equal(text,library.fullRequests[type])
  assert(text.includes(needle)&&text.includes('review_saas_product')&&text.includes('source_type "'+type+'"'))
  assert(text.includes('workflow "release"')&&text.includes('review_baseline')&&text.includes('plan.calls'))
  assert.equal(text.includes('render_public true'),type==='website')
  assert.equal(text,await section.locator('pre code').textContent())
  assert.doesNotMatch(text,emDash)
  assert.equal(await section.locator('pre code strong').count(),4)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
 }
 await page.locator('#tab-live-url').press('ArrowRight')
 assert(await page.locator('#local-folder').isVisible())
 await page.locator('#local-folder a[href="#folder-report"]').click()
 assert.equal(new URL(page.url()).hash,'#folder-report')
 assert.equal(await page.locator('#folder-report > table tbody tr').count(),4)
 await page.locator('#codex-reply summary').click()
 assert((await page.locator('#codex-reply').innerText()).includes('save.js:2–3'))
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
 await page.locator('#codex-reply summary').click()
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
 await page.locator('#tab-local-folder').press('End')
 assert(await page.locator('#live-url').isVisible())
 const prompts=page.locator('#prompts details')
 assert.equal(await prompts.count(),26)
 const search=page.locator('#prompt-search')
 await search.fill('review_fde')
 assert.equal(await page.locator('#prompts details:visible').count(),1)
 await search.fill('zzznomatches')
 assert.equal(await page.locator('#prompts details:visible').count(),0)
 await search.fill('')
 for(const prompt of await prompts.all()){
  await prompt.locator('summary').click()
  assert.equal(await prompt.locator('p code').textContent(),await prompt.getAttribute('data-tool'))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
  assert.equal(await prompt.locator('pre code').textContent(),library.shortRequests[await prompt.getAttribute('data-tool')].message)
  if(width===1360||await prompt.getAttribute('data-tool')==='review_saas_product'){
   await prompt.locator('.copy').click()
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),await prompt.locator('pre code').textContent())
  }
 }
 for(const btn of await page.locator('.tabs button').all()){await btn.click();for(const code of await btn.locator('xpath=../..').locator('.pane:visible .code').all()){await code.locator('.copy').click();assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r',''),await code.locator('code').textContent())}}
 await page.fill('aside input[type=search]','docker');assert(await page.locator('aside a[href="#native"]').isVisible())}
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
