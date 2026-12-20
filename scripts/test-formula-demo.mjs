import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {repairFormula} from '../src/formula-repair.js'

const content=path=>readFileSync(new URL('../public-demo/'+path,import.meta.url))
const {row,q,decisions}=JSON.parse(content('rounding.json'))
assert.deepEqual(repairFormula(row).question,q)
for(const decision of decisions){
 const result=repairFormula({...row,examples:[...row.examples,{input:q.input,expected:decision.expected}]})
 assert.equal(result.candidate,decision.candidate)
 assert.equal(result.matched,decision.matched)
}
const browser=await chromium.launch({headless:true})
try{
 for(const width of [375,1366]){
   const page=await browser.newPage({viewport:{width,height:880}})
   const files=new Set(['demo/index.html','rounding.json','style.css','rounding.css','rounding.js','live.js','copy.js','owl.png','vendor/archivo-black-latin.woff2'])
   await page.route('**/*',route=>{
     const url=new URL(route.request().url())
     const path=url.pathname.slice(1)
     if(url.hostname!=='local.demo'||!files.has(path))return route.abort()
     const types={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',woff2:'font/woff2',png:'image/png'}
     return route.fulfill({contentType:types[path.split('.').pop()],body:content(path)})
   })
   await page.goto('https://local.demo/demo/index.html#question')
   const card=page.locator('#question')
   for(const decision of decisions){
     const button=card.getByRole('button',{name:decision.expected+' credits'})
     await button.click({timeout:5000})
     assert.equal(await button.getAttribute('aria-pressed'),'true')
     assert.equal(await card.locator('output').textContent(),decision.candidate)
     assert.equal(await card.locator('[aria-pressed="true"]').count(),1)
     assert(await card.evaluate(node=>node.scrollWidth<=node.clientWidth))
   }
   await page.evaluate(()=>document.fonts.ready)
   if(process.argv.includes('--preview'))await card.screenshot({path:'.migration-runs/preview-'+width+'.png'})
   await page.close()
   console.log(width,'both saved choices reproduced')
 }
}finally{await browser.close()}
