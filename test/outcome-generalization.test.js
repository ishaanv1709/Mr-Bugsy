import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {reviewAsync} from '../src/async-outcomes.js'
import {reviewPromises} from '../src/promise-evidence.js'
import {websiteRelease} from '../src/customer-release.js'
import {releaseReview} from '../src/release-review.js'
import {reviewPlanner} from '../src/review-plan.js'
function inspect(content,path='page.tsx'){
 const found=[],file={path,content}
 reviewAsync(file,f=>found.push(f))
 reviewPromises([file],f=>found.push(f))
 return found
}
const busy=body=>'async function handlePublish(){setPublishing(true);'+body+';setPublishing(false)}'
test('only unprotected direct await between matching busy state writes',()=>{
 const row=inspect(busy('const doc=await publish()'))[0]
 assert.equal(row.proof.paths.rejected,'reset skipped')
 assert.equal(row.proof.operation,'publish')
 for(const body of ['try{await publish()}finally{setPublishing(false)}','await publish().catch(onError)','await publish().finally(clear)','await publish().then(ok,err)','const later=async()=>await publish()','void publish()']){
  assert.equal(inspect(busy(body)).length,0,body)
 }
 assert.equal(inspect(busy('await publish()'),'__tests__/page.tsx').length,0)
 assert.equal(inspect('async function save(){setBusy(true); const r=await saveIt();setBusy(false);if(!r.ok)showError()}').length,0)
})
test('a rejection really does skip the reset in the synthetic handler and finally restores it',async()=>{
 let busy=false
 const publish=async()=>{throw Error('test')}
 async function original(){busy=true;await publish();busy=false}
 async function fixed(){busy=true;try{await publish()}finally{busy=false}}
 await assert.rejects(original)
 assert(busy)
 await assert.rejects(fixed)
 assert(!busy)
})
test('copy operation, named hook aliases and feedback are connected',()=>{
 const react='import {useCopyToClipboard as useCopy} from "react-use";function Share(){const [, put]=useCopy();return <button onClick={()=>{put(link);toast.success("Done")}}>Share</button>}'
 assert.match(inspect(react)[0].kind,/without an operation result/)
 assert.equal(inspect(react.replace('put(link);','if(put(link))')).length,0)
 assert.equal(inspect(react.replace('react-use','unrelated')).length,0)
 const helper='async function write(s){navigator.clipboard.writeText(s)} function go(){write(s);setHasCopied(true)}'
 assert.equal(inspect(helper)[0].proof.method,'local helper drops the write promise')
 assert.equal(inspect(helper.replace('navigator','return navigator').replace('function go(){write','async function go(){await write')).length,0)
})
test('no success after rejecting a clipboard stub in corrected path',async()=>{
 const notices=[]
 const copy=async()=>{throw Error('denied')}
 const attempt=copy()
 notices.push('Copied')
 await assert.rejects(attempt)
 assert.deepEqual(notices,['Copied'])
 notices.length=0
 try{await copy();notices.push('Copied')}catch{notices.push('Select text')}
 assert.deepEqual(notices,['Select text'])
})
test('an action with awaited success and no local fallback is explicitly unverified',()=>{
 const code='const go=async()=>{await navigator.clipboard.writeText(s);setCopied(true)};const view=<button onClick={go}>Copy</button>'
 assert.equal(inspect(code)[0].certainty,'needs behavior check')
 assert.equal(inspect(code.replace('{await','{try{await').replace('(true)}','(true)}catch{showText()}}')).length,0)
 assert.equal(inspect(code.split(';const view')[0]).length,0)
})
test('updater side effect requires a known React state setter, not a local Set operation',()=>{
 const update=op=>'function Cart(){const [items,setItems]=React.useState([]);function buy(){setItems(current=>{const clone=new Set(current);'+op+';return clone})}}'
 assert.match(inspect(update('onSubmit(clone)'))[0].kind,/state updater/)
 assert.equal(inspect(update('clone.delete(1)')).length,0)
 assert.equal(inspect(update('onSubmit(clone)').replace('React.useState','mapValues')).length,0)
})
test('controls with only registered icons or plain SVG, and explicit labels',()=>{
 const jsx='import {Send as Fly} from "lucide-react"; const el=<button><Fly/></button>'
 assert.equal(inspect(jsx).length,1)
 for(const safe of [jsx.replace('lucide-react','my-icons'),jsx.replace('<button>','<button aria-label="Send">'),jsx.replace('<Fly/>','<Fly/>Send'),jsx.replace('<Fly/>','<svg><title>Send</title></svg>'),jsx.replace('<button>','<button {...props}>')])assert.equal(inspect(safe).length,0)
 assert.equal(inspect('const el=<button><svg><path d="M 0 0"/></svg></button>').length,1)
})
test('page references are scoped to the current document and decoded',()=>{
 const bad='<body><label for="field">Quantity</label><a href="#price">Prices</a><a href="#">Plans</a></body>'
 assert.equal(inspect(bad,'index.html').length,3)
 const good=bad.replace('href="#"','href="/plans"').replace('#price','#pr%69ce').replace('</body>','<input id="field"><div id="price"></div></body>')
 assert.equal(inspect(good,'index.html').length,0)
 assert.equal(inspect('<a href="#" onClick={run}>Run</a>').length,0)
 assert.equal(inspect('<LinkOverlay href="#">{crumb}</LinkOverlay>').length,1)
})
for(const type of ['folder','github','website'])test(type+' uses the same transition rules without repeat work',async t=>{
 const folder=await mkdtemp(join(tmpdir(),'change-test-'))
 t.after(()=>rm(folder,{recursive:true,force:true}))
 const source=type==='folder'?folder:type==='github'?'https://github.com/test/shop':'https://shop.example/'
 const args={source,source_type:type,workflow:'release'}
 const planner=reviewPlanner()
 async function run(broken,variant=source){
  const html='<body><a href="'+(broken?'#prices':'/prices')+'">Pricing</a></body>'
  await writeFile(join(folder,'index.html'),html)
  // Use a recorded page or a local checkout for repeatable changes. No external requests.
  const data=type==='website'?await websiteRelease(args,async()=>[{url:source,status:200,html}]):await releaseReview({...args,source:folder})
  return planner({...args,source:variant},data)
 }
 const initial=await run(true)
 assert.equal(initial.plan.changes.new.length,1)
 assert(initial.plan.suggestions.every(s=>s.approvalRequired))
 const again=await run(true,type==='github'?source+'.git':type==='website'?source+'#top':source)
 assert.equal(again.plan.changes.unchanged.length,1)
 assert.equal(again.plan.calls.length+again.plan.suggestions.length,0)
 const after=await run(false)
 assert.equal(after.plan.changes.noLongerObserved.length,1)
 const regression=await run(true)
 assert.equal(regression.plan.changes.returned.length,1)
 assert.equal(regression.plan.calls.length,type==='folder'?1:0)
})
test('a minimal client request selects the full workflow and preserves records past the first 24',async t=>{
 const source=await mkdtemp(join(tmpdir(),'full-review-'))
 t.after(()=>rm(source,{recursive:true,force:true}))
 const c=new Client({name:'source-only-test',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 await c.connect(new StdioClientTransport({command:process.execPath,args:['mcp.js']}))
 t.after(()=>c.close())
 const run=async()=>{const r=await c.callTool({name:'review_saas_product',arguments:{source_type:'folder',source}});assert(!r.isError);return r.structuredContent}
 const body=n=>'<body>'+Array.from({length:n},(_,i)=>'<a href="#missing'+i+'">Open '+i+'</a>').join('\n')+'</body>'
 await writeFile(join(source,'index.html'),body(33))
 const initial=await run()
 assert.equal(initial.plan.completed.length,4)
 assert.equal(initial.additionalFindings.length,9)
 assert.equal((await run()).plan.changes.unchanged.length,33)
 await writeFile(join(source,'index.html'),body(105))
 const partial=await run()
 assert.equal(partial.omitted,9)
 assert.equal(partial.plan.calls.length,0)
 assert.equal(partial.verdict,'Verification required')
})

test('unbound native choices are grouped and delegated or submit actions are excluded',()=>{
 const group='<div><button>Today</button><button>Tomorrow</button></div>'
 const rows=inspect('function View(){return '+group+'}')
 assert.equal(rows.length,1)
 assert.equal(rows[0].proof.labels.length,2)
 for(const safe of ['<form>'+group+'</form>','<Menu>'+group+'</Menu>',group.replace('<div>','<div onClick={act}>'), group.replace('<button>','<button {...props}>'),group.replace('<button>','<button onClick={next}>')])assert.equal(inspect('function View(){return '+safe+'}').length,0)
})
test('cache refresh and a local Set change do not imply a failed mutation',()=>{
 assert.equal(inspect('async function go(){await save();mutate(cacheKey);toast.success("Done")}').length,0)
 assert.equal(inspect('function go(){cache.mutate();toast.success("Done")}').length,0)
})
