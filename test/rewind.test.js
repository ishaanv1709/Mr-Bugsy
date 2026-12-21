import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,cpSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {compareFrames,rewind,verifyGuard} from '../src/rewind.js'
import {customerChecks} from '../src/customer-checks.js'
import {bindings} from '../src/security/auto-bind.js'
import {filesFromFolder} from '../core.js'
import {rewindDemo,demoFrames} from '../src/rewind-demo.js'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'

const temp=t=>{
 const dir=mkdtempSync(join(tmpdir(),'rewind-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 return dir
}
const f=(path,content)=>({path,content})
test('real invoice fixture automatically connects a read but never manufactures writes',{skip:parseInt(process.versions.node)<24},async t=>{
 const dir=temp(t),project=join(dir,'invoice')
 cpSync('examples/demo-app',project,{recursive:true})
 const call=()=>{
  const r=spawnSync(process.execPath,[resolve('bin/repair.mjs'),'contracts',project,'--trusted-local'],{cwd:dir,windowsHide:true,encoding:'utf8'})
  assert.equal(r.status,1,r.stderr)
  return JSON.parse(readFileSync(join(dir,JSON.parse(r.stdout).directory,'report.json')))
 }
 const first=call()
 assert.equal(first.bindingPlan.matched,1)
 assert.equal(first.bindingPlan.partial,1)
 const cases=r=>r.items.find(x=>x.id==='record-ownership').cases
 assert.deepEqual(cases(first).map(c=>c.before.actual.visible),[true,true,false,true])
 assert.equal(first.summary.failed,1)
 const path=join(project,'src/api/invoice.js')
 writeFileSync(path,readFileSync(path,'utf8').replace('where:{id}','where:{id,ownerId:session.userId}'))
 const second=call()
 assert.equal(second.summary.passed,0)
 assert.equal(second.summary.incomplete,1)
 for(const c of cases(second)){
  assert.equal(c.before.actual.visible,c.expected.visible)
  assert.deepEqual(c.before.unobserved,['writable'])
 }
 const files=await filesFromFolder(project)
 const options=bindings(files.concat(f('other.js',readFileSync(path,'utf8'))))
 assert.equal(options.ambiguous,1)
})
test('structural binding infers an unfamiliar cents helper with reordered parameters',()=>{
 const read=text=>bindings([f('money.ts',text)]).matched
 assert.equal(read('export const quote = (rateCents:number, itemCount:number)=>itemCount*rateCents'),1)
 assert.equal(read('export const quote = (rateCents:number, itemCount:number)=>itemCount+rateCents'),0)
})
test('forecast audience path, new promise and previously unseen destination',()=>{
 const a=customerChecks([f('app/page.tsx','export const A=()=> <main><a href="/start">Start</a></main>')],{audiences:['agencies']})
 assert.equal(a.summary.unresolved,1)
 assert.equal(a.audience[0].steps.length,4)
 const b=customerChecks([f('app/page.tsx','export const A=()=> <main>Team collaboration<a href="/start">Start</a></main>'),f('app/start/page.tsx','export default function A(){}')],{},a.snapshot)
 assert.equal(b.changed[0].after,'consistent')
 assert.equal(b.introduced[0].name,'team collaboration')
})
test('automatically connects renamed localized links to their imported component',()=>{
 const run=href=>customerChecks([f('app/[lang]/pricing/page.tsx',''),f('regional.tsx','export default p=><a href={`/${lang}${href}`}/>'),f('app/page.tsx','import Go from "../regional";export default p=><Go href="'+href+'">Upgrade</Go>')])
 assert.equal(run('pricing').checks[0].observed,'/uspricing')
 assert.equal(run('/pricing').checks[0].status,'consistent')
})
test('timer equations, unsupported calls and zero caps stay distinct',()=>{
 const rows=expr=>customerChecks([f('job.ts','function delay(i,o){const x=o.minTimeout*(o.factor**i);return Math.min('+expr+',o.maxTimeout)}')]).checks
 assert.equal(rows('x').length,7)
 assert.ok(rows('x').some(c=>c.status==='different'))
 assert.ok(rows('unknown(x)').every(c=>c.status==='unresolved'))
})
test('revert and collateral checkout change distinguish intent, omission and unsupported expressions',()=>{
 const r=rewindDemo()
 assert.equal(r.changes.length,2)
 const rule=r.changes.find(c=>c.name==='shipping').guard
 assert.equal(verifyGuard(demoFrames().at(-1).files,rule).status,'consistent')
 assert.equal(verifyGuard(demoFrames().at(-1).files,{...rule,expected:7}).status,'different')
 assert.equal(r.changes.find(c=>c.name==='shipping').input.cart,50)
 assert.equal(r.changes.find(c=>c.name==='shipping').classification,'reverted')
 const frames=['export const cost=x=>x+2','export const cost=x=>unknown(x)'].map((content,i)=>({revision:String(i),files:[f('a.js',content)]}))
 assert.equal(compareFrames(frames).lost.length,1)
})
test('real first-parent history, independent guard, no worktree changes and one MCP request',async t=>{
 const root=temp(t),git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,encoding:'utf8'}).trim()
 git('init','--quiet')
 const revisions=[]
 for(const n of [29,29,30,30]){
  writeFileSync(join(root,'fees.ts'),'throw Error("never import"); export const fee=(items:number)=>items>='+n+'?0:5')
  git('add','fees.ts')
  git('-c','user.name=Fixture','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm','change','--allow-empty')
  revisions.push(git('rev-parse','HEAD'))
 }
 writeFileSync(join(root,'notes.txt'),'pending')
 const snapshot=git('status','--porcelain')
 const r=rewind(root)
 assert.equal(r.changes.length,1)
 const c=r.changes[0]
 assert.equal(c.transitions[0].at,revisions[2])
 assert.equal(c.input.items,29)
 assert.equal(verifyGuard(await filesFromFolder(root),c.guard).status,'different')
 assert.equal(verifyGuard([],c.guard).status,'unresolved')
 assert.equal(verifyGuard([f('fees.ts','export const fee=(items:number)=>items>=29?0:5')],c.guard).status,'consistent')
 const client=new Client({name:'rewind',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js'),'--simple']}))
  const reply=await client.callTool({name:'review_saas_product',arguments:{source:root,source_type:'folder',description:'Fees',rewind:true,complaint:'fee changed'}})
  assert.equal(reply.structuredContent?.founder.rewind.changes[0].input.items,29,reply.content[0].text.slice(0,200))
 }finally{await client.close()}
 assert.equal(git('status','--porcelain'),snapshot)
})
