import ts from 'typescript'
import {posix} from 'node:path'

const flow=/(?:^|[/_.-])(onboarding|signup|register|registration|login|sign-in|checkout|billing|payment|subscribe|cancel|settings|invite|export|import|account|profile|password-reset|create|edit|join|share|new|delete|search|dashboard|upload|download|pricing|welcome)(?=[/_.-]|$)/i
const supported=/\.(?:jsx?|tsx?|vue|svelte|[cm]js)$/i
const exclude=/(?:^|\/)(?:fixtures?|examples?|__tests__|spec|tests?|docs|stories|mocks?)\/|\.(?:test|stories|spec)\./i

// A literal reference is evidence of a route using a key. Resolve catalog families
// separately so that two apps with the same key cannot borrow each other's translations.
export function* translationPairs(maps){
 const groups=new Map()
 for(const [path,data] of maps){
  const match=/^((?:.*\/)?(?:locales?|i18n|messages|translations?|lang|languages?)\/)([a-z]{2,3}(?:[-_][a-z0-9]{2,4})?)(\/.*\.json|\.json)$/i.exec(path)
  if(!match)continue
  const group=match[1]+'*'+match[3]
  if(!groups.has(group))groups.set(group,[])
  groups.get(group).push({path,locale:match[2].toLowerCase(),folder:posix.dirname(match[1].slice(0,-1)),...data})
 }
 for(const family of groups.values()){
  const english=family.filter(c=>/^en(?:[-_]|$)/.test(c.locale))
  const ref=english.find(c=>c.locale==='en')??(english.length===1?english[0]:null)
  if(!ref)continue
  for(const target of family)if(target!==ref)yield {ref,target}
 }
}
export function journeyTranslations(files,maps){
 const catalogs=[]
 for(const {ref,target:{entries,path,folder}} of translationPairs(maps)){
  const missing=new Set([...ref.entries].filter(([key,val])=>val.trim()&&!entries.get(key)?.trim()).map(([key])=>key))
  if(missing.size)catalogs.push({path,refPath:ref.path,missing,folder:folder.replace(/\/public$/,'')})
 }
 const hits=[]
 if(!catalogs.length)return hits
 const defaults=files.filter(f=>/(?:^|\/)(?:i18n|locale|translations?)(?:\/|\.)/.test(f.path)&&
   /\b(?:deepmerge|merge)\s*\(/.test(f.content)&&/\bdefaultLocale\b/.test(f.content))
 for(const file of files){
  const matched=flow.exec(file.path)
  if(!matched||exclude.test(file.path)||!supported.test(file.path)||file.content.length>250000)continue
  const relevant=catalogs.filter(c=>c.folder==='.'||file.path.startsWith(c.folder+'/'))
  if(!relevant.length)continue
  const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
  const names=new Map()
  function visit(node){
   if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.initializer){
    const init=ts.isAwaitExpression(node.initializer)?node.initializer.expression:node.initializer
    if(ts.isCallExpression(init)&&/^(?:getTranslations|useTranslations)$/.test(init.expression.getText(tree))&&ts.isStringLiteralLike(init.arguments[0]??node))
      names.set(node.name.text,init.arguments[0].text)
   }
   if(ts.isCallExpression(node)&&node.arguments.length&&ts.isStringLiteralLike(node.arguments[0])){
    const fn=node.expression.getText(tree),ns=names.get(fn)
    if(ns||/^(?:t|\$t|i18n\.t|intl\.t|translate)$/.test(fn)){
     const key=(ns?ns+'.':'')+node.arguments[0].text
     const matches=relevant.filter(c=>c.missing.has(key))
     if(matches.length&&new Set(matches.map(c=>c.refPath)).size===1&&/^[\p{L}\p{N}_. -]{1,120}$/u.test(key)){
      const fallback=defaults.find(f=>(matches[0].folder==='.'||f.path.startsWith(matches[0].folder+'/'))&&
        /\bdefaultLocale(?:\s*:\s*\w+)?\s*=\s*['"]en(?:[-_]\w+)?['"]/.test(f.content))
      hits.push({journey:matched[1],key,source:file.path+':'+(tree.getLineAndCharacterOfPosition(node.getStart(tree)).line+1),reference:matches[0].refPath,affected:matches.map(c=>c.path),fallbackHint:fallback?.path,scope:'Literal call and missing message. Fallback and route reachability unverified.'})
     }
    }
   }
   if(hits.length<100)ts.forEachChild(node,visit)
  }
  visit(tree)
  if(hits.length>=100)break
 }
 return hits
}

// Runs inside Playwright. Return measurements, never visible customer content.
export function measurePage(){
 const visible=el=>{
  const css=getComputedStyle(el)
  return el.getClientRects().length&&css.visibility==='visible'&&Number(css.opacity)>0&&!el.closest('[hidden],[aria-hidden=true]')
 }
 const all=(s,root=document)=>Array.from(root.querySelectorAll(s)).filter(visible)
 const label=el=>(el.getAttribute('aria-label')||el.innerText||'').trim()
 const evidence=all('blockquote, [itemprop=review], [data-testimonial], [itemprop=aggregateRating], p, small, figcaption, span')
  .filter(el=>el.matches('[itemprop=review],[data-testimonial],[itemprop=aggregateRating]')||/trusted by|rated \d|\d+(?:,\d+)*\+? (?:customers|users|reviews)|testimonial|verified buyer/i.test(label(el))||el.matches('blockquote')&&el.querySelector('cite'))
 const ctas=all('a[href],button,[role=button]').filter(el=>!el.matches(':disabled,[aria-disabled=true]')&&/^(subscribe|buy now|start (?:a )?free trial|checkout|sign up|upgrade now)\b/i.test(label(el)))
 const spacing=ctas.slice(0,25).map(cta=>{
   const a=cta.getBoundingClientRect()
   const distances=evidence.map(el=>{
    const b=el.getBoundingClientRect()
    return Math.hypot(Math.max(0,b.left-a.right,a.left-b.right),Math.max(0,b.top-a.bottom,a.top-b.bottom))
   })
   return distances.length?Math.round(Math.min(...distances)):null
 })
 const lists=[]
 for(const grid of all('table,[role=grid],[role=table]').slice(0,20)){
  const rows=all('tbody tr,[role=row]',grid).filter(r=>r.querySelector('td,[role=cell],[role=gridcell]'))
  if(rows.length<20)continue
  const actions=new Map()
  for(const row of rows){
   for(const action of new Set(all('button,[role=button]',row).filter(el=>!el.matches(':disabled,[aria-disabled=true]')).map(el=>label(el).match(/^(archive|delete|remove|assign|download|export|approve)\b/i)?.[1].toLowerCase()).filter(Boolean))){
    actions.set(action,(actions.get(action)||0)+1)
   }
  }
  const region=grid.closest('section,[role=region],form')||grid.parentElement
  const bulk=all('button,[role=button],input[type=checkbox],[role=checkbox]',region).some(el=>!el.matches(':disabled,[aria-disabled=true]')&&/select all|bulk |batch | selected/i.test(label(el)))
  const selectable=rows.filter(row=>all('input[type=checkbox]:enabled,[role=checkbox]:not([aria-disabled=true])',row).length).length
  for(const [operation,repeated] of actions)if(repeated>=20)lists.push({operation,repeated,selectable,bulk})
 }
 return {width:innerWidth,nearbyThreshold:Math.round(innerHeight/2),spacing,lists}
}
export function layoutFindings(layouts,page){
 const findings=[]
 for(const m of layouts){
  const far=m.spacing.filter(x=>x===null||x>m.nearbyThreshold)
  if(far.length)findings.push({id:'proof-spacing',severity:'low',verdict:'measured layout, relevance unverified',page,evidence:m.width+'px view. '+far.length+' of '+m.spacing.length+' conversion controls have no recognised proof within '+m.nearbyThreshold+'px.',impact:'A buyer may miss existing customer evidence.',action:'If relevant, place one verifiable customer example near the decision.',acceptance:'Repeat the layout review on desktop and mobile.'})
  for(const row of m.lists)if(!row.bulk&&row.selectable<2)findings.push({id:'repeated-single-action',severity:'medium',verdict:'repeated visible action, workflow intent unverified',page,evidence:m.width+'px view. '+row.repeated+' rows offer '+row.operation+' with no visible multi-select or bulk action.',impact:'Users may repeat the same step for each item.',action:'Consider selection and one batch action with a review step.',acceptance:'In a disposable workspace select several items and confirm only the selection changes.'})
 }
 return findings
}
