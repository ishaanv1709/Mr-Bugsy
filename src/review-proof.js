import {posix} from 'node:path'
import {translationPairs} from './journey-evidence.js'
import ts from 'typescript'

const getLine=(s,i)=>s.slice(0,i).split('\n').length
const variables=s=>new Set([...s.matchAll(/\{\{?\s*([A-Za-z_]\w*)\s*(?:\}\}?|,\s*(?:plural|selectordinal|select|number|date|time)\b)/g)].map(m=>m[1]))
export function compareMessages(maps,add){
 for(const {ref,target:{path,entries,f}} of translationPairs(maps)){
  const missing=[...ref.entries].filter(([key,value])=>value.trim()&&!entries.get(key)?.trim())
  if(missing.length){
   add({kind:'missing translation entries',evidence:[ref.f.path,path],proof:{missing:missing.length},detail:missing.length+' non-empty source messages have no translation in this catalog.',fix:'Add the missing translations or explicitly declare intentional fallback.',retest:'Compare both catalogs, then open the affected flow in the target locale.',certainty:'snapshot mismatch'})
  }
  for(const [key,text] of entries){
   const original=ref.entries.get(key)
   if(!original||!text.trim()||/['\\]\{|[{}]\s*,\s*(?:plural|select)/.test(original+text))continue
   const a=variables(original),b=variables(text)
   for(const name of a){
    // A language may express one or two in the noun itself. Do not
    // substitute arbitrary values into a fixed plural branch.
    if(name==='count'&&/_(?:zero|one|two)$/.test(key)&&entries.has(key.replace(/_[^_]+$/,'_other')))continue
    if(b.has(name)||/\{\s*\w+\s*,|%[sd]|#/.test(original+text))continue
    const render=(s,value)=>s.replace(new RegExp('\\{\\{?\\s*'+name+'\\s*\\}\\}?','g'),()=>value)
    const samples=['Alpha42','Beta87']
    const outputs=s=>samples.map(value=>render(s,value))
    if(new Set(outputs(original)).size!==2||new Set(outputs(text)).size!==1)continue
    const where=file=>{
     const i=file.content.indexOf(JSON.stringify(key.split('.').at(-1))+':')
     return file.path+(i>=0&&i===file.content.lastIndexOf(JSON.stringify(key.split('.').at(-1))+':')?':'+getLine(file.content,i):'')
    }
    add({kind:'missing translation input',evidence:[where(ref.f),where(f)],detail:'Key '+key.slice(0,120)+' drops {'+name+'}. Confirm whether this locale should change with the input.',proof:{method:'Literal placeholder substitution on repository strings, no UI execution',samples,reference:outputs(original).map(s=>s.slice(0,150)),translation:outputs(text).map(s=>s.slice(0,150))},fix:'Restore the named input in the translation and check the wording.',retest:'Render both values in each language and confirm that the selected value changes.',certainty:'source difference'})
   }
  }
 }
}

export function links(files,paths,add){
 for(const f of files){
  if(/(?:^|\/)(?:\.cursor|\.codex|\.claude|\.agents)\//.test(f.path))continue
  if(!/\.md$/i.test(f.path)||/(?:^|\/)(?:fixtures?|examples?|test|__tests__|snapshots?|templates?|changelog|node_modules)(?:\/|\.md)/i.test(f.path))continue
  const source=f.content
  let fence
  for(const [i,row] of source.split('\n').entries()){
   const open=/^\s*(\x60{3,}|~{3,})/.exec(row)
   if(open){if(!fence)fence=open[1][0];else if(fence===open[1][0])fence=null;continue}
   if(fence||/^(?:    |\t)|\x60|<!--|-->/.test(row))continue
   for(const m of row.matchAll(/(?<!!)\[([^\]\n]{1,90})\]\(((?:\.{1,2}\/)?[a-z0-9_./-]+\.md)(?:#[^)\s]*)?\)/ig)){
    const target=posix.normalize(posix.join(posix.dirname(f.path),m[2]))
    if(m[2].startsWith('/')||target.startsWith('../')||paths.has(target)||m[2].includes('//'))continue
    const matches=paths.byName.get(posix.basename(target).toLowerCase())||[]
    const same=matches.filter(p=>p.toLowerCase()===target.toLowerCase())
    const suggestion=same.length===1?same[0]:matches.length===1?matches[0]:null
    add({kind:'missing local documentation target',evidence:[f.path+':'+(i+1)],detail:'Link '+m[2]+' does not resolve in the checked snapshot.',proof:{method:'Case-sensitive path lookup in source snapshot',href:m[2],resolved:target,exists:false},fix:suggestion?'Check whether the intended destination is '+posix.relative(posix.dirname(f.path),suggestion)+'.':'Replace the destination or restore the missing document.',retest:'Resolve the relative link from this document in a clean checkout before generating the website.',certainty:'snapshot mismatch'})
   }
  }
 }
}

export function duplicateCases(f,tree,add){
 function walk(node){
  if(ts.isSwitchStatement(node)){
   const seen=new Map()
   for(const c of node.caseBlock.clauses){
    if(!ts.isCaseClause(c)||!ts.isStringLiteral(c.expression))continue
    const key=c.expression.text,prev=seen.get(key)
    if(prev&&prev.statements.length&&c.statements.length&&[ts.isBreakStatement,ts.isReturnStatement,ts.isThrowStatement].some(test=>test(prev.statements.at(-1)))){
     const at=x=>f.path+':'+(tree.getLineAndCharacterOfPosition(x.getStart(tree)).line+1)
     add({kind:'repeated switch value',evidence:[at(prev),at(c)],detail:'Two branches match '+JSON.stringify(key.slice(0,80))+'. The earlier branch exits before the second can be selected for that value.',proof:{method:'Exact decoded string equality and unconditional exit',first:at(prev),second:at(c)},fix:'Use the intended distinct value or combine the duplicate branches.',retest:'Exercise each intended option and assert a distinct outcome.',certainty:'source control flow'})
    }
    seen.set(key,c)
   }
  }
  ts.forEachChild(node,walk)
 }
 walk(tree)
}

export const reasons={
 'Already completed in this workflow':['review_saas_product','review_product_engineering','review_fde','review_business_rules','decide_release'],
 'Requires approved website or browser scope':['inspect_public_experience','explore_public_interactions','run_staging_journey','review_audience_journey'],
 'Outside offline product and reliability scope':['review_security','inspect_public_security','check_access_matrix','review_dependency_risk','audit_public_launch','map_customer_data','map_agent_authority','probe_staging_resilience','check_tenant_isolation'],
 'Requires an earlier review or explicit history request':['compare_audit_reports','release_history'],
 'Requires approval for changes or saved history':['prepare_repair','record_release','forget_release_history'],
 'Missing a supplied recovery policy':['simulate_recovery'],
 'Demo only':['prove_fixture_improvement']
}
export function route(receipts,findings){
 const routes={}
 for(const [reason,names] of Object.entries(reasons))for(const name of names){
  const stage=receipts.find(r=>r.name===name)
  routes[name]=stage?stage.status:name==='review_saas_product'?'entry point':reason.startsWith('Already')?'not run':reason
 }
 routes.generate_regression_tests=findings.length?'call next':'No specific mismatch to retest'
 return routes
}
