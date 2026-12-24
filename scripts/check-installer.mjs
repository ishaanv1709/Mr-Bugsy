import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,copyFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join,resolve,basename,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const read=f=>readFileSync(f,'utf8')
const site='https://mr-bugsy.vercel.app'
const local=process.argv[2]
const meta=JSON.parse(read('public-demo/release.json'))
const {version,installer,repository}=meta
const root=mkdtempSync(join(tmpdir(),'Mr Bugsy tests '))
const file=basename(installer)
async function download(url){
 for(let n=1;;n++){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(45000)})
   if(!r.ok)throw Error(url+' HTTP '+r.status)
   return Buffer.from(await r.arrayBuffer())
  }catch(e){if(n===4)throw e;await new Promise(done=>setTimeout(done,n*3000))}
 }
}
const digest=data=>createHash('sha256').update(data).digest('hex')
if(!local){
 // GitHub starts the release job before Vercel finishes promoting the staged build.
 for(let attempt=0;;attempt++){
  const served=JSON.parse(await download(site+'/release.json'))
  if(served.version===version||attempt>=18){assert.deepEqual(served,meta);break}
  await new Promise(done=>setTimeout(done,10000))
 }
}
const docs=local?read('public-demo/docs/index.html'):(await download(site+'/docs/')).toString()
assert(docs.includes('npx -y --package="./'+file+'" mr-bugsy-setup'))
assert(docs.includes('npx -y '+site+installer+' 1'))
for(const [key,hash] of [['installer','installerSha256'],['package','sha256']]){
 const name=basename(meta[key])
 const bytes=local?readFileSync(join(local,name)):await download(repository+'/releases/download/v'+version+'/'+name)
 assert.equal(digest(bytes),meta[hash],name)
 if(!local)assert.equal(digest(await download(site+meta[key])),meta[hash],name+' website')
 writeFileSync(join(root,name),bytes)
}
console.log('Both archive checksums verified',version)
async function check(mode){
 const home=join(root,mode+' profile')
 const project=join(home,'Test project')
 mkdirSync(project,{recursive:true})
 const env={...process.env,HOME:home,USERPROFILE:home,CODEX_HOME:join(home,'.codex'),CLAUDE_CONFIG_DIR:join(home,'.claude'),npm_config_cache:join(home,'cache'),npm_config_update_notifier:'false',npm_config_audit:'false',npm_config_fund:'false'}
 const archive=join(project,file)
 copyFileSync(join(root,file),archive)
 const win=process.platform==='win32'
 const cli=join(dirname(process.execPath),'node_modules','npm','bin','npx-cli.js')
 function invoke(args,input='',expected=0){
  const r=spawnSync(win?process.execPath:'npx',win?[cli,'-y',...args]:['-y',...args],{cwd:project,env,input,encoding:'utf8',timeout:360000,windowsHide:true})
  if(r.error)throw r.error
  assert.equal(r.status,expected,r.stdout+'\n'+r.stderr)
  return r.stdout+r.stderr
 }
 const relative=['--package=./'+file,'mr-bugsy-setup']
 const absolute=['--package='+archive,'mr-bugsy-setup']
 const codex=join(env.CODEX_HOME,'config.toml'),claude=join(project,'.mcp.json')
 const folder=join(home,'.mr-bugsy',version),mod=join(folder,'node_modules','saas-audit-mcp')
 if(mode==='archive'){
  assert.match(invoke(relative,'',1),/No selection received/)
  assert.match(invoke(relative,'\n'),/Setup cancelled/)
  assert(!existsSync(codex)&&!existsSync(claude))
 }
 const runs=mode==='archive'?[[relative,'1\n'],[[...absolute,'4']],[[...relative,'1']]]:[[[site+installer,'1']],[[site+installer,'4']],[[site+installer,'1']]]
 let saved
 for(const [idx,[args,stdin]] of runs.entries()){
  const text=invoke(args,stdin)
  assert(text.includes('Mr Bugsy '+version+' setup complete'),text)
  assert(text.includes('Verified 26 tools'),text)
  if(!idx)saved=read(codex)
  if(idx===2){assert.match(text,/already configured/);assert.equal(read(codex),saved)}
 }
 const config=JSON.parse(read(claude)).mcpServers['saas-audit-mcp']
 assert.equal(config.type,'stdio')
 assert.equal(saved.split('[mcp_servers.saas-audit-mcp]').length,2)
 assert.deepEqual(JSON.parse(saved.match(/^args = (.+)$/m)[1]),config.args)
 assert.equal(JSON.parse(saved.match(/^command = (.+)$/m)[1]),config.command)
 assert.equal(resolve(config.args[0]),resolve(mod,'mcp.js'))
 assert.equal(read(join(folder,'.verified')),meta.sha256)
 const require=createRequire(join(mod,'package.json'))
 const {Client}=await import(pathToFileURL(require.resolve('@modelcontextprotocol/client')))
 const {StdioClientTransport}=await import(pathToFileURL(require.resolve('@modelcontextprotocol/client/stdio')))
 const client=new Client({name:'archive-verifier',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 const source=join(home,'Team Notes')
 mkdirSync(source)
 try{
  await client.connect(new StdioClientTransport({...config,env,cwd:project}))
  assert.equal(client.getServerVersion().version,version)
  const tools=(await client.listTools()).tools
  assert.equal(new Set(tools.map(t=>t.name)).size,26)
  const prompts=JSON.parse(read(join(mod,'src','prompt-library.json')))
  const promptNames=new Set((await client.listPrompts()).prompts.map(p=>p.name))
  for(const [id,text] of [...Object.entries(prompts.fullRequests).map(([k,v])=>['full_'+k,v]),...Object.entries(prompts.shortRequests).map(([k,v])=>['ask_'+k,v.message])]){
   assert(promptNames.has(id),id)
   const p=await client.getPrompt({name:id,arguments:{}})
   assert.equal(p.messages[0].content.text,text)
   assert(docs.replaceAll('\r','').includes(text.replaceAll('&','&amp;')),id+' docs mismatch')
  }
  console.log('Verified 29 prompt texts against docs',mode)
  const args={source,source_type:'folder',workflow:'release'}
  let before
  for(const fixed of [false,true]){
   writeFileSync(join(source,'index.html'),'<html lang="en"><title>Team Notes</title><h1>Start writing</h1>'+(fixed?'<button id="create">Create note</button><textarea hidden></textarea><script>document.querySelector("#create").addEventListener("click",()=>{document.querySelector("textarea").hidden=false})</script>':'<button>Create note</button>')+'<div id="status"></div><script src="save.js"></script></html>')
   writeFileSync(join(source,'save.js'),"export async function saveNote(note,persist,setStatus){\n"+(fixed?" try{\n  await persist(note)\n  setStatus('Saved')\n }catch{setStatus('Save failed')}":" setStatus('Saved')\n await persist(note)")+"\n}\n")
   const report=(await client.callTool({name:'review_saas_product',arguments:args})).structuredContent
   assert.equal(report.receipts.length,4)
   assert(report.receipts.every(r=>r.status==='completed'))
   assert.deepEqual(report.findings.map(f=>f.kind),fixed?[]:['success announced before completion','button without a visible action'])
   if(fixed)assert.notEqual(before,report.revision)
   else before=report.revision
   const tests=(await client.callTool({name:'generate_regression_tests',arguments:args})).structuredContent
   assert.equal(tests.revision,report.revision)
   assert.equal(tests.cases.length,fixed?0:2)
   console.log(mode,process.platform,process.arch,process.version,version,tools.length,'tools',fixed?'after':'before',report.revision,tests.cases.length,'cases')
  }
  // A parent folder or stale workspace must not merge separate projects.
  mkdirSync(join(source,'.git'))
  writeFileSync(join(home,'package.json'),'{}')
  const unscoped=await client.callTool({name:'review_saas_product',arguments:{...args,source:home}})
  assert(unscoped.isError)
  const scoped={...args,source:home,active_file:join(source,'save.js')}
  const target=(await client.callTool({name:'review_saas_product',arguments:scoped})).structuredContent
  assert.equal(target.project.project,'Team Notes')
  assert.equal(target.coverage.analyzed,2)
  const next=(await client.callTool({name:'generate_regression_tests',arguments:scoped})).structuredContent
  assert.equal(next.revision,target.revision)
  assert.equal(next.project.root,target.project.root)
  console.log('Active project and matching retest verified',mode)
 }finally{await client.close()}
}
await check('archive')
if(!local)await check('url')
