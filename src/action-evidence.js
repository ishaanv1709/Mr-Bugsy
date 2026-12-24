import {parse} from 'parse5'
import {posix} from 'node:path'
import ts from 'typescript'

const at=(path,line)=>path+':'+line
const attr=(node,name)=>node.attrs?.find(a=>a.name===name)?.value
function text(node){
 if(['script','style','template','svg','noscript','pre'].includes(node.tagName)||attr(node,'hidden')!==undefined)return ''
 return node.value??node.childNodes?.map(text).join('')??''
}

// Fragment links share a document. Preserve the anchors but count each page once.
export function publicPageEvidence(pages){
 const documents=new Map()
 for(const {url,status,html} of pages){
  const address=new URL(url)
  const fragment=address.hash
  address.hash=''
  if(!documents.has(address.href)){
   const nodes=[parse(html||'')],copy=[],ids=new Set()
   for(const n of nodes){
    if(['script','style','template','svg','noscript','pre'].includes(n.tagName)||attr(n,'hidden')!==undefined)continue
    if(n.childNodes)nodes.push(...n.childNodes)
    if(attr(n,'id'))ids.add(attr(n,'id'))
    if(!['h1','h2','p'].includes(n.tagName))continue
    const value=text(n).trim().replace(/\s+/g,' ')
    if(value&&value.length<400)copy.push(value)
   }
   const quotes=[...new Set([...copy.slice(0,6),...copy.filter(x=>/support|help|privacy|customer data|free|delet|consent|pricing|recover|cost/i.test(x))])].slice(0,12)
   documents.set(address.href,{ids,page:{url:address.href,status,quotes,anchors:[]}})
  }
  const {ids,page}=documents.get(address.href)
  if(fragment)page.anchors.push({fragment,foundInMarkup:ids.has(fragment.slice(1))})
 }
 return [...documents.values()].map(d=>d.page)
}

