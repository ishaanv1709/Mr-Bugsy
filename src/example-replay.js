import {nodeTests} from './node-test-context.js'
import {registryFixtures} from './array-fixture.js'
import {namedFixtures} from './functional-fixtures.js'
import {setupFor} from './replay-setup.js'
import {clockFixture,withClock} from './replay-clock.js'
import {textareaOnly,textareaSource,localeOnly,localeSource,formatterSpy,compareFormatter} from './format-context.js'
import {runRetry} from './async-retry.js'
import {wrapScenario} from './scenario-replay.js'
import {api,answerRequest} from './runtime-bridge.js'
import {applicationLink,needsBrowser} from './application-link.js'
import {runComponents,componentCases,componentText} from './component-execution.js'
import {fixedCases,fixedResults} from './security/catalog-runtime.js'
import {bundle,formatRequest} from './guest-imports.js'
import {replayFields} from './field-replay.js'
import {getQuickJS} from 'quickjs-emscripten'
import ts from 'typescript'
import {isDeepStrictEqual} from 'node:util'
import {projectExamples} from './project-examples.js'

// Only an isolated guest sees the module. No host functions, module loader, DOM,
// storage, network, process, environment variables or filesystem are provided.
function sliceFunction(file,symbol){
 const source=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(source.parseDiagnostics.length)return null
 const matches=source.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.body&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)&&(n.modifiers.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword)?symbol==='default':n.name?.text===symbol))
 if(matches.length!==1)return null
 const fn=matches[0],local=new Set(fn.parameters.map(p=>p.name.getText()))
 let standalone=true
 function visit(n){
  if(ts.isTypeNode(n))return
  if(ts.isIdentifier(n)&&!(ts.isPropertyAccessExpression(n.parent)&&n===n.parent.name)&&!local.has(n.text)&&!['undefined','Array','Number','String','Math','Boolean'].includes(n.text))standalone=false
  ts.forEachChild(n,visit)
 }
 visit(fn.body)
 if(!standalone||fn.parameters.some(p=>p.initializer||!ts.isIdentifier(p.name)))return null
 return prepare({path:'unit.ts',content:fn.getText()})
}
function prepare(file){
 if(!file||file.content.length>100000)return null
 const source=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(source.parseDiagnostics.length)return null
 let allowed=true
 function visit(n){
  if(ts.isImportDeclaration(n)&&!n.importClause?.isTypeOnly||ts.isExportDeclaration(n)&&n.moduleSpecifier||ts.isImportEqualsDeclaration(n)||n.kind===ts.SyntaxKind.ImportKeyword||ts.isIdentifier(n)&&['require','process','fetch','globalThis','eval','Function','WebAssembly'].includes(n.text))allowed=false
  ts.forEachChild(n,visit)
 }
 visit(source)
 if(!allowed)return null
 return ts.transpileModule(file.content,{fileName:file.path.replace(/\.m([jt])s$/,'.$1s'),compilerOptions:{jsx:ts.JsxEmit.React,jsxFactory:"element",target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,removeComments:true}}).outputText
}
function encode(v){
 return JSON.stringify(v).replaceAll('<','\\u003c')
}
function guestLiteral(value){
 if(value===undefined)return 'void 0'
 if(Number.isNaN(value))return '(0/0)'
 if(Object.is(value,-0))return '-0'
 if(Array.isArray(value))return '['+value.map(guestLiteral).join(',')+']'
 if(value&&typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>'['+JSON.stringify(k)+']:'+guestLiteral(v)).join(',')+'}'
 return JSON.stringify(value)
}
function equivalent(item,actual){
 if((item.scenario?.matcher??item.matcher)!=='toEqual')return isDeepStrictEqual(item.expected,actual)
 function normalize(x){
  if(Array.isArray(x))return x.map(normalize)
  if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>[k,normalize(v)]))
  return x
 }
 return isDeepStrictEqual(normalize(item.expected),normalize(actual))
}
function invoke(engine,program,item,end,answers=[]){
 const vm=engine.newContext()
 vm.runtime.setMemoryLimit((item.parserRuntime?40:16)*1024*1024)
 vm.runtime.setMaxStackSize(512*1024)
 // A host pause during cold WASM startup must not consume the whole guest budget.
 // Keep a hard wall limit, a CPU bound and the enclosing run deadline.
 const started=process.cpuUsage()
 const parser=item.parserRuntime===true
 const deadline=Math.min(end,Date.now()+(parser?9000:1500))
 let expired=false
 vm.runtime.setInterruptHandler(()=>{
  if(parser)return expired=Date.now()>=deadline
  const cpu=process.cpuUsage(started)
  return expired=Date.now()>=deadline||cpu.user+cpu.system>=200000
 })
 let handle
 try{
  const setup=(item.setup??[]).map(x=>'if(module.exports['+encode(x.slot??x.symbol)+'](...'+guestLiteral(x.args)+')?.then)throw Error();').join('')
  const code='(()=>{const replies='+encode(answers)+';let cursor=0;'+api+'try{const __fixtureEnv=Object.create(null);const exports={},module={exports};const format=JSON.stringify;\n'+program+'\n;'+setup+'let result;try{result=module.exports['+encode(item.symbol)+'](...'+guestLiteral(item.args)+');}catch(e){if('+Number.isNaN(item.expected)+'&&e instanceof TypeError)return "TypeError";throw e}if(result!==result&&'+Number.isNaN(item.expected)+')return "NaN";if(result===undefined&&'+(item.expected===undefined&&!item.html)+')return "undefined"; if(result===undefined||typeof result==="function"||typeof result==="symbol"||typeof result==="number"&&!Number.isFinite(result)||result&&typeof result.then==="function")throw Error();const output=Object.is(result,-0)?"-0":format(result,(_,v)=>v===undefined?"~u":typeof v==="string"&&v.startsWith("~")?"~"+v:v);return output.length<=4096?'+(item.scenario?.clock?'String(__instant)+"|"+output':'output')+':""}finally{if(pending)throw pending;if(unsupported){if(missingImport)return "!missing:"+missingImport;throw Error()}}})()'
  const answer=vm.evalCode(code,'case.js',{type:'global'})
  handle=answer.error||answer.value
  if(answer.error&&!expired&&vm.typeof(handle)==='string'&&answers.length<24&&Date.now()<deadline){const request=vm.getString(handle);return invoke(engine,program,item,deadline,[...answers,[request,answerRequest(request,formatRequest)]])}
  if(answer.error||vm.typeof(handle)!=='string')return {status:'unknown',reason:expired||Date.now()>=deadline?'deadline':'unsupported runtime or exception'}
  let raw=vm.getString(handle)
  if(raw.startsWith('!missing:')){
   const spec=raw.slice(9)
   return {status:'unknown',reason:/^[a-zA-Z0-9_@./-]{1,128}$/.test(spec)&&program.includes(JSON.stringify(spec))?'Missing import '+spec:'Missing module'}
  }
  let clockUTC
  if(item.scenario?.clock&&raw.includes('|')){
   const separator=raw.indexOf('|')
   const time=new Date(Number(raw.slice(0,separator)))
   if(!Number.isFinite(time.valueOf()))return {status:'unknown',reason:'invalid test clock'}
   clockUTC=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][time.getUTCDay()]+' '+time.toISOString().slice(11,19)+' UTC'
   raw=raw.slice(separator+1)
  }
  if(!raw)return {status:'unknown',reason:'output too large'}
  if(raw==='TypeError'||raw==='NaN'||raw==='undefined')return {status:(raw==='NaN'&&Number.isNaN(item.expected))||(raw==='undefined'&&item.expected===undefined)?'consistent':'different',observed:raw}
  function restore(v){
   if(v==='~u')return undefined
   if(typeof v==='string'&&v.startsWith('~~'))return v.slice(1)
   if(v&&typeof v==='object')for(const key of Object.keys(v))v[key]=restore(v[key])
   return v
  }
  const actual=restore(JSON.parse(raw))
  if(item.html)return {htmlText:componentText(actual)}
  return {...(clockUTC?{clockUTC}:{}),preview:raw.length<=200?actual:'withheld',status:equivalent(item,actual)?'consistent':'different',observed:['decimal example','price-integrity arithmetic'].includes(item.origin)&&typeof actual==='string'&&/^-?[0-9.]{1,40}$/.test(actual)?actual:typeof actual==='number'||typeof actual==='boolean'?actual:'withheld'}
 }catch{return {status:'unknown',reason:'guest failure'}}
 finally{handle?.dispose();vm.dispose()}
}
export async function replayExamples(files,{browser=true,onlyIds=null,linkedCases=null,guardBrowser=false}={}){
 const {candidates,skipped}=linkedCases?{candidates:[...linkedCases],skipped:0}:projectExamples(files,true)
 if(onlyIds)candidates.splice(0,candidates.length,...candidates.filter(x=>onlyIds.has(x.id)))
 const fixed=onlyIds?{entries:[],ambiguous:[]}:fixedCases(files)
 candidates.unshift(...fixed.entries)
 const engine=candidates.length||!onlyIds&&componentCases(files).length?await getQuickJS():null
 const link=applicationLink(files)
 const data=new Map(files.map(f=>[f.path,f]))
 const nodeFallback=nodeTests(files)
 const textareaPrograms=new Map(),spies=new Map(),localePrograms=new Map(),blocked=new Map(),programs=new Map(),bundles=new Map(),rows=[]
 // Parser startup should not consume the time reserved for unrelated tests.
 let end=Date.now()+60000
 let parserBudget=180000
 for(const candidate of candidates){
  const {id,path,site,symbol,args}=candidate
  const row={id,path,site,symbol,origin:candidate.origin??'assertion'}
  if(['decimal example','price-integrity arithmetic'].includes(candidate.origin)||candidate.origin==='email compatibility')Object.assign(row,{args,expected:candidate.expected})
  if(candidate.catalogId)Object.assign(row,{catalogId:candidate.catalogId,vector:candidate.vector,symbol:candidate.declaration,args,expected:candidate.expected})
  if(candidate.generated)Object.assign(row,{symbol:candidate.declaration,args,expected:candidate.expected,fix:candidate.fix})
  const setup=candidate.scenario?.bindings??candidate.setup?.map(({symbol,spec,from},index)=>({symbol,...(spec?{spec,from,slot:'__bugsySetup'+index}:{})}))??[]
  const context=onlyIds&&row.origin==='assertion'?setupFor(data.get(site.replace(/:\d+$/,'')),site,path):undefined
  if(context?.unsupported){rows.push({...row,status:'unknown',reason:'unsupported test setup'});continue}
  const hooks=context?.hooks??[]
  const flags=candidate.flags??context?.flags??[]
  if(flags.length){row.testFlags=flags;row.withoutFlags=candidate.withoutFlags}
  const mocks=guardBrowser&&!candidate.unit?namedFixtures(data.get(site.replace(/:\d+$/,'')),data.get(path)):[]
  if(guardBrowser&&!candidate.unit)mocks.push(...registryFixtures(data.get(site.replace(/:\d+$/,'')),data.get(path),site,data))
  if(mocks.length)row.testMocks='Test-defined mock helpers: '+mocks.map(([name])=>name).join(', ')+'. This checks caller behavior only.'
  const shared=candidate.scenario?.bindings?.length||mocks.length||hooks.length||flags.length||setup.some(x=>x.spec)
  if(shared&&!candidate.scenario?.bindings)candidate.setup=(candidate.setup??[]).map((x,i)=>({...x,...setup[i]}))
  if(setup.length)row.setup=setup.map(x=>x.symbol)
  if(candidate.caveat)row.contextWarning=candidate.caveat
  if(candidate.caveat==='requires global fixture'){rows.push({...row,status:'unknown',reason:candidate.caveat});continue}
  const k=candidate.unit??path
  if(!programs.has(k))programs.set(k,prepare(candidate.unit?{path:candidate.origin==='form-prop-forwarding'?'example.tsx':'example.ts',content:candidate.unit}:data.get(path)))
  let program=shared?null:programs.get(k)
  if(!program&&!candidate.unit&&data.has(path)){
   if(!shared&&!bundles.has(path))bundles.set(path,bundle(data.get(path),files))
   const linked=shared?null:bundles.get(path)
   if(linked&&(!onlyIds||!(/\bprocess\b/.test(linked.program)))){program=linked.program;row.dependencies=linked.used}
  }
  if(!program&&!candidate.unit&&data.has(path)){
   const key=JSON.stringify([path,symbol])
   if(!shared&&!setup.length&&!programs.has(key))programs.set(key,sliceFunction(data.get(path),symbol))
   program=shared||setup.length?null:programs.get(key)
   if(program)row.extracted=true
  }
  if(!program&&!candidate.unit&&data.has(path)){
   const key='linked:'+JSON.stringify([path,symbol,setup,flags,hooks,mocks])
   if(!bundles.has(key))bundles.set(key,link(data.get(path),symbol,setup,flags,hooks,mocks))
   const linked=bundles.get(key)
   if(linked){program=linked.program;row.sourceModules=linked.used}
  }
  if(program&&!blocked.has(program))blocked.set(program,/\b(?:document|navigator|window|chrome|browser)\b/.test(program)&&needsBrowser(program))
  if(program&&blocked.get(program)&&!candidate.unit&&data.has(path)){
   const key='linked:'+JSON.stringify([path,symbol,setup,flags,hooks,mocks])
   if(!bundles.has(key))bundles.set(key,link(data.get(path),symbol,setup,flags,hooks,mocks))
   const local=bundles.get(key)
   if(local){
    if(!blocked.has(local.program))blocked.set(local.program,needsBrowser(local.program))
    if(!localePrograms.has(local.program))localePrograms.set(local.program,localeOnly(local.program))
    if(!blocked.get(local.program)||localePrograms.get(local.program)){program=local.program;row.sourceModules=local.used}
   }
  }
  if(program&&blocked.get(program)&&row.origin==='assertion'&&!candidate.unit){
   if(!localePrograms.has(program))localePrograms.set(program,localeOnly(program))
   if(onlyIds&&!textareaPrograms.has(program))textareaPrograms.set(program,textareaOnly(program))
   if(onlyIds&&textareaPrograms.get(program)){
    program=textareaSource+program
    row.environment='HTML textarea decoding via parse5'
   }else if(localePrograms.get(program)){
    const locale=context?.locale??'en-US'
    program=localeSource.replaceAll('en-US',locale)+program
    row.environment=(context?.locale?'Test':'Synthetic')+' navigator locale '+locale
   }
  }
  if(program&&context?.code&&(!blocked.get(program)||context.browser)){
   program=context.code+program
   row.environment='Explicit test fixture'
  }
  // Only a path which completes without touching browser state is measurable.
  // Even a caught read or write poisons this isolated guest's result.
  if(guardBrowser&&program&&blocked.get(program)&&row.origin==='assertion'&&!candidate.unit&&!candidate.generated&&!candidate.retry){
   const folded=nodeFallback(data.get(site.replace(/:\d+$/,'')),program)
   row.environment=folded===program?'No browser state accessed':'Declared Node test environment'
   program=folded
   program='for(const name of ["window","document","navigator","browser","chrome"])Object.defineProperty(globalThis,name,{get(){return unavailable()},set(){return unavailable()},configurable:false});\n'+program
  }
  if(program&&blocked.get(program)&&!candidate.generated&&!candidate.unit){rows.push({...row,status:'unknown',reason:'browser fixture required'});continue}
  if(program?.includes('__fixtureEnv')){
   const test=data.get(site.replace(/:\d+$/,''))?.content??''
   if(candidate.platform&&!candidate.caveat){
    program='const __fixturePlatform='+encode(candidate.platform)+';const __testVars='+encode(candidate.env)+';'+program.replaceAll('const process={env:__fixtureEnv};','const process={platform:__fixturePlatform,env:new Proxy(__testVars,{get(t,k){return Object.hasOwn(t,k)?t[k]:unavailable()}})};')
    row.environment='Synthetic platform '+candidate.platform+' with explicit test paths'
   }else if(program.includes('process.platform')){
    program=program.replaceAll('const process={env:__fixtureEnv};','const process={get platform(){return unavailable()},get env(){return unavailable()}};')
    row.environment='Implicit platform unavailable'
   }else if(/stubEnv\(|process\.env/.test(test)){
    // Allow explicit fixtures. Any implicit read, even inside a catch, invalidates this run.
    if(!program.includes('const process={env:__fixtureEnv};')){rows.push({...row,status:'unknown',reason:'requires per-test environment setup'});continue}
    program=program.replaceAll('const process={env:__fixtureEnv};','const process={get env(){return unavailable()}};')
    row.environment='Implicit environment unavailable'
   }else row.environment='Empty synthetic environment'
  }
  if(!program){rows.push({...row,status:'unknown',reason:'requires dependencies or host features'});continue}

  if(Date.now()>=end){rows.push({...row,status:'unknown',reason:'run budget'});continue}
  if(onlyIds&&row.origin==='assertion'&&!context?.code&&!candidate.caveat&&
   (candidate.storage||candidate.setup?.some(s=>/^store[A-Z]/.test(s.symbol)))&&/\blocalStorage\.getItem\(/.test(program)){
   const seed=JSON.stringify(candidate.storage??[])
   program='const localStorage=(()=>{const m=new Map('+seed+');return Object.freeze({getItem:k=>m.get(String(k))??null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>{m.delete(String(k))},clear:()=>m.clear(),key:i=>[...m.keys()][i>>>0]??null,get length(){return m.size}})})();\n'+program
   row.environment='Isolated in-memory localStorage'
  }
  if(candidate.absentIntl){
   row.absentIntl=candidate.absentIntl
   program='delete Intl['+JSON.stringify(candidate.absentIntl)+'];\n'+program
  }
  if(candidate.scenario){
   const {matcher,clock,fields}=candidate.scenario
   row.scenario={matcher,clock,fields}
   program=wrapScenario(program,candidate)
  }
  if(onlyIds&&row.origin==='assertion'&&!candidate.retry){
   const fixture=clockFixture(data.get(site.replace(/:\d+$/,'')),site,data.get(path)?.content??'')
   if(fixture){program=withClock(program,fixture);row.fixture=fixture;if(fixture.time!==undefined)row.environment='Synthetic UTC calendar'}
  }
  const isParser=program.length>100000||!!row.sourceModules?.some(name=>['antlr4ng','druid-query-toolkit','ssf','js-yaml','i18next','zod','zod3','css-tree','acorn','chroma-js','papaparse','svelte','svelte/store'].includes(name)||name.startsWith('date-fns/locale/'))
  if(isParser)candidate.parserRuntime=true
  if(isParser&&parserBudget<=0){rows.push({...row,status:'unknown',reason:'parser budget'});continue}
  if(/get (?:labels|titles|paramNames|title|label|description|displayName|helpText|name)\(\)\s*\{\s*return \[?\s*.{0,100}?\.(?:translate|t)\(/.test(program))row.environment=[row.environment,'Localized descriptor properties evaluated on demand'].filter(Boolean).join('; ')
  const start=Date.now()
  const result=candidate.retry?runRetry(engine,program,candidate,end):invoke(engine,program,candidate,isParser?start+parserBudget:end)
  if(row.environment==='No browser state accessed'&&result.status==='unknown'){
   delete row.environment
   if(result.reason==='unsupported runtime or exception')result.reason='browser fixture required or runtime exception'
  }
  if(isParser){
   const elapsed=Date.now()-start
   parserBudget-=elapsed
   end+=elapsed
  }
  if((candidate.generated||candidate.catalogId)&&result.status!=='unknown')result.observed=result.preview
  if(row.origin==='assertion'&&!candidate.unit&&Date.now()<end){
   const file=site.replace(/:\d+$/,'')
   if(!spies.has(file))spies.set(file,formatterSpy(data.get(file)))
   const comparison=compareFormatter(spies.get(file),program,candidate,result,p=>invoke(engine,p,candidate,end))
   if(comparison)row.formatterComparison=comparison
  }
  delete result.preview
  if(result.status==='different'&&row.contextWarning){
   rows.push({...row,attempted:true,status:'unknown',reason:row.contextWarning,isolatedDifference:true})
   continue
  }
  if(row.origin==='email compatibility'&&result.status!=='unknown'&&typeof result.observed!=='boolean')rows.push({...row,attempted:true,status:'unknown',reason:'not a boolean predicate'})
  else rows.push({...row,attempted:true,...result})
 }
 const render=onlyIds||fixed.entries.some(c=>c.catalogId==="display-encoding")||fixed.ambiguous.includes("display-encoding")?{rows:[]}:runComponents(files,engine,invoke,end)
 rows.push(...render.rows)
 const count=status=>rows.filter(r=>r.status===status).length
 const families=new Map()
 for(const row of rows){
  const key=JSON.stringify([row.origin,row.path,row.symbol])
  if(!families.has(key))families.set(key,{family:row.origin,path:row.path,symbol:row.symbol,consistent:0,different:0,unknown:0})
  families.get(key)[row.status]++
 }
 const contracts=[...families.values()].map(c=>({...c,executed:c.consistent+c.different>0}))
 const forms=browser?await replayFields(files):{checked:0,unknown:0,conflicts:0,rows:[],scope:'Native browser checks omitted by caller.'}
 return {render,fixed:fixedResults(rows,fixed.ambiguous),forms,contracts,summary:{executedContracts:contracts.filter(c=>c.executed).length,linked:rows.length,attempted:rows.filter(r=>r.attempted).length,compared:count('consistent')+count('different'),consistent:count('consistent'),different:count('different'),unknown:count('unknown'),skipped},rows,scope:'Selected literal calls in independent QuickJS contexts. No project installation or test harness. A difference may reflect extraction or runtime behavior. Reproduce in the original environment before reporting a defect.'}
}
export async function addReplay(report,files,options){
 const sample=files.replayFiles??files
 const replay=await replayExamples(sample,options)
 replay.files=sample.length
 report.sandboxReplay=replay
 const symptoms={
  'relative-time-copy':['Singular activity times use plural words','Activity history may read awkwardly to customers.'],
  'metadata-literals':['Explicit metadata values disappear','Search indexing may lose a zero or an empty value. Verify the intended metadata contract.'],
  'string-property-guard':['The string check accepts other types','This helper promises text to its caller even when the supplied property has a different type.'],
  'icon-input':['The icon field accepts plain text','Check whether the product promises emoji-only input. The implementation may intentionally allow text.'],
  'email compatibility':['Email validation differs from the browser','Some users may get conflicting feedback across the form and server.'],
  'decimal example':['Cart arithmetic loses decimal precision','Verify stored and displayed totals before inferring any effect on charges.']
 }
 const issues=replay.rows.filter(row=>row.status==='different'&&(row.fix||symptoms[row.origin])).map(row=>{
  const [title,customerImpact]=symptoms[row.origin]??['An executable example disagreed','Check this behavior in the complete app.']
  return {title,customerImpact,evidence:row.site+' '+row.symbol+' '+JSON.stringify(row.args)+' returned '+JSON.stringify(row.observed)+' instead of '+JSON.stringify(row.expected),
    suggestedFix:row.fix??(row.origin==='email compatibility'?'Align server and form validation with the supported address policy.':'Use integer minor units and verify the displayed amount.'),
    acceptance:'Replay this input after the change and confirm the approved result in the application.',confidence:'Observed in an isolated function with synthetic inputs. Customer impact remains unverified.'}
 })
 for(const r of replay.rows.filter(x=>x.formatterComparison?.masked)){
  const x=r.formatterComparison
  issues.push({title:'A formatter mock hides a different result',customerImpact:'A customer may see a different number or separator from the one your test promises.',
   evidence:r.site+' '+r.symbol+' used '+JSON.stringify(x.mock)+' with the test formatter and '+JSON.stringify(x.native)+' with native formatting. Mock at '+x.site+'.',
   suggestedFix:'Keep one assertion with the real formatter. Verify locale, grouping thresholds and fraction digit options before changing the expected result.',
   acceptance:'Run the same input with the real formatter and confirm the intended display for each supported locale.',
   confidence:'Observed on Node '+process.version+' with ICU '+process.versions.icu+'. No live browser session.'})
 }
 if(issues.length)report.measuredFinding=issues[0]
 if(issues.length&&report.decision!=='Hold for review'&&!['critical','high'].includes(report.first?.priority))report.first=issues[0]
 if((replay.summary.different||replay.forms.conflicts)&&report.decision==='No blocker in this sample')report.decision='Verify before launch'
 return replay
}
