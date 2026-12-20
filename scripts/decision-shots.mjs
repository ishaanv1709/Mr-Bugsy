import {chromium} from 'playwright'
import {browserExecutable} from '../browser.js'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:browserExecutable(),headless:true})
try{
 const page=await browser.newPage({viewport:{width:1270,height:760}})
 await page.context().setOffline(true)
 for(const [i,name] of ['before','agent','team'].entries()){
  const report=read('replay/results/'+name+'-report.md','utf8').trim().replaceAll('\r','').split('\n')
  const json=JSON.parse(read('replay/results/'+name+'.json'))
  assert.equal(json.decision.verdict,report[2])
  const {passed,unknown,failed}=json.decision.manifest.counts
  await page.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${read('public-demo/vendor/archivo-black-latin.woff2').toString('base64')})}body{margin:0;padding:50px 64px;background:#181716;color:#faf4e7;font:24px Arial}header,footer{display:flex;align-items:center;justify-content:space-between;font:18px Consolas,monospace}header div{display:flex;align-items:center;gap:16px;font:27px A}h1{font:70px A;letter-spacing:-4px;margin:36px 0 15px}b{color:#ff8246}main{border-top:1px solid #625c57;border-bottom:1px solid #625c57;margin:27px 0;padding:18px 0}p{margin:0;font:21px/1.5 Arial}footer{font-size:16px}</style><header><div><img width="60" src="data:image/png;base64,${read('public-demo/owl.png').toString('base64')}">${report[0].slice(2)}</div>0${i+1} / 03 · ${['ORIGINAL','AGENT REPAIR','TEAM CONTROLS'][i]}</header><h1>${report[2]}</h1><b>${passed} passed &nbsp; / &nbsp; ${failed} failed &nbsp; / &nbsp; ${unknown} unknown</b><main></main><footer><span>${report[4]}</span><span>LOCAL FIXTURE</span></footer>`)
  await page.evaluate(lines=>{for(const text of lines.filter(Boolean)){const p=document.createElement('p');p.textContent=text;document.querySelector('main').append(p)}},report.slice(5))
  await page.evaluate(()=>document.fonts.ready)
  assert.ok(await page.evaluate(()=>document.querySelector('footer').getBoundingClientRect().bottom<750))
  await page.screenshot({path:'public-demo/decision-'+name+'.png'})
 }
}finally{await browser.close()}
