// Local by default. --live produces real action events and no purchases.
// Vercel filters WebDriver visits. Verify a normal visit separately in Analytics.
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import activity from '../public-demo/api/activity.js'

const live = process.argv.includes('--live')
const base = 'https://mr-bugsy.vercel.app'
const browser = await chromium.launch()
const failed = [], sent = [], views = [], scripts = [], umami = []
function status(body) {
  let code
  const res = { setHeader(){}, status(n){ code=n;return this }, end(){} }
  activity({method:'POST',headers:{origin:base,'content-type':'application/json'},body},res)
  return code
}
assert.equal(status({page:'docs',source:'direct',action:'install_copy',text:'irrelevant'}),400)
assert.equal(status({page:'docs',source:'direct',action:'custom'}),400)
try {
  const p = await browser.newPage({ permissions:['clipboard-write','clipboard-read'], viewport:{width:1360,height:900} })
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>failed.push(e.message))
  p.on('response',r=>{
    if(r.url()==='https://gateway.umami.is/api/send' && r.request().method()==='POST') {
      umami.push([r.request().postDataJSON().payload,r.status()])
    }
    if(r.url().endsWith('/_vercel/insights/script.js')) scripts.push(r.status())
    if(r.url().endsWith('/api/activity')) sent.push([r.request().postDataJSON(),r.status()])
    if(r.url().includes('/insights/view')) views.push([r.request().postDataJSON().o,r.status()])
    if(r.status()>=400) failed.push([new URL(r.url()).pathname,r.status()])
  })
  if (!live) await p.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url())
    if(u.href==='https://gateway.umami.is/api/send') return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'content-type'},body:'{}'})
    if(u.origin!==base) return route.abort()
    if(u.pathname==='/api/activity') return route.fulfill({status:status(req.postDataJSON())})
    if(u.pathname==='/_vercel/insights/script.js') return route.fulfill({contentType:'text/javascript',body:''})
    const file='public-demo'+u.pathname+(u.pathname.endsWith('/')?'index.html':'')
    if (file.endsWith('.html')) {
      const body=await readFile(file,'utf8')
      return route.fulfill({contentType:'text/html',body:body.includes('name="umami-website"')?body:body.replace('<head>','<head><meta name="umami-website" content="local-test">')})
    }
    return route.fulfill({path:file}).catch(()=>route.abort())
  })
  for(const path of ['/?utm_source=verification&utm_medium=referral&utm_campaign=launch&private=omit-me','/docs/','/demo/','/about/']){
    await p.goto(base+path,{waitUntil:'networkidle'})
    console.log(path.split('?')[0],await p.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,r)=>n+r.transferSize,0)),'bytes')
    assert(await p.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0)))
    if(path==='/docs/'){
      await p.locator('#start .copy').first().click()
      const m=JSON.parse(await readFile('public-demo/release.json','utf8'))
      assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'npx -y '+base+m.installer)
      await p.locator('#start .copy').last().click()
      for(const link of ['footer a[href$=".tgz"]','footer a[href^="https://github.com"]']){
        await p.locator(link).evaluate(a=>{a.addEventListener('click',e=>e.preventDefault(),{once:true});a.click()})
      }
      await p.waitForLoadState('networkidle')
    }
    if(path==='/demo/'){
      await p.click('#pay')
      await p.click('#replay')
      await p.click('#start')
      assert.match(await p.innerText('#studio'),/Blue hour/)
      await Promise.all([p.waitForEvent('download'),p.click('#download')])
    }
    if(path==='/about/') assert.equal(await p.locator('#feedback-form').count(),1)
    await p.waitForTimeout(live?1600:150)
  }
  console.log('Events',sent.map(([e,s])=>[e.action,s]),'Views',views,'Errors',failed)
  assert.deepEqual(failed,[])
  assert.deepEqual(sent.map(([e])=>e.action).sort(),['demo_complete','demo_lesson','demo_start','github_click','install_copy','package_click','prompt_copy','report_download'])
  for(const [e,s] of sent){
    assert.equal(s,204)
    assert.equal(e.source,'verification')
    assert.deepEqual(Object.keys(e).sort(),['action','page','source'])
  }
  assert.deepEqual(scripts,[200,200,200,200])
  const configured=await p.locator('meta[name="umami-website"]').count()
  if(configured){
    console.log('Umami HTTP responses',umami.map(([e,status])=>[e.name||e.url,status]))
    assert.equal(umami.length,12)
    assert.deepEqual(umami.filter(([e])=>e.name).map(([e])=>e.name).sort(),sent.map(([e])=>e.action).sort())
    assert(umami.every(([e,s])=>s>=200&&s<300&&e.tag==='verification'&&!JSON.stringify(e).includes('omit-me')))
  }
  if(live && views.length){
    assert.equal(views.length,4)
    assert(views.every(([u,s])=>s>=200&&s<300&&!u.includes('omit-me')))
  }
  await p.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}))
  await p.goto(base+'/docs/',{waitUntil:'networkidle'})
  await p.locator('#start .copy').first().click()
  await p.waitForTimeout(600)
  assert.equal(sent.length,8)
  assert.equal(scripts.length,4)
  assert.equal(umami.length,configured?12:0)
  console.log('Global Privacy Control respected')
} finally { await browser.close() }
