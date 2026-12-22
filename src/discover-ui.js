import {chromium} from 'playwright'
import {readFile,realpath,stat} from 'node:fs/promises'
import {join,relative,isAbsolute} from 'node:path'
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'}
const origin='https://preview.invalid'
const words=t=>t.toLowerCase().match(/[a-z]{3,}/g)||[]
const summarize=t=>t.replace(/\S+@\S+/g,'[email]').replace(/\b\d{6,}\b/g,'[number]').slice(0,180)
const success=/\b(?:ready|activated|unlocked|available now|access granted|completed)\b/i
const denied=/\b(?:locked|blocked|unavailable|not active|not enrolled|access denied)\b/i
const paid=/\b(?:payment received|payment successful|paid|charged|order confirmed|purchase complete)\b/i
const recover=/\b(?:restore|retry|resume|reconnect|try again|bring .+ online)\b/i
const state=async page=>page.evaluate(()=>document.body.innerText.split(/\n+/).map(l=>l.trim()).filter(Boolean).slice(0,70))
function inspect(run){
 const {initial,final,choices,recovery}=run,issues=[]
 const add=(kind,evidence,fix)=>issues.push({kind,evidence:evidence.map(summarize),fix})
 const good=initial.find(l=>success.test(l)&&!/\b(no|not|isn’t|isn't|almost|once|when|if)\b/i.test(l))
 const bad=initial.find(l=>denied.test(l)&&!/\b(not locked|unlocked)\b/i.test(l))
 if(good&&bad&&good!==bad)add('Contradictory status',[good,bad],'Use the current fulfillment state to drive the confirmation message.')
 const payment=initial.find(l=>paid.test(l))
 const blocked=final.find(l=>denied.test(l)&&!/\bnot locked\b/i.test(l))
 if(payment&&bad&&recovery&&blocked)add('Still blocked after recovery',[payment,recovery,blocked],'Persist the paid intent, resume it once and verify access without another payment.')
 for(const {label,value} of choices.filter(x=>typeof x.value==='boolean')){
 const tokens=words(label).filter(w=>!['the','send','for','and','get','with','you','your','receive','allow','enable','opt','want'].includes(w))
 if(!tokens.length)continue
 const candidates=initial.filter(l=>/[:·–-]\s*(on|yes|off|no|enabled|disabled)$/i.test(l)&&tokens.filter(w=>words(l).includes(w)).length>=Math.max(Math.min(tokens.length,2),Math.ceil(tokens.length*0.6)))
 if(candidates.length!==1||choices.filter(x=>typeof x.value==='boolean'&&words(x.label).some(w=>words(candidates[0]).includes(w))).length>1)continue
 const actual=/(?:on|yes|enabled)$/i.test(candidates[0])
 if(value!==actual)add('Preference mismatch',[label+' = '+value,candidates[0]],'Persist the submitted choice, including false, and check both settings after save.')
 }
 return issues
}
export async function discover(folder){
 const root=await realpath(folder)
 await stat(join(root,'index.html'))
 const browser=await chromium.launch({headless:true,...process.env.MCP_BROWSER_PATH?{executablePath:process.env.MCP_BROWSER_PATH}:{}})
 const runs=[],skips=[],findings=new Map()
 const deadline=Date.now()+75000
 async function open(){
 const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false})
 context.setDefaultTimeout(3500)
 await context.route('**/*',async route=>{
 try{
 const u=new URL(route.request().url())
 if(u.origin!==origin||route.request().method()!=='GET')return route.abort()
 const file=await realpath(join(root,decodeURIComponent(u.pathname)))
 const rel=relative(root,file),type=mime[file.split('.').pop()]
 if(!type||isAbsolute(rel)||rel.startsWith('..')||rel.split(/[\\/]/).some(p=>p.startsWith('.'))||(await stat(file)).size>3000000)return route.abort()
 return route.fulfill({contentType:type,body:await readFile(file),headers:{'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-src 'none'; base-uri 'none'; object-src 'none'; worker-src 'none'"}})
 }catch{return route.abort()}
 })
 const page=await context.newPage()
 await page.goto(origin+'/index.html')
 await page.locator('button:visible,input[type=submit]:visible').first().waitFor()
 return page
 }
 try{
 const start=await open()
 const {buttons,fields}=await start.evaluate(()=>{
 const visible=e=>e.getClientRects().length&&!e.disabled
 return {buttons:[...document.querySelectorAll('button,input[type=submit]')].filter(visible).map(b=>(b.innerText||b.value||b.ariaLabel||'').trim()).filter(Boolean),fields:[...document.querySelectorAll('select,input[type=checkbox]')].filter(visible).map(el=>({label:el.labels?.[0]?.innerText.split('\n')[0].trim()||el.ariaLabel||el.name||el.id,values:el.type==='checkbox'?[false,true]:[...el.options].filter(o=>!o.disabled).map(o=>o.value).slice(0,4)}))}
 })
 await start.context().close()
 const actions=buttons.filter(b=>/\b(buy|pay|purchase|checkout|join|register|subscribe|continue|sign up|save|book|enroll|submit|confirm|order)\b/i.test(b)).slice(0,3)
 if(!actions.length||fields.length>6)skips.push('No supported starting action or too many controls.')
 const plans=fields.length>6?[]:fields.reduce((rows,f)=>rows.flatMap(row=>f.values.map(value=>[...row,{label:f.label,value}])).slice(0,12),[[]])
 for(const action of actions)for(const choices of plans){
 if(Date.now()>deadline||runs.length>=16){skips.push('Run budget reached');break}
 let p
 try{
 p=await open()
 const controls=p.locator('select:visible:enabled,input[type=checkbox]:visible:enabled')
 for(const [i,c] of choices.entries()){
 if(typeof c.value==='boolean')await controls.nth(i).setChecked(c.value)
 else await controls.nth(i).selectOption({value:c.value})
 }
 await p.getByRole('button',{name:action,exact:true}).first().click()
 await p.waitForTimeout(250)
 const initial=await state(p)
 const retry=p.getByRole('button',{name:recover}).first()
 let recovery=null
 if(await retry.isVisible()){
 recovery=await retry.innerText()
 await retry.click()
 await p.waitForTimeout(400)
 }
 const final=await state(p)
 const run={choices,action,initial,recovery,final}
 const issues=inspect(run)
 const id=runs.length+1
 runs.push({id,action:summarize(action),choices:choices.map(c=>({label:summarize(c.label),value:typeof c.value==='boolean'?c.value:summarize(c.value)})),recovery:recovery&&summarize(recovery),initial:initial.map(summarize),final:final.map(summarize)})
 for(const issue of issues){
 const key=issue.kind+' '+issue.evidence.join('|')
 if(!findings.has(key))findings.set(key,{...issue,runs:[]})
 findings.get(key).runs.push(id)
 }
 }catch{skips.push('Interaction incomplete for '+summarize(action))}
 finally{await p?.context().close()}
 }
 return {scope:'Heuristic UI comparisons on a trusted local static build. Review text before sharing. No backend, payment or production verification.',runs,findings:[...findings.values()],skips:[...new Set(skips)],status:!runs.length?'unverified':findings.size?'review findings':skips.length?'partial':'no mismatch observed'}
 }finally{await browser.close()}
}
