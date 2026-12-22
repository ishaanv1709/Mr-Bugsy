import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const base=process.argv[2]||'https://saas-audit-mcp-demo.vercel.app'
const release=JSON.parse(readFileSync('public-demo/release.json'))
const r=await fetch(base+'/release.json')
assert.equal(r.status,200)
assert.deepEqual(await r.json(),release)
const data=JSON.parse(readFileSync('public-demo/examples.json'));assert.deepEqual(await (await fetch(base+'/examples.json')).json(),data);const urls=[base+release.package]
if(process.argv.includes('--github'))urls.push(release.repository+'/releases/download/v'+release.version+release.package)
for(const url of urls){
 const res=await fetch(url)
 assert.equal(res.status,200)
 const hash=createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex')
 assert.equal(hash,release.sha256)
 console.log(url,hash)
}
const browser=await chromium.launch({headless:true})
try{
 for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const path of ['/','/docs/','/demo/#examples']){
  const res=await page.goto(base+path,{waitUntil:'domcontentloaded'})
  assert.equal(res.status(),200)
  assert.equal(await page.locator('.header-download').getAttribute('href'),release.package)
  if(path.includes('docs')){
   await page.context().grantPermissions(['clipboard-read','clipboard-write'])
   for(const [label,cmd] of [['Claude Code','claude'],['Codex','codex']]){
    await page.selectOption('#client',{label})
    const blocks=page.locator('#start .code-block:visible')
    assert.equal(await blocks.count(),2)
    await blocks.first().locator('button').click()
    await page.waitForFunction(async prefix=>(await navigator.clipboard.readText()).includes(prefix),'saas-audit-doctor && '+cmd+' mcp add ')
    const text=await page.evaluate(()=>navigator.clipboard.readText())
    const pkg='npx -y --package=https://saas-audit-mcp-demo.vercel.app'+release.package
    const options=cmd==='claude'?'--scope user --transport stdio ':''
    assert.equal(text,pkg+' -c "saas-audit-doctor && '+cmd+' mcp add '+options+'saas-audit-mcp -- '+pkg+' saas-audit-mcp --simple"')
   }
   await page.getByRole('button',{name:'Copy First review',exact:true}).click()
   await page.waitForFunction(async()=>(await navigator.clipboard.readText()).startsWith('Use Mr Bugsy to review this folder.'))
   await page.click('#start summary')
  }
  if(path.includes('demo')){
   const native=JSON.parse(readFileSync('public-demo/native64.json'))
   assert.deepEqual(await (await fetch(base+'/native64.json')).json(),native)
   await page.waitForFunction(()=>document.querySelector('#native-project').options.length===26)
   for(const [i,r] of native.projects.entries()){
    await page.selectOption('#native-project',String(i))
    const text=await page.locator('#native-result').innerText()
    assert(text.includes(r.project+' · '+r.passed+' native cases passed'))
    for(const row of r.rows)assert(text.includes(row.file)&&text.includes(row.reason||row.modules[0]))
   }
   for(const f of ['observe63','history62'])assert.deepEqual(await (await fetch(base+'/'+f+'.json')).json(),JSON.parse(readFileSync('public-demo/'+f+'.json')))
   await page.waitForFunction(()=>document.querySelector('#obs-project').options.length===10&&document.querySelector('#history-case').options.length===10)
   const ledger=JSON.parse(readFileSync('public-demo/observe63.json'))
   for(const name of ['prior','fresh','stripped']){
    await page.selectOption('#obs-group',name)
    assert.equal(await page.locator('#obs-project option').count(),ledger[name].length)
    for(const [i,row] of ledger[name].entries()){
     await page.selectOption('#obs-project',String(i))
     assert((await page.textContent('#obs-result')).includes(row.project+' · '+row.after.files+' indexed files'))
    }
   }
   for(const [i,row] of JSON.parse(readFileSync('public-demo/history62.json')).cases.entries()){
    await page.selectOption('#history-case',String(i))
    assert((await page.textContent('#history-result')).includes(row.project+' · '+row.counts.recovered+' different'))
    assert.equal(await page.locator('#history-result a').last().getAttribute('href'),'https://github.com/'+row.project+'/commit/'+row.fix)
   }
   assert.equal(await page.locator('a[href$=\"/FUNCTIONAL-RESULTS.md\"]').count(),1)
   assert.equal(await page.locator('a[href$="/RUNTIME-47.md"]').count(),1)
   const example=JSON.parse(readFileSync('public-demo/interface50.json'))
   assert.equal(example.version,'0.22.3')
   for(const set of ['helpers60','fresh61','context58','fresh59','aliases56','fresh57','helpers54','fresh55','workspace52','fresh53']){
   await page.selectOption('#workspace-group',set)
   const ledger=JSON.parse(readFileSync('public-demo/'+set+'.json'))
   assert.equal(ledger.version,['helpers60','fresh61'].includes(set)?'0.22.8':['context58','fresh59'].includes(set)?'0.22.7':['aliases56','fresh57'].includes(set)?'0.22.6':['helpers54','fresh55'].includes(set)?'0.22.5':'0.22.4')
   assert.deepEqual(await (await fetch(base+'/'+set+'.json')).json(),ledger)
   const controls=page.locator('#workspace-detail .workspace-jump')
   const gain=ledger.projects.slice().sort((a,b)=>(b.after-b.before)-(a.after-a.before))[0]
   const empty=ledger.projects.find(x=>!x.after)
   for(const project of [gain.after>gain.before?gain:null,empty].filter(Boolean)){
    await controls.filter({hasText:project.project}).click()
    assert.equal(await page.inputValue('#workspace-project'),project.project)
    await page.selectOption('#workspace-project','')
   }
   for(const p of [ledger.totals,...ledger.projects]){
    await page.selectOption('#workspace-project',p.project??'')
    assert.equal(await page.textContent('#workspace-detail strong'),p.before+' → '+p.after+' completed comparisons')
    if(p.example)assert((await page.getAttribute('#workspace-detail a','href')).includes(p.revision))
   }
   }
   await page.selectOption('#workspace-group','helpers60')
   const allCases=page.locator('#workspace-detail .case-list').first()
   await allCases.locator('summary').click()
   await allCases.locator('input').fill('codex-team/editor.js')
   await allCases.locator('li').first().waitFor()
   assert.match(await allCases.locator('a').first().getAttribute('href'),/codex-team\/editor\.js/)
   await page.selectOption('#workspace-project','codex-team/editor.js')
   const group=page.locator('.case-list').first()
   await group.locator('summary').click()
   await group.locator('li').first().waitFor()
   assert.equal(await group.locator('li').count(),5)
   assert.match(await group.locator('a').first().getAttribute('href'),/utils.cy.ts#L\d+$/)
   await group.locator('button').click()
   assert.equal(await group.locator('li').count(),7)
   await group.locator('input').fill('missing-value-abc')
   assert.equal(await group.locator('li').count(),0)
   await group.locator('input').fill('isfunction')
   assert.equal(await group.locator('li').count(),5)
   await page.selectOption('#workspace-group','context58')
   await page.selectOption('#workspace-project','nextcloud/photos')
   await page.click('#workspace-copy')
   await page.waitForFunction(()=>document.querySelector('#workspace-copy').textContent==='Link copied')
   const proofURL=new URL(await page.evaluate(()=>navigator.clipboard.readText()))
   assert.equal(proofURL.searchParams.get('project'),'nextcloud/photos')
   assert.equal(proofURL.searchParams.get('run'),'context58')
   const linked=await browser.newPage({viewport:{width,height:900}})
   await linked.route('**/fresh53.json',route=>route.abort())
   await linked.goto(proofURL.href)
   await linked.waitForFunction(()=>document.querySelector('#workspace-project').value==='nextcloud/photos')
   assert.equal(await linked.locator('#workspace-group option[value=fresh53]').isDisabled(),true)
   assert.equal(await linked.textContent('#workspace-detail strong'),await page.textContent('#workspace-detail strong'))
   await linked.close()
   await page.bringToFront()
   assert.deepEqual(await (await fetch(base+'/interface50.json')).json(),example)
   for(const [label,output] of [['b, a','b, a'],['10, 2','2, 10']]){
    await page.selectOption('#order-input',{label})
    assert.equal(await page.textContent('#order-detail strong'),label+' → '+output)
    assert((await page.getAttribute('#order-detail a','href')).endsWith('/lib/history/index.js#L98'))
   }
   const extra=JSON.parse(readFileSync('public-demo/fresh51.json'))
   assert.deepEqual(await (await fetch(base+'/fresh51.json')).json(),extra)
   await page.click('#order-proof summary')
   for(const p of example.projects.concat(extra.projects)){
    await page.selectOption('#interface-project',p.project)
    const summary=await page.textContent('#interface-summary')
    assert(summary.includes(p.before+' → '+p.after+'.'))
    assert(summary.includes(p.generated+' generated UI'))
   }
   for(const group of ['replay48','fresh49']){
   const paired=JSON.parse(readFileSync('public-demo/'+group+'.json'))
   await page.selectOption('#latest-group',group)
   assert.equal(paired.version,'0.22.2')
   assert.deepEqual(await (await fetch(base+'/'+group+'.json')).json(),paired)
   for(const p of paired.projects){
    await page.selectOption('#latest-project',p.project)
    assert.equal(await page.textContent('#latest-detail strong'),p.eligible?p.before+' → '+p.after+' of '+p.eligible+' completed':'No supported examples linked')
    if(p.sample)assert((await page.getAttribute('#latest-detail a','href')).includes(p.revision))
   }
   assert.equal(await page.locator('#latest-download').getAttribute('href'),'/'+group+'.json')
   }
   for(const [choice,n] of [[3,1],[4,1],[5,2]]){
    await page.click('[data-median="'+choice+'"]')
    assert((await page.textContent('#decision-results p')).startsWith(n+' of 4'))
    assert.equal(await page.locator('#decision-results a').count(),4)
   }
   await page.click('#proof-start')
   await page.waitForFunction(()=>document.querySelector('#proof-score').textContent==='59 / 60')
   await page.click('#proof-apply')
   await page.waitForFunction(()=>document.querySelector('#proof-score').textContent.includes('60 / 60'))
   console.log('Synthetic demo 59 to 60 confirmed')
   await page.waitForSelector('#example-list li',{timeout:10000})
   for(const [value,count] of [['baseline',data.totals.original],['missed',data.totals.remaining],['added',data.totals.newlyLinked],['unknown',data.totals.unknown],['gained',data.totals.gained],['different',data.totals.different],['all',data.totals.eligible+data.totals.absent]]){
    await page.selectOption('#example-kind',value)
    assert.equal(await page.textContent('#example-count'),count+' examples')
   }
   await page.selectOption('#example-kind','unknown')
   await page.selectOption('#example-blocker',data.blockers[0][0])
   assert.equal(await page.textContent('#example-count'),data.blockers[0][1]+' examples')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1))
   await page.selectOption('#example-project','Unleash/unleash')
   await page.selectOption('#example-kind','gained')
   assert.equal(await page.textContent('#example-count'),data.projects[0].stats.gained+' examples')
   await page.selectOption('#example-kind','all')
   await page.click('#example-more')
   assert.equal(await page.locator('#example-list li').count(),35)
  }
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
  console.log(width,path,'overflow',overflow)
  assert(overflow<=1)
 }
 assert.deepEqual(errors,[])
 await page.close()
 }
}finally{await browser.close()}