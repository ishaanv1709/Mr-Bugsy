import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const entry=resolve(process.env.BUGSY_ENTRY||'mcp.js')
const pin=JSON.parse(readFileSync(new URL('../benchmarks/support-hours.json',import.meta.url)))
const local='.migration-runs/context23/1.json'
const sample=existsSync(local)&&!process.argv.includes('--download')?JSON.parse(readFileSync(local)):null
async function load(key){
 const path=pin[key]
 let content=sample?.files.find(x=>x.path===path)?.content
 if(!content){
  const response=await fetch('https://raw.githubusercontent.com/'+pin.project+'/'+pin.revision+'/'+encodeURI(path),{redirect:'error',signal:AbortSignal.timeout(30000)})
  assert(response.ok)
  content=await response.text()
 }
 assert.equal(createHash('sha256').update(content).digest('hex'),pin[key+'Digest'])
 return content
}
const original=await load('source'),tests=await load('test')
mkdirSync('.migration-runs',{recursive:true})
const root=mkdtempSync(resolve('.migration-runs/expectations-'))
const git=(...args)=>execFileSync('git',['-C',root,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','core.autocrlf=false',...args])
git('init','-q')
mkdirSync(dirname(resolve(root,pin.source)),{recursive:true})
const changed=original.replace('hour < 17','hour < 16')
const modified=tests.split('\n').map((s,i)=>[37,113].includes(i+1)?s.replace('toBe(true)','toBe(false)'):s).join('\n')
for(const [i,[code,suite]] of [[original,tests],[changed,modified]].entries()){
 writeFileSync(resolve(root,pin.source),code)
 writeFileSync(resolve(root,pin.test),suite)
 git('add','src')
 git('commit','-qm','example '+i)
}
const client=new Client({name:'expectations',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[entry,'--simple']}),{timeout:180000})
 async function run(label,compare){
  const response=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions',compare_parent:compare}},{timeout:180000})
  const report=response.structuredContent,founder=report?.founder
  assert(founder?.sandboxReplay,response.content[0].text.slice(0,200))
  assert(!response.content[0].text.includes('Change — undefined'))
  writeFileSync(resolve(root,label+'.md'),response.content[0].text)
  const stats=founder.sandboxReplay.summary
  console.log(label,stats.consistent,stats.different,founder.decision)
  return {summary:stats,decision:founder.decision,release:report.release.verdict,pair:founder.regressionPair}
 }
 const plain=await run('current',false)
 assert.equal(plain.summary.consistent,15)
 assert.equal(plain.summary.different,0)
 const checked=await run('checked',true)
 assert.equal(checked.pair.priorExpectations.regressed,2)
 assert.equal(checked.pair.counts.recovered,0)
 assert.equal(checked.pair.counts['changed expectation'],2)
 assert.equal(checked.release,'Release blocked')
 assert.equal(checked.decision,'Hold for review')
 const cli=spawnSync(process.execPath,[resolve(dirname(entry),'bin/review.mjs'),root,'--compare-parent'],{encoding:'utf8',timeout:180000,windowsHide:true})
 assert.equal(cli.status,1,cli.stderr)
 assert.match(cli.stdout,/2 regressed/)
 writeFileSync(resolve(root,'cli.md'),cli.stdout)
 writeFileSync(resolve(root,pin.source),original)
 writeFileSync(resolve(root,pin.test),tests)
 const restored=await run('restored',true)
 assert.equal(restored.pair.counts.regressed,0)
 assert.equal(restored.pair.priorExpectations,undefined)
 assert.equal(restored.summary.consistent,15)
 const output={scope:'Simulated change to both behavior and expectations in a disposable Appwrite copy. This was never an upstream bug report.',project:pin.project,revision:pin.revision,plain,checked,restored}
 writeFileSync(process.env.BUGSY_ENTRY?resolve(root,'result.json'):'benchmarks/expectations-demo.json',JSON.stringify(output,null,2)+'\n')
 console.log(root)
}finally{await client.close()}
