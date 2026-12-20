import test from 'node:test'
import assert from 'node:assert/strict'
import {contracts} from '../src/contracts.js'
import {evidenceInputs,validateReceipt,observeFixture} from '../src/receipts.js'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
test('runner rejects modified inputs, omitted output, caller labels and conflicting exits',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'receipt-'))
 try{
 const code='console.log(\'BUGSY {"id":"a","revision":"rev","status":"passed"}\')'
 writeFileSync(join(dir,'sample.mjs'),code)
 const inputs={source:'a',revision:'rev',suite:code,dependencies:'lock',adapter:'b'}
 const current=()=>evidenceInputs(inputs)
 const {receipt,log}=await observeFixture(dir,'sample.mjs','rev',current)
 assert.equal(validateReceipt(receipt,current(),log),'passed')
 for(const k of Object.keys(inputs))assert.equal(validateReceipt(receipt,evidenceInputs({...inputs,[k]:'different'}),log),'unknown')
 for(const override of [{origin:'caller'},{exit:1},{tests:[]},{time:null}])assert.equal(validateReceipt({...receipt,...override},current(),log),'unknown')
 assert.equal(validateReceipt(receipt,current(),''),'unknown')
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('named imports, upstream checks and route-specific fingerprinting',()=>{
 const routes={path:'routes.js',content:"import {list} from './data.js'; router.get('/orders',requireUser,list);"}
 const graph=(extra='',method='findMany')=>contracts([routes,{path:'data.js',content:'export function list(ctx){authorize(ctx); return db.orders.'+method+'()}'+extra}])
 assert.deepEqual(graph().routes,graph(';const unrelated=42').routes)
 assert.notDeepEqual(graph().routes,graph('','findFirst').routes)
 const edges=graph().flows[0].edges
 assert.ok(edges.some(e=>e.to==='data.js:1'))
 assert.ok(edges.some(e=>e.role==='access check'))
 assert.ok(edges.some(e=>e.kind==='unknown'))
})
for(const [stack,path,source] of [
 ['Express','routes.mjs','export function handler(req,res){return res.json(req.body)}; const router={get(){}};router.get("/local",handler)'],
 ['Next.js','app/route.mjs','export async function GET(req){return Response.json({id:req.id})}'],
 ['Supabase','store.mjs','export function createRecord(supabase,item){return supabase.from("records").insert(item)}']
])test('binding diff calls synthetic '+stack+' handler',async()=>{
 const file=path.replace('app/','')
 const a=contracts([{path:file,content:source}]).adapters[0]
 assert.equal(a.stack,stack)
 const root=mkdtempSync(join(tmpdir(),'binding-'))
 try{
 writeFileSync(join(root,file),source)
 writeFileSync(join(root,'bugsy-handler.mjs'),a.diff.split('\n').slice(3).map(s=>s.slice(1)).join('\n'))
 const {exercise}=await import(pathToFileURL(join(root,'bugsy-handler.mjs')))
 if(stack==='Express')assert.equal(await exercise('handler',{body:7},{json:x=>x}),7)
 if(stack==='Next.js')assert.deepEqual(await (await exercise('GET',{id:7})).json(),{id:7})
 if(stack==='Supabase')assert.equal(await exercise('createRecord',{from:()=>({insert:x=>x})},7),7)
 }finally{rmSync(root,{recursive:true,force:true})}
})
