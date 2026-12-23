import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const server = createServer(async (req,res)=>{
  const path = req.url.split('?')[0]
  if (!/^\/[\w./-]*$/.test(path) || path.includes('..')) return res.writeHead(404).end()
  const file = path.endsWith('/') ? path+'index.html' : path
  const types={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2'}
  const mime=types[file.split('.').pop()]
  if (!mime) return res.writeHead(404).end()
  try {res.setHeader('Content-Type',mime);res.end(await readFile('public-demo'+file))}
  catch {res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base=process.argv[2]||'http://127.0.0.1:'+server.address().port
const browser=await chromium.launch()
try{
const p=await browser.newPage()
for(const route of ['/','/docs/','/demo/','/about/']){
 await p.goto(base+route)
 assert.equal(await p.locator('header nav a[href="/about/"]').count(),1)
 assert.equal(await p.locator('footer a[href="/about/#feedback"]').count(),1)
}

for(const width of [1320,768,390,320]){
await p.setViewportSize({width,height:874});await p.evaluate(()=>scrollTo(0,0))
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
assert.equal(await p.locator('form button').isVisible(), true)
}
await p.locator('form button').click();assert.equal(await p.locator(':invalid').count()>0,true)
await p.fill('input[name=title]','Gallery & setup test')
await p.fill('textarea','The sample review stopped before my result.\nTest only.')
await p.selectOption('select',{label:'Codex'})
const url=await p.locator('form').evaluate(form=>form.action)
assert.equal(url,'https://github.com/ishaanv1709/Mr-Bugsy/issues/new')
await p.route('https://github.com/**',r=>r.fulfill({status:200,body:'Intercepted before submission'}))
await p.click('form button'); await p.waitForURL('https://github.com/**')
const target=new URL(p.url())
assert.equal(target.searchParams.get('title'),'[Codex] Gallery & setup test')
assert(target.searchParams.get('body').includes('before my result.'))
console.log('About page checked, 4 widths and GitHub handoff',target.pathname)
}

finally{await browser.close();server.close()}
