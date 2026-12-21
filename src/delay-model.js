import ts from 'typescript'

// Evaluate only numeric expressions and boolean guards. No eval, module loading or function access.
const math=new Map(['round','floor','ceil','max','min','pow','abs','trunc'].map(k=>['Math.'+k,Math[k]]))
const binary=new Map(Object.entries({'+':(a,b)=>a+b,'*':(a,b)=>a*b,'-':(a,b)=>a-b,'/':(a,b)=>a/b,'%':(a,b)=>a%b,'!==':(a,b)=>a!==b,'**':(a,b)=>a**b,'===':(a,b)=>a===b,'>':(a,b)=>a>b,'<':(a,b)=>a<b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b}))
function unsupported(){throw Error('unsupported expression')}
export function compute(source,fn,args){
 const env=new Map(args)
 let budget=250
 function value(n){
  if(!n||--budget<0)unsupported()
  if(n.kind===ts.SyntaxKind.TrueKeyword||n.kind===ts.SyntaxKind.FalseKeyword)return n.kind===ts.SyntaxKind.TrueKeyword
  if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.MinusToken)return -value(n.operand)
  if(ts.isNumericLiteral(n))return Number(n.text)
  if(ts.isParenthesizedExpression(n))return value(n.expression)
  if(ts.isIdentifier(n)||ts.isPropertyAccessExpression(n)){
   if(env.has(n.getText()))return env.get(n.getText())
   unsupported()
  }
  if(ts.isBinaryExpression(n)&&binary.has(n.operatorToken.getText()))
   return binary.get(n.operatorToken.getText())(value(n.left),value(n.right))
  if(ts.isConditionalExpression(n))return value(n.condition)?value(n.whenTrue):value(n.whenFalse)
  if(ts.isCallExpression(n)&&math.has(n.expression.getText())&&n.arguments.length<12)
   return math.get(n.expression.getText())(...n.arguments.map(value))
  unsupported()
 }
 for(const st of source.statements){
  if(ts.isVariableStatement(st)&&st.declarationList.flags&ts.NodeFlags.Const){
   for(const d of st.declarationList.declarations)if(ts.isIdentifier(d.name)&&!env.has(d.name.text)){
    try{env.set(d.name.text,value(d.initializer))}catch{}
   }
  }
 }
 function walk(st){
  if(ts.isBlock(st)){
   for(const child of st.statements){
    const r=walk(child)
    if(r)return r
   }
  }else if(ts.isReturnStatement(st))return {result:value(st.expression)}
  else if(ts.isIfStatement(st)){
   const chosen=value(st.expression)?st.thenStatement:st.elseStatement
   if(chosen)return walk(chosen)
  }else if(ts.isVariableStatement(st)){
   for(const d of st.declarationList.declarations){
    if(!ts.isIdentifier(d.name)||env.has(d.name.text))unsupported()
    env.set(d.name.text,value(d.initializer))
   }
  }else if(ts.isExpressionStatement(st)&&ts.isBinaryExpression(st.expression)&&st.expression.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isIdentifier(st.expression.left)&&env.has(st.expression.left.text)){
   env.set(st.expression.left.text,value(st.expression.right))
  }else unsupported()
 }
 const out=ts.isBlock(fn.body)?walk(fn.body)?.result:value(fn.body)
 if(!['number','boolean'].includes(typeof out))unsupported()
 return out
}
export function delayChecks(source,fn){
 if(!fn?.parameters||!fn.body||fn.parameters.length!==2||fn.parameters.some(p=>!ts.isIdentifier(p.name)||p.initializer||p.dotDotDotToken))return []
 const body=fn.body.getText()
 if(!/\.minTimeout\b/.test(body)||!/\.maxTimeout\b/.test(body)||!/\.factor\b/.test(body))return []
 const [index,opts]=fn.parameters.map(p=>p.name.text)
 const limit=2147483647
 const location=source.fileName+':'+(source.getLineAndCharacterOfPosition(fn.getStart()).line+1)
 return [[0,100,500,100],[1,100,500,200],[5,100,500,500],[0,100,0,0],[0,100,0.5,1],[32,100,Number.MAX_SAFE_INTEGER,limit],[1024,0,limit,0]].map(([attempt,minTimeout,maxTimeout,expected])=>{
  const input={attempt,minTimeout,maxTimeout,factor:2,randomize:false}
  const base={area:'Reliability',kind:'retry delay',location,input,expected,fix:'Round positive fractional caps up, preserve a zero base and clamp the result to the maximum supported timer delay.',verify:'Repeat the same retry schedule with a fake clock. Confirm the scheduled delay in milliseconds.'}
  try{
   const observed=compute(source,fn,[[index,attempt],...[...Object.entries(input)].slice(1).map(([k,v])=>[opts+'.'+k,v])])
   return {...base,observed:Number.isFinite(observed)?observed:String(observed),status:observed===expected?'consistent':'different'}
  }catch{return {...base,status:'unresolved'}}
 })
}
