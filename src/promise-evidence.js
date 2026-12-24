import {documentOutcomes} from './document-outcomes.js'
import {controlEvidence,markupControl} from './control-evidence.js'
import ts from 'typescript'
import {posix as path} from 'node:path'
import {parse} from 'parse5'

const trial=/\b(?:start|begin|activate|claim)\s+(?:(?:a|my|your|the)\s+)?(?:\d+[- ]day\s+)?free trial\b/i
const milestone=/\bfirst (?:page ?view|screen ?view|purchase|order|conversion|sign[- ]?up|download|sale|booking|payment|message) (?:received|recorded|completed|confirmed|tracked|detected|sent)\b/i
const plan=/(?:^|\/)(?:pricing|plans?|choose-plan|select-plan)(?:[/?#]|$)/i
const labelOf=n=>ts.isStringLiteralLike(n)||ts.isJsxText(n)?n.text.trim():''
const nodes=(node,test)=>{
 const list=[]
 function walk(n){if(test(n))list.push(n);ts.forEachChild(n,walk)}
 walk(node)
 return list
}
const ancestor=(n,test)=>{for(let p=n.parent;p;p=p.parent)if(test(p))return p}
const loc=n=>n.getSourceFile().fileName+':'+(n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line+1)
const routeKey=p=>p.replace(/\$\{[^}]+\}|:[\w]+/g,':id').split('?')[0].replace(/\/$/,'')
const literalPath=n=>ts.isTemplateExpression(n)||ts.isStringLiteralLike(n)?n.getText().slice(1,-1):''
const tag=n=>n.tagName.getText()
const attr=(n,key)=>n.attributes.properties.find(p=>p.name?.getText()===key)?.initializer
const claim=(label,evidence,target)=>({
 kind:'trial action leads to plan selection',certainty:'needs behavior check',evidence,
 proof:{label,target},detail:'“'+label+'” leads to '+target+'. A customer may expect the trial to have started already. Verify when access actually begins.',
 fix:'Name the intermediate step “Choose a plan”. Reserve the trial label for the action that starts access.',
 retest:'Use a fresh eligible account. Check the next screen and the actual trial status after each action. The first trial confirmation should coincide with access.'
})

// Resolve only unambiguous, local symbol edges. Do not load a project's compiler or dependencies.
function symbols(files){
 const trees=new Map()
 function tree(file){
  if(!trees.has(file.path))trees.set(file.path,ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true))
  return trees.get(file.path)
 }
 function resolve(file,name,depth=0){
  if(depth>6||!name)return
  const matches=[]
  for(const s of tree(file).statements){
   if(ts.isFunctionDeclaration(s)&&s.name?.text===name&&s.body)matches.push(s)
   if(ts.isVariableStatement(s))for(const v of s.declarationList.declarations)
    if(v.name.getText()===name&&v.initializer)matches.push(v.initializer)
   const mod=s.moduleSpecifier?.text
   if(!mod?.startsWith('.'))continue
   const entries=s.importClause?.namedBindings?.elements??s.exportClause?.elements??[]
   const entry=entries.find(e=>e.name.text===name)
   if(!entry&&s.importClause?.name?.text!==name)continue
   const base=path.join(path.dirname(file.path),mod).replace(/\.jsx?$/,'')
   const other=['','.ts','.tsx','.js','.jsx','/index.ts','/index.js','/index.tsx'].map(ext=>files.get(base+ext)).filter(Boolean)
   if(other.length===1)matches.push(resolve(other[0],entry?.propertyName?.text||name,depth+1))
  }
  return matches.length===1?matches[0]:undefined
 }
 return {tree,resolve}
}
function broadSignal(node){
 const s=node.getText()
 if(/\b(?:event_?(?:name|type|kind)|type|kind|name)\s*(?:=|:|in\b)|\.(?:filter|some|find)\s*\(|['"](?:pageview|screenview|purchase|sale|order|signup)['"]/i.test(s))return
 const sql=nodes(node,ts.isStringLiteralLike).filter(n=>/\bselect\s+(?:1\b|count\s*\()[^;]*?\bfrom\s+(?:\w+\.)?events\b/i.test(n.text))
 if(sql.length===1&&/\b(?:rows|results?|data|events)\.length\s*(?:>\s*0|!==?\s*0)/i.test(s))return sql[0]
 return nodes(node,n=>ts.isBinaryExpression(n)&&/^(?:\w+\.)?events\.length\s*(?:>\s*0|!==?\s*0)$/i.test(n.getText()))[0]
}
function eventProof(condition,files,index){
 const seen=new Set()
 function trace(n,trail){
  if(!n||seen.has(n)||trail.length>12||seen.size>=80)return
  seen.add(n)
  const s=n.getText()
  if(/\.(?:filter|some|find)\s*\(|\b(?:eventType|eventName|eventKind|pageviews|screenviews)\b/i.test(s)&&!ts.isFunctionLike(n))return
  const signal=ts.isFunctionLike(n)?undefined:broadSignal(n)
  if(signal)return [...trail,loc(signal)]
  const file=files.get(n.getSourceFile().fileName)
  const parent=ancestor(n,ts.isFunctionLike)
  if(parent&&!ts.isFunctionLike(n)){
   const declarations=nodes(parent,v=>ts.isVariableDeclaration(v)&&v.initializer&&v.pos<n.pos&&ancestor(v,ts.isFunctionLike)===parent)
   for(const id of nodes(n,ts.isIdentifier)){
    if(id.parent.name===id&&ts.isPropertyAccessExpression(id.parent))continue
    const vars=declarations.filter(v=>v.name.text===id.text||v.name.elements?.some(e=>e.name?.text===id.text))
    if(vars.length===1){
     const found=trace(vars[0].initializer,[...trail,loc(vars[0])])
     if(found)return found
    }
   }
  }
  for(const call of nodes(n,ts.isCallExpression)){
   const name=call.expression.getText()
   if(ts.isIdentifier(call.expression)){
    const impl=index.resolve(file,name)
    if(impl){
     const found=trace(impl,[...trail,loc(impl)])
     if(found)return found
    }
   }
   const url=call.arguments[0]&&literalPath(call.arguments[0])
   if(!url||!url.startsWith('/')||!/(?:fetch|get|query|request)/i.test(name))continue
   const leaf=url.split('/').pop()
   if(!leaf||leaf.includes('$'))continue
   const routes=[]
   for(const f of files.values()){
    if(!f.content.includes(leaf)||!/\.\s*get\s*\(/.test(f.content))continue
    for(const r of nodes(index.tree(f),ts.isCallExpression)){
     if(!r.arguments.length||!r.expression.getText().endsWith('.get')||routeKey(literalPath(r.arguments[0]))!==routeKey(url))continue
     const fn=r.arguments.at(-1)
     routes.push([r,ts.isIdentifier(fn)?index.resolve(f,fn.text):fn])
    }
   }
   if(routes.length===1&&routes[0][1]){
    const [r,fn]=routes[0],signal=broadSignal(fn)
    if(signal)return [...trail,loc(call),loc(r),loc(signal)]
   }
  }
 }
 return trace(condition,[])
}
function trialProof(label,file,files,index){
 const button=ancestor(label,n=>ts.isJsxElement(n)&&/^(?:button|a|link|.*Button)$/i.test(tag(n.openingElement)))
 if(!button)return
 const opening=button.openingElement
 const link=attr(opening,'href')||attr(opening,'to')
 if(link&&plan.test(literalPath(link.expression||link)))return claim(labelOf(label),[loc(label),loc(link)],'a plan selection page')
 const form=ancestor(button,n=>ts.isJsxElement(n)&&tag(n.openingElement)==='form')
 const action=attr(opening,'onClick')||form&&attr(opening,'type')?.text!=='button'&&attr(form.openingElement,'onSubmit')
 if(!action?.expression)return
 const fn=ancestor(button,ts.isFunctionLike)
 if(!fn)return
 const component=fn.name?.text||fn.parent.name?.text
 const callbacks=nodes(action.expression,n=>ts.isIdentifier(n)&&/^on[A-Z]/.test(n.text))
 const candidates=[{value:action.expression,owner:fn,trail:[loc(label),loc(action)]}]
 if(component)for(const parent of files.values()){
  if(!parent.content.includes('<'+component)||index.resolve(parent,component)!==fn)continue
  for(const el of nodes(index.tree(parent),n=>(ts.isJsxSelfClosingElement(n)||ts.isJsxOpeningElement(n))&&tag(n)===component)){
   for(const cb of callbacks){
    const value=attr(el,cb.text)?.expression
    if(value)candidates.push({value,owner:ancestor(el,ts.isFunctionLike),trail:[loc(label),loc(action),loc(value)]})
   }
  }
 }
 for(let {value,owner,trail} of candidates){
  if(!owner)continue
  let handler=value
  if(ts.isIdentifier(value)){
   let defs=[]
   while(owner){
    defs=nodes(owner,n=>(ts.isVariableDeclaration(n)||ts.isFunctionDeclaration(n))&&n.name?.getText()===value.text&&ancestor(n,ts.isFunctionLike)===owner)
    if(defs.length)break
    owner=ancestor(owner,ts.isFunctionLike)
   }
   if(defs.length!==1)continue
   handler=defs[0].initializer||defs[0]
  }
  if(!handler||/(?:start|activate|create|begin|provision)\w*Trial\s*\(/i.test(handler.getText()))continue
  for(const call of nodes(handler,ts.isCallExpression)){
   const name=call.expression.getText(),arg=call.arguments[0]
   if(!arg)continue
   if(/(?:push|navigate|replace|redirect)$/.test(name)&&plan.test(literalPath(arg)))return claim(labelOf(label),[...trail,loc(call)],'a plan selection page')
   if(!/^set\w*(?:Step|Stage|Screen|Phase)$/i.test(name))continue
   const state=name.slice(3).toLowerCase()
   for(const c of nodes(owner,ts.isCaseClause)){
    if(c.expression.getText()!==arg.getText()||c.parent.parent.expression.getText().toLowerCase()!==state)continue
    const next=nodes(c,n=>(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n))&&/Plan|Pricing|Subscription/.test(tag(n)))[0]
    if(next&&next.attributes.properties.some(a=>/^on(?:Subscribe|Confirm|Checkout|Select|Purchase|Choose)/.test(a.name?.getText())))
     return claim(labelOf(label),[...trail,loc(call),loc(next)],'another choice in '+tag(next))
   }
  }
 }
}
export function reviewPromises(input,add){
 const files=new Map(input.filter(f=>/\.[jt]sx?$/i.test(f.path)&&!/(?:^|\/)(?:fixtures?|tests?|examples?|mocks?|__tests__|vendor|generated)\/|\.(?:test|spec|stories)\./i.test(f.path)).map(f=>[f.path,f]))
 const index=symbols(files)
 for(const f of files.values()){
  if(!milestone.test(f.content)&&!trial.test(f.content))continue
  const seen=new Set()
  for(const label of nodes(index.tree(f),n=>!!labelOf(n))){
   const text=labelOf(label)
   if(trial.test(text)){
    const row=trialProof(label,f,files,index)
    if(row)add(row)
   }
   if(!milestone.test(text)||!ancestor(label,n=>ts.isJsxElement(n)||ts.isJsxFragment(n)))continue
   const gate=ancestor(label,n=>ts.isConditionalExpression(n)&&n.whenTrue.pos<=label.pos&&n.whenTrue.end>=label.end||ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken&&n.right.pos<=label.pos)
   if(!gate||seen.has(gate))continue
   const condition=gate.condition||gate.left
   const proof=eventProof(condition,files,index)
   if(!proof)continue
   seen.add(gate)
   add({kind:'specific milestone inferred from any event',certainty:'needs behavior check',
    evidence:[...new Set([loc(label),loc(condition),...proof])],proof:{label:text,method:'Render condition traced to an event existence check'},
    detail:'“'+text+'” depends on whether any event exists. The traced check does not distinguish this event from other kinds. Verify what can enter this collection.',
    fix:'Use a count restricted to the intended event, or say “First event received”.',
    retest:'While waiting, record an unrelated event. Expect no confirmation until the intended event arrives. Check the empty and returning states too.'})
  }
 }
 controlEvidence(input,add)
 reviewPagePromises(input.filter(f=>/\.html?$/i.test(f.path)&&!/(?:^|\/)(?:tests?|testdata|fixtures?|examples?|mocks?)\//i.test(f.path)).map(f=>({url:f.path,html:f.content})),add)
}

export function reviewPagePromises(pages,add){
 for(const page of pages){
  if(!page.html||page.status>=400)continue
  const doc=parse(page.html,{sourceCodeLocationInfo:true})
  if(page.status||/<(?:!doctype\s+html|html|body)\b/i.test(page.html))documentOutcomes(doc,page,add)
  const text=n=>n.value??n.childNodes?.map(text).join(' ')??''
  const stack=[doc]
  for(const n of stack){
   if(['script','style','template','noscript'].includes(n.tagName)||n.attrs?.some(a=>a.name==='hidden'))continue
   stack.push(...(n.childNodes||[]))
   if(n.sourceCodeLocation)markupControl(n,page.url+':'+n.sourceCodeLocation.startLine,add)
   if(n.tagName!=='a')continue
   const href=n.attrs.find(a=>a.name==='href')?.value
   const label=text(n).replace(/\s+/g,' ').trim()
   if(!href||!label||!n.sourceCodeLocation)continue
   const at=page.url+':'+n.sourceCodeLocation.startLine
   if(trial.test(label)&&plan.test(href))add(claim(label.slice(0,100),[at],'a plan selection URL'))
   if(!page.status)continue
   let target
   try{target=new URL(href,page.url);target.hash=''}catch{continue}
   const dest=pages.find(p=>p.url.split('#')[0]===target.href)
   if([404,410].includes(dest?.status))add({kind:'public link returned an error',certainty:'recorded mismatch',evidence:[at,target.href],proof:{label:label.slice(0,100),status:dest.status},detail:'The destination of this public link returned HTTP '+dest.status+' during this review.',fix:'Update the link or restore the destination.',retest:'Follow the same link and verify the expected page loads.'})
  }
 }
}
