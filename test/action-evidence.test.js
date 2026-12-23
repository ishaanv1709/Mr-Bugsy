import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewButtons,reviewCompletion,publicPageEvidence} from '../src/action-evidence.js'
import {reviewProduct} from '../src/product.js'
import {releaseReview,regressionSuite} from '../src/release-review.js'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const html='<button>Create note</button>'
test('primary action comes from main content, not a navigation link',()=>{
 const page={status:200,url:'https://example.com/',html:'<nav><a href="/demo">Demo</a></nav><main><a href="/setup">Install for free</a></main>'}
 assert.equal(reviewProduct({pages:[page],sourceType:'website'}).message.primaryAction.text,'Install for free')
})
test('count documents once, preserve anchor evidence and omit hidden copy',()=>{
 const page={status:200,url:'https://example.com/',html:'<h1>Notes</h1><p hidden>Hidden</p><p id="try">Try now</p>'}
 const evidence=publicPageEvidence([page,{...page,url:page.url+'#try'},{...page,url:page.url+'#other'}])
 assert.equal(evidence.length,1)
 assert.deepEqual(evidence[0].quotes,['Notes','Try now'])
 assert.deepEqual(evidence[0].anchors.map(a=>a.foundInMarkup),[true,false])
})
const js="export async function saveNote(note,persist,setStatus){\nsetStatus('Saved')\nawait persist(note)\n}"
function buttons(content,extra=[]){
 const found=[]
 reviewButtons([{path:'index.html',content:'<!doctype html>'+content},...extra],row=>found.push(row))
 return found
}
function completion(content){
 const found=[]
 reviewCompletion({path:'save.ts',content},row=>found.push(row))
 return found
}

test('a partial template may rely on wiring outside the fragment',()=>{
 reviewButtons([{path:'partial.html',content:html}],()=>assert.fail('unverified fragment'))
})
test('native button without action and static script reference',()=>{
 const rows=buttons('<main>\n'+html+'</main><script src="save.js"></script>',[{path:'save.js',content:js}])
 assert.equal(rows.length,1)
 assert.deepEqual(rows[0].evidence,['index.html:2'])
 assert.equal(rows[0].proof.label,'Create note')
})
for(const [name,source] of Object.entries({
 form:'<form>'+html+'</form>',external:'<button form="contact">Send</button>',disabled:'<button disabled>Send</button>',
 popover:'<button popovertarget="drawer">Help</button>',inline:'<button onclick="go()">Send</button>',
 template:'<template>'+html+'</template>',unknown:html+'<script src="missing.js"></script>',
 delegated:html+'<script>document.addEventListener("click",go)</script>',framework:'<button @click="send">Send</button>',
 inert:'<fieldset disabled>'+html+'</fieldset>'
}))test('skip uncertain or native action: '+name,()=>assert.equal(buttons(source).length,0))

test('completion status and pending write have separate line evidence',()=>{
 const [row]=completion(js)
 assert.deepEqual(row.evidence,['save.ts:2','save.ts:3'])
 assert.equal(row.proof.operation,'persist')
})
for(const [word,operation] of [['Sent','sendMail'],['Uploaded','uploadFile'],['Saved','updateDraft']]){
 test(word+' before '+operation,()=>assert.equal(completion("async function go(){toast.success('"+word+"');const result=await api."+operation+"()}").length,1))
}
for(const [name,body] of Object.entries({
 valid:"await save(); setStatus('Saved')",progress:"setStatus('Saving');await save()",different:"setStatus('Saved');await sendMail()",
 branch:"if(ok){setStatus('Saved')}else{await save()}",nested:"setStatus('Saved');async function retry(){await save()}",
 comment:"/* setStatus('Saved') */ await save()",unrelated:"setStatus('Saved');await fetchData()"
}))test('skip status: '+name,()=>assert.equal(completion('async function go(){'+body+'}').length,0))

test('release review and regression case inventory change after repair',async t=>{
 const source=await mkdtemp(join(tmpdir(),'bugsy-action-'))
 t.after(()=>rm(source,{recursive:true,force:true}))
 const args={source,source_type:'folder',workflow:'release'}
 await writeFile(join(source,'index.html'),'<!doctype html>'+html+'<script src="save.js"></script>')
 await writeFile(join(source,'save.js'),js)
 const report=await releaseReview(args)
 assert.deepEqual(report.findings.map(f=>f.engine),['review_fde','review_product_engineering'])
 assert.equal(report.routes.generate_regression_tests,'call next')
 assert.equal((await regressionSuite(args)).cases.length,2)
 await writeFile(join(source,'index.html'),'<!doctype html><form>'+html+'</form>')
 await writeFile(join(source,'save.js'),"export async function saveNote(note,persist,setStatus){await persist(note);setStatus('Saved')}")
 const after=await releaseReview(args)
 assert.notEqual(report.revision,after.revision)
 assert.equal(after.findings.length,0)
 assert.equal((await regressionSuite(args)).cases.length,0)
})