// A native button can work without its own onclick. Skip uncertain documents
// (framework wiring, delegated events, missing bundles, or server templates).
export function reviewButtons(files,add){
 const byPath=new Map(files.map(f=>[f.path,f.content]))
 for(const f of files){
  // A fragment can receive its handler from the host document.
  if(!/\.html?$/i.test(f.path)||!/<button\b/i.test(f.content)||f.content.length>250000||
     (!/<(?:!doctype\s+html|html|body)\b/i.test(f.content)&&!(f.path==='index.html'&&byPath.has('package.json')&&/<(?:h1|main|form|title)\b/i.test(f.content)))||
     /(?:^|\/)(?:test|tests|testdata|fixture|fixtures|examples|mocks|vendor|dist)\//i.test(f.path)||
     /{{|<%|<\?|\b(?:ng-|hx-|x-data|v-|data-controller)|<base\b/i.test(f.content))continue
  const doc=parse(f.content,{sourceCodeLocationInfo:true})
  const buttons=[],scripts=[],nodes=[doc]
  let dynamic=false
  for(const node of nodes){
   const tag=node.tagName
   if(tag==='template'||tag==='noscript')continue
   if(node.childNodes)nodes.push(...node.childNodes)
   if(!tag)continue
   if(tag.includes('-')||node.attrs.some(a=>/^(?:on|@|:|x-|data-)/i.test(a.name)))dynamic=true
   if(tag==='script'){
    const src=attr(node,'src')
    const code=src===undefined?text(node):byPath.get(posix.join(src.startsWith('/')?'':posix.dirname(f.path),src.split(/[?#]/)[0].replace(/^\//,'')))
    if(!code||/\b(?:import|require|document|window|globalThis|addEventListener|onclick|eval|customElements)\b|\$\s*\(/.test(code))dynamic=true
    scripts.push(code)
   }
   if(tag!=='button'||node.attrs.some(a=>/^(?:disabled|form|popovertarget|commandfor|hidden|inert|aria-disabled|aria-controls|role)$/i.test(a.name)))continue
   let nested=false
   for(let p=node.parentNode;p;p=p.parentNode)if(['form','a','dialog','summary','fieldset','label'].includes(p.tagName))nested=true
   const label=(attr(node,'aria-label')||text(node)).trim().replace(/\s+/g,' ')
   if(!nested&&label&&label.length<=80)buttons.push({label,line:node.sourceCodeLocation?.startLine})
  }
  if(dynamic)continue
  for(const button of buttons.filter(b=>b.line).slice(0,6)){
   add({kind:'button without a visible action',certainty:'source difference',evidence:[at(f.path,button.line)],
    detail:'“'+button.label+'” is outside a form. The supplied HTML and its '+scripts.length+' local scripts show no click handler or native action.',
    proof:{label:button.label,scriptsReviewed:scripts.length,method:'Static HTML and local script inspection only'},
    fix:'Connect this button to its intended action or remove it until the action is available.',
    retest:'Activate “'+button.label+'” by mouse and keyboard. Confirm the intended next screen or state appears once.'})
  }
 }
}

const literal=node=>node&&ts.isStringLiteralLike(node)?node.text.trim():''
const property=node=>ts.isIdentifier(node)?node.text:ts.isPropertyAccessExpression(node)?node.name.text:''
const outcomes=[
 [/^(?:(?:booking|reservation|order|appointment) )?confirmed[.!]?$/i,/^(?:confirm|reserve|book|submit|placeOrder|save|create|persist)(?:[A-Z_].*)?$/],
 [/^(?:(?:account|order|reservation|project|booking|workspace) )?created[.!]?$/i,/^(?:create|insert|add|save|persist)(?:[A-Z_].*)?$/],
 [/^(?:(?:post|article|page) )?published[.!]?$/i,/^(?:publish|post|save|persist)(?:[A-Z_].*)?$/],
 [/^(?:saved|changes saved|saved successfully|draft saved|successfully saved)$/i,/^(?:persist|save|write|update|store|commit|put|patch)(?:[A-Z_].*)?$/],
 [/^(?:sent|email sent|message sent)$/i,/^(?:send|deliver|dispatch)(?:[A-Z_].*)?$/],
 [/^(?:uploaded|file uploaded|upload complete)$/i,/^(?:upload|put)(?:[A-Z_].*)?$/]
]
// Allow a short object name, but never turn a qualified, negative or
// conditional message into a positive confirmation just by stripping words.
function completedOperation(label){
 const text=label.trim().replace(/\s+/gu,' ').replace(/[.!]+$/u,'')
 const match=phrase=>outcomes.find(([pattern])=>pattern.test(phrase))?.[1]
 const direct=match(text)
 if(direct)return direct
 if(!text||text.length>90||/\b(?:not|no|never|without|unsaved|failed|failure|could|cannot|if|when|unless|until|before|after|already|previously|last|locally|offline|pending|partially|only|once|almost|will|to|none|nothing|yet|might|should|wasn't|isn't)\b/i.test(text))return
 const parts=/^(?:[\p{L}\d_-]+ ){0,5}(saved|sent|uploaded|created|confirmed|published)(?: successfully)?$/iu.exec(text)
 return parts&&match(parts[1])
}
// Report source order, never infer that a particular request failed.
export function reviewCompletion(f,add){
 if(!/\bawait\b/.test(f.content)||!/(?:saved|sent|uploaded|upload complete|published|created|confirmed|complete[A-Z]|mark[A-Z]\w*Completed)/i.test(f.content))return
 const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 const loc=n=>at(f.path,tree.getLineAndCharacterOfPosition(n.getStart(tree)).line+1)
 // Match an awaited completion call repeated on a path returning an explicit error.
 // Keep possible cleanup conventions as hypotheses, not runtime failures.
 function terminalCalls(block){
  const found=new Map()
  function walk(n){
   if(ts.isFunctionLike(n)||ts.isTryStatement(n))return
   if(ts.isAwaitExpression(n)&&ts.isCallExpression(n.expression)){
    const call=n.expression
    if(ts.isIdentifier(call.expression)&&/^(?:complete[A-Z]\w*|mark[A-Z]\w*Completed)$/.test(call.expression.text)&&
       call.arguments.length===1&&ts.isIdentifier(call.arguments[0]))found.set(call.getText(tree),call)
   }
   ts.forEachChild(n,walk)
  }
  walk(block)
  return found
 }
 function visit(node){
  if(ts.isTryStatement(node)&&node.catchClause){
   const block=node.catchClause.block
   const failure=block.statements.at(-1)
   if(failure&&ts.isReturnStatement(failure)&&failure.expression&&
      /^(?:res|response|reply)\.status\([45]\d\d\)\.(?:send|json)\(/.test(failure.expression.getText(tree))){
    const normal=terminalCalls(node.tryBlock)
    for(const [name,call] of terminalCalls(block)){
     if(!normal.has(name))continue
     add({kind:'completion recorded on error path',certainty:'needs behavior check',
      evidence:[loc(normal.get(name)),loc(call),loc(failure)],
      detail:'The same '+call.expression.text+' operation runs on a normal path and can run before an error response. Check whether the UI interprets completion as success.',
      fix:'Release any lock separately. Preserve failed or partial status and the count of saved items.',
      retest:'Fail the final write in a test environment. Confirm the UI reports the partial result, the lock releases and retry does not duplicate saved items.'})
    }
   }
  }
  if(ts.isBlock(node)){
   let success
   for(const stmt of node.statements){
    const expr=ts.isExpressionStatement(stmt)?stmt.expression:undefined
    if(expr&&ts.isCallExpression(expr)&&/^(?:setStatus|setMessage|setNotice|notify|success|toast|show|display|announce|showToast|showMessage|displayMessage|setFeedback|setResult|flash)$/i.test(property(expr.expression))){
     const label=literal(expr.arguments[0])
     const effect=completedOperation(label)
     success=effect?{stmt,label,effect}:undefined
     continue
    }
    if(!success)continue
    const next=ts.isVariableStatement(stmt)&&stmt.declarationList.declarations.length===1?stmt.declarationList.declarations[0].initializer:ts.isReturnStatement(stmt)?stmt.expression:expr
    if(next&&ts.isAwaitExpression(next)&&ts.isCallExpression(next.expression)){
     const operation=property(next.expression.expression)
     if(success.effect.test(operation)){
      add({kind:'success announced before completion',certainty:'source control flow',
       evidence:[loc(success.stmt),loc(stmt)],proof:{message:success.label,operation,method:'Sequential statements in the same block'},
       detail:'The code announces “'+success.label+'” before awaiting '+operation+'(). The operation can still fail.',
       fix:'Show progress until the operation succeeds. Preserve the user’s input and offer a retry on failure.',
       retest:'Delay the operation, then reject it. Confirm no success message appears. Retry successfully and confirm it appears once.'})
     }
    }
    success=undefined
   }
  }
  ts.forEachChild(node,visit)
 }
 visit(tree)
}
