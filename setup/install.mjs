#!/usr/bin/env node
import {createInterface} from 'node:readline/promises'
import {homedir} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomUUID} from 'node:crypto'
import {existsSync,readFileSync,mkdirSync,writeFileSync,renameSync,lstatSync,unlinkSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {parse} from 'smol-toml'

const dir=dirname(fileURLToPath(import.meta.url))
const {version,sha256}=JSON.parse(readFileSync(join(dir,'release.json')))
const home=homedir(), base=join(home,'.mr-bugsy'), root=join(base,version)
const entry=join(root,'node_modules','saas-audit-mcp','mcp.js')
const name='saas-audit-mcp', command=process.execPath
const config={type:'stdio',command,args:[entry]}
const read=file=>readFileSync(file,'utf8')
function save(file,old,value){
 mkdirSync(dirname(file),{recursive:true})
 const tmp=file+'.'+randomUUID()+'.tmp'
 if(old!==null&&(!lstatSync(file).isFile()||read(file)!==old))throw Error('Settings changed. Restart setup.')
 if(old===null&&existsSync(file))throw Error('Settings already exist. Restart setup.')
 if(old===null){writeFileSync(file,value,{mode:0o600,flag:'wx'});return}
 writeFileSync(file+'.bugsy-'+randomUUID()+'.bak',old,{mode:0o600,flag:'wx'})
 writeFileSync(tmp,value,{mode:0o600,flag:'wx'})
 renameSync(tmp,file)
}
function managed(prior){
 return prior?.command===command&&Array.isArray(prior.args)&&prior.args.length===1&&['0.25.0','0.26.0','0.27.0','0.28.0'].some(v=>prior.args[0]===join(base,v,'node_modules',name,'mcp.js'))
}
function codex(){
 const file=join(process.env.CODEX_HOME||join(home,'.codex'),'config.toml')
 const old=existsSync(file)?read(file):null
 const text=(old||'').replace(/^\uFEFF/,'')
 const prior=parse(text).mcp_servers?.[name]
 if(prior?.command===command&&JSON.stringify(prior.args)===JSON.stringify([entry])&&prior.enabled!==false)return 'already configured'
 const header='[mcp_servers.'+name+']'
 const settings=header+'\ncommand = '+JSON.stringify(command)+'\nargs = '+JSON.stringify([entry])+'\nstartup_timeout_sec = 120\n'
 let next=text.trimEnd()+'\n\n'+settings
 if(prior){
  const at=text.indexOf(header)
  const legacy=prior.command==='npx'&&prior.args?.includes(name)&&prior.args.some(a=>String(a).startsWith('--package=https://saas-audit-mcp-demo.vercel.app/saas-audit-mcp-'))
  if(at<0||(!legacy&&!managed(prior))||Object.keys(prior).some(k=>!['command','args','startup_timeout_sec'].includes(k)))throw Error('Existing custom Codex settings kept. Remove or rename the conflicting Mr Bugsy entry first.')
  const end=text.slice(at).search(/\n[ \t]*\[/)
  if(text.slice(at,end<0?undefined:at+end).split('\n').slice(1).some(line=>line.trim()&&!/^(command|args|startup_timeout_sec)\s*=/.test(line.trim())))throw Error('Custom Codex settings were kept.')
  next=text.slice(0,at)+settings+(end<0?'':text.slice(at+end))
 }
 const check=parse(next)
 if(check.mcp_servers?.[name]?.args?.[0]!==entry)throw Error('Could not validate Codex settings.')
 save(file,old,next)
 return 'connected for this user'
}
function project(){
 const file=join(process.cwd(),'.mcp.json')
 const old=existsSync(file)?read(file):null
 const json=JSON.parse((old??'{}').replace(/^\uFEFF/,''))
 if(!json||typeof json!=='object'||Array.isArray(json))throw Error('Invalid project configuration.')
 json.mcpServers??={}
 if(typeof json.mcpServers!=='object'||Array.isArray(json.mcpServers))throw Error('Invalid server list.')
 if(json.mcpServers[name]){
  if(JSON.stringify(json.mcpServers[name])===JSON.stringify(config))return 'already configured'
  if(!managed(json.mcpServers[name])||Object.keys(json.mcpServers[name]).some(k=>!['type','command','args'].includes(k)))throw Error('Project already has a Mr Bugsy entry. Kept it unchanged.')
 }
 json.mcpServers[name]=config
 save(file,old,JSON.stringify(json,null,2)+'\n')
 return 'connected for this project. Keep .mcp.json local because it contains machine-specific paths'
}
function claude(){
 const run=args=>spawnSync('claude',['mcp',...args],{cwd:root,encoding:'utf8',timeout:45000,windowsHide:true})
 const added=run(['add','--scope','user','--transport','stdio',name,'--',command,entry])
 if(added.error?.code==='ENOENT')throw Error('Claude Code CLI unavailable. Choose the project option in your project folder.')
 if(added.status===0)return 'connected for this user'
 const current=run(['get',name])
 if(current.status===0&&current.stdout.includes(entry)&&current.stdout.includes(command))return 'already configured'
 const info=current.stdout||''
 const previous=/^  Args: (.+)$/m.exec(info)?.[1]
 const priorCommand=/^  Command: (.+)$/m.exec(info)?.[1]
 if(current.status===0&&/^  Scope: User config /m.test(info)&&/^  Type: stdio\s*$/m.test(info)&&
    /\n  Environment:\s*To remove this server,/.test(info)&&managed({command:priorCommand,args:[previous]})){
  if(run(['remove',name,'--scope','user']).status!==0)throw Error('Could not update the previous Claude registration.')
  const register=path=>run(['add','--scope','user','--transport','stdio',name,'--',command,path])
  if(register(entry).status===0)return 'updated for this user'
  if(register(previous).status===0)throw Error('Claude upgrade failed. Previous registration restored.')
  throw Error('Claude registration failed and could not be restored. Rerun setup after checking the CLI.')
 }
 throw Error('Claude Code could not register Mr Bugsy. Check for a conflicting server in Claude settings.')
}
function install(){
 const bytes=readFileSync(join(dir,'release.bin'))
 if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Download verification failed. No settings changed.')
 mkdirSync(root,{recursive:true})
 const ready=join(root,'.verified')
 if(!existsSync(entry)||!existsSync(ready)||read(ready)!==sha256){
  console.log('Installing Mr Bugsy '+version+' once. This may take a few minutes.')
  const tar=join(root,'release-'+randomUUID()+'.tgz')
  writeFileSync(tar,bytes,{mode:0o600,flag:'wx'})
  try{
   const npm=join(dirname(process.env.npm_execpath||''),'npm-cli.js')
   if(!existsSync(npm))throw Error('Start setup using npx with Node.js 24.')
   const r=spawnSync(command,[npm,'install','--prefix',root,'--ignore-scripts','--no-audit','--no-fund','--no-save','--loglevel=error',tar],{cwd:root,stdio:'inherit',windowsHide:true})
   if(r.status!==0)throw Error('Installation failed. Check npm access and disk space. No app settings changed.')
  }finally{unlinkSync(tar)}
 }
 const check=spawnSync(command,[join(dirname(entry),'bin','doctor.mjs')],{cwd:root,encoding:'utf8',timeout:90000,windowsHide:true})
 if(check.status!==0||!check.stdout.includes('26 tools')){writeFileSync(ready,'incomplete');throw Error('Local verification failed. No app settings changed. '+(check.stderr||'').slice(0,260))}
 writeFileSync(ready,sha256)
 console.log('Verified 26 tools and the bundled sample review.')
}
async function main(){
 if(Number(process.versions.node.split('.')[0])<20)throw Error('Install Node.js 24 first.')
 const options={'1':[codex],'2':[claude],'3':[codex,claude],'4':[project]}
 let choice=process.argv[2]
 if(!choice){
  const rl=createInterface({input:process.stdin,output:process.stdout})
  try{choice=(await rl.question('Mr Bugsy · Install once and register locally\n1  Codex\n2  Claude Code (all projects, CLI required)\n3  Both (Claude Code CLI required)\n4  Claude Code desktop (creates .mcp.json in this folder)\nChoose 1–4, or press Enter to cancel: ')).trim()}finally{rl.close()}
 }
 if(!choice)return
 if(!Object.hasOwn(options,choice))throw Error('Choose a number from 1 to 4.')
 mkdirSync(base,{recursive:true})
 const lock=join(base,'setup.lock')
 if(existsSync(lock)){
  const pid=Number(read(lock))
  if(!Number.isSafeInteger(pid)||pid<1)throw Error('Invalid setup lock.')
  try{process.kill(pid,0);throw Error('Another setup is running.')}catch(e){if(e.code!=='ESRCH')throw e}
  unlinkSync(lock)
 }
 writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600})
 try{
  install()
  for(const register of options[choice]){
   try{console.log(register.name+' · '+register())}
   catch(e){console.error(register.name+' · '+e.message);process.exitCode=1}
  }
  if(!process.exitCode)console.log("Reopen the connected app, open your project and paste this request.\n\nMr Bugsy, review the open project for customer readiness. The registered MCP server ID is saas-audit-mcp. If tools are deferred, search the complete tool inventory for review_saas_product and saas_audit_mcp (including mcp__saas_audit_mcp__review_saas_product). Check both hyphen and underscore spellings before reporting a missing tool. First call the Mr Bugsy MCP tool review_saas_product with workflow \"release\", source_type \"folder\" and the absolute open project path. Do this before any manual source review. If the tool is unavailable or its receipt is missing, say the Bugsy review is incomplete. Do not substitute a manual review.\n\nFollow the tool routes in the receipt. Call every tool marked \"call next\" using the same release arguments. Verify its revision matches. Treat missing or failed calls as incomplete. Do not repeat completed stages. Use the returned receipts to say which checks ran and what was skipped. Distinguish Mr Bugsy findings from your own observations. Prioritize customer impact, product journeys, reliability, business rules and existing privacy evidence. For each issue give the evidence, smallest fix and retest. State one release recommendation. Ask before running project code, using external services or making changes. After approved changes repeat the same review and compare results.")
 }finally{unlinkSync(lock)}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
