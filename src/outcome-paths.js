import ts from 'typescript'

const excluded=/(?:^|\/)(?:__tests__|tests?|fixtures?|testdata|examples?|vendor|generated|mocks?|stories)\/|(?:\.test|\.spec|\.stories|\.generated)\./i
const ref=n=>n.getSourceFile().fileName+':'+(n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line+1)
const expression=s=>s&&ts.isExpressionStatement(s)&&s.expression
const name=n=>n?.getText()
const fn=n=>{while(n&&!ts.isFunctionLike(n))n=n.parent;return n}
function children(n,test){
 const hits=[]
 function walk(x){
  if(x!==n&&ts.isFunctionLike(x))return
  if(test(x))hits.push(x)
  ts.forEachChild(x,walk)
 }
 walk(n)
 return hits
}
function issue(kind,nodes,proof,detail,fix,retest){
 return {kind,certainty:'source control flow',evidence:[...new Set(nodes.map(ref))],proof,detail,fix,retest}
}
function money(n,add){
 if(!ts.isCallExpression(n)||!['parseInt','Number.parseInt','Number'].includes(name(n.expression)))return
 if(n.arguments.length>1&&n.arguments[1].getText()!=='10')return
 const input=n.arguments[0]
 if(!input||!ts.isCallExpression(input)||!ts.isPropertyAccessExpression(input.expression))return
 const replace=input.expression
 if(replace.name.text!=='replace'||input.arguments.length!==2||!ts.isStringLiteral(input.arguments[1])||input.arguments[1].text!==''||!ts.isStringLiteral(input.arguments[0])||input.arguments[0].text!=='.')return
 if(!/(amount|price|balance|money|payment|currency|cents|total|cost|fee)/i.test(name(replace.expression)))return
 if(!/^[\w$.]+$/.test(name(replace.expression)))return
 if(!ts.isVariableDeclaration(n.parent)&&!ts.isReturnStatement(n.parent)&&!ts.isPropertyAssignment(n.parent))return
 const parse=name(n.expression)==='Number'?Number:s=>Number.parseInt(s,10)
 const examples=['12.30','12.3','12','12.00'].map(value=>({value,actual:parse(value.replace('.',''))}))
 add(issue('equivalent decimal amounts convert differently',[n],{identity:name(replace.expression),method:'Evaluated recognized decimal conversion with equivalent numeric strings',examples},
  'Removing the decimal point converts 12.30 to 1230 and 12.3 to 123. Verify whether the upstream provider guarantees a fixed decimal scale.',
  'Normalize the fractional part to the currency scale before integer conversion. Reject unsupported precision explicitly.',
  'For a two-decimal currency, 12, 12.0 and 12.00 must each produce 1200. Check negatives and excess precision as well.'))
}
function unwritten(block,add){
 const records=new Map()
 for(const s of block.statements){
  if(ts.isVariableStatement(s)){
   for(const d of s.declarationList.declarations){
    if(d.initializer)for(const x of children(d.initializer,ts.isIdentifier))records.delete(x.text)
    if(ts.isIdentifier(d.name)&&d.initializer&&ts.isObjectLiteralExpression(d.initializer)&&!d.initializer.properties.length)records.set(d.name.text,{decl:d,keys:new Set()})
   }
   continue
  }
  if(ts.isIfStatement(s)&&ts.isBlock(s.thenStatement)&&s.thenStatement.statements.length===1&&ts.isContinueStatement(s.thenStatement.statements[0])&&!s.elseStatement)continue
  const e=expression(s)
  // Include assignments in either arm as possible writes. Abandon tracking on escape.
  for(const [key,r] of records){
   if(!s.getText().includes(key))continue
   const uses=children(s,x=>ts.isIdentifier(x)&&x.text===key)
   if(!uses.length||uses.some(u=>!ts.isPropertyAccessExpression(u.parent)||u.parent.expression!==u||ts.isCallExpression(u.parent.parent))){records.delete(key);continue}
   if(e&&ts.isBinaryExpression(e)&&e.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(e.left)&&ts.isPropertyAccessExpression(e.right)&&name(e.left.expression)===key&&name(e.right.expression)===key){
    const read=e.right.name.text,target=e.left.name.text
    if(!r.keys.has(read)&&!Object.hasOwn(Object.prototype,read)&&read!==target){
     add(issue('field copied before it is populated',[r.decl,e],{identity:key+'.'+target,source:read,target,actual:'undefined on a fresh object'},
      'The new object has no '+read+' when it is copied into '+target+'. In JSON the undefined property is omitted.',
      'Assign the source field first or derive the destination from the intended input directly.',
      'Use a record with a known '+read+' and verify the serialized '+target+' value. Check the missing-input case separately.'))
    }
   }
   for(const u of uses)r.keys.add(u.parent.name.text)
  }
 }
}
export function reviewOutcomePaths(files,add){
 const helpers=new Map(),sites=[]
 for(const file of files){
  if(typeof file.content!=='string'||excluded.test(file.path)||!/\.[cm]?[jt]sx?$/.test(file.path)||file.content.length>450000||!/(?:clipboard|\.replace\s*\(|=\s*\{\s*\})/i.test(file.content))continue
  const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  const imports=new Set()
  for(const s of tree.statements)if(ts.isImportDeclaration(s)&&s.moduleSpecifier.text==='copy-to-clipboard'&&s.importClause?.name)imports.add(s.importClause.name.text)
  const globals=new Map()
  for(const s of tree.statements){
   const a=expression(s)
   if(a&&ts.isBinaryExpression(a)&&a.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isIdentifier(a.right)&&/^window\./.test(name(a.left)))globals.set(a.right.text,name(a.left).slice(7))
  }
  function visit(n){
   if(ts.isCallExpression(n)&&/^(?:parseInt|Number)/.test(name(n.expression)))money(n,add)
   if(ts.isMethodDeclaration(n)&&n.body&&ts.isObjectLiteralExpression(n.parent)&&ts.isVariableDeclaration(n.parent.parent)){
    const obj=globals.get(name(n.parent.parent.name))
    if(obj&&n.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)){
     const write=children(n.body,x=>ts.isCallExpression(x)&&/^(?:window\.)?navigator\.clipboard\.writeText$/.test(name(x.expression)))[0]
     if(write){
      const id=obj+'.'+name(n.name)
      helpers.set(id,helpers.has(id)?null:write)
     }
    }
   }
   if(ts.isBlock(n)){
    if(n.statements.length>1&&n.statements.some(ts.isVariableStatement))unwritten(n,add)
    for(let i=0;i<n.statements.length-1;i++){
     const call=expression(n.statements[i])
     if(!call||!ts.isCallExpression(call))continue
     const next=n.statements[i+1],e=expression(next)
     if(imports.size&&/\.success$/.test(name(call.expression))&&/copied|copy[_-]?success/i.test(name(call))){
      const copy=children(next,c=>ts.isCallExpression(c)&&imports.has(name(c.expression)))[0]
      if(copy)add(issue('copy success announced before the attempt',[call,copy],{identity:name(call.expression),operation:'clipboard write'},
       'The success message runs before the imported copy function. A failed copy can still appear successful.',
       'Serialize first, then show success only when the clipboard helper returns true. Offer manual selection on failure.',
       'Stub a false return, then a true return. Only the second attempt should show success.'))
     }
     if(e&&ts.isBinaryExpression(e)&&e.operatorToken.kind===ts.SyntaxKind.EqualsToken&&e.right.kind===ts.SyntaxKind.TrueKeyword&&ts.isPropertyAccessExpression(e.left)&&/clipboard/i.test(name(call.expression))){
      const owner=fn(fn(call)?.parent)
      if(owner?.body)sites.push({call,state:e.left,scope:owner.body})
     }
    }
   }
   ts.forEachChild(n,visit)
  }
  visit(tree)
 }
 for(const {call,state,scope} of sites){
  const helper=helpers.get(name(call.expression).replace(/^window\./,''))
  if(!helper)continue
  let label
  function visit(n){
   if(ts.isConditionalExpression(n)&&name(n.condition)===name(state)&&ts.isStringLiteralLike(n.whenTrue)&&/copied/i.test(n.whenTrue.text))label=n
   if(!label)ts.forEachChild(n,visit)
  }
  visit(scope)
  if(label)add(issue('copy indicator set before async confirmation',[call,state,label,helper],{identity:name(state),operation:'clipboard write'},
   'The action ignores the async helper result and sets the state that renders “Copied” immediately. The clipboard write may still be pending.',
   'Return an explicit success outcome from the helper, wait for it and show a manual fallback on failure.',
   'Keep the write pending, reject it, then retry successfully. Only the last attempt should display “Copied”.'))
 }
}
