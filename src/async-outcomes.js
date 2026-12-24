import ts from 'typescript'

const ignored=/(?:^|\/)(?:testdata|tests?|fixtures?|examples?|mocks?|__tests__|stories|generated|vendor)\/|\.(?:test|spec|stories)\./i
const busy=/^set(?:Is|Are)?(?:Loading|Saving|Deleting|Uploading|Exporting|Submitting|Processing|Sending|Pending|Busy|Creating|Updating|Fetching|Downloading|Importing|Publishing|Connecting|Syncing|Inviting|Generating|Working|Running|Waiting|Validating)$/i
const fnName=n=>n.name?.getText()||n.parent?.name?.getText()||n.parent?.parent?.name?.getText()||'callback'
const callOf=s=>ts.isExpressionStatement(s)&&ts.isCallExpression(s.expression)?s.expression:null
const operation=s=>{
 const e=ts.isExpressionStatement(s)?s.expression:ts.isVariableStatement(s)&&s.declarationList.declarations.length===1?s.declarationList.declarations[0].initializer:null
 return e&&ts.isAwaitExpression(e)&&ts.isCallExpression(e.expression)?e.expression:null
}
const copyCall=n=>/^(?:window\.)?navigator\??\.clipboard\??\.write(?:Text)?$/.test(n.expression.getText())
const feedback=n=>/^(?:\w+\.)*(?:success|showSuccess|toastSuccess|notifySuccess)$/.test(n.expression.getText())||/^set(?:Is|Has)?(?:Copied|Saved|Sent|Uploaded|Success|Published|Complete|Submitted)$/.test(n.expression.getText())&&n.arguments[0]?.kind===ts.SyntaxKind.TrueKeyword
function directNodes(n,test){
 const list=[]
 function visit(x){
  if(ts.isFunctionLike(x)&&x!==n)return
  if(test(x))list.push(x)
  ts.forEachChild(x,visit)
 }
 visit(n)
 return list
}
const ordinary=n=>!/\.(?:then|catch|finally)\s*\(/.test(n.getText())
function outerTry(block){
 for(let p=block.parent;p&&!ts.isFunctionLike(p);p=p.parent)if(ts.isTryStatement(p))return true
 return false
}
function directBody(fn){return fn?.body&&ts.isBlock(fn.body)?fn.body.statements:[]}
const stateHook=n=>ts.isVariableDeclaration(n)&&ts.isArrayBindingPattern(n.name)&&n.initializer&&ts.isCallExpression(n.initializer)&&/^(?:React\.)?useState$/.test(n.initializer.expression.getText())
const localName=n=>n.name?.getText()||n.parent?.name?.getText()
function parentFn(n){for(let p=n.parent;p;p=p.parent)if(ts.isFunctionLike(p))return p}

// Interpret only explicit edges in the block. Do not execute source or infer the outcome of a promise.
export function reviewAsync(file,add){
 if(ignored.test(file.path)||!/\.[cm]?[jt]sx?$/.test(file.path)||!/(?:await\s|clipboard|useCopyToClipboard|\.mutate\s*\(|useState\s*[<(])/.test(file.content))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 const at=n=>file.path+':'+(tree.getLineAndCharacterOfPosition(n.getStart()).line+1)
 const copyHooks=new Set(),wrappers=new Map(),setters=new Map(),bound=new Set()
 const blocks=[],functions=[]
 for(const s of tree.statements)if(ts.isImportDeclaration(s)&&s.moduleSpecifier.text==='react-use'){
  for(const e of s.importClause?.namedBindings?.elements||[])if((e.propertyName||e.name).text==='useCopyToClipboard')copyHooks.add(e.name.text)
 }
 function collect(n){
  if(ts.isBlock(n))blocks.push(n)
  if(ts.isFunctionLike(n)&&n.body)functions.push(n)
  if(ts.isJsxAttribute(n)&&/^on(?:Click|Press|Submit|Select|Change)$/.test(n.name.getText())&&n.initializer?.expression){
   const event=n.initializer.expression
   bound.add(event.getText())
   if(ts.isArrowFunction(event)&&ts.isCallExpression(event.body))bound.add(event.body.expression.getText())
  }
  if(stateHook(n)){
   const setter=n.name.elements[1]?.name?.getText()
   if(setter){
    const owner=parentFn(n)
    if(!setters.has(owner))setters.set(owner,new Set())
    setters.get(owner).add(setter)
   }
  }
  ts.forEachChild(n,collect)
 }
 collect(tree)
 for(const fn of functions){
  const name=localName(fn)
  if(!name)continue
  const first=directBody(fn).map(callOf).find(c=>c&&copyCall(c))
  if(first)wrappers.set(name,wrappers.has(name)?null:first)
 }
 function label(n){const fn=parentFn(n);return fn?fnName(fn):'module'}
 function report(kind,nodes,proof,detail,fix,retest,certainty='needs behavior check'){
  add({kind,evidence:[...new Set(nodes.map(at))],certainty,proof:{...proof,identity:[label(nodes[0]),proof.operation,proof.signal].join('/')},detail,fix,retest})
 }
 for(const block of blocks){
  const statements=block.statements
  const inTry=outerTry(block)
  for(let i=0;i<statements.length;i++){
   const call=callOf(statements[i])
   if(!call)continue
   const name=call.expression.getText()
   if(busy.test(name)&&call.arguments[0]?.kind===ts.SyntaxKind.TrueKeyword&&!inTry){
    let pending,result
    for(const s of statements.slice(i+1,i+16)){
     if(!ts.isExpressionStatement(s)&&!ts.isVariableStatement(s))break
     const task=operation(s)
     if(task&&!ordinary(task))break
     if(task&&!pending){
      pending=task
      result=ts.isVariableStatement(s)?s.declarationList.declarations[0].name.text:undefined
     }
     const end=callOf(s)
     if(end?.expression.getText()===name){
      if(pending&&end.arguments[0]?.kind===ts.SyntaxKind.FalseKeyword){
       const next=statements[statements.indexOf(s)+1]
       if(result&&next&&ts.isIfStatement(next)&&directNodes(next.expression,n=>ts.isPropertyAccessExpression(n)&&n.expression.getText()===result&&/^(?:ok|error|success|failed)$/.test(n.name.text)).length)break
       const op=pending.expression.getText().slice(0,80)
       report('busy state can survive a rejected operation',[call,pending,end],
        {operation:op,signal:name,paths:{fulfilled:'reset reached',rejected:'reset skipped'}},
        name+'(true) runs before awaiting '+op+'(). If that promise rejects, the later reset in this block is skipped. Check whether the view stays mounted and another handler resets it.',
        'Clear the busy state in finally. Preserve the input and show an actionable failure message.',
        'Reject '+op+' once in a test double. The button should become available again and one retry should complete once.','source control flow')
      }
      break
     }
    }
   }
   let wrapper=wrappers.get(name)
   if(wrapper&&parentFn(wrapper)?.parent!==tree&&parentFn(wrapper)?.parent?.parent?.parent!==tree)wrapper=null
   let hook
   if(copyHooks.size&&ts.isIdentifier(call.expression)){
    for(let f=parentFn(call);f;f=parentFn(f)){
     const hit=directBody(f).filter(ts.isVariableStatement).flatMap(v=>[...v.declarationList.declarations]).find(v=>ts.isArrayBindingPattern(v.name)&&v.name.elements[1]?.name?.getText()===name&&v.initializer&&ts.isCallExpression(v.initializer)&&copyHooks.has(v.initializer.expression.getText()))
     if(hit){hook=hit;break}
    }
   }
   const copying=copyCall(call)||wrapper||hook
   if(copying||name==='fetch'){
    const success=callOf(statements[i+1]||tree)
    if(success&&feedback(success)){
     const op=copying?'clipboard write':'HTTP request'
     report('success shown without an operation result',[call,...(wrapper?[wrapper]:hook?[hook]:[]),success],
      {operation:op,signal:success.expression.getText(),method:hook?'hook result discarded':wrapper?'local helper drops the write promise':'direct expression result discarded'},
      'The '+op+' result is discarded. '+success.expression.getText()+' runs immediately, even when the operation has not reported success.',
      'Gate the success state on the result. Propagate the operation outcome from any helper. Handle an error with a visible retry or manual fallback.',
      'Delay and fail the '+op+'. Expect no success state. Allow one retry and verify success only after confirmation.','source control flow')
    }
   }
   if(ts.isIdentifier(call.expression)&&call.arguments.length===1&&ts.isFunctionLike(call.arguments[0])){
    let owner=parentFn(call)
    while(owner&&!setters.get(owner)?.has(name))owner=parentFn(owner)
    if(owner){
     const updater=call.arguments[0]
     const effect=directNodes(updater,x=>ts.isCallExpression(x)&&/^(?:fetch|onSubmit|sendEmail|callWebhook|navigator\.sendBeacon|(?:\w+\.)+(?:mutate|mutateAsync|sendEmail|sendBeacon|writeText))$/.test(x.expression.getText()))[0]
     if(effect)report('external action inside a state updater',[call,effect],{operation:effect.expression.getText(),signal:name},
      'A React state updater calls '+effect.expression.getText()+'(). Re-evaluating the updater can repeat the action. This does not prove a duplicate delivery occurred.',
      'Keep the state calculation pure. Dispatch the action from the event handler with the computed next value.',
      'In a development test with a spy, exercise the action once and re-evaluate the updater. Expect a single external call.')
    }
   }
  }
 }
 for(const fn of functions){
  if(!bound.has(localName(fn))&&!/^on(?:Click|Press|Submit|Select)$/.test(fnName(fn)))continue
  const write=directBody(fn).map(operation).find(c=>c&&copyCall(c))
  if(!write||!ordinary(write))continue
  const success=directBody(fn).map(callOf).find(c=>c&&c.pos>write.pos&&(feedback(c)||/^(?:toast|toaster)\.(?:create|show)$/.test(c.expression.getText())&&/success/.test(c.getText())))
  if(!success)continue
  report('copy handler has no local failure feedback',[write,success],{operation:'clipboard write',signal:success.expression.getText()},
   'The action waits before showing success, but a rejected clipboard write escapes this handler. Check for shared error feedback or a manual copy option.',
   'Handle a rejected write and offer selectable text with a short explanation.',
   'Use a rejecting clipboard stub. Confirm that the user can still select the text and retry without an incorrect success message.')
 }
}
